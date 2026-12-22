/**
 * Đợt 11 (N331): `case_interventions.moc_tu_luot` = lượt MT mà mốc quy chế của PA tính theo. PA cũ để NULL (vẫn theo mốc opened / repeat). Chạy lặp không
 * làm gì; khớp `schema.sql`.
 */
export function themCotPrDot11Case(conn: any, applied: string[]) {
  const cot = (conn.prepare("SELECT name FROM pragma_table_info('case_interventions')").all() as any[]).map((r) => r.name);
  if (!cot.length || cot.includes('moc_tu_luot')) return;
  conn.exec('ALTER TABLE case_interventions ADD COLUMN moc_tu_luot INTEGER REFERENCES assessment_attempts(id)');
  applied.push('N331: thêm case_interventions.moc_tu_luot.');
}
