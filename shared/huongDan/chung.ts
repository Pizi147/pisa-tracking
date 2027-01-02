/**
 * HD5 (17/12) — thẻ Công việc dùng chung mọi vai có màn Công việc: N226 việc tay (mọi vai giao việc, người làm Đề nghị hạn mới),
 * N235 chuông ba tab, N274 bộ lọc Trạng thái luôn có + Lưu trữ ›. Một nguồn: sửa ở đây, mọi vai đổi theo.
 */
import type { MucHd, ViecHd } from './kieu.ts';

const CV = '/cong-viec';

export const GIAO_VIEC: ViecHd = {
  id: 'giao-viec', ten: 'Giao việc', nhom: 'khac', tab: 'van-hanh',
  loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV, chi: { hd: 'cv-giao-viec', duong: CV, chu: 'Bấm <b>+ Task</b> để giao việc cho người khác hoặc cho mình.' } },
  buoc: ['Bấm <b>+ Task</b> (có menu thì chọn <b>Việc tuỳ chỉnh</b>), gõ <b>Tên việc</b>, chọn <b>Phụ trách</b> và <b>Hạn</b>.', 'Cần thì bật <b>Khẩn cấp</b>, thêm <b>+ Việc con</b>; chọn <b>Lặp lại</b> thì đặt lịch, ngày giờ <b>Bắt đầu</b> và hạn sau khi bắt đầu.', 'Bấm <b>Giao việc</b>; cần việc giống việc cũ thì mở việc đó, <b>⋯</b> › <b>Nhân bản</b>.'],
  xong: 'Người phụ trách thấy việc ở Công việc; bạn đổi hạn, người phụ trách ngay trong panel việc.',
  sai: 'Mở việc, sửa ngay ở ô; giao nhầm thì <b>Xoá việc</b> (có Hoàn tác). Việc lặp: sửa, tạm dừng ở mục <b>Việc lặp</b>.',
  tuKhac: ['giao việc', 'việc tay', 'lặp lại', 'việc lặp', 'tạm dừng lặp', 'việc con', 'nhân bản', 'assign', 'task', 'repeat', 'duplicate'],
};

export const VIEC_DUOC_GIAO: ViecHd = {
  id: 'viec-duoc-giao', ten: 'Làm việc được giao', nhom: 'khac', tab: 'van-hanh', viecWeb: ['mgmt'],
  loiChinh: { man: 'cong-viec', chu: 'Công việc › Vận hành', duong: CV },
  khiCo: 'Có người giao việc cho bạn bằng nút + Task.',
  buoc: ['Bấm dòng việc: panel mở bên phải, đọc <b>Mô tả</b>.', 'Làm xong bấm dấu tròn <b>Chưa hoàn thành</b>; cần thêm thời gian thì <b>Đề nghị hạn mới</b>.', 'Cần hỏi người giao: viết ở <b>Bình luận</b>.'],
  han: 'Do người giao đặt, ghi ở dòng việc.',
  sai: 'Bấm lại dấu tròn <b>Hoàn thành</b> để mở việc.',
  tuKhac: ['việc giao', 'việc được giao', 'đề nghị hạn', 'bình luận', 'task', 'comment'],
};

export const XEM_CHUONG: ViecHd = {
  id: 'xem-chuong', ten: 'Xem chuông thông báo', nhom: 'khac',
  loiChinh: { chu: 'Chuông trên thanh trên' },
  buoc: ['Bấm chuông: tin mới ở trên, bấm tin mở đúng việc; số trên tab trình duyệt là tin chưa đọc.',
    'Tab <b>Tất cả</b> · <b>Đang theo dõi</b> (việc bạn theo dõi xong, dừng, quá hạn) · <b>Đã đánh dấu</b>.',
    'Giữ tin để xem lại: <b>Đánh dấu</b>; đọc xong: <b>Đã xem</b> hoặc <b>Đã xem hết</b>.'],
  tuKhac: ['thông báo', 'chuông', 'đánh dấu', 'notification', 'bell', 'bookmark'],
};

/** Lọc ở trang Công việc (N274): Trạng thái luôn có; Khẩn cấp, Lưu trữ › ở cột bên trái (N337). */
export const MUC_LOC_CV: MucHd = {
  id: 'cv-loc', ten: 'Lọc việc',
  buoc: ['Hàng lọc: ô tìm, <b>Mọi lớp</b>, <b>Trạng thái</b> (<b>Chưa xong</b> · <b>Đã xong</b> · <b>Tất cả</b>); đang mở việc thì gom vào <b>Lọc</b>.',
    'Cột bên trái: <b>Khẩn cấp</b> khi có việc khẩn; việc xong hơn 30 ngày ở <b>Lưu trữ ›</b>.',
    'Cột bên trái: mục <b>Đang theo dõi</b>, việc bạn giao cho người khác ở <b>Bạn giao</b>; việc lặp bạn tạo ở <b>Việc lặp</b>.'],
  chi: { hd: 'cv-pham-vi', duong: CV, chu: 'Lọc việc ở hàng này.' },
};
