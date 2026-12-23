/** Đợt 13: lộ trình cũ ai sửa được (N363) … Khoá = chữ Việt (web + câu lỗi máy chủ). */
import type { Dich } from '../en.ts';

export const EN_DOT13 = {
  'Lộ trình đã kết thúc': 'Pathway has ended',
  'Còn chờ điểm.': 'Awaiting scores.',
  'GV lớp đó, GVCN, Head hoặc Quản trị sửa được.': 'That class’s teachers, the core teacher, Heads or Admins can edit.',
  'Lộ trình {lt} đã kết thúc: GV lớp đó, GVCN, Head hoặc Quản trị sửa được.': 'Pathway {lt} has ended: that class’s teachers, the core teacher, Heads or Admins can edit.',
  'Vi phạm của lộ trình cũ: chỉ GVCN hoặc Head ghi được.': 'Violations of a past pathway: only the core teacher or Head can record.',
  'Lộ trình không phải của học viên này.': 'This pathway does not belong to this student.',
  'Ghi vào lộ trình cũ: một học viên mỗi lần.': 'Past pathway: record one student at a time.',
  'Viết Mô tả Case trước rồi mới chọn PA.': 'Write the case description first, then choose a PA.',
  'Viết Mô tả': 'Write description',
  'Thiếu Mô tả': 'No description',
  '{ds} xếp tay, giữ nguyên': '{ds} set by hand, unchanged',
  '{ds} giữ nguyên': '{ds} unchanged',
  'chưa chọn lớp thì web không tự duyệt': 'no class chosen, so it will not auto-approve',
  'Từ chối chung: cùng kỹ năng, cùng lớp': 'Decline together: same skill, same class',
  'Từ chối chung: chọn các thẻ cùng kỹ năng và cùng lớp.': 'Decline together: pick requests with the same skill and class.',
  'chờ duyệt Đề nghị bỏ': 'removal request pending',
  'viết lại nội dung': 'rewrite the content',
  'Người nhận': 'Assigned to',
  '{chu}, giao {n} việc': '{chu}, {n} tasks assigned',
  'Chuyển lớp và giao {n} việc': 'Transfer class and assign {n} tasks',
  'Chuyển {hv} HV và giao {n} việc': 'Transfer {hv} students and assign {n} tasks',
  'Chỉ chuyển lớp': 'Transfer only',
  'Chuyển và giao việc': 'Transfer and assign',
} satisfies Record<string, Dich>;
