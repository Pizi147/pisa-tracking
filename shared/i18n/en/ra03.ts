/** PR-03 (rà toàn web 16/12): việc tay — đề nghị hạn trọn vòng (người giao Duyệt / Từ chối, chờ {người giao}), Đã xoá việc, Dừng việc của người giao. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_RA03 = {
  'Đã duyệt hạn {ngay}': 'Due date {ngay} approved',
  'Đã từ chối đề nghị hạn — {ten} nhận lý do': 'Due-date request declined — {ten} gets the reason',
  'người đề nghị': 'the requester',
  'chưa có hạn': 'no due date',
  'Đã gửi đề nghị — chờ {ten} duyệt': 'Request sent — waiting for {ten}',
  'Đã đề nghị hạn': 'Requested due date',
  'đề nghị hạn': 'requested due date',
  'chờ {ten} duyệt': 'waiting for {ten}',
  '(đang {han})': '(now {han})',
  'Lý do từ chối — {ten} nhận qua chuông': 'Reason for declining — {ten} gets it as a notification',
  '{ten} duyệt thì hạn đổi': 'The due date changes once {ten} approves',
  'Hạn đã đổi sau khi duyệt — sửa hạn trực tiếp ở việc.': 'The due date changed after approval — edit it directly on the task.',
  'Duyệt hạn loại việc này không huỷ được — sửa hạn trực tiếp ở việc.': 'This due-date approval cannot be undone — edit the due date directly on the task.',
  'Việc đã xoá — xem ở Đã xoá.': 'This task was deleted — see Deleted.',
  'Việc đã xoá': 'Deleted tasks',
  'việc khôi phục được': 'restorable tasks',
} satisfies Record<string, Dich>;
