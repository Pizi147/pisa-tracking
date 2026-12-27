/** Đợt 55c (N524): báo PH không nâng bậc, câu Mô tả nói rõ ai cần làm gì với ai. */
import type { Dich } from '../en.ts';

export const EN_DOT55C = {
  'Báo PH, không nâng bậc': 'Tell the parents, keep level',
  'HV vừa đủ 3 vi phạm / 2 tuần: không nâng bậc thì ghi lý do và gửi Head duyệt.': 'This student has just reached 3 incidents / 2 weeks: to keep the level, give a reason and send it to the Head.',
  'Chỉ nhắc nhở: chọn <b>Báo PH, không nâng bậc</b>, TVV có việc ngay; đủ 3 vi phạm thì ghi lý do, gửi Head duyệt.': 'Reminder only: choose <b>Tell the parents, keep level</b>, the consultant gets the task at once; with 3 incidents, give a reason and send it to the Head.',
  /* `cauBaoPh` */
  '{ai} báo PH điểm {mt} của con và những gì trung tâm đang hỗ trợ.': '{ai} tells the parents the {mt} scores and what the centre is doing to help.',
  '{ai} báo PH điểm của con và những gì trung tâm đang hỗ trợ.': '{ai} tells the parents the scores and what the centre is doing to help.',
  '{ai} báo PH điểm {mt} của con, kết quả buổi họp và những gì trung tâm đang hỗ trợ.': '{ai} tells the parents the {mt} scores, the meeting outcome and what the centre is doing to help.',
  '{ai} báo PH điểm của con, kết quả buổi họp và những gì trung tâm đang hỗ trợ.': '{ai} tells the parents the scores, the meeting outcome and what the centre is doing to help.',
  '{ai} báo PH kết quả {bai} của con.': '{ai} tells the parents the {bai} result.',
  '{ai} báo PH kết quả {bai} của con và việc chuyển sang lớp {lop} từ {tuan}.': '{ai} tells the parents the {bai} result and the move to class {lop} from {tuan}.',
  '{ai} báo PH kết quả {bai} của con và việc chuyển sang lớp {lop}.': '{ai} tells the parents the {bai} result and the move to class {lop}.',
  '{ai} báo PH tình hình học tập GV đã gửi.': '{ai} tells the parents the learning update sent by the teacher.',
  '{ai} báo PH: con chuyển sang lớp {lop} từ {tuan}.': '{ai} tells the parents about the move to class {lop} from {tuan}.',
  '{ai} báo PH: con chuyển sang lớp {lop}.': '{ai} tells the parents about the move to class {lop}.',
  '{ai} báo PH: con chuyển lớp.': '{ai} tells the parents about the class change.',
  '{ai} báo lại PH: con chuyển sang lớp {lop} từ {tuan}.': '{ai} updates the parents: the move is now to class {lop} from {tuan}.',
  '{ai} báo lại PH: con chuyển sang lớp {lop}.': '{ai} updates the parents: the move is now to class {lop}.',
  '{ai} báo lại PH: con không chuyển lớp nữa.': '{ai} updates the parents: the class change is cancelled.',
  '{ai} báo PH các vi phạm của con.': '{ai} tells the parents about the incidents.',
  '{ai} báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**': '{ai} tells the parents about the incidents. **Reminder only, no report.**',
  '{ai} báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.** Có họp với CX. BPXL xếp lịch họp.': '{ai} tells the parents about the incidents. **Reminder only, no report.** There is a meeting with CX. Scheduling books it.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: {bac}.': '{ai} tells the parents about the incidents and this action: {bac}.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: {bac}, có họp với CX. BPXL xếp lịch họp.': '{ai} tells the parents about the incidents and this action: {bac}, with a CX meeting. Scheduling books it.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: họp với CX. BPXL xếp lịch họp.': '{ai} tells the parents about the incidents and this action: a CX meeting. Scheduling books it.',
  '{ai} báo PH các vi phạm mới thêm của con.': '{ai} tells the parents about the newly added incidents.',
  '{ai} báo PH các vi phạm mới thêm của con. **Chỉ nhắc nhở, không report.**': '{ai} tells the parents about the newly added incidents. **Reminder only, no report.**',
  '{ai} báo lại PH: {bac} đã thu hồi.': '{ai} updates the parents: {bac} has been withdrawn.',
  '{ai} báo lại PH: lần nhắc nhở đã thu hồi.': '{ai} updates the parents: the reminder has been withdrawn.',
  '{ai} báo lại PH các vi phạm của con.': '{ai} updates the parents about the incidents.',
  /* chữ trơn (rê chuột, chuông) */
  'Người được giao': 'The assignee',
  '{ai} báo PH các vi phạm của con. Chỉ nhắc nhở, không report.': '{ai} tells the parents about the incidents. Reminder only, no report.',
  '{ai} báo PH các vi phạm của con. Chỉ nhắc nhở, không report. Có họp với CX. BPXL xếp lịch họp.': '{ai} tells the parents about the incidents. Reminder only, no report. There is a meeting with CX. Scheduling books it.',
  '{ai} báo PH các vi phạm mới thêm của con. Chỉ nhắc nhở, không report.': '{ai} tells the parents about the newly added incidents. Reminder only, no report.',
} satisfies Record<string, Dich>;
