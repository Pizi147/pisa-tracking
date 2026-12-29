/**
 * LỊCH MT FAST TRACK — một nguồn cho web, máy chủ và lệnh ops (PR-MT, đặc tả 27/09 §5.2 M1–M8, T33–T36, T42, Q-B).
 *
 *   lịch mặc định   OV-6b1: Quản trị cấu hình theo lộ trình (`routes.lich_mt`), chép vào lớp lúc tạo (`classes.lich_mt`) — mọi hàm nhận
 *                   DANH SÁCH TUẦN của lớp, không tự đoán theo mã lộ trình. Gốc (nạp lần đầu): LT 6/12/16 · RF 4/8 · lớp thường: không có
 *   MT cũ           (PR-MTa T1) lượt XẾP vào tuần thi cách tuần hiện tại ≥ 2 tuần — cờ `lich_su` tính lúc xếp/dời, không suy lại khi đọc
 *   cửa sổ Case     chỉ lượt lịch sử có tuần thi trong 4 tuần trước ngày tạo mới sinh Case/PA quy chế/Phối hợp (M4)
 *   đánh số         liền mạch: MT(n) chỉ tạo khi đã có MT(n−1); số huỷ KHÔNG điểm được dùng lại (Q-B)
 */
import { addDaysIso } from './sos.ts';
import { mondayOfDate } from './week.ts';
import { docTuanLich, tuanLich } from './hienThiNgay.ts';
import { t } from '../i18n/index.ts';
import { BO_MT_THEM_SQL } from './mt0.ts';

export const CUA_SO_CASE_LICH_SU_NGAY = 28;
/** Độ dài tối đa của LỊCH MT MẶC ĐỊNH ở Danh mục (sysconfig). RKC (N14 "không giới hạn số MT"): không còn là trần số MT của một lộ trình. */
export const MT_TOI_DA = 8;

/** Lịch MT GỐC (luật viết cứng trước OV-6b1) — CHỈ để nạp cấu hình lần đầu (seed, migrate). `null` = lớp thường (không có MT). */
export function lichMtGoc(route: string | null): number[] {
  if (!route) return [];
  return route === 'RF' ? [4, 8] : [6, 12, 16];
}

/** `classes.lich_mt` / `routes.lich_mt` ("[6,12,16]") → danh sách tuần học; trống hoặc hỏng → null. */
export function docLichMt(s: string | null | undefined): number[] | null {
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) && v.length > 0 && v.every((x) => Number.isInteger(x) && x > 0) ? v : null;
  } catch { return null; }
}

/** Tuần học của MT(n) theo lịch của lớp — ngoài lịch (QL tự xếp, "đã thi tới MT") thì cách 4 tuần sau MT cuối của lịch (Q1). */
export function tuanHocCuaMt(lich: readonly number[], n: number): number {
  if (n >= 1 && n <= lich.length) return lich[n - 1];
  return (lich.at(-1) ?? 0) + 4 * (n - lich.length);
}

/** Tuần (Chủ nhật `tuanKetThucMuonNhat`) đã kết thúc trước ngày `ngayTao`. So NGÀY KẾT THÚC tuần. Không phân loại MT — dùng `laMtCu`. */
export function laLichSu(tuanKetThucMuonNhat: string, ngayTao: string): boolean {
  return tuanKetThucMuonNhat.slice(0, 10) < ngayTao.slice(0, 10);
}

/** T1 (PR-MTa): Chủ nhật tuần thi muộn nhất < thứ Hai của tuần trước (tuần thi cách tuần hiện tại ≥ 2 tuần). Tuần trước = MT thường. */
export function laMtCu(tuanKetThucMuonNhat: string, homNay: string): boolean {
  return tuanKetThucMuonNhat.slice(0, 10) < addDaysIso(mondayOfDate(homNay), -7);
}

/** M4: tuần thi kết thúc trong 28 ngày trước ngày tạo (biên tính là trong). */
export function trongCuaSoCase(tuanKetThucMuonNhat: string, ngayTao: string): boolean {
  return tuanKetThucMuonNhat.slice(0, 10) >= addDaysIso(ngayTao.slice(0, 10), -CUA_SO_CASE_LICH_SU_NGAY);
}

