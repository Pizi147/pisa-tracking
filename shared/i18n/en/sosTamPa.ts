/** SOS-TAM-PA (chủ SP 11/11) — SOS tạm: GV ghi mô tả + PA trước khi chốt; "Chọn PA" khi PA của GV khác PA quy chế. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_SOS_TAM_PA = {
  'PA khác quy chế': 'Action other than rule-based',
  'Chọn PA': 'Choose action',
  'Chờ chọn PA': 'Awaiting action choice',
  'Chọn PA · {kn}': (b) => `Choose action · ${b.kn}`,
  'Theo PA quy chế': 'Use rule-based action',
  'Đã chọn PA quy chế': 'Rule-based action chosen',
  'PA của GV': 'Teacher’s action',
  'khác PA quy chế ({loai}). Chọn một:': (b) => `differs from the rule-based action (${b.loai}). Choose one:`,
  'Giữ PA của tôi': 'Keep my action',
  'chạy cùng PA của GV': 'runs alongside the teacher’s action',
  'Case đã đóng — không còn chọn PA được.': 'The case is closed — action can no longer be chosen.',
  'PA quy chế này không còn chờ chọn.': 'This rule-based action is no longer awaiting a choice.',
  'Đang chờ Head duyệt — Rút trước nếu muốn chọn lại.': 'Awaiting Head approval — withdraw first to choose again.',
  'Case không có PA của GV khác PA quy chế — Xác nhận PA quy chế.': 'The case has no teacher action different from the rule-based action — confirm the rule-based action.',
  'Đã gửi Head duyệt rồi.': 'Already sent to the Head.',
  'Case có PA của GV khác PA quy chế — mở "Chọn PA" cho HV này.': 'The case has a teacher action different from the rule-based action — open "Choose action" for this student.',
  'Giữ {gv} · quá {han:giu_pa_gv} chưa trả lời: chốt theo PA của bạn': (b) => `Keep ${b.gv} · no answer after {han:giu_pa_gv}: your action is kept`,
  'Chờ Head duyệt PA của GV': 'Awaiting Head · teacher’s action',
  'PA của GV vẫn chạy': 'teacher’s action still running',
  'quá {ngay} tự chốt theo GV': (b) => `after ${b.ngay} kept automatically`,
} satisfies Record<string, Dich>;
