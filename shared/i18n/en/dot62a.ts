import type { Dich } from '../en.ts';

/** Đợt 62a (N539 ① ⑳): nhãn nhật ký của lần quay lại đã hoàn tác, tin Case đóng vì Tạm dừng, bước Bàn giao đã thôi. */
export const EN_DOT62A = {
  'Đổi trạng thái học (đã hoàn tác)': 'Study status change (undone)',
  'Học lại (đã hoàn tác)': 'Rejoin (undone)',
  'Chuyển lớp (đã hoàn tác)': 'Class transfer (undone)',
  'HV nghỉ rồi quay lại': 'Student paused, then returned',
  'Đóng {n} Case': 'Close {n} Cases',
  'Case {ten} đã đóng · {hv} · HV Tạm dừng': 'Case {ten} closed · {hv} · Student paused',
} satisfies Record<string, Dich>;
