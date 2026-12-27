/**
 * Đợt 42d-1 (N496 ⑤): bảng `bai_chung` (bài của cả lớp mỗi kỹ năng × tuần: cột bài còn đó khi chưa HV nào có điểm) + `bai_tren_lop.bai_chung_id`, `khong_lam`.
 * CHỈ THÊM, khớp `schema.sql`. Dữ liệu cũ: nhóm cùng lớp, kỹ năng, tuần, tên, kiểu, thang có từ 2 HV → một bài chung; HV có hai dòng trùng thì gắn dòng id nhỏ.
 * Gom ĐÚNG MỘT LẦN, cùng bước thêm cột (bước là một giao dịch): bài riêng trùng tên tạo sau này không bị gom.
 */
export function migratePrDot42d(conn: any, applied: string[]): void {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('bai_tren_lop')`).all() as { name: string }[]).map((c) => c.name);
  if (!cot.length || cot.includes('bai_chung_id')) return;
  conn.exec(`CREATE TABLE bai_chung (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  tuan TEXT NOT NULL,
  ten TEXT NOT NULL,
  kieu TEXT NOT NULL CHECK (kieu IN ('diem', 'band', 'khong')),
  thang REAL,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT
);
CREATE INDEX idx_bai_chung_lop ON bai_chung(class_id, tuan);
ALTER TABLE bai_tren_lop ADD COLUMN bai_chung_id INTEGER REFERENCES bai_chung(id);
ALTER TABLE bai_tren_lop ADD COLUMN khong_lam INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX idx_bai_tren_lop_chung ON bai_tren_lop(bai_chung_id, student_id) WHERE bai_chung_id IS NOT NULL;`);
  const KIEU = `CASE WHEN diem IS NOT NULL THEN 'diem' WHEN band IS NOT NULL THEN 'band' ELSE 'khong' END`;
  /* Cột trần đi cùng MIN(id) = giá trị của đúng dòng id nhỏ nhất (SQLite). */
  conn.exec(`INSERT INTO bai_chung (class_id, skill, tuan, ten, kieu, thang, ghi_boi, ghi_luc)
    SELECT class_id, skill, tuan, ten_bai, kieu, thang, ghi_boi, ghi_luc FROM (
      SELECT MIN(id) AS dau, class_id, skill, tuan, ten_bai, ${KIEU} AS kieu, thang, ghi_boi, ghi_luc FROM bai_tren_lop WHERE ten_bai IS NOT NULL
      GROUP BY class_id, skill, tuan, ten_bai, ${KIEU}, thang HAVING COUNT(DISTINCT student_id) > 1) ORDER BY dau`);
  conn.exec(`UPDATE bai_tren_lop SET bai_chung_id = (SELECT c.id FROM bai_chung c WHERE c.class_id = bai_tren_lop.class_id AND c.skill = bai_tren_lop.skill
      AND c.tuan = bai_tren_lop.tuan AND c.ten = bai_tren_lop.ten_bai AND c.kieu = ${KIEU} AND c.thang IS bai_tren_lop.thang)
    WHERE id IN (SELECT MIN(id) FROM bai_tren_lop WHERE ten_bai IS NOT NULL GROUP BY class_id, skill, tuan, ten_bai, ${KIEU}, thang, student_id)`);
  const n = conn.prepare('SELECT (SELECT COUNT(*) FROM bai_chung) AS bai, (SELECT COUNT(*) FROM bai_tren_lop WHERE bai_chung_id IS NOT NULL) AS dong').get() as { bai: number; dong: number };
  applied.push(`Đợt 42d-1: bảng bai_chung, bai_tren_lop.bai_chung_id, khong_lam; gom ${n.bai} bài chung từ ${n.dong} dòng cũ.`);
}
