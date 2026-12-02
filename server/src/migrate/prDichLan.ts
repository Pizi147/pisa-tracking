/**
 * DICH-LAN (chủ SP 03/12): xoá bản nhớ dịch `ban_dich` lẫn chữ hệ khác (Ả Rập, Hán, Kirin…) — lần sau đọc thì dịch lại (đã có kiểm + gọi lại).
 * Không đổi PHIEN_BAN (không dịch lại toàn bộ). Đích chỉ vi / en nên mọi chữ ngoài Latin trong bản lưu đều là lỗi. Chạy lặp không làm gì.
 */
import { lanHeChu } from '../dich/dich.ts';

export function migratePrDichLan(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 AS c FROM sqlite_master WHERE type = 'table' AND name = 'ban_dich'").get()) return;
  const hong = (conn.prepare('SELECT khoa, ban_dich FROM ban_dich').all() as any[]).filter((r) => lanHeChu('', r.ban_dich)).map((r) => r.khoa);
  if (!hong.length) return;
  conn.prepare('DELETE FROM ban_dich WHERE khoa IN (SELECT value FROM json_each(?))').run(JSON.stringify(hong));
  applied.push(`DICH-LAN: xoá ${hong.length} bản dịch lẫn chữ hệ khác khỏi ban_dich (dịch lại khi mở).`);
}
