/** ĐỢT 32c (N461): Admin đổi GV của lớp. */
import type { Dich } from '../en.ts';

export const EN_DOT32C = {
  'Chỉ Head, Admin hoặc GVCN của lớp mới phân công giáo viên.': 'Only a Head, an Admin or the class\'s core teacher can assign teachers.',
  'Đổi GV của lớp': 'Change a class\'s teacher',
  'Hồ sơ lớp › hàng tên GV đầu trang': 'Class profile › teacher row at the top',
  'Danh sách học sinh › Phân công GV': 'Student list › Teacher assignment',
  'Lớp trong chi nhánh cần đổi GVCN hoặc GV bộ môn.': 'A class in your branch needs a new core or subject teacher.',
  'Bấm hàng tên GV, bấm <b>Đổi</b> cạnh tên, chọn GV mới.': 'Click the teacher row, click <b>Change</b> next to a name, pick the new teacher.',
  'Lưu, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.': 'Save, then choose <b>Today</b> or <b>From week</b>.',
  'Bấm <b>Hoàn tác</b> ngay sau khi lưu; lịch hẹn: <b>Huỷ lịch đổi</b>.': 'Click <b>Undo</b> right after saving; scheduled change: <b>Cancel scheduled change</b>.',
  'Lớp đã kết thúc: nhờ Head mở lại.': 'Finished class: ask the Head to reopen it.',
  'GV mới, GV cũ nhận tin và bàn giao.': 'The new and old teachers are notified and hand over.',
  'Ô <b>Xem</b>: phạm vi chi nhánh của bạn; tab <b>Tất cả</b> · <b>Lịch thi</b> · <b>Phân công GV</b>.': 'The <b>View</b> box: the scope of your branch; tabs <b>All</b> · <b>Test schedule</b> · <b>Teacher assignment</b>.',
  'Tab <b>Phân công GV</b>: mọi lớp đang chạy của chi nhánh; bấm ô, chọn GV.': '<b>Teacher assignment</b> tab: every running class of the branch; click a cell, pick a teacher.',
  'Ô trống: chọn là lưu. Đổi người: <b>Lưu</b> cuối dòng, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.': 'Empty cell: picking saves. Changing a teacher: <b>Save</b> at the end of the row, then choose <b>Today</b> or <b>From week</b>.',
  'Ô <b>Chờ đổi</b>: <b>Đổi ngày</b> hoặc <b>Huỷ lịch đổi</b>.': '<b>Pending change</b> cell: <b>Change date</b> or <b>Cancel scheduled change</b>.',
  'Bấm hàng tên GV đầu trang, bấm <b>Đổi</b> cạnh tên.': 'Click the teacher row at the top, then <b>Change</b> next to a name.',
  'Chọn GV mới, lưu, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.': 'Pick the new teacher, save, then choose <b>Today</b> or <b>From week</b>.',
  'Làm: xếp / dời lịch Test, xoá / khôi phục MT, nhập bù / sửa điểm, viết hộ báo cáo PH, sửa thông tin HV, đổi lộ trình (cả lộ trình đã kết thúc ghi nhầm), chuyển lớp HV chi nhánh bạn, sửa lịch lớp thường, đổi GV của lớp chi nhánh bạn, xuất Excel và báo cáo PH.': 'Can: schedule / move tests, delete / restore Mocks, enter / edit scores, write parent reports for teachers, edit student info, change pathway (also a finished one recorded wrong), transfer students of your branch, edit regular class schedule, change class teachers in your branch, export Excel and parent reports.',
} satisfies Record<string, Dich>;
