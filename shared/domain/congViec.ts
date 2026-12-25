/**
 * CÔNG VIỆC — luật thuần cho Hỗ trợ học viên (lọc nhanh, Loại việc), Vận hành (hàng số, facet,
 * bốn trạng thái Q8) và Báo cáo đơn vị (nháp/nộp theo ô, theo đơn vị — Q12).
 *
 * Không truy vấn database, không đọc đồng hồ máy — `homNay` luôn được truyền vào (đặc tả G-6).
 * Đặc tả: docs/superpowers/specs/2026-09-22-ux-toan-web-truoc-deploy-design.md §1, §3.4, §3.13, §4.
 * Kế hoạch: docs/superpowers/plans/2026-09-23-pr-ra-cong-viec.md (Q1–Q18).
 */
import { ngayTheoGioVN } from './display.ts';
import { catDongPhu } from './hocVienLop.ts';
import { ngay } from './hienThiNgay.ts';
import { hanKyGhiKetQua, mondayOfDate, type PaKy } from './week.ts';
import { paKyCua, type DongPaKy } from './kyPa.ts';
import { TASK_GROUPS, TASK_PROGRESS_CLOSED, type TaskGroup, type TaskProgress } from './worklist.ts';
import { demDongViec, laKhan, type DongDem } from './tongQuan.ts';
import { t } from '../i18n/index.ts';

