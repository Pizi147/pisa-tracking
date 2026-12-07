/**
 * N154 PR2 (chủ SP 08/12): GHI ĐÈ người phụ trách việc TÍNH LÚC ĐỌC (Khai bậc, Kỳ vọng đầu ra, Báo cáo PH, BC PH quá hạn, Nhập MT cũ / dự kiến thi / MT sau thi…).
 * Dùng lại `viec_khoa (loai, khoa)` (id việc tính khi đọc — PR Theo dõi việc): thêm người được giao. Lịch sử ở `viec_giao_lan` (truong 'phu_trach', ref_id = id
 * `viec_khoa`). CHỈ THÊM CỘT — khớp `schema.sql`; chạy lặp được, lần hai không báo gì.
 */
const coCot = (conn: any, bang: string, cot: string) =>
  (conn.prepare('SELECT name FROM pragma_table_info(?)').all(bang) as any[]).some((c) => c.name === cot);

export function migratePrGhiDe(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'viec_khoa'`).get() || coCot(conn, 'viec_khoa', 'phu_trach_id')) return;
  conn.exec(`ALTER TABLE viec_khoa ADD COLUMN phu_trach_id INTEGER REFERENCES users(id);
ALTER TABLE viec_khoa ADD COLUMN branch_id INTEGER REFERENCES branches(id);
ALTER TABLE viec_khoa ADD COLUMN giao_boi INTEGER REFERENCES users(id);
ALTER TABLE viec_khoa ADD COLUMN giao_luc TEXT;
CREATE INDEX IF NOT EXISTS idx_viec_khoa_pt ON viec_khoa(phu_trach_id) WHERE phu_trach_id IS NOT NULL;`);
  applied.push('N154: viec_khoa thêm người phụ trách được giao (đổi người việc tính lúc đọc). Dữ liệu cũ giữ nguyên.');
}
