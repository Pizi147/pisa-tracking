/** Q-RL2c (Pa): chữ mới — Hoàn tác / Mở lại "Kết thúc PA". */
import type { Dich } from '../en.ts';

export const EN_Q_RL2C_PA = {
  'Mở lại PA': 'Reopen action',
  'Đã mở lại PA': 'Action reopened',
  'Chỉ GV phụ trách PA, GVCN lớp HV đang học hoặc Head mở lại PA đã kết thúc.': 'Only the action\'s teacher, the core teacher of the student\'s current class or a Head can reopen an ended action.',
  'Case đã chốt — Mở lại Case trước khi mở lại PA.': 'Case is completed — reopen the Case before reopening the action.',
  'PA này không có lần Kết thúc PA nào để hoàn tác.': 'This action has no "End action" action to undo.',
} satisfies Record<string, Dich>;
