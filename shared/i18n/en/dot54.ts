/** Đợt 54 (N517 ②): xin Chốt Case, Head duyệt. */
import type { Dich } from '../en.ts';

export const EN_DOT54 = {
  'Còn {n} PA đang chạy, cần Head duyệt': '{n} action still running, needs Head approval',
  'Xin chốt Case': 'Ask to close Case',
  'Lưu, xin chốt Case': 'Save and ask to close Case',
  'Chờ Head duyệt chốt Case': 'Awaiting Head to close Case',
  'Case đang chờ Head duyệt kết thúc.': 'This Case is already awaiting the Head to end it.',
  'Case đã được mở lại, không cần huỷ quyết định.': 'The Case has been reopened, so there is no decision to undo.',
  'Giáo viên hoàn tác kết quả': 'Teacher undid the result',
  '{nguoiXin} ({ngay}) · Kết quả: {x}': '{nguoiXin} ({ngay}) · Result: {x}',
  'Kết luận: “{x}”': 'Conclusion: “{x}”',
  '{n} PA đang chạy sẽ dừng, Case hoàn thành': '{n} running action will stop, Case completed',
  'Case hoàn thành': 'Case completed',
} satisfies Record<string, Dich>;
