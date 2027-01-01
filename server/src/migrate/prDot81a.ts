/** Đợt 81a (N598, chạy lặp được): bảng `tong_cau_lop` = tổng số câu GV gõ cho cả lớp ở ô "Tổng số câu" của lưới lớp thường. Chỉ thêm bảng trống, không ghi dòng nào (y `schema.sql`). */
const BANG = `CREATE TABLE tong_cau_lop (
  class_id INTEGER NOT NULL REFERENCES classes(id),
  bai TEXT NOT NULL,
  skill TEXT NOT NULL,
  tong INTEGER NOT NULL,
  PRIMARY KEY (class_id, bai, skill)
)`;
export function migratePrDot81a(conn: any, applied: string[]): void {
  const co = (ten: string) => !!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(ten);
  if (co('tong_cau_lop') || !co('classes')) return;
  conn.exec(BANG);
  applied.push('Đợt 81a: bảng nhớ tổng số câu của lớp (tong_cau_lop).');
}
