/** Đợt 61: chữ mới của các lỗi bấm thử theo vai. */
import type { Dich } from '../en.ts';

export const EN_DOT61 = {
  'HV vừa đủ 3 vi phạm / 2 tuần và chưa có bậc để giữ: xử lý bằng cách nâng bậc.': 'This student has just reached 3 incidents / 2 weeks and has no level to keep: raise the level instead.',
  '{x} đã ghi vắng, dời sang {tuan}. Tới tuần đó mới ghi vắng tiếp được.': '{x} is already marked absent and moved to {tuan}. Mark it absent again once that week starts.',
  'Đã xoá {mon}': 'Deleted {mon}',
  'xử lý {ngay}': 'actioned {ngay}',
  'Vi phạm {ngay}': 'Incident {ngay}',
} satisfies Record<string, Dich>;
