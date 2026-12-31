/** U03 Hồ sơ lớp (audit 03/11, mockup `thiet-ke/audit-0311/u03-ho-so-lop.html`) — mở rộng dưới hàng em, tóm tắt kỹ năng. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_U03_HO_SO_LOP = {
  'Lượt mới nhất': 'Latest round',
  '{kn} của {ten} — mở tóm tắt': '{kn} of {ten} — open summary',
  'Điểm theo lượt': 'Scores by round',
  'Chưa có điểm.': 'No scores yet.',
  'Lượt tới': 'Next round',
  'Có Case · có PA': 'Case · has action',
  'Có Case': 'Has case',
  'phụ trách': 'owner',
  'Xem chi tiết': 'View details',
  'kỳ vọng {x}': 'expected {x}',
  'Case mở {tuan}': 'Case opened {tuan}',
  'đang chạy': 'running',
  'chưa bắt đầu': 'not started',
  'Chưa tải được chi tiết Case.': 'Could not load case details.',
  'Bảng vẫn dùng được.': 'The table still works.',
  'Lưu · kỹ năng tiếp ›': 'Save · next skill ›',
  'Điểm MT{n}': 'MT{n} score',
  /* PR-30: Đang SOS mở rộng một em. */
  'Chưa tải được điểm': 'Could not load scores',
  'Đang tải điểm': 'Loading scores',
  'Tiếp': 'Next',
} satisfies Record<string, Dich>;
