import type { Dich } from '../en.ts';

/** Đợt 75b (N577): xác nhận cả phiếu bàn giao. */
export const EN_DOT75B = {
  'Xác nhận {n} HV': 'Confirm {n} students',
  'Chỉ xác nhận HV này': 'Confirm this student only',
  'Đã xác nhận {n} HV': 'Confirmed {n} students',
  'còn {n} HV thiếu nhận xét': '{n} students still need a comment',
  'còn {n} HV thiếu góp ý': '{n} students still need feedback',
  'Chưa xác nhận HV nào': 'No students confirmed',
  '{n} HV đã được xác nhận trước đó': '{n} students were already confirmed',
  'Đã hoàn tác {a} HV · {b} HV vừa có thay đổi nên giữ nguyên': 'Undid {a} students · {b} students kept because they have since changed',
  '**{x}** đã xác nhận bàn giao {n} HV': '**{x}** confirmed handover of {n} students',
  'Danh sách HV không hợp lệ.': 'Invalid student list.',
  'Xác nhận một phần bàn giao đổi GV': 'Confirm part of teacher-change handover',
  'Hoàn tác xác nhận bàn giao đổi GV': 'Undo teacher-change handover confirmation',
} satisfies Record<string, Dich>;
