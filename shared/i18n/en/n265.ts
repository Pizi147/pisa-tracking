/** N265 (chủ SP 16/12): ô "Cả lớp" Tiến độ trên lớp không đè chữ người khác. */
import type { Dich } from '../en.ts';

export const EN_N265 = {
  '{nguoi} vừa sửa lúc {luc}': '{nguoi} just edited at {luc}',
  '{nguoi} vừa xoá lúc {luc}': '{nguoi} just deleted at {luc}',
  'Giữ của tôi': 'Keep mine',
  'Mốc bản sửa không hợp lệ.': 'Invalid edit version.',
  // PR-44b
  'Bạn vừa sửa lúc {luc}': 'You just edited at {luc}',
  'Bạn vừa xoá lúc {luc}': 'You just deleted at {luc}',
  'Hoàn tác không hợp lệ.': 'Invalid undo.',
  'Không còn gì để hoàn tác.': 'Nothing left to undo.',
  'Đã bỏ chữ của bạn': 'Your text was discarded',
} satisfies Record<string, Dich>;
