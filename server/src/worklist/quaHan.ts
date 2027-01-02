/**
 * TUYẾN QUÁ HẠN · PR-B (spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 5.2; bảng luật `shared/domain/quaHan.ts`) — bước hàm đêm của MỘT chi nhánh
 * (`doiChieuSo`, ngay SAU `ghiSoViecChiNhanh` — sổ ghi trễ trước khi máy chốt):
 *  1. Tự chốt khi luật quyết được: Hỏi tình hình 7 ngày từ ngày hỏi chưa trả lời → "Không có trả lời"; Nhận thông tin: HV đã vào lớp (tuần bắt đầu MUỘN NHẤT; đổi GV:
 *     ngày thi hành muộn nhất) + 7 ngày → "Máy chốt · HV đã vào lớp". Máy chốt (xong_boi NULL); sổ tính xong muộn cho người giữ (không xoá trễ).
 *  2. Báo quá hạn ≥ 7 ngày (chỉ loại có dòng việc lưu — PTA mục 9): đọc sổ nghĩa vụ vừa ghi (một câu theo chỉ mục chi nhánh × hạn) + việc tay (`tasks`) → người theo dõi
 *     theo vai (Lead của vai ở chi nhánh, không có thì Head) thêm `viec_theo_doi` nguồn `qua_han` (đã theo dõi thì thôi) + MỘT chuông lần đầu. Việc VẪN của người giữ.
 * `goQuaHanDaXong`: dòng `qua_han` của việc đã đóng tự gỡ (một lần mỗi đêm).
 */
