/** Đợt 98 (N640, mockup v83): việc lặp có khung riêng. Khoá = chữ Việt trên web và câu lỗi của `server/src/worklist/khungLap.ts`. */
export const EN_DOT98 = {
  // ô lịch, hạn
  'Lịch lặp': 'Repeat schedule', 'Hằng tháng · ngày {n}': 'Monthly · day {n}', 'Hằng tuần · {thu}': 'Weekly · {thu}', '{n} giờ': '{n} hours', '{n} ngày, {gio}': '{n} days, {gio}', 'giờ': 'hours',
  '{nhan}: số': '{nhan}: number', '{nhan}: giờ hay ngày': '{nhan}: hours or days', '{nhan}: giờ trong ngày': '{nhan}: time of day',
  'sau khi bắt đầu': 'after start', 'Hạn sau khi bắt đầu': 'Due after start', 'Hạn lần tới': 'Next due',
  'lần đầu': 'first time', 'lần tới': 'next time', 'nếu tiếp tục': 'if resumed', 'Lần đầu': 'First', 'Lần tới': 'Next', 'Ba lần đầu': 'First three', 'Ba lần tới': 'Next three', 'Nếu tiếp tục': 'If resumed',
  'lần đầu ngay khi giao': 'first time on assigning', 'lần đầu {luc}': 'first time {luc}', 'tự lặp': 'repeats on its own',
  'phải xong trước lần kế': 'must be done before the next one', 'lần {a} phải xong trước {b}': 'the {a} one must be done before {b}',
  'Giờ chẵn 15 phút, ví dụ 08:15': 'Use 15-minute steps, e.g. 08:15', 'Gõ một số, ví dụ 2': 'Type a number, e.g. 2', 'Gõ số ngày chẵn, hoặc đổi sang giờ': 'Type whole days, or switch to hours', 'Gõ giờ dạng 17:00': 'Type a time like 17:00',
  'Gõ số giờ hoặc số ngày': 'Type a number of hours or days', 'Hạn phải sau giờ bắt đầu': 'The due time must be after the start',
  'Hạn của việc đang sớm hơn {gio}': 'The task is due before {gio}', 'Hạn “{ten}” đang sớm hơn {gio}': '“{ten}” is due before {gio}',
  // form Sửa việc lặp
  'việc lặp': 'repeating task', 'Việc lặp': 'Repeating tasks', 'Sửa việc lặp': 'Edit repeating task', 'Việc con của việc lặp': 'Sub-task of a repeating task', 'Sửa lặp': 'Edit repeat', 'Giao việc lặp': 'Assign repeating task',
  'Đang lặp': 'Repeating', 'đang lặp': 'repeating', '{n} tạm dừng': '{n} paused', 'sửa là áp dụng từ lần này': 'edits apply from this one on',
  'Chỉ xem · {ten} giao': 'View only · assigned by {ten}', 'Việc con mới': 'New sub-task', 'Bỏ việc con': 'Sub-task removed', 'Bỏ việc con mới': 'Remove new sub-task', 'Đã bỏ việc con': 'Sub-task removed',
  'Đã nghỉ, lần tới giao cho bạn': 'No longer here, the next one goes to you', 'Đã nghỉ, lần tới giao cho {ten}': 'No longer here, the next one goes to {ten}',
  '{n} việc con còn của {ten}': '{n} sub-tasks still belong to {ten}', 'Đổi luôn sang {ten}': 'Move them to {ten}', 'không khẩn': 'not urgent',
  '{ai} vừa đổi thành {x}.': '{ai} just changed it to {x}.', 'Dùng {x}': 'Use {x}', 'Giữ {x}': 'Keep {x}', 'Mất kết nối, chưa lưu.': 'Connection lost, not saved.', 'Người khác vừa sửa, chưa hoàn tác được.': 'Someone else just edited this, so it was not undone.',
  'Xoá việc lặp': 'Delete repeating task', 'Đã xoá việc lặp · việc đã tạo vẫn còn': 'Repeating task deleted · tasks already created stay',
  'Đã tạm dừng · việc đang mở giữ nguyên': 'Paused · open tasks stay as they are', 'Đã tiếp tục · lần tới {luc}': 'Resumed · next {luc}', 'Đã tạo việc lặp · {ten} nhận lúc {luc}': 'Repeating task created · {ten} gets it at {luc}',
  'Tạo việc lặp': 'Create repeating task', 'Đổi lịch': 'Schedule changed', 'Đổi giờ xuất hiện': 'Start time changed', 'Đổi loại việc': 'Task type changed', 'Đổi người theo dõi': 'Followers changed', 'Đổi Liên quan': 'Related changed',
  'Người giao và người làm đều đã nghỉ': 'The assigner and the assignee are both gone',
  // mục Việc lặp
  'Tìm việc, người, lớp': 'Search task, person, class', 'Tạm dừng tất cả': 'Pause all', 'Tiếp tục {n} việc': 'Resume {n} tasks', 'dừng {ngay}': 'paused {ngay}', 'việc con có người nghỉ': 'a sub-task assignee has left',
  'Đã tạm dừng {n} việc lặp · việc đang mở giữ nguyên': '{n} repeating tasks paused · open tasks stay as they are', 'Đã tiếp tục {n} việc lặp': '{n} repeating tasks resumed',
  'Chưa có việc lặp': 'No repeating tasks yet', 'Giao việc rồi chọn Lặp lại. Mẫu nằm ở đây để sửa, việc hiện ra ở đúng hạng mục.': 'Assign a task and pick Repeat. The template stays here for editing; each task shows up in its own category.',
  'Không có việc lặp nào khớp': 'No matching repeating tasks', 'Ở đây': 'Here', 'Lặp dày': 'Frequent',
  'Việc lặp bạn tạo, mỗi việc một dòng, để sửa. Việc hiện ra nằm ở đúng hạng mục.': 'Repeating tasks you created, one per row, for editing. Each task shows up in its own category.',
  'Ngày giờ việc hiện ra, người nhận có tin lúc đó.': 'When the task shows up; the assignee is notified then.', 'Áp dụng từ lần tới. Việc đang mở giữ nguyên.': 'Applies from the next one. Open tasks stay as they are.',
  'Không hiện việc mới. Tiếp tục thì chạy từ lần kế, không bù.': 'No new tasks show up. After resuming it runs from the next one, with no catch-up.',
  'Từ hai lần mỗi tuần: lần này phải xong trước lần kế.': 'Twice a week or more: each one must be done before the next.', 'Việc đã tạo vẫn còn. Lấy lại được trong 30 ngày.': 'Tasks already created stay. You can restore it within 30 days.',
  // câu máy chủ
  'Việc lặp không gắn họp đơn vị hoặc Case.': 'A repeating task cannot be linked to a unit meeting or a Case.', 'Lịch lặp sửa ở việc lặp: bấm vào dòng Lặp lại.': 'The schedule is edited in the repeating task: click the Repeat row.',
  'Muốn lặp lại việc này thì Nhân bản rồi chọn Lặp lại.': 'To repeat this task, duplicate it and pick Repeat.', 'Tạm dừng việc lặp': 'Pause repeating task', 'Tiếp tục việc lặp': 'Resume repeating task',
  'Chọn lịch lặp.': 'Pick a repeat schedule.', 'Việc con của việc lặp đi theo lịch của việc chính.': 'Sub-tasks of a repeating task follow its schedule.',
  'Không tìm thấy việc lặp, có thể đã bị xoá.': 'Repeating task not found; it may have been deleted.', 'Chỉ người giao, Head, Quản trị hoặc CX của chi nhánh sửa được việc lặp.': 'Only the assigner, or the branch Head, Admin or CX can edit the repeating task.',
  'Việc lặp vừa được người khác sửa.': 'Someone else just edited this repeating task.', 'Không tìm thấy việc con này trong việc lặp.': 'This sub-task is not in the repeating task.', 'Việc con không có việc con riêng.': 'A sub-task cannot have its own sub-tasks.',
} as const;
