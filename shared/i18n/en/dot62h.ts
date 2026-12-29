/** Đợt 62h (N542): Lịch sử ghi hệ thống thi hành lịch hẹn. */
import type { Dich } from '../en.ts';

export const EN_DOT62H = {
  'Hệ thống · theo hẹn của {ten}': 'System · as scheduled by {ten}',
  'Đổi phân công': 'Reassignment',
  'Kết thúc học từ {tu}': 'Finished from {tu}',
  'Đổi hẹn': 'Rescheduled',
  'Giữ như cũ': 'Keep as is',
  '{ten} · Bước tiếp chưa lưu: {loi}': '{ten} · Next step not saved: {loi}',
} satisfies Record<string, Dich>;
