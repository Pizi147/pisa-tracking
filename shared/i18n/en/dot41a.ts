/** Đợt 41a (N480, N484): bài quá 30 ngày chưa chấm. */
import type { Dich } from '../en.ts';

export const EN_DOT41A = {
  'chấm bù': 'late score added',
  'Quá 30 ngày': 'Over 30 days',
  'Bài quá 30 ngày': 'Tests over 30 days',
  'Không có bài nào quá 30 ngày': 'No tests over 30 days',
  'Đã lưu {mon}{ai} — chấm bù': 'Saved {mon}{ai} — late score',
} satisfies Record<string, Dich>;