/** Lượt này có sinh Case/PA quy chế/Phối hợp không: lượt thường luôn có; lượt lịch sử chỉ khi trong cửa sổ 4 tuần (M4, M-14). */
export function luotSinhViec(a: { lich_su: number; tuanKetThuc: string | null; created_at: string }): boolean {
  if (!a.lich_su) return true;
  return !!a.tuanKetThuc && trongCuaSoCase(a.tuanKetThuc, a.created_at);
}

/** `daThi`: có kỹ năng đã thi (`sat`) mà chưa chấm — "Huỷ cả lượt" chặn như đã có điểm (còn nghĩa vụ chấm). */
export type LuotSo = { attempt_no: number; status: string; coDiem: boolean; daThi?: boolean };

/** Số MT kế tiếp của lộ trình. Lượt huỷ CÒN ĐIỂM (dữ liệu cũ) vẫn giữ số của nó; huỷ không điểm thì số được dùng lại. */
export function soMtKeTiep(ds: LuotSo[]): number {
  return Math.max(0, ...ds.filter((x) => x.status !== 'cancelled' || x.coDiem).map((x) => Math.floor(x.attempt_no))) + 1;   // Đợt 44: MT4.1 không đẩy MT kế thành 5.1
}

/** N539 ⑪: HV Fast Track nghỉ từ hai tuần tròn rồi Học tiếp → nhắc xem có cần MT thêm. */
export const TUAN_NHAC_MT = 2;
export const tuanNghi = (tu: string, den: string): number => Math.floor((Date.parse(den) - Date.parse(tu)) / 6048e5);
/**
 * Đợt 44: số MT THÊM kế tiếp = `n.k` — n = MT lớn nhất đã thi (0 = chưa thi MT nào), k = 1…9 nhỏ nhất còn trống (đã huỷ không điểm thì dùng lại).
 * Hết 9 số → null. `ds` = mọi lượt MT của lộ trình, kể cả MT thêm.
 */
export function soMtThem(ds: LuotSo[]): number | null {
  const n = Math.max(0, ...ds.filter((x) => x.status !== 'cancelled' && (x.coDiem || x.daThi)).map((x) => Math.floor(x.attempt_no)));
  const giu = new Set(ds.filter((x) => x.status !== 'cancelled' || x.coDiem).map((x) => x.attempt_no));
  for (let k = 1; k <= 9; k++) if (!giu.has(Number(`${n}.${k}`))) return Number(`${n}.${k}`);
  return null;
}

/** Số cột MT của lưới Kế hoạch Test: 1 … max(lịch mặc định của lớp, số lớn nhất còn hiệu lực) — không trần (N14). Lưới và tóm tắt lớp dùng chung. */
export function soCotMt(soMacDinh: number, soHieuLuc: readonly number[]): number {
  return Math.max(soMacDinh, ...soHieuLuc);
}

/**
 * KHT-GON (PTA 28/10, "một số liệu một hàm"): ô "Xếp MTn" của một em — MT kế tiếp (`soMtKeTiep`) nằm trong cột đang vẽ và chưa có lượt nào
 * số đó (lượt huỷ không điểm = ô "đã huỷ"). null = em không có ô này. Lưới (ô) và tóm tắt lớp ("MTn chưa xếp k em") cùng gọi.
 */
export function oXepMt(ds: LuotSo[], soCot: number): number | null {
  const n = soMtKeTiep(ds);
  return n <= soCot && !ds.some((x) => x.attempt_no === n) ? n : null;
}

/** `null` = tạo được MT(n); còn lại là câu lỗi tiếng Việt cho người dùng. Đếm lượt CÒN HIỆU LỰC (`status != 'cancelled'`). */
export function kiemSoMtMoi(ds: LuotSo[], n: number): string | null {
  const con = ds.filter((x) => x.status !== 'cancelled');
  if (!Number.isInteger(n) || n < 1) return t('Số MT không hợp lệ.');
  if (con.some((x) => x.attempt_no === n)) return t('Lộ trình này đã có MT{n}. Đổi tuần thay vì tạo mới.', { n });
  const ke = soMtKeTiep(ds);
  if (n > ke) return t('Chưa có MT{ke} — xếp MT{ke2} trước rồi mới xếp MT{n}.', { ke, ke2: ke, n });
  if (ds.some((x) => x.attempt_no === n && x.status === 'cancelled' && x.coDiem)) return t('MT{n} đã huỷ nhưng còn điểm — không dùng lại số này.', { n });
  return null;
}

