/** PR-05 (rà toàn web 16/12): Chờ duyệt — lý do từ chối tối thiểu (N50 (6)), Yêu cầu của tôi có số, chuông / tuyến đúng người. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA05 = {
  'Lý do từ chối cần ít nhất {n} ký tự.': 'The decline reason needs at least {n} characters.',
  '{n} bị từ chối': '{n} declined',
  'Quá thời gian Hoàn tác — nhờ Head "Huỷ quyết định" ở Chờ duyệt › Đã xử lý · 30 ngày.': 'Past the Undo window — ask the Head to "Cancel decision" in Approvals › Handled · 30 days.',
} satisfies Record<string, Dich>;
