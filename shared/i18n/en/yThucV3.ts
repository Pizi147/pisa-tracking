/** YT-a (mockup `thiet-ke/v19/y-thuc.html`, chủ SP duyệt #1482) — tab Ý thức hồ sơ lớp theo em, lịch sử tại chỗ. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_Y_THUC_V3 = {
  'Bước đang làm': 'Current step',
  'Thu gọn lịch sử': 'Hide history',
  'Đã xử lý là gì': 'What “Actioned” shows',
  'GVCN: lần xử lý (bậc, ngày) hoặc Đã xem. TVV: kết quả báo PH và Nội dung TVV ghi. Trao đổi với PH sinh khi GVCN lưu xử lý (kể cả đề xuất chờ Head), hạn 5 ngày.':
    'Core teacher: the action (level, date) or Seen. Consultant: the parent-call result and its Notes. The parent call is created when the core teacher saves an action (including a proposal awaiting the Head), due in 5 days.',
  'Lộ trình này chưa có gì — xem Cả lịch sử.': 'Nothing in this pathway — see Full history.',
  'Phạm vi lịch sử': 'History scope',
  'Lộ trình: vi phạm tính vào thang của lộ trình đang học. Cả lịch sử: mọi lộ trình.': 'Pathway: incidents that count toward the current pathway’s ladder. Full history: every pathway.',
  'Không có việc Ý thức nào của bạn ở lớp này': 'No conduct tasks for you in this class',
  'Không HV nào khớp': 'No student matches',
  'Xem tất cả {n} HV': (b) => `See all ${b.n} students`,
  'Chưa xử lý xong': 'Still in progress',
  'HV còn bước chưa xong (GVCN, Head hoặc TVV). Thứ tự: bắt buộc / quá hạn, mới, chờ Head, chờ TVV. Các HV khác xếp theo tên.':
    'Students with a step still open (core teacher, Head or consultant). Order: required / overdue, new, awaiting Head, awaiting consultant. Other students follow by name.',
  'Các HV khác': 'Other students',
  'Các HV': 'Students',
  '{n} HV · theo tên': (b) => `${b.n} students · by name`,
  '{n} HV · không có vi phạm chờ · theo tên': (b) => `${b.n} students · nothing pending · by name`,
  'Không có vi phạm chờ': 'Nothing pending',
  'Chưa có vi phạm': 'No incidents',
  'Không tải được lịch sử.': 'Could not load history.',
  'Lọc học viên': 'Filter students',
} satisfies Record<string, Dich>;
