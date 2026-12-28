/** Đợt 61: chữ mới của các lỗi bấm thử theo vai. */
import type { Dich } from '../en.ts';
import { EN_DOT61F } from './dot61f.ts';

export const EN_DOT61 = {
  ...EN_DOT61F,
  'HV vừa đủ 3 vi phạm / 2 tuần và chưa có bậc để giữ: xử lý bằng cách nâng bậc.': 'This student has just reached 3 incidents / 2 weeks and has no level to keep: raise the level instead.',
} satisfies Record<string, Dich>;
