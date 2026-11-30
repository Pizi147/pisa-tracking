/**
 * KHAN (N84, chủ SP 30/11): cờ KHẨN CẤP của việc giao — MỘT dòng mỗi việc đang khẩn, khoá (loai, ref_id): `loai` ∈ LOAI_GIAO (việc liên phòng ban N58 + việc khung)
 * ∪ 'van_hanh' (việc giao tay `tasks`). Tắt = xoá dòng (lịch sử ở `viec_giao_lan`, truong 'khan'). Chạy lặp không đổi, khớp `schema.sql`, chỉ THÊM.
 */
export const BANG_KHAN = `CREATE TABLE IF NOT EXISTS viec_khan (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
)`;

export function migratePrKhanCap(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'users'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_khan'`).get()) return;
  conn.exec(BANG_KHAN);
  applied.push('KHAN (N84): bảng viec_khan (cờ Khẩn cấp của việc giao).');
}
