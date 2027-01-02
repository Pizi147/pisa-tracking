/** N235 (chủ SP 16/12, mockup v40-c): chuông — số tin mới, 3 tab, đánh dấu. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N235 = {
  'Thiếu lựa chọn đánh dấu (co: true / false).': 'Missing bookmark choice (co: true / false).',
  'Tab thông báo không hợp lệ.': 'Invalid notification tab.',
  'Mốc thông báo không hợp lệ.': 'Invalid notification marker.',
  'Loại thông báo': 'Notification type',
  'Đã đánh dấu': 'Bookmarked',
  'Đánh dấu': 'Bookmark',
  'Bỏ đánh dấu': 'Remove bookmark',
  'Không lưu được đánh dấu — thử lại.': 'Could not save the bookmark — try again.',
  'Chưa đánh dấu tin nào': 'No bookmarked notifications',
  'nút đánh dấu': 'the bookmark button',
  'ở một tin để giữ lại xem sau. Tin đã đánh dấu không bị dọn.': 'on a notification to keep it for later. Bookmarked notifications are never cleared.',
} satisfies Record<string, Dich>;
