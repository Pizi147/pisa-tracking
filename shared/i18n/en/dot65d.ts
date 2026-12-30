/** Đợt 65d (N559): Lộ trình mới sang lớp khác giao việc GVCN lớp mới; Quay lại học nhiều HV một hộp. */
import type { Dich } from '../en.ts';

export const EN_DOT65D = {
  '{lt} (trước: {cu})': '{lt} (was {cu})',
  'KQ {x}': 'Result {x}',
  'Cả nhóm': 'Whole group',
  'Từng HV': 'Each student',
  'Theo cả nhóm': 'Same as group',
  'Lớp cũ của từng HV': 'Each student\'s previous class',
  'Đang hẹn {tuan}': 'Booked for {tuan}',
  'Quay lại học · {n} HV': 'Back to study · {n} students',
  'Đã hẹn {n} HV quay lại học': 'Booked {n} students to come back',
  'Chưa chọn lớp.': 'No class chosen.',
  'Lớp không còn nhận HV, chọn lại lớp.': 'This class no longer takes students. Choose another class.',
  'Target chưa điền hoặc chưa đúng.': 'Target is missing or not valid.',
  'Chuyển lớp ngay hôm nay': 'Moved class today',
} satisfies Record<string, Dich>;
