/** N158 (PTA chốt 09/12): `violations.khoi_phuc_luc` — lúc Khôi phục vi phạm từ Lịch sử về cụm chờ (NULL = chưa / đã Hoàn tác). CHỈ THÊM CỘT, khớp `schema.sql`, chạy lặp được. */
export function migratePrN158(conn: any, applied: string[]) {
  const co = (conn.prepare(`SELECT name FROM pragma_table_info('violations')`).all() as any[]).map((c) => c.name as string);
  if (!co.length || co.includes('khoi_phuc_luc')) return;
  conn.exec('ALTER TABLE violations ADD COLUMN khoi_phuc_luc TEXT');
  applied.push('N158: thêm violations.khoi_phuc_luc (Khôi phục vi phạm từ Lịch sử). Dữ liệu cũ giữ.');
}
