/**
 * Đợt 14 (chủ SP 23/12): N360 bảng `viec_binh_luan_cam_xuc` — ai thả cảm xúc gì cho bình luận nào. `ON DELETE CASCADE`: mọi nơi xoá cứng bình luận kéo theo cảm xúc,
 * Thùng rác (`BoChup`) tự chụp dòng con nên khôi phục là còn. Chỉ thêm, chạy lặp được; khớp `schema.sql`.
 */
const CAM_XUC = `CREATE TABLE IF NOT EXISTS viec_binh_luan_cam_xuc (
  binh_luan_id INTEGER NOT NULL REFERENCES viec_binh_luan(id) ON DELETE CASCADE,
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  loai TEXT NOT NULL, luc TEXT NOT NULL,
  PRIMARY KEY (binh_luan_id, nguoi_id, loai)
)`;
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrDot14(conn: any, applied: string[]) {
  if (co(conn, 'viec_binh_luan') && !co(conn, 'viec_binh_luan_cam_xuc')) {
    conn.exec(CAM_XUC);
    applied.push('Đợt 14 (N360): bảng viec_binh_luan_cam_xuc (cảm xúc bình luận).');
  }
}
