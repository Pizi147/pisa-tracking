/** Đợt 83d: Huỷ hẹn kết thúc lớp (N602), phiếu Test tại chỗ (N603). */
import type { Dich } from '../en.ts';

export const EN_DOT83D = {
  'còn {n} HV chờ chuyển đi': (b) => `${b.n} ${b.n === 1 ? 'student' : 'students'} still to move`,
  'Đã huỷ hẹn kết thúc lớp': 'Scheduled class end cancelled',
  'Huỷ hẹn kết thúc lớp': 'Cancel scheduled class end',
  'Hẹn kết thúc': 'End scheduled',
  'Phiếu Test': 'Test sheet',
  'Lớp không có hẹn kết thúc.': 'This class has no scheduled end.',
} satisfies Record<string, Dich>;
