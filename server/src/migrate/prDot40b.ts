/** Đợt 40b (N479): `violations.de_xuat_nang_bac` — người ghi đề xuất GVCN nâng bậc (1 = có). CHỈ THÊM CỘT, khớp `schema.sql`, chạy lặp được. */
export function migratePrDot40b(conn: any, applied: string[]): void {
  const co = (conn.prepare(`SELECT name FROM pragma_table_info('violations')`).all() as any[]).map((c) => c.name as string);
  if (!co.length || co.includes('de_xuat_nang_bac')) return;
  conn.exec('ALTER TABLE violations ADD COLUMN de_xuat_nang_bac INTEGER NOT NULL DEFAULT 0');
  applied.push('Đợt 40b: thêm violations.de_xuat_nang_bac (đề xuất nâng bậc). Dữ liệu cũ = không.');
}
