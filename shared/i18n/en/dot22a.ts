/** ĐỢT 22a (N395): dải "Chỉ xem" nhiều người nhận, dải "Sắp nhận" không có phiếu bàn giao. */
import type { Dich } from '../en.ts';

export const EN_DOT22A = {
  'giao': 'handed to',
  '{mon} giao {ten} từ {ngay} · còn xem tới {den}': '{mon} handed to {ten} from {ngay} · you can view until {den}',
  'từ {lop} vào lớp từ {tuan}': 'from {lop}, joining {tuan}',
} satisfies Record<string, Dich>;
