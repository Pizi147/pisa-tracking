/** Đợt 61: chữ mới của các lỗi bấm thử theo vai. */
import type { Dich } from '../en.ts';
import { EN_DOT61F } from './dot61f.ts';

export const EN_DOT61 = {
  ...EN_DOT61F,
  'HV vừa đủ 3 vi phạm / 2 tuần và chưa có bậc để giữ: xử lý bằng cách nâng bậc.': 'This student has just reached 3 incidents / 2 weeks and has no level to keep: raise the level instead.',
  '{x} đã ghi vắng, dời sang {tuan}. Tới tuần đó mới ghi vắng tiếp được.': '{x} is already marked absent and moved to {tuan}. Mark it absent again once that week starts.',
  'Đã xoá {mon}': 'Deleted {mon}',
  'xử lý {ngay}': 'actioned {ngay}',
  'Vi phạm {ngay}': 'Incident {ngay}',
  'Vẫn chạy': 'Still running',
  'Mở lại và xoá': 'Reopen and delete',
  'Mở lại và hoàn tác': 'Reopen and undo',
  'Người giao · Theo dõi': 'Assigner · Followers',
  'Chưa đổi người, hạn, theo dõi. Kết quả PA ở mục Lịch sử.': 'No change of owner, due date or followers yet. Action results are under History.',
  'Quyết định chuyển lớp đã huỷ.': 'The class transfer was cancelled.',
  'Đã đổi ngày': 'Date changed',
  '{n} bài chờ điểm': (b) => `${b.n} ${Number(b.n) === 1 ? 'test' : 'tests'} awaiting scores`,
  'PA bổ trợ Progress Test {mon} chờ Kết quả cuối': 'Extra support after Progress Test {mon}: awaiting final result',
  'PA bổ trợ Progress Test {mon} chờ Kết quả cuối ({gv})': 'Extra support after Progress Test {mon}: awaiting final result ({gv})',
  /* Ý 62: tin cũ mở việc, Case không còn. */
  'Case này không còn': 'This Case no longer exists',
  'Case đã xoá ngày {ngay}.': 'Case deleted on {ngay}.',
  'Bài ở {lop} đã chấm xong.': 'Tests in {lop} are all marked.',
  'Việc chấm ở {lop} không còn: bài đã chấm, đã huỷ, đổi lịch hoặc đổi người chấm.': 'This marking task in {lop} is gone: the tests were marked, cancelled, rescheduled or reassigned.',
} satisfies Record<string, Dich>;