import { db, tx } from '../db.ts';
import { dongBoViecChinh } from './tuyenChinh.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';
import { BAO_QUA_HAN_NGAY, LUAT_QUA_HAN, NHAN_BP_SQL, NHAN_LOAI_VIEC, TEN_VIEC_NHAN_TIN, hanPhoiHop, laMeetingCx, tenBaoPh, tenHop, tenTin, tenViec, veGiBaoPh, VAI_GDCN, VAI_LEAD_TVV, duongHoSoHocVien, hanTheoNgay, ngayTheoGioVN, type VaiBaoQuaHan } from '../../../shared/domain/index.ts';
import { addDays, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { headCua } from './nguoiNhan.ts';
import { TU_GIAO_SQL } from './hieuLuc.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';   // giờ nghiệp vụ (ngày demo + giờ) — sổ so ngày xong với hôm nay nghiệp vụ
import { CHI_NHANH_EM } from '../yThuc/baoPhTvv.ts';
import { BANG_VIEC_MO, LOP_NT_SQL, VAI_BPXL, boTinSosLo, damBaoDong, tenGhiDeMap, type LoaiTheoDoi } from './giaoViec.ts';

export const NGUON_QUA_HAN = 'qua_han';
const KHONG_TRA_LOI = 'Không có trả lời';
const MAY_CHOT_NHAN_TIN = 'Hệ thống chốt · HV đã vào lớp';

/** Khoá sổ (`viec:<khoá Công việc>[~c<n>]`) → (loại việc theo dõi, id dòng). Dòng Phối hợp SOS theo lớp × việc (không id) → null (đọc riêng). */
export function viecCuaKhoa(khoa: string): { loai: LoaiTheoDoi; id: number } | null {
  const k = khoa.replace(/^viec:/, '').replace(/~c\d+$/, '');
  const m = /^(bao-ph|yt_hoi_tinh_hinh|meeting_xep_lich|meeting_ket_qua|yt_tra_lai|yt_xu_ly|yt_thuc_hien|nhan_tin|phoi_hop_viec):(\d+)/.exec(k);
  if (!m) return null;
  const loai = ({ 'bao-ph': 'bao_ph', yt_hoi_tinh_hinh: 'tinh_hinh', meeting_xep_lich: 'meeting', meeting_ket_qua: 'meeting', yt_tra_lai: 'tra_lai', yt_xu_ly: 'xu_ly',
    yt_thuc_hien: 'da_thuc_hien', nhan_tin: 'nhan_tin', phoi_hop_viec: 'phoi_hop' } as Record<string, LoaiTheoDoi>)[m[1]];
  return { loai, id: Number(m[2]) };
}

/**
 * Người nhận báo theo vai: Lead TVV / GĐCN gán chi nhánh · Lead BPXL = BPXL gán TOÀN HỆ THỐNG (N77, như `laLeadBpxl`) — còn hoạt động, sớm nhất → không có thì Head
 * chi nhánh. MỘT câu cho cả ba vai.
 */
function nguoiBaoCua(cn: number): (vai: VaiBaoQuaHan) => number | null {
  const lead = new Map<string, number>();
  for (const r of db().prepare(`SELECT r.key AS vai, MIN(ur.user_id) AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL
        AND ((r.key IN (?, ?) AND ur.branch_id = ?) OR (r.key = ? AND ur.branch_id IS NULL)) GROUP BY r.key`).all(VAI_LEAD_TVV, VAI_GDCN, cn, VAI_BPXL) as any[]) {
    lead.set(r.vai, r.u);
  }
  const head = headCua(cn);
  const theoVai: Record<VaiBaoQuaHan, string | null> = { lead_tvv: VAI_LEAD_TVV, gdcn: VAI_GDCN, lead_bpxl: VAI_BPXL, head: null };
  return (vai) => (theoVai[vai] ? lead.get(theoVai[vai]!) : undefined) ?? head;
}

/** (1) Hỏi tình hình chiều TVV → GVCN chưa trả lời quá 7 ngày từ ngày hỏi → đóng "Không có trả lời" (TVV nhận tin). GVCN đã trả lời rồi Mở lại thì giữ câu trả lời, không chốt (Đợt 42e). */
function tuChotTinhHinh(cn: number, homNay: string): number {
  const luat = LUAT_QUA_HAN.yt_hoi_tinh_hinh.tuChot!;
  const ds = (db().prepare(`SELECT t.id, t.student_id, t.nguoi_gui, t.tao_luc, s.full_name FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id
      WHERE t.trang_thai = 'mo' AND t.tra_loi_boi IS NULL AND t.chieu = 'tvv_gvcn' AND t.tao_luc < ? AND ${CHI_NHANH_EM} = ?`).all(addDays(homNay, 1 - luat.sauNgay), cn) as any[])
    .filter((r) => hanTheoNgay(ngayTheoGioVN(r.tao_luc) ?? r.tao_luc.slice(0, 10), luat.sauNgay) < homNay);
  let n = 0;
  for (const r of ds) {
    tx(() => {
      if (!db().prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'xong', tra_loi = ?, tra_loi_boi = NULL, tra_loi_luc = ? WHERE id = ? AND trang_thai = 'mo' AND tra_loi_boi IS NULL`)
        .run(luat.ketQua, mocNghiepVu(), r.id).changes) return;
      n += 1;
      writeAudit({ actorUserId: null, action: 'tinh_hinh.tu_chot', entityType: 'tinh_hinh_hoc_tap', entityId: r.id, entityLabel: `${r.full_name} · ${luat.ketQua}`,
        before: { trangThai: 'mo' }, after: { trangThai: 'xong', traLoi: luat.ketQua } });
      notify({ nhom: 'biet', userId: r.nguoi_gui, kind: 'tinh_hinh', title: `Hỏi tình hình · ${r.full_name} · ${KHONG_TRA_LOI} (hệ thống chốt sau ${luat.sauNgay} ngày)`, body: null,
        entityType: 'student', entityId: r.student_id, dedupKey: `tinh-hinh-tu-chot:${r.id}`, duong: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }) });
    });
  }
  return n;
}

/** (1) Nhận thông tin: HV đã vào lớp (tuần bắt đầu muộn nhất của HV còn trong việc; đổi GV: ngày thi hành muộn nhất) + 7 ngày → máy chốt. */
function tuChotNhanTin(cn: number, homNay: string): number {
  const luat = LUAT_QUA_HAN.nhan_tin.tuChot!;
  const ds = db().prepare(`SELECT v.id, v.loai, v.class_id,
      (SELECT MAX(l.tuan_bat_dau) FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE d.viec_id = v.id AND COALESCE(d.mau, '') != 'x') AS vao_lop,
      (SELECT MAX(p.hieu_luc) FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id WHERE d.viec_id = v.id AND COALESCE(d.mau, '') != 'x') AS thi_hanh
    FROM viec_nhan_tin v WHERE v.trang_thai = 'mo' AND v.branch_id = ?
      AND NOT EXISTS (SELECT 1 FROM viec_giao_lan g WHERE g.loai = 'nhan_tin' AND g.ref_id = v.id AND g.truong = 'mo_lai')`).all(cn) as any[];   // rà #2505 (9): người đã mở lại → máy không chốt lại
  let n = 0;
  for (const r of ds) {
    const moc = (r.loai === 'doi_gv' ? r.thi_hanh : r.vao_lop)?.slice(0, 10);
    if (!moc || hanTheoNgay(moc, luat.sauNgay) >= homNay) continue;   // rà #2505 (9): "tính cả ngày đầu" như Hỏi tình hình
    tx(() => {
      if (!db().prepare(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_boi = NULL, xong_luc = ? WHERE id = ? AND trang_thai = 'mo'`).run(mocNghiepVu(), r.id).changes) return;
      n += 1;
      db().prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('nhan_tin', ?, ?, NULL, ?)
          ON CONFLICT (loai, ref_id) DO NOTHING`).run(r.id, MAY_CHOT_NHAN_TIN, nowIso());
      writeAudit({ actorUserId: null, action: 'nhan_tin.tu_chot', entityType: 'viec_nhan_tin', entityId: r.id, entityLabel: MAY_CHOT_NHAN_TIN,
        before: { trangThai: 'mo' }, after: { trangThai: 'xong', moc } });
      dongBoViecChinh({ nhanTin: [r.id] });   // S3 D1
    });
  }
  return n;
}

/** (2) Báo quá hạn ≥ 7 ngày: sổ nghĩa vụ (chi nhánh × hạn) + việc tay → `viec_theo_doi` nguồn `qua_han` + một chuông lần đầu. */
function baoQuaHan(cn: number, homNay: string): number {
  const moc = addDays(homNay, -BAO_QUA_HAN_NGAY);
  const kieu = Object.keys(LUAT_QUA_HAN).filter((k) => LUAT_QUA_HAN[k].bao);
  const ds: { loai: LoaiTheoDoi; id: number; vai: VaiBaoQuaHan; nguoi: number | null; hv: number | null; han?: string }[] = [];
  const lopKind: { lop: number; kind: string; nguoi: number | null }[] = [];
  for (const r of db().prepare(`SELECT kieu, khoa, nguoi, hoc_vien, han FROM nghia_vu WHERE loai = 'viec' AND chi_nhanh = ? AND han <= ? AND xong_luc IS NULL AND khong_tinh IS NULL
      AND kieu IN (SELECT value FROM json_each(?))`).all(cn, moc, JSON.stringify(kieu)) as any[]) {
    const v = viecCuaKhoa(r.khoa);
    if (v) { ds.push({ ...v, vai: LUAT_QUA_HAN[r.kieu].bao!, nguoi: r.nguoi ?? null, hv: r.hoc_vien ?? null, han: r.han }); continue; }
    const pk = /^viec:phoi_hop_sos:(\d+):(.+):\d{4}-\d{2}-\d{2}/.exec(r.khoa);   // dòng GVCN theo lớp × việc → các dòng phối hợp đang chờ của lớp
    if (pk) lopKind.push({ lop: Number(pk[1]), kind: decodeURIComponent(pk[2].replace(/:u\d+$/, '').replace(/^other:/, '')), nguoi: r.nguoi ?? null });   // `:u{id}`: dòng tách theo người lúc hạn (N83)
  }
  if (lopKind.length) {
    /* Rà #2505 (7): cùng điều kiện lượt với dòng Công việc (`dongPhoiHopTheoViec` — Mock chưa huỷ, chưa thi thật) + hạn TỪNG dòng đã qua mốc báo. */
    for (const x of db().prepare(`SELECT json_extract(j.value, '$.i') AS i, a.id, a.student_id, a.kind, a.created_at, a.han_chon, a.pb_moc FROM json_each(?) j
        JOIN enrollments e ON e.class_id = json_extract(j.value, '$.lop') AND e.status = 'active'
        JOIN sos_coordination_actions a ON a.student_id = e.student_id AND a.status = 'pending' AND a.phu_trach_id IS NULL
          AND (a.kind = json_extract(j.value, '$.kind') OR (a.kind = 'other' AND a.custom_name = json_extract(j.value, '$.kind')))
        JOIN assessment_attempts t ON t.id = a.attempt_id AND t.status != 'cancelled' AND COALESCE(t.kind, 'mock') = 'mock' AND NOT ${LUOT_SAU_THI_SQL('t')}`)
      .all(JSON.stringify(lopKind.map((x, i) => ({ i, lop: x.lop, kind: x.kind })))) as any[]) {
      const han = hanPhoiHop(x.kind, x.created_at, x.han_chon, x.pb_moc ?? null);
      if (!han || han > moc) continue;
      ds.push({ loai: 'phoi_hop', id: x.id, vai: 'head', nguoi: lopKind[Number(x.i)].nguoi, hv: x.student_id, han });
    }
  }
  /* Việc tay (Vận hành) có hạn của chi nhánh — không ở sổ; MỘT câu theo chi nhánh. */
  for (const t of db().prepare(`SELECT id, assignee_user_id AS nguoi, substr(due_date, 1, 10) AS han FROM tasks WHERE branch_id = ? AND due_date IS NOT NULL AND substr(due_date, 1, 10) <= ?
      AND progress NOT IN ('done', 'stopped') AND NOT ${TU_GIAO_SQL('tasks')}`).all(cn, moc) as any[]) ds.push({ loai: 'van_hanh', id: t.id, vai: 'head', nguoi: t.nguoi ?? null, hv: null, han: t.han });
  return ds.length ? guiBao(ds, nguoiBaoCua(cn)) : 0;
}

/** N203 (P3, N81): việc tay Toàn hệ thống (`branch_id IS NULL`) quá hạn ≥ 7 ngày — không thuộc lượt chi nhánh nào → Head toàn hệ thống → Quản trị (`headCua(null)`). Một câu, mỗi đêm. */
export function baoQuaHanToanHt(homNay = demoToday()): number {
  const ds: Parameters<typeof guiBao>[0] = (db().prepare(`SELECT id, assignee_user_id AS nguoi, substr(due_date, 1, 10) AS han FROM tasks WHERE branch_id IS NULL AND due_date IS NOT NULL AND substr(due_date, 1, 10) <= ?
      AND progress NOT IN ('done', 'stopped') AND NOT ${TU_GIAO_SQL('tasks')}`).all(addDays(homNay, -BAO_QUA_HAN_NGAY)) as any[]).map((t) => ({ loai: 'van_hanh' as const, id: t.id, vai: 'head' as const, nguoi: t.nguoi ?? null, hv: null, han: t.han }));
  return ds.length ? guiBao(ds, () => headCua(null)) : 0;
}

/** Tên việc của tin quá hạn, không kèm HV ("Trao đổi với PH · Vi phạm · WL1"), theo `loai:id`. Mỗi loại tối đa một câu, chỉ đọc việc sắp có tin. */
function tenViecQuaHan(ds: readonly { loai: LoaiTheoDoi; id: number }[]): Map<string, string> {
  const SQL: Partial<Record<LoaiTheoDoi, string>> = {
    bao_ph: `SELECT v.id, ${NHAN_BP_SQL('v')} AS nhan, x.kind, a.attempt_no AS luot, v.phoi_hop_id AS ph, COALESCE(v.measure_id, v.bao_lai_cua) AS vp FROM viec_bao_ph v
      LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id LEFT JOIN assessment_attempts a ON a.id = x.attempt_id`,
    phoi_hop: 'SELECT v.id, v.kind, v.custom_name AS ten, v.pb_moc, a.attempt_no AS luot FROM sos_coordination_actions v LEFT JOIN assessment_attempts a ON a.id = v.attempt_id',
    meeting: 'SELECT v.id, v.phan, v.xu_ly_id AS vp FROM meeting_phan v',
    nhan_tin: `SELECT v.id, v.loai, ${LOP_NT_SQL} AS lop FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id`,
    van_hanh: 'SELECT v.id, v.title FROM tasks v',
  };
  const TEN: Partial<Record<LoaiTheoDoi, (r: any) => string>> = {
    bao_ph: (r) => tenBaoPh(veGiBaoPh({ phKind: r.kind, phLuot: r.luot, nhan: r.nhan, meeting: r.ph != null && laMeetingCx(r.kind), viPham: r.vp != null })),
    phoi_hop: (r) => [r.kind === 'other' && r.ten ? r.ten : tenViec(r.kind, r.pb_moc ?? null), r.luot && `MT${r.luot}`].filter(Boolean).join(' · '),
    meeting: (r) => tenHop(r.phan, r.vp != null), nhan_tin: (r) => `${TEN_VIEC_NHAN_TIN[r.loai as keyof typeof TEN_VIEC_NHAN_TIN]} · ${r.lop}`, van_hanh: (r) => tenTin('van_hanh', r.title),
  };
  const CHUNG: Partial<Record<LoaiTheoDoi, string>> = { xu_ly: NHAN_LOAI_VIEC.yt_xu_ly, da_thuc_hien: NHAN_LOAI_VIEC.yt_thuc_hien, tra_lai: NHAN_LOAI_VIEC.yt_tra_lai, tinh_hinh: NHAN_LOAI_VIEC.yt_hoi_tinh_hinh };
  const rieng = tenGhiDeMap(), ra = new Map<string, string>();
  for (const loai of new Set(ds.map((d) => d.loai))) {
    const ids = ds.filter((d) => d.loai === loai).map((d) => d.id);
    for (const r of SQL[loai] ? db().prepare(`${SQL[loai]} WHERE v.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(ids)) as any[] : ids.map((id) => ({ id }))) {
      ra.set(`${loai}:${r.id}`, (loai !== 'xu_ly' && rieng.get(`${loai}:${r.id}`)) || (TEN[loai]?.(r) ?? CHUNG[loai] ?? 'Việc'));   // tên đặt lại của Xử lý vi phạm có thể thuộc đợt trước (`conDotTruoc`)
    }
  }
  return ra;
}

