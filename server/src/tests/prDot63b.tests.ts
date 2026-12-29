/** PHÉP KIỂM ĐỢT 63b (`docs/superpowers/specs/2026-12-30-dot-63/ke-hoach.md`): quyền xem, Công việc, trang lớp cũ. Mỗi ca cuộn lại (`thu`), trừ ca đi qua API (tự dọn). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot63bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 63b · quyền xem, Công việc, trang lớp cũ');
  const accounts: any = await import('../platform/accounts.ts');
  const qv: any = await import('../permissions.ts');
  const { loadPrincipal } = qv;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { createApp }: any = await import('../app.ts');
  const { createSession, SESSION_COOKIE }: any = await import('../auth.ts');
  const hvl: any = await import('../classes/hocVienLop.ts'), lopSvc: any = await import('../classes/classes.ts'), dn: any = await import('../worklist/doiNguoiCham.ts');
  const q30: any = await import('../cham/baiQuaHan30.ts'), mw: any = await import('../worklist/mywork.ts'), mo: any = await import('../worklist/moViec.ts'), mg: any = await import('../worklist/mgmttasks.ts');
  const bangYt: any = await import('../yThuc/board.ts'), ph: any = await import('../yThuc/phoiHop.ts'), xl: any = await import('../yThuc/xuLy.ts'), td: any = await import('../cham/thieuDiem.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const lam = (fn: () => any) => { xoaNho(); return fn(); };
  const loiCua = (fn: () => unknown): [number, string] => { try { lam(fn); return [200, '']; } catch (e: any) { return [e?.status ?? -1, e?.message ?? '']; } };
  const ma = (fn: () => unknown) => loiCua(fn)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'), HEAD = P.mbManager, NOW = new Date().toISOString(), FT = classId('MB FT 101') as number;
  let so = 0;
  const nguoi = (...vai: [string, string[]][]) => accounts.createAccount(P.admin, { email: `d63b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d63b', fullName: `Người D63B ${so}`, roles: vai.map(([role, branches]) => ({ role, branches })) }).userId as number;
  const goiHttp = async (viec: (goi: (u: number, duong: string, o?: any) => Promise<{ status: number; body: any }>) => Promise<void>) => {
    const sv = createApp().listen(0); await new Promise((r) => sv.once('listening', r));
    try {
      await viec(async (u, duong, o = {}) => {
        const r = await fetch(`http://127.0.0.1:${sv.address().port}/api${duong}`, { method: o.m ?? 'GET', headers: { cookie: `${SESSION_COOKIE}=${createSession(u)}`, 'content-type': 'application/json' }, ...(o.than ? { body: JSON.stringify(o.than) } : {}) });
        return { status: r.status, body: await r.json().catch(() => null) };
      });
    } finally { await new Promise((r) => sv.close(r)); }
  };

  // ---------------------------------------------------------------- ý 1, 2 · bài quá 30 ngày của GV cũ
  const phanCong = (u: number, tt = 'active', den: string | null = null, tu = '2026-01-05') => them(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?, ?, 'reading', 0, ?, ?, ?, ?)`, FT, u, tu, den, tt, NOW);
  /** GV `cu` dạy reading tới 40 ngày trước, `moi` dạy từ đó. Hai bài reading (hai tuần thi khác nhau, đều quá 30 ngày) chưa chấm; mọi bài khác của lớp thôi chờ. */
  const dungDoiGv = () => {
    const cu = nguoi(['teacher', ['MB']]), moi = nguoi(['teacher', ['MB']]), doi = addDays(TODAY, -40);
    conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE class_id = ?').run(FT);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = '2025-12-31' WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(FT);
    phanCong(moi, 'active', null, doi); phanCong(cu, 'ended', addDays(doi, -1));
    them(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, hieu_luc, trang_thai, xem_den, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, 'da_ap', ?, ?, ?)`, FT, cu, doi, addDays(doi, 30), P.admin.userId, `${doi}T08:00:00`);
    const o = all(`SELECT a.id, substr(kp.week_start, 1, 10) tuan FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'reading' JOIN report_periods kp ON kp.id = k.planned_period_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent') AND kp.week_start BETWEEN '2026-01-05' AND ? ORDER BY kp.week_start DESC, a.id`, FT, addDays(TODAY, -42));
    for (const x of o) { conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ?, deadline_override = NULL WHERE id = ?').run(x.tuan, x.id); conn.prepare(`UPDATE attempt_skills SET deadline_override = NULL WHERE attempt_id = ?`).run(x.id);
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`).run(x.id); }
    const con = lam(() => q30.dsBaiQuaHan30(HEAD, { classId: FT }, true)).rows.filter((r: any) => r.skill === 'reading'), a = o.find((x: any) => con.filter((r: any) => r.tuan === x.tuan).length === 1 && con.some((r: any) => r.attemptId === x.id)), b = o.find((x: any) => x.tuan !== a?.tuan && con.some((r: any) => r.attemptId === x.id));
    assert(a && b, `mẫu: cần hai tuần thi trước ngày đổi (${con.length} bài)`);
    for (const x of o) if (x !== a && x !== b) conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE id = ?').run(x.id);
    return { cu, moi, a, b };
  };
  const hanMoi = (x: any, ngay: string | null) => conn.prepare('UPDATE assessment_attempts SET deadline_override = ? WHERE id = ?').run(ngay, x.id);
  const mucCu = (u: number) => lam(() => hvl.danhSachHocVienLop(loadPrincipal(u), {})).lopChiXem.filter((x: any) => x.conXem).map((x: any) => x.id);
  const moLop = (u: number) => ma(() => lopSvc.classOverview(loadPrincipal(u), FT));
  const viecCham = (u: number) => lam(() => mw.myWork(loadPrincipal(u), {})).items?.filter((i: any) => i.group === 'score' && i.classId === FT).length ?? 0;
  const o30 = (p: any, x: any) => lam(() => q30.dsBaiQuaHan30(p, { classId: FT }, true)).rows.filter((r: any) => r.attemptId === x.id && r.skill === 'reading').map((r: any) => r.gvId);

  check('63b-1 · N550, N484: bài quá 30 ngày không còn là việc chấm thì lớp cũ rời "Lớp từng dạy"; bài còn là việc (dời hạn) thì giữ; bài vẫn ở khối quá 30 ngày của Head, Admin, GVCN', thu(() => {
    const { cu, a, b } = dungDoiGv();
    bang([viecCham(cu), mucCu(cu), moLop(cu)], [0, [], 403], 'chỉ còn bài quá 30 ngày');
    const gvcn = one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, FT).u, ad = nguoi(['office_admin', ['MB']]);
    for (const [ten, p] of [['Head', HEAD], ['Admin', loadPrincipal(ad)], ['GVCN', loadPrincipal(gvcn)]] as const) bang([o30(p, a), o30(p, b)], [[cu], [cu]], `${ten}: bài vẫn còn trong khối`);
    hanMoi(a, addDays(TODAY, 2)); bang([viecCham(cu) > 0, mucCu(cu), moLop(cu)], [true, [FT], 200], 'dời hạn: lại là việc của mình');
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE user_id = ?`).run(cu); hanMoi(a, null); bang([mucCu(cu), moLop(cu)], [[], 403], 'về hạn cũ');
  }));
  check('63b-2 · N225: Head, Quản trị chuyển được bài quá 30 ngày cho GV đang dạy, Hoàn tác trả về; GV cũ, GV đang dạy, GV lạ, Head chi nhánh khác 403; đủ điểm mới báo "đã chấm xong"', thu(() => {
    const { cu, moi, a, b } = dungDoiGv(), la = nguoi(['teacher', ['MB']]);
    const doi = (p: any, x: any, sang: boolean, giu: number, them1: object = {}) => dn.doiNguoiCham(p, { classId: FT, kn: 'reading', tuan: x.tuan, theoDangDay: sang, nguoiGiu: giu, ...them1 });
    for (const [ten, p] of [['GV cũ', loadPrincipal(cu)], ['GV đang dạy', loadPrincipal(moi)], ['GV lạ', loadPrincipal(la)], ['Head CP', P.cpManager], ['Admin', loadPrincipal(nguoi(['office_admin', ['MB']]))]] as const) bang([ma(() => doi(p, a, true, cu)), o30(HEAD, a)], [403, [cu]], ten);
    const tin = () => all(`SELECT user_id u, title, duong FROM notifications WHERE dedup_key LIKE ? ORDER BY id`, `doi-cham:${FT}|reading|${a.tuan}%`);
    bang([lam(() => doi(HEAD, a, true, cu)).theoDangDay, o30(HEAD, a), o30(HEAD, b)], [true, [moi], [cu]], 'Head chuyển');
    const t1 = tin(); bang([...new Set(t1.map((x: any) => x.u))].sort(), [cu, moi].sort(), 'người nhận tin'); assert(/chuyển 1 bài/.test(t1[0].title), t1[0].title);
    bang(t1.find((x: any) => x.u === moi).duong, '/hoc-vien/luu-tru?tab=viec', 'tin mở đúng chỗ còn bài');
    assert(lam(() => q30.dsBaiQuaHan30(loadPrincipal(moi), { classId: FT }, true)).rows.some((r: any) => r.attemptId === a.id && r.sua), 'người nhận chấm được ở Bài quá 30 ngày');
    bang([lam(() => doi(P.admin, a, false, moi, { hoanTac: true })).theoDangDay, o30(HEAD, a), tin().length], [false, [cu], 0], 'Hoàn tác');
    const hv = one('SELECT student_id s FROM assessment_attempts WHERE id = ?', a.id).s; assert(hv, 'mẫu');
    for (const x of all(`SELECT a.id FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'reading' JOIN report_periods kp ON kp.id = k.planned_period_id WHERE a.class_id = ? AND substr(kp.week_start, 1, 10) = ?`, FT, a.tuan))
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band) SELECT ?, 'reading', 6 WHERE NOT EXISTS (SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading')`).run(x.id, x.id);
    bang(loiCua(() => doi(HEAD, a, true, cu)), [409, 'Nhóm bài này đã chấm xong — không còn bài để chuyển.'], 'đủ điểm');
  }));

  // ---------------------------------------------------------------- ý 3 · Admin xem việc đã xong của người khác
  await checkAsync('63b-3 · N539 ⑯: Admin mở Xác nhận cấp bậc đã khai chỉ đọc (máy chủ trả cờ false), khai / sửa / hoàn tác vẫn 403; Head thì sửa được; web đọc cờ, không suy vai', async () => {
    const hv = one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.archived_at IS NULL ORDER BY e.id`, FT).id, ad = nguoi(['office_admin', ['MB']]);
    await goiHttp(async (goi) => {
      const co = await goi(HEAD.userId, `/students/${hv}/y-thuc`); assert(co.status === 200, `Head ${co.status}`);
      const d = await goi(ad, `/students/${hv}/y-thuc`); bang([d.status, d.body.coTheKhai, d.body.canSuaKhai], [200, false, false], 'cờ của Admin');
      bang([co.body.coTheKhai || co.body.canSuaKhai], [true], 'cờ của Head');
      for (const [m, duong, than] of [['POST', '', { bac: 1 }], ['PUT', '', { bac: 1, bacCu: 0 }], ['POST', '/hoan-tac', { bac: 1 }]] as const) bang((await goi(ad, `/students/${hv}/y-thuc/khai-bac${duong}`, { m, than })).status, 403, `${m}${duong}`);
    });
    const kb = web('modules/yThuc/KhaiBacPanel.tsx'); assert(/const chiDoc = !!d && !d\.coTheKhai && !d\.canSuaKhai/.test(kb) && /chan=\{chiDoc \|\|/.test(kb), 'panel đọc cờ');
    const lo: any = await import('../yThuc/lo.ts'), duoc = (p: any) => lam(() => lo.loYThucLop(p, FT)).em.some((e: any) => e.capBac.duoc);
    bang([duoc(HEAD), duoc(loadPrincipal(ad)), duoc(loadPrincipal(P.coreTeacher.userId))], [true, false, true], 'bảng cả lớp: Admin không có ô khai');
  });

  // ---------------------------------------------------------------- ý 4 · số ở hộp "Chọn BPXL"
  await checkAsync('63b-4 · N141: số ở hộp "Chọn BPXL" của Lead BPXL = số việc khi chọn người đó, gồm việc giao tay', async () => {
    const lead = nguoi(['scheduler', []]), bp = nguoi(['scheduler', ['MB']]);
    const v = lam(() => mg.createMgmtTask(HEAD, { title: 'D63B việc tay', assigneeUserId: bp, branchId: MB, due: addDays(TODAY, -2) }));
    try {
      await goiHttp(async (goi) => {
        const r = await goi(lead, '/my-work/nguoi-chon'); assert(r.status === 200 && r.body.ds.length > 1, JSON.stringify(r.body).slice(0, 200));
        for (const n of r.body.ds.slice(0, 6).concat(r.body.ds.find((x: any) => x.id === bp))) { const s = (await goi(lead, `/my-work?nguoi=${n.id}`)).body.summary; bang([n.viec, n.quaHan], [s.viec, s.viecQuaHan], `${n.ten}`); }
        bang(r.body.ds.filter((x: any) => x.id === bp).map((x: any) => [x.viec, x.quaHan]), [[1, 1]], 'việc tay');
      });
    } finally { lam(() => mg.xoaViec(HEAD, v.id)); }
  });

  // ---------------------------------------------------------------- ý 5 · lớp đã kết thúc
  check('63b-5 · N71, N550: lớp đã kết thúc: hai tab Tình hình học tập, Ý thức có HV từng học và dữ liệu CỦA LỚP, mọi cờ ghi tắt; chuyện HV ở lớp khác không hiện; lớp đang chạy như cũ', thu(() => {
    const truoc = lam(() => bangYt.bangYThucLop(HEAD, FT)), ph0 = lam(() => ph.coordinationOfClass(HEAD, FT, { includeDone: true })).rows;
    assert(truoc.emLop.length > 1 && !truoc.daKetThuc && truoc.canRecord, 'mẫu: lớp đang chạy');
    const ids = truoc.emLop.map((x: any) => x.studentId), hv = ids[0], khac = one(`SELECT id FROM classes WHERE status = 'active' AND id != ? AND branch_id = ? ORDER BY id`, FT, MB).id;
    const gv = nguoi(['teacher', ['MB']]); phanCong(gv);
    conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai) VALUES (?, ?, 'gv_tvv', 'D63B của lớp', ?, ?, 'mo'), (?, ?, 'gv_tvv', 'D63B lớp khác', ?, ?, 'mo')`).run(hv, FT, gv, NOW, hv, khac, gv, NOW);
    const vp = (lop: number) => them(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at, updated_at) SELECT ?, MAX(id), ?, 'homework', ?, ?, ?, 'D63B', ?, ? FROM learning_cycles WHERE student_id = ?`, hv, lop, addDays(TODAY, -3), TODAY, gv, NOW, NOW, hv);
    const [v1, v2] = [vp(FT), vp(khac)];
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${addDays(TODAY, -2)}T03:00:00.000Z`, FT);
    conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE class_id = ? AND status = 'active'`).run(addDays(TODAY, -2), FT);
    conn.prepare(`UPDATE students SET archived_at = ? WHERE id = ?`).run(NOW, ids[1]);
    for (const [ten, p] of [['Head', HEAD], ['GV của lớp', loadPrincipal(gv)]] as const) {
      const b = lam(() => bangYt.bangYThucLop(p, FT)), c = lam(() => ph.coordinationOfClass(p, FT, { includeDone: true })).rows;
      assert(ids.every((i: number) => b.emLop.some((e: any) => e.studentId === i)) && b.daKetThuc === true, `${ten}: thiếu HV ${b.emLop.length}`);
      bang([b.canManage, b.canRecord, b.coTheDuyet, b.coTheBao, b.coTheHoi, b.catLs, b.choBaoPh.length, b.choThuHoi.length, Object.values(b.nhom).flat().length], [false, false, false, false, false, false, 0, 0, 0], `${ten}: cờ ghi`);
      const vps = b.dongThoiGian.filter((x: any) => x.loai === 'vi-pham').map((x: any) => x.id); assert(vps.includes(v1) && !vps.includes(v2), `${ten}: vi phạm của lớp ${vps}`);
      assert(b.dongThoiGian.every((x: any) => !x.coTheSua && !x.coTheKhoiPhuc && !x.coTheThuHoi), `${ten}: dòng còn cờ sửa`);
      const th = b.tinhHinh.filter((x: any) => x.noiDung.startsWith('D63B')); bang(th.map((x: any) => x.noiDung), ['D63B của lớp'], `${ten}: tình hình`);
      assert(b.tinhHinh.every((x: any) => !x.coTheSua && !x.coTheTraLoi && !x.hoanTacDuoc && !x.baoPh?.coTheGhi), `${ten}: tình hình còn sửa được`);
      const cuaLop = ph0.filter((r: any) => r.classId === FT); assert(cuaLop.length > 0, 'mẫu SOS'); assert(c.every((r: any) => r.classId === FT) && cuaLop.every((r: any) => c.some((x: any) => x.attemptId === r.attemptId)), `${ten}: lượt SOS ${c.length}`);
    }
    bang([ma(() => bangYt.bangYThucLop(P.cpManager, FT)), ma(() => ph.coordinationOfClass(P.cpManager, FT)), ma(() => bangYt.bangYThucLop(loadPrincipal(nguoi(['teacher', ['MB']])), FT))], [403, 403, 403], 'người ngoài');
  }));
  await checkAsync('63b-5b · đường ghi không mở thêm: GV cũ (bị đổi trước khi lớp kết thúc) mở được hai tab, ghi vi phạm, báo tình hình, khai bậc vẫn 403', async () => {
    const gv = nguoi(['teacher', ['MB']]), hv = one(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY id`, FT).id, giu = one('SELECT status s, finished_at f FROM classes WHERE id = ?', FT);
    const tu = addDays(TODAY, -5), pc = phanCong(gv, 'ended', addDays(tu, -1)), dp = them(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, hieu_luc, trang_thai, xem_den, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, 'da_ap', ?, ?, ?)`, FT, gv, tu, addDays(tu, 30), P.admin.userId, NOW);
    try {
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${addDays(TODAY, -2)}T03:00:00.000Z`, FT); conn.prepare(`UPDATE enrollments SET status = 'completed' WHERE class_id = ? AND student_id = ?`).run(FT, hv); xoaNho();
      await goiHttp(async (goi) => {
        bang((await goi(gv, `/classes/${FT}/y-thuc`)).status, 200, 'xem');
        bang([(await goi(gv, '/violations', { m: 'POST', than: { studentId: hv, classId: FT } })).status, (await goi(gv, '/tinh-hinh', { m: 'POST', than: { studentIds: [hv], chieu: 'gv_tvv', noiDung: 'thử báo tình hình của lớp cũ' } })).status,
          (await goi(gv, `/students/${hv}/y-thuc/khai-bac`, { m: 'POST', than: { bac: 1 } })).status], [403, 403, 403], 'ghi');
      });
    } finally {
      conn.prepare('UPDATE classes SET status = ?, finished_at = ? WHERE id = ?').run(giu.s, giu.f, FT); conn.prepare(`UPDATE enrollments SET status = 'active' WHERE class_id = ? AND student_id = ?`).run(FT, hv);
      conn.prepare('DELETE FROM teacher_assignments WHERE id = ?').run(pc); conn.prepare('DELETE FROM doi_phan_cong WHERE id = ?').run(dp); xoaNho();
    }
  });

  check('63b-6, 7, 8 · web: số SOS ở dòng lớp mở sẵn lớp khi không có tab Đang SOS; chọn TVV tại dòng giữ thứ tự; đổi người chấm chỉ đóng hộp khi không còn bài khác, đọc lại việc lúc đóng hộp', () => {
    const co = (f: string, r: RegExp) => assert(r.test(web(f)), `${f}: ${r}`);
    co('modules/students/StudentsPage.tsx', /mo: khongTabSos \? String\(id\) : null/); co('modules/students/StudentsPage.tsx', /if \(giuMo\.current\)/);
    co('modules/yThuc/ClassYThucCard.tsx', /cho\.sort\(\(a, b\) => choCu\(a\) - choCu\(b\)/); co('modules/congViec/ODoiCham.tsx', /if \(ds\.every\(\(x\) => khoa\(x\) === khoa\(m\) \|\| x\.theoDangDay === theoDangDay\)\) dong\(\)/); co('modules/congViec/ODoiCham.tsx', /hoan\.current\.push/);
  });

  // ---------------------------------------------------------------- ý 10 · link việc ngoài phạm vi
  const CAU = 'Việc này ngoài phạm vi của bạn.';
  check('63b-10 · link việc ngoài phạm vi: một câu ở mọi loại việc, giữ mã 403, 404; việc không có thật vẫn "Không tìm thấy việc."', thu(() => {
    const mau = new Map<string, string>(), tay = lam(() => mg.createMgmtTask(HEAD, { title: 'D63B việc tay', assigneeUserId: HEAD.userId, branchId: MB, due: TODAY })).id;
    const w = lam(() => mw.myWork(HEAD, { nguoi: 'tat-ca' }));
    for (const it of [...w.items, ...w.dong]) { const g = `${it.key.startsWith('gop:') ? 'gop ' : ''}${it.group}`; if (!mau.has(g) && it.group !== 'mgmt') mau.set(g, it.key); }
    assert(mau.size > 8, `mẫu: ${[...mau.keys()]}`);
    const sai: string[] = [], loai = new Set<number>();
    for (const [vai, u] of [['GV', nguoi(['teacher', ['CP']])], ['TVV', nguoi(['consultant', ['CP']])], ['Head', P.cpManager.userId]] as const) for (const [g, k] of [...mau, ['mgmt', `mgmt:${tay}`]]) {
      const [s, m] = loiCua(() => (g === 'mgmt' ? mg.mgmtTaskDetail(loadPrincipal(u), tay) : mo.moViecTheoKhoa(loadPrincipal(u), k)));
      if (![403, 404].includes(s) || m !== CAU) sai.push(`${vai} ${g} ${k}: ${s} ${m}`); else loai.add(s);
    }
    assert(!sai.length, `${sai.length} chỗ:\n    ${sai.slice(0, 12).join('\n    ')}`); bang([...loai].sort(), [403, 404], 'hai mã giữ nguyên');
    for (const k of ['support:99999999', 'cause:99999999', 'xnpa:99999999', 'khong-co:1']) for (const p of [HEAD, loadPrincipal(nguoi(['teacher', ['CP']]))]) bang(loiCua(() => mo.moViecTheoKhoa(p, k)), [404, 'Không tìm thấy việc.'], k);
  }));
}
