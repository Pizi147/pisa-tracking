/** Đợt 71e: hai người cùng sửa điểm và nhận xét, lưới Test. */
import type { Dich } from '../en.ts';

export const EN_DOT71E = {
  '{ten} vừa chấm {diem} lúc {luc} — vẫn ghi vắng?': '{ten} just graded {diem} at {luc} — still mark absent?',
  '{ten} đang chấm dở lúc {luc}: {diem} — ghi đè bằng điểm của bạn?': '{ten} has started grading at {luc}: {diem} — overwrite with your score?',
  '{ten} đang chấm dở lúc {luc}: {diem} — vẫn ghi vắng?': '{ten} has started grading at {luc}: {diem} — still mark absent?',
  'Ghi {ngay}': 'Recorded {ngay}',
  'Bản lúc mở không hợp lệ.': 'The version you opened is invalid.',
} satisfies Record<string, Dich>;
