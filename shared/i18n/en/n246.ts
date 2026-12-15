/** PR-33 N246 (chủ SP 17/12): vi phạm vào Công việc — "Chờ GVCN quyết", "Chỉ ghi nhận". Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N246 = {
  'Chờ GVCN quyết': 'Awaiting homeroom decision',
  'Ghi nhận / Xử lý vi phạm ({n})': 'Note / Handle violations ({n})',
  '{n} vi phạm chờ GVCN quyết': '{n} violations awaiting homeroom decision',
  'Vi phạm · {ten} ({n})': 'Violations · {ten} ({n})',
  'Vi phạm · chờ GVCN quyết': 'Violations · awaiting homeroom decision',
  'Ghi nhận / Xử lý': 'Note / Handle',
  'Chỉ ghi nhận': 'Just note',
  'Chỉ ghi nhận {n} vi phạm': 'Just note {n} violations',
  'Đã ghi nhận {n} vi phạm': 'Noted {n} violations',
  '3 vi phạm trong 2 tuần — phải xử lý': '3 violations in 2 weeks — must be handled',
  'Chỉ ghi nhận vi phạm': 'Noted violations',
  'Hoàn tác Chỉ ghi nhận': 'Undo note',
  'Khôi phục vi phạm (về Chờ GVCN quyết)': 'Restored violation (back to awaiting decision)',
  'Không còn vi phạm chờ GVCN quyết — mở lại panel.': 'No violations awaiting decision — reopen the panel.',
  'Quá thời gian Hoàn tác — muốn đổi ý thì Khôi phục từng vi phạm.': 'Undo window has passed — restore violations one by one instead.',
  'Vi phạm này không ở trạng thái Đã ghi nhận — mở lại panel.': 'This violation is not noted — reopen the panel.',
  'Đã ghi nhận · {n} vi phạm · {ten}': 'Noted · {n} violations · {ten}',
  'Việc đã xong': 'Task done',
  'Đã ghi nhận · {ten}': 'Noted · {ten}',
  '→ Đã ghi nhận': '→ Noted',
  /* PTA rà #3047 */
  'Vi phạm · đã ghi nhận': 'Violations · noted',
  'Bậc nếu xử lý': 'Level if handled',
  '**{ten}** đang ở **{bac}**. {n} vi phạm chờ GVCN quyết · nếu xử lý: **{ke}**.': '**{ten}** is at **{bac}**. {n} violations awaiting homeroom decision · if handled: **{ke}**.',
  '**{ten}** chưa có bậc. {n} vi phạm chờ GVCN quyết · nếu xử lý: **{ke}**.': '**{ten}** has no level yet. {n} violations awaiting homeroom decision · if handled: **{ke}**.',
  /* N251 */
  'Vi phạm · đã đóng': 'Violations · closed',
  'Đã dừng (Lưu trữ)': 'Stopped (archived)',
  'Đã dừng': 'Stopped',
  'HV kết thúc học': 'student finished',
  'HV tạm dừng': 'student paused',
  'Vi phạm đã trả lại hoặc xoá': 'Violations returned or deleted',
} satisfies Record<string, Dich>;
