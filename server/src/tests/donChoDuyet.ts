/**
 * Đợt 15 (N361): đăng ký vào ngay, không còn đường nào tạo tài khoản `pending`. Dòng cũ (nếu có) vẫn duyệt / từ chối được → phép kiểm của
 * bước duyệt dựng thẳng một dòng như `register` trước Đợt 15 từng ghi.
 */
import { roleLabel } from '../../../shared/domain/index.ts';

let n = 0;
/** `accounts` do nơi gọi đưa vào: nạp tĩnh ở đây là mở CSDL trước khi run.ts đặt `PISA_DB`. */
export function donChoDuyet(accounts: any, conn: any, o: { email: string; password?: string; fullName?: string; role?: string; branches?: string[]; skills?: string[]; note?: string | null }): { userId: number } {
  const { hash, salt } = accounts.hashPassword(o.password ?? 'matkhau123'); const vai = o.role ?? 'teacher';
  const userId = Number(conn.prepare(`INSERT INTO users (code, full_name, email, title, password_hash, password_salt, approval_state, requested_role, requested_branches, requested_note, status, created_at)
    VALUES (?,?,?,?,?,?, 'pending', ?,?,?, 'active', ?)`).run(`CHO${Date.now()}${(n += 1)}`, o.fullName ?? 'Thử Chờ Duyệt', o.email, roleLabel(vai), hash, salt,
    vai, JSON.stringify(o.branches ?? ['MB']), o.note ?? null, new Date().toISOString()).lastInsertRowid);
  for (const s of o.skills ?? []) conn.prepare('INSERT INTO user_skills (user_id, skill) VALUES (?,?)').run(userId, s);
  return { userId };
}