/** Theo dõi `qua_han` + một chuông lần đầu cho người nhận báo theo vai (`ai`). */
function guiBao(ds: { loai: LoaiTheoDoi; id: number; vai: VaiBaoQuaHan; nguoi: number | null; hv: number | null; han?: string | null }[], ai: (vai: VaiBaoQuaHan) => number | null): number {
  const ten = new Map((db().prepare(`SELECT id, full_name FROM students WHERE id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...new Set(ds.map((d) => d.hv).filter(Boolean))])) as any[]).map((s) => [s.id as number, s.full_name as string]));
  const luc = nowIso();
  /* Rà #2505 (8): Xử lý vi phạm khoá theo EM (id = HV) — khoá chuông thêm hạn để đợt sau của cùng em vẫn có chuông. */
  /* N539 ㉒: người đã bỏ theo dõi tuyến SOS của việc → không báo, không tự thêm theo dõi. Mỗi loại một câu. */
  const boSos = new Map<string, Set<number>>((['phoi_hop', 'bao_ph', 'meeting'] as const).flatMap((l) => [...boTinSosLo(l, ds.filter((d) => d.loai === l).map((d) => d.id))].map(([id, bo]) => [`${l}:${id}`, bo] as const)));
  const viec = ds.flatMap((d) => { const uid = ai(d.vai); return uid && uid !== d.nguoi && !boSos.get(`${d.loai}:${d.id}`)?.has(uid) ? [{ ...d, uid, k: `qua-han:${d.loai}:${d.id}${d.loai === 'xu_ly' && d.han ? `:${d.han}` : ''}:${uid}` }] : []; });
  /* Chuông MỘT lần mỗi việc mỗi người: đã có chuông cùng khoá (đêm trước) → thôi. Một câu theo (người, khoá) — chỉ mục duy nhất của chuông. Người đã theo dõi
     sẵn (Lead TVV / Head theo dõi Trao đổi với PH theo vai) vẫn nhận chuông lần đầu, không thêm dòng theo dõi. */
  /* MỘT câu: chuông đã có (khoá) + dòng theo dõi đã có (mọi nguồn) — đêm sau việc vẫn quá hạn chỉ đọc, không ghi lại (chỉ mục duy nhất của hai bảng). */
  const co = new Set((db().prepare(`SELECT 'n' || n.dedup_key AS k FROM json_each(?1) j JOIN notifications n ON n.user_id = json_extract(j.value, '$.u') AND n.dedup_key = json_extract(j.value, '$.k')
      UNION ALL SELECT 't' || json_extract(j.value, '$.k') FROM json_each(?1) j JOIN viec_theo_doi t ON t.loai = json_extract(j.value, '$.l') AND t.ref_id = json_extract(j.value, '$.i')
        AND t.user_id = json_extract(j.value, '$.u')`)
    .all(JSON.stringify(viec.map((v) => ({ u: v.uid, k: v.k, l: v.loai, i: v.id })))) as any[]).map((r) => r.k as string));
  const moi = viec.filter((v) => !co.has(`n${v.k}`)), tenViecMoi = tenViecQuaHan(moi);
  const giu = new Map(moi.length ? (db().prepare('SELECT id, full_name AS ten FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify([...new Set(moi.map((d) => d.nguoi).filter(Boolean))])) as any[]).map((u) => [u.id as number, u.ten as string]) : []);
  let n = 0;
  for (const d of viec) {
    const uid = d.uid;
    if (!co.has(`t${d.k}`)) {
      /* Xử lý vi phạm là việc tính khi đọc — dòng `viec_xu_ly` của đợt có khi chưa ai giao: dựng dòng (như lúc giao) để Đang theo dõi nối được và lượt gỡ không xoá nhầm. */
      if (d.loai === 'xu_ly') damBaoDong('xu_ly', d.id);
      db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES (?, ?, ?, ?, NULL, ?) ON CONFLICT (loai, ref_id, user_id) DO NOTHING`)
        .run(d.loai, d.id, uid, NGUON_QUA_HAN, luc);
    }
    if (co.has(`n${d.k}`)) continue;
    n += 1;
    const hv = d.hv ? ten.get(d.hv) : null;
    notify({ nhom: 'biet', userId: uid, kind: 'qua_han', title: ['Quá hạn', tenViecMoi.get(`${d.loai}:${d.id}`), hv].filter(Boolean).join(' · '), body: d.nguoi && giu.has(d.nguoi) ? `Phụ trách: ${giu.get(d.nguoi)}` : null, han: d.han ?? null,
      entityType: d.hv ? 'student' : null, entityId: d.hv, dedupKey: d.k, duong: `/cong-viec?theo-doi=${d.loai}:${d.id}` });   // TB3 B2: trang đọc `theo-doi=loai:id` (mở đúng dòng), không đọc `tab`
  }
  return n;
}

