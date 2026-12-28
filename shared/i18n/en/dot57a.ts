/** Đợt 57a (N532): Kết quả đầu ra lớp thường, chốt ngay từng dòng, nhận xét lưu ngay. */
import type { Dich } from '../en.ts';

export const EN_DOT57A = {
  'Đã chốt · {ten}': 'Confirmed · {ten}',
  'Đã bỏ chốt · {ten}': 'Confirmation removed · {ten}',
  'Chốt · {ten}': 'Confirm · {ten}',
  'Bỏ chốt · {ten}': 'Remove confirmation · {ten}',
  'Sửa quyết định · {ten}': 'Edit decision · {ten}',
  'Bỏ chốt': 'Unconfirm',
  'Lý do bỏ chốt': 'Reason for unconfirming',
  'Chốt {n} HV': (b) => `Confirm ${b.n} ${Number(b.n) === 1 ? 'student' : 'students'}`,
  'Có người vừa sửa nhận xét này': 'Someone just changed this comment',
  /* `thieuDeChot` */
  'Chọn lớp mới': 'Choose the new class',
  'Chọn tuần xem lại': 'Choose the review week',
  'Chọn <b>Bước tiếp</b>, <b>Lớp mới</b>, <b>Tuần</b> rồi bấm <b>Chốt</b> ở dòng HV đó.': 'Pick <b>Next step</b>, <b>New class</b> and <b>Week</b>, then press <b>Confirm</b> on that student’s row.',
  'Nhiều HV: tích HV, chọn một lần ở hàng đầu rồi bấm <b>Chốt</b>; chưa chắc: <b>Lưu nháp</b>.': 'Several students: tick them, pick once in the top row, then press <b>Confirm</b>; not sure yet: <b>Save draft</b>.',
  '<b>Bỏ chốt</b> ở dòng HV tới khi chuyển lớp; chuyển ngay thì bấm <b>Hoàn tác</b> ngay sau đó.': '<b>Unconfirm</b> on the student’s row until the class move; after moving today, press <b>Undo</b> right away.',
  '<b>⋯ › Cuối khoá…</b>: chọn Bước tiếp, Lớp mới, Tuần từng HV rồi bấm <b>Chốt</b> ở dòng; nhiều HV thì tích rồi chốt một lần.': '<b>⋯ › End of course…</b>: pick the next step, new class and week per student, then press <b>Confirm</b> on the row; for several students, tick them and confirm once.',
  'Gõ nhận xét ở dòng HV (không bắt buộc), rời ô là lưu; nhiều HV thì tích rồi ghi <b>Nhận xét chung</b>.': 'Type your comment on the student’s row (optional); it saves when you leave the box. For several students, tick them and write an <b>Overall comment</b>.',
  'Chưa đổi gì': 'Nothing changed',
} satisfies Record<string, Dich>;
