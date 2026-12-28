/** Đợt 61: chữ mới của các lỗi bấm thử theo vai. */
import type { Dich } from '../en.ts';

export const EN_DOT61 = {
  'HV vừa đủ 3 vi phạm / 2 tuần và chưa có bậc để giữ: xử lý bằng cách nâng bậc.': 'This student has just reached 3 incidents / 2 weeks and has no level to keep: raise the level instead.',
  /* Ý 62: tin cũ mở việc, Case không còn. */
  'Case này không còn': 'This Case no longer exists',
  'Case đã xoá ngày {ngay}.': 'Case deleted on {ngay}.',
  'Bài ở {lop} đã chấm xong.': 'Tests in {lop} are all marked.',
  'Việc chấm ở {lop} không còn: bài đã chấm, đã huỷ, đổi lịch hoặc đổi người chấm.': 'This marking task in {lop} is gone: the tests were marked, cancelled, rescheduled or reassigned.',
} satisfies Record<string, Dich>;
