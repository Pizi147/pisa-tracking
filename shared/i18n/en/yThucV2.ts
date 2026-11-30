/** Y-THUC-V2 (mockup 11/11, chủ SP duyệt) — tab Ý thức hồ sơ lớp / HV: một lần = một khối, GV đọc Nội dung Trao đổi với PH. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_Y_THUC_V2 = {
  'GVCN xử lý': 'Homeroom action',
  'TVV báo PH': 'Consultant → parent',
  'Xảy ra': 'Happened',
  'Bấm để mở · Sửa · Xoá': 'Click to open · Edit · Delete',
  'ghi {ngay}': 'logged {ngay}',
  'Xem đủ · {n} lần ghi': 'See all · {n} entries',
  'Xem đủ': 'See all',
  'Chờ {vai}': 'Waiting for {vai}',
  'Đề xuất {nhan} · chờ Head': 'Proposed {nhan} · awaiting Head',
  'Head trả lời trước {ngay}': 'Head replies by {ngay}',
  'Trao đổi với PH sinh khi nào': 'When the parent-report task appears',
  'GVCN lưu xử lý (kể cả đề xuất chờ Head) → TVV của HV có việc Trao đổi với PH, hạn 5 ngày. TVV ghi Nội dung: đã báo gì, PH nói gì.':
    'When the homeroom teacher saves an action (including a proposal awaiting the Head), the student\'s consultant gets a parent-report task due in 5 days. The consultant writes the Content: what was told and what the parent said.',
  'Xong · 7 ngày': 'Done · 7 days',
  'Thang · {ten}': 'Ladder · {ten}',
  'Không còn vi phạm nào cần làm': 'No incidents left to handle',
  'Không có mô tả thêm': 'No further description',
  'Ghi đã báo PH gì, PH nói gì': 'Write what was told and what the parent said',
  'Đã báo PH gì, PH nói gì, hẹn gì': 'What was told, what the parent said, any follow-up',
  'Ghi Nội dung: đã báo PH gì, PH nói gì.': 'Write the Content: what was told and what the parent said.',
  'Tiến trình xử lý': 'Handling steps',
  'chỉ khi xử lý': 'only when actioned',
  'Sau khi lưu': 'After saving',
  'việc cho TVV của HV, hạn 5 ngày': 'a task for the student\'s consultant, due in 5 days',
  'Hồ sơ Ý thức của HV ›': 'Student\'s conduct profile ›',
  /* YT-b (mockup v19 B1–B5, chủ SP duyệt #1482): panel Phối hợp ở Công việc chỉ còn em cần làm. */
  'GVCN gửi': 'Homeroom sent',
  'Không còn HV nào cần làm': 'No students left to do',
  'Xong việc này ở {lop}': (b) => `This task is done for ${b.lop}`,
  'Đã báo · hồ sơ lớp ›': 'Reported · class profile ›',
  'Đã làm · hồ sơ lớp ›': 'Done · class profile ›',
} satisfies Record<string, Dich>;
