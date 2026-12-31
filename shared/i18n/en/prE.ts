/** PR-E (N298, N300, N303, N295 ④): một panel lần xử lý · thêm vi phạm vào lần chưa hoàn tất · Khôi phục ở Lịch sử · badge Dự kiến. */
export const EN_PR_E = {
  'Đã thêm {n} mục vào {nhan}': (b: Record<string, any>) => `Added ${b.n} ${b.n === 1 ? 'item' : 'items'} to ${b.nhan}`,
  'Vi phạm khác': 'Other incidents',
  'Thêm · {n}': 'Add · {n}',
  'Thêm: {ten} {ngay}': 'Add: {ten} {ngay}',
  'Thêm vi phạm': 'Add incidents',
  'Đã bỏ "{ten}" khỏi lần xử lý': 'Removed "{ten}" from this action',
  'Bỏ khỏi lần xử lý: {ten}': 'Remove from this action: {ten}',
  '{x} từ chối {ngay}: “{lyDo}”': '{x} declined {ngay}: “{lyDo}”',
  '{x} đã duyệt {ngay}': '{x} approved {ngay}',
  'Trả lời trước {ngay}': 'Reply by {ngay}',
  'Chờ Head duyệt · gửi {ngay}: “{lyDo}”': 'Awaiting Head · sent {ngay}: “{lyDo}”',
  'Chờ Head duyệt đổi sang {nhan}': 'Awaiting Head to change to {nhan}',
  'Dự kiến {nhan}': 'Pending {nhan}',
  'Đã meeting': 'Met',
  'Khôi phục lần xử lý {nhan}': 'Restore action {nhan}',
};
