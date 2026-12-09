/**
 * S12 TIEN-DO-LOP: bảng `tien_do_lop` (ô chữ của LỚP mỗi kỹ năng × tuần — Tiến độ trên lớp ở hồ sơ lớp) + chỉ mục `bai_tren_lop(class_id, tuan)`
 * (cách xem đọc bài cả lớp một tuần). CHỈ CẤU TRÚC — cùng định nghĩa trong `schema.sql`. Chạy lại không làm gì.
 */
export function migratePrTienDoLop(conn: any, applied: string[]) {
  const co = (ten: string) => !!conn.prepare("SELECT 1 AS c FROM sqlite_master WHERE name = ?").get(ten);
  if (!co('tien_do_lop')) {
    conn.exec(`CREATE TABLE tien_do_lop (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  tuan TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT,
  UNIQUE (class_id, skill, tuan)
)`);
    applied.push('TIEN-DO-LOP: bảng tien_do_lop (Tiến độ trên lớp của lớp).');
  }
  if (co('bai_tren_lop') && !co('idx_bai_tren_lop_lop')) {
    conn.exec('CREATE INDEX idx_bai_tren_lop_lop ON bai_tren_lop(class_id, tuan)');
    applied.push('TIEN-DO-LOP: chỉ mục bai_tren_lop(class_id, tuan).');
  }
}
