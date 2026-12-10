/**
 * N194 (chủ SP 10/12): bảng `viec_binh_luan` — bình luận + trả lời trong việc. Khoá việc = (loai, ref_id) như viec_ten / viec_mo_ta
 * (loai = LOAI_GIAO · 'van_hanh' · 'case'). `cha_id` = bình luận gốc của luồng (một tầng); `tra_loi_id` = dòng được trả lời (hiện "↳ tên").
 * Xoá mềm (`xoa_luc`) — Hoàn tác = khôi phục. Chỉ thêm, chạy lặp được; khớp `schema.sql`.
 */
export const BANG_BINH_LUAN = `CREATE TABLE IF NOT EXISTS viec_binh_luan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL,
  cha_id INTEGER REFERENCES viec_binh_luan(id), tra_loi_id INTEGER REFERENCES viec_binh_luan(id),
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  noi_dung TEXT NOT NULL, tao_luc TEXT NOT NULL, sua_luc TEXT, xoa_luc TEXT
)`;
export const CHI_MUC_BINH_LUAN = 'CREATE INDEX IF NOT EXISTS idx_viec_binh_luan ON viec_binh_luan(loai, ref_id, id)';

export function migratePrBinhLuan(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'users'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_binh_luan'`).get()) return;
  conn.exec(BANG_BINH_LUAN);
  conn.exec(CHI_MUC_BINH_LUAN);
  applied.push('N194: bảng viec_binh_luan (bình luận + trả lời trong việc).');
}
