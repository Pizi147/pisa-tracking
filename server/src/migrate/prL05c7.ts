/**
 * L05 c7 (PTA chốt 09/12, theo đề xuất chủ SP đã duyệt #2815): GVCN lớp nguồn / QL bỏ (✕) từng môn khỏi bàn giao của một em. CHỈ THÊM CỘT, chạy lặp không làm gì,
 * khớp `schema.sql`. NULL = không bỏ môn nào (như trước).
 */
export function migratePrL05c7(conn: any, applied: string[]) {
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('lenh_chuyen_lop')`).all() as any[]).map((c) => c.name as string));
  if (!cot.size || cot.has('mon_bo')) return;
  conn.exec('ALTER TABLE lenh_chuyen_lop ADD COLUMN mon_bo TEXT');
  applied.push('L05 c7: thêm lenh_chuyen_lop.mon_bo (môn bỏ khỏi bàn giao). Dòng cũ NULL = không bỏ môn nào.');
}
