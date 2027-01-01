/** OV-12e — chữ MỚI của hệ panel v3 (chân trạng thái lưu, panel số liệu mở rộng dòng, Quyết định 3 nút). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

const soIt = (n: unknown, mot: string) => (Number(n) === 1 ? mot : `${mot}s`);
export const EN_OV12E = {
  'Danh sách': 'List',
  'Đã xác nhận': 'Confirmed',
  'Đã xác nhận PA · {ten}': 'Action confirmed · {ten}',
  'Xem hồ sơ': 'View profile',
  'Mở trang': 'Open page',
  'quá hạn lên đầu': 'overdue first',
  'Người dạy': 'Teacher',
  'Kỳ này chạm mốc quy chế{moc} — lưu là PA kết thúc.': 'This period reaches the required milestone{moc} — saving ends the action.',
  'Buổi {n}': 'Session {n}',
  'Tutor': 'Tutor',   // tên PA (panel một em, Đang SOS, hồ sơ lớp) VÀ nhãn ô Ghi kết quả — giữ "Tutor" (luật thuật ngữ 3)
  'Ghi kết quả cuối': 'Record final result',
  'Bắt đầu': 'Start',
  'Người': 'By',
  'Lần trước': 'Last time',
  'Bậc tiếp theo': 'Next level',
  'Xác nhận meeting': 'Confirm meeting',
  'Kết quả kỳ trước': 'Previous result',
  'Ghi {viec}': 'Record {viec}',
  'Đang sửa dở — quay lại sẽ mất phần chưa lưu. Vẫn quay lại?': 'You have unsaved changes — going back loses them. Go back anyway?',
  'PA đã kết thúc': 'Action ended',
  'Cũ hơn · Đã ghi nhận ({n})': 'Older · Acknowledged ({n})',
  'Duyệt đề xuất ngoài thang không đổi bậc — bậc kế vẫn là {bac}.': 'Approving an off-scale proposal does not change the level — next level stays {bac}.',
  '{n} vi phạm đưa vào': (b) => `${b.n} ${soIt(b.n, 'incident')} included`,
  '{n} vi phạm': (b) => `${b.n} ${soIt(b.n, 'incident')}`,
  /* Hotfix 15/10 */
  'Trang gặp lỗi khi hiển thị.': 'This page failed to display.',
  'Mã lỗi: {ma}': 'Error code: {ma}',
  'Bỏ nội dung đang gõ?': 'Discard what you typed?',
  'Hệ thống đóng — Case mới tạo khi chốt lượt': 'Closed by system — a new Case is created when the round is finalised',
  'Hệ thống đóng — Overall đã đạt': 'Closed by system — Overall met',
  /* OV-13a */
  'đã đạt kỳ vọng · {tuan}': 'expectation met · {tuan}',
  'đã đạt kỳ vọng': 'expectation met',
  'Kết thúc PA này?': 'End this action?',
  'Ít nhất {n} ký tự': 'At least {n} characters',
  'Ghi lý do kết thúc PA, ít nhất {n} ký tự.': 'Give a reason for ending the action, at least {n} characters.',
  'Chỉ GV phụ trách PA, GVCN lớp HV đang học hoặc Head kết thúc sớm PA theo quy chế.': 'Only the action\'s teacher, the core teacher of the student\'s current class or a Head can end a rule-based action early.',
  'Chỉ PA theo quy chế có "Kết thúc PA" ở đây — PA khác kết thúc khi ghi Kết quả.': 'Only rule-based actions have "End action" here — other actions end when you record a result.',
  'Case đã chốt — không còn PA để kết thúc.': 'The case is complete — no action left to end.',
  'PA theo quy chế chưa được xác nhận — chưa chạy thì chưa có gì để kết thúc.': 'This rule-based action has not been confirmed — it is not running, so there is nothing to end.',
  'Lý do tối đa 500 ký tự.': 'Reason: 500 characters at most.',
  'Case tạm — lượt Mock Test chưa chốt SOS. Lượt chốt rồi mới thêm PA.': 'Provisional case — the Mock Test round has not been finalised for SOS. Add an action once the round is final.',
  'PA theo quy chế — không thay, không kết thúc sớm. GVCN / Head: "Kết thúc sớm…" ở thẻ PA, kèm lý do.': 'Rule-based action — cannot be replaced or ended early. Core teacher / Head: "End early…" on the action card, with a reason.',
  /* OV-13i: Sửa thông tin cả lớp — TVV / CX đổi Target, không sửa Tuần bắt đầu. */
  'Chỉ Head, Admin, TVV hoặc CX đổi Target': 'Only a Head, Admin, Consultant or CX can change the Target',
  'Chỉ Head, Admin, TVV hoặc CX đổi được Target.': 'Only a Head, Admin, Consultant or CX can change the Target.',
} satisfies Record<string, Dich>;
