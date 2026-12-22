/** PR-TB3 (N209 4.1–4.2, mockup `thiet-ke/2026-12-12-nhac-viec/`) — nút Nhắc việc, hộp 3 tab, pop-up tin mới · B2 hộp chuông. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_TB3_NHAC_VIEC = {
  'Quan trọng': 'Important',
  Muộn: 'Late',
  'Không có việc trong 7 ngày tới': 'No tasks in the next 7 days',
  'Trao đổi với PH về nhắc nhở': 'Notify parents of reminders',
  'Trao đổi với PH về tình hình học tập': 'Update parents on progress',
  'Trao đổi với PH về Phối hợp SOS': 'Contact parents about SOS support',
  'Trao đổi với PH sau họp': 'Contact parents after the meeting',
  'Trao đổi với PH về chuyển lớp': 'Contact parents about the class transfer',
  'Mở Công việc': 'Open Tasks',
  'Bị trả lại': 'Returned',
  'Nhắc việc, {n} việc': (b) => `Task reminders, ${b.n} ${Number(b.n) === 1 ? 'task' : 'tasks'}`,
  ', {n} muộn': ', {n} late',
  'Nhắc việc, không có việc gấp': 'Task reminders, nothing urgent',
  'Tin này không có trang để mở.': 'This notification has no page to open.',
  '{n} tin mới': (b) => `${b.n} new ${b.n === 1 || b.n === '1' ? 'notification' : 'notifications'}`,
  /* B2 — hộp chuông (N209 4.2 · N211). */
  'Nhắc tên bạn': 'Mentioned you',
  'hạn {d}': 'due {d}',
  '{n} vi phạm mới · {lop}': '{n} new incidents · {lop}',
  'Tất cả thông báo': 'All notifications',
  'Về thông báo mới': 'Back to recent notifications',
  'Chưa có thông báo': 'No notifications yet',
  '+{n} tin cũ': '+{n} older',
} satisfies Record<string, Dich>;
