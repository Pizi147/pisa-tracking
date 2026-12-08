/**
 * N163 (chủ SP 08/12): "Xét kỳ vọng sau lên FT" — Không đạt · Học viên có số buổi Tutor / kỹ năng trượt (0…mốc Trung tâm). CHỈ THÊM CỘT, chạy lặp không làm gì,
 * khớp `schema.sql`. NULL / 0 = không Case (như trước); > 0 = Case + PA Tutor đúng số buổi đó.
 */
export function migratePrN163(conn: any, applied: string[]) {
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('lo_trinh_tiep_theo')`).all() as any[]).map((c) => c.name as string));
  if (!cot.size || cot.has('ky_vong_tutor')) return;
  conn.exec('ALTER TABLE lo_trinh_tiep_theo ADD COLUMN ky_vong_tutor INTEGER');
  applied.push('N163: thêm lo_trinh_tiep_theo.ky_vong_tutor (số buổi Tutor khi Không đạt do Học viên). Dòng cũ NULL = không Case.');
}
