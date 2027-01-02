/** ĐỢT 23 (N397), ĐỢT 92 (N630) — chuông: câu của một dòng, hộp chuông, tin góc màn. Khoá = chữ Việt; `**…**` là đoạn in đậm. */
import type { Dich } from '../en.ts';

const so = (n: unknown, mot: string, nhieu: string) => `${n} ${Number(n) === 1 ? mot : nhieu}`;
/** Đợt 92: câu "ai làm gì" của chuông. Chỉ gọi qua `t` (`KHOA_CHI_T`): "{viec} của {hv}" không được thành mẫu dịch cho chữ máy chủ khác. */
export const EN_CAU_CHUONG = {
  '**{ai}** đổi tên việc {viec}': '**{ai}** renamed {viec}', '**{ai}** sửa mô tả {viec}': '**{ai}** edited the description of {viec}', '**{ai}** đổi {ds} {viec}': '**{ai}** changed the {ds} of {viec}',   // Đợt 96
  '{viec} của {hv}': '{viec} for {hv}', '{n} HV mới': (b) => so(b.n, 'new student', 'new students'), '{ds} và **{n}**': '{ds} and **{n}**', 'vắng lần 2, đã huỷ': 'missed twice, cancelled', 'dời sang {tuan}': 'moved to {tuan}', 'Hạn {x}': 'Due {x}',
  // việc của bạn
  '**{ai}** giao bạn {viec}': '**{ai}** assigned you {viec}', 'Việc mới {viec}': 'New task {viec}', 'Đến lượt bạn {viec}': 'Your turn {viec}', 'Việc con đã xong, bạn làm tiếp {viec}': 'Subtasks done, continue {viec}',
  '**{ai}** đề nghị hạn mới cho {viec}': '**{ai}** asked for a new due date for {viec}', 'Đề nghị hạn mới cho {viec}': 'New due date requested for {viec}', '{viec} đã quá hạn': '{viec} is overdue', '{viec} sắp tới hạn': '{viec} is due soon',
  '**{ai}** đặt Khẩn cấp {viec}': '**{ai}** marked {viec} Urgent', 'Khẩn cấp {viec}': 'Urgent {viec}',
  '**{ai}** xin duyệt {viec}': '**{ai}** needs approval of {viec}', '**{ai}** chờ bạn duyệt {viec}': '**{ai}** is waiting for your approval of {viec}', 'Chờ bạn duyệt {viec}': 'Needs your approval {viec}', '{viec} đã quá hạn duyệt': '{viec} approval is overdue',
  '**{ai}** nhắc bạn ở việc {viec}': '**{ai}** mentioned you in {viec}', 'Nhắc tên bạn ở việc {viec}': 'You were mentioned in {viec}', '**{ai}** trả lời bạn ở việc {viec}': '**{ai}** replied to you in {viec}',
  '**{ai}** bình luận ở việc {viec}': '**{ai}** commented in {viec}', 'Bình luận mới ở việc {viec}': 'New comment in {viec}',
  '**{ai}** sắp chuyển {hv} tới lớp bạn': '**{ai}** is moving {hv} to your class', '{hv} sắp chuyển tới lớp bạn': '{hv} moving to your class soon', '**{ai}** chuyển {hv} vào lớp bạn': '**{ai}** moved {hv} to your class',
  '**{ai}** nhận xét Speaking của {hv}': '**{ai}** commented on Speaking for {hv}', 'Nhận xét Speaking của {hv}': 'Speaking comment for {hv}',
  '**{ai}** đã duyệt yêu cầu {viec}': '**{ai}** approved the request {viec}', 'Yêu cầu {viec} đã được duyệt': 'Request {viec} approved', '**{ai}** từ chối yêu cầu {viec}': '**{ai}** declined the request {viec}', 'Yêu cầu {viec} bị từ chối': 'Request {viec} declined',
  '**{ai}** trả lời yêu cầu {viec}': '**{ai}** answered the request {viec}', 'Yêu cầu {viec} đã có câu trả lời': 'Request {viec} answered', 'Yêu cầu {viec} tự đóng': 'Request {viec} closed automatically',
  '**{ai}** trả lại lần xử lý của {hv}': '**{ai}** returned the action for {hv}', '**{ai}** trả lại vi phạm của {hv}': '**{ai}** returned the incident of {hv}', 'Lần xử lý của {hv} bị trả lại': 'Action for {hv} returned', 'Vi phạm của {hv} bị trả lại': 'Incident of {hv} returned',
  '**{ai}** đã sửa vi phạm của {hv}': '**{ai}** edited the incident of {hv}', '**{ai}** đã trả lời vi phạm của {hv}': '**{ai}** replied about the incident of {hv}', '**{ai}** đã xoá vi phạm của {hv}': '**{ai}** deleted the incident of {hv}',
  '**{ai}** đã thu hồi vi phạm của {hv}': '**{ai}** withdrew the incident of {hv}', '**{ai}** đã rút yêu cầu sửa vi phạm của {hv}': '**{ai}** withdrew the request to edit the incident of {hv}', '**{ai}** gửi lại, không sửa vi phạm của {hv}': '**{ai}** resent the incident of {hv} without changes',
  '{hv} vào **{sos}**, bạn chọn bước': '{hv} is at **{sos}**, choose the steps', '**{ai}** ghi vi phạm của {hv}, cần bạn xử lý': '**{ai}** logged an incident for {hv}, needs your action', '**{ai}** ghi vi phạm của {hv}': '**{ai}** logged an incident for {hv}',
  'Cần xử lý vi phạm của {hv}': 'Incident of {hv} needs action', '{hv} có vi phạm mới': '{hv} has a new incident', '**{ai}** ghi nhắc nhở của {hv}': '**{ai}** logged a reminder for {hv}', '{hv} có nhắc nhở mới': '{hv} has a new reminder',
  'Head đã duyệt {viec}, bạn làm tiếp': 'Head approved {viec}, please continue', 'Head đã duyệt {viec}': 'Head approved {viec}', '**{ai}** hỏi tình hình học tập của {hv}': '**{ai}** asked about study progress of {hv}', 'TVV hỏi tình hình học tập của {hv}': 'Consultant asked about study progress of {hv}',
  '**{ai}** trả lời tình hình học tập của {hv}': '**{ai}** replied about study progress of {hv}', 'GVCN trả lời tình hình học tập của {hv}': 'Core teacher replied about study progress of {hv}', 'Tình hình học tập của {hv}': 'Study progress of {hv}',
  '**{ai}** cần bạn làm lại bàn giao của {hv}': '**{ai}** needs you to redo the handover of {hv}', 'Cần làm lại bàn giao của {hv}': 'Redo the handover of {hv}', '**{ai}** giao bạn việc của **{x}**': '**{ai}** gave you the tasks of **{x}**', 'Bạn nhận việc của **{x}**': 'You took over the tasks of **{x}**',
  // để biết
  '**{ai}** đã trao đổi với PH của {hv}': '**{ai}** talked with the parent of {hv}', 'Đã trao đổi với PH của {hv}': 'Talked with the parent of {hv}', '**{ai}** không xử lý vi phạm của {hv}': '**{ai}** took no action on the incident of {hv}', 'GVCN không xử lý vi phạm của {hv}': 'Core teacher took no action on the incident of {hv}',
  '**{ai}** đã xử lý {viec}': '**{ai}** handled {viec}', 'Đã xử lý {viec}': 'Handled {viec}', '**{ai}** đã thu hồi {viec}': '**{ai}** withdrew {viec}', 'Đã thu hồi {viec}': 'Withdrew {viec}', '**{ai}** đã xong {viec}': '**{ai}** finished {viec}', '{viec} đã xong': '{viec} done',
  '**{ai}** đã bỏ việc {viec}': '**{ai}** dropped {viec}', '{viec} đã bỏ': '{viec} dropped', '**{ai}** đã dừng việc {viec}': '**{ai}** stopped {viec}', '{viec} đã dừng': '{viec} stopped', '**{ai}** đã xoá việc {viec}': '**{ai}** deleted {viec}', '{viec} đã xoá': '{viec} deleted',
  '**{ai}** chuyển {viec} cho **{x}**': '**{ai}** reassigned {viec} to **{x}**', '{viec} chuyển cho **{x}**': '{viec} reassigned to **{x}**', '**{ai}** đổi người phụ trách {viec}': '**{ai}** changed the owner of {viec}', '{viec} đổi người phụ trách': '{viec} reassigned',
  '**{ai}** đã hoàn tác giao {viec}': '**{ai}** undid assigning {viec}', 'Đã hoàn tác giao {viec}': 'Undid assigning {viec}', '**{ai}** quá hạn {viec}': '**{ai}** is overdue on {viec}', '{hv} có việc quá hạn': '{hv} has an overdue task',
  '**{ai}** đã ghi kết quả meeting với {hv}': '**{ai}** recorded the meeting result with {hv}', '**{ai}** đã đổi lịch meeting với {hv}': '**{ai}** rescheduled the meeting with {hv}', '**{ai}** đã huỷ meeting với {hv}': '**{ai}** cancelled the meeting with {hv}',
  'Meeting với {hv} đã có kết quả': 'Meeting with {hv} has a result', 'Meeting với {hv} đổi lịch': 'Meeting with {hv} rescheduled', 'Meeting với {hv} đã huỷ': 'Meeting with {hv} cancelled', '**{ai}** đã đóng Case của {hv}': '**{ai}** closed the Case of {hv}', 'Case của {hv} đã đóng': 'Case of {hv} closed',
  '**{ai}** đã bàn giao {hv} cho bạn': '**{ai}** handed over {hv} to you', '{hv} đã có bàn giao': '{hv} handover ready', '**{ai}** đã xác nhận bàn giao {hv}': '**{ai}** confirmed the handover of {hv}', '**{ai}** chuyển {hv} vào lớp': '**{ai}** moved {hv} to the class', '**{ai}** thêm {hv} vào lớp': '**{ai}** added {hv} to the class',
  '{hv} mới vào lớp': '{hv} joined the class', '**{ai}** chuyển lớp {hv}': '**{ai}** changed the class of {hv}', '{hv} chuyển lớp': '{hv} changing class', '**{ai}** không chuyển {hv} tới lớp nữa': '**{ai}** is no longer moving {hv} to the class', '{hv} không chuyển tới nữa': '{hv} no longer moving in',
  '**{ai}** chuyển {hv} về lại lớp cũ': '**{ai}** moved {hv} back to the old class', '{hv} về lại lớp cũ': '{hv} back to the old class', '**{ai}** chuyển {hv} về lại lộ trình cũ': '**{ai}** moved {hv} back to the old pathway', '{hv} về lại lộ trình cũ': '{hv} back to the old pathway',
  '**{ai}** ghi vắng Test của {hv}': '**{ai}** marked {hv} absent from the Test', '{hv} vắng Test': '{hv} missed the Test', '**{ai}** cho {hv} nghỉ học': '**{ai}** marked {hv} as left', '{hv} nghỉ học': '{hv} left', '**{ai}** cho {hv} tạm dừng': '**{ai}** paused {hv}', '{hv} tạm dừng': '{hv} paused',
  '**{ai}** cho {hv} quay lại học': '**{ai}** brought {hv} back', '{hv} quay lại học': '{hv} came back', '**{ai}** cho {hv} học tiếp': '**{ai}** set {hv} to continue', '{hv} học tiếp': '{hv} continuing', '**{ai}** chuyển {hv} cho bạn': '**{ai}** transferred {hv} to you', '{hv} mới về bạn': '{hv} now with you',
  '**{ai}** đã sửa kết quả thi thật của {hv}': '**{ai}** edited the official exam result of {hv}', '**{ai}** thả {x} vào bình luận của bạn': '**{ai}** reacted {x} to your comment', '**{ai}** thả cảm xúc vào bình luận của bạn': '**{ai}** reacted to your comment',
  '**{ai}** và {n} người khác thả cảm xúc vào bình luận của bạn': (b) => `**${b.ai}** and ${so(b.n, 'other', 'others')} reacted to your comment`, '**{ten}** còn thiếu {lop}': '**{ten}** still missing {lop}', '**{ten}** đã đủ **{so} lớp**': '**{ten}** complete for **{so} classes**',
  '**Hạn Báo cáo PH** sớm hơn': '**Parent report due date** moved earlier', '**{ai}** đổi hạn {viec}': '**{ai}** changed the due date of {viec}', 'Đổi hạn {viec}': 'Due date changed for {viec}', '**{ai}** đổi lịch {viec}': '**{ai}** rescheduled {viec}', '{viec} đổi lịch': '{viec} rescheduled',
  '**Case {x}** của {hv} đã đóng, HV tạm dừng': '**Case {x}** of {hv} closed, student paused', '**Case {x}** của {hv} vào Thùng rác, HV tạm dừng': '**Case {x}** of {hv} moved to Trash, student paused',
} satisfies Record<string, Dich>;

export const EN_DOT23 = {
  ...EN_CAU_CHUONG,
  'hạn {gio} hôm nay': 'due {gio} today', 'Chưa làm được': 'Could not be done',
  // hộp chuông, tin góc màn
  'Chưa tải được thông báo': 'Notifications did not load', 'Kiểm tra mạng rồi thử lại.': 'Check your connection and try again.',
  'Rê vào một tin rồi bấm Đánh dấu để giữ lại ở đây.': 'Hover a notification and press Bookmark to keep it here.', 'Việc mới và người nhắc bạn sẽ hiện ở đây.': 'New tasks and mentions will show here.',
  '+{n} tin nữa': '+{n} more',
} satisfies Record<string, Dich>;
