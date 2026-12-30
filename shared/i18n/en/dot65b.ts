/** Đợt 65b (N560): huỷ luôn việc chuyển, xoá tài khoản, Báo cáo PH. */
import type { Dich } from '../en.ts';

export const EN_DOT65B = {
  'Huỷ luôn việc chuyển {n} HV': (b) => `Also cancel the transfer of ${b.n} ${b.n === 1 ? 'student' : 'students'}`,
  'Việc đang giữ': 'Current tasks', 'Số việc': 'Tasks', 'Sau khi xoá': 'After deletion',
  'Head làm thay': 'Head takes over', 'Chờ người mới': 'Waiting for a new owner', 'Người cùng vai': 'Others in the same role',
  '{n} việc chưa có người': '{n} unassigned tasks',
  'Tài khoản {ten} đã xoá, để lại {n} việc': 'Account {ten} was deleted, leaving {n} tasks',
  'Đã viết, còn trống': 'Written, with blanks', 'viết từ {ngay}': 'write from {ngay}',
} satisfies Record<string, Dich>;
