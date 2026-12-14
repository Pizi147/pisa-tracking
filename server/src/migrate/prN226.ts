/**
 * N226 (chủ SP 15/12, overhaul việc tay 01-thiet-ke 6.1): Loại việc thuộc một Hạng mục — cột `task_groups.hang_muc` (NULL = Vận hành; 4 nhóm khởi đầu + nhóm cũ giữ NULL).
 * Chỉ đổi cấu trúc; chạy lặp không đổi gì.
 */
export function migratePrN226(conn: any, applied: string[]): void {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('task_groups')`).all() as { name: string }[]).map((c) => c.name);
  if (!cot.length || cot.includes('hang_muc')) return;
  conn.exec('ALTER TABLE task_groups ADD COLUMN hang_muc TEXT');
  applied.push('N226: Loại việc thuộc Hạng mục (cột task_groups.hang_muc; nhóm cũ thuộc Vận hành).');
}
