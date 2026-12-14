/** N226 (chủ SP 15/12): việc tay — mọi vai giao việc, người giao cố định, tạo gộp, nhân bản, đề nghị hạn → người giao duyệt. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N226 = {
  'Bạn chưa có vai trò ở chi nhánh nào.': 'You have no role at any branch yet.',
  'Bạn không có vai ở chi nhánh của công việc.': 'You have no role at this task\'s branch.',
  'Bạn và người nhận không cùng chi nhánh nào — chọn người khác.': 'You and the assignee share no branch — pick someone else.',
  'Chỉ người giao, Head, Quản trị hoặc CX của chi nhánh dừng lặp được.': 'Only the assigner, or the branch Head, Admin or CX can stop the repeat.',
  'Chỉ người giao, người phụ trách việc này, Head, Quản trị hoặc CX mới chia được việc con.': 'Only the assigner, this task\'s owner, Head, Admin or CX can split subtasks.',
  'Bạn không có quyền giao việc từ báo cáo đơn vị này.': 'You cannot assign tasks from this unit report.',
  'Chọn hạn của việc.': 'Pick the task\'s due date.',
  'Danh sách việc con không hợp lệ.': 'Invalid subtask list.',
  'Có tệp thuộc việc bạn không xem được.': 'Some files belong to a task you cannot view.',
  'Danh sách tệp không hợp lệ (tối đa {n}).': 'Invalid file list (max {n}).',
  'Duyệt hạn': 'Approve due date',
  'Không tìm thấy tệp để chép.': 'File to copy not found.',
  'Loại việc không thuộc hạng mục đã chọn — chọn lại.': 'This task type is not in the chosen category — pick again.',
  'Người chuyển việc chỉ sửa tên, mô tả, người phụ trách, người theo dõi — hạn do người giao đổi.': 'Whoever passed the task on edits only name, description, owner and followers — the assigner changes the due date.',
  'Người phụ trách việc chính chỉ sửa tên, mô tả, hạn, người phụ trách, người theo dõi.': 'The main task\'s owner edits only name, description, due date, owner and followers.',
  'Tối đa {n} việc con mỗi lần giao.': 'At most {n} subtasks per assignment.',
  'Việc con gộp chỉ đi cùng việc chính.': 'Bundled subtasks only come with a main task.',
  'Việc con không hợp lệ.': 'Invalid subtask.',
  'Việc máy tự sinh không đặt lặp lại.': 'System-generated tasks cannot repeat.',
  'Việc máy tự sinh không đổi Hạng mục · Loại việc.': 'System-generated tasks keep their Category · Task type.',
  'Việc này đã có đề nghị đổi hạn đang chờ người giao duyệt — rút đề nghị cũ rồi gửi lại.': 'This task already has a due-date request waiting for the assigner — withdraw it, then send again.',
  'Việc được giao cho bạn: đổi hạn cần người giao duyệt — bấm Hạn để gửi "Đề nghị hạn mới".': 'This task was assigned to you: changing the due date needs the assigner\'s approval — click Due to send "Request new due date".',
  'Đặt lặp lại ở việc gốc của chuỗi.': 'Set the repeat on the series\' first task.',
} satisfies Record<string, Dich>;
