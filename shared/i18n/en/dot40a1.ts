/** ĐỢT 40a-1 (N484, N494) — trang Test: khối Thiếu điểm, cột Còn lại; câu cảnh báo ghi vắng. */
import type { Dich } from '../en.ts';

export const EN_DOT40A1 = {
  'Speaking chưa ai nhận': 'Unclaimed Speaking',
  'Không tải được Thiếu điểm.': 'Could not load missing scores.',
  'Đã chấm đủ': 'All marked',
  'Xoá {mon} khỏi {dot}': 'Remove {mon} from {dot}',
  'Mở {lop}, {tuan}: thiếu {n} bài': 'Open {lop}, {tuan}: {n} scores missing',
  'Tuần · Đợt': 'Week · Round',
  'Số bài': 'Scores',
  'Hạn gần nhất': 'Next due',
  'Chấm thiếu': 'Part marked',
  'Speaking tuần này': 'Speaking this week',
  'Bạn · {n} bài': 'You · {n}',
  'GV khác · {n} bài': 'Other teachers · {n}',
  'Còn {n} bài': '{n} left',
  'còn {n} bài': '{n} left',
  'Còn {n} lớp': '{n} more classes',
  'Còn {n} GV': '{n} more teachers',
  /* cảnh báo khi dời vì vắng, dời lịch */
  '{dot} có kỹ năng ở tuần {tuan}. Kỹ năng của lượt sau không được xếp trước phần cuối của lượt trước.': '{dot} has a skill in {tuan}. A later round cannot be placed before the end of an earlier one.',
  '{dot} đã có kỹ năng ở tuần {tuan}. Kỹ năng của lượt trước không được xếp vượt qua lượt kế tiếp.': '{dot} already has a skill in {tuan}. An earlier round cannot be placed past the next one.',
  'Trùng tuần {tuan} với {dot} ({mon}). Hai lượt không làm bài cùng một tuần.': 'Same week ({tuan}) as {dot} ({mon}). Two rounds cannot share a week.',
  'Chỉ cách {dot} đúng một tuần.': 'Only one week from {dot}.',
  'Bạn không xem được bài còn thiếu của lớp này.': 'You cannot view missing scores for this class.',
  '{n} HV thiếu từ 2 MT': '{n} students missing 2+ MTs',
  '{n} HV thiếu từ 2 đợt': '{n} students missing 2+ rounds',
  'Họp': 'Meeting',
  /* hướng dẫn */
  'Chọn tháng để xem HV thi tháng đó.': 'Choose a month to see who sits an exam then.',
  'Lớp chủ nhiệm còn thiếu điểm nào': 'Missing scores in your homeroom class',
  'Xem lớp nào, GV nào còn thiếu điểm': 'See which classes and teachers have missing scores',
  'Bấm <b>Thiếu điểm</b> đầu trang <b>Test</b>: từng lớp hoặc từng GV.': 'Click <b>Missing scores</b> at the top of <b>Tests</b>: by class or by teacher.',
  'Bấm một dòng: mở đúng lớp, đúng tuần.': 'Click a row to open that class and week.',
  'Bài lớp bạn chủ nhiệm còn thiếu ở đây.': 'Missing scores in your homeroom class are here.',
  'Bài còn thiếu của chi nhánh ở đây.': 'Missing scores in the branch are here.',
} satisfies Record<string, Dich>;
