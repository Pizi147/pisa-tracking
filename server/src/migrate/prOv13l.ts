/**
 * OV-13l (chủ SP 15/10): HẠN BÀN GIAO mọi lệnh = muộn hơn của (ngày ra lệnh + 7 ngày, tính cả ngày ra lệnh) và mốc cũ; GVBM = GVCN.
 * Lệnh đang chờ (`cho`), có phiếu (hạn khác NULL), GVCN chưa xác nhận → tính lại, KHÔNG BAO GIỜ sớm hơn hạn cũ (lấy muộn nhất của hạn GVBM cũ,
 * hạn GVCN cũ và mốc 7 ngày). Đã đúng → không đổi: chạy lại không đổi gì. Turso: một câu UPDATE, không tham số đặt tên.
 */
/* S3 XM-1 (PTA 09/12, L33): hạn bàn giao = muộn hơn (Chủ nhật tuần ra lệnh, ngày ra lệnh + 3) — THAY mốc 7 ngày. Bước này đã chạy trên DB thật
 * (deploy 12/11); tính lại theo 7 ngày nữa sẽ dời hạn mọi lệnh mới ở mỗi lần migrate → giữ tên bước, không đổi gì. */
export function migratePrOv13l(_conn: any, _applied: string[]) {}