const DAY_MS = 86_400_000;
const addDaysIso = (iso: string, n: number): string =>
  new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetweenIso = (from: string, to: string): number =>
  Math.round((Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / DAY_MS);

/**
 * N81 (chủ SP 29/11): việc chưa xong đã quá HẠN của nó hơn 30 ngày — thôi hiện ở Công việc (mọi tab / chuông / badge / Tổng quan); việc chấm thì ô điểm
 * thành "Đã huỷ · quá hạn chấm" (`huyQuaHan30`, lượt quét ngày). Phân tích vẫn đếm thiếu. `han` = ngày (YYYY-MM-DD…); null = việc không hạn → không bao giờ.
 */
export const NGAY_QUA_HAN_BO = 30;
export const quaHan30 = (han: string | null | undefined, homNay: string): boolean => !!han && daysBetweenIso(han, homNay) > NGAY_QUA_HAN_BO;
/**
 * Loại việc KHÔNG ẩn sau 30 ngày quá hạn — Kết quả PA (N90: tự sang kỳ kế) · Chọn bước tiếp + Cập nhật KQ thi thật (N237 ② chủ SP 17/12: "như N90" —
 * HV có KQ mà chưa có bước tiếp không được biến khỏi Công việc) · Trao đổi với PH, kể cả sau Meeting (N295 ③). MỘT tập cho Công việc (`boQua30`) và Đang theo dõi.
 */
export const KHONG_AN_30: ReadonlySet<string> = new Set(['ghi_ket_qua_pa', 'buoc_tiep', 'thi_that', 'bao_ph_yt', 'phoi_hop_tvv', 'bao_ph']);   // `bao_ph`: tên loại ở Đang theo dõi
/** Việc mở loại `loai` hạn `han` thôi hiện (N81) — đã trừ `KHONG_AN_30`. */
export const anQuaHan30 = (loai: string, han: string | null | undefined, homNay: string): boolean => !KHONG_AN_30.has(loai) && quaHan30(han, homNay);

/**
 * N90 (chủ SP 30/11): kỳ Kết quả PA quá hạn > 30 ngày → kỳ đó "không ghi" và việc SANG KỲ KẾ — hạn kỳ kế theo CHÍNH lịch kỳ của PA (`hanKyGhiKetQua`:
 * tính từ ngày bắt đầu PA, chu kỳ theo bản Hạn mặc định lúc bắt đầu — cùng hàm `hanKeSauGhi` dùng khi ghi), lặp tới kỳ chưa quá 30 ngày. Việc không biến
 * khỏi Công việc. Tính lúc đọc, không ghi DB: Phân tích vẫn đếm mỗi kỳ bỏ là một nghĩa vụ thiếu (`obligations` từ `action_due`); GV ghi thì `hanKeSauGhi`
 * khép mọi kỳ đã qua như cũ. PA bổ trợ miễn phí: hạn cố định (ghi không dời hạn) → giữ hạn. `action_due` null → null.
 */
export const hanKqPaHieuLuc = (iv: DongPaKy, homNay: string): string | null => (iv.action_due ? kyKqPaHieuLuc(iv, homNay).han : null);
/** Như trên, kèm thông tin kỳ cho chữ kỳ (kỳ đã sang thì bắt đầu từ hạn kỳ vừa bỏ). */
export function kyKqPaHieuLuc(iv: DongPaKy, homNay: string): { han: string | null; ky: PaKy } {
  const ky = paKyCua(iv);
  if (!iv.action_due) return { han: null, ky };
  let h = iv.action_due.slice(0, 10);
  if (iv.kind === 'bo_tro_mien_phi') return { han: h, ky };
  while (quaHan30(h, homNay)) { ky.hanTruoc = h; h = hanKyGhiKetQua(ky.batDau, h, ky.soBuoi, ky.moc, ky.ky4Tu); }   // rà #2561: PA 1 buổi → lưới 1 tuần như `hanKeSauGhi`
  return { han: h, ky };
}

// ====================================================================== Hỗ trợ học viên — lọc nhanh

/** Bốn câu hỏi về hạn (đặc tả §3.4, thắng thiết kế §18.4 cũ — xem "Mâu thuẫn nguồn ↔ mã thật" #5). */
export const LOC_NHANH = ['tat-ca', 'qua-han', 'hom-nay', 'tuan-nay', 'den-het-tuan', 'khan'] as const;
export type LocNhanh = (typeof LOC_NHANH)[number];
export const LOC_NHANH_LABEL: Record<LocNhanh, string> = {
  'tat-ca': t('Tất cả'), 'qua-han': t('Quá hạn'), 'hom-nay': t('Hôm nay'), 'tuan-nay': t('Tuần này'), 'den-het-tuan': t('Đến hết tuần'), khan: t('Khẩn cấp'),
};

/** Việc dòng Hỗ trợ học viên tối thiểu cần có — trùng `WorkItem` của `mywork.ts`. */
export type MucLocNhanh = { urgency: 'overdue' | 'today' | 'normal'; due: string | null; khan?: boolean; con?: readonly { khan?: boolean }[] | null };


/**
 * Q4: "Tuần này" là hạn từ HÔM NAY đến CHỦ NHẬT tuần này (gồm cả Hôm nay), CHƯA quá hạn. Việc
 * không có hạn không vào ô nào ngoài "Tất cả". Bốn ô là bốn góc nhìn khác nhau, không phải một
 * phép chia — "Quá hạn" và "Tuần này" cố tình không chồng nhau vì quá hạn đã có ô riêng.
 */
export function khopLocNhanh(it: MucLocNhanh, loc: LocNhanh, homNay: string): boolean {
  if (loc === 'tat-ca') return true;
  if (loc === 'khan') return laKhan(it);
  if (loc === 'qua-han') return it.urgency === 'overdue';
  if (loc === 'hom-nay') return it.urgency === 'today';
  if (loc === 'den-het-tuan') return trongKhoiHomNay(it, homNay);
  if (!it.due) return false;
  const d = it.due.slice(0, 10);
  const chuNhat = addDaysIso(mondayOfDate(homNay), 6);
  return d >= homNay && d <= chuNhat;
}

/**
 * KHỐI "VIỆC CỦA TÔI · HÔM NAY" (PR-VAI-a Q1): việc QUÁ HẠN + việc có hạn từ hôm nay đến hết CHỦ NHẬT tuần này. Việc không hạn không vào.
 * MỘT luật cho khối trên Tổng quan GV, chip "Đến hết tuần" ở Công việc và "Xem hết (n)" trên điện thoại.
 */
export function trongKhoiHomNay(it: MucLocNhanh, homNay: string): boolean {
  if (it.urgency === 'overdue') return true;
  if (!it.due) return false;
  const d = it.due.slice(0, 10);
  return d >= homNay && d <= addDaysIso(mondayOfDate(homNay), 6);
}

/** Dòng tối thiểu để đếm phạm vi (OV-5a) — trùng `WorkItem` của `mywork.ts`. */
export type DongDemPhamVi = MucLocNhanh & {
  group: string; studentId: number | null; count: number | null; soBai?: number | null; emIds?: readonly number[] | null; con?: readonly DongDemPhamVi[];
};

/**
 * DÒNG PHẠM VI Công việc (OV-5a, mockup M1 §1): "n việc · m học viên" — n = số DÒNG (cùng badge), m = em KHÁC NHAU: em của việc một em + id em
 * của việc cả lớp (`emIds`, OV-11c CV-1 — không cộng dồn `count`). Chỉ xem Chấm điểm: "m bài cần chấm" (một bài = một kỹ năng của một em trong một lượt).
 * OV-11c (TE-4): đang lọc hạn (`loc`) thì dòng gộp chỉ đếm việc con KHỚP lọc — dưới "Quá hạn" chỉ bài quá hạn (= chỉ số Tổng quan).
 */
export function demPhamVi(dong: readonly DongDemPhamVi[], chiChamDiem: boolean, loc?: { loc: LocNhanh; homNay: string }): { nhom: number; so: number; donVi: string } {
  const khop = (d: DongDemPhamVi) => !loc || khopLocNhanh(d, loc.loc, loc.homNay);
  const la = (d: DongDemPhamVi): DongDemPhamVi[] => (d.con?.length ? d.con.filter(khop).flatMap(la) : [d]);
  const ds = dong.flatMap(la);
  if (chiChamDiem) return { nhom: dong.length, so: ds.reduce((n, d) => n + (d.soBai ?? d.count ?? (d.studentId !== null ? 1 : 0)), 0), donVi: t('bài cần chấm') };
  const em = new Set<number>();
  for (const d of ds) {
    if (d.studentId !== null) em.add(d.studentId);
    for (const id of d.emIds ?? []) em.add(id);
  }
  return { nhom: dong.length, so: em.size, donVi: t('học viên') };
}

/**
 * Số việc ở mỗi ô lọc nhanh — ĐÃ áp Loại việc đang chọn, CHƯA áp chính lọc nhanh (facet không tự lọc chính nó).
 * S11 (chủ SP 05/11): đếm DÒNG việc (`demDongViec`, dòng gộp "Cả lớp" = 1) — lọc trên dòng như danh sách, cùng đơn vị đầu nhóm, badge, Tổng quan.
 */
export function demLocNhanh<T extends MucLocNhanh & { group: string; key: string; studentId: number | null; con?: readonly T[] | null }>(
  items: readonly T[], loai: string | 'tat-ca' | undefined, homNay: string,
): Record<LocNhanh, number> {
  const base = !loai || loai === 'tat-ca' ? items : items.filter((it) => it.group === loai);
  const out = {} as Record<LocNhanh, number>;
  for (const loc of LOC_NHANH) out[loc] = demDongViec(base.filter((it) => khopLocNhanh(it, loc, homNay))).n;
  return out;
}

/** Khung mặc định của bảng Lớp tôi dạy (Q31-1): dạy cả hai → Fast Track; chỉ lớp thường → Lớp thường. */
export const khungMacDinhGv = (coFt: boolean, coThuong: boolean): 'ft' | 'thuong' => (!coFt && coThuong ? 'thuong' : 'ft');
/** PR-S6F-b (D7): khung đã nhớ chỉ dùng khi người xem CÓ lớp ở khung đó — không thì về khung mặc định (không bao giờ ra bảng rỗng mất công tắc). */
export const khungLopToiDay = (nho: string | null, coFt: boolean, coThuong: boolean): 'ft' | 'thuong' =>
  (nho === 'ft' && coFt) || (nho === 'thuong' && coThuong) ? nho : khungMacDinhGv(coFt, coThuong);

// ====================================================================== Người phụ trách

/** `?nguoi=` trên địa chỉ: "toi" · "tat-ca" · một ID · chuỗi lạ (kể cả rỗng/thiếu) → null. */
export function thamSoNguoi(s: string | null | undefined): 'toi' | 'tat-ca' | number | null {
  if (s === 'toi' || s === 'tat-ca') return s;
  if (s != null && /^[1-9]\d*$/.test(s)) return Number(s);
  return null;
}

/**
 * A-4 (rà luồng 30/11): đổi người xem / tab khi panel việc đang mở. Việc không còn trong danh sách đích → bỏ `viec` + các tham số của panel khỏi `next`
 * (đóng panel, đổi lại không hiện lại bất ngờ); còn trong danh sách đích thì giữ. Trả `true` nếu đã đóng.
 */
export function boViecLacKhoiUrl(next: URLSearchParams, dangMo: boolean, conTrong: boolean): boolean {
  if (!dangMo || conTrong) return false;
  for (const k of ['viec', 'panel', 'lc', 'ln']) next.delete(k);
  return true;
}

// ====================================================================== Vận hành — hàng số, facet, bốn trạng thái

/** Một dòng Vận hành, đủ để tính hàng số/facet — không cần toàn bộ bản ghi task. */
export type DongVanHanh = {
  progress: TaskProgress;
  due: string | null;
  /** N326: hạn có giờ, đã qua giờ (người dựng dòng tính — tệp này không đọc đồng hồ). */ quaGio?: boolean;
  reviewOn: string | null;
  completedAt: string | null;
  /** Số việc con CHƯA khép của chính dòng này. */
  subOpen: number;
  /** Tổng số việc con của dòng này (0 = không có việc con). */
  subTotal: number;
  group: TaskGroup;
  assigneeUserId: number | null;
};

const daKhep = (r: { progress: TaskProgress }): boolean => (TASK_PROGRESS_CLOSED as readonly string[]).includes(r.progress);
/** CHA-CON (PTA 30/11): cha Hoàn thành còn con mở — vẫn ở lọc "Đang mở" tới khi hết con mở; không quá hạn, không "Cần quyết định" (cha đã khép). */
const choCon = (r: DongVanHanh): boolean => r.progress === 'done' && r.subOpen > 0;

/** Q8: bốn định nghĩa — "Chờ người khác" và "Cần quyết định" CỐ Ý không chồng nhau. */
function isQuaHan(r: DongVanHanh, homNay: string): boolean {
  return !daKhep(r) && (!!r.quaGio || (!!r.due && r.due.slice(0, 10) < homNay));
}
function isChoNguoiKhac(r: DongVanHanh, homNay: string): boolean {
  return r.progress === 'paused' && (!r.reviewOn || r.reviewOn.slice(0, 10) > homNay);
}
function isCanQuyetDinh(r: DongVanHanh, homNay: string): boolean {
  const tamNgungDaToiHan = r.progress === 'paused' && !!r.reviewOn && r.reviewOn.slice(0, 10) <= homNay;
  const chaHetConMo = r.subTotal > 0 && r.subOpen === 0 && !daKhep(r);
  return tamNgungDaToiHan || chaHetConMo;
}
/** `completedAt` của cha có con = lúc xong của việc khép SAU CÙNG (cha hoặc con cuối — `listMgmtTasks`): vào "Vừa hoàn thành" khi con cuối xong. */
function isVuaXong(r: DongVanHanh, homNay: string): boolean {
  if (r.progress !== 'done' || !r.completedAt || choCon(r)) return false;
  const d = daysBetweenIso(ngayTheoGioVN(r.completedAt) ?? r.completedAt, homNay);
  return d >= 0 && d <= 6;
}

/** CHA-CON (chủ SP 30/11): cha hoàn thành trước con — "Hoàn thành · còn n việc con" (bảng · panel · Đang theo dõi dùng chung). `nhan` = nhãn tiến độ sẵn có. */
export const nhanTienDoVh = (progress: string, nhan: string, conMo: number): string =>
  progress === 'done' && conMo > 0 ? t('Hoàn thành · còn {n} việc con', { n: conMo }) : nhan;

export const HANG_SO = ['qua-han', 'cho-nguoi-khac', 'can-quyet-dinh', 'vua-xong'] as const;
export type HangSo = (typeof HANG_SO)[number];
export const HANG_SO_LABEL: Record<HangSo, string> = {
  'qua-han': t('Quá hạn'), 'cho-nguoi-khac': t('Chờ người khác'), 'can-quyet-dinh': t('Cần quyết định'),
  'vua-xong': t('Vừa hoàn thành (7 ngày)'),
};

export function khopHang(r: DongVanHanh, hang: HangSo, homNay: string): boolean {
  if (hang === 'qua-han') return isQuaHan(r, homNay);
  if (hang === 'cho-nguoi-khac') return isChoNguoiKhac(r, homNay);
  if (hang === 'can-quyet-dinh') return isCanQuyetDinh(r, homNay);
  return isVuaXong(r, homNay);
}

export function hangSoVanHanh(rows: DongVanHanh[], homNay: string): Record<HangSo, number> {
  const out = {} as Record<HangSo, number>;
  for (const h of HANG_SO) out[h] = rows.filter((r) => khopHang(r, h, homNay)).length;
  return out;
}

/** `'mo'` = chưa khép (mặc định giao diện) · năm trạng thái cụ thể · `'tat-ca'`. */
export const TRANG_THAI_LOC = ['mo', 'not_started', 'doing', 'paused', 'stopped', 'done', 'tat-ca'] as const;
export type TrangThaiLoc = (typeof TRANG_THAI_LOC)[number];

function khopTrangThai(r: DongVanHanh, tt: TrangThaiLoc): boolean {
  if (tt === 'tat-ca') return true;
  if (tt === 'mo') return !daKhep(r) || choCon(r);
  return r.progress === tt;
}

export type LocVanHanh = { group?: TaskGroup | 'tat-ca'; progress?: TrangThaiLoc; hang?: HangSo | 'tat-ca' };

function khopGroup(r: DongVanHanh, f: LocVanHanh): boolean {
  return !f.group || f.group === 'tat-ca' || r.group === f.group;
}
function khopHangLoc(r: DongVanHanh, f: LocVanHanh, homNay: string): boolean {
  return !f.hang || f.hang === 'tat-ca' || khopHang(r, f.hang, homNay);
}

export function locVanHanh(rows: DongVanHanh[], f: LocVanHanh, homNay: string): DongVanHanh[] {
  return rows.filter((r) => khopGroup(r, f) && khopTrangThai(r, f.progress ?? 'mo') && khopHangLoc(r, f, homNay));
}

export type FacetVanHanh = {
  group: Record<TaskGroup, number>;
  progress: Record<TrangThaiLoc, number>;
  hang: Record<HangSo, number>;
};

/**
 * Mỗi cột facet BỎ QUA chính bộ lọc của cột đó, để "chọn xong thì số không tự đổi theo lựa chọn
 * vừa bấm" (đặc tả G-10). Riêng hàng số CHỈ áp nhóm — "vừa hoàn thành" là việc đã khép, áp thêm
 * trạng thái/hàng vào chính nó thì vô nghĩa.
 */
export function facetVanHanh(rows: DongVanHanh[], f: LocVanHanh, homNay: string): FacetVanHanh {
  const rowsChoGroup = rows.filter((r) => khopTrangThai(r, f.progress ?? 'mo') && khopHangLoc(r, f, homNay));
  const rowsChoProgress = rows.filter((r) => khopGroup(r, f) && khopHangLoc(r, f, homNay));
  const rowsChoHang = rows.filter((r) => khopGroup(r, f));

  const group = {} as Record<TaskGroup, number>;
  for (const g of TASK_GROUPS) group[g] = rowsChoGroup.filter((r) => r.group === g).length;
  const progress = {} as Record<TrangThaiLoc, number>;
  for (const tt of TRANG_THAI_LOC) progress[tt] = rowsChoProgress.filter((r) => khopTrangThai(r, tt)).length;
  const hang = hangSoVanHanh(rowsChoHang, homNay);

  return { group, progress, hang };
}

/** Dòng phụ ở cột Hạn khi hạn đã dời (Q9) — hạn quá hạn vẫn tính theo hạn HIỆN TẠI, không đổi luật SLA. */
export function dongHanDaDoi(i: { hanGoc: string | null; lyDo: string | null }, homNay: string): string | null {
  if (!i.hanGoc) return null;
  const base = t('đã dời từ {ngay}', { ngay: ngay(i.hanGoc, homNay) });
  return catDongPhu(i.lyDo ? `${base} · "${i.lyDo}"` : base);
}

// ====================================================================== Báo cáo đơn vị (Q12)

export type OBaoCao = { status: string | null; note: string | null; submittedAt: string | null };

/** Trạng thái MỘT Ô — theo `submitted_at`, không phải theo `status` thô (nháp vẫn có mức). */
export function trangThaiO(o: OBaoCao): 'da-nop' | 'nhap' | 'chua' {
  if (o.submittedAt) return 'da-nop';
  if (o.status !== null || (o.note !== null && o.note !== '')) return 'nhap';
  return 'chua';
}

export type TrangThaiDonVi = { ma: 'da-nop' | 'nhap' | 'chua'; nhan: string; phu: string | null };

/** Q12: theo Ô, không theo đơn vị — trạng thái hàng đơn vị suy ra từ trạng thái từng ô của nó. */
export function trangThaiDonVi(o: OBaoCao[]): TrangThaiDonVi {
  const states = o.map(trangThaiO);
  const daNop = states.filter((s) => s === 'da-nop').length;
  const total = o.length;
  if (total > 0 && daNop === total) return { ma: 'da-nop', nhan: t('Đã nộp'), phu: null };
  if (states.every((s) => s === 'chua')) return { ma: 'chua', nhan: t('Chưa báo cáo'), phu: null };
  return { ma: 'nhap', nhan: t('Nháp · chưa nộp'), phu: t('đã nộp {daNop}/{total}', { daNop, total }) };
}

// ====================================================================== Form Giao việc (PR-GVa, F03 + F04)

/** Ngữ cảnh lúc MỞ form Giao việc: bộ lọc chi nhánh của trang, việc cha (khi tạo việc con), nhóm biết trước (mở từ mục báo cáo). */
export type NguCanhMoForm = { branchId: number | null; parent?: { branchId?: number | null; group?: string | null; due?: string | null } | null; defaultGroup?: string | null };

/**
 * Giá trị đầu của form Giao việc — tính MỘT lần lúc mở (F03: trước đây tính một lần lúc trang dựng, nên đổi bộ lọc rồi mở lại vẫn
 * mang chi nhánh cũ). Có việc cha thì chi nhánh theo việc cha (ô chi nhánh không hiện với việc con); không thì theo bộ lọc —
 * "Tất cả" → '' ("Toàn hệ thống"). Hạn việc con = hạn việc chính (chủ SP 17/12, PR-64; thay "hạn cha − 1" mục 8.6); hạn đã qua thì để trống.
 */
export function giaTriDauGiaoViec(c: NguCanhMoForm, homNay: string): { branch: string; group: string; due: string } {
  const p = c.parent ?? null;
  const branch = p ? String(p.branchId ?? '') : String(c.branchId ?? '');
  const group = p?.group ?? c.defaultGroup ?? 'curriculum';
  const hanCon = p?.due ? p.due.slice(0, 10) : '';
  return { branch, group, due: hanCon && hanCon >= homNay.slice(0, 10) ? hanCon : '' };
}

/** Kỳ (tuần) của việc giao GV, đọc từ `/ref/period-window`: đang tải · lỗi · không có tuần neo · đã rõ (id có thể null — resolve lúc gửi). */
export type TrangThaiKy = { loai: 'dang-tai' } | { loai: 'loi' } | { loai: 'khong-neo' } | { loai: 'co'; id: number | null; weekStart: string; code: string };

/** F04: chỉ 'co' mới cho giao. Lỗi thắng dữ liệu cũ còn trong bộ nhớ — không đoán tuần khi máy chủ vừa báo lỗi. */
export function trangThaiKyGiao(s: { loading: boolean; error: unknown; data: { id: number | null; weekStart: string; code?: string; isAnchor: boolean }[] | null }): TrangThaiKy {
  if (s.error) return { loai: 'loi' };
  if (s.loading || !s.data) return { loai: 'dang-tai' };
  const neo = s.data.find((p) => p.isAnchor);
  if (!neo) return { loai: 'khong-neo' };
  return { loai: 'co', id: neo.id, weekStart: neo.weekStart, code: neo.code ?? '' };
}

/** Nút Giao chỉ bật khi kỳ đã rõ ('co') và không đang lưu. */
export function duocGiao(ky: TrangThaiKy, busy: boolean): boolean {
  return ky.loai === 'co' && !busy;
}

/**
 * UX-2 (4, chủ SP 16/10): Công việc › Hỗ trợ học viên trên máy tính — chưa mở việc nào thì tự mở việc đầu danh sách (thay khung trống "Chọn một việc").
 * Một lần mỗi bộ lọc (`daTuMo`): đóng panel không bật lại. Điện thoại (`manHep`) và danh sách 0 việc: không mở.
 */
/* CV-LOI (CV-09): chỉ tự mở khi việc đầu là việc CỦA người xem — QL / QT không bị mở lưới điểm của GV. */
export const viecTuMo = <T extends { key: string; mine: boolean }>(ds: readonly T[], o: { manHep: boolean; dangMo: boolean; daTuMo: boolean }): string | null =>
  (o.manHep || o.dangMo || o.daTuMo || !ds[0]?.mine ? null : ds[0].key);

/**
 * CV-LOI (CV-05, mockup 1e): VIỆC KẾ của hàng đợi = việc sau việc đang mở, CÙNG nhóm, cùng "của tôi" như việc đang mở, và `duoc` (đang hiện trên
 * danh sách, chưa xong). Không có → null (nơi gọi đóng panel, không nhảy sang nhóm khác).
 */
export function viecKeTiep<T extends { key: string; nhom: string; mine: boolean }>(ds: readonly T[], hienTai: string | null, duoc: (x: T) => boolean): T | null {
  const i = ds.findIndex((x) => x.key === hienTai);
  if (i < 0) return null;
  return ds.slice(i + 1).find((x) => x.nhom === ds[i].nhom && x.mine === ds[i].mine && duoc(x)) ?? null;
}
/**
 * M6 6b-3 (mockup panel-pilot ②b, ②d): dải "✓ Đã lưu … · Hoàn tác" của việc `tu` vừa lưu bằng "· việc tiếp ›" hiện ở đầu việc `den` mà nút đó đưa tới
 * (`den` = `tu`: việc kế cùng Case), hoặc ở thẻ "Hết việc" khi `den` = null. Mở việc khác bằng tay → không hiện (dải không thuộc việc đó).
 */
export function choDaiVuaLuu(v: { tu: string; den: string | null } | null, chon: string | null, het: boolean): 'viec' | 'het' | null {
  if (!v || !chon) return null;
  if (het) return v.den === null && v.tu === chon ? 'het' : null;
  return v.den === chon ? 'viec' : null;
}
/**
 * VIEC-XONG-AN (PTA rà #1905): việc đang mở đã rời danh sách (xong, dải hết giờ; dòng gộp vừa tan) vẫn cần chỗ trong hàng đợi "việc tiếp" — chèn lại
 * theo vị trí đã nhớ `vt` (trước dòng đầu tiên đứng sau nó); không nhớ vị trí thì cuối. Đã có trong `ds` → giữ nguyên.
 */
export function chenTheoViTri<T extends { key: string }>(ds: readonly T[], it: T | null, vt: (x: T) => number | undefined): T[] {
  if (!it || ds.some((x) => x.key === it.key)) return [...ds];
  const v = vt(it);
  const i = v === undefined ? -1 : ds.findIndex((x) => (vt(x) ?? Infinity) > v);
  return i < 0 ? [...ds, it] : [...ds.slice(0, i), it, ...ds.slice(i)];
}
/** CONG-VIEC-2 (mockup "việc tiếp", V12 ⑤): như `viecKeTiep` nhưng đi hết nhóm — sau việc đang mở, rồi vòng lên đầu nhóm. */
export function viecKeTiepVong<T extends { key: string; nhom: string; mine: boolean }>(ds: readonly T[], hienTai: string | null, duoc: (x: T) => boolean): T | null {
  const i = ds.findIndex((x) => x.key === hienTai);
  return i < 0 ? null : viecKeTiep([...ds.slice(i), ...ds.slice(0, i)], hienTai, duoc);
}

/** Đợt 25 c6: "Việc tiếp ›" — dòng đang hiện phía sau, rồi dòng phía sau còn ẩn ("Xem thêm", vạch gập), hết nhóm mới vòng lên. */
export const viecTiepTheo = <T extends { key: string; nhom: string; mine: boolean }>(ds: readonly T[], hienTai: string | null, con: (x: T) => boolean, dangHien: (x: T) => boolean): T | null =>
  viecKeTiep(ds, hienTai, (x) => con(x) && dangHien(x)) ?? viecKeTiepVong(ds, hienTai, con);

// ====================================================================== OV-15d — lọc người (Của tôi · Của GV · Tất cả)

/** OV-15d (mockup 2 mục 3): trục lọc duy nhất không thấy trên màn là "người". Ba ô đếm từ CÙNG một danh sách: Của tôi + Của GV = Tất cả. */
export const LOC_NGUOI_VIEC = ['toi', 'gv', 'tat-ca'] as const;
export type LocNguoiViec = (typeof LOC_NGUOI_VIEC)[number];
export const LOC_NGUOI_VIEC_LABEL: Record<LocNguoiViec, string> = { toi: t('Của tôi'), gv: t('Của GV'), 'tat-ca': t('Tất cả') };
/** "Của GV" = mọi việc không phải của người xem, kể cả việc chưa có người phụ trách (để Phân công). */
/** "Của GV" = việc người khác không giữ vai Head / GĐCN / Quản trị (`ownerQl`, máy chủ) — cùng luật với Tổng quan "GV quá hạn" (`quaHanCuaGv`). */
export const khopNguoiViec = (it: { mine: boolean; ownerQl?: boolean }, loc: LocNguoiViec): boolean =>
  loc === 'tat-ca' || (loc === 'toi' ? it.mine : !it.mine && !it.ownerQl);
/**
 * S11 (chủ SP 05/11): ô "Của tôi" = số badge Công việc — dòng CỦA người xem cần làm ngay (quá hạn + gần hạn N148, `demDongViec`); 0 → không số.
 * "Của GV" / "Tất cả" không số. Máy chủ `demSo` (`summary.canLamNgay`) tính bằng cùng `demDongViec` (phép kiểm BCT-1 so hai bên).
 */
export const soCuaToi = <T extends DongDem & { mine: boolean }>(ds: readonly T[], cuaToi: (d: T) => boolean = (d) => d.mine, homNay = ''): number =>
  demDongViec(ds.filter(cuaToi), homNay).canLamNgay;

// ====================================================================== V5 UI-CONG-VIEC — dòng theo em, vạch hạn (T01, T14)

export type MucTheoEm<T> = { kieu: 'dong'; it: T } | { kieu: 'em'; khoa: string; ten: string; lop: string | null; viec: T[] };
/**
 * T01 + CONG-VIEC-2 (mockup `thiet-ke/v7/cong-viec-2.html`, tầng ②): mọi việc lẻ của một em trong cùng nhóm → MỘT khối tên em + dòng con từng việc
 * (Case R ≠ Case W1, mỗi việc hạn riêng) — em một việc cũng có khối (một dáng, không đổi theo số việc). Dòng gộp lớp mà mọi việc là của một em ("1 em · 2 việc", BỎ ở truy vết mục 3) tách ra thành việc của em đó. Dòng gộp nhiều em và
 * dòng làm cả dòng (`caDong`: Xác nhận PA cùng lúc, Nhập điểm theo tuần) giữ nguyên. Thứ tự: khối em đứng ở chỗ việc đầu tiên của em.
 */
export function xepTheoEm<T extends { key: string; studentId: number | null; studentName: string; classCode: string | null; con?: T[] }>(
  ds: readonly T[], caDong: (it: T) => boolean,
): MucTheoEm<T>[] {
  const phangDs = ds.flatMap((it) => (it.con?.length && !caDong(it) && it.con.every((c) => c.studentId !== null && c.studentId === it.con![0].studentId) ? it.con : [it]));
  const le = (it: T) => !it.con?.length && it.studentId !== null;
  const daDat = new Set<number>();
  const out: MucTheoEm<T>[] = [];
  for (const it of phangDs) {
    if (!le(it)) { out.push({ kieu: 'dong', it }); continue; }
    if (daDat.has(it.studentId!)) continue;
    daDat.add(it.studentId!);
    const viec = phangDs.filter((x) => le(x) && x.studentId === it.studentId);
    out.push({ kieu: 'em', khoa: `em:${it.studentId}`, ten: it.studentName, lop: it.classCode, viec });
  }
  return out;
}

/**
 * T14 (mockup V5 `.vach-han`, P7): nhóm Chấm điểm chia ba vạch theo hạn — Quá hạn · Hạn đến hết tuần này · Hạn sau tuần này (gập sẵn, chữ trung
 * tính). `cuoiTuan` = Chủ nhật tuần này — nhãn vạch ghi ngày thật (`dd/mm`), không "tuần này / tuần sau".
 */
export function chiaVachHan<T extends MucLocNhanh>(ds: readonly T[], homNay: string): { quaHan: T[]; denHetTuan: T[]; sau: T[]; cuoiTuan: string } {
  const quaHan = ds.filter((x) => x.urgency === 'overdue');
  const denHetTuan = ds.filter((x) => x.urgency !== 'overdue' && trongKhoiHomNay(x, homNay));
  return { quaHan, denHetTuan, sau: ds.filter((x) => !trongKhoiHomNay(x, homNay)), cuoiTuan: addDaysIso(mondayOfDate(homNay), 6) };
}

/**
 * P11 VIEC-DUNG-VAI (chủ SP 24/10 mục 6.1): MÔN của một việc ở cột Việc theo em (QL / Admin gộp theo môn). Nhóm gắn kỹ năng đọc nhãn `phu` có sẵn
 * của `/my-work` — mọi mẫu đều qua `tenMon` (nhãn môn / ô chuẩn của lớp: "Reading", "Writing Task 1", "Grammar + Vocabulary"); Nhập điểm nhiều môn
 * ("Listening, Reading") lấy môn đầu. "Kết quả cuối · {PA}", "Kỹ năng" (Case chưa có môn), nhóm khác, `phu` rỗng → null ("Khác") — không bao giờ mất việc.
 * ponytail: khoá theo chữ `phu` — đổi chữ `phu` ở `mywork.ts` có thể làm việc rơi vào "Khác" (VDV-5 bắt); nâng cấp = thêm trường môn có cấu trúc vào
 * WorkItem (đổi băm TD4-a).
 */
const NHOM_CO_MON = new Set(['score', 'ghi_nhan_xet', 'cause', 'no_plan', 'ghi_ket_qua_pa', 'xac_nhan_pa', 'xem_nx_s', 'nhan_case']);
export function monCuaViec(it: { group: string; phu?: string | null }): string | null {
  const m = NHOM_CO_MON.has(it.group) && it.phu ? it.phu.split(', ')[0].trim() : '';
  return m && m !== 'Kỹ năng' && !m.includes(' · ') ? m : null;
}

/** Một dòng của ô Việc QL: việc gấp nhất của môn (`dau`) + số việc còn lại cùng môn (`them`). `mon` null = dòng "Khác". */
export type DongViecMon<T> = { mon: string | null; dau: T; them: number };
/** Số dòng mặc định của ô Việc ("Xem thêm n" mở hết) — HV-LOP-SUA (chủ SP 27/10): tối đa 2 việc. */
export const SO_DONG_VIEC_MAC_DINH = 2;

/** Gộp việc theo môn, GIỮ thứ tự đầu vào (đã sắp gấp nhất trước): dòng đứng theo việc gấp nhất của môn. Σ (1 + them) = số việc vào. */
export function gopViecTheoMon<T>(ds: readonly T[], monCua: (x: T) => string | null): DongViecMon<T>[] {
  const m = new Map<string | null, DongViecMon<T>>();
  for (const x of ds) {
    const k = monCua(x);
    const d = m.get(k);
    if (d) d.them += 1; else m.set(k, { mon: k, dau: x, them: 0 });
  }
  return [...m.values()];
}

/**
 * N126 ⑪ (chủ SP 02/12 chê "Tình hình học  Tình hình học tập", "Xếp lịch họp  Xếp lịch họp CX/GĐCN"): MỘT luật chung cho ô Chi tiết của dòng Công việc —
 * mẩu chữ trùng tên việc ngắn, hoặc hai bên là tiền tố của nhau theo từ ("Tình hình học" ⊂ "Tình hình học tập"), thì bỏ (tên việc đã hiện).
 * Không phân biệt hoa thường; chỉ cắt theo ranh giới từ ("Xử lý" không nuốt "Xử lýx").
 */
export function trungTenViec(ten: string | null | undefined, x: string): boolean {
  if (!ten) return false;
  const a = ten.trim().toLocaleLowerCase('vi');
  const b = x.trim().toLocaleLowerCase('vi');
  return !!a && !!b && (a === b || b.startsWith(`${a} `) || a.startsWith(`${b} `));
}

/** N428 (B2): "BPXL nhận thông tin · {HV}" ở danh sách → "Nhận thông tin": ô HV, ô Lớp, ô Phụ trách đã ghi ai (`daGhi`). Đổi lúc hiện nên việc cũ đang mở cũng đúng. */
export function tenViecTrongDong(tieuDe: string, daGhi: readonly (string | null | undefined)[]): string {
  const [dau, ...sau] = tieuDe.split(' · ');
  return /^(BPXL|GVCN) nhận thông tin$/.test(dau) ? [t('Nhận thông tin'), ...sau.filter((x) => !daGhi.includes(x) && !/^\d+ HV$/.test(x))].join(' · ') : tieuDe;
}

/** N428 (B2): mẩu chữ dòng Báo cáo PH ở Công việc (tuần đứng đầu, không lặp "Báo cáo" của tên mục). `ghiViec`: mục có cả việc viết lẫn việc theo dõi quá hạn. */
export function mauBaoCaoPh(it: { group: string; contextLabel: string | null }, ghiViec: boolean): string[] {
  const mau = (it.contextLabel ?? '').split(' · ').filter((x) => x && !/^Báo cáo( tháng)?$/.test(x) && !/^thiếu \d+ HV$/.test(x)).map((x) => x.replace(/^Báo cáo (Progress|Final|Checkpoint)$/, '$1'));
  const laTuan = (x: string) => /^W[1-5] [A-Z]{3}( \d{4})?$/.test(x);
  const quaHan = it.group === 'bc_ph_qua_han';
  return [...mau.filter(laTuan), ...(ghiViec && !quaHan ? [t('Viết')] : []), ...mau.filter((x) => !laTuan(x)), ...(ghiViec && quaHan ? [t('báo cáo quá hạn')] : [])];
}
