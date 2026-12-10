/** N194 (chủ SP 10/12): Bình luận + Trả lời trong panel việc. Khoá = chữ Việt (web + câu lỗi máy chủ). */
import type { Dich } from '../en.ts';

export const EN_N194 = {
  'Bình luận': 'Comments',
  'Bình luận đã xoá': 'Comment deleted',
  'Viết bình luận': 'Write a comment',
  'Sửa bình luận': 'Edit comment',
  'Trả lời {ten}': 'Reply to {ten}',
  'Thao tác với bình luận': 'Comment actions',
  'Đóng ô trả lời (giữ nháp)': 'Close reply box (draft kept)',
  'Gửi': 'Send',
  'GV': 'Teacher',
  'Tài khoản đã xoá': 'Deleted account',
  'Đã lưu sửa bình luận': 'Comment edit saved',
  'Đã xoá bình luận': 'Comment deleted',
  'Chưa tải được bình luận.': 'Could not load comments.',
  'Chưa gửi được — chữ còn nguyên.': 'Not sent — your text is kept.',
  'Không lưu được — chữ còn nguyên.': 'Not saved — your text is kept.',
  'Chưa xoá được.': 'Could not delete.',
  'Bình luận trống — gõ nội dung rồi gửi.': 'Comment is empty — type something, then send.',
  'Loại việc không hợp lệ.': 'Invalid task type.',
  'Bình luận được trả lời không hợp lệ.': 'Invalid comment to reply to.',
  'Không thấy bình luận được trả lời.': 'The comment you replied to was not found.',
  'Bình luận này vừa bị xoá — chữ của bạn còn nguyên, gửi thành bình luận mới nếu cần.': 'This comment was just deleted — your text is kept; send it as a new comment if needed.',
  'Không thấy bình luận.': 'Comment not found.',
  'Chỉ người viết hoặc Quản trị xoá được bình luận này.': 'Only the author or a system admin can delete this comment.',
  'Chỉ người viết sửa được bình luận này.': 'Only the author can edit this comment.',
  'Bình luận này đã bị xoá.': 'This comment has been deleted.',
  /* N196 */
  'trả lời': 'replied to',
  '{n} trả lời': '{n} replies',
} satisfies Record<string, Dich>;
