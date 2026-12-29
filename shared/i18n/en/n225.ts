/** N225 (chủ SP 17/12): đổi người chấm bài đã thi — ô Phụ trách của việc chấm (`ODoiCham`). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N225 = {
  'Đổi người chấm': 'Change marker',
  'Đổi người chấm: {ten}': 'Change marker: {ten}',
  'GV lúc thi': 'Teacher at test time',
  'GV đang dạy môn {mon}': 'Current {mon} teacher',
  'Đã chuyển bài {mon} cho {ten} chấm': '{mon} papers moved to {ten} for marking',
  /* Câu lỗi máy chủ (`doiNguoiCham`). */
  'Nhóm bài này không còn đổi được người chấm (chưa thi, hoặc GV lúc thi và GV đang dạy là một người) — mở lại việc để xem.': 'These papers can no longer change marker (not tested yet, or the teacher at test time is the current teacher) — reopen the task to check.',
  'Chỉ người đang giữ bài hoặc quản lý chi nhánh đổi được người chấm.': 'Only the current marker or the branch managers can change the marker.',
  'Bài đã quá 30 ngày: chỉ Head, GĐCN hoặc Quản trị đổi được người chấm.': 'These papers are over 30 days old: only Heads, Branch Directors and System Admins can change the marker.',
  'Người chấm vừa được người khác đổi — mở lại việc để xem.': 'Someone else just changed the marker — reopen the task to check.',
  'Nhóm bài này đã chấm xong — không còn bài để chuyển.': 'These papers are all marked — nothing left to move.',
} satisfies Record<string, Dich>;
