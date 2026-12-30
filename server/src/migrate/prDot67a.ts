/**
 * Đợt 67a (N564, chạy lặp được): cột `assessment_attempts.luot_lop` = Checkpoint thứ mấy của lớp; NULL = bằng `attempt_no`. Chỉ thêm cột, không ghi lượt nào.
 */
export function migratePrDot67a(conn: any, applied: string[]) {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('assessment_attempts')`).all() as any[]).map((c) => c.name as string);
  if (!cot.length || cot.includes('luot_lop')) return;
  conn.exec('ALTER TABLE assessment_attempts ADD COLUMN luot_lop INTEGER');
  applied.push('Đợt 67a: thêm lượt Checkpoint của lớp, tách khỏi số của HV (assessment_attempts.luot_lop).');
}
