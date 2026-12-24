/** ĐỢT 25b — lịch đổi GV: tin Sắp nhận lớp, dải Chỉ xem ở hồ sơ lớp. */
import type { Dich } from '../en.ts';

export const EN_DOT25B = {
  /* Tin (máy chủ lưu chữ Việt, web dịch theo mẫu) */
  'Sắp nhận {lop} · {mon} từ {tuan}': 'You will teach {lop} · {mon} from {tuan}',
  'Bạn nhận {mon} từ {tuan}': 'You will teach {mon} from {tuan}',
  /* Hộp Lưu phân công */
  'Chờ nhận': 'To accept',
  /* Dải Sắp nhận ở hồ sơ lớp */
  'bàn giao {a}/{b} đã xác nhận': 'handover {a}/{b} confirmed',
  /* Panel thông tin lớp, đóng khi phân công chưa lưu */
  '{viec} chưa lưu — thay đổi sẽ mất.': '{viec} not saved: your changes will be lost.',
} satisfies Record<string, Dich>;
