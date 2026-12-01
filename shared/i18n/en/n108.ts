/** N108 (chủ SP 01/12): gọn loại việc — bỏ Xuất báo cáo PH · Xét lại lộ trình · Chốt ngày thi khỏi Công việc. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N108 = {
  'Lớp viết đủ báo cáo PH của đợt: bạn nhận tin Báo cáo PH đủ.': 'The class completes the round’s parent reports: you get a "Parent report complete" message.',
  'Bài chấm của GV trong chi nhánh (tab Chấm bài, cả Speaking).': 'Teachers’ marking in the branch (Grading, Speaking marking tabs).',
  'Thứ Hai tuần bắt đầu máy chuyển lớp.': 'Monday of the start week the system moves classes.',
  'Máy giữ hướng đã chốt, không hỏi.': 'The system keeps the decided path and does not ask.',
  'Cần đổi: vào <b>Chuyển lớp</b> sửa tay.': 'To change it: open <b>Class transfer</b> and edit by hand.',
  'Tab <b>Lịch thi</b>: HV <b>Chưa chốt ngày thi</b> ở đầu danh sách.': 'Tab <b>Exam dates</b>: students with <b>Exam date not set</b> are at the top.',
  'Bấm ô lịch thi: gõ <b>dd/mm/yyyy</b> (ngày thi) hoặc <b>mm/yyyy</b> (tháng dự kiến).': 'Click the exam cell: type <b>dd/mm/yyyy</b> (exam date) or <b>mm/yyyy</b> (expected month).',
  'Việc TVV chuyển về Head: Trao đổi với PH ở tab Ý thức & phối hợp; Thi thật, Bổ sung hồ sơ ở Hồ sơ & lộ trình.': 'Counsellor tasks that fall to the Head: Talk with parents under Conduct & coordination; After exam and Missing info under Profiles & pathways.',
  'Mở <b>Công việc</b>: <b>Trao đổi với PH</b> · <b>Sau thi</b> · <b>Bổ sung hồ sơ</b>; nhóm trống ẩn.': 'Open <b>Tasks</b>: <b>Parent call</b> · <b>After exam</b> · <b>Complete profile</b>; empty groups are hidden.',
  'HV vào Lưu trữ: Trao đổi với PH ẩn, hạn dừng; Bổ sung hồ sơ hết.': 'The student goes to Archive: parent calls hide and deadlines stop; profile tasks end.',
  'Trang đầu của bạn: năm chỉ số, việc của bạn (Trao đổi với PH, sau thi, bổ sung hồ sơ) và HV của tôi.': 'Your home page: five numbers, your tasks (parent calls, after the exam, missing details) and My students.',
  'Nút ⓘ cạnh tên nhóm nói hạn: Trao đổi với PH {han:bao_ph_vi_pham}; Bước tiếp sau thi {han:buoc_tiep_sau_thi} từ ngày có kết quả; Bổ sung hồ sơ không hạn.': 'The ⓘ next to a group name states its due date: Parent call {han:bao_ph_vi_pham}; next step after the exam {han:buoc_tiep_sau_thi} from the day the result is in; Complete profile has none.',
  'Bấm chuông cạnh <b>?</b>: khối <b>Việc cần làm</b> — mỗi tab Công việc một thanh, chỉ việc của bạn; bấm thanh mở đúng tab.': 'Click the bell by <b>?</b>: <b>To do</b> — one bar per Work tab, only your tasks; click a bar to open that tab.',
  'Bạn chỉ có việc Chấm bài.': 'You only have Grading tasks.',
  'Cuối khoá: CX chỉ xem, Head chốt.': 'End of course: CX can only view; Head confirms.',
  'Chưa chốt ngày thi · {moc}': 'Exam date not set · {moc}',
} satisfies Record<string, Dich>;
