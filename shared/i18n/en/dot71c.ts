/** Đợt 71c, 71h: Duyệt, Yêu cầu của tôi, Tổng quan, chuông, trang lớp, hồ sơ HV. */
import type { Dich } from '../en.ts';

export const EN_DOT71C = {
  'HV của bạn đã đủ': 'All marked for your students',
  '✓ Không còn việc': '✓ No tasks left',
  '**Case {x}** đã đóng, HV tạm dừng': '**{x} Case** closed, student paused',
  '**Case {x}** vào Thùng rác, HV tạm dừng': '**{x} Case** moved to the Bin, student paused',
  '**{x}** · Sửa kết quả thi thật': '**{x}** · Exam result edited',
  '**Meeting với {x}** đã huỷ': '**Meeting with {x}** cancelled',
  'Mật khẩu mới chưa lưu, rời đi sẽ mất.': 'The new password is not saved and will be lost if you leave.',
  'Nhập họ và tên': 'Enter a full name',
  '"{x}" chưa đúng dạng email': '"{x}" is not a valid email',
} satisfies Record<string, Dich>;
