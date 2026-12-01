/**
 * KC-1b (N127, chủ SP 02/12 "Khẩn ở MỌI việc"; PTA đồng ý 02/12): cờ KHẨN CẤP của việc theo luật (chấm, Case, Báo cáo PH, Mini Test…) — việc tính khi đọc,
 * không id → khoá = khoá dòng `/my-work`. Một dòng mỗi việc đang khẩn; tắt = xoá. Việc xong thì khoá không còn trên danh sách → cờ tự hết tác dụng (không dọn đêm).
 * Chạy lặp không đổi, khớp `schema.sql`, chỉ THÊM.
 */
export const BANG_KHAN_DONG = `CREATE TABLE IF NOT EXISTS viec_khan_dong (
  khoa TEXT PRIMARY KEY, han TEXT, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL
)`;

export function migratePrKhanDong(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'users'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'viec_khan_dong'`).get()) return;
  conn.exec(BANG_KHAN_DONG);
  applied.push('KC-1b (N127): bảng viec_khan_dong (cờ Khẩn cấp của việc theo luật, theo khoá dòng Công việc).');
}
