/** PR-12 (rà toàn web 16/12): đổi mốc / lịch Test — Hoàn tác Tuần bắt đầu, A7 khai giảng FT, xem trước bài về tuần đã qua. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_PR12_DOI_MOC = {
  'Tuần bắt đầu LT': 'LT start week',
  'Đã đổi Tuần bắt đầu LT': 'LT start week changed',
  'Đã đổi Số lượng MT': 'Number of MTs changed',
  'Đã đổi Tuần bắt đầu LT, dời {ds}': 'LT start week changed, {ds} moved',
  'Dời MT theo Tuần bắt đầu LT': 'MTs moved with LT start week',
  'Dời MT theo?': 'Move MTs too?',
  'Dời MT theo': 'Move MTs too',
  'Không dời': 'Keep MTs',
  'MT sẽ dời': 'MTs to move',
  'Đang xếp': 'Current',
  'Dời sang': 'Moves to',
  'Đã lưu {ten} · {n} HV dời lịch MT': 'Saved {ten} · {n} students had MT moved',
  '{n} bài sẽ về tuần đã qua': '{n} tests will move to a past week',
} satisfies Record<string, Dich>;
