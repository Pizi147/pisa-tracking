/** Đợt 93 (N632, N635): Dịch mọi chữ của việc, sửa bình luận giữ bản cũ. */
import type { Dich } from '../en.ts';

export const EN_DOT93 = {
  'Bạn không xem được nội dung việc này.': 'You cannot view the content of this task.',
  'Bạn không xem được nội dung bước này.': 'You cannot view the content of this step.',
  'Bình luận này vừa được sửa ở nơi khác.': 'This comment was just edited elsewhere.',
  'Không còn bản cũ để hoàn tác.': 'There is no earlier version to undo to.',
  'Các lần sửa': 'Edits',
  'Chưa tải được các lần sửa.': 'Could not load the edits.',
  'Đã bỏ sửa': 'Edit discarded',
} satisfies Record<string, string | Dich>;
