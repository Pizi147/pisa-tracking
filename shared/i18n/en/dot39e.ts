/** ĐỢT 39e (N496 ⑪, N499 ①): Admin tạo lớp, thêm HV, sửa lớp, Target / môn / tuần, kết thúc / mở lại lớp trong chi nhánh mình. */
import type { Dich } from '../en.ts';

export const EN_DOT39E = {
  'Chỉ lớp trong chi nhánh của bạn; lớp đã kết thúc: mở lại lớp trước.': 'Only classes in your branch; ended class: reopen it first.',
  'Sửa thông tin, lịch lớp': 'Edit class info and schedule',
  'Mở hồ sơ lớp, bấm <b>⋯ › Thông tin lớp</b>.': 'Open the class profile, click <b>⋯ › Class info</b>.',
  'Đổi <b>Số lớp</b>, <b>Chương trình</b>.': 'Change the <b>Class number</b>, <b>Programme</b>.',
  'Đổi tuần khai giảng; lớp thường thêm tuần Progress, tuần Final.': 'Change the start week; normal classes also have the Progress week and Final week.',
  '<b>+ Lớp</b>: chọn <b>Chi nhánh</b>, <b>Chương trình</b>, gõ <b>Số lớp</b>.': '<b>+ Class</b>: pick the <b>Branch</b>, <b>Programme</b>, type the <b>Class number</b>.',
  '<b>⋯ › Thông tin lớp</b>: số lớp, chương trình, tuần khai giảng; lớp thường thêm Progress, Final.': '<b>⋯ › Class info</b>: class number, programme, start week; normal classes also have Progress, Final.',
  'Làm: xếp / dời lịch Test, xoá / khôi phục MT và từng kỹ năng của MT, nhập bù / sửa điểm, viết hộ báo cáo PH, sửa thông tin HV, đổi lộ trình (cả lộ trình đã kết thúc ghi nhầm), xuất Excel và báo cáo PH.':
    'Can: schedule / move tests, delete / restore Mocks and each skill of a Mock, enter / edit scores, write parent reports for teachers, edit student info, change pathway (also a finished one recorded wrong), export Excel and parent reports.',
  'Trong chi nhánh bạn: tạo lớp, thêm HV, sửa số lớp, chương trình, lịch lớp, thông tin cả lớp, Target, môn học, tuần bắt đầu, đổi GV, chuyển lớp HV, kết thúc / mở lại lớp.':
    'In your branch: create classes, add students, edit class number, programme, class schedule, whole-class info, Target, subjects, start week, change teachers, transfer students, finish / reopen classes.',
  'Chỉ Head: dời hạn chấm, quyết định lộ trình tiếp theo, xoá lớp, xoá HV.':
    'Heads only: extend marking due, next-pathway decisions, delete classes, delete students.',
  'Lớp đã kết thúc: mở lại lớp trước.': 'Finished class: reopen it first.',
  'Đổi Target: ghi <b>Lý do đổi Target</b> nếu cần, rồi <b>Lưu</b>.': 'Changing Target: write a <b>Reason for Target change</b> if needed, then <b>Save</b>.',
  'Kết thúc, mở lại lớp': 'Finish, reopen a class',
  'Hồ sơ lớp › ⋯ › Kết thúc lớp / Mở lại lớp': 'Class profile › ⋯ › Finish class / Reopen class',
  'Mở hồ sơ lớp, bấm <b>⋯ › Kết thúc lớp</b>; lớp còn HV thì web hỏi trước.': 'Open the class profile, click <b>⋯ › Finish class</b>; if students remain, the web asks first.',
  'Lớp đã kết thúc: <b>⋯ › Mở lại lớp</b>, hoặc bấm <b>Mở lại</b> ở Lưu trữ.': 'Ended class: <b>⋯ › Reopen class</b>, or click <b>Reopen</b> in the Archive.',
  '<b>⋯ › Kết thúc lớp</b>; lớp đã kết thúc: <b>⋯ › Mở lại lớp</b>.': '<b>⋯ › Finish class</b>; ended class: <b>⋯ › Reopen class</b>.',
  '<b>Lộ trình đang học</b> là của HV, không theo lớp: Admin đổi được (LT1 · LT2 · LT3 · RF).': '<b>Current pathway</b> belongs to the student, not the class: Admins can change it (LT1 · LT2 · LT3 · RF).',
  'Target (ghi <b>Lý do đổi Target</b> nếu cần), <b>Môn học</b>, <b>Tuần bắt đầu LT</b> sửa ở cùng khung; KCK: nhờ Head / TVV.': 'Target (write the <b>Reason for Target change</b> if needed), <b>Subjects</b> and <b>LT start week</b> are edited in the same panel; KCK: ask a Head / consultant.',
  'Nhờ Head: dời hạn chấm, xoá lớp, xoá HV.': 'Ask the Head: extend marking due, delete classes, delete students.',
} satisfies Record<string, Dich>;
