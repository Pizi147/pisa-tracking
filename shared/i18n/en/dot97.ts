/** Đợt 97 (N639): Nhân bản việc giao tay. */
import type { Dich } from '../en.ts';

const con = (n: unknown) => `${n} ${Number(n) === 1 ? 'sub-task' : 'sub-tasks'}`;
export const EN_DOT97 = {
  'Nhân bản': 'Duplicate',
  '{ten} (bản sao)': '{ten} (copy)',
  'Việc con mới · chưa giao': 'New sub-task · not assigned',
  'Việc chính: {ten}': 'Main task: {ten}',
  'Bỏ {ten}: đã nghỉ': 'Removed {ten}: no longer active',
  'Bỏ {ten}: không gắn lại được': 'Removed {ten}: cannot be linked again',
  'Bỏ {n} việc con: bạn không xem được': (b) => `Removed ${con(b.n)}: you cannot view ${Number(b.n) === 1 ? 'it' : 'them'}`,
  'Có {n} việc con, mỗi lần giao tối đa {max}: bỏ bớt {thua}': (b) => `${con(b.n)}, at most ${b.max} each time: remove ${b.thua}`,
  'Việc hệ thống tự sinh không nhân bản được.': 'System-generated tasks cannot be duplicated.',
  'Không mở được bản nháp — thử lại.': 'Could not open the draft. Try again.',
} satisfies Record<string, string | Dich>;
