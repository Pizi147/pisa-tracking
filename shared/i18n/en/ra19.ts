/** PR-19 (rà toàn web 16/12): Test & điểm — tổng câu L/R cố định, dấu nháp, phạm vi dải. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA19 = {
  'Listening / Reading luôn {n} câu.': 'Listening / Reading always has {n} questions.',
  'Đã lưu nháp · thiếu {n} tiêu chí': 'Draft saved · {n} criteria missing',
  'Nháp: {n}/4 tiêu chí': 'Draft: {n}/4 criteria',
  'Còn ô điểm đang gõ — rời đi sẽ mất.': 'A score is still being typed — leaving will lose it.',
  '{phamVi}: đã lưu {n} bài · còn {m} bài khác của bạn ở lớp này': '{phamVi}: {n} saved · {m} more of yours in this class',
  'Lớp ngoài phạm vi của bạn': 'Class outside your access',
  'Toàn hệ thống:': 'All branches:',
  'Mọi chi nhánh:': 'All your branches:',
  '{n} lượt khác tuần đề xuất · giữ lịch đã xếp': '{n} rounds differ from the suggested week · scheduled weeks kept',
  '· {n} S chung quá hạn': '· {n} shared Speaking overdue',
} satisfies Record<string, Dich>;