/** N340: `null` = xếp tay được MT0 (một lộ trình một MT0; đã huỷ không còn điểm thì dùng lại dòng đó). */
export function kiemMt0Moi(ds: LuotSo[]): string | null {
  const a = ds.find((x) => x.attempt_no === 0);
  if (a && a.status !== 'cancelled') return t('Lộ trình này đã có MT{n}. Đổi tuần thay vì tạo mới.', { n: 0 });
  return a?.coDiem ? t('MT{n} đã huỷ nhưng còn điểm — không dùng lại số này.', { n: 0 }) : null;
}

/**
 * T1/T4 (PR-MTa, thay `kiemTuanDaQua`): tuần đã qua chỉ Quản lý / Quản trị (`quanLy` = có PLAN_WEEK) xếp được — không chặn theo ngày
 * em vào web, không chặn trộn tuần qua / tới. `ketThuc` = Chủ nhật tuần thi từng kỹ năng. `quaTuan` → web vẽ một dòng vàng;
 * `mtCu` = lượt sẽ là MT cũ (theo tuần muộn nhất).
 */
export function kiemTuanXep(o: { ketThuc: string[]; homNay: string; quanLy: boolean }): { cau: string | null; quaTuan: boolean; mtCu: boolean } {
  const quaTuan = o.ketThuc.some((w) => laLichSu(w, o.homNay));
  const mtCu = o.ketThuc.length > 0 && laMtCu([...o.ketThuc].sort()[o.ketThuc.length - 1], o.homNay);
  return { cau: !o.quanLy && quaTuan ? t('Chọn tuần từ tuần này trở đi.') : null, quaTuan, mtCu };
}

/**
 * Chủ SP 28/10 (plan.md 1.6): GVCN lớp đó dời / sửa lịch kỹ năng MT có tuần thi ĐÃ QUA (Chủ nhật `tuanCuKetThuc` < hôm nay), kể cả đã có điểm /
 * đã làm bài, sang tuần đã qua hoặc tuần này (`tuanMoiBatDau` ≤ thứ Hai tuần này). Dời sang tuần tới, xếp mới, hàng loạt vẫn chỉ Quản lý.
 */
export function gvcnDoiMtCu(o: { tuanCuKetThuc: string | null | undefined; tuanMoiBatDau: string; homNay: string }): boolean {
  return !!o.tuanCuKetThuc && laLichSu(o.tuanCuKetThuc, o.homNay) && o.tuanMoiBatDau.slice(0, 10) <= mondayOfDate(o.homNay);
}

/** Tooltip chip vàng "Tuần đã qua" (T4) — panel Xếp lịch, hộp một đợt: Quản lý xếp MT chưa thi về tuần đã qua. */
export const CAU_TUAN_DA_QUA = t('MT chưa làm bài xếp về tuần đã qua — tuần cách ≥ 2 tuần thì là MT cũ.');

/** P6 N15: câu lỗi một chỗ cho máy chủ, nút web, xem trước hàng loạt. */
export const LOI_KHOA_CUOI_TUAN = t('Thứ Sáu – Chủ nhật không đổi lịch MT của tuần trước, tuần này và tuần sau — mở lại thứ Hai. Head / Quản trị đổi được.');

/**
 * P6 N15 (chủ SP 24–25/10): thứ Sáu → Chủ nhật của tuần chứa `homNay`, lịch MT có tuần gốc / đích (`tuan` = Thứ Hai; null bỏ qua) thuộc
 * tuần trước / này / sau → câu lỗi; `quanTri` = vai gốc system_admin → null. Nơi gọi tự lọc MT / MT0 / S Ex (lớp thường không gọi).
 */
export function khoaCuoiTuan(o: { tuan: readonly (string | null)[]; homNay: string; quanTri: boolean }): string | null {
  if (o.quanTri) return null;
  const t2 = mondayOfDate(o.homNay);
  if (addDaysIso(t2, 4) > o.homNay) return null;
  const ba = [addDaysIso(t2, -7), t2, addDaysIso(t2, 7)];
  return o.tuan.some((w) => !!w && ba.includes(mondayOfDate(w.slice(0, 10)))) ? LOI_KHOA_CUOI_TUAN : null;
}

