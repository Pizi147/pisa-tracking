import type { Dich } from '../en.ts';

/** Đợt 71h: trang Lớp, hồ sơ HV. */
export const EN_DOT71H = {
  'Rời sớm': 'Left early',
  'chưa có tên': 'no title yet',
  'đã chuyển lớp': 'moved to another class',
  '{n} HV đã chuyển lớp': '{n} students moved to another class',
  'HV rời lớp {lop} từ {tuan}, chỉ ghi được tới tuần đó.': 'The student left class {lop} in {tuan}. You can only add entries up to that week.',
  '{ten} vừa đổi Kỳ vọng lúc {luc}: {kq} — ghi đè bằng kết luận của bạn?': '{ten} changed the outcome at {luc}: {kq}. Replace it with yours?',
  'Giữ bản đó': 'Keep theirs',
} satisfies Record<string, Dich>;
