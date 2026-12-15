/**
 * N240 (chủ SP 17/12, PR-28): BPXL các lớp đích của CÙNG lô cùng người → MỘT việc Nhận thông tin. Dòng của việc ghi lớp đích của nó (`lop_dich_id`;
 * NULL = dòng cũ, lớp đích = `viec_nhan_tin.class_id`). CHỈ thêm cột — việc đã sinh giữ nguyên (không gộp lại dữ liệu cũ); chạy lặp: đã có cột → không ghi.
 */
export function migratePrN240(conn: any, applied: string[]) {
  const co = (conn.prepare("SELECT name FROM pragma_table_info('viec_nhan_tin_dong')").all() as any[]).some((c) => c.name === 'lop_dich_id');
  if (co || !conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'viec_nhan_tin_dong'").get()) return;
  conn.exec('ALTER TABLE viec_nhan_tin_dong ADD COLUMN lop_dich_id INTEGER REFERENCES classes(id)');
  applied.push('N240: việc Nhận thông tin ghi lớp đích từng dòng (gộp lớp đích cùng BPXL của một nhóm)');
}
