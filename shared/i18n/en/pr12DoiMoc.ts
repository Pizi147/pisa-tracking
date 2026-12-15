/** PR-12 (rà toàn web 16/12): đổi mốc / lịch Test — Hoàn tác Tuần bắt đầu, A7 khai giảng FT, xem trước bài về tuần đã qua. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_PR12_DOI_MOC = {
  'Đã đổi Tuần bắt đầu': 'Start week changed',
  'Đã lưu {ten} · {n} HV dời lịch MT': 'Saved {ten} · {n} students had MT moved',
  'HV bắt đầu từ tuần khai giảng cũ, chưa có điểm MT: lịch MT dời theo.': 'Students starting from the old opening week with no MT scores: their MT schedule moves with it.',
  '{n} bài sẽ về tuần đã qua': '{n} tests will move to a past week',
} satisfies Record<string, Dich>;
