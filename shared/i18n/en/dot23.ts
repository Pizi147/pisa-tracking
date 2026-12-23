/** ĐỢT 23 (N397) — chuông: câu của một dòng, hộp chuông, tin góc màn. Khoá = chữ Việt; `**…**` là đoạn in đậm. */
import type { Dich } from '../en.ts';

const so = (n: unknown, mot: string, nhieu: string) => `${n} ${Number(n) === 1 ? mot : nhieu}`;
export const EN_DOT23 = {
  '**{x}** đã trao đổi với PH': '**{x}** talked with parent', '**{x}** mới vào lớp': '**{x}** joined the class', '**{x}** nghỉ học': '**{x}** left', '**{x}** tạm dừng': '**{x}** paused',
  '**{x}** quay lại học': '**{x}** came back', '**{x}** học tiếp': '**{x}** continuing', '**{x}** đã có bàn giao': '**{x}** handover ready', '**{x}** mới về bạn': '**{x}** now with you',
  '**{x}** không chuyển tới nữa': '**{x}** no longer moving in', '**{x}** chuyển lớp': '**{x}** changing class',
  '**{x}** đã xong': '**{x}** done', '**{x}** đã dừng': '**{x}** stopped', '**{x}** đổi người phụ trách': '**{x}** reassigned', '**{x}** đã có kết quả': '**{x}** has a result',
  '**{x}** đổi lịch': '**{x}** rescheduled', '**{x}** đã huỷ': '**{x}** cancelled',
  'hạn {gio} hôm nay': 'due {gio} today', '**{x}** giao bạn': '**{x}** assigned you', 'Đến lượt bạn': 'Your turn', 'Việc con đã xong': 'Subtasks done', '**{x}** đề nghị hạn mới': '**{x}** asked for a new due date',
  'Quá hạn từ hôm nay': 'Overdue since today', 'Đã quá hạn': 'Overdue', 'Sắp tới giờ hạn': 'Due soon', '**{x}** đặt Khẩn cấp': '**{x}** marked Urgent', '**{x}** chờ bạn duyệt': '**{x}** needs your approval',
  '**{x}** nhắc bạn': '**{x}** mentioned you', '**{n} bình luận** mới': (b) => `**${so(b.n, 'comment', 'comments')}** new`, '**{x}** trả lời bạn': '**{x}** replied to you', '**{x}** bình luận': '**{x}** commented', 'Bình luận mới': 'New comment',
  'HV sắp chuyển tới': 'Student moving in soon', 'HV mới vào lớp': 'New student in class', 'vào {lop}': 'to {lop}', '**{x}** nhận xét Speaking': '**{x}** commented on Speaking',
  'Yêu cầu có kết quả': 'Request answered', '**{x}** đã duyệt yêu cầu': '**{x}** approved your request', 'Yêu cầu đã được duyệt': 'Request approved', '**{x}** từ chối yêu cầu': '**{x}** declined your request', 'Yêu cầu bị từ chối': 'Request declined',
  '**{x}** trả lời yêu cầu': '**{x}** answered your request', 'Yêu cầu đã có câu trả lời': 'Request answered', 'Yêu cầu tự đóng': 'Request closed automatically',
  '**{x}** trả lại lần xử lý': '**{x}** returned the action', '**{x}** trả lại vi phạm': '**{x}** returned the incident', '**{x}** đã sửa vi phạm': '**{x}** edited the incident', '**{x}** đã trả lời': '**{x}** replied',
  '**{x}** đã xoá vi phạm': '**{x}** deleted the incident', '**{x}** đã thu hồi vi phạm': '**{x}** withdrew the incident', '**{x}** đã rút yêu cầu': '**{x}** withdrew the request', '**{x}** gửi lại, không sửa': '**{x}** resent without changes',
  'Vi phạm đã sửa': 'Incident edited', 'Cần xử lý vi phạm': 'Incident needs action', '**{x}** hỏi tình hình học tập': '**{x}** asked about study progress', '**{x}** trả lời tình hình học tập': '**{x}** replied about study progress',
  'Cần làm lại bàn giao': 'Redo the handover', 'Chưa làm được': 'Could not be done',
  '**{n} vi phạm** mới': (b) => `**${so(b.n, 'incident', 'incidents')}** new`, '**{x}** có vi phạm mới': '**{x}** has a new incident',
  '**{n} nhắc nhở** mới': (b) => `**${so(b.n, 'reminder', 'reminders')}** new`, '**{x}** có nhắc nhở mới': '**{x}** has a new reminder', '**{n} vi phạm** đã đổi': (b) => `**${so(b.n, 'incident', 'incidents')}** changed`, '**{x}** có vi phạm đã đổi': '**{x}** has a changed incident',
  '**{n} việc** quá hạn': (b) => `**${so(b.n, 'task', 'tasks')}** overdue`, '**{n} việc** quá hạn, đã vào Đang theo dõi': (b) => `**${so(b.n, 'task', 'tasks')}** overdue, now in Following`,
  '**{x}** có việc quá hạn': '**{x}** has an overdue task', '**{x}** có việc quá hạn, đã vào Đang theo dõi': '**{x}** has an overdue task, now in Following',
  '**{n} Case** đã đóng': (b) => `**${so(b.n, 'Case', 'Cases')}** closed`, '**{x}** đã đóng Case': '**{x}** Case closed',
  '**{n} lớp** còn thiếu Báo cáo PH': (b) => `**${so(b.n, 'class', 'classes')}** missing Parent reports`, 'Báo cáo PH đủ **{so} lớp**': 'Parent reports complete for **{so} classes**', '**Hạn Báo cáo PH** sớm hơn': '**Parent report due date** moved earlier',
  '{n} đã dời lịch': '{n} rescheduled', '**{n} HV** vắng Test': (b) => `**${so(b.n, 'student', 'students')}** missed the Test`, '**{x}** và {n} người khác thả cảm xúc': (b) => `**${b.x}** and ${so(b.n, 'other', 'others')} reacted`, '**{x}** thả cảm xúc': '**{x}** reacted',
  '{n} cuộc họp': (b) => so(b.n, 'meeting', 'meetings'),
  // hộp chuông, tin góc màn
  'Chưa tải được thông báo': 'Notifications did not load', 'Kiểm tra mạng rồi thử lại.': 'Check your connection and try again.',
  'Rê vào một tin rồi bấm Đánh dấu để giữ lại ở đây.': 'Hover a notification and press Bookmark to keep it here.', 'Việc mới và người nhắc bạn sẽ hiện ở đây.': 'New tasks and mentions will show here.',
  '+{n} tin nữa': '+{n} more',
} satisfies Record<string, Dich>;
