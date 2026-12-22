/**
 * CHI NHÁNH MẶC ĐỊNH (PR-NV, T9) — luật thuần, máy chủ (`goiYChiNhanh`) và web (`useChiNhanhMacDinh`) cùng gọi.
 * Thứ tự: (1) lần chọn trước · (2) chi nhánh có vai Quản lý (nhiều → nơi mình dạy nhiều lớp hơn) · (3) chi nhánh có nhiều lớp
 * mình dạy / chủ nhiệm nhất · (4) `cuoi`. Hoà → id nhỏ nhất. `null` = Tất cả chi nhánh.
 */
export type DauVaoChiNhanh = {
  /** Lần chọn trước (web) — nơi gọi chỉ truyền giá trị còn hợp lệ. */
  daChon: number | 'tat-ca' | null;
  /** Chi nhánh người xem có vai 'manager' (grant có branchId, không tính grant toàn hệ thống). */
  quanLy: readonly number[];
  /** Chi nhánh của MỖI lớp đang dạy / chủ nhiệm (có lặp — đếm số lớp). */
  lopDay: readonly number[];
  /** Luật 4: null = "Tất cả", hoặc chi nhánh đầu. */
  cuoi: number | null;
};

/**
 * Link trỏ MỘT thẻ / lớp / việc (chuông `?the=`, badge lớp `?lop=`, `?classId=`, `?mo-viec=`, `?open=`, Công việc `?viec=` — PR-04 K3-03) — không áp chi nhánh mặc định
 * (rà PR #205): đích có thể ở chi nhánh khác chi nhánh đã nhớ, lọc theo nhớ sẽ giấu mất đúng thứ người dùng bấm tới.
 */
export const THAM_SO_DICH = ['the', 'lop', 'classId', 'mo-viec', 'open', 'viec'] as const;
export const coDichLienKet = (q: { has(k: string): boolean }): boolean => THAM_SO_DICH.some((k) => q.has(k));
/** Đợt 8 · Việc 4: trang Công việc — `?viec=` KHÔNG bỏ chi nhánh mặc định (việc ngoài danh sách mở theo khoá `/my-work/mo`, N251 ①): mọi lối vào cùng một số việc. */
export const coDichLienKetCongViec = (q: { has(k: string): boolean }): boolean => THAM_SO_DICH.some((k) => k !== 'viec' && q.has(k));

export function chiNhanhMacDinh(i: DauVaoChiNhanh): number | null {
  if (i.daChon === 'tat-ca') return null;
  if (i.daChon !== null) return i.daChon;
  const soLop = (b: number) => i.lopDay.filter((x) => x === b).length;
  const nhieuNhat = (ds: readonly number[]) =>
    [...new Set(ds)].sort((a, b) => soLop(b) - soLop(a) || a - b)[0] ?? null;
  return nhieuNhat(i.quanLy) ?? nhieuNhat(i.lopDay) ?? i.cuoi;
}

/**
 * N218: chi nhánh trang Phân tích. Tab Test + SOS của người có vai Chuyên viên Xếp lịch mở MỌI chi nhánh, cả khi kiêm vai: `moiCn` = hiện ô chi nhánh,
 * mặc định chi nhánh gán. `anPhanRieng` = đang xem chi nhánh vai kia không mở → ẩn phần máy chủ không cho (khối PA, xuất từng lượt). Người kiêm vai sang
 * tab khác thì bỏ chi nhánh ngoài phạm vi vai kia. Không có vai Xếp lịch: `cn` trên URL → `macDinh`.
 */
export function chiNhanhPhanTich(o: {
  vai: readonly { role: string; branchId: number | null }[]; chiTestSos: boolean; tabSos: boolean; nhieuCn: boolean; cn: string | null; macDinh: number | null;
}): { branchId: number | null; moiCn: boolean; anPhanRieng: boolean } {
  const xepLich = o.vai.filter((v) => v.role === 'scheduler');
  const cnGan = xepLich.find((v) => v.branchId !== null)?.branchId ?? null;
  const moiCn = o.chiTestSos || (xepLich.length > 0 && o.tabSos);
  const vaiKhacMo = (cn: number | null) => !o.chiTestSos && o.vai.some((v) => v.role !== 'scheduler' && (v.branchId === null || v.branchId === cn));
  let chon: number | null | undefined = !o.cn ? undefined : o.cn === 'all' ? null : Number(o.cn);
  if (!moiCn && cnGan !== null && chon !== undefined && !vaiKhacMo(chon)) chon = undefined;
  const branchId = chon !== undefined ? chon : moiCn && (o.chiTestSos || !o.nhieuCn) ? cnGan : o.macDinh;
  return { branchId, moiCn, anPhanRieng: moiCn && !vaiKhacMo(branchId) };
}
