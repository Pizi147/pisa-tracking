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

/** N197 (chủ SP 10/12): cột `nhac` — JSON id người được nhắc ("@") trong bình luận. Chỉ thêm cột, chạy lặp được. */
export function migratePrN197(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_binh_luan'`).get()) return;
  if ((conn.prepare(`PRAGMA table_info(viec_binh_luan)`).all() as { name: string }[]).some((c) => c.name === 'nhac')) return;
  conn.exec('ALTER TABLE viec_binh_luan ADD COLUMN nhac TEXT');
  applied.push('N197: cột viec_binh_luan.nhac (người được nhắc trong bình luận).');
}

/**
 * Đợt 93 (N635): cột `ban_cu` — các chữ cũ của bình luận, JSON `[{chu, luc}]`. Chỉ thêm cột, chạy lặp được.
 * Cùng lần đó (N632) bỏ bộ nhớ dịch: bản nhớ cũ của bình luận còn tên HV chưa che; khoá đổi sang `p4` nên các dòng này cũng không còn ai đọc.
 */
export function migratePrDot93(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_binh_luan'`).get()) return;
  if ((conn.prepare(`PRAGMA table_info(viec_binh_luan)`).all() as { name: string }[]).some((c) => c.name === 'ban_cu')) return;
  conn.exec('ALTER TABLE viec_binh_luan ADD COLUMN ban_cu TEXT');
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'ban_dich'`).get()) conn.exec('DELETE FROM ban_dich');
  applied.push('Đợt 93: cột viec_binh_luan.ban_cu (bản cũ của bình luận); xoá bộ nhớ dịch cũ.');
}
