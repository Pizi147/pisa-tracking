/** ĐỢT 18c (N384, N386) — hộp hỏi khi lần xử lý vi phạm còn dở, tin sau khi ghi. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_DOT18C = {
  'Đưa vào lần xử lý đang có?': 'Add to the current action?', 'Cần tạo lần xử lý mới': 'A new action is needed',
  'Đưa vào lần đang có': 'Add to current action', 'Tạo lần mới': 'Create new action',
  'Mở lần {ten}': 'Open action {ten}', 'Mở lần': 'Open action',
  'Đang có {n}': '{n} so far', 'Đã đủ {n}': 'Full, {n}', 'Chọn {n}/{m}': '{n}/{m} selected', 'Thêm {n}, thành {tong}/{m}': 'Adding {n}, makes {tong}/{m}',
  'TVV chưa báo PH': 'parents not informed yet', 'TVV chưa báo PH, chờ meeting': 'parents not informed yet, meeting pending', 'chờ meeting': 'meeting pending',
  'Mất mạng, chưa đưa vào được.': 'Connection lost, not added yet.',
  'Đã ghi · vào {nhan}': 'Logged · added to {nhan}',
  '{cau} · {n} HV vào lần đang có': (b) => `${b.cau} · ${b.n} ${b.n === 1 ? 'student' : 'students'} added to a current action`,
} satisfies Record<string, Dich>;
