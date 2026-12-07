/** N154 PR2 — đổi người phụ trách việc tính lúc đọc (`server/src/worklist/ghiDe.ts`). Khoá = chữ Việt trên web / máy chủ. */
import type { Dich } from '../en.ts';

export const EN_GHI_DE = {
  'Chỉ Head, GĐCN hoặc Quản trị đổi được người phụ trách việc này.': 'Only the Head, branch director or an admin can change who owns this task.',
  'Chỉ chọn người làm được việc này ở chi nhánh của việc.': 'Pick someone who can do this task in its branch.',
  'Khoá việc không hợp lệ.': 'Invalid task key.',
  'Không tìm thấy lớp của việc.': 'The task’s class was not found.',
  'Người phụ trách không hợp lệ.': 'Invalid owner.',
  'Người phụ trách vừa được người khác đổi — mở lại việc để xem.': 'Someone else just changed the owner — reopen the task to see.',
  'Thiếu người phụ trách đang xem — mở lại việc rồi đổi.': 'Missing the current owner — reopen the task, then change it.',
  'Xếp lại lịch': 'Reschedule',
  'Nhập ngày thi dự kiến': 'Enter expected exam date',
} satisfies Record<string, Dich>;