/** Rà #120: "Đã thi tới MT" = d mà MT1…MT(d) có MT rơi vào tuần chưa qua → số các MT đó (để nhắc lùi Tuần bắt đầu). */
export function mtDaThiChuaQua(lich: readonly number[], tuanBatDau: string, daThiToiMt: number, homNay: string): number[] {
  return Array.from({ length: daThiToiMt }, (_, i) => i + 1)
    .filter((n) => !laLichSu(addDaysIso(tuanBatDau.slice(0, 10), (tuanHocCuaMt(lich, n) - 1) * 7 + 6), homNay));
}

export type CachHuy = 'ca-luot' | null;

/** PR-MTGON (luật 4, chủ sản phẩm 08/10): Quản lý "Huỷ MT{n}" mọi lượt còn hiệu lực, mọi lúc — điểm của lượt xoá theo. Đã huỷ → null. */
export function cachHuyLuot(l: LuotSo, _ds?: LuotSo[]): CachHuy {
  return l.status === 'cancelled' ? null : 'ca-luot';
}

/** T42, K4-04: hạn duyệt đề nghị dời lần 2 = Chủ nhật của TUẦN CHỨA NGÀY GỬI (không phải tuần đích). */
export function hanDuyetDoiLan2(ngayGui: string): string {
  const d = new Date(`${ngayGui.slice(0, 10)}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;
  return addDaysIso(ngayGui.slice(0, 10), 6 - dow);
}

/** Điều kiện SQL "lượt tính nợ/hạn" — chèn vào WHERE mọi nơi đếm nợ, hạn, quá hạn, chờ chấm (Task 5). */
export const LUOT_TINH_NO_SQL = (a: string) => `${a}.lich_su = 0`;
/** "Lượt đã có điểm" (Q-B, K2-33): ít nhất một ô có band hoặc điểm thô. Dấu "-" không phải điểm. Trả 0/1. */
export const CO_DIEM_SQL = (a: string) =>
  `EXISTS (SELECT 1 FROM assessment_scores sx WHERE sx.attempt_id = ${a}.id AND (sx.band IS NOT NULL OR sx.raw_score IS NOT NULL))`;

/** Mốc đánh giá kế tiếp (K2-05, K2-31): lượt `planned`, không lịch sử, tuần từ thứ Hai tuần này trở đi — sớm nhất. */
export function mocKeTiep<T extends { status: string; lich_su: number; weekStart: string | null; attempt_no: number; huyHet?: number | boolean }>(
  ds: T[], homNay: string,
): T | null {
  const tuanNay = mondayOfDate(homNay);
  /* OV-1b: lượt mọi phần thi đã huỷ (`huyHet`, `LUOT_HUY_HET_SQL`) không chiếm chỗ mốc kế tiếp. */
  const con = ds.filter((x) => x.status === 'planned' && !x.lich_su && !x.huyHet && !!x.weekStart && x.weekStart.slice(0, 10) >= tuanNay);
  con.sort((a, b) => a.weekStart!.localeCompare(b.weekStart!) || a.attempt_no - b.attempt_no);
  return con[0] ?? null;
}

/** OV-1b: lượt có dòng kỹ năng mà KHÔNG còn kỹ năng bắt buộc nào chưa huỷ (mọi phần thi đã huỷ / bỏ khỏi đợt) — 1/0. */
export const LUOT_HUY_HET_SQL = (a: string) => `(EXISTS (SELECT 1 FROM attempt_skills hk WHERE hk.attempt_id = ${a}.id)
  AND NOT EXISTS (SELECT 1 FROM attempt_skills hk WHERE hk.attempt_id = ${a}.id AND hk.required = 1 AND hk.sit_status != 'cancelled'))`;
/**
 * MT ĐÃ XOÁ (Xoá MT / xoá từng môn tới hết — ô "Đã xoá"): không còn môn bắt buộc VÀ có môn ra khỏi đợt không vì vắng (khác huỷ vắng hết —
 * MT-HUY-XONG). Mốc PA quy chế "đến MT kế" bỏ qua MT đã xoá (`keHoachMocQuyChe`). XEP-MT-NHAC (chủ SP 07/11): MT đã xoá = đã xử lý — vẫn
 * tính "MT đã có" (`LUOT_MT_DA_CO_SQL`), không nhắc xếp lại.
 */
export const LUOT_DA_XOA_SQL = (a: string) => `(NOT EXISTS (SELECT 1 FROM attempt_skills hk WHERE hk.attempt_id = ${a}.id AND hk.required = 1)
  AND EXISTS (SELECT 1 FROM attempt_skills hk WHERE hk.attempt_id = ${a}.id AND hk.huy_vang = 0))`;
/** Thứ Hai tuần thi của MT kế tiếp sau lượt `src` (cùng lộ trình; bỏ MT thêm, MT huỷ, MT đã xoá) — mốc PA "đến MT kế" và chữ "đến MTn · W…". */
export const TUAN_MT_KE_SQL = (src: string) => `(SELECT p.week_start FROM assessment_attempts nx LEFT JOIN report_periods p ON p.id = nx.planned_period_id
         WHERE nx.cycle_id = ${src}.cycle_id AND nx.attempt_no > ${src}.attempt_no AND ${BO_MT_THEM_SQL('nx')} AND nx.status != 'cancelled' AND NOT ${LUOT_DA_XOA_SQL('nx')}
         ORDER BY nx.attempt_no LIMIT 1)`;
/** Cùng luật `mocKeTiep` cho câu đếm theo lô (không N+1). Tham số `?` = thứ Hai của tuần này. Đợt 44: MT thêm không là mốc. */
export const MOC_KE_TIEP_SQL = (a: string, rp: string) =>
  `${a}.kind != 'mtp' AND ${a}.status = 'planned' AND ${a}.lich_su = 0 AND NOT ${LUOT_HUY_HET_SQL(a)} AND ${rp}.week_start >= ?`;

/** K2-05: em FT "có mốc đánh giá tiếp theo" = có mốc kế tiếp, HOẶC đã qua MT cuối của lịch lớp (`soMt` = số MT của lịch) và đã có ngày/tháng thi. */
export function coMocTiepTheo(o: { coMoc: boolean; soMt: number; mtCuoi: number; coNgayThi: boolean }): boolean {
  return o.coMoc || (o.soMt > 0 && o.mtCuoi >= o.soMt && o.coNgayThi);
}

/**
 * P2 MT-DEM (chủ SP 24/10, R4.1): bộ đếm MT của em = lượt ĐÃ XONG / lượt ĐÃ TẠO. Lượt tính: `kind = 'mock'` (MT0 không), không huỷ, không
 * phải lượt mọi phần đã huỷ; lượt chưa xếp tuần vẫn tính (đã tạo). Đã xong = cùng luật nhãn `nhanLuot` (done, hoặc đủ điểm mọi kỹ năng bắt buộc).
 */
export type LuotDem = { kind: string; status: string; huyHet: boolean; coDiem: number; yeuCau: number };
export function demMtHocVien(ds: readonly LuotDem[]): { xong: number; tong: number } {
  const tinh = ds.filter((l) => l.kind === 'mock' && l.status !== 'cancelled' && !l.huyHet);
  return { xong: tinh.filter((l) => l.status === 'done' || (l.yeuCau > 0 && l.coDiem >= l.yeuCau)).length, tong: tinh.length };
}
/**
 * NHẮC XẾP MT CHỈ KHI THIẾU (chủ SP 07/11): MT ĐÃ CÓ của lộ trình = MỌI lượt Mock đã tạo — đã thi, có tuần, chưa tuần (máy đã tự xếp),
 * QL chủ động xoá (Xoá MT / Xoá lịch / bỏ hết môn) hay Huỷ MTn: đều đã xử lý, không nhắc xếp lại. MT0 không tính. Alias `a` = assessment_attempts.
 */
export const LUOT_MT_DA_CO_SQL = (a: string) => `${a}.kind = 'mock'`;
/**
 * MỘT hàm "lộ trình thiếu MT" — chỉ khi thiếu mới nhắc (việc "Xếp lịch MTn" ở Công việc, chip "Chưa đủ MT", "HV chưa đủ MT").
 * `soMtDaCo` đếm theo `LUOT_MT_DA_CO_SQL`; `soMacDinh` = `lichMtCua(...).length` (LT 3 · RF 2 · Khác / lớp thường 0 → không bao giờ thiếu).
 */
export const thieuMt = (soMtDaCo: number, soMacDinh: number, soMt?: number | null): boolean => soMtDaCo < soMtCan(soMt, soMacDinh);
/**
 * N239 (chủ SP 17/12): số MT lộ trình CẦN có = "Số lượng MT" HV mua (`learning_cycles.so_mt`) nếu đã ghi (> 0), không thì độ dài lịch mặc định.
 * Lộ trình không có lịch MT (Khác / lớp thường, `soMacDinh` 0) → 0: không bao giờ thiếu. `so_mt` 0 = nhập HV để trống → theo mặc định (thiếu thông tin báo riêng).
 */
export const soMtCan = (soMt: number | null | undefined, soMacDinh: number): number => (soMacDinh === 0 ? 0 : soMt && soMt > 0 ? soMt : soMacDinh);
/** Bản SQL của lượt tính trong `demMtHocVien` (alias `a` = assessment_attempts). */
export const LUOT_MT_TINH_SQL = (a: string) => `(${a}.kind = 'mock' AND ${a}.status != 'cancelled' AND (NOT ${LUOT_HUY_HET_SQL(a)}
  OR EXISTS (SELECT 1 FROM attempt_skills hk WHERE hk.attempt_id = ${a}.id AND hk.required = 1 AND hk.huy_vang = 3)))`;   // N484: ô "chưa chấm" không phải huỷ
/**
 * Bản SQL của lượt đã xong. `refreshOutcome` đặt `status = 'done'` mỗi lần lượt đủ điểm (mọi đường ghi điểm đi qua nó), nên ở máy chủ
 * "đủ điểm" ≡ `status = 'done'` — không tính lại điểm từng kỹ năng trong SQL.
 */
export const LUOT_MT_XONG_SQL = (a: string) => `(${LUOT_MT_TINH_SQL(a)} AND ${a}.status = 'done')`;

/** Một lượt khác trong cùng lộ trình, đủ để biết lượt đang dời có VƯỢT nó không (PR-LM, chủ sản phẩm 03/10). */
export type LuotLanCan = { attemptId: number; attemptNo: number; kind: string; tuanDau: string | null; coDiem: boolean; daThi: boolean; huy: boolean };

/**
 * Q-0310-1 + D1: dời lượt `attemptNo` tới tuần cuối `tuanCuoiMoi` thì mọi lượt SAU có tuần sớm nhất ≤ tuần đó là "bị vượt".
 * LUAT-NX-MT (chủ SP 22/10): bị vượt không còn chặn — chỉ NHẮC ("MT2 W sau MT3", `lechThuTuMt`).
 * Bỏ qua lượt trước, lượt đã huỷ, lượt chưa xếp tuần (`tuanDau` null — không có gì để vượt).
 */
export function luotBiVuot(ds: readonly LuotLanCan[], o: { attemptNo: number; tuanCuoiMoi: string }): { biVuot: LuotLanCan[] } {
  return {
    biVuot: ds
      .filter((x) => x.attemptNo > o.attemptNo && !x.huy && x.tuanDau !== null && x.tuanDau.slice(0, 10) <= o.tuanCuoiMoi.slice(0, 10))
      .sort((a, b) => a.attemptNo - b.attemptNo),
  };
}

/**
 * N239 (chủ SP 17/12, sửa N9 + LUAT-NX-MT): THỨ TỰ MT — tuần hoàn thành MT(n) > tuần hoàn thành MT(n−1) (tuần hoàn thành = muộn nhất các kỹ năng
 * bắt buộc chưa huỷ, `planned_period`). So theo tuần hoàn thành, không so từng kỹ năng (PTA 17/12 mục 7.2). `tuan` null = chưa xếp: không có gì để so.
 * `tuDong` (máy chủ điền): MT chưa điểm, lịch tự động — máy được lùi theo khi đổi Tuần bắt đầu. `chuaDiem`: chưa điểm (kể cả xếp tay) — lùi theo khi dời do vắng / nghỉ.
 */
export type MtTuanXong = { id: number; no: number; tuan: string | null; tuDong?: boolean; chuaDiem?: boolean };
export type ViPhamThuTuMt = { truoc: MtTuanXong | null; sau: MtTuanXong[] };
/** MT `no` đặt ở tuần hoàn thành `tuan`: MT trước có tuần ≥ (lấy MT muộn nhất) · các MT sau có tuần ≤ (theo số MT). */
export function viPhamThuTuMt(ds: readonly MtTuanXong[], o: { no: number; tuan: string }): ViPhamThuTuMt {
  const w = o.tuan.slice(0, 10);
  const co = ds.filter((x): x is MtTuanXong & { tuan: string } => x.no !== o.no && !!x.tuan);
  return {
    truoc: co.filter((x) => x.no < o.no && x.tuan.slice(0, 10) >= w).sort((a, b) => b.tuan.localeCompare(a.tuan) || b.no - a.no)[0] ?? null,
    sau: co.filter((x) => x.no > o.no && x.tuan.slice(0, 10) <= w).sort((a, b) => a.no - b.no),
  };
}
/** Lộ trình đang LỆCH thứ tự MT (chip "Lệch thứ tự MT" ở Kế hoạch Test): có MT nào tuần hoàn thành không sau mọi MT số nhỏ hơn. */
export function lechThuTuMt(ds: readonly Pick<MtTuanXong, 'no' | 'tuan'>[]): boolean {
  let max = '';
  for (const x of [...ds].filter((d) => d.tuan).sort((a, b) => a.no - b.no)) {
    const w = x.tuan!.slice(0, 10);
    if (w <= max) return true;
    max = w;
  }
  return false;
}

/** Kết quả đã huỷ (chưa khôi phục) của một lượt (T2). `vuotBoi` = nhãn lượt đã vượt ("MT1"). */
export type KetQuaHuy = { id: number; attemptId: number; luc: string; lyDo: string; nguoi: string | null; soDiem: number; vuotBoi: string | null };

/**
 * LUAT-NX-MT (chủ SP 22/10, `10` mục 7.4) — GHI CHÚ VẮNG dưới ô điểm của kỹ năng ĐÃ DỜI DO VẮNG: "vắng W3 SEP" (tuần CŨ — tuần có "-").
 * MỘT hàm cho mọi ô điểm (Kế hoạch Test, lưới lớp, Hồ sơ MT). `tuanCu` = thứ Hai (ISO) hoặc mã tuần "W3 SEP 2026" / "W3 SEP"; trống → null.
 */
export function chuDoiVang(tuanCu: string | null | undefined, homNay?: string | null): string | null {
  if (!tuanCu) return null;
  const iso = /^\d{4}-\d{2}-\d{2}/.test(tuanCu) ? tuanCu : homNay ? docTuanLich(tuanCu, homNay) : null;
  /* SUA-375: mã tuần dính một khối (NBSP) — ô hẹp xuống dòng thành "vắng / W2 SEP", không cắt "SEP" riêng. */
  return t('vắng {tuan}', { tuan: (iso ? tuanLich(iso, homNay) : tuanCu.replace(/ \d{4}$/, '')).replace(' ', '\u00a0') });
}

/** DON-HINH B6: chữ vắng của các ô một hàng — từ hai ô trở lên, ô nào cũng vắng cùng tuần thì gộp một chữ; khác → null (mỗi ô tự ghi). */
export function gopVangHang(chu: readonly (string | null)[]): string | null {
  return chu.length > 1 && chu[0] && chu.every((x) => x === chu[0]) ? chu[0] : null;
}

/** Một lượt cần lưu ở tab "Xếp theo học viên" (PR-XTHV): tuần sớm nhất trước / sau khi sửa; `taoMoi` = lượt chưa có (đi `/xep-moi`). */
export type BuocLuuLuot = { attemptNo: number; cu: string | null; moi: string; taoMoi: boolean };

/**
 * PR-XTHV: thứ tự lưu an toàn nhiều lượt của MỘT em — mỗi lần lưu đều qua kiểm "MT(n) sau MT(n−1)" của máy chủ, nên lượt dời lùi (sang
 * tuần sau) đi từ MT lớn xuống, rồi lượt dời tiến (sang tuần trước, hoặc chưa có tuần) từ MT nhỏ lên, cuối cùng tạo lượt mới từ nhỏ lên.
 * Trạng thái đầu và cuối hợp lệ thì mọi bước giữa cũng hợp lệ.
 */
export function thuTuLuuLuot<T extends BuocLuuLuot>(ds: readonly T[]): T[] {
  const lui = ds.filter((x) => !x.taoMoi && x.cu !== null && x.moi.slice(0, 10) > x.cu.slice(0, 10)).sort((a, b) => b.attemptNo - a.attemptNo);
  const tien = ds.filter((x) => !x.taoMoi && !lui.includes(x)).sort((a, b) => a.attemptNo - b.attemptNo);
  const moi = ds.filter((x) => x.taoMoi).sort((a, b) => a.attemptNo - b.attemptNo);
  return [...lui, ...tien, ...moi];
}
