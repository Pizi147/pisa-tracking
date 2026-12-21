/**
 * Đợt 3 · Việc 7 (PR-86, N294 ③ · N284 · K8): `viec_khoa` nhớ việc là gì lúc gắn — `nhan` (tên việc), `lop_id`, `hv_id`. Dòng nhắc tự biến mất khi xong (HV đã khai
 * bậc…) mà còn Mô tả / theo dõi / việc con thì "Quay lại việc chính" vẫn mở được việc ở trạng thái xong, đủ tên. CHỈ THÊM CỘT — khớp `schema.sql`; dữ liệu cũ giữ nguyên
 * (cột trống điền ở lần ghi kế, `ghiNhanKhoa`); chạy lặp được, lần hai không báo gì.
 */
const coCot = (conn: any, bang: string, cot: string) =>
  (conn.prepare('SELECT name FROM pragma_table_info(?)').all(bang) as any[]).some((c) => c.name === cot);

export function migratePrDot3ViecKhoa(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'viec_khoa'`).get()) return;
  const them = ([['nhan', 'TEXT'], ['lop_id', 'INTEGER REFERENCES classes(id)'], ['hv_id', 'INTEGER REFERENCES students(id)']] as const).filter(([c]) => !coCot(conn, 'viec_khoa', c));
  if (!them.length) return;
  conn.exec(them.map(([c, k]) => `ALTER TABLE viec_khoa ADD COLUMN ${c} ${k};`).join('\n'));
  applied.push(`Đợt 3: viec_khoa thêm ${them.map(([c]) => c).join(', ')} (tên việc, lớp, HV lúc gắn). Dữ liệu cũ giữ nguyên.`);
}
