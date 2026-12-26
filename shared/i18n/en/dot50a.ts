/** ĐỢT 50a (N505, N507): chương trình không có Test, môn tự đặt. */
import type { Dich } from '../en.ts';

export const EN_DOT50A = {
  '{dau} {a}/{b} môn có điểm': '{dau} {a}/{b} subjects scored',
  'Test mới': 'New test',
  'Head xếp Test': 'Test scheduled by Head',
  'Không có Test': 'No tests',
  'HV đã có bài Test này, xếp ở cột Test mới.': 'This student already has this test. Schedule it in the New test column.',
  'Lớp không có Progress / Final Test, xếp ở cột Test mới.': 'This class has no Progress / Final Test. Use the New test column.',
  'Lớp không có Progress / Final Test.': 'This class has no Progress / Final Test.',
  'Lớp này không có bài Test đó.': 'This class does not have that test.',
  'Lớp không chia môn, chỉ có GVCN': 'This class has no separate subjects, homeroom teacher only',
  'Tên môn 1 đến 20 ký tự, không dùng dấu , | : ".': 'Subject name: 1 to 20 characters, without , | : ".',
  'Tên môn này không dùng được, đặt tên khác.': 'This subject name cannot be used. Choose another name.',
  'Báo cáo PH mỗi tháng chỉ có ở chương trình không có Test.': 'Monthly parent reports are only for programmes without tests.',
  'Bấm để mở bảng điểm.': 'Click to open the score table.',
  'Có vi phạm': 'Has violations',
  'Số câu đúng / tổng số câu từng môn.': 'Correct answers / total questions per subject.',
  'Không chia môn': 'No separate subjects',
  'Báo cáo PH hằng tháng': 'Monthly parent report',
  'Thêm “{ten}”': 'Add “{ten}”',
  'Môn chỉ chọn trong L · R · W · S · L+S · R+W.': 'Choose subjects from L · R · W · S · L+S · R+W only.',
  'Chương trình đã có lớp, chưa đổi được Mốc Test.': 'This programme already has classes, so test milestones cannot be changed yet.',
} satisfies Record<string, Dich>;
