/** Đợt 67b: BPXL chỉ có tin khi chuyển ngay (N563), Head có tin lớp thiếu GV (N565). */
import type { Dich } from '../en.ts';

export const EN_DOT67B = {
  'Chỉ báo tin': 'Notice only',
  'Lớp {lop} thiếu GV': 'Class {lop} has no teacher',
  '{n} lớp thiếu GV': (b) => `${b.n} ${b.n === 1 ? 'class has' : 'classes have'} no teacher`,
  'Tài khoản {ten} đã xoá': 'Account {ten} was deleted',
  '{code} thiếu {mon}': '{code} needs: {mon}',
} satisfies Record<string, Dich>;
