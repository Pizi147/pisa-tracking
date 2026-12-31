/** Đợt 71h2: Ý thức: khôi phục lần xử lý, khai cấp bậc. */
import type { Dich } from '../en.ts';

export const EN_DOT71H2 = {
  'Vi phạm này đã ở lần {ten} ngày {ngay}. Thu hồi lần đó trước.': 'This incident is already in {ten} on {ngay}. Revoke that action first.',
  'Vi phạm này đã ở đề xuất {ten} ngày {ngay}. Rút đề xuất đó trước.': 'This incident is already in the {ten} proposal of {ngay}. Withdraw that proposal first.',
} satisfies Record<string, Dich>;
