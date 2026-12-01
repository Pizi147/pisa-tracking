/**
 * N83 (PTA 01/12 rà #2475): Case "chờ chuyển" (`viec_han_lan` loai `cho_chuyen`) lưu NGƯỜI NHẬN đã chọn tay lúc chuyển lớp (`nguoi_moi`) — khi bước quá hạn của GV cũ
 * xong, Case về đúng người đó (không có → chọn theo lớp). Chỉ thêm cột, chạy lặp được; dòng cũ để NULL.
 */
export function migratePrChoChuyen(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'viec_han_lan'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM pragma_table_info('viec_han_lan') WHERE name = 'nguoi_moi'`).get()) return;
  conn.exec('ALTER TABLE viec_han_lan ADD COLUMN nguoi_moi INTEGER');
  applied.push('N83: cột viec_han_lan.nguoi_moi (người nhận đã chọn của Case chờ chuyển).');
}
