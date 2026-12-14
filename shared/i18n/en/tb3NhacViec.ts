/** PR-TB3 (N209 4.1–4.2, mockup `thiet-ke/2026-12-12-nhac-viec/`) — nút Nhắc việc, hộp 3 tab, pop-up tin mới. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_TB3_NHAC_VIEC = {
  'Quan trọng': 'Important',
  Muộn: 'Late',
  'Không còn việc gấp': 'Nothing urgent left',
  'Mở Công việc': 'Open Tasks',
  'Bị trả lại': 'Returned',
  'Nhắc việc, {n} việc': (b) => `Task reminders, ${b.n} ${Number(b.n) === 1 ? 'task' : 'tasks'}`,
  ', {n} muộn': ', {n} late',
  'Nhắc việc, không có việc gấp': 'Task reminders, nothing urgent',
  'Tin này không có trang để mở.': 'This notification has no page to open.',
  '{n} tin mới': (b) => `${b.n} new ${b.n === 1 || b.n === '1' ? 'notification' : 'notifications'}`,
} satisfies Record<string, Dich>;
