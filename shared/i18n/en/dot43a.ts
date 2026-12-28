import type { Dich } from '../en.ts';

/** Đợt 43a: đầu Hồ sơ HV. */
export const EN_DOT43A = {
  '{n} chờ xử lý': '{n} to handle',
  'Hành trình': 'Journey',
  'Chưa có mốc nào': 'No milestones yet',
  '{n} sự kiện': (x) => (Number(x.n) === 1 ? '1 event' : `${x.n} events`),
  'Sự kiện khác · {n}': 'Other events · {n}',
  'Bắt đầu lộ trình': 'Pathway started',
  'Còn chờ {ten}': 'Waiting on {ten}',
  '✓ Đã đủ': '✓ Complete',
  '✓ Đạt kỳ vọng': '✓ Met expectation',
  'Dưới kỳ vọng {x}': 'Below expected {x}',
  'Phiếu chuyển lớp': 'Class transfer sheet',
  'Học lớp mới từ': 'New class from',
  'Người quyết định': 'Decided by',
  'Không bàn giao': 'No handover',
  '{mon}: Chưa có GV → {gv}': '{mon}: No teacher yet → {gv}',
  'Các tab': 'Tabs',
  '<b>Hành trình</b>: các mốc theo từng MT, <b>Lớp đã học</b>; chỉ xem.': '<b>Journey</b>: milestones by MT, <b>Classes taken</b>; view only.',
  'Tab Hành trình': 'Journey tab',
  'Mỗi MT kèm việc xảy ra sau đó: SOS, vi phạm, chuyển lớp, đổi GV. Bấm một dòng để mở.': 'Each MT with what happened after it: SOS, violations, class transfers, teacher changes. Click a row to open it.',
  'SOS các đợt trước': 'Earlier SOS',
  'mở tab Ý thức - Vi phạm': 'open the Conduct - Violations tab',
} satisfies Record<string, Dich>;
