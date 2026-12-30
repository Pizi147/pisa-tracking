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
  const cases: any = await import('../cases/cases.ts'), yeuCau: any = await import('../duyet/yeuCau.ts'), q30: any = await import('../cham/baiQuaHan30.ts'), dn: any = await import('../worklist/doiNguoiCham.ts'), pc: any = await import('../classes/phanCongGv.ts'), d: any = await import('../../../shared/domain/index.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');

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

  // ---------------------------------------------------------------- câu 5 · "Của BPXL" có việc giao tay của đội
  await checkAsync('65a-5 · N560 ⑤, N141, N554: "Của BPXL" của Lead BPXL có việc giao tay của đội; tổng = tổng khi chọn từng người; việc tự giao, việc người ngoài đội, việc của Lead không vào; Lead làm thay được', async () => {
    const lead = nguoi(['scheduler', []]), b1 = nguoi(['scheduler', ['MB']]), b2 = nguoi(['scheduler', ['CP']]), gvk = nguoi(['teacher', ['MB']]);
    const viec = (p: any, ten: string, u: number, due = addDays(TODAY, -2)) => lam(() => mg.createMgmtTask(p, { title: `D65A ${ten}`, assigneeUserId: u, branchId: MB, due })).id as number;
    const ids = [viec(HEAD, 'việc 1', b1), viec(HEAD, 'việc 2', b2, addDays(TODAY, 3)), viec(HEAD, 'GV', gvk), viec(HEAD, 'Lead', lead), viec(loadPrincipal(b1), 'tự giao', b1)];
    try {
      await goiHttp(async (goi) => {
        const r = (await goi(lead, '/my-work?nguoi=tat-ca')).body, tay = r.dong.filter((d: any) => ids.includes(Number(/^mgmt:(\d+)$/.exec(d.key)?.[1])));
        bang(tay.map((d: any) => [Number(d.key.slice(5)), d.ownerId, !!d.mine, !!d.lamThay]).sort((a: any, b: any) => a[0] - b[0]), [[ids[0], b1, false, true], [ids[1], b2, false, true], [ids[3], lead, true, false]], 'việc giao tay');
        const { demDongViec }: any = await import('../../../shared/domain/index.ts');
        const chon = (await goi(lead, '/my-work/nguoi-chon')).body.ds;
        const cua = demDongViec(r.dong.filter((d: any) => !d.mine && d.ownerId != null), TODAY);
        bang([cua.n, cua.quaHan], [chon.reduce((s: number, n: any) => s + n.viec, 0), chon.reduce((s: number, n: any) => s + n.quaHan, 0)], 'tổng "Của BPXL" = tổng từng người');
      });
    } finally { for (const id of ids) conn.prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ?').run('van_hanh', id), conn.prepare('DELETE FROM task_history WHERE task_id = ?').run(id), conn.prepare('UPDATE tasks SET progress = ? WHERE id = ?').run('stopped', id); }
  });

  // ---------------------------------------------------------------- câu 6 · ô GV thành "Chưa có"
  check('65a-6 · N560 ⑥: đổi GV môn thành "Chưa có": bản xem trước ghi đúng số Case GV cũ còn giữ (0 thì 0), lưu xong Case vẫn ở GV đó; A → B thì không ghi', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), moi = nguoi(['teacher', ['MB']]), kho = one(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id`, FT).id;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(TODAY, FT);
    them(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'reading', 0, '2026-01-05', 'active', ?)`, FT, cu, NOW);
    conn.prepare('UPDATE users SET status = ? WHERE id = ?').run('active', cu);
    const o = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, FT).map((r) => ({ userId: r.user_id, skill: r.is_core ? null : r.skill, isCore: !!r.is_core }));
    const bo = o.filter((x) => x.userId !== cu), sang = o.map((x) => (x.userId === cu ? { ...x, userId: moi } : x));
    const xem = (slots: any[]) => lam(() => pc.xemTruocLuu(HEAD, { lop: [{ classId: FT, slots }] })).lop, vanO = (slots: any[]) => d.caseVanOPc(xem(slots));
    bang(vanO(bo), [], 'chưa giữ Case nào');
    const caseIds = [1, 2].map((i) => lam(() => cases.reportIssue(loadPrincipal(cu), { studentId: kho, topic: 'reading', primaryCode: d.issuesForTopic('reading')[0].code, title: `D65A R${i}`, summary: 'HV làm chậm ở Passage 3.', parallel: true, idempotencyKey: `d65a-r${i}` })).id as number);
    bang(caseIds.map((id) => one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', id).u), [cu, cu], 'mẫu: Case của GV cũ');
    bang([vanO(bo), xem(bo)[0].cap.length], [[{ ai: cu, n: 2 }], 0], 'thành Chưa có'); bang(vanO(sang), [], 'đổi sang GV khác');
    lam(() => pc.luuPhanCong(HEAD, { lop: [{ classId: FT, slots: bo }], hieuLuc: { loai: 'hom-nay' } }));
    bang(caseIds.map((id) => one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', id).u), [cu, cu], 'lưu xong vẫn ở GV cũ');
    for (const f of ['modules/classes/TeacherAssignPanel.tsx', 'modules/students/GocPhanCongGv.tsx']) assert(/hopCaseVanO\(ds, /.test(web(f)) && /san=\{hop\.san\}/.test(web(f)), `${f}: mở hộp`);
  }));

}
