/** Đợt 63c: xoá điểm có Hoàn tác, gợi ý nhận xét Task 1, Số buổi là số nguyên. */
import type { Dich } from '../en.ts';

export const EN_DOT63C = {
  'Đã bỏ điểm {mon}{ai}': 'Cleared {mon} score{ai}',
  'Đã bỏ điểm {mon}{ai} — {viec}': 'Cleared {mon} score{ai} — {viec}',
  'SOS về tạm': 'SOS is provisional again',
  'Ví dụ: Thiếu câu tổng quan, chưa so sánh số liệu': 'E.g. No overview sentence, figures not compared',
  'Nhập số nguyên': 'Enter a whole number',
} satisfies Record<string, Dich>;
