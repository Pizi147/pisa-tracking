/** ĐỢT 26 (N410): ghi vắng bằng dấu "-" — nút và hộp nói trước kết quả. */
import type { Dich } from '../en.ts';

export const EN_DOT26 = {
  'Vắng → {tuan}': 'Absent → {tuan}',
  'Vắng → huỷ bài': 'Absent → cancel test',
  'Dời {mon} sang {tuan}': 'Move {mon} to {tuan}',
  'Vắng lần 2: huỷ bài {mon}': '2nd absence: cancels {mon}',
  'Đã qua 2 tuần: huỷ bài {mon}': '2 weeks past: cancels {mon}',
  'Lớp đã kết thúc: huỷ bài {mon}': 'Class has ended: cancels {mon}',
  'Bỏ vắng, về {tuan}': 'Undo absence, back to {tuan}',
  'Vắng {x}, làm bài {tuan}. Gõ số câu đúng, hoặc "-" nếu HV lại không làm bài.': 'Absent {x}, sits {tuan}. Enter the correct count, or "-" if absent again.',
  'Vắng {x}, làm bài {tuan}. Gõ số câu đúng khi HV đã làm bài.': 'Absent {x}, sits {tuan}. Enter the correct count once the student has sat it.',
} satisfies Record<string, Dich>;
