/**
 * S3 D1 (`docs/chuyen-giao-lms/luat-cong-viec.md` L01 L02 L03 L04 L07 · L30 L31 L32 L34 — PTA chốt 09/12): VIỆC CHÍNH của tuyến = một việc giao tay (`tasks`)
 * do máy tạo, nối tuyến bằng (`tuyen_loai`, `tuyen_khoa`) — đi chung khung việc giao tay (sửa hạn / người / theo dõi, Khẩn, việc con, Thùng rác, Dừng hẳn).
 *  · Người giao = người phụ trách = người bấm thao tác khởi đầu tuyến (L01). Hạn = hạn muộn nhất của việc con lúc tạo, lưu một lần (L03).
 *  · Theo dõi (L04, L04a, N173): MẶC ĐỊNH tính khi đọc (`theoDoiViecChinh` — PR ①, PTA 08/12), không ghi dòng lúc tạo.
 *  · Tự xong khi việc con cuối xong (lịch sử `tu_xong`, người NULL); việc con mở lại → việc chính tự xong mở lại. Việc con = bước có việc của tuyến
 *    (`viecMoCuaTuyen` — CÙNG cách dựng tuyến) + việc con giao tay (`parent_task_id`).
 *  · Người dừng tay việc chính → các bước chưa xong dừng theo (`classes/dungTuyen.ts`, Đợt 63d).
 *  · Nơi khởi đầu dừng tuyến (lệnh huỷ / chuyển ngay / bỏ "Cần bàn giao") → Dừng hẳn (`he_thong`); tuyến sinh việc lại → mở lại.
 * Mọi hàm chạy TRONG tx của nơi gọi, theo LÔ; không có việc chính → một câu đọc theo chỉ mục `idx_task_tuyen`.
 */
import { DS_JSON, chenNhieuDong, db, docTruoc } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAuditLo } from '../platform/audit.ts';
import { ghiTuXong, ghiVuaSinh, layVuaSinh, trongBoNho } from '../platform/nguCanhRequest.ts';
import { nowIso, padCode } from '../util.ts';
import { chuHeThong, ngayTheoGioVN, type ViecSinh } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { soCvLonNhat } from '../platform/thungRac.ts';
import { CON_LAM, LE_NHAN_TIN, THEO_DOI_CON, baoTheoDoiLo, duongTinViec, nguoiChuyenLop, type TinTheoDoi } from './giaoViec.ts';
import { daBoTheoLichSu, theoDoiMacDinh, type NguoiMacDinh } from './theoDoiMacDinh.ts';
import { viecMoCuaTuyen, type KhoaTuyen, type LoaiTuyen } from '../yThuc/tuyen.ts';
import { ADMIN_ROI, LO_LENH_SQL, O_VIEC_CHINH } from './hieuLuc.ts';
import type { HtBuoc } from './htBuoc.ts';
import { xemDuocDongViec } from './mgmttasks.ts';

/** Tuyến dựng sẵn (`yThuc/tuyen.ts`): việc con = bước của tuyến. Còn lại (L32 / L34 — `tuyenLe.ts`): việc con = việc giao tay con (`parent_task_id`). */
export type LoaiTuyenDung = 'chuyen_lop' | 'doi_gv';
export type LoaiTuyenLe = 'hv_moi' | 'lo_trinh_moi' | 'hoc_tiep' | 'quay_lai' | 'tam_dung' | 'lop_moi' | 'dung_hoc';
export type LoaiTuyenChinh = LoaiTuyenDung | LoaiTuyenLe;
export const coTuyenDung = (l: string): l is LoaiTuyenDung => l === 'chuyen_lop' || l === 'doi_gv';
/** N204 H1: tuyến dựng sẵn của việc chính — Chuyển lớp: khung một LẦN chuyển (`chuyen_lop_lo`, khoá = lệnh neo của lô), không tuyến một em. */
export const tuyenCua = (l: string, k: number | string): KhoaTuyen => ({ loai: (l === 'chuyen_lop' ? 'chuyen_lop_lo' : l) as LoaiTuyen, khoa: String(k) });
/**
 * N212 (chủ SP 12/12): khối Tuyến của VIỆC CHÍNH trên panel việc con — cùng dữ liệu panel việc chính vẽ (khoá tuyến dựng sẵn, hoặc Giao việc · Thực hiện) + việc con giao tay.
 * Cột gắn vào câu đọc việc chính SẴN CÓ của nơi gọi (bí danh `t`) — 0 câu thêm; `docTuyenCha` đọc lại.
 */
export const CHA_TUYEN_COT = (t: string) => `${t}.tuyen_loai AS cha_tl, ${t}.tuyen_khoa AS cha_tk, (SELECT full_name FROM users WHERE id = ${t}.created_by) AS cha_gb,
  ${t}.created_at AS cha_gl, COALESCE((SELECT full_name FROM users WHERE id = ${t}.assignee_user_id), ${t}.assignee_name) AS cha_lam, ${t}.due_date AS cha_han, ${t}.progress AS cha_tt,
  ${t}.completed_at AS cha_xl, (SELECT u_.full_name FROM task_history h_ JOIN users u_ ON u_.id = h_.actor_user_id WHERE h_.task_id = ${t}.id AND h_.field = 'progress' AND h_.new_value = 'done' ORDER BY h_.id DESC LIMIT 1) AS cha_xb,
  (SELECT json_group_array(json_object('id', x_.id, 'ten', x_.title, 'nguoi', x_.nguoi, 'han', x_.due_date, 'tienDo', x_.progress)) FROM (SELECT vc_.id, vc_.title, vc_.due_date, vc_.progress,
    (SELECT full_name FROM users WHERE id = vc_.assignee_user_id) AS nguoi FROM tasks vc_ WHERE vc_.parent_task_id = ${t}.id ORDER BY vc_.due_date IS NULL, vc_.due_date, vc_.id) x_) AS cha_con`;
export type TuyenCha = { id: number; ten: string; tuyen: KhoaTuyen | null; giaoBoi: string | null; giaoLuc: string | null; lam: string | null; han: string | null; xong: boolean; /** PR-79: đóng vì Dừng — bước Thực hiện là Bỏ, không ✓. */ dung: boolean;
  /** N269 ②: việc tay đã xong — ngày + người bấm Xong cuối (bước Thực hiện có ngày · người như việc máy). */ xongLuc?: string | null; xongBoi?: string | null;
  con: { id: number; ten: string; nguoi: string | null; han: string | null; tienDo: string; ht?: HtBuoc }[]; /** Đợt 74: ô tròn của bước Thực hiện (chính việc này). */ ht?: HtBuoc };
export const docTuyenCha = (id: number, ten: string, r: any): TuyenCha => ({ id, ten: chuHeThong(ten), tuyen: r.cha_tl && coTuyenDung(r.cha_tl) ? tuyenCua(r.cha_tl, r.cha_tk) : null,
  giaoBoi: r.cha_gb ?? null, giaoLuc: ngayTheoGioVN(r.cha_gl) ?? null,   /* PR-49 ⑧: `created_at` ISO UTC → ngày giờ VN (việc tạo trước 7h không lùi một ngày) */ lam: r.cha_lam ?? null, han: r.cha_han ?? null,
  xong: r.cha_tt === 'done' || r.cha_tt === 'stopped', dung: r.cha_tt === 'stopped', xongLuc: r.cha_tt === 'done' ? r.cha_xl ?? null : null, xongBoi: r.cha_tt === 'done' ? r.cha_xb ?? null : null, con: (JSON.parse(r.cha_con ?? '[]') as TuyenCha['con']).map((x) => ({ ...x, ten: chuHeThong(x.ten) })) });
