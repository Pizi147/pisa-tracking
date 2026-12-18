/**
 * PR-70 (N278 ②, chủ SP 18/12 tối "head duyệt rồi thì việc TVV thôi là xong"): Head duyệt = lần xử lý xong ngay, không còn việc "Thực hiện xử lý".
 * Bù một lần theo dữ liệu: lần còn `da_duyet` (chờ GVCN ghi "Đã thực hiện") → `done`, ngày thực hiện = ngày Head duyệt; việc Trao đổi với PH của TVV giữ
 * nguyên (đã báo PH hay chưa). Chạy lặp: hết dòng `da_duyet` (mã mới không còn tạo) → không ghi gì.
 */
export function migratePrN278z(conn: any, applied: string[]) {
  const ds = conn.prepare(`SELECT m.id, EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.measure_id = m.id AND b.trang_thai = 'xong') AS da_bao
    FROM discipline_measures m WHERE m.status = 'da_duyet'`).all() as { id: number; da_bao: number }[];
  if (!ds.length) return;
  conn.prepare(`UPDATE discipline_measures SET status = 'done', performed_on = COALESCE(performed_on, substr(quyet_luc, 1, 10), substr(created_at, 1, 10)),
      performed_by = COALESCE(performed_by, created_by), updated_at = ? WHERE status = 'da_duyet'`).run(new Date().toISOString());
  const daBao = ds.filter((r) => r.da_bao).length;
  applied.push(`N278 ② (PR-70): ${ds.length} lần xử lý Head đã duyệt chờ "Thực hiện xử lý" → đã xử lý theo ngày duyệt (${daBao} đã báo PH xong · ${ds.length - daBao} còn việc TVV).`);
}
