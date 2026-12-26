/** Đợt 54 (N517 ②): xin Kết thúc Case, Head duyệt. */
import type { Dich } from '../en.ts';

export const EN_DOT54 = {
  'Còn {n} PA đang chạy, cần Head duyệt': '{n} PA still running, needs Head approval',
  'Xin kết thúc Case': 'Ask to end Case',
  'Lưu, xin kết thúc Case': 'Save and ask to end Case',
  'Chờ Head duyệt kết thúc Case': 'Awaiting Head to end Case',
  'Case đang chờ Head duyệt kết thúc.': 'This Case is already awaiting the Head to end it.',
  'Case đã được mở lại, không cần huỷ quyết định.': 'The Case has been reopened, so there is no decision to undo.',
  'Giáo viên hoàn tác kết quả': 'Teacher undid the result',
  '{nguoiXin} ({ngay}) · Kết quả: {x}': '{nguoiXin} ({ngay}) · Result: {x}',
  'Kết luận: “{x}”': 'Conclusion: “{x}”',
  '{n} PA đang chạy sẽ dừng, Case hoàn thành': '{n} running PA will stop, Case completed',
  'Case hoàn thành': 'Case completed',
} satisfies Record<string, Dich>;
