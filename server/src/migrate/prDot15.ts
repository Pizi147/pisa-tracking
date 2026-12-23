/**
 * Đợt 15 (N361, N368): CHỈ THÊM bảng, khớp `schema.sql`. Chạy lặp không làm gì.
 *   · `ma_xac_nhan` — mã 6 số gửi qua thư (đăng ký, quên mật khẩu): chỉ lưu bản băm của email và của mã.
 */
export const SQL_MA_XAC_NHAN = `CREATE TABLE ma_xac_nhan (
  email_bam TEXT NOT NULL, loai TEXT NOT NULL,
  ma_hash TEXT NOT NULL, ma_salt TEXT NOT NULL,
  het_han TEXT NOT NULL, gui_luc TEXT NOT NULL, sai INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (email_bam, loai)
)`;

export function migratePrDot15(conn: any, applied: string[]) {
  const co = (ten: string) => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(ten);
  if (!co('ma_xac_nhan')) {
    conn.exec(SQL_MA_XAC_NHAN);
    applied.push('Đợt 15: thêm bảng ma_xac_nhan — mã 6 số khi đăng ký / quên mật khẩu. Dữ liệu cũ giữ.');
  }
}
