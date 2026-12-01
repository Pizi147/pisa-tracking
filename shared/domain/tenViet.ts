/**
 * XẾP TÊN KIỂU VIỆT (N123, chủ SP 02/12): tên (từ cuối) → tên đệm → họ, so theo tiếng Việt (`localeCompare('vi')`).
 * MỘT hàm cho mọi danh sách người / HV (Bảng vận hành, Phân tích GV, danh sách HV hồ sơ lớp…). Cùng khoá → so cả chuỗi gốc cho ổn định.
 */
const VI = new Intl.Collator('vi');

/** "Lê Minh Khoa" → "Khoa Minh Lê". */
export const khoaTenViet = (ten: string | null | undefined): string => String(ten ?? '').trim().split(/\s+/).reverse().join(' ');

export function soTenViet(a: string | null | undefined, b: string | null | undefined): number {
  return VI.compare(khoaTenViet(a), khoaTenViet(b)) || VI.compare(String(a ?? ''), String(b ?? ''));
}
