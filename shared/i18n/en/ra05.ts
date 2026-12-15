/** PR-05 (rà toàn web 16/12): Chờ duyệt — lý do từ chối tối thiểu (N50 (6)), Yêu cầu của tôi có số, chuông / tuyến đúng người. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA05 = {
  'Lý do từ chối cần ít nhất {n} ký tự.': 'The decline reason needs at least {n} characters.',
  '{n} bị từ chối': '{n} declined',
} satisfies Record<string, Dich>;
