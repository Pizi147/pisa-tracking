/** Đợt 65e: Về lộ trình cũ (N558) — hoàn tác quyết định Lộ trình mới đã chạy. */
import type { Dich } from '../en.ts';

export const EN_DOT65E = {
  'Lớp {x} đã kết thúc: chọn lớp cho HV.': 'Class {x} has finished: choose a class for the student.',
  'Chỉ về được khi Lộ trình mới đã bắt đầu.': 'You can only go back after the new course has started.',
  'HV đang nghỉ: hoàn tác lần nghỉ trước, rồi về lộ trình cũ.': 'The student is not studying: undo that first, then go back to the previous course.',
  'HV đã sang lộ trình khác nữa: về lộ trình liền trước đã.': 'The student has moved to another course since: go back to the one before it first.',
  'Lộ trình mới đã chọn bước tiếp: bỏ bước tiếp đó trước.': 'The new course already has a next step: remove that next step first.',
  'Chọn lớp Fast Track đang học.': 'Choose a running Fast Track class.',
  'Về lộ trình cũ': 'Back to previous course',
  'Đã về lộ trình cũ': 'Went back to previous course',
  'Hoàn tác về lộ trình cũ': 'Undo back to previous course',
  '{ten} · Đã về {x}': '{ten} · Back to {x}',
  'Về {x}': 'Back to {x}',
  'Chưa mở lại được: {ds}': 'Could not reopen: {ds}',
  '{lop} đã kết thúc, chọn lớp khác': '{lop} has finished, choose another class',
  '{lt}: giữ ở hồ sơ, đã đóng': '{lt}: kept in the profile, closed',
  '{lt}: chưa có dữ liệu, gỡ bỏ': '{lt}: no data yet, removed',
  'Lộ trình mới đã có thêm dữ liệu.': 'The new pathway already has more data.',
  '**{x}** về lại lớp cũ': '**{x}** is back in the previous class',
  '**{x}** về lại lộ trình cũ': '**{x}** is back on the previous pathway',
  'chờ chọn bước tiếp': 'next step not chosen yet',
  'Từ {lop} ({cn})': 'From {lop} ({cn})',
  'Lộ trình mới sau thi': 'New pathway after the exam',
  'Học tiếp sau thi': 'Continues after the exam',
  'Quay lại học — lớp cũ đã kết thúc': 'Back to study, previous class has finished',
} satisfies Record<string, Dich>;
