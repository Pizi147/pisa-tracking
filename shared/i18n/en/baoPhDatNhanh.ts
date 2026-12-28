/** BAO-PH-DAT-NHANH (chủ SP 15/11) — tab Báo cáo PH: nút + hộp "Đặt nhanh" (một mức cho mọi tiêu chí còn trống của một phần). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_BAO_PH_DAT_NHANH = {
  'Đặt nhanh': 'Quick fill',
  '<b>Đặt nhanh</b> (thanh trên bảng): chọn phần + mức → <b>Áp cho n ô trống</b> — chỉ điền ô trống, ô đã chấm giữ. Trong panel một HV: <b>Cả n tiêu chí</b> đặt mọi tiêu chí một mức rồi sửa lẻ. <b>Hoàn tác</b> ở thông báo.': '<b>Quick fill</b> (bar above the table): pick a section + level → <b>Apply to n empty cells</b> — only empty cells are filled, rated cells stay. In one student’s panel: <b>All n criteria</b> sets every criterion to one level, then fix the odd ones. <b>Undo</b> in the notice.',
  'Phần GV còn thiếu: chọn phần, chọn HV rồi viết (tự lưu khi rời ô), hoặc <b>Đặt nhanh</b> một mức cho mọi ô trống; một HV: <b>Cả n tiêu chí</b>. Đổi người viết: bấm tên trên thẻ phần (cả phần), hoặc bấm tên ở đầu bài của HV (chỉ HV đó). HV đổi lớp trong tháng: báo cáo tháng tự về GV dạy HV nhiều tuần hơn.': 'Parts a teacher left empty: pick the section, pick the student and write (saved on leaving), or <b>Quick set</b> one level for every empty cell; one student: <b>All n criteria</b>. Change the writer: click the name on the section card (whole section), or the name at the top of a student’s report (that student only). If a student changes class during the month, the monthly report goes to the teacher who taught the student for more weeks.',
  'Áp cho {n} ô trống': 'Apply to {n} empty cells',
  'Không còn ô trống': 'No empty cells',
  'ô trống': 'empty cells',
  'HV chưa đủ': 'students not complete',
  'Ô đã chấm giữ nguyên.': 'Cells already rated stay as they are.',
  '{n} HV còn thiếu {o} — viết từng HV sau': '{n} students still need the {o} — write them one by one',
  '{n} HV còn thiếu {o}': '{n} students still need the {o}',
  'Cả {n} tiêu chí': 'All {n} criteria',
  'Đã đặt cả {n} tiêu chí {muc} · {ten}': 'Set all {n} criteria to {muc} · {ten}',
  'Mọi HV đã có mức ở phần này.': 'Every student already has levels in this section.',
  'Chưa ô nào được lưu.': 'Nothing was saved.',
  'viết hộ': 'on behalf',
  'Đã đặt {muc} cho {n} ô': 'Set {muc} on {n} cells',
  '{n} ô vừa có người chấm — giữ nguyên': '{n} cells were just rated by someone else — kept',
  '{n} ô đã có người sửa — giữ nguyên': '{n} cells were changed since — kept',
  'Chưa đặt được: {ds}': 'Not set: {ds}',
  'Chưa có ô nào để đặt': 'No cells to fill',
  'Danh sách ô không hợp lệ': 'Invalid cell list',
  'Quá nhiều học viên một lần': 'Too many students at once',
} satisfies Record<string, Dich>;
