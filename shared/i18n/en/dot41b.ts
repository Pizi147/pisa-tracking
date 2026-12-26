/** Đợt 41b (N479): GVCN chọn kỹ năng và bước SOS một lần. */
import type { Dich } from '../en.ts';

export const EN_DOT41B = {
  'Chờ GVCN chọn': 'Awaiting homeroom choice',
  'GV đang chọn': 'Teacher is choosing',
  'Kỹ năng cần PA': 'Skills needing a plan',
  'PA đang chạy': 'Plan running',
  'Case đang mở': 'Case open',
  'Lý do bỏ': 'Reason for skipping',
  'Còn thiếu lý do: {ds}': 'Reason missing: {ds}',
  'Lý do cần từ 3 ký tự: {ds}': 'Reason needs at least 3 characters: {ds}',
  'Gửi Head duyệt': 'Send to Head',
  'Đã mở tuyến': 'Route opened',
  'Đã mở tuyến, gửi Head duyệt phần bỏ': 'Route opened, skipped parts sent to Head',
  'Đã khôi phục {ten}': '{ten} restored',
  'Khôi phục {ten}': 'Restore {ten}',
  'Tiếp · {kn} ›': 'Next · {kn} ›',
  'GV đã chọn xong PA · {ten}': 'Teachers have chosen all plans · {ten}',
} satisfies Record<string, Dich>;