const khoaTuyen = (l: string, k: number | string) => { const x = tuyenCua(l, k); return `${x.loai}:${x.khoa}`; };
/** Hạng mục của việc chính (`MUC_CV`, PTA chốt 09/12): HV mới / lớp mới / đổi GV → Phân công · lộ trình mới, học tiếp → Lộ trình · còn lại → Chuyển lớp. */
export const HANG_MUC: Record<LoaiTuyenChinh, string> = { chuyen_lop: 'chuyen-lop', doi_gv: 'phan-cong', hv_moi: 'phan-cong', lo_trinh_moi: 'lo-trinh', hoc_tiep: 'lo-trinh',
  quay_lai: 'chuyen-lop', tam_dung: 'chuyen-lop', lop_moi: 'phan-cong', dung_hoc: 'chuyen-lop' };
/** Lý do trong `task_history.reason` của thay đổi do máy. */
export const LY_DO_TU_XONG = 'tu_xong';
const LY_DO_MO_LAI = 'mo_lai_theo_con';
const LY_DO_HE_THONG = 'he_thong';
const J = (x: unknown) => JSON.stringify(x);
const MO = `progress NOT IN ('done', 'stopped')`;

export type ViecChinhMoi = {
  khoa: number; boi: number; tieuDe: string; moTa: string; cn: number | null; lop: number | null; hv: number[];
  /** Hạn khi tuyến không có bước dựng sẵn (L32 / L34: việc con giao tay tạo sau). */ han?: string | null;
};
export type DongChinh = { id: number; l: LoaiTuyenChinh; k: number; progress: string; title?: string; /** Người giao. */ giao?: number | null; ly_do: string | null; con_mo: number; con_tong: number;
  /** Lần đổi tiến độ cuối = NGƯỜI mở lại việc đã xong (từ 'done', không lý do máy) — máy không tự đóng lại (rà PTA #2777 (3)). */ mo_tay: number | null };

/** Lý do thay đổi tiến độ gần nhất của việc (câu con theo `idx` của task_history). */
const LY_DO_CUOI = (t: string) => `(SELECT h.reason FROM task_history h WHERE h.task_id = ${t}.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1)`;
const MO_TAY = (t: string) => `(SELECT h.old_value = 'done' AND h.reason IS NULL FROM task_history h WHERE h.task_id = ${t}.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1)`;
const COT_CHINH = `t.id, t.title, t.created_by AS giao, t.tuyen_loai AS l, t.tuyen_khoa AS k, t.progress, ${LY_DO_CUOI('t')} AS ly_do, ${MO_TAY('t')} AS mo_tay,
  (SELECT COUNT(*) FROM tasks c WHERE c.parent_task_id = t.id AND c.${MO}) AS con_mo, (SELECT COUNT(*) FROM tasks c WHERE c.parent_task_id = t.id) AS con_tong`;

