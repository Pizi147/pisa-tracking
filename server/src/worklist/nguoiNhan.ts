/**
 * VAI-0 (N74, chủ SP 26/11): NGƯỜI NHẬN VIỆC TỰ ĐỘNG — mỗi việc tự sinh về MỘT người (không giao "cả vai"). Tệp lá (chỉ import db).
 *  1. Việc xếp lịch (BPXL) có lớp → CVXL đã nhận lớp đó (`lop_xep_lich`, N77) nếu còn hoạt động + còn vai BPXL.
 *  2. Nhóm người giữ vai ĐÚNG chi nhánh (grant `branch_id = cn`; grant toàn hệ thống = lead, KHÔNG nhận) → người ít việc mở nhất; hoà → được gán sớm hơn.
 *  3. Không ai → null (nơi gọi lùi tiếp theo luật của việc: TVV của em / Head…).
 * "Ít việc mở" chỉ đếm dòng đã lưu người (`phu_trach_id` / `nguoi_luat` / `assignee_user_id`) — một câu; việc tính lúc đọc không đếm.
 */
import { db } from '../db.ts';
import { nho, nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { LOP_TU_DAT_SQL, LUOT_SAU_THI_SQL } from '../students/tamDung.ts';
import { CN_EM } from './hieuLuc.ts';

/** Người còn hoạt động + còn vai BPXL (bất kỳ chi nhánh) — người nhận lớp đã nghỉ / gỡ vai không hiện, lớp như chưa ai nhận. */
export const CON_VAI_BPXL = (u: string) => `EXISTS (SELECT 1 FROM user_roles ur_ JOIN roles r_ ON r_.id = ur_.role_id JOIN users u_ ON u_.id = ur_.user_id WHERE ur_.user_id = ${u}
  AND r_.key = 'scheduler' AND ur_.status = 'active' AND u_.status = 'active' AND u_.deleted_at IS NULL)`;
/** VAI-0: em (bí danh `s`) chưa có TVV CÒN HIỆU LỰC — chưa gán, hoặc TVV không còn vai TVV ở chi nhánh em (như `tvvConVai`, viecTvv.ts). */
export const KHONG_TVV_SQL = (s: string) => `(${s}.consultant_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM user_roles t_ JOIN roles tr_ ON tr_.id = t_.role_id JOIN users tu_ ON tu_.id = t_.user_id
  WHERE t_.user_id = ${s}.consultant_user_id AND tr_.key = 'consultant' AND t_.status = 'active' AND tu_.status = 'active' AND tu_.deleted_at IS NULL
    AND (t_.branch_id IS NULL OR t_.branch_id = ${CN_EM(`${s}.id`)})))`;
const HOAT_DONG = `u.status = 'active' AND u.deleted_at IS NULL AND ur.status = 'active'`;

/** Người giữ vai `vai` ĐÚNG chi nhánh `cn` (không tính grant toàn hệ thống; `cn` null = chỉ grant toàn hệ thống — N524), sắp theo lúc được gán (sớm trước). Nhớ theo request. */
export function nhomVaiCn(vai: string, cn: number | null): number[] {
  return nho(`nguoi-nhan:nhom:${vai}:${cn}`, () => (db().prepare(
    `SELECT ur.user_id AS u, MIN(ur.created_at) AS luc, MIN(ur.id) AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE r.key = ? AND ur.branch_id IS ? AND ${HOAT_DONG} GROUP BY ur.user_id ORDER BY luc, id`,
  ).all(vai, cn) as { u: number }[]).map((r) => r.u));
}


/** Dòng việc mở còn là việc (không theo lượt đã huỷ / lượt sau thi thật — N46): bí danh lượt `pa` (LEFT JOIN, NULL = việc không theo lượt). */
const CON_VIEC = (pa: string) => `(${pa}.id IS NULL OR (${pa}.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL(pa)}))`;
/** Số việc mở mỗi người (đã lưu người) — MỘT câu cho cả nhóm; dòng "mở" đã chết (lượt huỷ, sau thi thật) không tính. */
function soViecMo(ids: readonly number[]): Map<number, number> {
  const ds = JSON.stringify(ids);
  const MP = `FROM meeting_phan mp LEFT JOIN sos_coordination_actions mx ON mx.id = mp.phoi_hop_id LEFT JOIN assessment_attempts pa ON pa.id = mx.attempt_id WHERE mp.trang_thai = 'mo' AND ${CON_VIEC('pa')}`;
  const VIEC_TVV = `FROM viec_bao_ph v LEFT JOIN sos_coordination_actions bx ON bx.id = v.phoi_hop_id LEFT JOIN assessment_attempts pa ON pa.id = bx.attempt_id WHERE v.trang_thai = 'mo' AND ${CON_VIEC('pa')} AND NOT ${LOP_TU_DAT_SQL('pa.class_id')}`;
  const rows = db().prepare(`SELECT nguoi, COUNT(*) AS n FROM (
      SELECT mp.phu_trach_id AS nguoi ${MP} AND mp.phu_trach_id IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT mp.nguoi_luat ${MP} AND mp.phu_trach_id IS NULL AND mp.nguoi_luat IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT v.phu_trach_id ${VIEC_TVV} AND v.phu_trach_id IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT v.nguoi_luat ${VIEC_TVV} AND v.phu_trach_id IS NULL AND v.nguoi_luat IN (SELECT value FROM json_each(?1))
        AND EXISTS (SELECT 1 FROM students s WHERE s.id = v.student_id AND ${KHONG_TVV_SQL('s')})   -- chỉ việc Lead TVV đang giữ thật (HV chưa có TVV)
      UNION ALL SELECT x.phu_trach_id FROM sos_coordination_actions x LEFT JOIN assessment_attempts pa ON pa.id = x.attempt_id
        WHERE x.status = 'pending' AND ${CON_VIEC('pa')} AND x.phu_trach_id IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT phu_trach_id FROM tinh_hinh_hoc_tap WHERE trang_thai = 'mo' AND phu_trach_id IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT assignee_user_id FROM tasks WHERE progress NOT IN ('done', 'stopped') AND assignee_user_id IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT COALESCE(phu_trach_id, nguoi_luat) FROM viec_nhan_tin WHERE trang_thai = 'mo' AND COALESCE(phu_trach_id, nguoi_luat) IN (SELECT value FROM json_each(?1))   -- LPB-0
    ) GROUP BY nguoi`).all(ds) as { nguoi: number; n: number }[];
  return new Map(rows.map((r) => [r.nguoi, r.n]));
}

/** Người ít việc mở nhất trong `ds` (đã sắp theo lúc gán — hoà lấy người đầu). */
export function itViecNhat(ds: readonly number[]): number | null {
  if (ds.length <= 1) return ds[0] ?? null;
  const n = soViecMo(ds);
  let tot = ds[0];
  for (const u of ds) if ((n.get(u) ?? 0) < (n.get(tot) ?? 0)) tot = u;
  return tot;
}

/**
 * Rà PTA #2266 (N74): chọn LẦN LƯỢT cho một lô việc sinh cùng lúc — đếm việc mở MỘT lần (`soViecMo`), mỗi lần chọn người ít việc nhất rồi cộng dần (hoà → gán sớm hơn).
 * Trả hàm chọn: gọi một lần mỗi việc của lô. Nhóm ≤ 1 người: 0 câu.
 */
export function chonLanLuot(ds: readonly number[]): () => number | null {
  if (ds.length <= 1) return () => ds[0] ?? null;
  const n = soViecMo(ds);
  return () => {
    let tot = ds[0];
    for (const u of ds) if ((n.get(u) ?? 0) < (n.get(tot) ?? 0)) tot = u;
    n.set(tot, (n.get(tot) ?? 0) + 1);
    return tot;
  };
}

/** CVXL đã nhận lớp (N77) — còn hoạt động + còn vai BPXL ở bất kỳ chi nhánh nào (BPXL xếp lịch mọi chi nhánh). */
export function cvxlCuaLop(lopId: number | null | undefined): number | null {
  if (!lopId) return null;
  return (db().prepare(`SELECT l.user_id AS u FROM lop_xep_lich l JOIN users u ON u.id = l.user_id WHERE l.class_id = ? AND u.status = 'active' AND u.deleted_at IS NULL
      AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = l.user_id AND ur.status = 'active' AND r.key = 'scheduler')`).get(lopId) as any)?.u ?? null;
}

/**
 * S5 L43: biểu thức SQL (json mảng id) "người xếp lịch" của lớp `lop` ở chi nhánh `cn` — CVXL đã nhận lớp (còn hiệu lực như `cvxlCuaLop`); chưa ai →
 * mọi BPXL gán đúng chi nhánh (như `nhomVaiCn('scheduler')`). Dùng làm cột con trong câu đọc của nơi gọi — 0 câu thêm.
 */
export const XEP_LICH_SQL = (lop: string, cn: string) => `COALESCE(
  (SELECT json_array(l.user_id) FROM lop_xep_lich l JOIN users u ON u.id = l.user_id WHERE l.class_id = ${lop} AND u.status = 'active' AND u.deleted_at IS NULL AND ${CON_VAI_BPXL('l.user_id')}),
  (SELECT json_group_array(DISTINCT ur.user_id) FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE r.key = 'scheduler' AND ur.branch_id = ${cn} AND ${HOAT_DONG}))`;
/** S5 L43: biểu thức SQL (json mảng id) Head gán đúng chi nhánh `cn` (như `headGdcnO` lọc 'manager'). Rỗng → nơi gọi lùi `headCua`. */
export const HEAD_CN_SQL = (cn: string) => `(SELECT json_group_array(DISTINCT ur.user_id) FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE r.key = 'manager' AND ur.branch_id = ${cn} AND ${HOAT_DONG})`;

/** Người giữ vai Head / Quản trị / Lead TVV / GĐCN / Admin chi nhánh / BPXL / TVV (N470) (mọi chi nhánh) — MỘT câu mỗi request; sắp theo lúc được gán. Kiểm "còn hiệu lực" lúc đọc, Head lùi một người. */
const giuVai = () => nhoTheoBang(['user_roles', 'roles', 'users'], 'nguoi-nhan:giu-vai', () => db().prepare(`SELECT r.key AS k, ur.user_id AS u, ur.branch_id AS b, (u.requested_role = 'manager' AND u.approved_by IS NULL) AS tu FROM user_roles ur JOIN roles r ON r.id = ur.role_id
    JOIN users u ON u.id = ur.user_id WHERE r.key IN ('manager', 'system_admin', 'lead_consultant', 'branch_director', 'office_admin', 'scheduler', 'consultant', 'cx') AND ${HOAT_DONG} ORDER BY ur.created_at, ur.id`).all() as { k: string; u: number; b: number | null; tu: number | null }[]);
/** `u` còn giữ vai `vai` gán ĐÚNG chi nhánh `cn`. */
export const conVaiO = (u: number | null | undefined, vai: string, cn: number | null | undefined): boolean => !!u && !!cn && giuVai().some((x) => x.u === u && x.k === vai && x.b === cn);
/** `u` còn giữ vai `vai` ở chi nhánh `cn` hoặc toàn hệ thống (bỏ `cn` = ở đâu cũng được) — 0 câu (cùng tập `giuVai`). */
export const coVai = (u: number, vai: string, cn?: number | null): boolean => giuVai().some((x) => x.u === u && x.k === vai && (cn === undefined || x.b === null || x.b === cn));
/** PTA 28/11 (a): Head + GĐCN gán ĐÚNG chi nhánh `cn` (mọi người, như theo dõi Trao đổi với PH) — 0 câu (cùng tập `giuVai`). */
export const headGdcnO = (cn: number | null | undefined): { u: number; k: string }[] =>
  (cn ? giuVai().filter((x) => (x.k === 'manager' || x.k === 'branch_director') && x.b === cn).filter((x, i, a) => a.findIndex((y) => y.u === x.u) === i) : []);
/** N329: người cần biết HV vào lớp (GV đang dạy + Head gán đúng chi nhánh, còn hoạt động) → có là GVCN không. Một câu (Head: 0 câu, `giuVai`). */
export function nguoiVaoLop(lopId: number, cn: number | null): Map<number, boolean> {
  const ra = new Map((db().prepare(`SELECT ta.user_id AS u, MAX(ta.is_core) AS gvcn FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
      WHERE ta.class_id = ? AND ta.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL GROUP BY ta.user_id`).all(lopId) as { u: number; gvcn: number }[]).map((r) => [r.u, r.gvcn === 1]));
  for (const { u } of headGdcnO(cn)) if (conVaiO(u, 'manager', cn) && !ra.has(u)) ra.set(u, false);
  return ra;
}
/** N543: hẹn đã sinh việc và báo người lúc lưu, giờ tới tuần: trong lượt này không sinh việc, không báo lần hai cho đúng lớp đó (`tuyenLe`, `thongBaoChuyenVao`). */
/** `tra` = đang Hoàn tác một lần bắt đầu sớm: việc của hẹn đó để nguyên, hẹn trở lại thì đổi theo (`viecHen.ts`). */
type HenDangChay = { lop: number; tra?: { loai: string; khoa: number } };
let henDangChay: HenDangChay | null = null;
export function trongHenDaBao<T>(lop: number, fn: () => T, tra?: HenDangChay['tra']): T {
  const cu = henDangChay;
  henDangChay = { lop, tra };
  try { return fn(); } finally { henDangChay = cu; }
}
export const henDaBao = (): HenDangChay | null => henDangChay;
/** Đợt 63a (N543 ①): quyết định chuyển lớp tới tuần — HV → người đã có tin "Sắp nhận" về HV đó, trong lượt này không báo "chuyển vào lớp" lần hai. */
let daSapNhan: ReadonlyMap<number, ReadonlySet<number>> = new Map();
export function trongDaSapNhan<T>(biet: typeof daSapNhan, fn: () => T): T {
  const cu = daSapNhan;
  daSapNhan = biet;
  try { return fn(); } finally { daSapNhan = cu; }
}
export const daBietSapNhan = (sid: number, u: number): boolean => !!daSapNhan.get(sid)?.has(u);
/** Người giữ vai Head / GĐCN / Quản trị (còn hiệu lực) — việc của họ không là việc "GV" ở Tổng quan / Công việc "Của GV". 0 câu thêm (cùng tập `giuVai`). */
export const nguoiQuanLy = (): Set<number> => new Set(giuVai().filter((x) => x.k === 'manager' || x.k === 'branch_director' || x.k === 'system_admin').map((x) => x.u));
/** Người giữ vai `vai` gán ĐÚNG chi nhánh `cn` — 0 câu (cùng tập `giuVai`). Một người giữ cả Head và GĐCN: hỏi vai nào cũng có (`headGdcnO` chỉ giữ vai gán trước). */
export const nguoiO = (vai: string, cn: number | null | undefined): number[] => (cn ? [...new Set(giuVai().filter((x) => x.k === vai && x.b === cn).map((x) => x.u))] : []);
/** N173 (chủ SP 08/12): Admin chi nhánh (`office_admin`) gán ĐÚNG chi nhánh `cn` — theo dõi mặc định việc vận hành lớp (`theoDoiMacDinh`). 0 câu (cùng tập `giuVai`). */
export const adminO = (cn: number | null | undefined): number[] => nguoiO('office_admin', cn);
/** N569: thứ tự chọn Admin nhận việc: chỉ là Admin (hay kiêm TVV, GV) → kiêm Head / GĐCN → kiêm BPXL → kiêm Quản trị. Vai kiêm tính ở mọi chi nhánh. */
const BAC_ADMIN: Record<string, number> = { manager: 1, branch_director: 1, scheduler: 2, system_admin: 3 };
/**
 * N569 (chủ SP 30/12 "Một Admin"): MỘT Admin gán đúng chi nhánh `cn` nhận việc "Admin nhận thông tin". `tru` = người bấm, người đã có việc cùng tuyến; `giu` = người đang giữ việc:
 * còn là Admin chi nhánh thì giữ. Không ai → null, việc không sinh (không lùi về Head). 0 câu, hoặc một câu đếm việc mở khi cùng bậc có từ hai người.
 */
export function adminNhan(cn: number | null | undefined, o: { tru?: readonly (number | null | undefined)[]; giu?: readonly (number | null | undefined)[] } = {}): number | null {
  const ds = adminO(cn).filter((u) => !o.tru?.includes(u)), giu = ds.find((u) => o.giu?.includes(u));
  if (giu) return giu;
  const bac = new Map(ds.map((u) => [u, Math.max(0, ...giuVai().filter((x) => x.u === u).map((x) => BAC_ADMIN[x.k] ?? 0))])), dau = Math.min(...bac.values());
  return itViecNhat(ds.filter((u) => bac.get(u) === dau));
}
/** N470: BPXL gán ĐÚNG chi nhánh `cn` (Lead BPXL toàn hệ thống không vào) — theo dõi mặc định Xếp lịch MT. 0 câu. */
export const bpxlO = (cn: number | null | undefined): number[] => nguoiO('scheduler', cn);
/** N487 ⑥: chi nhánh có TVV để gán. 0 câu. */
export const coTvvO = (cn: number | null | undefined): boolean => nguoiO('consultant', cn).length > 0;
/** N470: TVV còn vai phủ chi nhánh HV — cùng luật `tvvConVai` (viecTvv.ts, không import được vào tệp lá này), từ tập `giuVai` nên 0 câu. */
export const laTvvO = (u: number, cn: number | null | undefined): boolean => giuVai().some((x) => x.u === u && x.k === 'consultant' && (x.b === null || !cn || x.b === cn));
/**
 * N74: Head lùi MỘT người — Head gán chi nhánh (ÍT chi nhánh nhất trước, hoà → gán sớm hơn) → Head toàn hệ thống sớm nhất → Quản trị sớm nhất.
 * F15 (rà soát 06/12): người gán Head ở nhiều / mọi CN bằng grant riêng thực chất là Head toàn hệ thống (N74 "bỏ grant toàn hệ thống") — Head riêng CN
 * giữ việc trước; CN chỉ có Head nhiều CN vẫn có người nhận. 0 câu thêm (cùng tập `giuVai`).
 * N376: Head TỰ ĐĂNG KÝ (`tu`) xếp sau mọi Head khác của chi nhánh, vẫn trước Head toàn hệ thống. Gỡ chi nhánh của Head cũ, hoặc khoá, là việc sang người mới.
 */
export function headCua(cn: number | null | undefined): number | null {
  const ds = giuVai();
  const soCn = (u: number) => new Set(ds.filter((x) => x.k === 'manager' && x.u === u && x.b !== null).map((x) => x.b)).size;
  let tot: { u: number; tu: number; n: number } | null = null;
  if (cn) for (const x of ds) if (x.k === 'manager' && x.b === cn) {
    const n = soCn(x.u); const tu = x.tu ?? 0;   // NULL = tài khoản Quản trị tạo
    if (!tot || tu < tot.tu || (tu === tot.tu && n < tot.n)) tot = { u: x.u, tu, n };
  }   // `ds` đã sắp theo lúc gán
  return tot?.u ?? ds.find((x) => x.k === 'manager' && x.b === null)?.u ?? ds.find((x) => x.k === 'system_admin')?.u ?? null;
}

/** N74: người nhận MỘT việc tự sinh của vai `vai` ở chi nhánh `cn` (lớp `lopId` cho việc BPXL). null = không ai — nơi gọi lùi theo luật. */
export function nguoiNhanTuDong(vai: string, cn: number | null, o: { lopId?: number | null } = {}): number | null {
  if (vai === 'scheduler') { const c = cvxlCuaLop(o.lopId); if (c) return c; }
  return cn ? itViecNhat(nhomVaiCn(vai, cn)) : null;
}
