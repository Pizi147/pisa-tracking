import type { Dich } from '../en.ts';

/** N334: Head không trả lời trong hạn → làm theo người gửi. */
export const EN_N334 = {
  'Tự duyệt vì quá hạn': 'Auto-approved after the deadline',
  'Tự duyệt · quá hạn': 'Auto-approved · overdue',
  'Quá hạn Head chưa trả lời — chốt theo PA của GV': 'Head has not answered by the deadline — the teacher’s action stands',
  '{ai} chưa trả lời đến hết {ngay} thì làm theo yêu cầu này': 'If {ai} has not answered by the end of {ngay}, this request goes through',
  'Chưa làm theo được: {lyDo}': 'Could not go through: {lyDo}',
  'Đã làm theo yêu cầu': 'Request went through', 'Chưa làm theo được': 'Could not go through',
  'Đã làm theo yêu cầu, {ai} chưa trả lời trong hạn': 'Request went through, {ai} did not answer in time',
  'Head phải tự làm ở màn gốc.': 'The Head has to do this on the original screen.', 'Head đã huỷ': 'The Head undid it',
  'Head đã huỷ, chờ Head trả lời lại': 'The Head undid it, waiting for the Head to answer again',
  'Chưa có thư cảnh cáo.': 'The warning letter is missing.',
  'Chưa chọn lớp chuyển đến.': 'No destination class chosen.', 'Lớp chuyển đến đã đóng.': 'The destination class is closed.',
  'Tuần vào lớp {tuan} đã qua.': 'The joining week {tuan} has passed.', 'Hạn đề nghị {ngay} đã qua.': 'The requested deadline {ngay} has passed.',
} satisfies Record<string, Dich>;
