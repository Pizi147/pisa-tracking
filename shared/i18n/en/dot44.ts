/** ĐỢT 44: MT thêm (MT4.1) — hộp "+ MT", chấm mờ ở Hồ sơ HV, hàng nhỏ ở Kế hoạch Test. */
import type { Dich } from '../en.ts';

export const EN_DOT44 = {
  'Bỏ {dot}': 'Remove {dot}',
  'Thêm MT': 'Add MT',
  'Đã thêm {dot} · {tuan} · {ten}': 'Added {dot} · {tuan} · {ten}',
  'Không còn tuần trống trước MT kế': 'No free week before the next MT',
  'Cách {dot} một tuần': 'One week from {dot}',
  'MT{n} · MT thêm': 'MT{n} · extra MT',
  'Chỉ Fast Track có MT thêm.': 'Extra MTs are for Fast Track only.',
  'Đã đủ 9 MT thêm sau MT này.': 'This MT already has 9 extra MTs.',
  'Thi thêm giữa hai MT (Fast Track): <b>+ MT</b> › <b>MT4.1 · MT thêm</b>, hoặc <b>+ MT</b> ở thẻ Điểm của hồ sơ HV. Điểm MT thêm chỉ để xem: không có kỳ vọng, không vào SOS, không tạo Case.':
    'Extra test between two MTs (Fast Track): <b>+ Mock</b> › <b>MT4.1 · extra MT</b>, or <b>+ Mock</b> on the Scores card of the student profile. Extra MT scores are for viewing only: no expectation, no SOS, no Case.',
  'Dưới kỳ vọng (trừ MT thêm) → GV kỹ năng có Case.': 'Below expectation (extra MT excluded) → the skill teacher gets a Case.',
} satisfies Record<string, Dich>;
