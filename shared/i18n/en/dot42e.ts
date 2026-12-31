/** Đợt 42e (N494 mục 8 ②): khung việc vừa sinh. */
import type { Dich } from '../en.ts';

export const EN_DOT42E = {
  'Đã giao {n} việc': '{n} tasks assigned',
  'Đã tạo việc': 'Task created',
  'Xem việc': 'View task',
  'Việc vừa giao': 'Tasks just assigned',
  'Phần bỏ chờ Head duyệt': 'Skipped steps are waiting for the Head',
  '{n} HV vào lần đang có': '{n} students added to the open record',
  'Chọn TVV cho {ten}': 'Choose a consultant for {ten}',
  /* tên bước tuyến tình hình học tập */
  'TVV hỏi tình hình': 'Consultant asks for an update',
  'GVCN trả lời tình hình': 'Core teacher answers',
  'TVV báo lại PH': 'Consultant reports back to parents',
} satisfies Record<string, Dich>;