/** Một lần mỗi đêm: dòng theo dõi `qua_han` của việc đã đóng tự gỡ (mỗi loại một câu, chỉ khi có dòng loại đó). */
export function goQuaHanDaXong(): number {
  let n = 0;
  for (const r of db().prepare(`SELECT DISTINCT loai FROM viec_theo_doi WHERE nguon = ?`).all(NGUON_QUA_HAN) as { loai: LoaiTheoDoi }[]) {
    const b = BANG_VIEC_MO(r.loai);
    if (!b) continue;
    n += db().prepare(`DELETE FROM viec_theo_doi WHERE nguon = ? AND loai = ? AND ref_id NOT IN (SELECT id FROM ${b.bang} WHERE ${b.mo})`).run(NGUON_QUA_HAN, r.loai).changes;
  }
  return n;
}

/** Hàm đêm, MỘT chi nhánh. Lỗi từng phần không chặn phần sau (nơi gọi bọc thêm try/catch). */
export function quaHanChiNhanh(cn: number, homNay = demoToday()): { tinhHinh: number; nhanTin: number; bao: number } {
  const kq = { tinhHinh: 0, nhanTin: 0, bao: 0 };
  try { kq.tinhHinh = tuChotTinhHinh(cn, homNay); } catch (e) { console.error('[qua-han] Hỏi tình hình', cn, e); }
  try { kq.nhanTin = tuChotNhanTin(cn, homNay); } catch (e) { console.error('[qua-han] Nhận thông tin', cn, e); }
  try { kq.bao = baoQuaHan(cn, homNay); } catch (e) { console.error('[qua-han] báo quá hạn', cn, e); }
  return kq;
}
