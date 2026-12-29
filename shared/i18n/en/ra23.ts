/** PR-23 (rà toàn web 16/12): Quản trị + Tutor — hộp Xoá tài khoản câu thường. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA23 = {
  'Khi xoá': 'On delete',
  'Khoá đăng nhập, ẩn khỏi danh sách; lịch sử vẫn giữ tên. Khôi phục được ở Tài khoản › Đã xoá.': 'Sign-in is blocked and the account is hidden from lists; history keeps the name. Restore it from Accounts › Deleted.',
  'Đã có trong hệ thống': 'Already in the system',
} satisfies Record<string, Dich>;
