/** R2 (rà 24/11) — Hoàn tác các chỗ chặn cứng. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_R2_HOAN_TAC = {
  'Đã thêm {n} học viên': 'Added {n} students',
  'Bỏ {ok} học viên, lỗi {loi}: {ly}': 'Removed {ok} students, {loi} failed: {ly}',
  'Đã bỏ {n} học viên vừa thêm': 'Removed {n} just-added students',
  'Không còn nhóm thêm học viên này.': 'This batch of added students is no longer available.',
  'Đã quá {n} phút — xoá từng HV ở danh sách học viên.': 'More than {n} minutes have passed — delete students one by one from the student list.',
  'Thiếu nhóm cần hoàn tác.': 'Missing the batch to undo.',
  '{x} của {nhan} đã huỷ — mở lại {x} rồi khôi phục kết quả?': '{x} of {nhan} was cancelled — reopen {x} and restore the result?',
  'Mở lại và khôi phục': 'Reopen and restore',
  'Chỉ người giao hoặc Head của chi nhánh khôi phục được việc này.': 'Only the assigner or the branch Head can restore this task.',
  'Chỉ người giao hoặc Head của chi nhánh xoá được việc này.': 'Only the assigner or the branch Head can delete this task.',
  'Việc đã có cập nhật — dùng Dừng hẳn.': 'The task has updates — use Stop for good.',
  'Việc tay không còn Dừng hẳn — cần thêm thời gian thì sửa hạn, không cần nữa thì Xoá.': 'Manual tasks can no longer be stopped — change the due date for more time, or Delete it if no longer needed.',   // N273 c15
  'Việc có việc con / việc lặp — xoá việc con trước, hoặc Dừng hẳn.': 'The task has sub-tasks / recurrences — delete them first, or Stop for good.',
  'Việc đã sinh PA cho học viên — dùng Dừng hẳn.': 'The task created an action for a student — use Stop for good.',
  'Đã xoá việc': 'Task deleted',
  'Xoá việc': 'Delete task',
} satisfies Record<string, Dich>;
