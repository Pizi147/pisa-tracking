/** ĐỢT 14 (N359, N360, N368 ④, N369) — lớp cũ / HV cũ, cảm xúc bình luận, ảnh đại diện, xem hồ sơ HV cùng chi nhánh. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_DOT14 = {
  'HV cũ': 'Former students',
  'sang {lop}': 'moved to {lop}',
  'Đồng ý': 'Agree', 'Thích': 'Love', 'Vui': 'Happy', 'Chúc mừng': 'Congrats', 'Cảm ơn': 'Thanks',
  '{ten}, {n} người': (b) => `${b.ten}, ${b.n} ${b.n === 1 ? 'person' : 'people'}`,
  '{ten} và {n} người khác': (b) => `${b.ten} and ${b.n} ${b.n === 1 ? 'other' : 'others'}`,
  'Thả cảm xúc': 'React', 'Chọn cảm xúc': 'Choose a reaction', 'Không lưu được cảm xúc.': 'Reaction not saved.',
  'Chỉ Head, GĐCN, Admin hoặc Quản trị đổi được người phụ trách việc này.': 'Only the Head, branch director, branch admin or a system admin can change who owns this task.',
  'Cảm xúc không hợp lệ.': 'Invalid reaction.', 'Thiếu bật / tắt cảm xúc.': 'Missing on / off value.',
  'Chưa chọn ảnh.': 'No photo selected.', 'Ảnh quá lớn: tối đa 300 KB.': 'Photo too large: 300 KB max.', 'Ảnh quá lớn: tối đa 15 MB.': 'Photo too large: 15 MB max.',
  'Chỉ nhận ảnh PNG, JPG, WebP.': 'Only PNG, JPG or WebP photos.', 'Không tìm thấy ảnh': 'Photo not found', 'Không mở được ảnh này.': 'Could not open this photo.',
  'Không có trong lớp của bạn': 'Not in your classes',
  'Đổi ảnh': 'Change photo', 'Bỏ ảnh': 'Remove photo', 'Đã đổi ảnh': 'Photo changed', 'Đã bỏ ảnh': 'Photo removed', 'Ảnh đại diện': 'Profile photo', 'Chọn ảnh đại diện': 'Choose a profile photo',
  'Chọn ảnh khác': 'Choose another', 'Phóng to': 'Zoom', 'Kéo hoặc dùng phím mũi tên để chỉnh ảnh': 'Drag or use the arrow keys to position the photo',
} satisfies Record<string, Dich>;
