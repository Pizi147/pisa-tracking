/** OV-13c — chữ MỚI của Xác nhận PA cùng lúc + Nhập điểm theo tuần thi (Công việc). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

const em = (n: unknown) => `${n} ${Number(n) === 1 ? 'student' : 'students'}`;

export const EN_OV13C = {
  'Xác nhận PA cùng lúc': 'Confirm PAs together',
  'Thử lại · {n} HV': (b) => `Retry · ${em(b.n)}`,
  'Đã xác nhận {n} HV': (b) => `Confirmed ${em(b.n)}`,
  'Nội dung / hướng dẫn': 'Content / guidance',
  'bỏ tick': 'unticked',
  'Nhập điểm · {tuan}': 'Enter scores · {tuan}',
  'Máy chủ đang bận, chưa lưu gì. Thử lại sau ít phút.': 'The server is busy, nothing was saved. Try again in a few minutes.',
} satisfies Record<string, Dich>;
