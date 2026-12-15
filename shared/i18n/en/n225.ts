/** N225 (chủ SP 17/12): đổi người chấm bài đã thi — ô Phụ trách của việc chấm (`ODoiCham`). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N225 = {
  'Đổi người chấm': 'Change marker',
  'Đổi người chấm: {ten}': 'Change marker: {ten}',
  'GV lúc thi': 'Teacher at test time',
  'GV đang dạy môn {mon}': 'Current {mon} teacher',
  'Đã chuyển bài {mon} cho {ten} chấm': '{mon} papers moved to {ten} for marking',
} satisfies Record<string, Dich>;
