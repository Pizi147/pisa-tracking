/** ĐỢT 14 (N359, N360, N368 ④, N369) — lớp cũ / HV cũ, cảm xúc bình luận, ảnh đại diện, xem hồ sơ HV cùng chi nhánh. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_DOT14 = {
  'HV cũ': 'Former students',
  'sang {lop}': 'moved to {lop}',
  'Đồng ý': 'Agree', 'Thích': 'Love', 'Vui': 'Happy', 'Chúc mừng': 'Congrats', 'Cảm ơn': 'Thanks',
  '{ten}, {n} người': (b) => `${b.ten}, ${b.n} ${b.n === 1 ? 'person' : 'people'}`,
  'Thả cảm xúc': 'React', 'Chọn cảm xúc': 'Choose a reaction', 'Chưa lưu được cảm xúc.': 'Reaction not saved.',
  'Cảm xúc không hợp lệ.': 'Invalid reaction.', 'Thiếu bật / tắt cảm xúc.': 'Missing on / off value.',
} satisfies Record<string, Dich>;
