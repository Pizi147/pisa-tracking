/** ĐỢT 27: gom sửa lỗi (N422, N432, N433, N434 lý do). */
import type { Dich } from '../en.ts';

export const EN_DOT27 = {
  'Đề nghị bỏ': 'Request to drop',
  'Cần ghi rõ': 'Please specify',
  'Lý do: Cần ghi rõ.': 'Reason: Please specify.',
  'Lý do: {loi}.': 'Reason: {loi}.',
  'ở': 'at',
  'gốc {tuan}': 'original {tuan}',
  'Hệ thống trả bài nhập nhầm về lớp cũ': 'System returned a wrongly filed test to its old class',
  'Hoàn tác trả bài về lớp cũ': 'Undid return of test to old class',
} satisfies Record<string, Dich>;
