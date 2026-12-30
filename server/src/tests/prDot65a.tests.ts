/** PHÉP KIỂM ĐỢT 65a (`docs/superpowers/specs/2026-12-30-dot-65/ke-hoach.md`, N560): Case, tin, Công việc. Mỗi ca cuộn lại (`thu`), trừ ca đi qua API (tự dọn). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot65aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 65a · Case, tin, Công việc');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { createApp }: any = await import('../app.ts');
  const { createSession, SESSION_COOKIE }: any = await import('../auth.ts');
  const mg: any = await import('../worklist/mgmttasks.ts'), gv: any = await import('../worklist/giaoViec.ts'), tl: any = await import('../worklist/tuyenLe.ts'), lpb: any = await import('../classes/lienPhongBan.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const lam = (fn: () => any) => { xoaNho(); return fn(); };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, HEAD = P.mbManager, NOW = new Date().toISOString(), FT = classId('MB FT 101') as number;
  let so = 0;
  const nguoi = (...vai: [string, string[]][]) => accounts.createAccount(P.admin, { email: `d65a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d65a', fullName: `Người D65A ${so}`, roles: vai.map(([role, branches]) => ({ role, branches })) }).userId as number;
  const goiHttp = async (viec: (goi: (u: number, duong: string, o?: any) => Promise<{ status: number; body: any }>) => Promise<void>) => {
    const sv = createApp().listen(0); await new Promise((r) => sv.once('listening', r));
    try {
      await viec(async (u, duong, o = {}) => {
        const r = await fetch(`http://127.0.0.1:${sv.address().port}/api${duong}`, { method: o.m ?? 'GET', headers: { cookie: `${SESSION_COOKIE}=${createSession(u)}`, 'content-type': 'application/json' }, ...(o.than ? { body: JSON.stringify(o.than) } : {}) });
        return { status: r.status, body: await r.json().catch(() => null) };
      });
    } finally { await new Promise((r) => sv.close(r)); }
  };
  const maxTin = () => one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const nhanTu = (n0: number) => all('SELECT user_id u FROM notifications WHERE id > ? ORDER BY user_id', n0).map((r) => r.u as number);

  // ---------------------------------------------------------------- câu 3 · xong "Nhận thông tin" chỉ báo người giao
  check('65a-3a · N560 ③: GVCN, BPXL xong "Nhận thông tin" của Lộ trình mới: chỉ người giao và người tự bấm Theo dõi (việc con, việc chính) có tin; việc con cuối làm việc chính tự xong cũng vậy; người giao tự làm thì không tin', thu(() => {
    const hv = one(`SELECT s.id, s.full_name ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id`, FT), theo = nguoi(['teacher', ['MB']]), theoChinh = nguoi(['teacher', ['MB']]);
    const chay = (khoa: number, xongBang: (u: number) => any) => {
      lam(() => tl.tuyenLe(HEAD, 'lo_trinh_moi', { khoa, lop: FT, hv: [hv], dong: [], tao: true }));
      const cha = one(`SELECT id FROM tasks WHERE tuyen_loai = 'lo_trinh_moi' AND tuyen_khoa = ?`, khoa).id, con = all('SELECT id, assignee_user_id u FROM tasks WHERE parent_task_id = ? ORDER BY id', cha);
      bang(con.length, 2, 'mẫu: việc con GVCN, BPXL');
      for (const [id, u] of [[con[0].id, theo], [cha, theoChinh]]) conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(id, u, u, NOW);
      return con.map((c: any) => { const n0 = maxTin(); lam(() => mg.updateMgmtTask(xongBang(c.u), c.id, { progress: 'done' })); return nhanTu(n0); });
    };
    const xep = (...a: number[]) => a.sort((x, y) => x - y);
    bang(chay(970_001, (u) => loadPrincipal(u)), [xep(HEAD.userId, theo, theoChinh), xep(HEAD.userId, theoChinh)], 'GVCN, rồi BPXL (việc chính tự xong)');
    bang(chay(970_002, () => HEAD), [xep(theo, theoChinh), [theoChinh]], 'người giao tự làm');
  }));
  check('65a-3b · N560 ③: BPXL xong "Nhận thông tin" của lớp (Chuyển lớp, Đổi GV): chỉ người giao có tin; người giao tự làm, máy giao thì không tin', thu(() => {
    const bp = nguoi(['scheduler', ['MB']]), theo = nguoi(['teacher', ['MB']]);
    const viec = (loai: string, giao: number | null, doi: number | null = null) => them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_boi, giao_boi, tao_luc) VALUES (?, ?, ?, 'mo', ?, ?, ?, ?, ?)`, loai, FT, MB, addDays(TODAY, 3), bp, giao, doi, NOW);
    const xong = (id: number, p: any) => { const n0 = maxTin(); lam(() => lpb.xacNhanNhanTin(p, id)); return nhanTu(n0); };
    const LEAD = loadPrincipal(nguoi(['scheduler', []]));
    for (const loai of ['nhan_lop', 'doi_gv']) {
      assert(lam(() => gv.macDinhNhanTin(gv.docViec('nhan_tin', viec(loai, HEAD.userId)))).length > 1, `${loai}: mẫu cần người theo dõi mặc định`);
      bang(xong(viec(loai, HEAD.userId), loadPrincipal(bp)), [HEAD.userId], `${loai}: BPXL làm`);
      bang(xong(viec(loai, HEAD.userId), HEAD), [], `${loai}: người giao tự làm`);
      bang(xong(viec(loai, HEAD.userId, LEAD.userId), loadPrincipal(bp)), [LEAD.userId], `${loai}: Lead giao lại`);
      bang(xong(viec(loai, null), loadPrincipal(bp)), [], `${loai}: máy giao`);
      const v = viec(loai, HEAD.userId); conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('nhan_tin', ?, ?, 'tay', ?, ?)`).run(v, theo, theo, NOW);
      bang(xong(v, loadPrincipal(bp)), [HEAD.userId, theo].sort((x, y) => x - y), `${loai}: người tự bấm Theo dõi`);
    }
  }));
}
