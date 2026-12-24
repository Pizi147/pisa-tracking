import { VI_PHAM_TOI_DA_LAN } from '../../../../shared/domain/index.ts';

/** N384: số mục còn thêm được vào một lần xử lý đang có `soMuc` mục (lần cũ quá 8 → 0). */
export const choCon = (soMuc: number): number => Math.max(0, VI_PHAM_TOI_DA_LAN - soMuc);
/** Hộp hỏi: chọn được bao nhiêu mục — lần còn chỗ thì theo chỗ còn, đã đủ thì cho lần mới. */
export const tranChon = (soMuc: number): number => choCon(soMuc) || VI_PHAM_TOI_DA_LAN;
/** Tích sẵn: mục `vua` bấm trước, rồi mục xảy ra sớm nhất, tới `tran`. */
export function tichSan(ds: readonly { id: number; occurredOn: string }[], vua: readonly number[], tran: number): number[] {
  const cu = [...ds].sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id).map((v) => v.id);
  return [...cu.filter((id) => vua.includes(id)), ...cu.filter((id) => !vua.includes(id))].slice(0, tran);
}
