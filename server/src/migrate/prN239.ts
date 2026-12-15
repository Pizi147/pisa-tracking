/**
 * N239 (chủ SP 17/12, PR-29): `learning_cycles.so_mt` — Số lượng MT HV mua (số tối thiểu máy xếp). NULL = mặc định theo lộ trình (LT 3, RF 2);
 * 0 = nhập HV FT để trống (thiếu thông tin). Chỉ thêm cột, không đổi dữ liệu cũ; chạy lặp không đổi gì.
 */
export function migratePrN239(conn: any, applied: string[]): void {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('learning_cycles')`).all() as { name: string }[]).map((c) => c.name);
  if (!cot.length || cot.includes('so_mt')) return;
  conn.exec('ALTER TABLE learning_cycles ADD COLUMN so_mt INTEGER');
  applied.push('N239: lộ trình — thêm Số lượng MT (learning_cycles.so_mt; trống = mặc định theo lộ trình).');
}
