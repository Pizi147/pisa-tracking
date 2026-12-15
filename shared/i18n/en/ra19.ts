/** PR-19 (rà toàn web 16/12): Test & điểm — tổng câu L/R cố định, dấu nháp, phạm vi dải. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA19 = {
  'Listening / Reading luôn {n} câu.': 'Listening / Reading always has {n} questions.',
  'Đã lưu nháp · thiếu {n} tiêu chí': 'Draft saved · {n} criteria missing',
  'Nháp: {n}/4 tiêu chí': 'Draft: {n}/4 criteria',
} satisfies Record<string, Dich>;
