/** Đợt 83a (N601): câu hỏi ghi vắng khi cả hai bài Writing vừa có điểm. */
import type { Dich } from '../en.ts';

export const EN_DOT83A = {
  '{ten} vừa chấm {ds} lúc {luc} — vẫn ghi vắng?': '{ten} just graded {ds} at {luc} — still mark absent?',
  '{ten} vừa chấm {ds}, {ten2} vừa chấm {ds2} — vẫn ghi vắng?': '{ten} just graded {ds}, {ten2} just graded {ds2} — still mark absent?',
} satisfies Record<string, Dich>;
