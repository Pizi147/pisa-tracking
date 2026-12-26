/** ĐỢT 40a-1 (N484, N494) — trang Test: khối Thiếu điểm, cột Còn lại; câu cảnh báo ghi vắng. */
import type { Dich } from '../en.ts';

export const EN_DOT40A1 = {
  'Speaking chưa ai nhận': 'Unclaimed Speaking',
  'Không tải được Thiếu điểm.': 'Could not load missing scores.',
  'Đã chấm đủ': 'All marked',
  'Mở {lop}, {tuan}: thiếu {n} bài': 'Open {lop}, {tuan}: {n} scores missing',
  'Tuần · Đợt': 'Week · Round',
  'Số bài': 'Scores',
  'Hạn gần nhất': 'Next due',
  'Chấm thiếu': 'Part marked',
  'Speaking tuần này': 'Speaking this week',
  'Còn {n} lớp': '{n} more classes',
  'Còn {n} GV': '{n} more teachers',
} satisfies Record<string, Dich>;
