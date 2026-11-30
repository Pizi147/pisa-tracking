/**
 * VI-PHAM-NHIEU (chủ SP 29/11 CRM (5), N82 30/11) — một lần ghi chọn NHIỀU nhóm và nhiều / không kỹ năng. CHỈ THÊM, chạy lặp không làm gì, khớp `schema.sql`:
 *   `violations.nhom_ds`    mọi nhóm, cách nhau dấu phẩy, khi > 1 nhóm. NULL = chỉ `category` (mọi dòng cũ).
 *   `violations.ky_nang_ds` mọi kỹ năng, cách nhau dấu phẩy, khi > 1 kỹ năng. NULL = chỉ `skill` (NULL = không kỹ năng).
 * `category` / `skill` vẫn là giá trị ĐẦU — nơi đọc một giá trị (nhãn dự phòng, lọc cũ) không vỡ. Dữ liệu cũ không phải ghi lại.
 */
export function migratePrViPhamNhieu(conn: any, applied: string[]) {
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('violations')`).all() as any[]).map((c) => c.name as string));
  if (!cot.size) return;
  if (!cot.has('nhom_ds')) {
    conn.exec('ALTER TABLE violations ADD COLUMN nhom_ds TEXT');
    applied.push('VI-PHAM-NHIEU: thêm violations.nhom_ds (nhiều nhóm một lần ghi). Dòng cũ NULL = một nhóm.');
  }
  if (!cot.has('ky_nang_ds')) {
    conn.exec('ALTER TABLE violations ADD COLUMN ky_nang_ds TEXT');
    applied.push('VI-PHAM-NHIEU: thêm violations.ky_nang_ds (nhiều kỹ năng một lần ghi). Dòng cũ NULL = một / không kỹ năng.');
  }
}
