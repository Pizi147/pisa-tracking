/** ĐỢT 24a — hộp Đổi người của Báo cáo PH ghi các phần đổi theo (máy chủ ghép sẵn, web dịch theo mẫu). */
import type { Dich } from '../en.ts';

export const EN_DOT24A = {
  'Viết Báo cáo PH · {phan}': (b) => `Write the parent report · ${String(b.phan).replace(/^Chung\b/, 'General')}`,
} satisfies Record<string, Dich>;
