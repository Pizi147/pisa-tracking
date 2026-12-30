/** Đợt 75d: chữ mới ở Phân tích (G30 mẫu số đủ điểm · G29 ba chữ tình trạng việc). */
import type { Dich } from '../en.ts';

export const EN_DOT75D = {
  'trên {n} lượt đủ điểm': 'of {n} attempts with all scores',
  'trên {n} bài đủ điểm': 'of {n} tests with all scores',
  '{nhan}: {n} chưa xong, {q} quá hạn': '{nhan}: {n} not done, {q} overdue',
  '{nhan}: {n} chưa xong': '{nhan}: {n} not done',
  'Chưa xong (quá hạn)': 'Not done (overdue)',
  '{ai}: {n} việc chưa xong': '{ai}: {n} tasks not done',
  '{n} việc chưa xong — xem theo người': '{n} tasks not done — view by person',
  'Phần đã qua hạn của số Chưa xong.': 'The part of Not done that is past due.',
  'muộn + quá hạn / tới hạn · hạn trong khung': 'late + overdue / due · due in period',
  'Làm muộn + quá hạn · hạn trong khung': 'Late + overdue · due in period',
  'Không có việc chưa xong nào.': 'No open tasks.',
  'Không có việc làm muộn nào trong khung.': 'No tasks done late in this period.',
  '{n} {dv} quá hạn — xem theo GV': '{n} {dv} overdue — view by teacher',
  'Tỉ lệ = đúng hạn / (đúng hạn + làm muộn + quá hạn). S chéo chung: chưa ai nhận, không vào tỉ lệ.': 'Rate = on time / (on time + late + overdue). Shared S cross-marking: not yet taken, not in the rate.',
  'Giáo viên · Quá hạn': 'Teachers · Overdue',
  'Tab <b>Giáo viên</b>: bấm số ở ô <b>Quá hạn</b> xem bài / việc theo GV.': '<b>Teachers</b> tab: click a number in <b>Overdue</b> to see tests / tasks by teacher.',
  'Bài / việc có hạn trong kỳ đã qua hạn mà chưa xong, của từng người được phân công. S chéo chung (bài Speaking chấm chéo chưa ai nhận) để riêng cuối danh sách, không vào số và tỉ lệ của ai.':
    'Papers / tasks due in the period, past their deadline and not done, for each assigned person. Shared S (cross-marked Speaking papers nobody has taken) sits last, outside everyone\'s count and rate.',
  'Chọn hai tuần bất kỳ; mặc định 4 tuần tới tuần này. % đúng hạn · Quá hạn: việc / bài Test có hạn trong kỳ (bấm % xem Đúng hạn · Làm muộn · Quá hạn). Tab Học thuật cũng theo kỳ.':
    'Pick any two weeks; default is the 4 weeks up to this week. % on time · Overdue: tasks / Test papers due in the period (click % for On time · Late · Overdue). The Academic tab follows the period too.',
  'Chọn <b>Từ tuần</b> → <b>Đến tuần</b>: dải <b>Việc</b> · <b>Chấm Test</b> (% đúng hạn · Quá hạn) theo khoảng đó; bấm số mở danh sách ngay tại trang.':
    'Pick <b>From week</b> → <b>To week</b>: the <b>Tasks</b> · <b>Test marking</b> strip (% on time · Overdue) follows that range; click a number for the list right on the page.',
  '<b>Từ tuần</b> → <b>Đến tuần</b>: dải Việc · Chấm Test (% đúng hạn · Quá hạn) theo khoảng đó; tab <b>Học thuật</b> · <b>Việc & Case</b>.':
    '<b>From week</b> → <b>To week</b>: the Tasks · Test marking strip (% on time · Overdue) follows that range; <b>Academic</b> · <b>Tasks & Cases</b> tabs.',
  '<b>Thi thật</b> (Đạt Target, Tổng thể; KCK chỉ ở danh sách) · <b>SOS</b> (lớp thường ghi <b>Test</b>) · <b>Giáo viên</b> (Hành chính | Học thuật) · <b>Ý thức</b> · <b>Bảng vận hành</b> (việc chưa xong, quá hạn theo người).':
    '<b>Real exam</b> (Target met, Overall; KCK only in lists) · <b>SOS</b> (regular classes show <b>Test</b>) · <b>Teacher</b> (Admin | Academic) · <b>Conduct</b> · <b>Operations board</b> (open and overdue tasks by person).',
  'Bài, việc có hạn trong kỳ: Đúng hạn (xong trước / đúng hạn) · Làm muộn (xong sau hạn) · Quá hạn (chưa xong). Tỉ lệ = đúng hạn / cả ba. Bài Speaking chấm chéo chưa ai nhận là việc chung của mọi GV có kỹ năng S ở chi nhánh — nhóm riêng, không tính vào tỉ lệ. Hạn gốc ghi khi đã đặt lại hạn. Việc / bài trước tuần W4 OCT 2026 đã làm = đúng hạn.':
    'Scripts and tasks due in the period: On time (done by the due date) · Late (done after) · Overdue (past due, not done). Rate = on time / all three. Unclaimed Speaking cross-marking scripts belong to every teacher with the S skill in the branch — listed separately, not in the rate. Original due date shown when the due date was reset. Work due before W4 OCT 2026 and done counts as on time.',
} satisfies Record<string, Dich>;
