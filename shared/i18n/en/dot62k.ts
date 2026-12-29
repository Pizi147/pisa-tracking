/** Đợt 62k (N547 ③): khối Đánh giá band điểm ở Chốt Case; mô tả PA do hệ thống tạo không còn số buổi. */
import type { Dich } from '../en.ts';

export const EN_DOT62K = {
  'Đánh giá band điểm': 'Band score assessment',
  'Cách ghi điểm': 'How to score',
  'Lớp thường chốt Case bằng nhận xét, không ghi điểm.': 'Normal classes close a Case with a comment, no score.',
  'Từng tiêu chí': 'By criterion',
  'Đánh giá sau Case': 'Assessment after the Case',
  '/ 40 câu': '/ 40 correct',
  'Số câu đúng trên 40': 'Correct answers out of 40',
  'Band từ 0 đến 9, bậc 0.5': 'Band 0 to 9, in steps of 0.5',
  'Số câu đúng từ 0 đến 40': 'Correct answers must be 0 to 40',
  '{ten}: số nguyên từ 0 đến 9': '{ten}: whole number from 0 to 9',
  'Tutor · tính vào buổi Free, có lương GV': 'Tutor · counted as Free sessions, teacher paid',
  'Bổ trợ · chung các môn trượt · đến Cuối khoá · trừ buổi Free': 'Extra class · shared by failed subjects · until end of course · uses Free sessions',
  'Bổ trợ · {tenMonNgan} · đến Cuối khoá · trừ buổi Free': 'Extra class · {tenMonNgan} · until end of course · uses Free sessions',
  'Bổ trợ miễn phí{x} · {tuan} tuần · Mini Test sau buổi cuối · không tính phí học viên, không tính lương giáo viên':
    'Free extra class{x} · {tuan} wk · Mini Test after the last session · no student fee, no teacher pay',
  'Bổ trợ miễn phí · trong tuần {tuan}': 'Free extra class · in {tuan}',
} satisfies Record<string, Dich>;
