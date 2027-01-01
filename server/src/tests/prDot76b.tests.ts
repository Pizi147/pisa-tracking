/**
 * PHÉP KIỂM ĐỢT 76b (`docs/superpowers/specs/2026-12-31-dot-76/ke-hoach.md` mục 3 đến 7; N581 câu 5, 6, 7, 11, 20, 28): người nghỉ và việc báo PH.
 * Tên trong ca là tên giả.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot76bTests({ check, checkAsync, assert, conn, P }: any) {
  console.log('\nĐợt 76b · Người nghỉ, việc báo PH');
  const accounts: any = await import('../platform/accounts.ts'), xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts'), nn: any = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { cauBaoPh }: any = await import('../../../shared/domain/baoPhTvv.ts'), { dichMau }: any = await import('../../../shared/i18n/index.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday }: any = await import('../demoConfig.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const hetVai = (...ks: string[]) => { chay(`UPDATE user_roles SET status = 'ended' WHERE role_id IN (SELECT id FROM roles WHERE key IN (${ks.map((k) => `'${k}'`).join(',')}))`); xoaNho(); };
  /** Mỗi ca một giao dịch cuộn lại; không Lead TVV, không việc Trao đổi với PH nào sẵn. */
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { hetVai('lead_consultant'); chay(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo'`); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  let so = 0;
  type Vai = [role: string, ...branches: string[]];
  const vai = (...ds: Vai[]) => ds.map(([role, ...branches]) => ({ role, branches }));
  const nguoi = (...ds: Vai[]) => lam(() => accounts.createAccount(P.admin, { email: `d76b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d76b', fullName: `Người D76B ${so}`, roles: vai(...ds) })).userId as number;
  const ten = (u: number) => String(one('SELECT full_name n FROM users WHERE id = ?', u).n).replace(' (đã xoá)', '');
  const lop = (gv: Record<string, number>) => {
    const start = week.mondayOf(demoToday()), id = lam(() => intake.createClass(P.admin, { code: `MB D76B-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id })).id as number;
    for (const [k, u] of Object.entries(gv)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho();
    return id;
  };
  const em = (l: number, tvv: number | null) => {
    const t = `Học viên D76B ${++so}`, start = week.mondayOf(demoToday());
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D76B-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    xoaNho();
    return sid;
  };
  const doiVai = (u: number, ds: Vai[], o?: object) => lam(() => voiXacNhan(() => accounts.setRoles(P.admin, u, vai(...ds), o))) as any;
  const xoaTk = (u: number, o?: object) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u, o))) as any;
  const khoiPhuc = (u: number) => lam(() => xoa.khoiPhucTaiKhoan(P.admin, u)) as any;

  // ---------------------------------------------------------------- Mục 3 · để trống người nhận thì việc về Head
  /** GV `x` dạy Writing ở lớp của GVCN `g`: giữ một PA (Case của GVCN), một tín hiệu, một lần xử lý, một việc giao tay, một việc Vận hành chi nhánh, một việc Vận hành toàn hệ thống. */
  const nghi = () => {
    const g = nguoi(['teacher', 'MB']), x = nguoi(['teacher', 'MB']), l = lop({ gvcn: g, writing: x }), sid = em(l, null), hom = demoToday();
    const cid = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report')`, sid, g, NOW);
    const pa = chay(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, created_at) VALUES (?, 'self_study', 'Tự học', 'started', ?, ?, ?)`, cid, x, hom, NOW);
    const tin = chay(`INSERT INTO case_signals (student_id, category, detected_on, raised_on, verify_due, status, created_at, owner_user_id) VALUES (?, 'writing', ?, ?, ?, 'pending', ?, ?)`, sid, hom, hom, hom, NOW, x);
    const xl = chay(`INSERT INTO discipline_measures (student_id, kind, status, owner_user_id, created_by, created_at) VALUES (?, 'report_1', 'nhap', ?, ?, ?)`, sid, x, P.admin.userId, NOW);
    const th = chay(`INSERT INTO tinh_hinh_hoc_tap (student_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai, phu_trach_id, giao_boi, giao_luc) VALUES (?, 'tvv_gvcn', 'Hỏi tình hình D76B', ?, ?, 'mo', ?, ?, ?)`, sid, P.admin.userId, NOW, x, P.mbManager.userId, NOW);
    const vh = lam(() => mgmt.createMgmtTask(P.mbManager, { title: 'Việc D76B', branchId: MB, assigneeUserId: x, due: hom })).id as number;
    const vhChung = chay(`INSERT INTO tasks (code, title, kind, assignee_user_id, progress, created_by, created_at, updated_at) VALUES (?, 'Việc D76B chung', 'branch_ops', ?, 'todo', ?, ?, ?)`, `D76B-${so}`, x, P.admin.userId, NOW, NOW);
    xoaNho();
    const giu = () => [one('SELECT performer_user_id u FROM case_interventions WHERE id = ?', pa).u, one('SELECT owner_user_id u FROM case_signals WHERE id = ?', tin).u, one('SELECT owner_user_id u FROM discipline_measures WHERE id = ?', xl).u,
      one('SELECT phu_trach_id u FROM tinh_hinh_hoc_tap WHERE id = ?', th).u, one('SELECT assignee_user_id u FROM tasks WHERE id = ?', vh).u, one('SELECT assignee_user_id u FROM tasks WHERE id = ?', vhChung).u];
    const dongGiao = () => one('SELECT phu_trach_id, giao_boi, giao_luc FROM tinh_hinh_hoc_tap WHERE id = ?', th);
    return { g, x, l, sid, th, vh, giu, dongGiao, head: lam(() => nn.headCua(MB)) as number };
  };
  const tinNhan = (u: number, x: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE ? ORDER BY id`, u, `nguoi_nghi:${x}:%`).map((r) => r.title as string);

  for (const [cach, bo, tra] of [
    ['xoá tài khoản', (x: number) => xoaTk(x), (x: number) => khoiPhuc(x)],
    ['gỡ hết vai', (x: number) => doiVai(x, []), (x: number, kq: any) => lam(() => accounts.hoanTacDoiVai(P.admin, x, kq.nhatKyId))],
  ] as const) {
    check(`76b-1 · câu 5, ${cach}: để trống người nhận thì mọi việc đang mở về Head, Head một tin; ${cach === 'xoá tài khoản' ? 'Khôi phục' : 'Hoàn tác'} trả đúng người cũ`, thu(() => {
      const n = nghi(), { x, head } = n, cu = n.dongGiao();
      bang(n.giu(), [x, x, x, x, x, x], 'dựng'); assert(head && head !== n.g && head !== x, 'dựng: Head khác GVCN');
      const kq = bo(x);
      bang(n.giu(), [head, head, head, head, head, null], 'sau khi nghỉ (việc toàn hệ thống không có Head: như nay)');
      /* Đợt 79c: xoá thì Head còn nhận tin lớp thiếu GV nên gom một tin, số việc như hộp chuyển. */
      bang(tinNhan(head, x).map((t) => t.replace(/Lớp MB D76B-\d+ thiếu GV/, 'lớp thiếu GV')), [`Bạn nhận việc của ${ten(x)}: ${cach === 'xoá tài khoản' ? '1 PA · 2 việc · 1 Case chờ xác nhận nguyên nhân · lớp thiếu GV' : '1 PA · 1 Case chờ xác nhận nguyên nhân · 1 lần xử lý · 2 việc được giao'}`], 'tin của Head');
      bang(tinNhan(n.g, x), [], 'GVCN không có tin');
      (tra as any)(x, kq);
      bang(n.giu(), [x, x, x, x, x, x], 'trả lại'); bang(n.dongGiao(), cu, 'việc giao tay: người giao, lúc giao như trước');
    }));
    check(`76b-2 · câu 5, ${cach}: chỉ khi chọn "Theo lớp" mới chia cho GV của lớp; trả lại vẫn đúng`, thu(() => {
      const n = nghi(), { x, g } = n;
      const kq = cach === 'xoá tài khoản' ? xoaTk(x, { theoLop: true }) : doiVai(x, [], { theoLop: true });
      bang(n.giu(), [g, g, g, null, null, null], 'theo lớp: như trước Đợt 76'); (tra as any)(x, kq);
      bang(n.giu(), [x, x, x, x, x, x], 'trả lại');
    }));
    check(`76b-3 · câu 5, ${cach}: chi nhánh không có Head thì giữ như nay (không đẩy sang Quản trị)`, thu(() => {
      const n = nghi(), { x, g } = n; hetVai('manager');
      const kq = bo(x); bang(n.giu(), [g, g, g, null, null, null], 'không Head'); (tra as any)(x, kq); bang(n.giu(), [x, x, x, x, x, x], 'trả lại');
    }));
  }
  check('76b-4 · câu 5: Head đã làm tiếp hoặc giao người khác thì Khôi phục giữ nguyên; quá 15 phút giữ ở Head và báo tên', thu(() => {
    const n = nghi(), { x, head, g } = n; xoaTk(x);
    const sau = new Date(Date.now() + 1000).toISOString();
    chay('UPDATE tasks SET assignee_user_id = ?, updated_at = ? WHERE id = ?', g, sau, n.vh); chay('UPDATE tinh_hinh_hoc_tap SET phu_trach_id = ? WHERE id = ?', g, n.th);
    khoiPhuc(x); bang(n.giu(), [x, x, x, g, g, x], 'việc đã giao tiếp giữ');
    const m = nghi(); xoaTk(m.x); chay(`UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?`, new Date(Date.now() - 16 * 60_000).toISOString(), m.x);
    const kq = khoiPhuc(m.x); bang(m.giu(), [head, head, head, head, head, null], 'quá 15 phút'); assert(kq.canhBao.some((c: string) => c.includes(ten(head)) && c.includes('giữ nguyên')), kq.canhBao.join(' | '));
  }));
  check('76b-5 · câu 5: mất vai ở MỘT chi nhánh thì việc của chi nhánh đó về Head chi nhánh đó; hộp hỏi trước ghi đúng tên Head', thu(() => {
    const n = nghi(), { x, head } = n; doiVai(x, [['teacher', 'MB', 'CP']]);
    const e: any = (() => { try { lam(() => accounts.setRoles(P.admin, x, vai(['teacher', 'CP']))); return null; } catch (y) { return y; } })();
    bang(e?.details?.viec?.casePa?.find((r: any) => r.nhan === 'PA')?.den, [{ ai: ten(head), so: 1 }], 'bảng hỏi trước');
    const kq = doiVai(x, [['teacher', 'CP']]); bang(n.giu().slice(0, 3), [head, head, head], 'việc theo HV của MB'); bang(n.giu()[4], x, 'việc giao tay còn giữ (N287)');
    lam(() => accounts.hoanTacDoiVai(P.admin, x, kq.nhatKyId)); bang(n.giu(), [x, x, x, x, x, x], 'Hoàn tác');
  }));

  // ---------------------------------------------------------------- Mục 4 · có Lead TVV thì việc Head đang giữ tạm sang Lead
  const th: any = await import('../yThuc/tinhHinh.ts'), bp: any = await import('../yThuc/baoPhTvv.ts');
  /** GV gửi Tình hình học tập cho TVV: sinh đúng một việc Trao đổi với PH, qua đường thật. */
  const viecPh = (gv: number, sid: number) => { const tin = lam(() => th.guiTinhHinh(loadPrincipal(gv), { chieu: 'gv_tvv', studentIds: [sid], noiDung: `HV nghỉ ${++so} buổi` })).ids[0] as number; return { tin, v: one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', tin).id as number }; };
  const giuPh = (v: number) => { const r = one('SELECT student_id s, nguoi_luat l, phu_trach_id p FROM viec_bao_ph WHERE id = ?', v); return r.p ?? lam(() => bp.nguoiGiuBaoPh(r.s, r.l))[0] ?? null; };
  const theoDoi = (v: number) => all(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? ORDER BY 1`, v).map((r) => r.u as number);
  const tinVe = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bao-ph-ve:%' ORDER BY id`, u).map((r) => r.title as string);
  /** Chi nhánh không Lead TVV: việc của HV chưa có TVV ở Head. `ghi` đã ghi một lần báo, `tay` Head giao cho GV, `cua` HV có TVV. */
  const khongLead = () => {
    const gv = nguoi(['teacher', 'MB']), tvv = nguoi(['consultant', 'MB']), l = lop({ gvcn: gv }), [a, b, c] = [em(l, null), em(l, null), em(l, tvv)];
    const [v1, v2, ghi, tay, cua] = [a, a, b, b, c].map((s) => viecPh(gv, s).v), head = giuPh(v1) as number;
    chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'PH không nghe máy', ?, ?)`, ghi, demoToday(), head, NOW);
    chay('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?', gv, head, NOW, tay);
    return { gv, tvv, a, ds: [v1, v2, ghi, tay, cua], head };
  };
  for (const [cach, co] of [
    ['tạo tài khoản', () => nguoi(['lead_consultant', 'MB'])],
    ['cấp vai', () => { const u = nguoi(['teacher', 'MB']); doiVai(u, [['teacher', 'MB'], ['lead_consultant', 'MB']]); return u; }],
    ['khôi phục', () => 0],
  ] as const) {
    check(`76b-6 · câu 6, ${cach}: có Lead TVV thì việc Head giữ tạm chưa ghi gì sang Lead, một tin gộp; việc đã ghi, giao tay, HV có TVV đứng yên; HV vẫn chưa có TVV`, thu(() => {
      let L = 0; if (cach === 'khôi phục') { L = nguoi(['lead_consultant', 'MB']); xoaTk(L); }
      const { gv, tvv, a, ds, head } = khongLead(); bang(ds.map(giuPh), [head, head, head, gv, tvv], 'dựng');
      if (L) khoiPhuc(L); else L = co();
      bang(ds.map(giuPh), [L, L, head, gv, tvv], 'sau khi có Lead'); bang(tinVe(L), ['2 việc Trao đổi với PH về bạn'], 'tin Lead');
      const td = theoDoi(ds[0]); assert(td.includes(head) && !td.includes(L), `Head thành người theo dõi: ${JSON.stringify({ td, head, L })}`);
      bang(one('SELECT consultant_user_id t FROM students WHERE id = ?', a).t, null, 'HV vẫn chưa có TVV');
    }));
  }
  check('76b-7 · câu 6: Lead TVV của chi nhánh khác không nhận; Hoàn tác cấp vai Lead thì việc về lại Head, tin chưa đọc gỡ', thu(() => {
    const { ds, head } = khongLead(), u = nguoi(['teacher', 'MB']), kia = nguoi(['lead_consultant', 'CP']);
    bang([giuPh(ds[0]), tinVe(kia)], [head, []], 'Lead chi nhánh khác');
    const kq = doiVai(u, [['teacher', 'MB'], ['lead_consultant', 'MB']]); bang(giuPh(ds[0]), u, 'cấp vai');
    lam(() => voiXacNhan(() => accounts.hoanTacDoiVai(P.admin, u, kq.nhatKyId))); bang([giuPh(ds[0]), tinVe(u)], [head, []], 'Hoàn tác');
  }));

  check('76b-7b · khôi phục TVV: HV cũ đã xoá hẳn, số được HV tạo sau dùng lại thì HV mới không bị gán; HV cũ còn đó về lại, HV đã có TVV khác giữ nguyên và báo đúng số', thu(() => {
    const tvv = nguoi(['consultant', 'MB']), kia = nguoi(['consultant', 'MB']), l = lop({}), [cu, doi, mat] = [em(l, tvv), em(l, tvv), em(l, tvv)];
    xoaTk(tvv); chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', kia, doi);
    /* HV mới nhận lại số của HV đã xoá hẳn: cùng dòng, chỉ khác ngày tạo (sau lúc xoá tài khoản). */
    chay('UPDATE students SET created_at = ? WHERE id = ?', new Date(Date.now() + 60_000).toISOString(), mat);
    const kq = khoiPhuc(tvv), cua = (s: number) => one('SELECT consultant_user_id t FROM students WHERE id = ?', s).t;
    bang([cu, doi, mat].map(cua), [tvv, kia, null], 'TVV của HV cũ, HV đã đổi, HV mới');
    bang(kq.canhBao.filter((x: string) => x.includes('TVV khác')), ['1 học viên đã có TVV khác — giữ nguyên.'], 'báo');
  }));

  // ---------------------------------------------------------------- Mục 5 · GV nghỉ thì báo BPXL, Admin như đổi GV
  /** Chi nhánh riêng: Head, một Admin, một BPXL; GV `x` là GVCN và dạy Writing ở lớp `a`; lớp `b` còn GV khác cùng dạy Listening; lớp `c` đã kết thúc. */
  const nghiGv = () => {
    const ma = `D76${++so}`, cn = chay(`INSERT INTO branches (code, name, status, created_at) VALUES (?, ?, 'active', ?)`, ma, `Chi nhánh thử ${ma}`, NOW); xoaNho();
    const [head, ad, bp, x, y] = (['manager', 'office_admin', 'scheduler', 'teacher', 'teacher'] as const).map((r) => nguoi([r, ma]));
    const [a, b, c] = [lop({ gvcn: x, writing: x, reading: y }), lop({ listening: x }), lop({ gvcn: x })];
    chay(`UPDATE classes SET branch_id = ? WHERE id IN (?,?,?)`, cn, a, b, c); chay(`UPDATE classes SET status = 'finished' WHERE id = ?`, c);
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'listening', 0, '2026-01-01', 'active', ?)`, y, b, NOW); em(a, null);
    chay('DELETE FROM notifications WHERE user_id IN (?,?,?)', head, ad, bp); xoaNho();
    const nt = () => all(`SELECT v.class_id l, v.trang_thai t, (SELECT COUNT(*) FROM viec_nhan_tin_dong d WHERE d.viec_id = v.id) n FROM viec_nhan_tin v WHERE v.loai = 'doi_gv' AND v.branch_id = ? ORDER BY v.id`, cn).map((r) => [r.l, r.t, r.n]);
    const viecAd = () => all(`SELECT note, progress p FROM tasks WHERE title LIKE 'Admin nhận thông tin%' AND assignee_user_id = ? ORDER BY id`, ad);
    const chinh = () => all(`SELECT note, progress p FROM tasks WHERE tuyen_loai = 'doi_gv' AND class_id = ? ORDER BY id`, a);
    const tin = (u: number) => all('SELECT title, body FROM notifications WHERE user_id = ? AND read_at IS NULL ORDER BY id', u).map((r) => `${r.title} | ${r.body}`);
    return { ma, head, ad, bp, x, y, a, b, c, cn, nt, viecAd, chinh, tin };
  };
  const mo = (ds: any[]) => ds.filter((t) => !['done', 'stopped'].includes(t.p)).length;
  for (const [cach, bo, tra] of [
    ['xoá tài khoản', (n: any, o?: object) => xoaTk(n.x, o), (n: any) => khoiPhuc(n.x)],
    ['gỡ hết vai', (n: any, o?: object) => doiVai(n.x, [], o), (n: any, kq: any) => lam(() => accounts.hoanTacDoiVai(P.admin, n.x, kq.nhatKyId))],
    ['đổi sang vai TVV', (n: any, o?: object) => doiVai(n.x, [['consultant', n.ma]], o), (n: any, kq: any) => lam(() => voiXacNhan(() => accounts.hoanTacDoiVai(P.admin, n.x, kq.nhatKyId)))],
  ] as const) {
    check(`76b-8 · câu 7, ${cach}: lớp mất GV thì BPXL, Admin nhận việc và tin như đổi GV, ghi "chưa có GV mới"; ô còn GV khác, lớp đã kết thúc thì không; ${cach === 'xoá tài khoản' ? 'Khôi phục' : 'Hoàn tác'} gỡ việc và tin`, thu(() => {
      const n = nghiGv(), T = ten(n.x), kq = bo(n);
      bang(n.nt(), [[n.a, 'mo', 2]], 'việc Nhận thông tin');
      const [c] = n.chinh(), [v] = n.viecAd();
      for (const t of [c, v]) assert(t && ['GVCN', 'Writing'].every((o) => t.note.includes(`- ${o}: `) && t.note.includes('→ chưa có GV mới')) && t.note.includes(T) && !t.note.includes('→ –'), `mô tả: ${t?.note}`);
      bang([n.tin(n.ad).length, n.tin(n.bp).length], [1, 1], `tin Admin, BPXL: ${JSON.stringify([n.tin(n.ad), n.tin(n.bp)])}`);
      assert(!n.tin(n.ad)[0].includes('→ –'), n.tin(n.ad)[0]);
      (tra as any)(n, kq);
      bang([n.nt().filter((r: any) => r[1] === 'mo').length, mo(n.chinh()), mo(n.viecAd()), n.tin(n.ad).length, n.tin(n.bp).length], [0, 0, 0, 0, 0], `trả lại: ${JSON.stringify([n.tin(n.ad), n.tin(n.bp)])}`);
    }));
  }
  check('76b-9 · câu 7: bỏ tích "Báo BPXL, Admin" thì không việc, không tin; đóng chi nhánh (máy làm) không báo; đổi vai mà vẫn còn vai GV thì không báo', thu(() => {
    const im = (n: any, ten: string) => bang([n.nt(), n.chinh().length, n.viecAd().length, n.tin(n.ad), n.tin(n.bp)], [[], 0, 0, [], []], ten);
    const a = nghiGv(); xoaTk(a.x, { baoDoi: false }); im(a, 'xoá, bỏ tích');
    const b = nghiGv(); doiVai(b.x, [], { baoDoi: false }); im(b, 'gỡ vai, bỏ tích');
    const c = nghiGv(); lam(() => xoa.xoaTaiKhoanTrongGd(xoa.docNguoi(c.x, demoToday()), demoToday(), null)); im(c, 'máy xoá lúc đóng chi nhánh');
    const d = nghiGv(); doiVai(d.x, [['teacher', d.ma], ['consultant', d.ma]]); im(d, 'thêm vai');
    const e = nghiGv(); doiVai(e.x, [['teacher', 'MB']]); bang(e.nt(), [[e.a, 'mo', 2]], 'chuyển sang chi nhánh khác: lớp chi nhánh cũ mất GV');
  }));
  check('76b-9b · câu 7: hộp Xoá và bảng đổi vai có ô tích chỉ khi có lớp đang chạy mất GV; ô tích sẵn, gửi lên máy chủ', thu(() => {
    const n = nghiGv(), hoi = (u: number, ds: Vai[]) => { try { lam(() => accounts.setRoles(P.admin, u, vai(...ds))); } catch (e: any) { return e.details?.viec?.lopMat; } return undefined; };
    lam(() => mgmt.createMgmtTask(loadPrincipal(n.head), { title: 'Việc D76B', branchId: n.cn, assigneeUserId: n.x, due: demoToday() })); lam(() => mgmt.createMgmtTask(loadPrincipal(n.head), { title: 'Việc D76B', branchId: n.cn, assigneeUserId: n.ad, due: demoToday() }));
    bang([lam(() => xoa.xemXoaTaiKhoan(P.admin, n.x)).lopMat, lam(() => xoa.xemXoaTaiKhoan(P.admin, n.ad)).lopMat], [true, false], 'hộp Xoá'); bang([hoi(n.x, []), hoi(n.ad, [])], [true, false], 'bảng đổi vai');
    const doc = (f: string) => fs.readFileSync(path.join(REPO, 'web/src/modules/platform', f), 'utf8');
    assert(/\[bao, setBao\] = useState\(true\)/.test(doc('HopChuyenNguoi.tsx')) && /baoDoi: bao, chia/.test(doc('XoaTaiKhoanPanel.tsx')) && /baoDoi: bao/.test(doc('SuaTaiDong.tsx')), 'web chưa gửi ô tích');   // Đợt 77e: ô tích ở hộp chuyển chung
  }));
  check('76b-9c · việc do chính Head giao, để trống người nhận thì về Head: hộp Xoá ghi tên Head, không ghi "Chờ người mới"', thu(() => {
    const n = nghiGv(), y = nguoi(['teacher', n.ma]); lam(() => mgmt.createMgmtTask(loadPrincipal(n.head), { title: 'Việc D76B', branchId: n.cn, assigneeUserId: y, due: demoToday() }));
    bang(lam(() => xoa.xemXoaTaiKhoan(P.admin, y)).viec.loai.flatMap((l: any) => l.den), [{ ai: ten(n.head), so: 1 }], 'sang ai');
  }));
  check('76b-9d · lựa chọn gửi lên máy chủ: thiếu thì về Head và có báo; không phải đúng / sai thì từ chối', () => {
    bang([xoa.docChonNghi(undefined), xoa.docChonNghi({}), xoa.docChonNghi({ baoDoi: false, theoLop: true })], [{ theoLop: false, baoDoi: true }, { theoLop: false, baoDoi: true }, { theoLop: true, baoDoi: false }], 'đọc');
    for (const x of [{ baoDoi: 'false' }, { theoLop: 1 }, { baoDoi: null }]) { let ma = 0; try { xoa.docChonNghi(x); } catch (e: any) { ma = e.status; } bang(ma, 400, JSON.stringify(x)); }
    const r = fs.readFileSync(path.join(REPO, 'server/src/routes/index.ts'), 'utf8'); bang(r.split('xoaTaiKhoanSvc.docChonNghi(req.body)').length - 1, 2, 'hai đường');
  });
  check('76b-10 · câu 7: hộp xem trước không để lại việc, tin; ô đã giao GV khác trong lúc nghỉ thì Khôi phục giữ việc của ô đó', thu(() => {
    const n = nghiGv(); lam(() => xoa.xemXoaTaiKhoan(P.admin, n.x)); bang([n.nt(), n.tin(n.ad), n.tin(n.bp)], [[], [], []], 'xem trước');
    xoaTk(n.x); chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'writing', 0, '2026-01-01', 'active', ?)`, n.y, n.a, NOW);
    khoiPhuc(n.x); bang(n.nt(), [[n.a, 'mo', 2]], 'việc còn'); bang(all(`SELECT khoa k, trang_thai t FROM doi_phan_cong WHERE class_id = ? ORDER BY khoa`, n.a), [{ k: 'gvcn', t: 'huy' }, { k: 'writing', t: 'da_ap' }], 'cặp');
  }));
  const pc: any = await import('../classes/phanCongGv.ts');
  check('76b-16 · rà: gỡ hết vai rồi xoá tài khoản thì lớp đó không báo lần hai; cấp lại vai bằng tay thì việc, tin gỡ, gỡ vai lần nữa mới báo lại', thu(() => {
    const n = nghiGv(), tin = () => [n.tin(n.ad).length, n.tin(n.bp).length], dong = () => [n.chinh(), n.viecAd()].map((d) => (d.at(-1).note.match(/chưa có GV mới/g) ?? []).length);
    doiVai(n.x, []); xoaTk(n.x); bang([n.nt(), dong(), tin()], [[[n.a, 'mo', 2]], [2, 2], [1, 1]], 'gỡ vai rồi xoá');
    khoiPhuc(n.x); bang(n.nt(), [[n.a, 'mo', 2]], 'khôi phục, chưa có vai: vẫn chưa có GV'); doiVai(n.x, [['teacher', n.ma]]); bang([mo(n.chinh()), mo(n.viecAd()), tin()], [0, 0, [0, 0]], 'cấp lại vai: việc, tin gỡ');
    doiVai(n.x, []); bang([n.nt().filter((r: any) => r[1] === 'mo'), mo(n.chinh()), mo(n.viecAd()), tin()], [[[n.a, 'mo', 2]], 1, 1, [1, 1]], 'gỡ lần nữa: một lần báo'); assert(!tin().some((x) => x > 1), 'tin trùng');
    const k = nghiGv(); doiVai(k.x, []); doiVai(k.x, [['consultant', k.ma]]); bang(k.nt(), [[k.a, 'mo', 2]], 'chỉ cấp vai TVV: lớp vẫn chưa có GV'); doiVai(k.x, [['teacher', 'MB']]); bang(k.nt(), [[k.a, 'mo', 2]], 'vai GV ở chi nhánh khác: giữ');
  }));
  check('76b-17 · rà: Khôi phục GV khi một ô đã giao người khác: mô tả việc Đổi GV bỏ dòng của ô đã về, giữ dòng của ô đã giao; mọi ô về thì việc dừng vẫn đủ nội dung', thu(() => {
    const n = nghiGv(), z = nguoi(['teacher', n.ma]); chay(`UPDATE teacher_assignments SET skill = 'writing1' WHERE class_id = ? AND skill = 'writing'`, n.a); xoaNho(); xoaTk(n.x);
    const giu = all(`SELECT user_id u, skill k, is_core c FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, n.a).map((r) => ({ userId: r.u, skill: r.k, isCore: r.c === 1 }));
    lam(() => voiXacNhan(() => pc.luuPhanCong(loadPrincipal(n.head), { lop: [{ classId: n.a, slots: [...giu, { userId: z, skill: 'writing1', isCore: false }] }] }))); khoiPhuc(n.x);
    for (const t of [n.chinh()[0], n.viecAd()[0]]) assert(!t.note.includes('GVCN') && !t.note.includes('chưa có GV mới') && t.note.includes('- Writing Task 1: ') && t.note.includes(`→ ${ten(z)}`), t.note);
    const k = nghiGv(); xoaTk(k.x); khoiPhuc(k.x); assert(mo(k.chinh()) === 0 && k.chinh()[0].note.includes('- GVCN: '), `mọi ô về: ${k.chinh()[0].note}`);
  }));

  // ---------------------------------------------------------------- Mục 7 · sửa cấp bậc khi việc Trao đổi với PH còn mở
  const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), lo: any = await import('../yThuc/lo.ts'), gvv: any = await import('../worklist/giaoViec.ts');
  const duyet: any = await import('../duyet/yeuCau.ts');
  /** HV đã khai bậc 1, GVCN xử lý một vi phạm: một việc Trao đổi với PH của TVV; chuông dọn sạch. */
  const biXuLy = () => {
    const g = nguoi(['teacher', 'MB']), tvv = nguoi(['consultant', 'MB']), l = lop({ gvcn: g, writing: g }), sid = em(l, tvv), hom = demoToday(), G = loadPrincipal(g);
    lam(() => xu.khaiBac(G, sid, { bac: 1, ghiChu: 'Theo hồ sơ cũ' }));
    const vp = lam(() => viol.recordViolation(G, { studentId: sid, category: 'homework', ten: 'Thiếu bài', occurredOn: hom })).violation.id as number;
    const mid = lam(() => voiXacNhan(() => xu.xacNhanXuLy(G, sid, { violationIds: [vp], performedOn: hom, performerName: null, note: 'Đã nhắc HV sau giờ học', tepBo: [] }))).id as number;
    chay('DELETE FROM notifications WHERE user_id = ?', tvv); xoaNho();
    const v = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number;
    const tt = () => { const r = one('SELECT trang_thai t, bo_ly_do l FROM viec_bao_ph WHERE id = ?', v); return [r.t, r.l]; };
    const tin = () => all('SELECT title, body FROM notifications WHERE user_id = ? AND read_at IS NULL ORDER BY id', tvv).map((r) => `${r.title} | ${r.body}`);
    const bac = () => lam(() => xu.yThucHocVien(P.admin, sid)).bac as number;
    const sua = (b: number, p: any = P.mbManager) => lam(() => xu.suaKhaiBac(p, sid, { bac: b, ghiChu: 'Chỉnh theo hồ sơ', bacDangCo: bac() }));
    const lui = (b: number) => { const r = lam(() => lo.loHoanTacCapBac(P.mbManager, l, { em: [{ studentId: sid, bac: b }] })).em[0]; assert(!r.loi, `Hoàn tác: ${JSON.stringify(r)}`); };
    return { g, G, tvv, l, sid, mid, v, tt, tin, bac, sua, lui };
  };
  check('76b-11 · câu 20: Head sửa bậc khi việc còn mở thì TVV một tin "Bậc đã sửa thành …"; sửa tiếp thì tin thay nhau; Hoàn tác gỡ tin chưa đọc; TVV đã đọc thì có tin bậc trước', thu(() => {
    const n = biXuLy(), cu = n.bac(); n.sua(4);
    assert(n.tin().length === 1 && /Bậc đã sửa thành RP 1\.2$|Bậc đã sửa thành RP 2\.\d/.test(n.tin()[0]) && n.tin()[0].includes(ten(n.tvv)) === false, `tin: ${JSON.stringify(n.tin())}`); bang(n.tt(), ['mo', null], 'việc giữ');
    n.sua(5); bang(n.tin().length, 1, 'sửa tiếp: một tin'); n.lui(5); bang([n.bac(), n.tin().length], [4, 1], 'Hoàn tác lần sau: tin của bậc trước');
    const m = biXuLy(); m.sua(4); m.lui(4); bang([m.bac(), m.tin(), m.tt()], [cu, [], ['mo', null]], 'Hoàn tác');
    const k = biXuLy(); k.sua(4); chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, k.tvv); k.lui(4); bang(k.tin().length, 1, 'đã đọc: tin bậc trước');
  }));
  check('76b-12 · câu 20: HV hết bậc thì việc tự dừng, TVV một tin; Hoàn tác trả việc, gỡ tin; sửa lại có bậc thì việc mở lại; lần đã thu hồi thì không mở', thu(() => {
    const n = biXuLy(); n.sua(0); bang([n.bac(), n.tt(), n.tin().length], [0, ['bo', 'system_het_bac'], 1], 'hết bậc');
    n.lui(0); bang([n.tt(), n.tin()], [['mo', null], []], 'Hoàn tác');
    n.sua(0); n.sua(2); bang(n.tt(), ['mo', null], 'có bậc lại'); bang(n.tin().length, 1, 'một tin');
    const m = biXuLy(); m.sua(0); chay(`UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?`, m.mid); m.sua(2); bang(m.tt()[0], 'bo', 'lần đã thu hồi');
  }));
  check('76b-13 · câu 20: TVV đã ghi lần báo thì sửa bậc không đụng việc, không tin; bậc không đổi thì không tin; GVCN gửi sửa bậc thì chỉ khi Head duyệt mới có tin', thu(() => {
    const n = biXuLy(); chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'PH không nghe máy', ?, ?)`, n.v, demoToday(), n.tvv, NOW);
    n.sua(4); n.sua(0); bang([n.tt(), n.tin()], [['mo', null], []], 'đã ghi lần báo');
    const m = biXuLy(); lam(() => xu.suaKhaiBac(P.mbManager, m.sid, { bac: m.bac(), thang: demoToday().slice(0, 7), ghiChu: 'Đổi tháng', bacDangCo: m.bac() })); bang(m.tin(), [], 'chỉ đổi tháng');
    const g = m.sua(4, m.G); assert(g.guiDuyet && !m.tin().length, 'gửi duyệt: chưa có tin');
    lam(() => duyet.duyetYeuCau(P.mbManager, g.yeuCauId)); bang([m.bac(), m.tin().length], [4, 1], 'Head duyệt');
  }));
  check('76b-15 · câu 20: dòng bậc mới không hiện khi TVV đã ghi lần báo trước lúc sửa; có bản tiếng Anh', thu(() => {
    const n = biXuLy(), nd = () => JSON.stringify(lam(() => mw.myWork(loadPrincipal(n.tvv))).items.map((x: any) => x.reason ?? ''));
    chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'PH không nghe máy', ?, ?)`, n.v, demoToday(), n.tvv, new Date().toISOString()); n.sua(4); assert(!nd().includes('Bậc đã sửa'), nd());
    for (const x of [{ loai: 'vi_pham', kind: 'report_2' }, { loai: 'vi_pham', kind: 'report_4_meeting' }, { loai: 'vi_pham', kind: 'meeting_cx' }, { loai: 'vi_pham', khongNang: 1 }, { loai: 'vi_pham' }] as any[]) { const c = cauBaoPh({ ...x, sua: [4, 0] }, demoToday()), e = dichMau('en', c); assert(/Bậc đã sửa thành RP/.test(c) && /Level changed to RP/.test(e) && !/[ạ-ỹđ]/i.test(e.replace(/TVV|BPXL|\+ M/g, '')), `${c} | ${e}`); }
  }));
  check('76b-14 · câu 20: việc hiện thêm dòng bậc mới ở khung việc và danh sách; Hoàn tác thì hết', thu(() => {
    const n = biXuLy(), { myWork }: any = mw, dong = () => JSON.stringify(lam(() => myWork(loadPrincipal(n.tvv))).items.filter((x: any) => x.group === 'bao_ph_yt').map((x: any) => x.reason)), khoi = () => JSON.stringify(lam(() => gvv.xemGiaoViec(loadPrincipal(n.tvv), 'bao_ph', n.v)));
    assert(!dong().includes('Bậc đã sửa') && !khoi().includes('Bậc đã sửa'), 'trước'); n.sua(4);
    for (const x of [dong(), khoi()]) assert(/Bậc đã sửa thành RP /.test(x), x.slice(0, 900)); n.lui(4); assert(!dong().includes('Bậc đã sửa') && !khoi().includes('Bậc đã sửa'), 'Hoàn tác');
  }));
  /** Lần xử lý thứ hai của HV đang hết bậc: trả việc Trao đổi với PH của lần đó. */
  const xuLyNua = (n: any) => {
    const vp = lam(() => viol.recordViolation(n.G, { studentId: n.sid, category: 'homework', ten: 'Thiếu bài', occurredOn: demoToday() })).violation.id as number;
    const mid = lam(() => voiXacNhan(() => xu.xacNhanXuLy(n.G, n.sid, { violationIds: [vp], performedOn: demoToday(), performerName: null, note: 'Đã nhắc HV sau giờ học lần hai', tepBo: [] }))).id as number;
    return one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number;
  };
  const cacViec = (sid: number) => all('SELECT id, trang_thai t FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid).map((r) => [r.id, r.t]);
  check('76b-18 · rà: hết bậc, HV có lần xử lý mới, Head sửa bậc: việc của lần cũ không mở lại, tin chỉ nói lần mới; Hoàn tác trả đúng việc của lần sửa đó', thu(() => {
    const n = biXuLy(); n.sua(0); const v2 = xuLyNua(n); n.sua(4); bang(cacViec(n.sid), [[n.v, 'bo'], [v2, 'mo']], 'lần mới còn mở'); n.sua(0); n.sua(2); bang(cacViec(n.sid), [[n.v, 'bo'], [v2, 'mo']], 'hết bậc lần nữa rồi có lại');
    const k = biXuLy(); k.sua(0); const k2 = xuLyNua(k); lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(k.tvv), { viecIds: [k2], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); chay('DELETE FROM notifications WHERE user_id = ?', k.tvv);
    k.sua(4); bang([cacViec(k.sid), k.tin()], [[[k.v, 'bo'], [k2, 'xong']], []], 'TVV đã báo lần mới'); k.lui(4); k.sua(0); k.lui(0); bang(cacViec(k.sid), [[k.v, 'bo'], [k2, 'xong']], 'Hoàn tác không mở việc của lần cũ');
    const h = biXuLy(), m2 = chay(`INSERT INTO discipline_measures (student_id, kind, status, performed_on, owner_user_id, created_by, created_at) VALUES (?, 'report_1', 'done', ?, ?, ?, ?)`, h.sid, demoToday(), h.g, h.g, NOW), h2 = chay(`INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'RP 1.2', ?, 'mo', ?)`, m2, h.sid, demoToday(), NOW); h.sua(0); bang(cacViec(h.sid), [[h.v, 'bo'], [h2, 'bo']], 'hai lần cùng dừng'); h.lui(0); bang(cacViec(h.sid), [[h.v, 'mo'], [h2, 'mo']], 'Hoàn tác trả cả hai');
  }));
  check('76b-19 · rà: có bậc lại sau một thời gian thì việc mở với hạn mới, hạn tự chọn đã qua thì bỏ; Hoàn tác giữ hạn cũ', thu(() => {
    const han = (v: number) => { const r = one('SELECT han h, han_chon c FROM viec_bao_ph WHERE id = ?', v); return [r.h, r.c]; }, CU = '2026-01-05';
    const n = biXuLy(), moi = han(n.v)[0]; chay('UPDATE viec_bao_ph SET han = ?1, han_chon = ?1 WHERE id = ?2', CU, n.v); n.sua(0); n.sua(2); bang([n.tt(), han(n.v)], [['mo', null], [moi, null]], 'có bậc lại');
    const k = biXuLy(); chay('UPDATE viec_bao_ph SET han = ? WHERE id = ?', CU, k.v); k.sua(0); k.lui(0); bang([k.tt(), han(k.v)], [['mo', null], [CU, null]], 'Hoàn tác');
    const h = biXuLy(); chay(`UPDATE viec_bao_ph SET han_chon = '2099-01-05' WHERE id = ?`, h.v); h.sua(0); h.sua(2); bang(han(h.v), [moi, '2099-01-05'], 'hạn tự chọn còn tới');
  }));
}
