/**
 * N542 (chủ SP 29/12): việc phần mềm tự làm gọi là "hệ thống". Chữ ĐÃ LƯU trước Đợt 62 còn gọi là "máy": dữ liệu giữ nguyên, đọc ra màn thì đổi ở đây.
 * Chỉ đúng các câu phần mềm từng ghi, chữ người dùng gõ có "máy" không đụng tới.
 */
const CAU_CU = /máy(?= chốt · HV đã vào lớp| (?:thu hồi|rút) · GV không phản hồi| mở đủ bước · | chốt sau \d+ ngày\)| rút vì GV không phản hồi)|(?<=Khôi phục vi phạm )máy(?= rút)|(?<= — )máy(?= tự dời)/giu;
/**
 * N584 (chủ SP 31/12): một chữ "meeting". Tin và nhật ký ghi trước Đợt 76d còn "họp", thiếu "với HV": đổi lúc đọc, chỉ đúng nguyên một mẩu phần mềm từng ghi
 * (giữa " · " / " + "), chữ người gõ không đụng.
 */
const HOP_CU: [RegExp, string][] = [
  [/^Huỷ họp(?= · )/u, 'Huỷ meeting'],
  [/(?<=^|· |\+ )(Xếp lịch|Kết quả) họp(?= với (?:HV|PH)(?: · | \+ |$)| · | \+ |$)/gu, '$1 meeting'],
  [/^Họp(?= \d\d\/\d\d(?:\/\d\d)?(?: \d\d:\d\d)?(?: · |$))/u, 'Meeting'],
  [/(?<=^|· )BPXL(?= nhận thông tin(?: · |$))/gu, 'CVXL'],   // tên việc đã lưu (N592 ⑦): người làm là CVXL
  [/(?<=Trao đổi với PH · )Meeting CX\/GĐCN(?= · |$)/gu, 'Meeting CX/GĐCN với HV'],
  [/Meeting CX\/GĐCN \(sau Mock\)(?: · HV(?= · |$))?/gu, 'Meeting CX/GĐCN với HV (sau Mock)'],
];
export const chuHeThong = <T extends string | null | undefined>(chu: T): T =>
  (chu ? HOP_CU.reduce((a, [cu, moi]) => a.replace(cu, moi), chu.replace(CAU_CU, (m) => (m[0] === 'M' ? 'Hệ thống' : 'hệ thống'))) : chu) as T;

/** Kết quả tự chốt Nhận thông tin ghi trước Đợt 62 — chỗ so nguyên chữ nhận cả câu này lẫn `LUAT_QUA_HAN.nhan_tin.tuChot.ketQua`. */
export const CHOT_NHAN_TIN_CU = 'Máy chốt · HV đã vào lớp';
