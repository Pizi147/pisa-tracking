import { db } from '../db.ts';
import { TEN_LAN_SQL,
  CASE_CATEGORY_LABEL, PERMISSIONS, XU_LY_STATUS_LABEL, docBai, fmtBand, laChoXuLy, ngayTheoGioVN, nhanCotBg, nhanLoaiXuLy, tenMon, type BuocMoc, type DongBai, type MeasureStatus, type MocHv, type SuKienHv,
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { notFound } from '../util.ts';
import { can, chiQuaBpxl, chiXemCaCn, require_, type Principal } from '../permissions.ts';
import { xemYThucHv } from '../yThuc/access.ts';
import { LUOT_XEM_DUOC, caseMoLo, sosLuotSql, xemCaseHv } from '../yThuc/sosCha.ts';
import { dungTuyenLo, type BuocTuyen } from '../yThuc/tuyen.ts';
import { trangThaiYThuc } from '../yThuc/trangThai.ts';
import { chuyenLopCuaHv } from '../classes/daiChuyenLop.ts';
import { EM_GV_CU_DA_DAY_SQL, tinhTrangBanGiaoGv } from '../classes/banGiaoGv.ts';
import { targetRevisions } from '../fasttrack/cycles.ts';
import { viecTayCuaHv } from '../worklist/mgmttasks.ts';
import { khoangTamDung } from './tamDung.ts';

/**
 * SỰ KIỆN CỦA MỘT LỘ TRÌNH (Đợt 43a, N477 mục 6): dữ liệu tab Hành trình ở Hồ sơ HV. Đọc bảng gốc, không đọc nhật ký: Hoàn tác xong là mốc tự mất.
 * `moc` = mốc hiện sẵn (SOS, Case, xử lý vi phạm, chuyển lớp, đổi GV có bàn giao); `khac` = "Sự kiện khác" gập. Số câu cố định, không theo số mốc.
 * Bảng không ghi lộ trình (chuyển lớp, tình hình, việc tay…) xếp theo ngày: từ lúc lộ trình bắt đầu tới lúc lộ trình kế bắt đầu; lộ trình đầu nhận cả phần trước nó.
 * Quyền lọc hết ở đây: BPXL chỉ nhận tên và ngày các mốc SOS (N57, N63 ⑤); Case theo `xemCaseHv`; việc tay theo `viecTayCuaHv`.
 */
const ngay = (s: string | null | undefined): string => ngayTheoGioVN(s) ?? String(s ?? '').slice(0, 10);
const TEN_HUONG: Record<string, string> = { fast_track: 'Lên FT', len_lop: 'Lên lớp', hoc_lai: 'Học lại' };
const buocGon = ({ khoa, ten, trangThai, chiTiet, nguoi, laToi, ngay: n, han, gio, khongQuyen, viec }: BuocTuyen): BuocMoc => ({ khoa, ten, trangThai, chiTiet, nguoi, laToi, ngay: n, han, gio, khongQuyen, viec });
type CaseMoc = { id: number; luot: number | null; ten: string; xong: boolean; ngay: string; dong: string | null; giu: number | null; nguoi: string | null; bai: DongBai[] };

export function suKienHocVien(p: Principal, studentId: number, cycleId: number | null): SuKienHv {
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  const conn = db();
  const cys = conn.prepare(`SELECT id, status, substr(started_at, 1, 10) AS tu FROM learning_cycles WHERE student_id = ? ORDER BY seq`).all(studentId) as { id: number; status: string; tu: string | null }[];
  const nay = [...cys].reverse().find((c) => c.status === 'active') ?? cys.at(-1), i = cys.findIndex((c) => c.id === (cycleId ?? nay?.id));
  if (i < 0) { if (cycleId != null) throw notFound('Không tìm thấy lộ trình'); return { moc: [], khac: [] }; }
  const cy = cys[i], tu = i ? cy.tu ?? '' : '', den = cys[i + 1]?.tu ?? '9999';
  const trong = (n: string) => n >= tu && n < den, cua = (cid: number | null, n: string) => (cid == null ? trong(n) : cid === cy.id);
  const bpxl = chiQuaBpxl(p, studentId), xemCase = !bpxl && xemCaseHv(p, studentId), moc: MocHv[] = [], khac: MocHv[] = [];

  // ---------------------------------------------------------------- SOS và Case
  const luot = conn.prepare(`SELECT a.id, a.attempt_no AS so, COALESCE(a.kind, 'mock') = 'mock' AS mock, ${sosLuotSql('a')} AS sos, ${LUOT_XEM_DUOC} AS co, (SELECT MIN(x.created_at) FROM sos_coordination_actions x WHERE x.attempt_id = a.id) AS mo
      FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status != 'cancelled'`).all(cy.id) as { id: number; so: number; mock: number; sos: number | null; co: number; mo: string | null }[];
  const cases: CaseMoc[] = (conn.prepare(`SELECT c.id, c.attempt_id, c.cycle_id, c.category, c.topic, c.status, c.created_at, c.closed_at, c.owner_user_id, u.full_name AS nguoi,
        (SELECT json_group_array(f.metrics) FROM case_followups f WHERE f.case_id = c.id AND f.metrics LIKE '%"bai"%') AS bai
      FROM sos_cases c LEFT JOIN users u ON u.id = c.owner_user_id WHERE c.student_id = ? AND c.tam = 0 ORDER BY c.id`).all(studentId) as any[])
    .filter((c) => cua(c.cycle_id, ngay(c.created_at)))
    .map((c) => ({ id: c.id, luot: c.attempt_id, ten: `Case ${CASE_CATEGORY_LABEL[c.category as keyof typeof CASE_CATEGORY_LABEL] ?? tenMon(null, c.topic ?? c.category ?? '')}`, xong: c.status === 'done', ngay: ngay(c.created_at),
      dong: c.closed_at ? ngay(c.closed_at) : null, giu: c.owner_user_id, nguoi: c.nguoi, bai: (JSON.parse(c.bai) as string[]).flatMap(docBai) }));
  const cuaLuot = (id: number) => cases.filter((c) => c.luot === id), coMoc = luot.filter((l) => l.co || (l.mock && l.sos && cuaLuot(l.id).length));
  const ngaySos = (l: (typeof luot)[number]) => [l.co && l.mo ? ngay(l.mo) : '', ...cuaLuot(l.id).map((c) => c.ngay)].filter(Boolean).sort()[0] ?? '';
  const tenSos = (l: (typeof luot)[number]) => `SOS${l.sos ? ` ${l.sos}` : ''} · MT ${l.so}`;
  if (bpxl) return { moc: coMoc.filter((l) => l.mock).map((l) => ({ khoa: `sos:${l.id}`, loai: 'sos', ngay: ngaySos(l), luotId: l.id, ten: tenSos(l) })), khac: [] };

  const tuyen = new Map(dungTuyenLo(p, coMoc.filter((l) => l.co).map((l) => ({ loai: 'phoi_hop', khoa: String(l.id) }))).map((x) => [Number(x.khoa), x]));
  const conMo = xemCase ? caseMoLo(coMoc.map((l) => l.id)) : new Map();
  const baiCua = (c: CaseMoc) => (c.bai.length ? { bai: c.bai } : {});
  for (const l of coMoc) {
    const x = tuyen.get(l.id), cs = xemCase ? cuaLuot(l.id) : [];
    if (!x && !cs.length && !l.mock) continue;
    moc.push({ khoa: `sos:${l.id}`, loai: 'sos', ngay: ngaySos(l), luotId: l.id, ten: l.mock ? tenSos(l) : x?.tieuDe ?? 'Trao đổi với PH', dang: (!!x && !x.ketThuc) || !!conMo.get(l.id)?.kns.length,
      buoc: [...(x?.buoc ?? []).map(buocGon), ...cs.map((c): BuocMoc => ({ khoa: `case${c.id}`, ten: c.ten, trangThai: c.xong ? 'xong' : 'dang', chiTiet: null, nguoi: c.nguoi, laToi: c.giu === p.userId, ngay: c.dong, han: null, khongQuyen: false,
        viec: { loai: 'case', id: c.id }, ...baiCua(c) }))],
      ...(l.mock && x ? { mo: { loai: 'sos_cha', id: l.id } } : {}) });
  }
  const daCo = new Set(coMoc.map((l) => l.id));
  if (xemCase) for (const c of cases) if (c.luot == null || !daCo.has(c.luot)) moc.push({ khoa: `case:${c.id}`, loai: 'case', ngay: c.ngay, ...(c.luot != null ? { luotId: c.luot } : {}), ten: c.ten, ...(c.nguoi ? { phu: c.nguoi } : {}), dang: !c.xong, mo: { loai: 'case', id: c.id }, ...baiCua(c) });

  // ---------------------------------------------------------------- Ý thức, tình hình học tập
  if (xemYThucHv(p, studentId)) {
    for (const m of conn.prepare(`SELECT id, cycle_id, kind, ${TEN_LAN_SQL('discipline_measures')} AS custom_name, status, performed_on, created_at, violation_count_at_confirm AS n FROM discipline_measures WHERE student_id = ? AND status NOT IN ('thu_hoi', 'nhap', 'huy', 'thay_the', 'rut')`).all(studentId) as any[]) {
      const n = m.performed_on ? String(m.performed_on).slice(0, 10) : ngay(m.created_at);
      if (cua(m.cycle_id, n)) moc.push({ khoa: `vi_pham:${m.id}`, loai: 'vi_pham', ngay: n, ten: `Vi phạm · ${nhanLoaiXuLy(m.kind, m.custom_name)}`, phu: m.status !== 'done' ? XU_LY_STATUS_LABEL[m.status as MeasureStatus] : m.n ? `${m.n} vi phạm` : undefined,
        dang: m.status === 'cho_duyet' || m.status === 'da_duyet', mo: { loai: 'xu_ly_xong', id: m.id } });
    }
    const cho = cy.status === 'active' ? [...trangThaiYThuc([studentId]).get(studentId)?.viPham.values() ?? []].filter(laChoXuLy).length : 0;
    if (cho) moc.push({ khoa: 'vi_pham_cho', loai: 'vi_pham_cho', ngay: demoToday(), ten: `${cho} vi phạm chờ xử lý`, dang: true });
    for (const x of conn.prepare(`SELECT t.id, t.chieu, t.tao_luc, u.full_name AS nguoi, b.id AS bao FROM tinh_hinh_hoc_tap t JOIN users u ON u.id = t.nguoi_gui LEFT JOIN viec_bao_ph b ON b.tinh_hinh_id = t.id WHERE t.student_id = ? AND t.trang_thai != 'rut'`).all(studentId) as any[])
      khac.push({ khoa: `tinh_hinh:${x.id}`, loai: 'tinh_hinh', ngay: ngay(x.tao_luc), ten: 'Tình hình học tập', phu: x.nguoi,
        /* GV báo TVV: việc là Trao đổi với PH, tình hình không tự mở được. */ ...(x.chieu === 'tvv_gvcn' ? { mo: { loai: 'tinh_hinh', id: x.id } } : x.bao ? { mo: { loai: 'bao_ph', id: x.bao } } : {}) });
  }

  // ---------------------------------------------------------------- chuyển lớp, đổi GV
  /* GV vào hồ sơ chỉ nhờ cùng chi nhánh (N368 ④), không dạy các lớp của mốc: không nhận tên GV cũ, GV mới, người còn nợ bàn giao (như hồ sơ trước Đợt 43a; chờ chủ SP). */
  const lopNay = (conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(studentId) as { class_id: number } | undefined)?.class_id ?? null;
  const chiXem = chiXemCaCn(p, studentId, lopNay), anTen = (...lop: number[]) => chiXem && !lop.some((l) => can(p, PERMISSIONS.STUDENT_VIEW, { classId: l }));
  for (const l of chuyenLopCuaHv(p, studentId, tu, den)) {
    moc.push({ khoa: `chuyen_lop:${l.id}`, loai: 'chuyen_lop', ngay: l.ngay, ten: TEN_HUONG[l.huong] ?? 'Chuyển lớp', phu: `${l.tu} → ${l.den}`, ...(l.banGiao ? { banGiao: { id: l.id, loai: 'hv', ...l.banGiao, ...(anTen(...l.lop) ? { cho: [] } : {}) } } : {}), ...(l.chuyen ? { chuyen: l.chuyen } : {}) });
  }
  /* GV đổi lúc HV đang học lớp đó (đi từ lớp của HV, không từ khoảng ngày của cả trung tâm). Bàn giao chỉ tính khi phiếu có HV này (đã xác nhận: có trong bản chụp; chưa: luật `emDangHoc`). */
  const doi = conn.prepare(`SELECT DISTINCT d.id, d.class_id AS lop, c.code, c.programme_code AS ct, d.khoa, d.hieu_luc AS ngay, uc.full_name AS cu, um.full_name AS moi,
        (SELECT b.id FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id WHERE m.doi_id = d.id AND m.trang_thai = 'mo' AND b.trang_thai != 'huy'
          AND CASE WHEN b.tu_dien IS NOT NULL THEN json_type(b.tu_dien, '$."' || e.student_id || '"') IS NOT NULL ELSE e.status = 'active' AND ${EM_GV_CU_DA_DAY_SQL('e', 'b.hieu_luc', 'b.tao_luc')} END LIMIT 1) AS bg
      FROM enrollments e CROSS JOIN doi_phan_cong d ON d.class_id = e.class_id AND d.trang_thai = 'da_ap' AND d.nguoi_cu IS NOT d.nguoi_moi JOIN classes c ON c.id = d.class_id
      LEFT JOIN users uc ON uc.id = d.nguoi_cu LEFT JOIN users um ON um.id = d.nguoi_moi
     WHERE e.student_id = ?1 AND substr(e.started_at, 1, 10) <= d.hieu_luc AND (e.ended_at IS NULL OR substr(e.ended_at, 1, 10) > d.hieu_luc) AND d.hieu_luc >= ?2 AND d.hieu_luc < ?3 ORDER BY d.id`).all(studentId, tu, den) as any[];
  const gop = new Map<string, any[]>();
  for (const d of doi) { const k = `${d.lop}|${d.ngay}|${d.bg ?? ''}`; gop.set(k, [...gop.get(k) ?? [], d]); }
  const tt = tinhTrangBanGiaoGv(p, [...new Set(doi.flatMap((d) => d.bg ?? []))] as number[]);
  for (const ds of gop.values()) {
    const [d] = ds, bg = d.bg ? tt.get(d.bg) : undefined, an = anTen(d.lop);
    (bg ? moc : khac).push({ khoa: `doi_gv:${d.id}`, loai: 'doi_gv', ngay: d.ngay, ten: `Đổi GV · ${d.code}`, phu: [...new Map(ds.map((x) => [x.khoa, an ? nhanCotBg(x.ct, x.khoa) : `${nhanCotBg(x.ct, x.khoa)}: ${x.cu ?? 'Chưa có GV'} → ${x.moi ?? 'Chưa có GV'}`])).values()].join(' · '),
      ...(bg ? { banGiao: { id: d.bg, loai: 'gv', ...bg, ...(an ? { cho: [] } : {}) } } : {}) });
  }

  // ---------------------------------------------------------------- tạm dừng, Target, việc tay
  for (const [k, x] of (khoangTamDung([studentId])[studentId] ?? []).entries()) {
    khac.push({ khoa: `tam_dung:${k}`, loai: 'tam_dung', ngay: x.tu, ten: 'Tạm dừng', /* lý do chỉ của lần đang dừng, như đầu hồ sơ */ ...(x.lyDo && !x.den ? { phu: x.lyDo } : {}) });
    if (x.den) khac.push({ khoa: `hoc_lai:${k}`, loai: 'tam_dung', ngay: x.den, ten: 'Quay lại học' });
  }
  const muc = (v: number | null, kck: number) => (kck ? 'KCK' : fmtBand(v));
  for (const r of targetRevisions(cy.id)) khac.push({ khoa: `target:${r.id}`, loai: 'target', ngay: String(r.effective_from).slice(0, 10), ten: 'Đổi Target', phu: `${muc(r.old_target, r.old_khong_cam_ket)} → ${muc(r.new_target, r.new_khong_cam_ket)}` });
  for (const v of viecTayCuaHv(p, studentId)) khac.push({ khoa: `viec_tay:${v.id}`, loai: 'viec_tay', ngay: v.ngay, ten: v.ten, ...(v.nguoi ? { phu: v.nguoi } : {}), mo: { loai: 'mgmt', id: v.id } });
  return { moc, khac: khac.filter((x) => x.loai === 'target' || trong(x.ngay)) };
}
