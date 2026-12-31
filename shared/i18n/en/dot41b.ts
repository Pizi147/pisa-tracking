/** Đợt 41b (N479): GVCN chọn kỹ năng và bước SOS một lần. */
import type { Dich } from '../en.ts';

export const EN_DOT41B = {
  'Chờ GVCN chọn': 'Awaiting core teacher choice',
  'GV đang chọn': 'Teacher is choosing',
  'Kỹ năng cần PA': 'Skills needing an action',
  'PA đang chạy': 'Action running',
  'Lý do bỏ': 'Reason for skipping',
  'Còn thiếu lý do: {ds}': 'Reason missing: {ds}',
  'Lý do cần từ 3 ký tự: {ds}': 'Reason needs at least 3 characters: {ds}',
  'Gửi Head duyệt': 'Send to Head',
  'Đã mở tuyến': 'Route opened',
  'Đã mở tuyến, gửi Head duyệt phần bỏ': 'Route opened, skipped parts sent to Head',
  'Khôi phục {ten}': 'Restore {ten}',
  'Tiếp · {kn} ›': 'Next · {kn} ›',
  'Kỹ năng vừa đổi. Xem lại rồi mở tuyến.': 'The skills have just changed. Check them, then open the route.',
  'Gửi danh sách kỹ năng bị bỏ.': 'Send the list of skipped skills.',
  'Kỹ năng không bỏ được ở đây. Tải lại rồi chọn lại.': 'This skill cannot be skipped here. Reload and choose again.',
  'Một kỹ năng gửi hai lần. Tải lại.': 'A skill was sent twice. Reload.',
  'GV đã chọn xong PA · {ten}': 'Teachers have chosen all actions · {ten}',
} satisfies Record<string, Dich>;
