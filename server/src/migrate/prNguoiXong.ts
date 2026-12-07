/**
 * XM-2 N142 (chủ SP 07/12): bảng người phụ trách LÚC XONG của việc đã xong (`viec_xong_nguoi`). CHỈ TẠO BẢNG — khớp `schema.sql`; chạy lặp được, lần hai không
 * báo gì. Không nạp quá khứ: lượt ghi sổ nghĩa vụ đầu tiên chốt việc xong 7 ngày gần nhất theo người hiện nay (như trước PR).
 */
export function migratePrNguoiXong(conn: any, applied: string[]) {
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'viec_xong_nguoi'`).get()) return;
  conn.exec(`CREATE TABLE IF NOT EXISTS viec_xong_nguoi (khoa TEXT PRIMARY KEY, nguoi INTEGER NOT NULL REFERENCES users(id), xong TEXT NOT NULL, cn INTEGER);
CREATE INDEX IF NOT EXISTS idx_viec_xong_nguoi ON viec_xong_nguoi(nguoi, xong);`);
  applied.push('XM-2 N142: thêm bảng người phụ trách lúc xong (viec_xong_nguoi). Dữ liệu cũ giữ nguyên.');
}
