/** ĐỢT 39e (N496 ⑪): Admin tạo lớp, thêm HV, sửa lớp trong chi nhánh mình. */
import type { Dich } from '../en.ts';

export const EN_DOT39E = {
  'Chỉ lớp trong chi nhánh của bạn; lớp đã kết thúc: nhờ Head mở lại.': 'Only classes in your branch; ended class: ask a Head to reopen it.',
  'Sửa thông tin, lịch lớp': 'Edit class info and schedule',
  'Mở hồ sơ lớp, bấm <b>⋯ › Thông tin lớp</b>.': 'Open the class profile, click <b>⋯ › Class info</b>.',
  'Đổi <b>Số lớp</b>, <b>Chương trình</b>.': 'Change the <b>Class number</b>, <b>Programme</b>.',
  'Đổi tuần khai giảng; lớp thường thêm tuần Progress, tuần Final.': 'Change the start week; normal classes also have the Progress week and Final week.',
  '<b>+ Lớp</b>: chọn <b>Chi nhánh</b>, <b>Chương trình</b>, gõ <b>Số lớp</b>.': '<b>+ Class</b>: pick the <b>Branch</b>, <b>Programme</b>, type the <b>Class number</b>.',
  '<b>⋯ › Thông tin lớp</b>: số lớp, chương trình, tuần khai giảng; lớp thường thêm Progress, Final.': '<b>⋯ › Class info</b>: class number, programme, start week; normal classes also have Progress, Final.',
  'Làm: xếp / dời lịch Test, xoá / khôi phục MT, nhập bù / sửa điểm, viết hộ báo cáo PH, sửa thông tin HV, đổi lộ trình (cả lộ trình đã kết thúc ghi nhầm), xuất Excel và báo cáo PH.':
    'Can: schedule / move tests, delete / restore Mocks, enter / edit scores, write parent reports for teachers, edit student info, change pathway (also a finished one recorded wrong), export Excel and parent reports.',
  'Trong chi nhánh bạn: tạo lớp, thêm HV, sửa số lớp, chương trình, lịch lớp, thông tin cả lớp, đổi GV, chuyển lớp HV.':
    'In your branch: create classes, add students, edit class number, programme, class schedule, whole-class info, change teachers, transfer students.',
  'Chỉ Head: dời hạn chấm, Target, môn học, quyết định lộ trình tiếp theo, kết thúc / mở lại lớp, xoá lớp, xoá HV.':
    'Heads only: extend marking due, Target, subjects, next-pathway decisions, end / reopen classes, delete classes, delete students.',
} satisfies Record<string, Dich>;
