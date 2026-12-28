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
} satisfies Record<string, Dich>;
