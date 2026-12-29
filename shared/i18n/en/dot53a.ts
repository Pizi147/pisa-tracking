/** Đợt 53a: câu lỗi máy chủ GV gặp khi gửi đề xuất (`duyet`), chọn bước tiếp / kết quả thi (`loTrinh`), mở hồ sơ GV (`giaoVien`) — phép kiểm EN-LOI-GV. */
import type { Dich } from '../en.ts';

export const EN_DOT53A = {
  // duyet
  'Target mới — {x}.': 'New target — {x}.',
  'Lộ trình đang học của HV đã đổi — sửa ở hồ sơ học viên.': 'The student’s current pathway has changed — edit it on the student profile.',
  'Đề xuất này không ghi tên lộ trình cũ nên không tự trả về được. Mở hồ sơ học viên › Bước tiếp › Lộ trình mới, chọn "Khác" và ghi tên.':
    'This proposal did not record the old pathway name, so it cannot be restored automatically. Open the student profile › Next step › New pathway, choose "Other" and type the name.',
  'Ghi lý do thu hồi.': 'Give a reason for revoking.',
  'Thiếu đối tượng cần xem lịch sử.': 'Nothing selected to show history for.',
  'Yêu cầu này nằm ngoài phạm vi bạn được xem.': 'This request is outside your access.',
  'Đã có yêu cầu mới đang chờ cho cùng việc này — xử lý yêu cầu đó, không huỷ quyết định cũ được.': 'A new request for the same item is already pending — handle that one; the old decision cannot be cancelled.',
  'Chỉ người vừa huỷ mới hoàn tác được.': 'Only the person who just cancelled it can undo.',
  'Yêu cầu này không có lần huỷ quyết định nào để hoàn tác.': 'This request has no cancelled decision to undo.',
  'Người hỏi đã đọc câu trả lời hoặc PA đã đóng. Bấm Sửa trả lời nếu cần đổi.': 'The answer has already been read or the plan is closed. Use Edit answer to change it.',
  'Đã quá lâu sau khi huỷ — duyệt lại nếu vẫn cần.': 'Too long since it was cancelled — approve it again if still needed.',
  // loTrinh: chọn bước tiếp
  'Lộ trình không hợp lệ — chọn LT1, LT2, LT3, RF hoặc Khác.': 'Invalid pathway — choose LT1, LT2, LT3, RF or Other.',
  'Lộ trình không có Bước tiếp': 'This pathway has no Next step',
  'Không trả về đúng như trước được — chọn lại bằng "Đổi".': 'Cannot restore it exactly as before — choose again with "Change".',
  'Lộ trình chưa có kết quả thi thật — nhập kết quả (hoặc Không thi) trước khi chọn bước tiếp.': 'This pathway has no real exam result yet — enter the result (or No exam) before choosing the next step.',
  'Học tiếp chỉ khi HV đang học lộ trình này (lộ trình đã đóng, hoặc HV tạm dừng / đã nghỉ) — chọn Lộ trình mới.':
    'Continue studying needs a student active on this pathway (it is closed, or the student is paused / has left) — choose New pathway.',
  'Học tiếp: chọn lớp Fast Track (lộ trình giữ nguyên).': 'Continue studying: choose a Fast Track class (the pathway stays the same).',
  'HV đã có lộ trình sau lộ trình này — bước tiếp chọn ở lộ trình mới nhất.': 'The student already has a later pathway — choose the next step on the latest one.',
  'Đã quá {n} phút — dùng Chuyển lớp để đưa HV về lớp cũ.': 'More than {n} minutes have passed — use Class transfer to move the student back to the old class.',
  'Chọn lớp cho lộ trình mới.': 'Choose a class for the new pathway.',
  '{lop} là lớp thường — lộ trình {x} cần lớp FT. Chọn "Lớp khác".': '{lop} is a regular class — pathway {x} needs an FT class. Choose "Other class".',
  'Tuần bắt đầu phải là hôm nay hoặc từ tuần sau trở đi': 'The start week must be today or from next week on',
  // loTrinh: kết quả thi thật, gia hạn, tổng kết
  '{x}: điểm từ 0 đến 9, bước 0.5.': '{x}: a score from 0 to 9, in steps of 0.5.',
  'Chỉ GVCN lớp cuối, Head, TVV, CX hoặc Admin của chi nhánh nhập được kết quả thi thật.': 'Only the last class’s homeroom teacher, or a Head, consultant, CX or Admin of the branch can enter the real exam result.',
  'Chỉ lộ trình Fast Track có kết quả thi thật.': 'Only Fast Track pathways have a real exam result.',
  'Ngày thi không hợp lệ hoặc sau hôm nay.': 'Exam date is invalid or after today.',
  'Kỹ năng lấy điểm lần trước không hợp lệ.': 'Invalid skill for reusing the previous score.',
  'Chỉ gia hạn Chọn bước tiếp (đã có kết quả, chưa chọn) — nhập kết quả thi thật không tính hạn.': 'Only Choose next step can be extended (result in, not chosen yet) — entering the real exam result has no deadline.',
  'Hạn mới: {x}': 'New deadline: {x}',
  'không hợp lệ': 'invalid',
  'Hạn mới không được trước hôm nay.': 'New deadline cannot be before today.',
  'Hạn mới phải sau hạn gốc {ngay}.': 'New deadline must be after the original one, {ngay}.',
  'Lộ trình chưa kết thúc': 'This pathway has not ended yet',
  'Lộ trình chưa có bản chụp': 'This pathway has no snapshot yet',
  'Lớp chưa kết thúc': 'This class has not ended yet',
  // giaoVien
  'Lớp này không nằm trong danh sách lớp đang dạy của giáo viên.': 'This class is not one the teacher is currently teaching.',
  'Chỉ Head và Quản trị hệ thống xem được bảng này.': 'Only Heads and system admins can see this table.',
  'Chọn một chi nhánh.': 'Choose a branch.',
  'Không tìm thấy chi nhánh này.': 'Branch not found.',
  'Không tìm thấy giáo viên này.': 'Teacher not found.',
  'Bạn chỉ xem được hồ sơ giáo viên của chính mình.': 'You can only view your own teacher profile.',
  'Hồ sơ giáo viên dành cho Head.': 'Teacher profiles are for Heads.',
  'Giáo viên này không thuộc chi nhánh bạn quản lý.': 'This teacher is not in a branch you manage.',
} satisfies Record<string, Dich>;
