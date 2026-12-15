/**
 * N225 (chủ SP duyệt 17/12, PR-32): bảng `doi_nguoi_cham` — một dòng = nhóm bài đã thi chưa chấm của (lớp, môn, tuần thi) chấm theo GV ĐANG DẠY môn đó
 * (không dòng = luật N71 Q2: người lúc thi). `mon` = ô nhập, W1 / W2 gộp `writing`. Chỉ thêm bảng — khớp `schema.sql`; chạy lặp không đổi gì.
 */
export const DOI_NGUOI_CHAM_SQL = `CREATE TABLE IF NOT EXISTS doi_nguoi_cham (
  class_id INTEGER NOT NULL REFERENCES classes(id), mon TEXT NOT NULL, tuan TEXT NOT NULL, tao_boi INTEGER REFERENCES users(id), tao_luc TEXT NOT NULL,
  PRIMARY KEY (class_id, mon, tuan)
);`;

export function migratePrDoiNguoiCham(conn: any, applied: string[]): void {
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'doi_nguoi_cham'`).get()) return;
  conn.exec(DOI_NGUOI_CHAM_SQL);
  applied.push('N225: bảng doi_nguoi_cham — đổi người chấm bài đã thi giữa GV lúc thi và GV đang dạy (chỉ thêm bảng).');
}
