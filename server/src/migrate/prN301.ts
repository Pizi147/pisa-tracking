/**
 * N301 (chủ SP 20/12) — `viec_bao_ph.nhac_nho_id`: nhắc nhở (violations.id) thành nội dung của việc TVV "Trao đổi với PH · Nhắc nhở". CHỈ THÊM, dữ liệu cũ NULL,
 * chạy lặp không làm gì, khớp `schema.sql`. Chạy TRƯỚC `migratePrN223`: trigger giữ người đọc cột này qua `LOAI_BP_SQL`.
 */
export function migratePrN301(conn: any, applied: string[]) {
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('viec_bao_ph')`).all() as any[]).map((c) => c.name as string));
  if (!cot.size || cot.has('nhac_nho_id')) return;
  conn.exec('ALTER TABLE viec_bao_ph ADD COLUMN nhac_nho_id INTEGER');
  conn.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_viec_bao_ph_nhac_nho ON viec_bao_ph(nhac_nho_id) WHERE nhac_nho_id IS NOT NULL');
  applied.push('N301: thêm viec_bao_ph.nhac_nho_id (nhắc nhở thành việc Trao đổi với PH của TVV).');
}
