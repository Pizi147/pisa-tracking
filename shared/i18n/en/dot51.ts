/** Đợt 51 (N509): mỗi việc ghi rõ ai làm gì với ai. */
import type { Dich } from '../en.ts';

export const EN_DOT51 = {
  'Xếp lịch họp với HV': 'Schedule meeting with student', 'Xếp lịch họp với PH': 'Schedule meeting with parent',
  'Kết quả họp với HV': 'Meeting result (with student)', 'Kết quả họp với PH': 'Meeting result (with parent)',
  'GĐCN/CX gặp HV': 'BD/CX meets student', 'HV nói gì, thống nhất gì': 'What the student said, what was agreed', 'PH nói gì, thống nhất gì': 'What the parent said, what was agreed',
  'Meeting: hạn {han} · xác nhận xong: BPXL xếp lịch · GĐCN/CX gặp HV, ghi kết quả · TVV báo PH': (b) => `Meeting: due ${b.han} · once confirmed: Scheduler sets the meeting · BD/CX meets the student and records the result · counsellor calls parents`,
  'Meeting: xác nhận xong: BPXL xếp lịch · GĐCN/CX gặp HV, ghi kết quả · TVV báo PH': 'Meeting: once confirmed: Scheduler sets the meeting · BD/CX meets the student and records the result · counsellor calls parents',
  'Chỉ GĐCN, CX, TVV của HV hoặc Head ghi được kết quả họp.': 'Only the BD, CX, the student\'s counsellor or Head can record the meeting result.',
  'GĐCN/CX meeting với HV': 'BD/CX meets student',
  'Cần báo gia đình gì, lưu ý gì khi gặp HV': 'What to tell the family, what to note when meeting the student',
  'Đã báo PH gì, PH nói gì, kết quả buổi họp với HV': 'What the parent was told, what they said, result of the meeting with the student',
  'Xếp lịch họp với HV, với PH': 'Schedule meetings with students and parents',
  'Mở dòng <b>Xếp lịch họp với HV</b> hoặc <b>Xếp lịch họp với PH</b>, hẹn xong thì bấm dấu tròn <b>Chưa hoàn thành</b>.': 'Open the <b>Schedule meeting with student</b> or <b>Schedule meeting with parent</b> row; once booked, click the <b>Not done</b> circle.',
  'SOS: GVCN giữ Meeting khi mở tuyến thì BPXL xếp lịch, GĐCN/CX gặp HV, TVV trao đổi với PH. Vi phạm RP 2.1 + M: BPXL xếp lịch, CX/GĐCN gặp PH.': 'SOS: when the core teacher keeps the meeting on opening the route, scheduling sets the time, BD/CX meets the student and the counselor talks with parents. Violation RP 2.1 + M: scheduling sets the time, CX/BD meets the parent.',
  '<b>Kết quả họp</b> ở <b>Công việc › Học thuật</b>: với HV (SOS) mặc định GĐCN, rồi CX, Head; với PH (vi phạm) ở <b>Ý thức & PH › Vi phạm</b>, mặc định CX, rồi GĐCN, Head. GĐCN / Head đổi được; ghi kết quả rồi bấm dấu tròn.': '<b>Meeting result</b>: with the student (SOS) in <b>Tasks › Academics</b>, it goes to the branch director, then CX, then the Head; with the parent (violation) in <b>Conduct & parents › Violations</b>, to CX, then the branch director, then the Head. The branch director or Head can reassign; record the result, then click the circle.',
  'Buổi CX hoặc Giám đốc chi nhánh gặp HV (SOS), hoặc gặp PH (vi phạm bậc RP 2.1 + M).': 'A meeting where CX or the branch director meets the student (SOS) or the parent (violation level RP 2.1 + M).',
  'Họp SOS: GĐCN gặp HV, ghi kết quả (không có thì CX, rồi Head); TVV báo gia đình không chờ họp; bạn đọc ở cột Kết quả.': 'SOS meeting: the branch director meets the student and records the result (none: CX, then the Head); the counsellor tells the family without waiting; read it in the Result column.',
  'Họp SOS: BPXL xếp lịch, GĐCN gặp HV, ghi kết quả (không có thì CX, rồi Head), TVV báo PH, không chờ nhau. HV chưa có TVV: Lead TVV báo, không có thì Head gán TVV.': 'SOS meeting: schedulers book, the branch director meets the student and records the result (none: CX, then the Head), the consultant tells the parents; none of them waits. Student without a consultant: the Lead consultant tells the parents, or the Head assigns a consultant.',
  'SOS: hẹn HV với GĐCN/CX, việc đến khi GVCN mở tuyến. Vi phạm có họp: hẹn PH với CX/GĐCN, việc đến khi xử lý xong.': 'SOS: book the student with the BD/CX; the task arrives when the core teacher opens the route. Violation with a meeting: book the parent with CX/BD; the task arrives once the violation is handled.',
} satisfies Record<string, Dich>;
