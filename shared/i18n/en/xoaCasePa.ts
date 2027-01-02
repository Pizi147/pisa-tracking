/** XOA-CASE-PA (N37, chủ SP 05/11) — xoá Case / PA, gửi QL duyệt xoá (PA theo quy chế, Case hệ thống). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

const soNhieu = (n: unknown, mot: string, nhieu: string) => `${n} ${Number(n) === 1 ? mot : nhieu}`;

export const EN_XOA_CASE_PA = {
  'Xin xoá': 'Delete request',
  /* N636: xin xoá Case phải ghi lý do. */
  'Xin xoá Case': 'Case delete request',
  'Ví dụ: Trùng với Case đang chạy': 'e.g. Duplicate of a running case',
  'Cần ít nhất 3 chữ cái': 'At least 3 letters needed',
  'Ghi lý do xin xoá Case (ít nhất 3 chữ cái). Chưa thấy ô Lý do thì tải lại trang.': 'Enter a reason for deleting the case (at least 3 letters). If you do not see the Reason box, reload the page.',
  'Đã gửi Head duyệt xoá — đang chờ.': 'Already sent to the Head to approve deletion — waiting.',
  'Đã gửi Head duyệt xoá — đang chờ; muốn thôi thì Rút ở thẻ Chờ duyệt.': 'Already sent to the Head to approve deletion — waiting; to cancel, Withdraw on the approval card.',
  'Head đã duyệt đổi PA — nhờ Head Huỷ quyết định (Chờ duyệt › Đã xử lý · 30 ngày) rồi Hoàn tác.': 'The Head approved the action change — ask the Head to Undo the decision (Approvals › Handled · 30 days), then undo.',
  'Bạn không có quyền xoá Case này.': 'You do not have permission to delete this case.',
  'Bạn không có quyền xoá PA này.': 'You do not have permission to delete this action.',
  'Đã gửi Head duyệt xoá PA': 'Sent to Head to approve deleting the action',
  'Đã gửi Head duyệt xoá Case': 'Sent to Head to approve deleting the case',
  'Đang chờ Head duyệt xoá': 'Waiting for Head to approve deletion',
  /* VIEC-SAU-LOGIC: xoá MỘT kết quả PA (⋯ ở Lịch sử Case). */
  'Đã xoá kết quả PA': 'Action result deleted',
  'Xoá kết quả': 'Delete result',
  'Đã gửi Head duyệt xoá kết quả PA': 'Sent to Head to approve deleting the action result',
  'Thao tác khác · {ten}': 'More actions · {ten}',
  'Không tìm thấy kết quả PA.': 'Action result not found.',
  'Bạn không có quyền xoá kết quả PA này.': 'You do not have permission to delete this action result.',
  'Bạn không có quyền xoá Case này — nhờ người phụ trách Case hoặc Head.': 'You cannot delete this case — ask the case owner or the Head.',
  'Bạn không có quyền xoá PA này — nhờ người phụ trách Case hoặc Head.': 'You cannot delete this action — ask the case owner or the Head.',
  'Bạn không có quyền xoá kết quả PA này — nhờ người đã ghi hoặc Head.': 'You cannot delete this action result — ask the person who recorded it or the Head.',
  'Chỉ Head xoá được kết quả PA.': 'Only a Head can delete action results.',
  'Case đã chốt — Mở lại Case trước khi xoá kết quả gần nhất.': 'The case is complete — reopen it before deleting the latest result.',
  'Lần ghi này có Mini Test — dùng Sửa kết quả.': 'This entry has a Mini Test — use Edit result.',
  'PA đang chờ Head trả lời — rút thẻ Chờ duyệt trước khi xoá kết quả.': 'The action is waiting for a Head reply — withdraw the approval card before deleting the result.',
  'Chỉ Head hoặc người xoá được kết quả PA này mới khôi phục được.': 'Only a Head or someone who can delete this action result can restore it.',
  'PA đã có kết quả ghi sau — không khôi phục được kết quả cũ này.': 'The action has a newer result — this old result can no longer be restored.',
  'PA đã thay đổi sau khi xoá kết quả — không khôi phục được; ghi lại kết quả nếu cần.': 'The action changed after the result was deleted — it cannot be restored; record the result again if needed.',
  'Kết quả này đang chờ Head trả lời — rút thẻ Chờ duyệt trước khi xoá.': 'This result is waiting for a Head reply — withdraw the approval card before deleting.',
  'Kết quả chung của nhóm bổ trợ — dùng Sửa kết quả để đổi cả nhóm.': 'Shared result of a support group — use Edit result to change the whole group.',
  'Xoá Case và {n} PA': (b) => `Delete case and ${soNhieu(b.n, 'plan', 'plans')}`,
} satisfies Record<string, Dich>;
