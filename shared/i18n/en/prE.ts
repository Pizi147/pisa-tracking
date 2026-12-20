/** PR-E (N298, N300, N303, N295 ④): một panel lần xử lý · thêm vi phạm vào lần chưa hoàn tất · Khôi phục ở Lịch sử · badge Dự kiến. */
export const EN_PR_E = {
  'Đã thêm {n} mục vào {nhan}': (b: Record<string, any>) => `Added ${b.n} ${b.n === 1 ? 'item' : 'items'} to ${b.nhan}`,
  'Chưa vào lần xử lý nào': 'Not in any action yet',
  'Thêm vào lần này · {n}': 'Add to this action · {n}',
  'Thêm vào lần này: {ten} {ngay}': 'Add to this action: {ten} {ngay}',
  'Thêm vi phạm': 'Add violations',
  'Đã bỏ "{ten}" khỏi lần xử lý': 'Removed "{ten}" from this action',
  'Bỏ khỏi lần xử lý: {ten}': 'Remove from this action: {ten}',
  '{x} từ chối {ngay}: “{lyDo}”': '{x} declined {ngay}: “{lyDo}”',
  '{x} đã duyệt {ngay}': '{x} approved {ngay}',
  'Trả lời trước {ngay}': 'Reply by {ngay}',
  'Chờ Head duyệt · gửi {ngay}: “{lyDo}”': 'Awaiting Head · sent {ngay}: “{lyDo}”',
  'Chờ Head duyệt đổi sang {nhan}': 'Awaiting Head to change to {nhan}',
  'Dự kiến {nhan}': 'Pending {nhan}',
  'Đã họp': 'Met',
  'Khôi phục lần xử lý {nhan}': 'Restore action {nhan}',
};
