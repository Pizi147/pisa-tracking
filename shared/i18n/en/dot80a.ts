/** Đợt 80a: chữ mới ở tin nhận lớp (N596). */
import type { Dich } from '../en.ts';

export const EN_DOT80A = {
  'phải viết {n} phiếu bàn giao, hạn {ngay}': (b: Record<string, unknown>) => `${b.n} handover ${Number(b.n) === 1 ? 'note' : 'notes'} to write, due ${b.ngay}`,
} satisfies Record<string, Dich>;
