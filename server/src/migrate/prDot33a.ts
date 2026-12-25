/**
 * Đợt 33a (N472, chủ SP 25/12): bỏ trang quản lý Tutor → gỡ quyền `tutor.view`, `tutor.manage` (khỏi vai, khỏi quyền riêng) và vai `head_tutor`. Chạy lặp không đổi thêm.
 * Còn tài khoản đang giữ vai Head tutor → DỪNG và báo, không tự đổi vai của ai — nên đứng ĐẦU migrate, trước mọi thay đổi khác.
 * Vai từng gán cho ai đó (dòng `user_roles` đã kết thúc) → giữ dòng vai ở trạng thái `retired` để đọc lịch sử (như `branch_admin`); chưa từng gán → xoá hẳn.
 * Danh sách tutor, buổi đã ghi, nhận xét, nhật ký: không đụng.
 */
const QUYEN_BO = ['tutor.view', 'tutor.manage'];

export function migratePrDot33a(conn: any, applied: string[]) {
  const co = (t: string) => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  if (!co('roles') || !co('permissions') || !co('user_roles') || !co('role_permissions')) return;
  const da: string[] = [];
  const vai = conn.prepare("SELECT * FROM roles WHERE key = 'head_tutor'").get() as any;
  if (vai) {
    const giu = conn.prepare(`SELECT DISTINCT u.code, u.full_name AS ten FROM user_roles ur JOIN users u ON u.id = ur.user_id
      WHERE ur.role_id = ? AND ur.status = 'active' ORDER BY u.code`).all(vai.id) as { code: string; ten: string }[];
    if (giu.length) {
      throw new Error(`Đợt 33a: ${giu.length} tài khoản còn giữ vai Head tutor (${giu.map((u) => `${u.code} ${u.ten}`).join(', ')}). `
        + 'Đổi vai ở Quản trị › Tài khoản rồi chạy lại. Chưa có gì thay đổi.');
    }
  }
  for (const key of QUYEN_BO) {
    const q = conn.prepare('SELECT id FROM permissions WHERE key = ?').get(key) as any;
    if (!q) continue;
    for (const t of ['role_permissions', 'user_permissions']) if (co(t)) conn.prepare(`DELETE FROM ${t} WHERE permission_id = ?`).run(q.id);
    conn.prepare('DELETE FROM permissions WHERE id = ?').run(q.id);
    da.push(`quyền ${key}`);
  }
  if (vai && vai.status !== 'retired') {
    conn.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(vai.id);
    if (conn.prepare('SELECT 1 FROM user_roles WHERE role_id = ? LIMIT 1').get(vai.id)) {
      conn.prepare("UPDATE roles SET status = 'retired' WHERE id = ?").run(vai.id);
      conn.prepare("UPDATE user_roles SET status = 'retired' WHERE role_id = ?").run(vai.id);   // khôi phục tài khoản đã xoá không trả lại vai đã bỏ
    } else conn.prepare('DELETE FROM roles WHERE id = ?').run(vai.id);
    da.push('vai Head tutor');
  }
  if (da.length) applied.push(`Đợt 33a: gỡ ${da.join(', ')}. Danh sách tutor và buổi đã ghi giữ nguyên.`);
}
