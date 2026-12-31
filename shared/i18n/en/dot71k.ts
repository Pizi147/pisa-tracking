/** Đợt 71k: gỡ vai, xoá tài khoản: việc sang ai, hỏi trước khi lưu. */
import type { Dich } from '../en.ts';

export const EN_DOT71K = {
  'Đổi vai sẽ chuyển việc của người này: {hv} HV không còn TVV, {viec} việc, {n} Case / PA. Vẫn lưu?': 'Changing roles will hand over this person\'s work: {hv} students left without a consultant, {viec} tasks, {n} cases / actions. Save anyway?',
  '{n} HV không còn TVV': '{n} students left without a consultant',
  'Sau khi đổi vai': 'After the role change',
  'Đã lưu {xong}, chưa lưu {con}': 'Saved {xong}, not saved {con}',
  'vai': 'roles',
  'quyền': 'permissions',
  '{n} việc Trao đổi với PH': '{n} parent talk tasks',
  '{n} việc Trao đổi với PH của {ten} về bạn': '{n} parent talk tasks from {ten} are now yours',
  '{n} HV của {ten} cần gán TVV': '{n} students of {ten} need a consultant',
  'GV đã rút tình hình này, không cần báo PH nữa.': 'The teacher withdrew this update, so there is nothing to tell the parents.',
} satisfies Record<string, Dich>;
