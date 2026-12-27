/** Đợt 42b (N487 ④, N506): Hồ sơ Lớp, bảng Mock Test theo từng HV, phiếu MT mở tại chỗ. */
import type { Dich } from '../en.ts';

export const EN_DOT42B = {
  'Chấm ›': 'Mark ›',
  'chờ {ten}': 'awaiting {ten}',
  'chờ GV Speaking': 'awaiting Speaking teacher',
  'chờ GV': 'awaiting teacher',
  'Lớp thường: nút <b>Nhập điểm</b> đầu trang, hoặc <b>⋯</b> ở dòng HV › <b>Nhập điểm</b>; chọn lượt và môn, gõ điểm.': 'Regular classes: <b>Enter scores</b> at the top, or <b>⋯</b> on a student row › <b>Enter scores</b>; pick the test and skill, type the score.',
  'Fast Track: nút <b>Chấm Test</b> mở trang Test đúng lớp, đúng tuần. Sửa một ô: cách xem <b>Mock Test</b>, bấm điểm.': 'Fast Track: <b>Test marking</b> opens the Test page on this class and week. To change one score: <b>Mock Test</b> view, click the score.',
  'Cách xem <b>Mock Test</b> (Fast Track): mỗi HV một dòng, mũi đầu dòng mở các MT cũ; W1 · W2 riêng, bấm điểm để sửa hoặc xem điểm thành phần.': '<b>Mock Test</b> view (Fast Track): one row per student, the arrow opens earlier MTs; W1 and W2 are separate, click a score to edit it or see its criteria.',
  'Cách xem <b>Tổng hợp</b>: mũi đầu dòng mở Case + PA của HV.': '<b>Integrated</b> view: the arrow opens the student\'s Cases and action plans.',
  'Chấm {kn} ›': (b) => `Mark ${b.kn} ›`,
  'Mock Test lớp {lop}': (b) => `Mock Tests of class ${b.lop}`,
  'thiếu điểm {ds}': (b) => `missing ${b.ds}`,
  'Kết quả đầu ra LT Normal': 'Normal exit result',
  'HV có bậc': 'students with a level',
  '{n} cần xử lý': '{n} to handle',
  'Mock Test kế': 'Next Mock Test',
  'Đổi giáo viên': 'Change teachers',
} satisfies Record<string, Dich>;
