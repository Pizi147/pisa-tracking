/** ĐỢT 15 (N361, N368, N370) — đăng ký / quên mật khẩu bằng mã, thư nhắc thứ Hai, kỹ năng chỉ cho GV: chữ web + câu lỗi máy chủ. */
import type { Dich } from '../en.ts';

export const EN_DOT15 = {
  'Chỉ Giáo viên có kỹ năng giảng dạy.': 'Only teachers have teaching skills.',
  'Chưa gửi được thư. Báo Quản trị.': 'Could not send the email. Tell the admin.',
  'Chưa gửi được thư. Thử lại sau ít phút.': 'Could not send the email. Try again in a few minutes.',
  'Chưa gửi được thư: thiếu khoá Gmail': 'Emails are off: Gmail key missing',
} satisfies Record<string, Dich>;
