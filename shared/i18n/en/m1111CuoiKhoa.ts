/** MOCKUP-1111 màn 3 (chủ SP duyệt 11/11 — `thiet-ke/2026-11-11-mockup-1111/3-chuyen-tiep-lop-thuong.html`): Cuối khoá lớp thường. */
import type { Dich } from '../en.ts';

export const EN_M1111_CUOI_KHOA = {
  'Kết quả · {ten}': 'Result · {ten}',
  'Gợi ý theo Final': 'Suggested by the Final',
  '+ bổ trợ {n} buổi · {tuan} tuần': '+ {n} support sessions · {tuan} weeks',
  'Không chuyển lớp': 'No class move',
  'Đổi lớp': 'Change class',
  'Chọn cả nhóm {nhom}': 'Select the whole {nhom} group',
  'Chốt trước Final được. Bổ trợ Final và Xét lại lộ trình tự sinh khi có Final.': 'You can confirm before the Final. Final support and pathway review are created automatically once the Final is in.',
  'Lớp cho cả nhóm': 'Class for the whole group',
  'Lớp cho cả nhóm {nhom}': 'Class for the whole {nhom} group',
  'Tuần cho cả nhóm {nhom}': 'Week for the whole {nhom} group',
  'Lớp mới': 'New class',
  'từ {tuan}': 'from {tuan}',
  'Nhận xét chung cho các HV đã chọn': 'Shared comment for the selected students',
  'Ghi cho {n} HV': 'Write for {n} students',
  /* NHẸ HƠN PR-5 (khung v23 Cuối khoá) */
  'Final {d} — xem điểm từng kỹ năng': ({ d }) => `Final ${d} — see each skill`,
  'MT0 {d} — xem điểm từng kỹ năng': ({ d }) => `MT0 ${d} — see each skill`,
  'MT0 đang chấm — xem điểm từng kỹ năng': 'MT0 being marked — see each skill',
  'đang chấm': 'marking',
  'mốc {n}': ({ n }) => `pass mark ${n}`,
  'Tuần · {ten}': ({ ten }) => `Week · ${ten}`,
  'hạn chốt {ngay}': ({ ngay }) => `confirm by ${ngay}`,
  'Luật Kỳ vọng FT': 'FT expectation rule',
  '{kv}: MT0 Overall ≥ {moc} = Đạt. Không đạt do Trung tâm → Case + Tutor {n} buổi / kỹ năng; do HV → ghi PA + Case Tutor {m} buổi / kỹ năng. Head chốt.': '{kv}: MT0 Overall ≥ {moc} = Met. Not met because of the centre → Case + {n} Tutor sessions per skill; because of the student → write an action + Case with {m} Tutor sessions per skill. The Head decides.',
  '{n} HV đạt': ({ n }) => `${n} met`,
  '{n} HV không đạt': ({ n }) => `${n} not met`,
  '{n} HV chờ MT0': ({ n }) => `${n} awaiting MT0`,
  'Điểm từng kỹ năng · {ten}': ({ ten }) => `Scores by skill · ${ten}`,
  /* Rà chặn cứng ① (03/12): Hoàn tác lần ghi / sửa Mini Test. */
  'Chỉ người vừa lưu Mini Test hoàn tác được — người khác bấm Sửa ở dòng Mini Test.': 'Only the person who just saved the Mini Test can undo — others use Edit on the Mini Test row.',
  'Đã quá {n} phút — bấm Sửa ở dòng Mini Test để đổi lại.': 'More than {n} minutes have passed — use Edit on the Mini Test row to change it back.',
} satisfies Record<string, Dich>;
