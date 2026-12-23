/** ĐỢT 22c Việc 12 — chuyển lớp khi rớt mạng: chưa rõ máy chủ đã lưu chưa. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_DOT22C = {
  'Chưa rõ đã lưu chưa · Thử lại': 'Not sure it was saved · Try again',
  '{n} HV chưa rõ đã lưu chưa · Thử lại': (b) => `Not sure ${b.n} ${b.n === 1 ? 'student was' : 'students were'} saved · Try again`,
} satisfies Record<string, Dich>;
