/** Đợt 65b (N560): huỷ luôn việc chuyển, xoá tài khoản, Báo cáo PH. */
import type { Dich } from '../en.ts';

export const EN_DOT65B = {
  'Huỷ luôn việc chuyển {n} HV': (b) => `Also cancel the transfer of ${b.n} ${b.n === 1 ? 'student' : 'students'}`,
} satisfies Record<string, Dich>;
