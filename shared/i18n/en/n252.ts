/** N252 (chủ SP 16/12): Kết quả chung cho nhóm Báo PH + chép nhận xét Bàn giao. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N252 = {
  'Không lưu được kết quả riêng — mở HV để xem': 'Own result not saved — open the student to check',
  'Người khác vừa sửa — mở HV để xem': 'Someone just edited — open the student to check',
  'Ghi kết quả chung': 'Write shared result',
  'Kết quả chung': 'Shared result',
  'Ngày gọi · kết quả chung': 'Call date · shared result',
  'Hoàn thành {n} HV': 'Complete {n} students',
  '{a}/{b} HV đã chọn': '{a}/{b} students selected',
  '{n} HV chưa mở lại được — mở HV đó để mở lại.': '{n} students not reopened — open that student to reopen.',
  'Đã báo PH · {n} HV': 'Parents informed · {n} students',
  'có thêm nội dung — ghi riêng': 'more topics — write separately',
  'Riêng': 'Own',
  'Đưa vào Hoàn thành chung': 'Add to shared completion',
  'Dùng cho {n} HV chưa ghi': 'Use for {n} students without one',
  'Đã chép nhận xét · {n} HV': 'Comment copied · {n} students',
  '{n} HV chưa lưu được nhận xét — mở HV đó để ghi.': '{n} students not saved — open that student to write.',
} satisfies Record<string, Dich>;
