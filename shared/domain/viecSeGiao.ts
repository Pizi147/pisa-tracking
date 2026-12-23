/**
 * Đợt 13 (N367, khung v58): việc một thao tác SẼ giao nếu lưu — máy chủ dựng từ đúng hàm sinh việc, web chỉ vẽ trong hộp báo.
 * `vai` đứng trước tên ("TVV Lan"); `nguoi` có thể kèm nhóm chung ('GV bộ môn'); `han` = ngày ISO.
 */
export type ViecSeGiao = { viec: string; vai: string; nguoi: string[]; han: string };

/** Nhiều HV / nhiều thao tác → một bảng: cùng việc + vai + hạn là một dòng, tên không lặp. Số việc ghi ở tiêu đề hộp = số dòng. */
export function gopViecSeGiao(ds: readonly ViecSeGiao[]): ViecSeGiao[] {
  const theo = new Map<string, ViecSeGiao>();
  for (const v of ds) {
    const k = `${v.viec}|${v.vai}|${v.han}`, co = theo.get(k);
    if (co) co.nguoi = [...new Set([...co.nguoi, ...v.nguoi])]; else theo.set(k, { ...v, nguoi: [...new Set(v.nguoi)] });
  }
  return [...theo.values()];
}
