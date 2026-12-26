/**
 * Đợt 50a (chạy lặp được): cột `programmes.bao_cao_ph_tu` = ngày bật Báo cáo PH mỗi tháng của chương trình không có Test (trống = tắt). Chỉ thêm cột, không ghi dòng nào.
 */
export function migratePrDot50a(conn: any, applied: string[]) {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('programmes')`).all() as any[]).map((c) => c.name as string);
  if (!cot.length || cot.includes('bao_cao_ph_tu')) return;
  conn.exec('ALTER TABLE programmes ADD COLUMN bao_cao_ph_tu TEXT');
  applied.push('Đợt 50a: thêm cột ngày bật Báo cáo PH mỗi tháng (programmes.bao_cao_ph_tu).');
}
