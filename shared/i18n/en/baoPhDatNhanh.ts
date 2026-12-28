/** Báo cáo PH: "Cả n tiêu chí" ở bài một HV, và nhãn "Đặt nhanh" ở lịch sử ô cũ (N536 đã bỏ hộp Đặt nhanh). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_BAO_PH_DAT_NHANH = {
  'Đặt nhanh': 'Quick fill',
  'Phần GV còn thiếu: chọn phần, chọn HV rồi viết (tự lưu khi rời ô); <b>Cả n tiêu chí</b> đặt một mức cho cả bài. Bấm lại mức đang chọn thì bỏ chọn. Đổi người viết: bấm tên trên thẻ phần (cả phần), hoặc bấm tên ở đầu bài của HV (chỉ HV đó). HV đổi lớp trong tháng: báo cáo tháng tự về GV dạy HV nhiều tuần hơn.': 'Parts a teacher left empty: pick the section, pick the student and write (saved on leaving); <b>All n criteria</b> sets one level for the whole report. Click the selected level again to clear it. Change the writer: click the name on the section card (whole section), or the name at the top of a student’s report (that student only). If a student changes class during the month, the monthly report goes to the teacher who taught the student for more weeks.',
  'Cả {n} tiêu chí': 'All {n} criteria',
  'Đã đặt cả {n} tiêu chí {muc} · {ten}': 'Set all {n} criteria to {muc} · {ten}',
} satisfies Record<string, Dich>;
