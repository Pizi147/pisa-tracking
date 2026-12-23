/** ĐỢT 15 (N361, N368, N370) — đăng ký / quên mật khẩu bằng mã, thư nhắc thứ Hai, kỹ năng chỉ cho GV: chữ web + câu lỗi máy chủ. */
import type { Dich } from '../en.ts';

export const EN_DOT15 = {
  'Chỉ Giáo viên có kỹ năng giảng dạy.': 'Only teachers have teaching skills.',
  'Chưa gửi được thư. Báo Quản trị.': 'Could not send the email. Tell the admin.',
  'Chưa gửi được thư. Thử lại sau ít phút.': 'Could not send the email. Try again in a few minutes.',
  'Chưa gửi được thư: thiếu khoá Gmail': 'Emails are off: Gmail key missing',
  'Nhập đủ 6 số của mã.': 'Enter all 6 digits of the code.',
  'Mã chưa đúng, còn {con} lần': 'Wrong code, {con} tries left',
  'Mã đã hết hạn': 'The code has expired',
  'Vừa gửi mã. Thử lại sau {giay} giây.': 'Code just sent. Try again in {giay} seconds.',
  'Đã gửi mã quá nhiều lần. Thử lại sau {phut} phút.': 'Too many codes sent. Try again in {phut} minutes.',
  'Có quá nhiều lần gửi mã từ mạng này. Thử lại sau {phut} phút.': 'Too many code requests from this network. Try again in {phut} minutes.',
  'Có quá nhiều lần nhập mã sai từ mạng này. Thử lại sau {phut} phút.': 'Too many wrong codes from this network. Try again in {phut} minutes.',
} satisfies Record<string, Dich>;
