/** N223 (chủ SP 15/12): Trao đổi với PH, việc một HV (N572: mỗi lần một việc). Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N223 = {
  'Lưu được kết quả rồi bấm Xong': 'Save the result, then press Done',
  'Tuyến ›': 'Trail ›',
  'Việc đã mở từ trước — đã tải lại': 'Task was already open — reloaded',
  'Việc đã xong từ trước — đã tải lại': 'Task was already done — reloaded',
  /* N280 ④ (chủ SP 19/12): chữ theo ô Hoàn thành chung. */
  'Hoàn thành · {ten}': 'Done · {ten}',
  'Bấm dòng <b>Trao đổi với PH</b>: ghi kết quả gọi, bấm dấu tròn <b>Chưa hoàn thành</b> trong panel.': 'Click a <b>Parent call</b> row: write the call result, then click the <b>Not done</b> circle in the panel.',
  'Ghi <b>Kết quả / ghi chú</b> (PH nói gì, hẹn gì).': 'Write the <b>Result / notes</b> (what the parent said, what was agreed).',
  'Gọi PH, ghi <b>Kết quả / ghi chú</b> (PH nói gì, hẹn gì).': 'Call the parent, write the <b>Result / notes</b> (what the parent said, what was agreed).',
  'Bấm dấu tròn <b>Chưa hoàn thành</b>.': 'Click the <b>Not done</b> circle.',
  'Bấm nhầm: <b>Hoàn tác</b>; bỏ nhầm: <b>Khôi phục</b>.': 'Clicked by mistake: <b>Undo</b>; dropped by mistake: <b>Restore</b>.',
  'Gọi PH, gõ <b>Kết quả / ghi chú</b>.': 'Call the parent, type the <b>Result / notes</b>.',
  'Dấu tròn còn ghi <b>Chưa hoàn thành</b> thì việc vẫn mở, giữ hạn.': 'While the circle shows <b>Not done</b> the task stays open and keeps its due date.',
  'Ghi lần gọi vào <b>Kết quả / ghi chú</b>, gọi lại trước hạn; cần thêm ngày: bấm ô <b>Hạn</b>.': 'Write the call in <b>Result / notes</b>, call again before the due date; need more days: click the <b>Due</b> box.',
  'Gõ <b>Nội dung</b>; <b>Hoàn thành</b>.': 'Type the <b>Content</b>; <b>Done</b>.',
  'Chưa gọi được: việc vẫn mở, giữ hạn. Đổi hạn: TVV, GVCN lớp HV, Head; không trần, không xin duyệt.': 'Could not call: the task stays open with its due date. Change the due date: consultant, core teacher, Head; no limit, no approval.',
  'Panel <b>Trao đổi với PH</b>: ghi <b>Kết quả / ghi chú</b>, bấm dấu tròn <b>Chưa hoàn thành</b>.': '<b>Parent call</b> panel: write <b>Result / notes</b>, click the <b>Not done</b> circle.',
  'Việc xong · Hoàn tác trên dải báo.': 'Task done · Undo on the notice bar.',
} satisfies Record<string, Dich>;