/** Bước còn mở của các khung Chuyển lớp (hoặc Đổi GV) + hạn muộn nhất của chúng (như hạn lúc `taoViecChinh`). `datTheoCon` nhận lại để không dựng tuyến hai lần. */
export type BuocMo = ReturnType<typeof viecMoCuaTuyen>;
export const docBuocMo = (khoas: readonly number[], loai: 'chuyen_lop' | 'doi_gv' = 'chuyen_lop'): BuocMo => viecMoCuaTuyen(khoas.map((k) => tuyenCua(loai, k)), false);
export const hanBuocMo = (x: BuocMo | undefined, khoa: number, loai: 'chuyen_lop' | 'doi_gv' = 'chuyen_lop'): string | null => x?.get(khoaTuyen(loai, khoa))?.han ?? null;
/** Việc chính đã có của các khoá (một câu theo chỉ mục). */
export function docViecChinh(loai: LoaiTuyenChinh, khoas: readonly number[]): Map<number, DongChinh> {
  if (!khoas.length) return new Map();
  return new Map((db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai = ? AND t.tuyen_khoa IN (${DS_JSON}) ORDER BY t.id`)   // cùng khoá nhiều việc (L34): việc mới nhất
    .all(loai, J([...new Set(khoas)])) as DongChinh[]).map((r) => [r.k, r]));
}

/** Mã việc `CV-…` cho `n` việc mới: số lớn nhất + 1… (MỘT câu). Rà PTA #2777 (1): lấy MAX theo SỐ — thứ tự chữ xếp 'CV-9999' trên 'CV-10000'.
 * Mã sau số lớn nhất luôn trống (mã có số lớn hơn đã là MAX) → không cần dò. ponytail: MAX quét các mã `CV-` theo chỉ mục — một lần mỗi lô tạo việc. */
export function maMoi(n: number): string[] {
  const max = soCvLonNhat(db());   // PR-03 (PTA rà #2982): cả mã trong Đã xoá — không cấp lại mã của việc còn khôi phục được
  return Array.from({ length: n }, (_, i) => padCode('CV', max + 1 + i, 4));
}

/**
 * TRONG tx: tạo việc chính cho các tuyến VỪA sinh việc con (đã có thì bỏ qua — chạy lặp không đổi; L32 / L34: chỉ bỏ qua khi việc cùng khoá còn mở — HV tạm dừng lần hai
 * sau khi lần trước đã xong thì có việc mới). Tuyến dựng sẵn (Chuyển lớp, Đổi GV) không còn việc con mở → không tạo. Trả id theo khoá của việc vừa tạo. Câu: đọc đã có · dựng tuyến (một lô) · mã · ghi việc · đọc id · học viên · audit.
 */
export function taoViecChinh(loai: LoaiTuyenChinh, ds: readonly ViecChinhMoi[]): Map<number, number> {
  if (!ds.length) return new Map();
  const co = docViecChinh(loai, ds.map((d) => d.khoa));
  const dung = coTuyenDung(loai);
  const daCo = (k: number) => { const c = co.get(k); return !!c && (dung || (c.progress !== 'done' && c.progress !== 'stopped')); };
  let moi = ds.filter((d, i) => !daCo(d.khoa) && ds.findIndex((x) => x.khoa === d.khoa) === i);
  const tuyen = dung ? viecMoCuaTuyen(moi.map((d) => tuyenCua(loai, d.khoa))) : new Map<string, { mo: number; han: string | null; giu: number[] }>();
  if (dung) moi = moi.filter((d) => (tuyen.get(khoaTuyen(loai, d.khoa))?.mo ?? 0) > 0);
  if (!moi.length) return new Map();
  const luc = nowIso();
  const ma = maMoi(moi.length);
  chenNhieuDong(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, note, source_type, created_by, created_at,
      hang_muc, class_id, tuyen_loai, tuyen_khoa)`, moi.map((d, i) => [ma[i], d.tieuDe, 'branch_ops', 'long_term', d.cn, d.boi,
    d.han ?? tuyen.get(khoaTuyen(loai, d.khoa))?.han ?? null, 'not_started', d.moTa, 'tuyen', d.boi, luc, HANG_MUC[loai], d.lop, loai, d.khoa]));
  const id = new Map((db().prepare(`SELECT id, tuyen_khoa AS k FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa IN (${DS_JSON}) ORDER BY id`)
    .all(loai, J(moi.map((d) => d.khoa))) as { id: number; k: number }[]).map((r) => [r.k, r.id]));
  chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', moi.flatMap((d) => d.hv.map((s) => [id.get(d.khoa), s, luc])));
  writeAuditLo(moi.map((d) => ({ actorUserId: d.boi, action: 'mgmt_task.create', entityType: 'task', entityId: id.get(d.khoa)!, entityLabel: d.tieuDe })));
  ghiVuaSinh([...id.values()]);
  return new Map(moi.map((d) => [d.khoa, id.get(d.khoa)!]));
}

/**
 * Đợt 43c (N494 mục 8 ②): việc chính request này vừa giao (`ghiVuaSinh`), người bấm xem được. Gọi SAU giao dịch: HV nào lỗi thì giao dịch của HV đó cuộn lại, id không còn dòng nên tự rơi.
 * Lần lưu đã xong nên đọc lỗi thì ghi log và trả [], như `viecSinhCua`. Câu: một cho cả lô; người không quản lý được việc thì thêm cổng xem mỗi việc; không giao việc thì 0 câu.
 */
export function viecChinhVuaSinh(p: Principal): ViecSinh[] {
  const ids = layVuaSinh();
  if (!ids.length) return [];
  const doc = () => db().prepare(`SELECT t.*, COALESCE((SELECT full_name FROM users WHERE id = t.assignee_user_id), t.assignee_name) AS nguoi,
      (SELECT CASE WHEN COUNT(DISTINCT s.id) = 1 THEN json_object('id', MAX(s.id), 'ten', MAX(s.full_name), 'lop', (SELECT code FROM classes WHERE id = t.class_id)) END
         FROM task_students e JOIN students s ON s.id = e.student_id WHERE e.task_id = t.id) AS hv
      FROM tasks t WHERE t.id IN (${DS_JSON}) ORDER BY t.id`).all(J(ids)) as { id: number; title: string; due_date: string | null; assignee_user_id: number | null; nguoi: string | null; hv: string | null }[];
  try {
    return trongBoNho(() => {
      docTruoc([doc, ...ids.map((_, i) => () => { const r = doc()[i]; if (r) xemDuocDongViec(p, r); })]);   // số lượt mạng không theo số việc
      return doc().filter((r) => xemDuocDongViec(p, r))
        .map((r) => ({ loai: 'mgmt', id: r.id, ten: r.title, nguoi: r.nguoi, laToi: r.assignee_user_id === p.userId, han: r.due_date, em: r.hv ? JSON.parse(r.hv) : null }));
    });
  } catch (e) {
    console.error('[viec-sinh] đọc việc chính vừa giao', ids.join(), e);
    return [];
  }
}

/** Dòng việc chính đủ để tính người theo dõi mặc định. */
export type ViecChinhTd = { id: number; tuyen_loai: string; tuyen_khoa: number; branch_id: number | null; class_id: number | null; assignee_user_id: number | null;
  /** Người giữ việc con đã đọc cùng câu của nơi gọi (`CON_VC_SQL`, JSON) — có thì bỏ câu đọc việc con. */ con_u?: string | null;
  /** Lớp nguồn + đích của lệnh (Chuyển lớp, `LENH_VC_SQL`, JSON) đã đọc cùng câu của nơi gọi — có thì bỏ câu đọc lệnh. */ lenh_lop?: string | null;
  /** N470: TVV của các HV trong việc (`TVV_VC_SQL`, JSON) đã đọc cùng câu của nơi gọi — có thì bỏ câu đọc TVV. */ tvv_hv?: string | null };
/** Câu SQL: người giữ việc con giao tay của việc chính `t` (JSON) — nơi gọi đọc cùng câu danh sách để `theoDoiViecChinh` không thêm câu. */
/* N204 H1: khung một lần chuyển — lớp nguồn + MỌI lớp đích của lô. */
const LOP_LO_SQL = (k: string) => `(SELECT json_group_array(x_) FROM (SELECT lop_nguon_id AS x_ FROM lenh_chuyen_lop WHERE id = ${k}
  UNION SELECT lop_dich_id FROM lenh_chuyen_lop WHERE id IN ${LO_LENH_SQL(k)} AND lop_dich_id IS NOT NULL))`;
export const LENH_VC_SQL = (t: string) => `CASE WHEN ${t}.tuyen_loai = 'chuyen_lop' THEN ${LOP_LO_SQL(`${t}.tuyen_khoa`)} END`;
/** Câu SQL (N493): tuyến của việc chính máy tạo `t` — `lo:{lớp nguồn}:{ngày}` (Chuyển lớp) / `{loại}:{khoá}`; việc khác → NULL. */
export const KHUNG_TUYEN_SQL = (t: string) => `CASE WHEN ${t}.tuyen_loai = 'chuyen_lop' THEN (SELECT 'lo:' || lop_nguon_id || ':' || ngay_ra_lenh FROM lenh_chuyen_lop WHERE id = ${t}.tuyen_khoa)
  WHEN ${t}.tuyen_loai IS NOT NULL THEN ${t}.tuyen_loai || ':' || ${t}.tuyen_khoa END`;
/**
 * Đợt 66a: như `LENH_VC_SQL`, `CON_VC_SQL` nhưng chỉ để GỬI TIN. Khung chung cho mọi HV cùng lớp nguồn, cùng ngày; HV đã huỷ từ trước không còn ở khung (`task_students`) thì lớp đến của HV đó không nhận tin của HV
 * khác. HV vừa huỷ còn ở khung: chỉ tính quyết định mới nhất. Danh sách theo dõi và quyền xem vẫn theo hai cột đủ (N204 H1).
 */
const LOP_TIN_SQL = (t: string) => `SELECT l_.lop_nguon_id AS x_ FROM lenh_chuyen_lop l_ WHERE l_.id = ${t}.tuyen_khoa UNION SELECT l_.lop_dich_id FROM lenh_chuyen_lop l_ WHERE l_.id IN ${LO_LENH_SQL(`${t}.tuyen_khoa`)} AND l_.lop_dich_id IS NOT NULL
  AND (l_.trang_thai != 'huy' OR (EXISTS (SELECT 1 FROM task_students h_ WHERE h_.task_id = ${t}.id AND h_.student_id = l_.student_id)
    AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop s_ WHERE s_.student_id = l_.student_id AND s_.lop_nguon_id = l_.lop_nguon_id AND s_.ngay_ra_lenh = l_.ngay_ra_lenh AND s_.id > l_.id)))`;
const TIN_VC_SQL = (t: string) => `CASE WHEN ${t}.tuyen_loai = 'chuyen_lop' THEN json_object('lop', (SELECT json_group_array(x_) FROM (${LOP_TIN_SQL(t)})),
  'con', (SELECT json_group_array(c_.assignee_user_id) FROM tasks c_ WHERE c_.parent_task_id = ${t}.id AND c_.assignee_user_id IS NOT NULL AND (c_.source_type IS NOT 'tuyen' OR c_.class_id IN (${LOP_TIN_SQL(t)})))) END`;
type CoTin = ViecChinhTd & { /** `TIN_VC_SQL` */ tin: string | null };
const theoTin = (ts: readonly CoTin[]): ViecChinhTd[] => ts.map((t) => { const x = t.tin ? JSON.parse(t.tin) as { lop: number[]; con: number[] } : null; return x ? { ...t, lenh_lop: J(x.lop), con_u: J(x.con) } : t; });
export const CON_VC_SQL = (t: string) => `(SELECT json_group_array(c_.assignee_user_id) FROM tasks c_ WHERE c_.parent_task_id = ${t}.id AND c_.assignee_user_id IS NOT NULL AND NOT ${ADMIN_ROI('c_')})`;
/** Câu SQL (N470): TVV của các HV trong việc chính `t` (JSON). */
export const TVV_VC_SQL = (t: string) => `(SELECT json_group_array(DISTINCT s_.consultant_user_id) FROM task_students e_ JOIN students s_ ON s_.id = e_.student_id WHERE e_.task_id = ${t}.id AND s_.consultant_user_id IS NOT NULL)`;
/** Câu SQL (N362): việc chính của ĐÚNG MỘT HV → JSON [tên HV, mã lớp] cho cột HV / Lớp ở Đang theo dõi; nhiều HV hoặc không HV → null. */
export const EM_VC_SQL = (t: string) => `CASE WHEN ${t}.tuyen_loai IS NOT NULL THEN (SELECT CASE WHEN COUNT(DISTINCT s_.id) = 1 THEN json_array(MAX(s_.full_name), (SELECT k_.code FROM classes k_ WHERE k_.id = ${t}.class_id)) END
  FROM task_students e_ JOIN students s_ ON s_.id = e_.student_id WHERE e_.task_id = ${t}.id) END`;
/**
 * PR ① (N167, N173 — ban-giao mục 8.4, 8.5): người theo dõi MẶC ĐỊNH của việc chính, tính khi đọc — Head + GĐCN + Admin chi nhánh (việc vận hành lớp) · GV lớp
 * (Chuyển lớp: lớp nguồn + lớp đích) · TVV của HV trong việc (N470) · L04a: người giữ việc con giao tay (mọi tiến độ) + người có bước trong tuyến (đã làm / đang làm / chờ tới lượt). Trừ người
 * phụ trách; chưa trừ người đã bỏ (T1 — nơi gọi có lịch sử). Câu: việc con (một — 0 khi nơi gọi đã đọc `con_u`) · lệnh chuyển lớp (khi có) · TVV (một — 0 khi nơi gọi đã đọc `tvv_hv`) · dựng tuyến (khi có tuyến dựng sẵn).
 */
export function theoDoiViecChinh(ts: readonly ViecChinhTd[], /** Khung việc con (N494 ①): bỏ dựng tuyến (~8 câu); người giữ bước đa phần đã là GV lớp / TVV. */ boTuyen = false): Map<number, NguoiMacDinh[]> {
  const ra = new Map<number, NguoiMacDinh[]>();
  const ds = ts.filter((t) => t.tuyen_loai);
  if (!ds.length) return ra;
  const con = new Map<number, number[]>();
  if (ds.every((t) => t.con_u !== undefined)) for (const t of ds) con.set(t.id, t.con_u ? JSON.parse(t.con_u) : []);
  else for (const r of db().prepare(`SELECT parent_task_id AS p, assignee_user_id AS u FROM tasks c WHERE parent_task_id IN (${DS_JSON}) AND assignee_user_id IS NOT NULL AND NOT ${ADMIN_ROI('c')}`)
    .all(J(ds.map((t) => t.id))) as { p: number; u: number }[]) (con.get(r.p) ?? con.set(r.p, []).get(r.p)!).push(r.u);
  const cl = ds.filter((t) => t.tuyen_loai === 'chuyen_lop' && t.lenh_lop === undefined).map((t) => t.tuyen_khoa);
  const lenh = new Map<number, number[]>(ds.filter((t) => t.lenh_lop).map((t) => [t.tuyen_khoa, JSON.parse(t.lenh_lop!)]));
  if (cl.length) for (const r of (db().prepare(`SELECT k.value AS id, ${LOP_LO_SQL('k.value')} AS x FROM json_each(?) k`).all(J(cl)) as { id: number; x: string }[])) lenh.set(r.id, JSON.parse(r.x));
  const thieuTvv = ds.filter((t) => t.tvv_hv === undefined).map((t) => t.id);
  const tvv = new Map<number, string | null>(ds.map((t) => [t.id, t.tvv_hv ?? null]));
  if (thieuTvv.length) for (const r of db().prepare(`SELECT t.id, ${TVV_VC_SQL('t')} AS x FROM tasks t WHERE t.id IN (${DS_JSON})`).all(J(thieuTvv)) as { id: number; x: string }[]) tvv.set(r.id, r.x);
  /* N204 H3: bỏ bước Bàn giao môn — GVBM lớp nguồn đã là "GV lớp" của khung (0 câu `viecBanGiao` ở Đang theo dõi). */
  const tuyen = viecMoCuaTuyen(boTuyen ? [] : ds.filter((t) => coTuyenDung(t.tuyen_loai)).map((t) => tuyenCua(t.tuyen_loai, t.tuyen_khoa)), false);
  for (const t of ds) {
    ra.set(t.id, theoDoiMacDinh({ nhom: 'van_hanh_lop', cn: t.branch_id, lop: [t.class_id, ...(t.tuyen_loai === 'chuyen_lop' ? lenh.get(t.tuyen_khoa) ?? [] : [])],
      tvv: JSON.parse(tvv.get(t.id) ?? '[]'), giu: [...(con.get(t.id) ?? []), ...(tuyen.get(khoaTuyen(t.tuyen_loai, t.tuyen_khoa))?.nguoi ?? [])], tru: [t.assignee_user_id] }));
  }
  return ra;
}

/**
 * N494 ①, N499 ⑩: người giữ + người theo dõi (dòng lưu, rồi mặc định trừ người đã bỏ) của việc chính giao tay / tuyến — cho khung và chuông của việc con. MỘT câu; `ten` của người mặc
 * định để nơi gọi đọc. Việc tự giao (N226 ④: người giao = người giữ, không tuyến) không đưa ra khung (`rieng`).
 * ponytail: người giữ một bước của tuyến mà không phải GV lớp / TVV / Head / Admin thì thiếu ở khung việc con; cần đủ thì bỏ `boTuyen` (đổi ~8 câu mỗi lần mở).
 */
export type NguoiViecChinh = { id: number; ten: string | null; /** 0 = còn tên ở khung, không nhận chuông: dòng theo dõi hết hiệu lực (nghỉ việc, rời chi nhánh), hoặc chỉ liên quan HV đã huỷ (`TIN_VC_SQL`). */ con?: 0 | 1; /** Máy thêm vì có tin của lần bấm (`tinMoViecChinh`), không phải tự bấm Theo dõi. */ may?: 0 | 1 };
export function nguoiViecChinh(ids: readonly number[]): Map<number, { mo: boolean; rieng: boolean; giu: number | null; ds: NguoiViecChinh[] }> {
  if (!ids.length) return new Map();
  const ts = db().prepare(`SELECT t.id, t.tuyen_loai, t.tuyen_khoa, t.branch_id, t.class_id, t.assignee_user_id, t.created_by, t.progress, u.full_name AS giu_ten,
      ${CON_VC_SQL('t')} AS con_u, ${LENH_VC_SQL('t')} AS lenh_lop, ${TIN_VC_SQL('t')} AS tin, ${TVV_VC_SQL('t')} AS tvv_hv, ${LAN_TD_SQL} AS lan,
      (SELECT json_group_array(json_array(d.user_id, n.full_name, ${THEO_DOI_CON('van_hanh', 'd', 't.branch_id', 't.id')}, d.them_boi IS NULL)) FROM viec_theo_doi d JOIN users n ON n.id = d.user_id WHERE d.loai = 'van_hanh' AND d.ref_id = t.id AND d.nguon != 'qua_han') AS td
      FROM tasks t LEFT JOIN users u ON u.id = t.assignee_user_id WHERE t.id IN (${DS_JSON})`).all(J(ids)) as (CoTin & { lan: string; td: string; giu_ten: string | null; created_by: number | null; progress: string })[];
  const md = theoDoiViecChinh(ts, true), nhanTin = theoDoiViecChinh(theoTin(ts), true);
  return new Map(ts.map((t) => {
    const bo = daBoCuaLan(t.lan), ra = new Map<number, NguoiViecChinh>();
    if (t.assignee_user_id) ra.set(t.assignee_user_id, { id: t.assignee_user_id, ten: t.giu_ten });
    for (const [id, ten, con, may] of JSON.parse(t.td) as [number, string, 0 | 1, 0 | 1][]) if (!ra.has(id)) ra.set(id, { id, ten, con, may });
    for (const x of md.get(t.id) ?? []) if (!ra.has(x.u) && !bo(x.u)) ra.set(x.u, { id: x.u, ten: null, ...(nhanTin.get(t.id)!.some((y) => y.u === x.u) ? {} : { con: 0 as const }) });
    return [t.id, { mo: t.progress !== 'done' && t.progress !== 'stopped', rieng: !t.tuyen_loai && t.assignee_user_id != null && t.assignee_user_id === t.created_by, giu: t.assignee_user_id,
      ds: [...ra.values()] }];
  }));
}
/** Đợt 92: tin Admin của một lần ra quyết định (`viecAdmin.ts`): các HV ở đuôi khoá `nt-ad`. Lần này huỷ thì tin của lần khác vẫn còn hiệu lực. */
const LAN_AD = (n: string) => `substr(${n}.dedup_key, instr(${n}.dedup_key || '|', '|'))`;
/**
 * N570 ③, TRONG tx, sau khi lần bấm gửi hết tin: tin CHƯA ĐỌC của lần đó (khoá tin trong [`tu`, `den`)) đang mở trang lớp, hồ sơ HV thì mở việc chính; ai giữ việc con của việc chính đó thì mở việc của mình.
 * Người có tin mà chưa là người theo dõi (GV chưa tới tuần dạy, Admin và Head chi nhánh khác) thì thêm vào, không thêm lại người từng bỏ. Dòng máy thêm (`them_boi` trống) không nhận tin "Xong" (N539 ㉑, N560 ③).
 * HV trở lại chi nhánh cũ thì tin đã đọc của Admin ở đó (`goNguoiHetLienQuan` đã đổi đường) lại mở việc chính.
 * Hai câu, thêm hai câu khi có người chưa theo dõi.
 */
export function tinMoViecChinh(ds: readonly (readonly [chinh: number, tu: string, den: string])[] | { /** Câu SELECT chinh, tu, den; `?1` = `j`. */ sql: string; j: string }): void {
  const tuCau = 'sql' in ds;
  if (!tuCau && !ds.length) return;
  const conn = db(), r = conn.prepare(`WITH j AS MATERIALIZED (${tuCau ? ds.sql : 'SELECT value ->> 0 AS chinh, value ->> 1 AS tu, value ->> 2 AS den FROM json_each(?1)'})
      SELECT n.id, n.user_id AS u, j.chinh, (SELECT MAX(c.id) FROM tasks c WHERE c.parent_task_id = j.chinh AND c.assignee_user_id = n.user_id AND c.progress != 'stopped') AS con
      FROM j CROSS JOIN notifications n WHERE n.dedup_key >= j.tu AND n.dedup_key < j.den AND (n.read_at IS NULL OR n.duong = '/hoc-vien' AND n.dedup_key >= 'nt-ad:' AND n.dedup_key < 'nt-ad;'
          AND NOT EXISTS (SELECT 1 FROM notifications m WHERE m.dedup_key >= j.tu AND m.dedup_key < j.den AND m.user_id = n.user_id AND m.id > n.id AND m.title LIKE 'Đã huỷ%' AND ${LAN_AD('m')} = ${LAN_AD('n')}))
        AND (n.duong IS NULL OR n.duong = '/hoc-vien' AND n.title NOT LIKE 'Đã huỷ%' OR n.duong LIKE '/hoc-vien/%' OR n.duong = '/cong-viec?theo-doi=van_hanh:' || j.chinh)`).all(tuCau ? ds.j : J(ds)) as { id: number; u: number; chinh: number; con: number | null }[];
  if (!r.length) return;
  conn.prepare(`UPDATE notifications SET duong = (SELECT j.value ->> 1 FROM json_each(?1) j WHERE j.value ->> 0 = notifications.id) WHERE id IN (SELECT value ->> 0 FROM json_each(?1))`)
    .run(J(r.map((x) => [x.id, x.con ? duongTinViec('van_hanh', x.con, true, x.u) : duongTinViec('van_hanh', x.chinh, false)])));
  const doc = r.filter((x) => !x.con), co = nguoiViecChinh([...new Set(doc.map((x) => x.chinh))]);
  const them = [...new Map(doc.filter((x) => !co.get(x.chinh)?.ds.some((n) => n.id === x.u)).map((x) => [`${x.chinh}:${x.u}`, [x.chinh, x.u]])).values()];
  if (them.length) conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'van_hanh', j.value ->> 0, j.value ->> 1, 'tay', NULL, ?2 FROM json_each(?1) j WHERE ${CON_LAM('j.value ->> 1')}
      AND NOT EXISTS (SELECT 1 FROM viec_giao_lan g WHERE g.loai = 'van_hanh' AND g.ref_id = j.value ->> 0 AND g.truong = 'theo_doi' AND g.cu = CAST(j.value ->> 1 AS TEXT)) ON CONFLICT DO NOTHING`).run(J(them), nowIso());
}
/** `tinMoViecChinh` cho mọi tin của các quyết định chuyển lớp: Sắp nhận, Lộ trình mới, Cập nhật; Lộ trình mới làm ngay có việc chính riêng thì cả "chuyển vào lớp". */
export function tinLenhMoViecChinh(lenh: readonly number[], /** false: việc chính vừa sinh, chưa có ai để gỡ. */ go = true): void {
  if (!lenh.length) return;
  if (go) goNguoiHetLienQuan(lenh);
  const khoang = (k: string, dk = '') => `SELECT c, ${k} || ':', ${k} || ';' FROM l${dk}`, mot = (k: string, dk = '') => `SELECT c, ${k}, ${k} || '!' FROM l${dk}`;
  tinMoViecChinh({ j: J(lenh), sql: `WITH l AS MATERIALIZED (SELECT v.id AS c, l.id AS id, l.lop_dich_id AS dich, l.lop_nguon_id AS nguon, l.trang_thai = 'cho' AS cho, (SELECT MAX(e.id) FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id = l.lop_dich_id) AS gd
      FROM json_each(?1) x JOIN lenh_chuyen_lop l ON l.id = x.value JOIN tasks v ON v.progress != 'stopped' AND (l.trang_thai = 'cho' AND v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa IN ${LO_LENH_SQL('l.id')}
        OR l.trang_thai = 'da_chuyen' AND v.tuyen_loai = 'lo_trinh_moi' AND v.created_at >= l.tao_luc AND v.tuyen_khoa = (SELECT y.id FROM learning_cycles y WHERE y.student_id = l.student_id ORDER BY y.seq DESC LIMIT 1)))
    SELECT c AS chinh, 'sap_nhan:' || dich || ':' || nguon || ':' AS tu, 'sap_nhan:' || dich || ':' || nguon || ';' AS den FROM l UNION ${khoang(`'hen-cap-nhat:lenh:' || id`)} UNION ${khoang(`'nt-ad:' || c`)}
    UNION ${mot(`'cl-ltm:' || id`)} UNION ${mot(`'cl-ngay:' || dich || ':' || id`)} UNION ${mot(`'transfer:' || gd`, ' WHERE NOT cho')}` });
}
/**
 * N570 ③, TRONG tx, sau khi lần chuyển đổi: người máy thêm vào Theo dõi mà không còn tin, không còn việc nào về HV còn trong lần chuyển thì rời ra, tin cũ của họ thôi dẫn tới việc chính (mở lớp, danh sách HV). Admin từng giữ việc ở chi nhánh đã hết liên quan (`ADMIN_ROI`) cũng vậy.
 * Người được mời, người tự theo dõi giữ nguyên; lần chuyển huỷ hết thì để nguyên. Một câu, thêm hai câu khi có người rời.
 */
export function goNguoiHetLienQuan(lenh: readonly number[]): void {
  if (!lenh.length) return;
  const conn = db(), roi = conn.prepare(`WITH v AS MATERIALIZED (SELECT DISTINCT t.id, l.lop_nguon_id AS nguon, l.ngay_ra_lenh AS ngay FROM json_each(?) j JOIN lenh_chuyen_lop l ON l.id = j.value JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.progress != 'stopped' AND t.tuyen_khoa IN ${LO_LENH_SQL('l.id')}),
      td AS MATERIALIZED (SELECT d.id, d.ref_id AS v, d.user_id AS u FROM v CROSS JOIN viec_theo_doi d ON d.loai = 'van_hanh' AND d.ref_id = v.id AND d.nguon = 'tay' AND d.them_boi IS NULL
        UNION ALL SELECT NULL, v.id, c.assignee_user_id FROM v CROSS JOIN tasks c ON c.parent_task_id = v.id WHERE c.assignee_user_id IS NOT NULL AND ${ADMIN_ROI('c')} AND NOT ${O_VIEC_CHINH('c.assignee_user_id', 'v.id')}),
      l AS MATERIALIZED (SELECT v.id AS v, l.id, l.lop_dich_id AS dich, l.lop_nguon_id AS nguon, l.student_id AS sid FROM v CROSS JOIN lenh_chuyen_lop l ON l.lop_nguon_id = v.nguon AND l.ngay_ra_lenh = v.ngay AND l.trang_thai != 'huy' WHERE EXISTS (SELECT 1 FROM td)),
      k AS MATERIALIZED (SELECT v, 'sap_nhan:' || dich || ':' || nguon || ':' AS tu, 'sap_nhan:' || dich || ':' || nguon || ';' AS den FROM l UNION SELECT v, 'hen-cap-nhat:lenh:' || id || ':', 'hen-cap-nhat:lenh:' || id || ';' FROM l
        UNION SELECT v, 'cl-ltm:' || id, 'cl-ltm:' || id || '!' FROM l UNION SELECT v, 'cl-ngay:' || dich || ':' || id, 'cl-ngay:' || dich || ':' || id || '!' FROM l
        UNION SELECT l.v, 'transfer:' || e.id, 'transfer:' || e.id || '!' FROM l CROSS JOIN enrollments e ON e.student_id = l.sid AND e.class_id = l.dich)
    SELECT td.id, td.v, td.u FROM td WHERE EXISTS (SELECT 1 FROM l WHERE l.v = td.v)
        AND NOT EXISTS (SELECT 1 FROM tasks c WHERE c.parent_task_id = td.v AND c.assignee_user_id = td.u AND c.progress != 'stopped')
        AND NOT EXISTS (SELECT 1 FROM k CROSS JOIN notifications n ON n.dedup_key >= k.tu AND n.dedup_key < k.den WHERE k.v = td.v AND n.user_id = td.u)
        AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'nt-ad:' || td.v || ':' AND n.dedup_key < 'nt-ad:' || td.v || ';' AND n.user_id = td.u AND n.title NOT LIKE 'Đã huỷ%'
          AND NOT EXISTS (SELECT 1 FROM notifications m WHERE m.dedup_key >= 'nt-ad:' || td.v || ':' AND m.dedup_key < 'nt-ad:' || td.v || ';' AND m.user_id = td.u AND m.id > n.id AND m.title LIKE 'Đã huỷ%' AND ${LAN_AD('m')} = ${LAN_AD('n')}))`).all(J(lenh)) as { id: number | null; v: number; u: number }[];
  if (!roi.length) return;
  conn.prepare(`DELETE FROM viec_theo_doi WHERE id IN (${DS_JSON})`).run(J(roi.map((x) => x.id)));
  conn.prepare(`UPDATE notifications SET duong = CASE WHEN entity_type = 'class' THEN '/hoc-vien/lop/' || entity_id ELSE '/hoc-vien' END
      WHERE (user_id, duong) IN (SELECT value ->> 0, value ->> 1 FROM json_each(?))`).run(J(roi.map((x) => [x.u, duongTinViec('van_hanh', x.v, false)])));
}
/** Lịch sử theo dõi của việc chính `t` (JSON, cũ → mới) + hàm "đã bỏ" của nó. */
const LAN_TD_SQL = `(SELECT json_group_array(json_array(g.truong, g.cu, g.moi)) FROM (SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'van_hanh' AND ref_id = t.id AND truong = 'theo_doi' ORDER BY id) g)`;
const daBoCuaLan = (lan: string) => daBoTheoLichSu((JSON.parse(lan) as [string, string | null, string | null][]).map(([truong, cu, moi]) => ({ truong, cu, moi })));

/** S5 × PR ① (N167): người theo dõi MẶC ĐỊNH của các việc chính (tính khi đọc, trừ người đã bỏ theo lịch sử) — một câu (+ dựng tuyến khi có tuyến dựng sẵn). */
function themMacDinhLo(ids: readonly number[]): Map<number, number[]> {
  if (!ids.length) return new Map();
  const ts = db().prepare(`SELECT t.id, t.tuyen_loai, t.tuyen_khoa, t.branch_id, t.class_id, t.assignee_user_id, ${CON_VC_SQL('t')} AS con_u, ${LENH_VC_SQL('t')} AS lenh_lop, ${TIN_VC_SQL('t')} AS tin, ${TVV_VC_SQL('t')} AS tvv_hv, ${LAN_TD_SQL} AS lan
      FROM tasks t WHERE t.id IN (${DS_JSON})`).all(J(ids)) as (CoTin & { lan: string })[];
  const md = theoDoiViecChinh(theoTin(ts));
  return new Map(ts.map((t) => {
    const bo = daBoCuaLan(t.lan);
    return [t.id, (md.get(t.id) ?? []).filter((x) => !bo(x.u)).map((x) => x.u)];
  }));
}
/** TRONG tx: ghi tiến độ do máy cho các việc chính (một câu sửa + một câu lịch sử cho cả lô). */
let dangGom: { boi: number; tin: TinTheoDoi[] }[] | null = null;
/**
 * S5 (L44): chạy `fn` (nhiều giao dịch nhỏ, vd huỷ từng quyết định chuyển lớp) rồi gửi chuông việc chính của CẢ lượt một lần — một câu đọc người nhận
 * + một câu chèn, không theo số giao dịch. ponytail: giao dịch hỏng giữa chừng vẫn giữ tin đã gom của nó (chỉ là chuông thừa, dữ liệu không sai).
 */
export function gomChuongViecChinh<T>(fn: () => T): T {
  if (dangGom) return fn();
  const gom: { boi: number; tin: TinTheoDoi[] }[] = (dangGom = []);
  try { return fn(); } finally {
    dangGom = null;
    /* Người theo dõi mặc định đọc MỘT lần cho cả lượt (không một câu mỗi giao dịch — PHEP-DO-LO huỷ 8 quyết định). */
    const md = themMacDinhLo([...new Set(gom.flatMap((g) => g.tin.map((x) => x.id)))]);
    for (const boi of new Set(gom.map((g) => g.boi))) baoTheoDoiLo('van_hanh', gom.filter((g) => g.boi === boi).flatMap((g) => g.tin.map((x) => ({ ...x, them: md.get(x.id) ?? [] }))), boi);
  }
}
/** PR-84 · N295 ㉑: gỡ tin chưa đọc "Dừng hẳn" / "Xong" của việc chính khi nó không còn đúng (Hoàn tác, việc con cuối mở lại). */
export function goTin(ids: readonly number[], s: 'dung' | 'xong' | 'giao', chuaDoc = false): void {
  if (!ids.length) return;
  db().prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?) j JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || j.value || ':${s}:' AND n.dedup_key < 'gv:van_hanh:' || j.value || ':${s};'${chuaDoc ? ' WHERE n.read_at IS NULL' : ''})`).run(J(ids));
}
function ghiTienDo(ds: readonly DongChinh[], moi: 'done' | 'not_started' | 'stopped', lyDo: string, chu: string | null = null, boi: number | null = 0, boQua: readonly number[] = [], /** N539 ㉑: việc chính → chỉ những người này nhận (người ngoài theo dõi: tin mở Công việc). */ chiBao?: ReadonlyMap<number, ReadonlySet<number>>): void {
  if (!ds.length) return;
  /* S5 (L44): người phụ trách + người theo dõi việc chính biết tuyến tự xong / Dừng hẳn / mở lại — MỘT câu đọc người nhận + MỘT câu chèn tin cho cả lô; trừ người thao tác.
     `boi = null`: Hoàn tác — trả về như trước, không chuông. `boQua` (PR-84): người đã có tin riêng của cùng thao tác. */
  const luc0 = nowIso();
  if (boi !== null) {
    const cl = moi === 'done' ? nguoiChuyenLop(ds.filter((d) => d.l === 'chuyen_lop').map((d) => d.k), true) : null;   // N539 ㉑: ghi xong → chỉ người liên quan
    const tin = ds.filter((d) => d.title).map((d) => ({ id: d.id, tieuDe: d.title!, khoa: luc0, boQua, chi: chiBao?.get(d.id) ?? (d.l === 'chuyen_lop' ? cl?.get(d.k)
      : moi === 'done' && (LE_NHAN_TIN as readonly string[]).includes(d.l) ? new Set(d.giao ? [d.giao] : []) : undefined),   /* N560 ③ */ rieng: [...chiBao?.get(d.id) ?? []], duongRieng: '/cong-viec',
      suKien: moi === 'done' ? 'xong' as const : moi === 'stopped' ? 'dung' as const : 'tien_do' as const,
      ...(d.l === 'doi_gv' && moi === 'stopped' ? { nhan: 'Đã huỷ' } : {}),   // Đợt 63b: huỷ lịch đổi GV
      chiTiet: moi === 'done' ? 'Tự xong theo việc con' : moi === 'stopped' ? chu : 'Mở lại theo việc con' }));
    if (dangGom) dangGom.push({ boi, tin });   // người theo dõi mặc định: đọc khi gửi cả lượt
    else {
      const md = themMacDinhLo(tin.map((x) => x.id));
      baoTheoDoiLo('van_hanh', tin.map((x) => ({ ...x, them: md.get(x.id) ?? [] })), boi);
    }
    /* N499 ⑩: người theo dõi việc chính vừa nhận tin của việc con cuối, nay việc chính tự xong / Dừng hẳn báo đúng những người đó → một tin.
       ponytail: xét 500 tin mới nhất, trong 5 giây; tin gộp nhiều việc chính (khoá đuôi "+") giữ. */
    if (moi !== 'not_started') db().prepare(`DELETE FROM notifications WHERE id > (SELECT MAX(id) FROM notifications) - 500 AND read_at IS NULL AND created_at >= ?1 AND dedup_key NOT GLOB '*+'
        AND EXISTS (SELECT 1 FROM json_each(?2) j WHERE duong IN ('/cong-viec?theo-doi=van_hanh:' || j.value, '/cong-viec?viec=mgmt:' || j.value) AND dedup_key NOT GLOB 'gv:van_hanh:' || j.value || ':*')`)
      .run(new Date(Date.now() - 5000).toISOString(), J(ds.map((d) => d.id)));
  }
  /* PR-84: việc chính mở lại → tin "Dừng hẳn" / "Xong" đã gửi không còn đúng → gỡ. Hoàn tác (`boi = null`) gỡ cả tin đã đọc; Đợt 66a: quyết định lại (hẹn, huỷ, hẹn lại) chỉ gỡ tin chưa đọc. */
  if (moi === 'not_started') for (const s of ['dung', 'xong'] as const) goTin(ds.map((d) => d.id), s, boi !== null);
  const luc = nowIso();
  db().prepare(`UPDATE tasks SET progress = ?, stop_reason = ?, completed_at = ?, review_on = NULL, help_user_id = NULL, help_name = NULL, updated_at = ?
      WHERE id IN (${DS_JSON})`).run(moi, moi === 'stopped' ? chu : null, moi === 'done' ? demoToday() : null, luc, J(ds.map((d) => d.id)));
  chenNhieuDong('INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at)',
    ds.map((d) => [d.id, 'progress', d.progress, moi, lyDo, null, luc]));
}

