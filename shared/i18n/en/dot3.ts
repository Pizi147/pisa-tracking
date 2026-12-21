/** Đợt 3 (22/12, PR-83 + PR-86 · N287 ③ ④, N294 ③, N295 ⑮ ⑯): giao / theo dõi việc tính lúc đọc cho bất kì ai, dòng máy nhắc đủ khuôn. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_DOT3 = {
  'Người này không còn làm việc — chọn người khác.': 'This person no longer works here — pick someone else.',
  'Chờ {ten} chọn': 'Waiting for {ten} to choose',
  'Chờ TVV chọn': 'Waiting for the consultant to choose',
  '{ten} sẽ chốt': '{ten} will decide',
  'Còn thiếu Kết quả.': 'Result missing.',
  'Việc con của Case thêm ở Case.': 'Add sub-tasks of a case from the case.',
  'Chỉ người phụ trách, Head, GĐCN hoặc Quản trị thêm được việc con.': 'Only the assignee, Head, Branch Director or System Admin can add sub-tasks.',
  'Chỉ người phụ trách, Head, GĐCN hoặc Quản trị sửa được mô tả.': 'Only the assignee, Head, Branch Director or System Admin can edit the description.',
} satisfies Record<string, Dich>;
