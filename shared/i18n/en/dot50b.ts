/** ĐỢT 50b (N505, N507, N510): bài Test tự đặt. */
import type { Dich } from '../en.ts';

export const EN_DOT50B = {
  '{ten} phải ở sau mọi bài khác.': '{ten} must come after every other test.',
  'Cần ít nhất một bài Test.': 'Add at least one test.',
  'Tối đa {n} bài Test.': 'At most {n} tests.',
  'Tên bài Test 1 đến {n} ký tự.': 'Test names are 1 to {n} characters.',
  'Tên bài Test bị trùng.': 'Two tests have the same name.',
  'Tuần của bài Test phải nằm trong 1–{n}.': 'Test weeks must be within 1–{n}.',
  'Hai bài Test không cùng một tuần.': 'Two tests cannot be in the same week.',
  'Đặt bài Test cần chương trình có Test và có số tuần.': 'Named tests need a programme with tests and a set number of weeks.',
  'Chưa đổi được bài Test của chương trình này.': 'The tests of this programme cannot be changed yet.',
  'Học viên đã có bài này rồi. Đổi tuần thay vì xếp mới.': 'This student already has this test. Change its week instead of adding a new one.',
  'Bài {ten} chưa làm': '{ten}: not yet taken',
} satisfies Record<string, Dich>;