/** TRONG tx: nơi khởi đầu dừng tuyến → việc chính đang mở Dừng hẳn (hệ thống, `chu` = lý do hiện ở việc). */
export function dungViecChinh(ds: readonly DongChinh[], chu: string, boi: number | null = 0, boQua?: readonly number[], chiBao?: ReadonlyMap<number, ReadonlySet<number>>): void {
  ghiTienDo(ds.filter((d) => d.progress !== 'done' && d.progress !== 'stopped'), 'stopped', LY_DO_HE_THONG, chu, boi, boQua, chiBao);
}
/** TRONG tx: việc chính Chuyển lớp còn mở của các lệnh (câu con `lenhSql`, tham số `args`) → Dừng hẳn (máy) — xoá HV xoá lệnh của HV (rà PTA #2777 (2)). */
export function dungViecChinhLenh(lenhSql: string, chu: string, ...args: unknown[]): void {
  dungViecChinh(db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (${lenhSql}) AND t.${MO}`).all(...args) as DongChinh[], chu);
}
/** TRONG tx: tuyến sinh việc lại → việc chính máy đã Dừng hẳn mở lại (người dừng tay: giữ, trừ khi `coViecMoi`). */
export function moLaiViecChinh(ds: readonly DongChinh[], boi: number | null = 0, coViecMoi: (d: DongChinh) => boolean = () => false): DongChinh[] {
  const lai = ds.filter((d) => d.progress === 'stopped' && (d.ly_do === LY_DO_HE_THONG || coViecMoi(d)));
  ghiTienDo(lai, 'not_started', LY_DO_HE_THONG, null, boi);
  return lai.map((d) => ({ ...d, progress: 'not_started', ly_do: LY_DO_HE_THONG, mo_tay: 0 }));
}

/** Việc chính đã tự xong mà vừa có thêm việc con (hẹn đổi sang lớp khác) → mở lại, không báo. */
export const moLaiVaoThem = (d: DongChinh): void => { if (d.progress === 'done') ghiTienDo([d], 'not_started', LY_DO_MO_LAI, null, null); };

/** Việc con vừa đổi (id theo loại) — tìm việc chính của nó. */
export type ConDoi = { lenh?: readonly number[]; baoPh?: readonly number[]; nhanTin?: readonly number[]; banGiaoGv?: readonly number[]; task?: readonly number[];
  /** S5: người thao tác — không nhận chuông tự xong của chính lần này (0 = máy). */ boi?: number | null; /** PR-84: Hoàn tác — không chuông. */ hoanTac?: boolean;
  /** N284: chỉ dựng lại tuyến, không có việc con nào vừa xong — việc chính người dùng đã tự mở lại thì giữ mở. */ dungLai?: boolean };

/**
 * TRONG tx, sau khi việc con đổi: việc chính tự xong khi không còn việc con mở. Xoá "+ Việc con" không gọi (N284: chỉ xét lúc một việc con vừa xong). N284: một chiều — việc con mở lại thì việc chính giữ xong. Việc tay không tuyến: chỉ theo việc con giao tay.
 * Một câu tìm việc chính (thường 0 dòng → dừng) + một câu dựng tuyến khi có + câu ghi. Trả về việc chính VỪA tự xong.
 */
export function dongBoViecChinh(c: ConDoi): number[] {
  const a = (x?: readonly number[]) => J(x ?? []);
  if (!c.lenh?.length && !c.baoPh?.length && !c.nhanTin?.length && !c.banGiaoGv?.length && !c.task?.length) return [];
  /* N204 H1: khoá lệnh → mọi lệnh cùng lô (khung một lần chuyển neo ở một lệnh của lô). */
  const rows = db().prepare(`WITH k0(l, k) AS (
        SELECT 'chuyen_lop', value FROM json_each(?1)
        UNION SELECT 'chuyen_lop', lenh_chuyen_id FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?2)) AND lenh_chuyen_id IS NOT NULL
        UNION SELECT 'chuyen_lop', d.lenh_id FROM viec_nhan_tin_dong d WHERE d.viec_id IN (SELECT value FROM json_each(?3)) AND d.lenh_id IS NOT NULL
        UNION SELECT 'doi_gv', id FROM viec_nhan_tin WHERE id IN (SELECT value FROM json_each(?3)) AND loai = 'doi_gv'
        UNION SELECT 'doi_gv', d.viec_id FROM ban_giao_gv_mon m JOIN viec_nhan_tin_dong d ON d.doi_id = m.doi_id WHERE m.ban_giao_id IN (SELECT value FROM json_each(?4))
        UNION SELECT p.tuyen_loai, p.tuyen_khoa FROM tasks p WHERE p.id IN (SELECT parent_task_id FROM tasks WHERE id IN (SELECT value FROM json_each(?5))) AND p.tuyen_loai IS NOT NULL),
      k(l, k) AS (SELECT l, k FROM k0 WHERE l != 'chuyen_lop' UNION SELECT 'chuyen_lop', l2.id FROM k0 JOIN lenh_chuyen_lop l1 ON l1.id = k0.k
        JOIN lenh_chuyen_lop l2 ON l2.lop_nguon_id = l1.lop_nguon_id AND l2.ngay_ra_lenh = l1.ngay_ra_lenh WHERE k0.l = 'chuyen_lop')
      SELECT ${COT_CHINH} FROM tasks t JOIN k ON t.tuyen_loai = k.l AND t.tuyen_khoa = k.k
      UNION ALL SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai IS NULL AND t.id IN (SELECT parent_task_id FROM tasks WHERE id IN (SELECT value FROM json_each(?5)))`)
    .all(a(c.lenh), a(c.baoPh), a(c.nhanTin), a(c.banGiaoGv), a(c.task)) as DongChinh[];
  return datTheoCon(rows, c.hoanTac ? null : c.boi ?? 0, !c.hoanTac && !c.dungLai);
}

/**
 * Lõi tự xong theo việc con (đã đọc dòng việc chính). Không còn việc con nào (xoá hết) → giữ mở: xoá không phải xong, người giao tự xử lý.
 * N284: chỉ đóng, không tự mở lại; người đã tự mở lại việc chính (`mo_tay`) thì chỉ đóng khi có việc con VỪA xong (`vuaXong`). Riêng Hoàn tác cả lượt (`boi = null`) trả về như trước.
 * N295 ㉑: NGƯỜI vừa xong việc con cuối → nhật ký `mgmt_task.tu_xong` (khoá của "Để mở", `tuXong.ts`) + hộp hỏi; việc con cuối mở lại → việc chính giữ xong, tin chưa đọc gỡ.
 */
export function datTheoCon(rows: readonly DongChinh[], boi: number | null = 0, vuaXong = false, buocSan?: BuocMo): number[] {
  const can = rows.filter((r) => (r.progress !== 'done' && r.progress !== 'stopped' && (vuaXong || !r.mo_tay)) || ((boi === null || vuaXong) && r.progress === 'done' && r.ly_do === LY_DO_TU_XONG));
  if (!can.length) return [];
  const mo = conMoCua(can, buocSan);
  const xong = can.filter((r) => r.progress !== 'done' && mo(r) === 0 && (coTuyenDung(r.l) || r.con_tong > 0));
  /* Việc cũ đang Tạm ngưng: `ghiTienDo` xoá lý do, ngày xem lại, người hỗ trợ → nhật ký giữ để Hoàn tác trả lại. */
  const ngung = boi && vuaXong ? J(xong.filter((r) => r.progress === 'paused').map((r) => r.id)) : '[]';
  const truoc = new Map(ngung === '[]' ? [] : (db().prepare(`SELECT id, stop_reason, review_on, help_user_id, help_name FROM tasks WHERE id IN (${DS_JSON})`).all(ngung) as { id: number }[]).map((r) => [r.id, r]));
  ghiTienDo(xong, 'done', LY_DO_TU_XONG, null, boi);
  if (boi && vuaXong && xong.length) {
    writeAuditLo(xong.map((r) => ({ actorUserId: boi, action: 'mgmt_task.tu_xong', entityType: 'task', entityId: r.id, entityLabel: r.title, before: truoc.get(r.id) })));
    const nk = new Map((db().prepare(`SELECT entity_id AS id, MAX(id) AS nk FROM audit_logs WHERE entity_type = 'task' AND action = 'mgmt_task.tu_xong' AND entity_id IN (${DS_JSON}) GROUP BY entity_id`)
      .all(J(xong.map((r) => r.id))) as { id: number; nk: number }[]).map((r) => [r.id, r.nk]));
    ghiTuXong(xong.map((r) => ({ loai: 'van_hanh', id: r.id, nk: nk.get(r.id)!, ten: r.title ?? '' })));
  }
  if (boi === null) ghiTienDo(can.filter((r) => r.progress === 'done' && mo(r) > 0), 'not_started', LY_DO_MO_LAI, null, boi);
  else if (vuaXong) goTin(can.filter((r) => (r.progress === 'done' || r.mo_tay) && mo(r) > 0).map((r) => r.id), 'xong', true);
  return xong.map((r) => r.id);
}
/** Số việc con còn mở của từng việc chính (giao tay + bước của tuyến dựng sẵn). */
function conMoCua(can: readonly DongChinh[], buocSan?: BuocMo): (r: DongChinh) => number {
  const dung = can.filter((r) => r.l && coTuyenDung(r.l));
  const tuyen = buocSan ?? viecMoCuaTuyen(dung.map((r) => tuyenCua(r.l, r.k)), false);
  /* N204 H3: Bàn giao môn (`viecBanGiao` ~8 câu) chỉ tính cho khung Chuyển lớp mà mọi bước khác đã xong — còn bước khác mở thì khung chưa xong, khỏi tính. */
  const hetKhac = dung.filter((r) => r.l === 'chuyen_lop' && r.con_mo + (tuyen.get(khoaTuyen(r.l, r.k))?.mo ?? 0) === 0);
  if (hetKhac.length) for (const [k, v] of viecMoCuaTuyen(hetKhac.map((r) => tuyenCua(r.l, r.k)))) tuyen.set(k, v);
  return (r: DongChinh) => r.con_mo + (r.l ? tuyen.get(khoaTuyen(r.l, r.k))?.mo ?? 0 : 0);
}
/** N295 ㉑: trong các việc chính này, việc nào còn việc con mở. */
export function viecChinhConMo(ids: readonly number[]): number[] {
  if (!ids.length) return [];
  const ds = db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.id IN (${DS_JSON})`).all(J(ids)) as DongChinh[], mo = conMoCua(ds);
  return ds.filter((r) => mo(r) > 0).map((r) => r.id);
}
