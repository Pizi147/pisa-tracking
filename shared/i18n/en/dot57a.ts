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
  '<b>Bỏ chốt</b> ở dòng HV tới khi chuyển lớp; chuyển ngay thì bấm <b>Hoàn tác</b> ngay sau đó.': '<b>Unconfirm</b> on the student’s row until the class move; after moving today, press <b>Undo</b> right away.',
  'Gõ nhận xét ở dòng HV (không bắt buộc), rời ô là lưu; nhiều HV thì tích rồi ghi <b>Nhận xét chung</b>.': 'Type your comment on the student’s row (optional); it saves when you leave the box. For several students, tick them and write an <b>Overall comment</b>.',
  '<b>⋯ › Cuối khoá…</b>: chọn Bước tiếp, Lớp mới, Tuần rồi bấm <b>Chốt</b> ở dòng HV. Tích HV cần chốt một lần rồi bấm <b>Chốt</b> ở hàng đầu; HV không tích thì vẫn Chưa chốt.': '<b>⋯ › End of course…</b>: pick the next step, new class and week, then press <b>Confirm</b> on the student’s row. Tick the students to confirm together, then press <b>Confirm</b> in the top row; unticked students stay Not set.',
  'Chưa đổi gì': 'Nothing changed',
} satisfies Record<string, Dich>;
