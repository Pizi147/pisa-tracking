/** PR-70 (N278 ② ③, chủ SP 18/12): Head duyệt = xử lý xong, chỉ còn việc TVV — chữ nút "?" theo luồng mới. */
import type { Dich } from '../en.ts';

const so = (n: unknown, mot: string, nhieu: string) => `${n} ${Number(n) === 1 ? mot : nhieu}`;

export const EN_PR70 = {
  'TVV Trao đổi với PH.': 'The consultant makes the Parent call.',
  'Duyệt: xử lý xong, TVV trao đổi với PH; sửa bậc thì bậc tính lại.': 'Approve: the action is done and the consultant makes the Parent call; a level edit recalculates the level.',
  ' · {x} đã duyệt {ngay}': ' · {x} approved {ngay}',
  /* Bấm thử 19/12 (K6): không có tệp thì không ghi "0 tệp bằng chứng". */
  'Rút đề xuất · mất lần xử lý {nhan} ngày {ngay} · {length} vi phạm về chưa xử lý': (b) => `Withdraw proposal · removes ${b.nhan} of ${b.ngay} · ${so(b.length, 'incident', 'incidents')} back to open`,
  'Rút đề xuất · mất lần xử lý ngày {ngay} · vi phạm về chưa xử lý.': (b) => `Withdraw proposal · removes the action of ${b.ngay} · incidents go back to unhandled.`,
  'Đã rút · việc về đã xong': 'Withdrawn · the task is back to done',
} satisfies Record<string, Dich>;
