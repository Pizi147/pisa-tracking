/** TU-b — chữ còn dùng ở ô Người dạy, Kết quả PA Tutor và nhật ký (trang Tutor đã bỏ, N472). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_TUB = {
  'Không xoá được — thử lại.': 'Not deleted — try again.',
  'Không hoàn tác được — thử lại.': 'Not undone — try again.',
  'Sửa tutor': 'Edit tutor',
  'Thêm tutor': 'Add tutor',
  'Xoá tutor': 'Delete tutor',
  'Chỉ online': 'Online only',
  '{n} buổi': (b) => `${b.n} sessions`,
  'Tài liệu đúng hạn': 'Materials on time',
  'Ngừng hợp tác': 'Stopped working together',
  'Về tutor': 'About the tutor',
  'Bổ sung': 'Complete',
  'Buổi': 'Sessions',
  'Bỏ sửa': 'Discard edit',
  'đã sửa': 'edited',
  'Học viên · lớp': 'Student · class',
  'Lỗi': 'Error',
  'Dòng': 'Row',
  'Tải danh sách tutor': 'Upload tutor list',
  'Xem trước': 'Preview',
  'tutor': 'tutors',
  'Ghi nhận xét về tutor': 'Comment on a tutor',
} satisfies Record<string, Dich>;
