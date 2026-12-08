/**
 * N172 (chủ SP 08/12): lịch sử Báo cáo PH — CHỈ THÊM bảng `bao_cao_ph_ls` (+ chỉ mục đợt × em × phần), khớp `schema.sql`. Chạy lặp không làm gì; không đổi dữ liệu cũ.
 */
export const SQL_BCPH_LS = `CREATE TABLE bao_cao_ph_ls (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  student_id INTEGER NOT NULL REFERENCES students(id),
  phan TEXT NOT NULL,
  nguoi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL,
  kieu TEXT NOT NULL,
  truoc TEXT, sau TEXT
)`;

export function migratePrN172(conn: any, applied: string[]) {
  if (conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'bao_cao_ph_ls'").get()) return;
  conn.exec(SQL_BCPH_LS);
  conn.exec('CREATE INDEX IF NOT EXISTS idx_bcph_ls ON bao_cao_ph_ls(dot, student_id, phan)');
  applied.push('N172: thêm bảng bao_cao_ph_ls — lịch sử sửa Báo cáo PH (ai · lúc · trước → sau). Dữ liệu cũ giữ.');
}
