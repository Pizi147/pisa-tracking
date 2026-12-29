/**
 * N542 (chủ SP 29/12): việc phần mềm tự làm gọi là "hệ thống". Chữ ĐÃ LƯU trước Đợt 62 còn gọi là "máy": dữ liệu giữ nguyên, đọc ra màn thì đổi ở đây.
 * Chỉ đúng các câu phần mềm từng ghi, chữ người dùng gõ có "máy" không đụng tới.
 */
const CAU_CU = /máy(?= chốt · HV đã vào lớp| (?:thu hồi|rút) · GV không phản hồi| mở đủ bước · | chốt sau \d+ ngày\)| rút vì GV không phản hồi)|(?<=Khôi phục vi phạm )máy(?= rút)|(?<=Không dự thi — )máy(?= tự dời)/giu;
export const chuHeThong = <T extends string | null | undefined>(chu: T): T =>
  (chu ? chu.replace(CAU_CU, (m) => (m[0] === 'M' ? 'Hệ thống' : 'hệ thống')) : chu) as T;

/** Kết quả tự chốt Nhận thông tin ghi trước Đợt 62 — chỗ so nguyên chữ nhận cả câu này lẫn `LUAT_QUA_HAN.nhan_tin.tuChot.ketQua`. */
export const CHOT_NHAN_TIN_CU = 'Máy chốt · HV đã vào lớp';
