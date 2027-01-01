/** Đợt 81c (N598): đơn vị đếm ở Bảng vận hành, nhật ký hoàn tác chương trình. */
import type { Dich } from '../en.ts';

export const EN_DOT81C = {
  'việc, bài': 'tasks, papers',
  'Chưa xong: {n} việc, bài — xem theo người': 'Not done: {n} tasks, papers — view by person',
  'Quá hạn: {n} việc, bài — xem theo người': 'Overdue: {n} tasks, papers — view by person',
  '{n} việc, bài · {g} người': '{n} tasks, papers · {g} people',
  'Hoàn tác sửa chương trình': 'Undo programme edit',
} satisfies Record<string, Dich>;
