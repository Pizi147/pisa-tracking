/**
 * N206 (chủ SP 11/12, N219 A5) — một lần theo dữ liệu, chạy lặp không đổi gì.
 * Q1: bỏ thẻ "Báo Head" (`bao_len_*`) — thẻ đang chờ đóng `tu_dong` có lý do (không xoá: còn ở Đã xử lý). Head xem quá hạn ở Tổng quan.
 */
import { mocNghiepVu } from '../duyet/yeuCau.ts';

export const LY_DO_BO_BAO_HEAD = 'Bỏ thẻ Báo Head (N206) — Head xem quá hạn ở Tổng quan';

export function migratePrN206(conn: any, applied: string[]): void {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'yeu_cau_duyet'").get()) return;
  const n = conn.prepare(
    `UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = ?, xu_ly_luc = ? WHERE loai LIKE 'bao\\_len\\_%' ESCAPE '\\' AND trang_thai = 'cho'`,
  ).run(LY_DO_BO_BAO_HEAD, mocNghiepVu()).changes as number;
  if (n) applied.push(`N206 Q1: ${n} thẻ Báo Head đang chờ đã đóng (bỏ thẻ — Head xem quá hạn ở Tổng quan).`);
}
