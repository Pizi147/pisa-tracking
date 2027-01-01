/**
 * Đợt 86 (N609): các GET nhỏ luôn đi kèm một GET khác khi mở một việc. Mở cùng lúc thì web gửi chung một `GET /gop?d=…&d=…`
 * thay vì mỗi đường một lần chạy hàm Netlify. GET nặng (hồ sơ HV, Ý thức, việc của tôi) KHÔNG vào đây: phần chính của màn không chờ phần khác.
 */
const GET_NHO = [/^\/giao-viec\/\w+\/\d+$/, /^\/mgmt-tasks\/\d+$/, /^\/binh-luan\/\w+\/\d+$/, /^\/theo-doi-viec\/\w+\?khoa=[\w:-]+$/, /^\/attachments\?ownerType=\w+&ownerId=\d+$/];
export const GOP_TOI_DA = 6;
export const gopDuoc = (duong: string): boolean => GET_NHO.some((r) => r.test(duong));
/** Chỉ mã hoá `&` (đường không có ký tự nào khác phải mã hoá): số trong đường còn nguyên để máy chủ nhận khuôn trang (`nhoCau.ts`). */
export const duongGop = (ds: readonly string[]): string => `/gop?${ds.map((d) => `d=${d.replaceAll('&', '%26')}`).join('&')}`;
