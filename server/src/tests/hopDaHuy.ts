/**
 * N312 ①: hết đường Huỷ họp — dựng "họp đã huỷ từ trước" như dữ liệu cũ để kiểm phần còn giữ (dòng "Đã huỷ họp", Khôi phục họp, lịch sử).
 * `mid` = một phần bất kỳ của buổi họp; `tinCho` = người từng nhận tin "Huỷ họp" (chưa đọc).
 */
export function hopDaHuy(conn: any, mid: number, boi: number, lyDo: string | null = null, tinCho: number[] = []): void {
  const luc = new Date().toISOString();
  const m = conn.prepare('SELECT phoi_hop_id AS ph, xu_ly_id AS xl FROM meeting_phan WHERE id = ?').get(mid) as { ph: number | null; xl: number | null };
  const phan = conn.prepare(`SELECT id, trang_thai AS tt FROM meeting_phan WHERE ${m.ph != null ? 'phoi_hop_id' : 'xu_ly_id'} = ? AND trang_thai != 'bo'`).all(m.ph ?? m.xl) as { id: number; tt: string }[];
  for (const x of phan) {
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'bo' WHERE id = ?`).run(x.id);
    conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('meeting', ?, 'huy_hop', ?, ?, ?, ?)`).run(x.id, JSON.stringify({ tt: x.tt }), lyDo, boi, luc);
  }
  if (m.ph != null) conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_huy_hop', remove_reason_text = ?, removed_by = ?, removed_at = ?, updated_at = ?
      WHERE id = ? AND status = 'pending'`).run(lyDo, boi, luc, luc, m.ph);
  for (const u of tinCho) conn.prepare(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'giao_viec', 'Huỷ họp · Xếp lịch họp', ?, ?)`).run(u, `gv:meeting:${mid}:huy_hop:cu`, luc);
}
