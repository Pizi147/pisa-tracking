/**
 * N235 (chủ SP 16/12, PR-D): chuông — `users.chuong_xem_luc` (lần mở chuông gần nhất: số "(n)" = tin mới sau mốc này) +
 * `notifications.danh_dau` (1 = người nhận đánh dấu; tab "Đã đánh dấu"). Chỉ thêm cột; chạy lặp không đổi gì.
 */
export function migratePrN235(conn: any, applied: string[]): void {
  const cot = (bang: string) => (conn.prepare(`SELECT name FROM pragma_table_info('${bang}')`).all() as { name: string }[]).map((c) => c.name);
  const u = cot('users'), n = cot('notifications');
  const them: string[] = [];
  if (u.length && !u.includes('chuong_xem_luc')) { conn.exec('ALTER TABLE users ADD COLUMN chuong_xem_luc TEXT'); them.push('users.chuong_xem_luc'); }
  if (n.length && !n.includes('danh_dau')) { conn.exec('ALTER TABLE notifications ADD COLUMN danh_dau INTEGER NOT NULL DEFAULT 0'); them.push('notifications.danh_dau'); }
  if (them.length) applied.push(`N235: chuông — số tin mới từ lần mở chuông + đánh dấu tin (${them.join(', ')}).`);
}
