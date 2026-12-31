import type { Dich } from '../en.ts';

/** Đợt 76b (N581): người nghỉ, việc báo PH. */
export const EN_DOT76B = {
  'Báo BPXL, Admin': 'Notify Scheduler, Admin',
  'chưa có GV mới': 'no new teacher yet',
  'HV hết cấp bậc vi phạm': 'Student has no violation level',
  'Bậc đã sửa thành {bac}': 'Level changed to {bac}',
  /* N581 câu 20: câu Mô tả việc Trao đổi với PH kèm bậc vừa sửa (`cauBaoPh`). */
  '{ai} báo PH các vi phạm của con. Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents. Level changed to {moi}.',
  '{ai} báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.** Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents. **Reminder only, no report.** Level changed to {moi}.',
  '{ai} báo PH các vi phạm của con. Chỉ nhắc nhở, không report. Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents. Reminder only, no report. Level changed to {moi}.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: {bac}. Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents and this action: {bac}. Level changed to {moi}.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: {bac}, có meeting với CX. CVXL xếp lịch meeting. Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents and this action: {bac}, with a CX meeting. Scheduling books it. Level changed to {moi}.',
  '{ai} báo PH các vi phạm của con, xử lý lần này: meeting với CX. CVXL xếp lịch meeting. Bậc đã sửa thành {moi}.': '{ai} tells the parents about the incidents and this action: a CX meeting. Scheduling books it. Level changed to {moi}.',
  'Lựa chọn không hợp lệ — tải lại trang rồi thử lại.': 'Invalid choice — reload the page and try again.',
} satisfies Record<string, Dich>;
