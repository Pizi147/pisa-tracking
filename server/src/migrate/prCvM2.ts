/**
 * CV-M2 (N100, kế hoạch 2026-12-01 mục 4): khối chữ "Kết quả / ghi chú" của việc có khối giao việc — một dòng mỗi (loai, ref_id), ghi dở được khi việc còn mở
 * ("chưa xong thì ghi dở vào Kết quả"); Hoàn thành dùng chữ này làm nội dung của luồng việc. Chạy lặp không đổi, khớp `schema.sql`, chỉ THÊM.
 */
const BANG = `CREATE TABLE IF NOT EXISTS viec_ket_qua (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, noi_dung TEXT NOT NULL, sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
)`;

export function migratePrCvM2(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'users'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_ket_qua'`).get()) return;
  conn.exec(BANG);
  applied.push('CV-M2: bảng viec_ket_qua (khối chữ Kết quả / ghi chú của việc).');
}
