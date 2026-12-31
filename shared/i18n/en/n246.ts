/** PR-33 N246 (chủ SP 17/12): vi phạm vào Công việc — "Chờ xử lý" (PR-90), "Chỉ ghi nhận". Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

const so = (n: unknown, mot: string, nhieu: string) => `${n} ${Number(n) === 1 ? mot : nhieu}`;

export const EN_N246 = {
  'Ghi nhận / Xử lý vi phạm ({n})': 'Note / Handle incidents ({n})',
  'Vi phạm · {ten} ({n})': 'Incidents · {ten} ({n})',
  'Vi phạm · chờ xử lý': 'Incidents · awaiting handling',
  'Ghi nhận / Xử lý': 'Note / Handle',
  'Chỉ ghi nhận': 'Just note',
  'Chỉ ghi nhận {n} vi phạm': 'Just note {n} incidents',
  'Đã ghi nhận {n} vi phạm': 'Noted {n} incidents',
  'Chỉ ghi nhận vi phạm': 'Noted incidents',
  'Hoàn tác Chỉ ghi nhận': 'Undo note',
  'Khôi phục vi phạm (về Chờ xử lý)': 'Restored incident (back to awaiting handling)',
  'Không còn vi phạm chờ xử lý — mở lại panel.': 'No incidents awaiting handling — reopen the panel.',
  'Quá thời gian Hoàn tác — muốn đổi ý thì Khôi phục từng vi phạm.': 'Undo window has passed — restore incidents one by one instead.',
  'Vi phạm này không ở trạng thái Đã ghi nhận — mở lại panel.': 'This incident is not noted — reopen the panel.',
  'Đã ghi nhận · {n} vi phạm · {ten}': 'Noted · {n} incidents · {ten}',
  'Việc đã xong': 'Task done',
  'Đã ghi nhận · {ten}': 'Noted · {ten}',
  '→ Đã ghi nhận': '→ Noted',
  /* PTA rà #3047 */
  'Vi phạm · đã ghi nhận': 'Incidents · noted',
  'Bậc nếu xử lý': 'Level if handled',
  /* N251 */
  'Vi phạm · đã đóng': 'Incidents · closed',
  'Đã dừng (Lưu trữ)': 'Stopped (archived)',
  'Đã dừng': 'Stopped',
  'HV kết thúc học': 'student finished',
  'HV tạm dừng': 'student paused',
  'Vi phạm đã trả lại hoặc xoá': 'Incidents returned or deleted',
  /* PR-34 N246 · mockup v42: tab Ý thức hồ sơ lớp hai tab con */
  'Chờ quyết': 'Awaiting decision',
  'Đang trao đổi PH': 'Contacting parents',
  'Chờ bạn': 'Waiting on you',
  'Chờ bạn trao đổi với PH': 'Waiting on you to contact parents',
  'Chờ bạn trả lời': 'Waiting on your reply',
  'Chờ TVV': 'Waiting on consultant',
  '{n} vi phạm chờ xử lý': (b) => `${so(b.n, 'incident', 'incidents')} awaiting handling`,
  '{n} đã ghi nhận trong 2 tuần': '{n} noted in 2 weeks',
  'Thêm 1 vi phạm trong 2 tuần → phải xử lý': '1 more incident in 2 weeks → must be handled',
  'Chỉ ghi nhận · {n} vi phạm': (b) => `Just note · ${so(b.n, 'incident', 'incidents')}`,
  'Mở việc Vi phạm · {ten}': 'Open incident task · {ten}',
  'Mở tuyến': 'Open route',
  'Không tải được lượt SOS.': 'Could not load SOS rounds.',
  'Lớp chưa có lượt Báo / Hỏi tình hình hay SOS nào.': 'No status reports, questions or SOS rounds in this class yet.',
  'Lớp chưa có vi phạm nào.': 'No incidents in this class yet.',
  'Các lượt khác': 'Other rounds',
  'Các lượt': 'Rounds',
  'Chưa có lượt:': 'No rounds yet:',
} satisfies Record<string, Dich>;
