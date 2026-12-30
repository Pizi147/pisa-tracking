/** Đợt 70 (N569, N570): Admin nhận tin và việc "Nhận thông tin". */
import type { Dich } from '../en.ts';

export const EN_DOT70 = {
  'Admin nhận thông tin': 'Admin receives info',
  'Dừng': 'Stop',
  'Lớp {code} đã kết thúc': 'Class {code} has finished',
  'Lớp {code} sắp kết thúc': 'Class {code} is about to finish',
  '{ten} kết thúc lớp. Còn {n} HV sẽ chuyển lớp.': (b) => `${b.ten} ended the class. ${b.n} ${b.n === 1 ? 'student has' : 'students have'} yet to transfer.`,
  'Lớp đã bị xoá': 'The class was deleted',
  '{code} · khai giảng {cu} → {moi}': '{code} · start week {cu} → {moi}',
  'Đổi GV · {n} lớp': (b) => `Teacher change · ${b.n} ${b.n === 1 ? 'class' : 'classes'}`,
  'Lớp mới · {n} lớp': (b) => `New class · ${b.n} ${b.n === 1 ? 'class' : 'classes'}`,
  /* Hướng dẫn Admin */
  'Nhận thông tin lớp, HV': 'Info handover for classes, students',
  'Lưu có tích "Giao việc" thì một Admin của chi nhánh có việc này; Admin khác có tin.': 'When someone saves with "Assign tasks" ticked, one branch Admin gets this task; the other Admins get a notification.',
  'Mở dòng <b>Nhận thông tin</b>, đọc lớp, HV, GV, tuần bắt đầu ở Mô tả.': 'Open the <b>Info handover</b> row and read the class, student, teacher and start week in the Description.',
  'Nhờ người khác: bấm ô <b>Phụ trách</b>, chọn tên.': 'To pass it on: click <b>In charge</b> and pick a name.',
  'Một Admin chi nhánh có việc Nhận thông tin, Admin khác có tin.': 'One branch Admin gets the Info handover task; the other Admins get a notification.',
} satisfies Record<string, Dich>;
