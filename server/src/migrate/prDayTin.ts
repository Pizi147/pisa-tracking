/**
 * S5 PR 2 (L44): Web Push — CHỈ THÊM bảng `push_dang_ky` (mỗi trình duyệt một dòng), khớp `schema.sql`. Chạy lặp không làm gì.
 */
export const SQL_PUSH_DANG_KY = `CREATE TABLE push_dang_ky (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TEXT NOT NULL
)`;

export function migratePrDayTin(conn: any, applied: string[]) {
  if (conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'push_dang_ky'").get()) return;
  conn.exec(SQL_PUSH_DANG_KY);
  conn.exec('CREATE INDEX IF NOT EXISTS idx_push_dang_ky_user ON push_dang_ky(user_id)');
  applied.push('S5 PR 2: thêm bảng push_dang_ky — đăng ký nhận thông báo đẩy theo trình duyệt. Dữ liệu cũ giữ.');
}
