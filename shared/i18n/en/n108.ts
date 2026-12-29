/** N108 (chủ SP 01/12): gọn loại việc — bỏ Xuất báo cáo PH · Xét lại lộ trình · Chốt ngày thi khỏi Công việc. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N108 = {
  'Mọi lớp của chi nhánh viết đủ báo cáo PH của đợt: đêm đó bạn nhận một tin.': 'Every class in the branch completes the round’s parent reports: you get one message that night.',
  'Đợt quá hạn còn lớp thiếu: mỗi đêm bạn nhận một tin.': 'Round overdue with classes still missing: you get one message each night.',
  'Điểm GV trong chi nhánh còn thiếu (cả Speaking) và Báo cáo PH.': 'Scores still missing in the branch (Speaking too) and Parent reports.',
  'Thứ Hai tuần bắt đầu hệ thống chuyển lớp.': 'Monday of the start week the system moves classes.',
  'Hệ thống giữ hướng đã chốt, không hỏi.': 'The system keeps the decided path and does not ask.',
  'Cần đổi: vào <b>Chuyển lớp</b> sửa tay.': 'To change it: open <b>Class transfer</b> and edit by hand.',
  'Tab <b>Lịch thi</b>: HV <b>Chưa chốt ngày thi</b> ở đầu danh sách.': 'Tab <b>Exam schedule</b>: students with <b>Exam date not set</b> are at the top.',
  'Bấm ô lịch thi: gõ <b>dd/mm/yyyy</b> (ngày thi) hoặc <b>mm/yyyy</b> (tháng dự kiến).': 'Click the exam cell: type <b>dd/mm/yyyy</b> (exam date) or <b>mm/yyyy</b> (expected month).',
  'Bấm ô lịch thi: gõ <b>dd/mm/yyyy</b> rồi <b>Chốt ngày</b>, hoặc <b>mm/yyyy</b> rồi <b>Đặt tháng</b>.': 'Click the exam cell: type <b>dd/mm/yyyy</b> then <b>Set date</b>, or <b>mm/yyyy</b> then <b>Set month</b>.',
  'Việc TVV về Lead TVV; chi nhánh không có Lead TVV thì về Head, ở Ý thức & PH và Hồ sơ & lộ trình.': 'Consultant tasks go to the Lead consultant; without one they go to the Head, under Conduct & parents and Profiles & pathways.',
  'Mở <b>Công việc</b>: <b>Trao đổi với PH</b> · <b>Sau thi</b> · <b>Bổ sung hồ sơ</b>; nhóm trống ẩn.': 'Open <b>Tasks</b>: <b>Parent call</b> · <b>After exam</b> · <b>Complete profile</b>; empty groups are hidden.',
  'HV vào Lưu trữ: Trao đổi với PH ẩn, hạn dừng; Bổ sung hồ sơ hết.': 'The student goes to Archive: parent calls hide and deadlines stop; profile tasks end.',
  'Trang đầu của bạn: năm chỉ số, việc của bạn (Trao đổi với PH, sau thi, bổ sung hồ sơ) và HV của tôi.': 'Your home page: five numbers, your tasks (parent calls, after the exam, missing details) and My students.',
  'Nút ⓘ cạnh tên nhóm nói hạn: Trao đổi với PH {han:bao_ph_vi_pham}; Bước tiếp sau thi {han:buoc_tiep_sau_thi} từ ngày có kết quả; Bổ sung hồ sơ không hạn.': 'The ⓘ next to a group name states its due date: Parent call {han:bao_ph_vi_pham}; next step after the exam {han:buoc_tiep_sau_thi} from the day the result is in; Complete profile has none.',
  'Bấm chuông cạnh <b>?</b>: khối <b>Việc cần làm</b> — mỗi tab Công việc một thanh, chỉ việc của bạn; bấm thanh mở đúng tab.': 'Click the bell by <b>?</b>: <b>To do</b> — one bar per Work tab, only your tasks; click a bar to open that tab.',
  'Công việc của bạn có Điểm và Báo cáo PH.': 'Your tasks are Scores and Parent report.',
  'Cuối khoá: CX chỉ xem, Head chốt.': 'End of course: CX can only view; Head confirms.',
  'Chưa chốt ngày thi · {moc}': 'Exam date not set · {moc}',
} satisfies Record<string, Dich>;
