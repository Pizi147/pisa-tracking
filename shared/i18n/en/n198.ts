/** N198 (NV báo, chủ SP 10/12): MT lộ trình FT đã kết thúc chỉ xem, trừ Head / Quản trị. Khoá = chữ Việt (web + câu lỗi máy chủ). */
import type { Dich } from '../en.ts';

export const EN_N198 = {
  'Lộ trình {lt} đã kết thúc': 'Pathway {lt} has ended',
  'Lộ trình {lt} đã kết thúc — chỉ Head hoặc Quản trị sửa được.': 'Pathway {lt} has ended — only Heads or Admins can edit.',
  'Sửa có ghi nhật ký.': 'Edits are logged.',
} satisfies Record<string, Dich>;
