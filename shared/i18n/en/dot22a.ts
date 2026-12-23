/** ĐỢT 22a (N395): dải "Chỉ xem" nhiều người nhận, dải "Sắp nhận" không có phiếu bàn giao, SĐT ở form đăng ký. */
import type { Dich } from '../en.ts';

export const EN_DOT22A = {
  'giao': 'handed to',
  '{mon} giao {ten} từ {ngay} · còn xem tới {den}': '{mon} handed to {ten} from {ngay} · you can view until {den}',
  'từ {lop} vào lớp từ {tuan}': 'from {lop}, joining {tuan}',
  'Chỉ gồm chữ số (cho phép dấu cách, +, ., -), 8–15 chữ số': 'Digits only (spaces, +, . and - allowed), 8–15 digits',
} satisfies Record<string, Dich>;
