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
  'Cần giữ bài cuối {ten}.': 'Keep the last test, {ten}.',
  'Chương trình này cần bài {ten}.': 'This programme needs {ten}.',
  '{a} phải ở trước {b}.': '{a} must come before {b}.',
  'Không thêm được bài ở tuần {n}, đặt tuần khác.': 'A test cannot be added in week {n}. Choose another week.',
  'Tên bài lặp chỉ dùng cho Mốc Test lặp mỗi n tuần.': 'A repeating test name is only for tests that repeat every n weeks.',
  'Chương trình có sẵn giữ kiểu Mốc Test.': 'Built-in programmes keep their type of test schedule.',
  'Đổi kiểu Mốc Test chỉ áp cho lớp mở sau.': 'A new type of test schedule applies only to classes opened later.',
  'Đổi Môn áp cho mọi lớp, lưu riêng với ô khác.': 'Changing skills applies to every class. Save it separately.',
  'Chỉ người vừa lưu hoàn tác được.': 'Only the person who just saved can undo.',
  'Đã quá {n} phút, sửa trực tiếp ở bảng Chương trình.': 'More than {n} minutes have passed. Edit the Programmes table directly.',
  'Học viên đã có bài này rồi. Đổi tuần thay vì xếp mới.': 'This student already has this test. Change its week instead of adding a new one.',
  'Bài {ten} chưa làm': '{ten}: not yet taken',
} satisfies Record<string, Dich>;
