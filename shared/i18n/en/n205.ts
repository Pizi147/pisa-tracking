/** N205 (rà soát ngoài sau #2857): gửi lại khi lần xử lý chưa tải · người khác vừa sửa vi phạm (409) · lô nhập HV gửi trước đã lưu. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N205 = {
  'Chưa tải được lần xử lý — bấm Thử lại': 'Could not load the action — click Retry',
  'Đang tải lần xử lý…': 'Loading the action…',
  ' · đã lưu': ' · saved',
  'Vừa có người sửa thành «{ten}» — chữ của bạn còn nguyên; bấm Gửi lại để ghi bản của bạn': 'Someone just changed it to «{ten}» — your text is kept; click Send back to save your version',
  'Vừa có người sửa thành «{ten}» — chữ của bạn còn nguyên; bấm Lưu lần nữa để ghi bản của bạn': 'Someone just changed it to «{ten}» — your text is kept; click Save again to save your version',
  'Vi phạm vừa được người khác sửa — xem bản mới rồi lưu lại.': 'Someone else just edited this violation — check the new version, then save again.',
  'Lô gửi trước đã được lưu — dữ liệu trong lưới đã khác lô đó. Kiểm lại lưới rồi bấm Thêm lần nữa.': 'The batch sent earlier was saved — the grid no longer matches it. Check the grid, then click Add again.',
  'Lô gửi trước đã lưu {n} học viên — kiểm lại lưới rồi bấm Thêm lần nữa.': 'The batch sent earlier saved {n} students — check the grid, then click Add again.',
  'Chưa tắt được trên máy này — thử lại.': 'Could not turn off on this device — try again.',
} satisfies Record<string, Dich>;
