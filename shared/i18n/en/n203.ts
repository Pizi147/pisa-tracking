/** N203 (rà soát Công việc + Vi phạm, 10/12): lý do tại nút khoá · Ý thức theo lộ trình · lỗi tải thêm. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N203 = {
  'Lộ trình cũ — không tính': 'Earlier pathway — not counted',
  'Một vi phạm đã chọn thuộc lộ trình đã kết thúc — chỉ xem, không xử lý ở lộ trình mới.': 'A selected violation belongs to an ended pathway — view only, it is not handled in the new pathway.',
  'Đã có việc {loai} — mở việc đó để sửa': 'A {loai} task already exists — open it to edit',
  'Chỉ ghi bù được kỹ năng bạn dạy': 'You can only back-fill skills you teach',
  'Chỉ TVV / CX / Lead TVV, Head, GĐCN, Quản trị hoặc người được giao việc Bước tiếp chọn được.': 'Only a consultant / CX / Lead consultant, Head, branch director, Admin or the person assigned the Next step task can choose.',
  'Chỉ TVV / CX / Lead TVV, Head, GĐCN, Quản trị hoặc người được giao chọn được bước tiếp sau thi.': 'Only a consultant / CX / Lead consultant, Head, branch director, Admin or the assignee can choose the next step after the exam.',
  'Ngày thi không được trước ngày bắt đầu lộ trình.': 'The exam date cannot be before the pathway start date.',
  'Đã có kết quả — chỉ TVV / CX / Lead TVV, Head, GĐCN hoặc Quản trị gia hạn được.': 'A result is in — only a consultant / CX / Lead consultant, Head, branch director or Admin can extend.',
  'Đề xuất này sửa {truong} — gửi đề xuất mới cho thông tin khác': 'This request changes {truong} — send a new request for other fields',
  'Chưa tải được — bấm Xem thêm lại.': 'Could not load — click Show more again.',
  'Quá hạn > 30 ngày — tự đóng': 'Overdue > 30 days — closed automatically',
  'Dọn quá hạn > 30 ngày (10/12)': 'Overdue > 30 days cleanup (10 Dec)',
} satisfies Record<string, Dich>;
