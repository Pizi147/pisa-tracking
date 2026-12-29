/** ĐỢT 37d (N489) — 38 câu lỗi còn lại của màn GV. Khoá là TRỌN câu máy chủ ghép, chỗ có biến ghi `{tên}`. */
import type { Dich } from '../en.ts';

export const EN_DOT37D = {
  'Đã có Case {muc} mới — mở Case đó.': 'There is already a new {muc} case — open that case.',
  'Đặt tên cho Case — một câu ngắn nói đúng vấn đề, ví dụ "Reading: chưa xử lý được dạng True/False/Not Given".':
    'Name the case — one short sentence stating the problem, e.g. "Reading: cannot handle True/False/Not Given yet".',
  'Dời lịch thi thì phải chọn dời cái gì: Kế hoạch thi thật của HV hoặc Một kỹ năng trong đợt MT.':
    'To move an exam date, choose what to move: Student’s real exam plan or One part of an MT round.',
  'Học viên này đã có một Case nhập bù "{ten}" trùng khoảng {tuanTu} → {tuanDen} — có phải cùng một lần không?':
    'This student already has a backfilled case "{ten}" overlapping {tuanTu} → {tuanDen} — is it the same one?',
  'Kết quả "{kq}" chỉ kết thúc được bằng: {buoc} — cần kết thúc khác thì nhờ Head.':
    'Result "{kq}" can only end with: {buoc} — for any other ending, ask a Head.',
  /* Từ hai bước trở lên, danh sách nối bằng " · " nên câu được dịch theo từng đoạn. */
  'Kết quả "{kq}" chỉ kết thúc được bằng: {buoc}': 'Result "{kq}" can only end with: {buoc}',
  '{buoc} — cần kết thúc khác thì nhờ Head.': '{buoc} — for any other ending, ask a Head.',
  'Người dạy: chọn tài khoản hoặc ghi tên, không cả hai.': 'Taught by: pick an account or type a name, not both.',
  'Chọn ít nhất một PA để thay.': 'Select at least one PA to replace.',
  'Vai trò của bạn không có khu Test.': 'Your role has no Test area.',
  'Vai trò của bạn không có khu Công việc.': 'Your role has no Work area.',
  'Thiếu khoá việc.': 'Missing task key.',
  'Khôi phục thì phải đặt luôn tuần mới — không để kỹ năng treo không lịch.':
    'Set a new week when restoring — a skill cannot be left unscheduled.',
  'Bản huỷ không hợp lệ.': 'Invalid cancellation record.',
  'Phần hồ sơ lớp không hợp lệ.': 'Invalid class profile section.',
  'Chọn "GV chấm" trước khi lưu điểm Speaking chấm chéo — bạn không phải GV Speaking nên hệ thống không ghi bạn là người chấm.':
    'Choose "Marked by" before saving a cross-marked Speaking score — you are not a Speaking teacher, so you are not recorded as the marker.',
  'Không lấy một lượt Mock Test làm kết quả thi thật. Nhập điểm IELTS HV báo về, hoặc để trống nếu HV chưa thi.':
    'A Mock Test cannot be used as a real exam result. Enter the IELTS score the student reports, or leave it blank if they have not sat the exam.',
  '{luot} có kỹ năng ở tuần {tuan}. Kỹ năng của lượt sau không được xếp trước phần cuối của lượt trước.':
    '{luot} has a skill in week {tuan}. A later round’s skills cannot be scheduled before the end of the earlier round.',
  'Trùng tuần {tuan} với {luot} ({kn}). Hai lượt không làm bài cùng một tuần.':
    'Week {tuan} clashes with {luot} ({kn}). Two rounds cannot be sat in the same week.',
  '{luot} đã có kỹ năng ở tuần {tuan}. Kỹ năng của lượt trước không được xếp vượt qua lượt kế tiếp.':
    '{luot} already has a skill in week {tuan}. An earlier round’s skills cannot be scheduled past the next round.',
  'Chỉ cách {luot} đúng một tuần.': 'Only one week apart from {luot}.',
  'Danh sách Case không hợp lệ.': 'Invalid case list.',
  'Mã Case không hợp lệ.': 'Invalid case ID.',
  '"{tienDo}" phải ghi lý do — một việc tự nhiên im lặng mà không ai biết vì sao là thứ vài tháng sau không ai giải thích được.':
    '"{tienDo}" needs a reason — otherwise, months later, no one can explain why the task went quiet.',
  'Người phụ trách chỉ sửa được tên, mô tả, hạn, người theo dõi và chuyển việc cho người khác.':
    'The assignee can only edit the name, description, due date and followers, or hand the task to someone else.',
  'Ngoài thời gian nộp báo cáo tuần.': 'Outside the weekly report submission window.',
  'Tuần {tuan} chưa bắt đầu — chưa có gì để báo cáo.': 'Week {tuan} has not started — nothing to report yet.',
  'Danh sách học viên có mã không hợp lệ.': 'The student list contains an invalid ID.',
  'Chọn chi nhánh cho công việc.': 'Select a branch for the task.',
  'Thiếu tên đang xem — mở lại việc rồi sửa.': 'Missing the current name — reopen the task, then edit.',
  'Thiếu tên mới (gửi chuỗi rỗng để về tên hệ thống đặt).': 'Missing the new name (send an empty one to restore the automatic name).',
  'Kết quả họp đã xong nên Xếp lịch tự xong.': 'The meeting result is done, so Scheduling is done automatically.',
  'Danh sách việc cùng báo không hợp lệ.': 'Invalid list of tasks reported together.',
  'Việc giữ Kết quả không hợp lệ.': 'Invalid task for holding the result.',
  'Kết quả phải của cùng học viên.': 'The result must belong to the same student.',
  'Thiếu nhóm việc — tải lại danh sách rồi thử lại.': 'Missing task group — reload the list and try again.',
  'Bạn đang giữ việc này. Chọn người khác để theo dõi.': 'You are holding this task. Choose someone else to follow it.',
  'Ô "Tạo việc": giá trị không hợp lệ.': '"Create task" box: invalid value.',
  'Thông tin đổi người chấm không hợp lệ.': 'Invalid marker change details.',
  'Người này không thuộc đội / phạm vi bạn được xem.': 'This person is not in your team or scope.',
  'Mini Test: số câu đúng từ 0 đến tổng số câu (tổng 1–500).': 'Mini Test: correct answers from 0 to the total number of questions (total 1–500).',
} satisfies Record<string, Dich>;
