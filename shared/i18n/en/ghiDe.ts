/** N154 PR2 — đổi người phụ trách việc tính lúc đọc (`server/src/worklist/ghiDe.ts`). Khoá = chữ Việt trên web / máy chủ. */
import type { Dich } from '../en.ts';

export const EN_GHI_DE = {
  'Chỉ Head, GĐCN hoặc Quản trị đổi được người phụ trách việc này.': 'Only the Head, branch director or an admin can change who owns this task.',
  'Chỉ chọn người làm được việc này ở chi nhánh của việc.': 'Pick someone who can do this task in its branch.',
  'Khoá việc không hợp lệ.': 'Invalid task key.',
  'Người phụ trách không hợp lệ.': 'Invalid owner.',
  'Xếp lại lịch': 'Reschedule',
} satisfies Record<string, Dich>;
