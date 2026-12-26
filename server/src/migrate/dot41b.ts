/** Đợt 41b (N479): cột `sos_cases.chon_sos` — kỹ năng chờ GVCN chọn ('cho' | 'xin_bo' | 'bo' | NULL). ĐẦU migrate, chỉ thêm cột cho phép NULL, không đổi dòng cũ. */
export function themCotDot41b(conn: any, applied: string[]): void {
  const cot = conn.prepare('SELECT name FROM pragma_table_info(?)').all('sos_cases') as any[];
  if (!cot.length || cot.some((c) => c.name === 'chon_sos')) return;
  conn.exec('ALTER TABLE sos_cases ADD COLUMN chon_sos TEXT');
  applied.push('Đợt 41b: thêm cột sos_cases.chon_sos (kỹ năng chờ GVCN chọn).');
}
