/** Đợt 71n: dán bảng Thêm HV không có dòng tiêu đề. */
import type { Dich } from '../en.ts';

export const EN_DOT71N = {
  'Chưa chắc cột điểm. Đang đọc: {ds}': 'Score columns not certain. Reading: {ds}',
  'Chưa chắc cột điểm — kiểm từng dòng, hoặc dán lại kèm dòng tiêu đề.': 'Score columns not certain — check each row, or paste again with the header row.',
  'Đúng thứ tự cột': 'Column order is right',
  'Chưa chắc cột điểm. Chưa đọc được ô điểm nào.': 'Score columns not certain. No score cell could be read.',
  'Theo mẫu chung': 'Use the common template',
  'Đã đọc theo cột của lần dán trước: {ds}.': 'Read using the columns of the previous paste: {ds}.',
  'Đã thay {n} dòng': 'Replaced {n} rows',
  'Dự kiến thi {n}': 'Planned exam {n}',
  'Đã thi tới MT {n}': 'Sat up to MT {n}',
  'Số lượng MT {n}': 'No. of MTs {n}',
  'Tuần bắt đầu LT {n}': 'LT start week {n}',
  'Dòng {ds}': 'Rows {ds}',
} satisfies Record<string, Dich>;
