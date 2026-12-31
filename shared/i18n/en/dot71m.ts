/** Đợt 71m: Quản trị và Phân tích, hạn Mô tả / Xác nhận theo N480 ①. */
import type { Dich } from '../en.ts';

export const EN_DOT71M = {
  'Bỏ thì mất phần vừa sửa.': 'Discarding loses what you just changed.',
  'Không xem được tab này — đang mở {tab}': "You can't view that tab — showing {tab}",
  'gồm việc cũ': 'incl. older tasks',
  '{n} việc từ trước khoảng này': '{n} from before this period',
  '{hang:cn_4}; quá hạn: Head thấy ở Tổng quan.': '{hang:cn_4}; late: the Head sees it on Home.',
  '{hang:cn_4}, mọi mức SOS; quá hạn vẫn làm được.': '{hang:cn_4}, at every SOS level; you can still do it after.',
  'Cùng hạn Case: {hang:cn_4}.': 'Same as the Case: {hang:cn_4}.',
  '{han:xac_nhan_case}; SOS 3 hoặc gấp: {han:xac_nhan_case.ngayGap}.': '{han:xac_nhan_case}; SOS 3 or urgent: {han:xac_nhan_case.ngayGap}.',
  'Hạn Case: {hang:cn_4}.': 'Case deadline: {hang:cn_4}.',
  '{hang:cn_4}, tính từ ngày mở tuyến.': '{hang:cn_4}, counted from the day the route opens.',
  'Mọi mức SOS cùng một hạn.': 'Every SOS level has the same deadline.',
  'Progress Test lớp thường: Xác nhận Case cũng theo hạn này.': 'Regular-class Progress Test: Confirm Case has the same deadline.',
  'Hạn {han} · lưu xong bạn xác nhận PA': 'Due {han} · after saving you confirm the action',
  'Hạn {hang:cn_4} · lưu xong bạn xác nhận PA': 'Due {hang:cn_4} · after saving you confirm the action',
  'Hạn {han} · lưu xong PA Bổ trợ chạy · quá hạn báo Head': 'Due {han} · support action runs once saved · overdue alerts Head',
  'Hạn {hang:cn_4} · lưu xong PA Bổ trợ chạy · quá hạn báo Head': 'Due {hang:cn_4} · support action runs once saved · overdue alerts Head',
  'Case mỗi môn trượt · hạn Chủ nhật, tối thiểu 4 ngày': 'One Case per failed subject · due Sunday, at least 4 days',
} satisfies Record<string, Dich>;
