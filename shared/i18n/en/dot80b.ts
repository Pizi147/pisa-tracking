/** Đợt 80b (N596): đơn vị đếm, Đạt từ, đề xuất Target tại chỗ, SĐT khi dán HV. */
import type { Dich } from '../en.ts';

export const EN_DOT80B = {
  'PA, bài': 'actions, papers',
  'Chưa xong: {n} PA, bài — xem theo người': 'Not done: {n} actions, papers — view by person',
  'Quá hạn: {n} PA, bài — xem theo người': 'Overdue: {n} actions, papers — view by person',
  '{n} từ trước khoảng này': '{n} from before this period',
  '{a}/{b} tới hạn · {m} làm muộn': '{a}/{b} due · {m} done late',
  '0 tới hạn': '0 due',
  'chờ duyệt {x}': 'awaiting approval: {x}',
  'Đang đếm HV SOS…': 'Counting SOS students…',
  'Chưa đếm được HV SOS': 'Could not count SOS students',
  'Sẽ thêm {n} HV SOS': 'Adds {n} SOS students',
  'Sẽ bớt {n} HV SOS': 'Removes {n} SOS students',
  'Số HV SOS không đổi': 'SOS count stays the same',
} satisfies Record<string, Dich>;
