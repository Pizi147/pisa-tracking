/**
 * N126 ㉓ (PTA 02/12): `mini_test.so_cau_dung`, `so_cau_tong` — số câu GV gõ khi ghi Mini Test (mở lại thấy đúng số đã gõ). Chỉ thêm cột, NULL = dữ liệu cũ
 * chỉ có `ty_le`. Chạy lặp không đổi, khớp `schema.sql`.
 */
const coCot = (conn: any, bang: string, cot: string) => !!conn.prepare(`SELECT 1 FROM pragma_table_info('${bang}') WHERE name = ?`).get(cot);

export function migratePrMiniTestCau(conn: any, applied: string[]): void {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mini_test'").get()) return;
  for (const cot of ['so_cau_dung', 'so_cau_tong']) {
    if (coCot(conn, 'mini_test', cot)) continue;
    conn.exec(`ALTER TABLE mini_test ADD COLUMN ${cot} INTEGER`);
    applied.push(`Mini Test: thêm mini_test.${cot}.`);
  }
}
