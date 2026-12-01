/**
 * TEP-XU-LY (N116 ③, chủ SP 02/12): `discipline_measures.tep_bo` — id các tệp của vi phạm trong đợt mà người ghi BỎ khỏi khối "Tệp đính kèm" của lần xử lý (JSON mảng số).
 * Tệp vi phạm tự gộp bằng tham chiếu lúc đọc, nên NULL = gộp đủ (mọi lần xử lý cũ). CHỈ THÊM, chạy lặp không làm gì, khớp `schema.sql`.
 */
export function themCotPrTepXuLy(conn: any, applied: string[]) {
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('discipline_measures')`).all() as any[]).map((c) => c.name as string));
  if (!cot.size || cot.has('tep_bo')) return;
  conn.exec('ALTER TABLE discipline_measures ADD COLUMN tep_bo TEXT');
  applied.push('TEP-XU-LY: thêm discipline_measures.tep_bo (tệp vi phạm bỏ khỏi khối Tệp của lần xử lý). Dòng cũ NULL = gộp đủ.');
}
