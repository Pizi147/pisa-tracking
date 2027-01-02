import { fmtBand, gioVnHm } from '../../../shared/domain/display.ts';
import { DS_JSON, THAM_SO_TOI_DA, chenNhieuDong, db, docNho, theoLo, tx } from '../db.ts';
import { DA_HUY_THAT_SQL, mocThuong, tutorHvMacDinh, tenLoaiPa, NGUONG_KY_VONG, PERMISSIONS, REGULAR_SKILLS, caseDedupKey, categoryOf, goiYKyVong, ketLuanKyVong, kyNangHuy, kyNangLopDich, programmeOf, tenMon, tenTin, hanKyGhiKetQua, tuanMuonNhatMt0, type GoiYKyVong, type RegularSkill, soTenViet, hanChuNhat } from '../../../shared/domain/index.ts';
import { addDays, badRequest, chuTuDo, conflict, forbidden, notFound, nowIso, loi } from '../util.ts';
import { HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { closeCasesBySystem } from '../cases/systemClose.ts';
import { can, classScopeSql, scopeFor, type Principal, type Scope } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { notify, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { dungViecChinh, maMoi, moLaiViecChinh, type DongChinh } from '../worklist/tuyenChinh.ts';
import { leadTvvCua, tvvConVai } from '../worklist/viecTvv.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { khoaCuaNguoi } from '../worklist/viecKhoa.ts';
import { dongBoTrangThaiCaseLo } from '../cases/sosState.ts';
import { suggestCaseOwner } from '../cases/owner.ts';
import { chenPa, type DongPa } from '../cases/taoPa.ts';
import { phanCongDangHieuLuc } from '../worklist/scoreDebt.ts';
import { assessedBands } from '../fasttrack/scoring.ts';
import { tyLeTongLo } from './cuoiKhoa.ts';
import { classProgressMany } from '../classes/schedule.ts';

/**
 * KỲ VỌNG ĐẦU RA CẢ LỚP (PR-KV, đặc tả 08/10 §3, mockup cuối khoá 2 phần 3) — em BE/ELE có quyết định Lên FT. Đạt = Overall MT0 ≥ ngưỡng
 * (`goiYKyVong`). MỘT việc Quản lý mỗi lớp nguồn khi lớp có em có điểm MT0 (ít nhất 3 kỹ năng); kết luận ghi ở `lo_trinh_tiep_theo` (em × lớp nguồn).
 * Em đã sang FT → Case ngay (`taoCaseKyVong`); chưa sang → lúc thi hành (`sauChuyenCuoiKhoa`). Mọi đọc / ghi theo lô (Turso).
 */

/** `tuDong` = KY-VONG-MT0: MT0 đạt mốc, QL chưa chốt → tự Đạt (suy ra, không lưu — `tuDatKyVong`). */
type KetLuan = { dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null; tutor?: number | null; tuDong?: true };
type EmKyVong = {
  id: number; ma: string; ten: string; lopId: number; lopCode: string; ct: string; daChuyen: boolean; lopFtId: number | null; lopFt: string | null;
  /** Band MT0 (kỹ năng chưa thi = null) + Overall; null = MT0 chưa đủ 3 kỹ năng có band ("Chờ MT0"). */
  mt0: (Record<RegularSkill, number | null> & { overall: number | null }) | null;
  goiY: GoiYKyVong | null; ketLuan: KetLuan | null;
  /** N22 ② (P9b): MT0 đã qua tuần muộn nhất (tuần 2 FT — `tuanMuonNhatMt0`) mà vẫn < 3 kỹ năng có band → QL tự đánh Đạt / Không đạt. */
  moTay: boolean;
  /** Lệnh Lên FT mới nhất từ lớp này: HV có lệnh ở hai lớp cũ thì panel gom hai lớp chỉ giữ dòng của lệnh mới nhất. */ lenh: number;
};

const jsonMang = (s: string | null): string[] => { try { const v = JSON.parse(s ?? '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };

/** Em có lệnh Lên FT (chờ / đã chuyển) từ lớp BE/ELE trong phạm vi `sc` (hoặc đúng lớp `classId`) + MT0 + kết luận — 3 câu mỗi lô. */
function emKyVong(o: { sc?: Scope; branchId?: number | null; classId?: number }): EmKyVong[] {
  const conn = db();
  const cs = o.sc ? classScopeSql(o.sc) : { sql: '1=1', params: [] };
  const rows = conn.prepare(
    `SELECT l.student_id, s.full_name, s.student_code, l.lop_nguon_id, c.code, c.programme_code, cd.id AS dich_id, cd.code AS dich_code, l.trang_thai, l.tuan_bat_dau,
            lt.ky_vong_dat, lt.ky_vong_nguyen_nhan, lt.ky_vong_mon, lt.ky_vong_ghi_chu, lt.ky_vong_tutor, MAX(l.id) AS lenh
       FROM lenh_chuyen_lop l
       JOIN classes c ON c.id = l.lop_nguon_id JOIN students s ON s.id = l.student_id
       LEFT JOIN classes cd ON cd.id = COALESCE(
              CASE WHEN l.trang_thai = 'da_chuyen' THEN (SELECT e.class_id FROM enrollments e JOIN classes cf ON cf.id = e.class_id
                WHERE e.student_id = l.student_id AND e.status = 'active' AND cf.is_fast_track = 1 ORDER BY e.id DESC LIMIT 1) END, l.lop_dich_id)
       LEFT JOIN lo_trinh_tiep_theo lt ON lt.student_id = l.student_id AND lt.class_id = l.lop_nguon_id
      WHERE l.huong = 'fast_track' AND l.trang_thai IN ('cho', 'da_chuyen') AND c.programme_code IN ('FOU', 'BE', 'ELE') AND ${HV_DANG_HOC_SQL('s')}
        AND ${cs.sql}${o.branchId ? ' AND c.branch_id = ?' : ''}${o.classId ? ' AND l.lop_nguon_id = ?' : ''}
      GROUP BY l.student_id`,
  ).all(...cs.params, ...(o.branchId ? [o.branchId] : []), ...(o.classId ? [o.classId] : [])) as any[];
  const mt0 = mt0TheoLop(rows.map((r) => ({ sid: r.student_id, lop: r.lop_nguon_id, ct: r.programme_code })));
  const tienDo = classProgressMany([...new Set(rows.map((r) => r.lop_nguon_id as number))]);
  const homNay = demoToday();
  return rows.map((r) => {
    const { bands, goiY } = mt0.get(r.student_id)!;
    const muonNhat = tuanMuonNhatMt0({ tuanBatDauFt: r.tuan_bat_dau ?? null, tuanCuoiKhoa: tienDo.get(r.lop_nguon_id)?.finalWeekStart ?? null });
    return {
      id: r.student_id, ma: r.student_code, ten: r.full_name, lopId: r.lop_nguon_id, lopCode: r.code, ct: r.programme_code,
      daChuyen: r.trang_thai === 'da_chuyen', lopFtId: r.dich_id, lopFt: r.dich_code, lenh: r.lenh,
      mt0: goiY ? { ...bands, overall: goiY.overall } : null, goiY, moTay: !goiY && !!muonNhat && homNay > addDays(muonNhat, 6),
      ketLuan: ketLuanKyVong(r.ky_vong_dat === null ? null
        : { dat: !!r.ky_vong_dat, nguyenNhan: r.ky_vong_nguyen_nhan ?? null, mon: jsonMang(r.ky_vong_mon), ghiChu: r.ky_vong_ghi_chu ?? null, tutor: r.ky_vong_tutor ?? null }, goiY),
    };
  }).sort((a, b) => soTenViet(a.ten, b.ten));
}

/**
 * MT0 chưa huỷ của em ở LỚP NGUỒN BE/ELE (MT0 giữ `class_id` lớp thường khi nối vào lộ trình FT) + band + gợi ý — 2 câu mỗi lô.
 * Dùng chung cho panel, việc QL và hồ sơ HV (`ghiKetLuanFt`, hộp Kết luận khoá).
 */
export function mt0TheoLop(ds: readonly { sid: number; lop: number; ct: string | null }[]): Map<number, { bands: Record<RegularSkill, number | null>; goiY: GoiYKyVong | null }> {
  const conn = db();
  const nguonCua = new Map(ds.map((x) => [x.sid, x]));
  const mt0Cua = new Map<number, number>(), huyCua = new Map<number, string[]>();
  /* KY-VONG-MT0: kỹ năng Đã huỷ đọc kèm (câu con, 0 câu thêm) — `goiYKyVong` không lấy band của chúng, không Overall. */
  theoLo([...nguonCua.keys()], (lo, ph) => {
    for (const a of docNho(`SELECT a.id, a.student_id, a.class_id,
        (SELECT GROUP_CONCAT(k.skill) FROM attempt_skills k WHERE k.attempt_id = a.id AND ${DA_HUY_THAT_SQL('k')}) AS huy
        FROM assessment_attempts a WHERE a.kind = 'mt0' AND a.status != 'cancelled' AND a.student_id IN (${ph}) ORDER BY a.id`, ...lo)) if (nguonCua.get(a.student_id)?.lop === a.class_id) { mt0Cua.set(a.student_id, a.id); huyCua.set(a.id, kyNangHuy(a.huy)); }
  });
  const diem = new Map<number, Record<string, number | null>>();
  theoLo([...mt0Cua.values()], (lo, ph) => {
    for (const s of docNho(`SELECT attempt_id, skill, band FROM assessment_scores WHERE attempt_id IN (${ph})`, ...lo)) {   // TOC-DO-2511
      diem.set(s.attempt_id, { ...diem.get(s.attempt_id), [s.skill]: s.band });
    }
  });
  return new Map(ds.map((x) => {
    const m = mt0Cua.get(x.sid);
    const huy = m ? huyCua.get(m)! : [];
    const bands = assessedBands((m ? diem.get(m) : null) ?? {}) as Record<RegularSkill, number | null>;
    for (const k of REGULAR_SKILLS) if (huy.includes(k)) bands[k] = null;   // kỹ năng Đã huỷ: không hiện band (MT0 ghi W một dòng `writing`)
    return [x.sid, { bands, goiY: goiYKyVong(x.ct, bands, huy) }];
  }));
}

/** `ftDangHoc`: lớp FT em đang học (mở bảng Kết quả đầu ra) — false = lớp nguồn, em chưa chuyển (trang Cuối khoá). */
type LopKyVong = { classId: number; code: string; ftDangHoc: boolean; chua: number[]; /** Tên theo `chua`. */ tenChua: string[]; choMt0: number; /** CV-5 (N107): lớp BE/ELE nguồn — panel tại chỗ đọc / lưu theo lớp nguồn. */ nguon: number[];
  /** CV-5 (PTA rà #2448): dòng cùng nguồn với panel — mã lớp nguồn · số HV của việc (cả HV máy tự Đạt) · lớp FT đích. */ nguonCode: string; tong: number; ftCode: string | null };

/**
 * Việc QL "Kỳ vọng đầu ra · lớp · n em" (`myWork`) và chỉ số `hv-len-ft-chua-ky-vong` — CÙNG một tập: lớp có ít nhất một em có điểm MT0 và còn em
 * chưa kết luận (`chua`, kể cả em "Chờ MT0" — dòng còn tới khi hết em; em tự Đạt theo MT0 không còn). Phạm vi `request.approve`. Nhớ trong request.
 * KY-VONG-MT0 (chủ SP 14/11): em đã sang FT gom theo LỚP FT em đang học (chốt ở bảng Kết quả đầu ra lớp đó); em chưa chuyển theo lớp nguồn (Cuối khoá).
 */
export function lopKyVong(p: Principal, branchId: number | null): LopKyVong[] {
  return nho(`ky-vong:${p.userId}:${branchId ?? ''}`, () => {
    const sc = scopeFor(p, PERMISSIONS.REQUEST_APPROVE);
    if (sc.none) return [];
    const theoLop = new Map<number, { classId: number; code: string; ftDangHoc: boolean; ds: EmKyVong[] }>();
    for (const e of emKyVong({ sc, branchId })) {
      const ft = e.daChuyen && e.lopFtId !== null;
      const k = ft ? e.lopFtId! : e.lopId;
      const g = theoLop.get(k) ?? { classId: k, code: ft ? e.lopFt ?? '' : e.lopCode, ftDangHoc: ft, ds: [] };
      g.ds.push(e);
      theoLop.set(k, g);
    }
    return [...theoLop.values()].flatMap(({ ds, ...g }) => {
      const chua = ds.filter((e) => !e.ketLuan);
      if (!chua.length || !ds.some((e) => e.mt0 || e.moTay)) return [];
      return [{ ...g, chua: chua.map((e) => e.id), tenChua: chua.map((e) => e.ten), choMt0: chua.filter((e) => !e.mt0).length, nguon: [...new Set(ds.map((e) => e.lopId))],
        nguonCode: [...new Set(ds.map((e) => e.lopCode))].join(', '), tong: ds.length, ftCode: g.ftDangHoc ? g.code : null }];
    }).sort((a, b) => a.code.localeCompare(b.code, 'vi'));
  });
}

/**
 * Đợt 3 (N287 ③): người của việc Kỳ vọng mà panel lớp nguồn `classId` thuộc về — khoá `kyvong:{lớp}` theo `lopKyVong`: lớp nguồn, hoặc lớp FT HV đã sang
 * (một dòng gom HV nhiều lớp nguồn). Một câu `viec_khoa` của người đó; có dòng khác lớp nguồn thì thêm một câu `lenh_chuyen_lop`.
 */
function laNguoiKyVongCuaNguon(uid: number, classId: number): boolean {
  const lop = khoaCuaNguoi(uid, ['ky_vong'], 'kyvong:*').map((k) => Number(k.khoa.slice('kyvong:'.length))).filter(Number.isInteger);
  if (lop.includes(classId)) return true;
  if (!lop.length) return false;
  return !!db().prepare(`SELECT 1 FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ?1 AND l.huong = 'fast_track' AND l.trang_thai IN ('cho', 'da_chuyen')
      AND (l.lop_dich_id IN (SELECT value FROM json_each(?2)) OR EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id IN (SELECT value FROM json_each(?2)))) LIMIT 1`)
    .get(classId, JSON.stringify(lop));
}

/** Lớp nguồn BE/ELE + quyền Quản lý (`request.approve` ở lớp đó). */
function lopNguon(p: Principal, classId: number, doc = false): { id: number; code: string; ct: string } {
  /* PR-DON: quyền trước — người không quyền nhận 403 dù lớp có hay không (không dò được lớp tồn tại).
     Đợt 3 (N287 ③): ĐỌC panel — cả người phụ trách / theo dõi việc Kỳ vọng của đúng lớp này (một câu, chỉ khi quyền Head hỏng). */
  if (!can(p, PERMISSIONS.REQUEST_APPROVE, { classId }) && !(doc && laNguoiKyVongCuaNguon(p.userId, classId))) throw forbidden('Chỉ Head mới đánh được Kỳ vọng.');
  const c = db().prepare('SELECT id, code, programme_code FROM classes WHERE id = ?').get(classId) as any;
  if (!c) throw notFound('Không tìm thấy lớp.');
  const ct = programmeOf(c.programme_code);
  if (!ct || NGUONG_KY_VONG[ct] === undefined) throw badRequest('Chỉ lớp FOU/BE/ELE mới có Kỳ vọng.');
  return { id: c.id, code: c.code, ct };
}

/** GET panel: em của lớp + ngưỡng + lớp FT + GV cũ từng kỹ năng (khối "Lưu sẽ"). */
export function panelKyVong(p: Principal, classId: number) {
  const lop = lopNguon(p, classId, true);
  const em = emKyVong({ classId });
  /* K3-L03: kỹ năng trượt mà Lưu sẽ KHÔNG mở Case, đọc bằng chính phép lọc lúc tạo, để nút ghi đúng số Case. */
  const truot = em.flatMap((e) => (e.daChuyen && e.lopFtId && e.goiY?.monTruot.length ? [{ sid: e.id, mon: e.goiY.monTruot }] : []));
  const ftCua = truot.length ? loTrinhFt(truot.map((x) => x.sid)) : new Map<number, number>();
  const loc = locCaseSeTao(truot.flatMap((x) => (ftCua.has(x.sid) ? [{ ...x, ftCycleId: ftCua.get(x.sid)! }] : [])));
  const taoCua = new Map<number, RegularSkill[]>(), dangCo = new Map<number, RegularSkill[]>();
  for (const y of loc.moi) taoCua.set(y.d.sid, [...(taoCua.get(y.d.sid) ?? []), y.mon]);
  for (const y of loc.o) if (!loc.moi.includes(y)) dangCo.set(y.d.sid, [...(dangCo.get(y.d.sid) ?? []), y.mon]);   // N581 câu 19
  const gv = phanCongDangHieuLuc([classId], demoToday());
  return {
    /* Đợt 3: người phụ trách / theo dõi (không quyền Head) chỉ xem — panel tắt ô chọn, không nút Lưu (PUT vẫn 403). */
    sua: can(p, PERMISSIONS.REQUEST_APPROVE, { classId }),
    lop, nguong: NGUONG_KY_VONG[lop.ct], em: em.map((e) => ({ ...e, seTao: taoCua.get(e.id) ?? [], dangCo: dangCo.get(e.id) ?? [] })),
    lopFt: [...new Set(em.flatMap((e) => (e.lopFt ? [e.lopFt] : [])))].sort(),
    gvCu: Object.fromEntries(REGULAR_SKILLS.map((k) => [k, gv.get(`${classId}|${k}`)?.ten ?? null])) as Record<RegularSkill, string | null>,
  };
}

/** KY-VONG-MT0 (chủ SP 14/11): MT0 lớp thường đạt mốc = Đạt — không ghi "Không đạt" (cùng câu ở `ghiKetLuanFt`). */
export const KHONG_DAT_KHI_DAT = '{ten}: MT0 đã đạt mốc chương trình — Kết quả đầu ra là Đạt, không ghi Không đạt.';

/** Một dòng đã kiểm của "Lưu" (panel) hoặc hồ sơ HV (`ghiKetLuanFt`). */
export type DongKyVong = {
  sid: number; dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: RegularSkill[]; lyDo: string | null;
  /** N163: Học viên — số buổi Tutor / kỹ năng trượt (0 = không Case). Trung tâm / Đạt: null (Trung tâm dùng mốc cấu hình). */
  tutor?: number | null;
};
/** N163: Học viên có Case + PA Tutor khi số buổi > 0; Trung tâm luôn có. */
const coCaseKyVong = (d: Pick<DongKyVong, 'dat' | 'nguyenNhan' | 'tutor'>) => !d.dat && (d.nguyenNhan === 'trung_tam' || (d.nguyenNhan === 'hoc_sinh' && (d.tutor ?? 0) > 0));

/** Kiểm một dòng thân yêu cầu — lỗi nói tên em. */
export function kiemDongKyVong(x: any, ten: string): DongKyVong {
  if (typeof x?.dat !== 'boolean') throw loi(400, '{ten}: chọn Đạt hoặc Không đạt.', { ten });
  if (x.dat) return { sid: Number(x.sid), dat: true, nguyenNhan: null, mon: [], lyDo: null, tutor: null };
  if (x.nguyenNhan !== 'trung_tam' && x.nguyenNhan !== 'hoc_sinh') throw loi(400, '{ten}: chọn Trung tâm hoặc Học viên.', { ten });
  const mon = Array.isArray(x.mon) ? [...new Set((x.mon as unknown[]).map(String))] : [];
  if (mon.some((m) => !(REGULAR_SKILLS as readonly string[]).includes(m))) throw loi(400, '{ten}: kỹ năng không hợp lệ.', { ten });
  /* N17 (mockup cuoi-khoa khung 4): Học viên = ghi phương án, không Case → không bắt kỹ năng; Trung tâm cần kỹ năng để mở Case + Tutor. */
  if (!mon.length && x.nguyenNhan === 'trung_tam') throw loi(400, '{ten}: chọn kỹ năng chưa đạt.', { ten });
  const lyDo = chuTuDo(x.lyDo ?? null, `${ten} · Lý do`, 2000);
  if (x.nguyenNhan === 'hoc_sinh' && !lyDo) throw loi(400, '{ten}: ghi lý do.', { ten });
  /* N163 (chủ SP 08/12, PTA chốt): Học viên — số buổi Tutor / kỹ năng trượt, số nguyên 0…mốc Trung tâm; không gửi = mặc định 5 (`tutorHvMacDinh`); chỉ 0 rõ ràng mới không Case. */
  const moc = soBuoiTutor();
  const tutor = x.nguyenNhan === 'hoc_sinh' ? (x.tutor ?? tutorHvMacDinh()) : null;
  if (tutor !== null && !(Number.isInteger(tutor) && tutor >= 0 && tutor <= moc)) throw loi(400, '{ten}: số buổi {pa} là số nguyên từ 0 đến {n}.', { ten, pa: tenLoaiPa('tutor'), n: moc });
  return { sid: Number(x.sid), dat: false, nguyenNhan: x.nguyenNhan, mon: mon as RegularSkill[], lyDo: x.nguyenNhan === 'hoc_sinh' ? lyDo : null, tutor };
}

/**
 * PUT "Lưu · n em" — MỘT tx: ghi kết luận cả lô (`lo_trinh_tiep_theo`) rồi tạo Case cho em đã sang FT. Em phải thuộc lớp và có điểm MT0.
 * Đổi kết luận sau khi đã tạo Case → Case cũ GIỮ (người phụ trách tự xử lý), không tạo trùng.
 */
export function luuKyVong(p: Principal, classId: number, body: any): { luu: number; taoCase: number; boQua: number; huyCase: number; luuY: string | null; /** 43c: Case vừa tạo. */ caseIds: number[]; trung: TrungKyVong[] } {
  const lop = lopNguon(p, classId);
  const vao: any[] = Array.isArray(body?.dong) ? body.dong : [];
  if (!vao.length) throw badRequest('Chưa có HV nào để lưu.');
  if (vao.length > 500) throw badRequest('Tối đa 500 HV một lần lưu.');
  const em = new Map(emKyVong({ classId }).map((e) => [e.id, e]));
  const lech = new Set<number>();
  const tatCa = [...new Map(vao.map((x) => {
    const e = em.get(Number(x?.sid));
    if (!e) throw badRequest('Học viên không có quyết định Lên FT ở lớp này.');
    if (!e.mt0 && !e.moTay) throw loi(400, '{ten}: MT0 cần ít nhất 3 kỹ năng có điểm.', { ten: e.ten });
    if (x?.dat === false && e.goiY?.dat) throw loi(400, KHONG_DAT_KHI_DAT, { ten: e.ten });
    /* Học viên không gửi kỹ năng → kỹ năng CÓ band MT0 dưới ngưỡng (kỹ năng chưa thi không tính); vẫn rỗng → 400 "chọn kỹ năng". */
    const thieu = x?.nguyenNhan === 'hoc_sinh' && !(Array.isArray(x.mon) && x.mon.length) && !!e.goiY;
    const d = kiemDongKyVong(thieu ? { ...x, mon: e.goiY!.monTruot } : x, e.ten), nay = khoaKetLuan(e.ketLuan);
    if (x.cu !== undefined && khoaKetLuan(x.cu) !== nay && khoaKetLuan({ ...d, ghiChu: d.lyDo }) !== nay) lech.add(e.id); else lech.delete(e.id);
    return [e.id, d] as const;
  })).values()];
  const dong = tatCa.filter((d) => !lech.has(d.sid)), trung = lech.size ? aiVuaChot(classId, [...lech]) : [];
  if (!dong.length) return { luu: 0, taoCase: 0, boQua: 0, huyCase: 0, luuY: null, caseIds: [], trung };
  return tx(() => {
    const now = nowIso();
    chenNhieuDong(
      'INSERT INTO lo_trinh_tiep_theo (student_id, class_id, huong, ky_vong_dat, ky_vong_nguyen_nhan, ky_vong_mon, ky_vong_ghi_chu, ky_vong_tutor, updated_by, created_at, updated_at)',
      dong.map((d) => [d.sid, classId, 'chua_quyet', d.dat ? 1 : 0, d.nguyenNhan, d.mon.length ? JSON.stringify(d.mon) : null, d.lyDo, d.tutor ?? null, p.userId, now, now]),
      ` ON CONFLICT(student_id, class_id) DO UPDATE SET ky_vong_dat = excluded.ky_vong_dat, ky_vong_nguyen_nhan = excluded.ky_vong_nguyen_nhan,
         ky_vong_mon = excluded.ky_vong_mon, ky_vong_ghi_chu = excluded.ky_vong_ghi_chu, ky_vong_tutor = excluded.ky_vong_tutor, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    );
    const { tao: taoCase, boQua, ids: caseIds } = taoCaseKyVong(p, emDaSangFt(dong.filter((d) => !d.dat && em.get(d.sid)!.daChuyen && em.get(d.sid)!.lopFtId).map((d) => ({ ...d, fromClassId: classId, ftClassId: em.get(d.sid)!.lopFtId! }))));
    const { huy: huyCase, giu } = huyCaseKyVongKhongCon(p.userId, dong);   // VH3 #5
    viecPhKetLuanFt(p, classId, dong);   // N178
    writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.ky_vong_lop', entityType: 'class', entityId: classId, entityLabel: lop.code,
      after: { hv: dong.map((d) => d.sid), dat: dong.filter((d) => d.dat).length, khongDat: dong.filter((d) => !d.dat).length, taoCase, boQua, huyCase, giuCase: giu } });
    return { luu: dong.length, taoCase, boQua, huyCase, luuY: luuYGiuCaseKyVong(giu), caseIds, trung };
  });
}

/** Đợt 71a: HV mà người khác đã chốt khác đi từ lúc mở khung (`cu` của dòng ≠ bản đang lưu): không ghi, không tạo Case, web hiện hai bản để chọn. Không gửi `cu` (hồ sơ HV, chốt Cuối khoá, trang cũ) thì không so. */
export type TrungKyVong = { sid: number; ai: string | null; luc: string };
/** Một kết luận viết gọn để so; chưa ai chốt (trống, hoặc máy tự suy) = ''. */
export const khoaKetLuan = (k: any): string => (!k || typeof k !== 'object' || k.tuDong ? ''
  : JSON.stringify(k.dat ? [true] : [false, k.nguyenNhan ?? null, [...(Array.isArray(k.mon) ? k.mon : [])].sort(), k.ghiChu ?? null, k.tutor ?? null]));
const aiVuaChot = (classId: number, sids: number[]): TrungKyVong[] => {
  const co = new Map<number, TrungKyVong>();
  theoLo(sids, (lo, ph) => {
    for (const r of db().prepare(`SELECT l.student_id AS sid, u.full_name AS ai, l.updated_at AS luc FROM lo_trinh_tiep_theo l LEFT JOIN users u ON u.id = l.updated_by WHERE l.class_id = ? AND l.student_id IN (${ph})`).all(classId, ...lo) as any[]) co.set(r.sid, { sid: r.sid, ai: r.ai ?? null, luc: gioVnHm(r.luc) });
  });
  return sids.map((sid) => co.get(sid) ?? { sid, ai: null, luc: '' });
};

export type DongCaseKyVong = DongKyVong & { fromClassId: number; ftClassId: number; ftCycleId: number; ngay: string };

/** HV → lộ trình FT đang chạy (một câu mỗi lô). */
function loTrinhFt(sids: readonly number[]): Map<number, number> {
  const cyc = new Map<number, number>();
  theoLo(sids, (lo, ph) => {
    for (const r of db().prepare(`SELECT id, student_id FROM learning_cycles WHERE status = 'active' AND route IS NOT NULL AND student_id IN (${ph})`).all(...lo) as any[]) cyc.set(r.student_id, r.id);
  });
  return cyc;
}

/** Gắn lộ trình FT đang chạy; em chưa có lộ trình FT bỏ qua. */
export function emDaSangFt(ds: readonly (DongKyVong & { fromClassId: number; ftClassId: number })[]): DongCaseKyVong[] {
  const ngay = demoToday();
  const cyc = loTrinhFt(ds.map((d) => d.sid));
  return ds.flatMap((d) => (cyc.has(d.sid) ? [{ ...d, ftCycleId: cyc.get(d.sid)!, ngay }] : []));
}

/* CAU-HINH-CASE-SOS: số buổi Tutor Quản trị đặt (bản gốc 10); PA đã tạo giữ số. */
const soBuoiTutor = () => mocThuong().khongDatKyVong.tutor;
/* N547: không ghi số buổi — số nằm ở cột `so_buoi`. */
const moTaKem = () => `${tenLoaiPa('tutor')} · tính vào buổi Free, có lương GV`;
/** Số buổi PA Tutor của một dòng: Trung tâm = mốc cấu hình; Học viên = số Quản lý chọn (N163). */
const buoiCua = (d: Pick<DongKyVong, 'nguyenNhan' | 'tutor'>) => (d.nguyenNhan === 'hoc_sinh' ? d.tutor ?? 0 : soBuoiTutor());

/**
 * Kỹ năng nào Lưu sẽ mở Case: bỏ kỹ năng đã có Case Kỳ vọng ở lộ trình này (bất kỳ trạng thái), rồi bỏ kỹ năng đang có Case mở cùng khoá (vd Case Mock).
 * `o` = trước khi so Case đang mở, `moi` = sẽ mở, `coSan` = Case cùng khoá. Tối đa hai câu mỗi lô. Panel đếm và lúc tạo dùng CHUNG hàm này (K3-L03).
 */
function locCaseSeTao<D extends { sid: number; ftCycleId: number; mon: readonly RegularSkill[] }>(ds: readonly D[]) {
  const conn = db();
  const daCo = new Set<string>();
  theoLo([...new Set(ds.map((d) => d.sid))], (lo, ph) => {
    for (const r of conn.prepare(`SELECT student_id, cycle_id, category FROM sos_cases WHERE origin_kind = 'chuyen_cap' AND title LIKE 'Kỳ vọng đầu ra%' AND COALESCE(system_close_reason, '') != 'ky_vong_doi' AND student_id IN (${ph})`)
      .all(...lo) as any[]) daCo.add(`${r.student_id}:${r.cycle_id}:${r.category}`);
  });
  /* Mọi đường ghi đều bắt ít nhất một kỹ năng (`kiemDongKyVong`); dòng ghi trước PR-KV có thể rỗng → không có kỹ năng để mở Case. */
  const o = ds.flatMap((d) => d.mon.flatMap((m) => {
    const skill = kyNangLopDich(m, true), category: string = categoryOf(skill) ?? skill;
    if (daCo.has(`${d.sid}:${d.ftCycleId}:${category}`)) return [];
    return [{ d, mon: m, skill, category, khoa: caseDedupKey({ category: category as any, studentId: d.sid, cycleId: d.ftCycleId })! }];
  }));
  const coSan = new Map<string, { id: number; status: string }>();
  theoLo(o.map((y) => y.khoa), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, status, dedup_key FROM sos_cases WHERE dedup_key IN (${ph})`).all(...lo) as any[]) coSan.set(r.dedup_key, { id: r.id, status: r.status });
  });
  return { o, coSan, moi: o.filter((y) => !coSan.has(y.khoa) || coSan.get(y.khoa)!.status === 'done') };
}

/**
 * Case "Kỳ vọng đầu ra chưa đạt…" ở lộ trình FT (T49, §3) — THEO LÔ, trong tx nơi gọi. Trung tâm: mỗi kỹ năng một Case + PA Tutor (số buổi cấu hình)
 * (`chenPa`; Người dạy = GV cũ dạy kỹ năng đó ở lớp BE/ELE, hết phân công → trống; việc Kết quả theo `nguoiGiuKetQua` = GVBM Case). Học viên: không Case
 * (N17 — phương án ghi ở `ky_vong_ghi_chu`). Chủ Case = GVBM kỹ năng đó ở lớp FT (`suggestCaseOwner`). Một lần cho mỗi (lộ trình, kỹ năng) — đã có Case "Kỳ vọng
 * đầu ra…" bất kỳ trạng thái thì không tạo lại; Case đang mở cùng khoá (vd Case Mock) thì giữ, không gắn PA. Trả số Case mới + số em bị bỏ qua vì vậy (`boQua`).
 */
export function taoCaseKyVong(p: Principal, tatCa: readonly DongCaseKyVong[]): { tao: number; boQua: number; ids: number[] } {
  /* N17 (chủ SP 25/10, quy chế lớp thường mục IV): Học viên = ghi phương án, KHÔNG Case — chỉ Trung tâm có Case + Tutor. */
  /* N163 (chủ SP 08/12): Học viên có số buổi Tutor > 0 cũng Case + PA Tutor (đúng số buổi đó), cùng đường Trung tâm. */
  const ds = tatCa.filter(coCaseKyVong);
  if (!ds.length) return { tao: 0, boQua: 0, ids: [] };
  const conn = db();
  const { o, moi, coSan } = locCaseSeTao(ds);
  if (!o.length) return { tao: 0, boQua: 0, ids: [] };
  /* Khoá chống trùng: Case đang mở → giữ (bỏ qua); Case đã đóng → nhả khoá, Case mới nối `previous_case_id` (hiếm — từng câu). */
  const boQua = new Set(o.filter((y) => !moi.includes(y)).map((y) => y.d.sid)).size;
  for (const y of moi) if (coSan.has(y.khoa)) conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?').run(nowIso(), coSan.get(y.khoa)!.id);
  if (!moi.length) return { tao: 0, boQua, ids: [] };
  const chu = new Map<string, number | null>();
  const chuCase = (classId: number, category: string) => {
    const k = `${classId}:${category}`;
    if (!chu.has(k)) chu.set(k, suggestCaseOwner({ classId, category }));
    return chu.get(k)!;
  };
  const caseCua = new Map<string, number>();
  const COT = 13;
  theoLo(moi, (lo) => {
    const rows = lo.map((y) => [null, y.d.sid, y.d.ftCycleId, y.skill, y.category, 'chuyen_cap', y.d.ngay, 'in_progress', y.khoa, `Kỳ vọng đầu ra chưa đạt · ${tenMon(null, y.skill)}`,
      coSan.get(y.khoa)?.id ?? null, chuCase(y.d.ftClassId, y.category), nowIso()]);
    for (const r of conn.prepare(
      `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, origin_kind, detected_at, status, dedup_key, title, previous_case_id, owner_user_id, created_at)
       VALUES ${rows.map(() => `(${Array(COT).fill('?').join(',')})`).join(',')} RETURNING id, dedup_key`,
    ).all(...rows.flat()) as any[]) caseCua.set(r.dedup_key, Number(r.id));
  }, Math.floor(THAM_SO_TOI_DA / COT));
  const gvCu = new Map<string, Map<string, { userId: number }>>();
  for (const ng of new Set(moi.map((y) => y.d.ngay))) gvCu.set(ng, phanCongDangHieuLuc([...new Set(moi.map((y) => y.d.fromClassId))], ng));
  const pa: DongPa[] = [], moc: unknown[][] = [];
  for (const y of moi) {
    const caseId = caseCua.get(y.khoa)!;
    pa.push({
      caseId, kind: 'tutor', description: moTaKem(), soBuoi: buoiCua(y.d), performerUserId: gvCu.get(y.d.ngay)?.get(`${y.d.fromClassId}|${y.mon}`)?.userId ?? null,
      recordedBy: p.userId, status: 'started', startedDate: y.d.ngay, confirmedBy: p.userId, confirmedAt: nowIso(),
      cycleStartedOn: y.d.ngay, actionDue: hanKyGhiKetQua(y.d.ngay, null, buoiCua(y.d)),   // N131 ①: một buổi → kỳ 1 tuần
    });
    moc.push([caseId, 'opened', y.d.ngay, `Kỳ vọng đầu ra chưa đạt (${y.d.nguyenNhan === 'hoc_sinh' ? 'Học viên' : 'Trung tâm'}) — Tutor ${buoiCua(y.d)} buổi`, p.userId, nowIso(), `ky-vong:${caseId}`]);
  }
  chenPa(conn, pa);
  chenNhieuDong('INSERT OR IGNORE INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key)', moc);
  dongBoTrangThaiCaseLo([...caseCua.values()]);
  return { tao: moi.length, boQua, ids: [...caseCua.values()] };
}

// ------------------------------------------------------------------ OV-3c: Kết quả đầu ra lớp trước ở hồ sơ lớp FT (đặc tả OV 3.1, 4; mockup M2 §5)

/** Số ngày một đợt còn hiện: vào lớp FT thứ Hai tuần T → hiện tới hết Chủ nhật tuần T + 3 (4 tuần). */
export const KQDR_HIEN_NGAY = 27;
const CT_NGUON = ['FOU', 'BE', 'ELE'];

/**
 * Em ĐANG HỌC lớp FT (tham số 1) vào lớp từ ngày (tham số 2) trở đi, lượt ghi danh LIỀN TRƯỚC là lớp FOU/BE/ELE đã chuyển đi — đọc theo ghi danh
 * (em chuyển bằng `applyTransition` không có lệnh vẫn có). CÙNG nguồn cho bảng (`kqdrLopFt`) và số đợt ở đầu trang (`daiLop`).
 */
const emKqdrFt = (vao: string) => `FROM enrollments e
  JOIN classes f ON f.id = e.class_id AND f.is_fast_track = 1
  JOIN students s ON s.id = e.student_id
  JOIN enrollments n ON n.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = e.student_id AND x.id < e.id)
  JOIN classes c ON c.id = n.class_id
  LEFT JOIN lo_trinh_tiep_theo lt ON lt.student_id = e.student_id AND lt.class_id = c.id
 WHERE e.class_id = ? AND e.status = 'active' AND ${vao} AND n.status = 'transferred'
   AND c.programme_code IN (${CT_NGUON.map((x) => `'${x}'`).join(', ')}) AND ${HV_DANG_HOC_SQL('s')}`;
export const EM_KQDR_FT_SQL = emKqdrFt('substr(e.started_at, 1, 10) >= ?');
/**
 * KET-QUA-DAU-RA-b (PTA Plan 14/11): bảng còn hiện em vào lớp FT QUÁ 4 tuần mà CHƯA CHỐT (không kết quả lưu, có lệnh Lên FT từ lớp cũ — cùng tập việc QL
 * "Kỳ vọng", `emKyVong`) — việc luôn mở ra đủ em cần chốt. Em tự Đạt theo MT0 bỏ ở `kqdrLopFt` (cần MT0, không lọc được bằng SQL).
 */
const EM_KQDR_FT_CHUA_CHOT_SQL = emKqdrFt(`(substr(e.started_at, 1, 10) >= ? OR (lt.ky_vong_dat IS NULL AND EXISTS (SELECT 1 FROM lenh_chuyen_lop l
    WHERE l.student_id = e.student_id AND l.lop_nguon_id = c.id AND l.huong = 'fast_track' AND l.trang_thai IN ('cho', 'da_chuyen'))))`);

/** Bảng vai đặc tả OV mục 2: Kết quả đầu ra — Admin "—". Người xem được lớp (`attempt.view`) trừ tài khoản chỉ có vai Admin / BPXL (BPXL-1, N57). */
export const laChiAdmin = (p: Principal) => !p.roleKeys.some((k) => k !== 'office_admin' && k !== 'scheduler');
const xemKqdrLopFt = (p: Principal, classId: number) => !laChiAdmin(p) && can(p, PERMISSIONS.ATTEMPT_VIEW, { classId });

/**
 * GET `/classes/:id/ket-qua-dau-ra` — mỗi chương trình nguồn một bảng (FOU · BE · ELE), nhóm con theo đợt (= ngày vào lớp FT). Chỉ ĐỌC; chỉ giá trị
 * QL đã chốt (`ky_vong_*`) — đề xuất GVCN (`kq_de_xuat_*`) không ra khỏi máy chủ. Theo lô: em · MT0 (2) · Final (2) · Case — không N+1.
 */
export function kqdrLopFt(p: Principal, classId: number) {
  if (!xemKqdrLopFt(p, classId)) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
  const conn = db();
  const homNay = demoToday();
  const rows = conn.prepare(
    `SELECT e.student_id, s.full_name, substr(e.started_at, 1, 10) AS vao, c.id AS lop_id, c.code, c.programme_code,
            lt.ky_vong_dat, lt.ky_vong_nguyen_nhan, lt.ky_vong_mon, lt.ky_vong_ghi_chu, lt.ky_vong_tutor,
            (SELECT l.tuan_bat_dau FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.lop_nguon_id = c.id AND l.huong = 'fast_track'
              AND l.trang_thai IN ('cho', 'da_chuyen') ORDER BY l.id DESC LIMIT 1) AS tuan_lenh,
            (SELECT l.nhan_xet_chung FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.lop_nguon_id = c.id AND l.trang_thai != 'huy'
              ORDER BY l.id DESC LIMIT 1) AS ban_giao,
            (SELECT MAX(a.id) FROM assessment_attempts a WHERE a.student_id = e.student_id AND a.class_id = c.id AND a.kind = 'final' AND a.status != 'cancelled') AS final_id
       ${EM_KQDR_FT_CHUA_CHOT_SQL}`,
  ).all(classId, addDays(homNay, -KQDR_HIEN_NGAY)) as any[];
  if (!rows.length) return { bang: [] };
  const mt0 = mt0TheoLop(rows.map((r) => ({ sid: r.student_id, lop: r.lop_id, ct: r.programme_code })));
  const final = tyLeTongLo(rows.flatMap((r) => (r.final_id ? [r.final_id] : [])));
  const caseCua = new Map<number, { id: number; mon: string }[]>();
  theoLo(rows.map((r) => r.student_id), (lo, ph) => {
    for (const c of conn.prepare(`SELECT id, student_id, category FROM sos_cases WHERE origin_kind = 'chuyen_cap' AND title LIKE 'Kỳ vọng đầu ra%' AND student_id IN (${ph}) ORDER BY id`)
      .all(...lo) as any[]) caseCua.set(c.student_id, [...(caseCua.get(c.student_id) ?? []), { id: c.id, mon: c.category }]);
  });
  const bang = new Map<string, { ct: string; lop: Map<number, string>; dot: Map<string, unknown[]> }>();
  const moc = addDays(homNay, -KQDR_HIEN_NGAY);
  /* Quyền chốt (`ghiKetLuanFt`: `request.approve` của em) theo lớp cũ — vài lớp, không câu SQL (phạm vi từ phiên). */
  const chotCua = new Map<number, boolean>();
  const chotDuoc = (lop: number) => { if (!chotCua.has(lop)) chotCua.set(lop, can(p, PERMISSIONS.REQUEST_APPROVE, { classId: lop })); return chotCua.get(lop)!; };
  for (const r of [...rows].sort((a, b) => a.vao.localeCompare(b.vao) || soTenViet(a.full_name, b.full_name))) {
    const { bands, goiY } = mt0.get(r.student_id)!;
    const kqdr = ketLuanKyVong(r.ky_vong_dat === null ? null
      : { dat: !!r.ky_vong_dat, nguyenNhan: r.ky_vong_nguyen_nhan ?? null, mon: jsonMang(r.ky_vong_mon), ghiChu: r.ky_vong_ghi_chu ?? null, tutor: r.ky_vong_tutor ?? null }, goiY);
    if (r.vao < moc && kqdr) continue;   // quá 4 tuần: chỉ còn em chưa chốt (em tự Đạt theo MT0 thì thôi)
    const b = bang.get(r.programme_code) ?? { ct: r.programme_code, lop: new Map(), dot: new Map() };
    bang.set(r.programme_code, b);
    b.lop.set(r.lop_id, r.code);
    const f = r.final_id ? final.get(r.final_id) : undefined;
    /* N22 ② (P9b): MT0 quá tuần muộn nhất (tuần 2 FT — tuần của lệnh Lên FT như `ghiKetLuanFt`; không lệnh thì ngày vào lớp FT) vẫn < 3 kỹ năng có band
       → QL tự đánh. Máy chủ kiểm lại khi lưu. */
    const muonNhat = tuanMuonNhatMt0({ tuanBatDauFt: r.tuan_lenh ?? r.vao, tuanCuoiKhoa: null });
    b.dot.set(r.vao, [...(b.dot.get(r.vao) ?? []), {
      id: r.student_id, ten: r.full_name, lopCu: { id: r.lop_id, code: r.code },
      final: f?.tyLe ?? null, finalDat: f?.tyLe == null ? null : f.tyLe >= f.nguong, nguong: f?.nguong ?? null, mocNguong: f?.mocNguong ?? null,
      mt0: goiY ? { ...bands, overall: goiY.overall, dat: goiY.dat, monTruot: goiY.monTruot } : null,
      kqdr, case: caseCua.get(r.student_id) ?? [], banGiao: r.ban_giao ?? null,
      /** KET-QUA-DAU-RA-b: người xem chốt / sửa được (QL, Quản trị) · chốt được khi chưa đủ MT0 (`moTay`). */
      chotDuoc: chotDuoc(r.lop_id), moTay: !goiY && !!muonNhat && homNay > addDays(muonNhat, 6),
    }]);
  }
  return {
    bang: [...bang.values()].sort((a, b) => CT_NGUON.indexOf(a.ct) - CT_NGUON.indexOf(b.ct)).map((b) => ({
      ct: b.ct, lop: [...b.lop].map(([id, code]) => ({ id, code })).sort((x, y) => x.code.localeCompare(y.code, 'vi')),
      /* `hienToi` null = đợt đã quá 4 tuần, còn vì em chưa chốt. */
      dot: [...b.dot].map(([vao, em]) => ({ vao, hienToi: vao < moc ? null : addDays(vao, KQDR_HIEN_NGAY), em })),
    })),
  };
}

// ------------------------------------------------------------------ VH3 #5 (PTA chốt 02/12): đổi Kỳ vọng → Case máy tạo chưa ghi nhận huỷ theo · Hoàn tác đúng bản ghi

/** Case Kỳ vọng đầu ra (máy tạo từ "Không đạt · Trung tâm", `taoCaseKyVong`). `sc` = bí danh `sos_cases`. */
const KV_CASE = (sc: string) => `${sc}.origin_kind = 'chuyen_cap' AND ${sc}.title LIKE 'Kỳ vọng đầu ra%'`;
/**
 * Case Kỳ vọng CHƯA CÓ GHI NHẬN: chỉ PA Tutor máy gán đang chạy, chưa kết quả / sửa PA / tệp / nguyên nhân / mốc nào ngoài "mở", không việc nối.
 * Có một trong các thứ đó = đã có người làm → GIỮ, báo người sửa một câu.
 */
const KV_CHUA_GHI = (sc: string) => `(NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = ${sc}.id AND (iv.kind != 'tutor' OR iv.status NOT IN ('planned', 'started')))
  AND (SELECT COUNT(*) FROM case_interventions iv WHERE iv.case_id = ${sc}.id) <= 1
  AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.case_id = ${sc}.id OR f.intervention_id IN (SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ${sc}.id))
  AND NOT EXISTS (SELECT 1 FROM case_intervention_revisions r WHERE r.case_id = ${sc}.id OR r.intervention_id IN (SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ${sc}.id))
  AND NOT EXISTS (SELECT 1 FROM attachments t WHERE (t.owner_type = 'sos_case' AND t.owner_id = ${sc}.id)
    OR (t.owner_type = 'case_intervention' AND t.owner_id IN (SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ${sc}.id)))
  AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = ${sc}.id)
  AND NOT EXISTS (SELECT 1 FROM case_milestones m WHERE m.case_id = ${sc}.id AND m.kind != 'opened')
  AND NOT EXISTS (SELECT 1 FROM task_case_links tl WHERE tl.case_id = ${sc}.id)
  AND NOT EXISTS (SELECT 1 FROM task_students ts WHERE ts.case_id = ${sc}.id OR ts.intervention_id IN (SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ${sc}.id))
  AND NOT EXISTS (SELECT 1 FROM tasks tk WHERE tk.source_sos_case_id = ${sc}.id)
  AND NOT EXISTS (SELECT 1 FROM case_sources cs WHERE cs.case_id = ${sc}.id))`;

/**
 * Kết luận mới của các em → Case Kỳ vọng đang mở mà kết luận mới KHÔNG còn cần (Đạt / Học viên / bỏ kỹ năng đó): chưa ghi nhận → huỷ (đóng hệ thống
 * `ky_vong_doi`, PA "đã huỷ", không vào Hiệu quả PA); đã ghi nhận → giữ, đếm vào `giu`. Một câu đọc cho cả lô. Trong giao dịch của nơi gọi.
 */
export function huyCaseKyVongKhongCon(actor: number | null, ds: readonly Pick<DongKyVong, 'sid' | 'dat' | 'nguyenNhan' | 'mon' | 'tutor'>[]): { huy: number; giu: number } {
  if (!ds.length) return { huy: 0, giu: 0 };
  const can = new Map(ds.map((d) => [d.sid, new Set(coCaseKyVong(d) ? d.mon.map((m) => categoryOf(kyNangLopDich(m, true)) ?? kyNangLopDich(m, true)) : [])]));
  const conn = db();
  const mo: { id: number; sid: number; category: string; chua: number }[] = [];
  theoLo([...can.keys()], (lo, ph) => {
    mo.push(...conn.prepare(`SELECT sc.id, sc.student_id AS sid, sc.category, ${KV_CHUA_GHI('sc')} AS chua FROM sos_cases sc
      WHERE sc.student_id IN (${ph}) AND sc.status != 'done' AND ${KV_CASE('sc')}
        AND sc.cycle_id = (SELECT cy.id FROM learning_cycles cy WHERE cy.student_id = sc.student_id AND cy.status = 'active' AND cy.route IS NOT NULL ORDER BY cy.id DESC LIMIT 1)`).all(...lo) as any[]);   // rà #2596 ③: chỉ lộ trình FT đang chạy (như `emDaSangFt`)
  });
  const thua = mo.filter((c) => !can.get(c.sid)?.has(c.category));
  const huy = thua.filter((c) => c.chua);
  const on = demoToday();
  for (const sid of new Set(huy.map((c) => c.sid))) {
    closeCasesBySystem({ actorUserId: actor, studentId: sid, reason: 'ky_vong_doi', on, caseIds: huy.filter((c) => c.sid === sid).map((c) => c.id) });
  }
  return { huy: huy.length, giu: thua.length - huy.length };
}

/**
 * N178 (chủ SP 08/12 khuya, ý 17.4 #2): kết luận FT "Không đạt kỳ vọng" → MỘT việc lẻ máy sinh cho TVV của em "Trao đổi với PH · kết luận FT" (+ chuông).
 * Việc là dòng `tasks` nối em bằng (`tuyen_loai` 'ket_luan_ft', `tuyen_khoa` = id HV) — đi khung việc giao tay (sửa / xoá / Hoàn tác như việc máy sinh khác).
 *  · Không đạt: em đã có việc (mở / đã xong) → không sinh trùng; việc máy đã Dừng hẳn vì đổi kết luận → mở lại. Người nhận: TVV còn vai → Lead TVV → Head chi nhánh lớp.
 *  · Kết luận khác (Đạt / bỏ kết luận): việc còn mở → Dừng hẳn (hệ thống), giữ lịch sử.
 * TRONG tx của nơi gọi (Hoàn tác = bản chụp `dongChupKyVong`). Câu: việc đã có · [dừng / mở lại] · [sinh: em + lớp · mã · ghi · id · HV · audit · chuông].
 * ponytail: khoá theo HV (không theo lớp nguồn) — em lên FT hai lần từ hai lớp BE/ELE dùng chung một việc; tách khoá khi thật có ca đó.
 */
export const TUYEN_KET_LUAN_FT = 'ket_luan_ft';
export function viecPhKetLuanFt(p: Principal, classId: number, ds: readonly { sid: number; dat: boolean | null; nguyenNhan?: string | null; mon?: readonly string[]; lyDo?: string | null; tutor?: number | null }[]): { tao: number; dung: number } {
  if (!ds.length) return { tao: 0, dung: 0 };
  const conn = db();
  const co = new Map((conn.prepare(`SELECT t.id, t.tuyen_khoa AS k, t.progress, t.title, t.assignee_user_id AS u, (SELECT h.reason FROM task_history h WHERE h.task_id = t.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1) AS ly_do
      FROM tasks t WHERE t.tuyen_loai = ? AND t.tuyen_khoa IN (${DS_JSON}) ORDER BY t.id`).all(TUYEN_KET_LUAN_FT, JSON.stringify(ds.map((d) => d.sid))) as any[])
    .map((r) => [r.k as number, { ...r, l: TUYEN_KET_LUAN_FT, con_mo: 0, con_tong: 0, mo_tay: 0 } as DongChinh & { title: string; u: number | null }]));
  const khongDat = new Set(ds.filter((d) => d.dat === false).map((d) => d.sid));
  const dung = [...co.values()].filter((c) => !khongDat.has(c.k) && c.progress !== 'done' && c.progress !== 'stopped');
  dungViecChinh(dung, 'Kết luận FT đã đổi — không còn Không đạt kỳ vọng.');
  const moLai = moLaiViecChinh([...co.values()].filter((c) => khongDat.has(c.k)));
  const moi = ds.filter((d) => d.dat === false && !co.has(d.sid));
  const nhan: { id: number; sid: number; tieuDe: string; u: number | null }[] = [];
  if (moi.length) {
    const lop = conn.prepare('SELECT code, branch_id AS cn, programme_code AS ct FROM classes WHERE id = ?').get(classId) as { code: string; cn: number | null; ct: string | null };
    const mt0 = mt0TheoLop(moi.map((d) => ({ sid: d.sid, lop: classId, ct: lop.ct })));   // Đợt 6 (N317 ②): MT0 của em trong Mô tả — cả lô, 2 câu
    /* Đợt 6 (mockup v48 khung 3): "MT0: Overall x / kỳ vọng y" · "Thiếu: kỹ năng **band** −x" (thấp trước). MT0 chưa có Overall → không dòng nào (Mô tả như cũ). */
    const nguong = NGUONG_KY_VONG[programmeOf(lop.ct) ?? ''];
    const dongMt0 = (m: { bands: Record<RegularSkill, number | null>; goiY: GoiYKyVong | null } | undefined): string[] => {
      if (!m?.goiY || m.goiY.overall == null || nguong === undefined) return [];
      const thieu = m.goiY.monTruot.map((k) => ({ k, b: m.bands[k]! })).sort((x, y) => x.b - y.b);
      return [`- MT0: Overall **${m.goiY.overall}** / kỳ vọng ${nguong}`,
        ...(thieu.length ? [`- Thiếu: ${thieu.map((x) => `${tenMon(null, x.k)} **${fmtBand(x.b)}** −${fmtBand(nguong - x.b)}`).join(' · ')}`] : [])];
    };
    const ten = new Map<number, { ten: string; tvv: number | null }>();
    theoLo(moi.map((d) => d.sid), (lo, ph) => {
      for (const r of conn.prepare(`SELECT id, full_name, consultant_user_id FROM students WHERE id IN (${ph})`).all(...lo) as any[]) ten.set(r.id, { ten: r.full_name, tvv: r.consultant_user_id ?? null });
    });
    const daTinh = new Map<number | null, number | null>();   // một lần mỗi TVV (cả lớp thường chung vài TVV)
    const nguoi = (tvv: number | null) => daTinh.get(tvv) ?? daTinh.set(tvv, tvv && tvvConVai(tvv, lop.cn) ? tvv : leadTvvCua(lop.cn) ?? headCua(lop.cn)).get(tvv)!;
    const han = hanChuNhat(demoToday());
    const luc = nowIso();
    const ma = maMoi(moi.length);
    const dong = moi.map((d, i) => {
      const e = ten.get(d.sid)!;
      const kv = { dat: false, nguyenNhan: (d.nguyenNhan ?? null) as DongKyVong['nguyenNhan'], tutor: d.tutor };
      const moTa = [`**${e.ten}** · ${lop.code}`, `- Kết luận FT: Không đạt kỳ vọng${d.nguyenNhan === 'trung_tam' ? ' · Trung tâm' : d.nguyenNhan === 'hoc_sinh' ? ' · Học viên' : ''}`,
        ...dongMt0(mt0.get(d.sid)),
        /* Đợt 6 (mockup v48 khung 3): có Case + PA Tutor → "Phương án: Học Tutor · n buổi · kỹ năng" thay dòng Kỹ năng; không PA → giữ dòng Kỹ năng như cũ. */
        ...(d.mon?.length ? [coCaseKyVong(kv) ? `- Phương án: ${tenLoaiPa('tutor')} · ${buoiCua(kv)} buổi · ${d.mon.map((m) => tenMon(null, m)).join(', ')}`
          : `- Kỹ năng: ${d.mon.map((m) => tenMon(null, m)).join(', ')}`] : []), ...(d.lyDo ? [`- Lý do: ${d.lyDo}`] : [])].join('\n');
      const u = nguoi(e.tvv), tieuDe = `Trao đổi với PH · kết luận FT · ${e.ten}`;
      return { sid: d.sid, tieuDe, u, row: [ma[i], tieuDe, 'branch_ops', 'long_term', lop.cn, u, han, 'not_started', moTa, 'tuyen', p.userId, luc, 'bao-ph', classId, TUYEN_KET_LUAN_FT, d.sid] };
    });
    chenNhieuDong(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, note, source_type, created_by, created_at,
        hang_muc, class_id, tuyen_loai, tuyen_khoa)`, dong.map((d) => d.row));
    const id = new Map((conn.prepare(`SELECT id, code FROM tasks WHERE code IN (${DS_JSON})`).all(JSON.stringify(ma)) as { id: number; code: string }[]).map((r) => [r.code, r.id]));
    chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', dong.map((d, i) => [id.get(ma[i]), d.sid, luc]));
    writeAuditLo(dong.map((d, i) => ({ actorUserId: p.userId, action: 'mgmt_task.create', entityType: 'task', entityId: id.get(ma[i])!, entityLabel: d.tieuDe })));
    nhan.push(...dong.map((d, i) => ({ id: id.get(ma[i])!, sid: d.sid, tieuDe: d.tieuDe, u: d.u })));
  }
  for (const c of moLai) nhan.push({ id: c.id, sid: c.k, tieuDe: co.get(c.k)!.title, u: co.get(c.k)!.u });
  /* Một chuông mỗi người nhận (lưu cả lớp: TVV nhiều HV → một tin, không một câu mỗi HV). */
  const luc = nowIso();
  for (const u of new Set(nhan.map((n) => n.u))) if (u && u !== p.userId) {
    const cua = nhan.filter((n) => n.u === u);
    notify({ nhom: 'viec', userId: u, kind: 'giao_viec', title: `Việc mới · ${cua.length === 1 ? tenTin('van_hanh', cua[0].tieuDe) : `Trao đổi với PH · Kết luận FT · ${cua.length} HV: ${cua.map((n) => n.tieuDe.split(' · ').at(-1)).join(', ')}`}`.slice(0, 300), entityType: 'task', entityId: cua[0].id,
      dedupKey: `kl-ft:${cua[0].id}:${luc}`, duong: cua.length === 1 ? `/cong-viec?viec=mgmt:${cua[0].id}` : '/cong-viec' });
  }
  return { tao: nhan.length, dung: dung.length };
}

/** Câu báo người sửa khi còn Case Kỳ vọng đã có ghi nhận (giữ). */
export const luuYGiuCaseKyVong = (giu: number) => (giu ? `Còn ${giu} Case Kỳ vọng đã có ghi nhận — giữ nguyên, người phụ trách xử lý.` : null);

export const LOAI_KY_VONG = 'ky_vong.luu';
/** Nhóm dòng chụp cho Hoàn tác một lần lưu Kỳ vọng — kết luận (em × lớp nguồn) + Case Kỳ vọng của em và các bảng con chúng đổi. */
function dongChupKyVong(sids: readonly number[], classIds: readonly number[]): DongChup[] {
  const q = (n: number) => Array.from({ length: n }, () => '?').join(',');
  const em = `IN (${q(sids.length)})`;
  const caseKv = `case_id IN (SELECT id FROM sos_cases WHERE student_id ${em} AND ${KV_CASE('sos_cases')})`;
  return [
    { bang: 'lo_trinh_tiep_theo', dk: `student_id ${em}${classIds.length ? ` AND class_id IN (${q(classIds.length)})` : ''}`, args: [...sids, ...classIds], k: 'ca' },
    { bang: 'sos_cases', dk: `student_id ${em} AND ${KV_CASE('sos_cases')}`, args: [...sids], k: 'ca' },
    { bang: 'case_interventions', dk: caseKv, args: [...sids], k: 'ca' },
    { bang: 'case_milestones', dk: caseKv, args: [...sids], k: 'ca' },
    { bang: 'sos_case_history', dk: caseKv, args: [...sids], k: 'them' },
    { bang: 'journey_events', dk: `student_id ${em}`, args: [...sids], k: 'them' },
    { bang: 'notifications', dk: `entity_type = 'sos_case' AND entity_id IN (SELECT id FROM sos_cases WHERE student_id ${em} AND ${KV_CASE('sos_cases')})`, args: [...sids], k: 'them' },
    /* N178: việc "Trao đổi với PH · kết luận FT" của em (việc + HV + lịch sử tiến độ + chuông). */
    { bang: 'tasks', dk: `tuyen_loai = '${TUYEN_KET_LUAN_FT}' AND tuyen_khoa ${em}`, args: [...sids], k: 'ca' },
    ...['task_students', 'task_history'].map((bang) => ({ bang, dk: `task_id IN (SELECT id FROM tasks WHERE tuyen_loai = '${TUYEN_KET_LUAN_FT}' AND tuyen_khoa ${em})`, args: [...sids], k: 'them' as const })),
    { bang: 'notifications', dk: `entity_type = 'task' AND entity_id IN (SELECT id FROM tasks WHERE tuyen_loai = '${TUYEN_KET_LUAN_FT}' AND tuyen_khoa ${em})`, args: [...sids], k: 'them' },
    /* S5 L44: chuông Dừng hẳn / mở lại việc chính gửi người phụ trách + theo dõi — khoá `gv:van_hanh:{id}:…` (không entity task), đọc theo khoảng khoá trên chỉ mục. */
    { bang: 'notifications', dk: `id IN (SELECT n.id FROM tasks t JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':' AND n.dedup_key < 'gv:van_hanh:' || t.id || ';' WHERE t.tuyen_loai = '${TUYEN_KET_LUAN_FT}' AND t.tuyen_khoa ${em})`, args: [...sids], k: 'them' },
  ];
}
/** Chạy một lần lưu Kỳ vọng có bản ghi đảo (`dao`). `doiTuong` = lớp (panel) hoặc HV (hồ sơ) — chỉ để tra lại. */
export function voiHoanTacKyVong<T extends object>(p: Principal, doiTuong: { bang: 'classes' | 'students'; id: number }, sids: readonly number[], classIds: readonly number[], fn: () => T): T & { dao?: number } {
  if (!sids.length) return fn();
  const conn = db();
  return tx(() => {
    const { kq, g } = chayCoChup(conn, dongChupKyVong(sids, classIds), fn);
    if (g.rong) return kq;
    return { ...kq, dao: luuGhiDao(conn, { loai: LOAI_KY_VONG, bang: doiTuong.bang, id: doiTuong.id, nguoi: p.userId, ghi: g }) };
  });
}
/** POST /ky-vong/hoan-tac { dao } — chỉ người đã lưu, trong `HOAN_TAC_PHUT` phút; đổi tiếp sau đó → 409 (`daoLai`). */
export function hoanTacKyVong(p: Principal, daoVao: unknown) {
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ?').get(Number(daoVao), LOAI_KY_VONG) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  daoKyVong(p, g);
  return { ok: true as const };
}
/** Đảo một lần lưu Kỳ vọng — riêng (`hoanTacKyVong`) hoặc trong lượt chốt Cuối khoá (`hoanTacChuyenNgay`, Đợt 22b). */
export function daoKyVong(p: Principal, g: BanGhiDao): void {
  const conn = db();
  if (g.nguoi !== p.userId) throw loi(403, 'Chỉ người vừa lưu Kỳ vọng hoàn tác được.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw loi(409, 'Đã quá {n} phút — sửa Kỳ vọng trực tiếp.', { n: HOAN_TAC_PHUT });
  tx(() => {
    conn.pragma('defer_foreign_keys = ON');
    daoLai(conn, g, p.userId);
    /* `hv` như lần lưu cả lớp: câu hỏi trước khi đè (`ghiKetLuanFt`) tra được giờ hoàn tác theo HV. */
    const hv = (JSON.parse(g.du_lieu) as { bang: string; truoc: { student_id: number }[] }[]).filter((m) => m.bang === 'lo_trinh_tiep_theo').flatMap((m) => m.truoc.map((d) => d.student_id));
    writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.ky_vong_hoan_tac', entityType: g.bang === 'classes' ? 'class' : 'student', entityId: g.doi_tuong_id, after: { dao: g.id, hv } });
  });
}
