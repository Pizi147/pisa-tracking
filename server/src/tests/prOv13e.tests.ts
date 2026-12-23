/**
 * PHÉP KIỂM OV-13e — đơn chờ duyệt cũ giữ vai đề nghị (`users.requested_role`): duyệt mặc định = vai đề nghị, QT đổi được. Migrate prOv13e chỉ thêm cột,
 * chạy lặp được. Mỗi ca cuộn lại (`thu`). Đợt 15 (N361): đăng ký chọn vai rồi vào ngay — kiểm ở `prDot15.tests.ts`.
 */
import { donChoDuyet } from './donChoDuyet.ts';

export async function runPrOv13eTests(t: any) {
  const { check, assert, conn, P } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const { migratePrOv13e } = await import('../migrate/prOv13e.ts');
  const { default: Database } = await import('libsql');
  console.log('\nPR-OV13e · đăng ký chọn vai · requested_role · duyệt điền sẵn');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); }
  };
  let n = 0;
  const dk = (o: any) => donChoDuyet(accounts, conn, { email: `ov13e.${(n += 1)}${accounts.EMAIL_SUFFIX}`, fullName: `OV13e ${n}`, ...o }).userId;
  const user = (id: number) => conn.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;

  check('OV13e-3 · hàng đợi trả vai đề nghị; duyệt không gửi vai = vai đề nghị; QT đổi vai được', () => thu(() => {
    const a = dk({ role: 'consultant' });
    assert(accounts.pendingQueue(P.admin).find((u: any) => u.id === a)?.requestedRole === 'consultant', 'hàng đợi thiếu requestedRole');
    accounts.approve(P.admin, a, { branches: ['MB'] });
    const vai = (id: number) => (conn.prepare(
      "SELECT r.key FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'active'").all(id) as any[]).map((r) => r.key);
    assert(vai(a).join() === 'consultant', `mặc định: ${vai(a)}`);
    const b = dk({ role: 'consultant' });
    accounts.approve(P.admin, b, { role: 'manager', branches: ['MB'] });
    assert(vai(b).join() === 'manager' && user(b).title === 'Head', `đổi vai: ${vai(b)} · ${user(b).title}`);
    assert(user(a).title === 'Tư vấn viên', `giữ chức danh: ${user(a).title}`);
    const c = dk({ role: 'office_admin' });
    accounts.decline(P.admin, c, 'Thử');
    assert(accounts.listAccounts(P.admin).find((u: any) => u.id === c)?.requestedRole === 'office_admin', 'Duyệt lại thiếu requestedRole');
  }));

  check('OV13e-4 · migrate prOv13e: thêm cột một lần, chạy lại không đổi; DB demo đã có cột', () => {
    const m = new Database(':memory:');
    m.exec('CREATE TABLE users (id INTEGER PRIMARY KEY, title TEXT)');
    const a1: string[] = [], a2: string[] = [];
    migratePrOv13e(m, a1); migratePrOv13e(m, a2);
    const cot = (m.prepare('SELECT name FROM pragma_table_info(?)').all('users') as any[]).map((c) => c.name);
    assert(cot.includes('requested_role') && a1.length === 1 && a2.length === 0, `cột ${cot} · lần 1 ${a1.length} · lần 2 ${a2.length}`);
    m.close();
    const a3: string[] = [];
    migratePrOv13e(conn, a3);
    assert(a3.length === 0, 'DB demo (schema.sql) đã có cột');
  });
}
