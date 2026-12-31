/** Đợt 62b (N539): Case hết PA, khôi phục kết quả PA, thẻ "Bỏ n phần" duyệt từng phần. */
import type { Dich } from '../en.ts';

export const EN_DOT62B = {
  'Hết PA': 'No active action left',
  'Từng phần': 'Each item',
  'Đồng ý bỏ': 'Agreed to drop',
  'Đồng ý bỏ: {ten}': 'Agree to drop: {ten}',
  'Từ chối: {ten}': 'Decline: {ten}',
  'Hoàn tác: {ten}': 'Undo: {ten}',
  'Đồng ý cả {n}': 'Agree to all {n}',
  'Từ chối cả {n}': 'Decline all {n}',
  'Đã duyệt một phần': 'Partly approved',
  'Đồng ý: {x}': 'Agreed: {x}',
  'Từ chối {x}: {y}': 'Declined {x}: {y}',
  'Đồng ý một phần': 'Agreed to one item', 'Từ chối một phần': 'Declined one item', 'Hoàn tác một phần': 'Undid one item',
  'Đồng ý một phần yêu cầu': 'Agreed to one item of a request', 'Từ chối một phần yêu cầu': 'Declined one item of a request', 'Hoàn tác một phần đã duyệt': 'Undid one decided item',
  'Chọn một phần của yêu cầu.': 'Pick one item of the request.',
  'Yêu cầu này chỉ duyệt được cả thẻ.': 'This request can only be decided as a whole.',
  'Phần này vừa được xử lý. Tải lại rồi xem.': 'This item was just decided. Reload to see it.',
  'Đã xoá kết quả {ngay}': 'Result {ngay} deleted',
} satisfies Record<string, Dich>;
