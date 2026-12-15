/**
 * N244 (chủ SP 17/12, việc tay phần B — dán ảnh vào ô chữ): `attachments.khoi` = ô chữ có hàng ảnh (`mo_ta` / `ket_qua` / `noi_dung`, `KHOI_TEP`).
 * NULL = tệp cũ / tệp không thuộc ô nào → vẫn là dòng tệp như trước. Chỉ thêm cột, không sửa dữ liệu cũ; chạy lặp không đổi gì.
 */
export function migratePrN244(conn: any, applied: string[]): void {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('attachments')`).all() as { name: string }[]).map((c) => c.name);
  if (!cot.length || cot.includes('khoi')) return;
  conn.exec('ALTER TABLE attachments ADD COLUMN khoi TEXT');
  applied.push('N244: tệp đính kèm có ô chữ (attachments.khoi) — ảnh dán vào Mô tả / Kết quả / bình luận hiện thành hàng ảnh dưới ô.');
}
