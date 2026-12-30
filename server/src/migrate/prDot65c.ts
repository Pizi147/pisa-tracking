/**
 * Đợt 65c (N557, chạy lặp được): cột `classes.cp_tu_dong` = lớp liên tục tự xếp Checkpoint kế; mặc định tắt. Chỉ thêm cột, không ghi lượt nào.
 */
export function migratePrDot65c(conn: any, applied: string[]) {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('classes')`).all() as any[]).map((c) => c.name as string);
  if (!cot.length || cot.includes('cp_tu_dong')) return;
  conn.exec('ALTER TABLE classes ADD COLUMN cp_tu_dong INTEGER NOT NULL DEFAULT 0');
  applied.push('Đợt 65c: thêm công tắc Tự xếp Checkpoint theo lớp (classes.cp_tu_dong).');
}
