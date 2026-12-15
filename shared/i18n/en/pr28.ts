/** PR-28 (chủ SP 17/12, mockup v41) — khối Tuyến "Việc này" (RC06), bảng em Nhận thông tin (RC01). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_PR28 = {
  'Việc này': 'This task',
  'Xong ✓ · đang làm ◉ · chưa tới lượt ○ · đã bỏ × · tạm dừng ⏸. "Việc này" = việc bạn đang mở.': 'Done ✓ · in progress ◉ · not yet ○ · dropped × · paused ⏸. "This task" = the task you have open.',
  'Vào': 'Joins',
  'Vào tuần': 'Joins week',
  '{n} HV · {l} lớp': '{n} students · {l} classes',
} satisfies Record<string, Dich>;
