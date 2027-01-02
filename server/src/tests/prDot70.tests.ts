/**
 * PHÉP KIỂM ĐỢT 70 (N569, chủ SP 30/12 "Một Admin"): lớp học thay đổi thì MỘT Admin chi nhánh có việc con "Admin nhận thông tin", các Admin khác có một tin.
 *  1 · chọn Admin · 2 · HV mới, lộ trình, tạm dừng, lớp mới, hẹn tuần · 3 · chuyển lớp · 4 · đổi GV · 5 · kết thúc lớp, đổi khai giảng · 6 · quyền, người nghỉ.
 * Mỗi ca dùng chi nhánh riêng nên `so()` đếm tuyệt đối: mỗi Admin [việc đang mở, tin], theo thứ tự gán vai.
 */
export async function runPrDot70Tests(t: any) {
  const { check: check0, checkAsync: checkAsync0, assert, conn, P } = t; const LOC = process.env.D70, qua = (n: string) => !LOC || n.startsWith(LOC); const check = (n: string, f: any) => { if (qua(n)) check0(n, f); }, checkAsync = async (n: string, f: any) => { if (qua(n)) await checkAsync0(n, f); };
  console.log('\nĐợt 70 · Admin nhận tin và việc con "Nhận thông tin"');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts'), tl: any = await import('../worklist/tuyenLe.ts'), mgmt: any = await import('../worklist/mgmttasks.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts'), hv: any = await import('../students/trangThaiHv.ts'), hl: any = await import('../students/hangLoat.ts'), st: any = await import('../students/students.ts');
  const lenhSvc: any = await import('../classes/lenhChuyen.ts'), llt: any = await import('../classes/luatLoTrinh.ts'), pc: any = await import('../classes/phanCongGv.ts');
  const ktl: any = await import('../classes/xoaKetThucLop.ts'), sch: any = await import('../classes/schedule.ts'), xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho, voiXacNhan, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const NOW = new Date().toISOString();
  /* Tuần thử: T2 01/03/2027, thao tác Thứ Sáu 05/03; tuần kề 08/03, ba tuần sau 22/03, bốn tuần sau 29/03. */
  const T2 = '2027-03-01', T6 = cong(T2, 4), KE = cong(T2, 7), BA = cong(T2, 21), BON = cong(T2, 28), CN = (n: string) => cong(n, -1);
  let seq = 0;
  const nguoi = (...roles: [string, string[]][]) => accounts.createAccount(P.admin, { email: `d70.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot70', fullName: `Thử D70 ${seq}`, roles: roles.map(([role, branches]) => ({ role, branches })) }).userId as number;
  const ten = (u: number) => one('SELECT full_name AS n FROM users WHERE id = ?', u).n as string;
  type Cn = { id: number; ma: string; head: number; tvv: number; ad: number[] };
  /** Chi nhánh riêng của một ca: Head, TVV, `n` Admin gán lần lượt. */
  const cn = (n = 3): Cn => {
    const ma = `D7${++seq}`, id = Number(conn.prepare(`INSERT INTO branches (code, name, status, created_at) VALUES (?, ?, 'active', ?)`).run(ma, `Chi nhánh thử ${ma}`, NOW).lastInsertRowid);
    xoaNho();
    const head = nguoi(['manager', [ma]]), tvv = nguoi(['consultant', [ma]]), ad = Array.from({ length: n }, () => nguoi(['office_admin', [ma]]));
    xoaNho();
    return { id, ma, head, tvv, ad };
  };
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = (c: Cn, start = cong(T2, -70), o: { gvcn?: number; bpxl?: number } = {}) => {
    const l = intake.createClass(P.admin, { code: `${c.ma} L${++seq}`, branchId: c.id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = o.gvcn ?? nguoi(['teacher', [c.ma]]), gvbm = nguoi(['teacher', [c.ma]]), bpxl = o.bpxl ?? nguoi(['scheduler', [c.ma]]);
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    xoaNho();
    return { id: l, cn: c, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (L: Lop) => {
    const bd = cong(T2, -70), hoTen = `Học viên D70 ${++seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-D70-${seq}`, hoTen, hoTen.toLowerCase(), L.cn.id, L.cn.tvv, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, L.id, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy, ten: hoTen, L };
  };
  type Em = ReturnType<typeof em>;
  const emThi = (L: Lop) => { const x = em(L); conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`).run(cong(T2, -3), x.cy); return x; };
  type Goi = (ai: number, url: string, body?: unknown, method?: string) => Promise<any>;
  async function vaoNgay<R>(ngay: string, fn: (goi: Goi) => Promise<R>): Promise<R> {
    const cu = getConfig('demo_date');
    const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
    const goi: Goi = async (ai, url, body, method = body === undefined ? 'GET' : 'POST') => {
      if (!phien.has(ai)) {
        const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
        phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(goc + url, { method, headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, body: body === undefined ? undefined : JSON.stringify(body) });
      const x = await r.json().catch(() => null);
      if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${JSON.stringify(x)}`);
      return x;
    };
    const sangNgay = () => conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa LIKE 'quet:%'`).run();
    try { setConfig('demo_date', ngay); xoaNho(); sangNgay(); return await fn(goi); } finally { may.close(); setConfig('demo_date', cu); xoaNho(); sangNgay(); }
  }
  const lam = <R>(fn: () => R): R => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const Q = (c: Cn, u = c.head) => { xoaNho(); return loadPrincipal(u); };
  /** Việc "Admin nhận thông tin" của chi nhánh, theo thứ tự sinh. */
  const viec = (c: Cn) => all(`SELECT t.id, t.title, t.assignee_user_id AS u, t.due_date AS han, t.progress AS tt, t.note, t.class_id AS lop, t.parent_task_id AS cha, v.tuyen_loai AS loai, v.progress AS cha_tt FROM tasks t JOIN tasks v ON v.id = t.parent_task_id
      WHERE t.title LIKE 'Admin nhận thông tin%' AND t.assignee_user_id IN (SELECT ur.user_id FROM user_roles ur WHERE ur.branch_id = ?) ORDER BY t.id`, c.id);
  const mo = (c: Cn) => viec(c).filter((v) => !['done', 'stopped'].includes(v.tt));
  const tin = (u: number) => all('SELECT id, title, body, read_at, duong, loai, cua_ban AS cua, dedup_key AS k FROM notifications WHERE user_id = ? ORDER BY id', u);
  /** Mỗi Admin: [việc đang mở, số tin]. */
  const so = (c: Cn) => c.ad.map((u) => [mo(c).filter((v) => v.u === u).length, tin(u).length]);
  const chu = (c: Cn) => JSON.stringify(c.ad.map((u) => tin(u).map((x) => [x.title, x.body, x.k])));
  const kiem = (c: Cn, can: number[][], nhan: string) => assert(JSON.stringify(so(c)) === JSON.stringify(can), `${nhan}: có ${JSON.stringify(so(c))}, cần ${JSON.stringify(can)}; tin: ${chu(c)}`);
  const doc = (u: number) => { conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(new Date().toISOString(), u); };
  const xong = (u: number, id: number) => lam(() => mgmt.updateMgmtTask(loadPrincipal(u), id, { progress: 'done' }));
  const xoaTin = (c: Cn) => { for (const u of c.ad) conn.prepare('DELETE FROM notifications WHERE user_id = ?').run(u); };
  const toi = (n: string) => vaoNgay(n, async () => { lam(() => lenhSvc.quetLenhDenHan(n)); lam(() => hv.chayHenQuayLai(n, 500)); });
  /** Một việc cho Admin đầu, mỗi Admin một tin · không việc, mỗi Admin một tin · chưa có gì. */
  const VIEC = [[1, 1], [0, 1], [0, 1]], TIN = [[0, 1], [0, 1], [0, 1]], KHONG = [[0, 0], [0, 0], [0, 0]];
  const W = (n: string, h = T6) => d.tuanLich(n, h) as string;

  // ------------------------------------------------------------------ 1 · chọn một Admin
  check('70-1a · adminNhan: ít việc mở hơn thắng, bằng nhau thì gán vai sớm hơn; kiêm TVV, kiêm GV cùng bậc với Admin thường', () => {
    const c = cn(1), kiem1 = nguoi(['office_admin', [c.ma]], ['consultant', [c.ma]]), kiem2 = nguoi(['office_admin', [c.ma]], ['teacher', [c.ma]]);
    const viecMo = (u: number, n: number) => { for (let i = 0; i < n; i++) lam(() => mgmt.createMgmtTask(Q(c), { title: `D70 việc ${++seq}`, assigneeUserId: u, branchId: c.id, due: BA })); };
    bang(lam(() => nn.adminNhan(c.id)), c.ad[0], 'bằng nhau');
    viecMo(c.ad[0], 2); viecMo(kiem1, 1); bang(lam(() => nn.adminNhan(c.id)), kiem2, 'chưa việc nào');
    viecMo(kiem2, 2); bang(lam(() => nn.adminNhan(c.id)), kiem1, 'ít nhất');
    viecMo(kiem1, 1); bang(lam(() => nn.adminNhan(c.id)), c.ad[0], 'lại bằng nhau');
  });
  check('70-1b · thứ tự: không kiêm → kiêm Head / GĐCN → kiêm BPXL (chi nhánh nào cũng tính) → kiêm Quản trị, dù người sau ít việc hơn', () => {
    const c = cn(0), khac = cn(0);
    const qt = nguoi(['office_admin', [c.ma]], ['system_admin', []]), xep = nguoi(['office_admin', [c.ma]], ['scheduler', [khac.ma]]), gd = nguoi(['office_admin', [c.ma]], ['branch_director', [c.ma]]), thuong = nguoi(['office_admin', [c.ma]], ['consultant', [c.ma]]);
    lam(() => mgmt.createMgmtTask(Q(c), { title: `D70 việc ${++seq}`, assigneeUserId: thuong, branchId: c.id, due: BA }));
    const thu: number[] = [];
    for (let i = 0; i < 4; i++) thu.push(lam(() => nn.adminNhan(c.id, { tru: thu })));
    bang(thu, [thuong, gd, xep, qt]); bang(lam(() => nn.adminNhan(c.id, { tru: thu })), null, 'hết người');
  });
  check('70-1c · bỏ người bấm; người đang giữ được giữ dù bậc sau hay nhiều việc, hết vai thì thôi; chi nhánh trống, không chi nhánh, chỉ còn người bấm: không ai', () => {
    const c = cn(2), xep = nguoi(['office_admin', [c.ma]], ['scheduler', [c.ma]]);
    bang(lam(() => nn.adminNhan(c.id, { tru: [c.ad[0], null] })), c.ad[1], 'trừ người bấm');
    bang(lam(() => nn.adminNhan(c.id, { giu: [xep] })), xep, 'giữ'); bang(lam(() => nn.adminNhan(c.id, { giu: [xep], tru: [xep] })), c.ad[0], 'giữ mà vừa có việc cùng tuyến');
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'office_admin')`).run(xep);
    bang(lam(() => nn.adminNhan(c.id, { giu: [xep] })), c.ad[0], 'giữ mà hết vai');
    bang([lam(() => nn.adminNhan(cn(0).id)), lam(() => nn.adminNhan(null)), lam(() => nn.adminNhan(undefined))], [null, null, null], 'trống');
    const mot = cn(1); bang(lam(() => nn.adminNhan(mot.id, { tru: mot.ad })), null, 'chỉ còn người bấm');
  });
  check('70-1d · tài khoản khoá, đã xoá, Admin toàn hệ thống: không chọn', () => {
    const c = cn(3); conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'office_admin'), NULL, 'active', ?)`).run(nguoi(['teacher', [c.ma]]), NOW); xoaNho();
    conn.prepare(`UPDATE users SET status = 'locked' WHERE id = ?`).run(c.ad[0]); conn.prepare('UPDATE users SET deleted_at = ? WHERE id = ?').run(NOW, c.ad[1]);
    bang(lam(() => nn.adminNhan(c.id)), c.ad[2]); bang(lam(() => nn.adminNhan(c.id, { tru: [c.ad[2]] })), null);
  });

  // ------------------------------------------------------------------ 2 · các sự kiện của tuyenLe
  const nhap = (c: Cn, L: Lop, n: number, o: { tao?: boolean; ai?: number } = {}) => lam(() => intake.commitIntake(loadPrincipal(o.ai ?? c.head), { classId: L.id, taoViec: o.tao ?? true, rows: Array.from({ length: n }, () => ({ fullName: `Em D70 ${++seq}`, target: 6.5 })) }));
  await checkAsync('70-2a · HV mới vào lớp, 1 HV và 30 HV: một Admin một việc, các Admin khác một tin; hộp báo đúng người, đúng hạn; bỏ "Tạo việc" thì chỉ có tin; Hoàn tác dọn hết', async () => {
    for (const n of [1, 30]) for (const tao of [true, false]) {
      const c = cn(), L = lop(c);
      await vaoNgay(T6, async () => {
        const hop = lam(() => intake.xemTruocNhap(loadPrincipal(c.head), { classId: L.id, rows: [{ fullName: 'Em D70 xem', target: 6.5 }] })).viec.filter((v: any) => v.vai === 'Admin');
        const r = nhap(c, L, n, { tao });
        kiem(c, tao ? VIEC : TIN, `${n} HV, tạo ${tao}`);
        if (tao) {
          const v = mo(c)[0];
          bang(hop.map((x: any) => [x.viec, x.nguoi, x.han]), [['Nhận thông tin', [ten(v.u)], v.han]], 'hộp báo'); bang([v.loai, v.lop, v.han], ['hv_moi', L.id, d.hanChuNhat(T6)], 'việc');
          bang(one('SELECT COUNT(*) AS n FROM task_students WHERE task_id = ?', v.id).n, n, 'đủ HV');
        }
        lam(() => intake.hoanTacNhap(loadPrincipal(c.head), r.nhap)); kiem(c, KHONG, `Hoàn tác ${n} HV, tạo ${tao}`);
      });
    }
  });
  await checkAsync('70-2b · người bấm là Admin duy nhất: vẫn lưu được, không việc, không tin; bấm bởi một trong hai Admin thì người kia có việc', async () => {
    for (const n of [1, 2]) { const c = cn(n), L = lop(c); await vaoNgay(T6, async () => { bang(nhap(c, L, 1, { ai: c.ad[0] }).added, 1, 'lưu'); kiem(c, n === 1 ? [[0, 0]] : [[0, 0], [1, 1]], `${n} Admin`); }); }
  });
  await checkAsync('70-2c · Admin kiêm BPXL, kiêm GVCN của lớp: đã có việc vai kia thì việc Admin về người khác; chỉ còn người đó thì một việc, một tin', async () => {
    for (const vai of ['scheduler', 'teacher'] as const) for (const themAdmin of [true, false]) {
      const c = cn(0), kep = nguoi(['office_admin', [c.ma]], [vai, [c.ma]]); c.ad.push(kep); if (themAdmin) c.ad.push(nguoi(['office_admin', [c.ma]]));
      const L = lop(c, undefined, vai === 'teacher' ? { gvcn: kep } : { bpxl: kep });
      await vaoNgay(T6, async () => {
        nhap(c, L, 1); kiem(c, themAdmin ? [[0, 1], [1, 1]] : [[0, 1]], `${vai}, còn Admin khác ${themAdmin}`);
        bang(all(`SELECT 1 FROM tasks WHERE assignee_user_id = ? AND progress = 'not_started' AND parent_task_id IS NOT NULL`, kep).length, 1, 'người hai vai một việc');
      });
    }
  });
  await checkAsync('70-2d · Lộ trình mới giữ lớp, Học tiếp giữ lớp, làm ngay: có giao việc thì một việc, không thì chỉ tin; Hoàn tác dọn hết', async () => {
    for (const chon of ['lo_trinh_moi', 'hoc_tiep']) for (const tao of [true, false]) {
      const c = cn(), L = lop(c), x = emThi(L), nhan = `${chon}, tạo ${tao}`;
      await vaoNgay(T6, async () => {
        lam(() => bt.chonBuocTiepCoHoanTac(Q(c), x.cy, { chon, batDau: 'ngay', taoViec: tao, ...(chon === 'lo_trinh_moi' ? { route: 'LT2', mucTieu: '7' } : {}) }));
        kiem(c, tao ? VIEC : TIN, nhan); if (tao) bang(mo(c)[0].loai, chon, nhan);
        lam(() => bt.boChonBuocTiep(Q(c), x.cy)); kiem(c, KHONG, `Hoàn tác ${nhan}`);
      });
    }
  });
  await checkAsync('70-2e · Tạm dừng, Quay lại học: có "Tạo việc" thì một việc, không thì chỉ tin; Tạm dừng nhiều HV một lần bấm: mỗi Admin một tin', async () => {
    for (const tao of [true, false]) {
      const c = cn(), L = lop(c), x = em(L);
      await vaoNgay(T6, async () => {
        lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử', taoViec: tao })); kiem(c, tao ? VIEC : TIN, `Tạm dừng, tạo ${tao}`);
        lam(() => st.hoanTacTamDung(loadPrincipal(c.head), x.sid)); kiem(c, KHONG, 'Hoàn tác Tạm dừng');
        lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử' })); xoaTin(c);
        lam(() => hv.quayLaiHoc(loadPrincipal(c.head), x.sid, { taoViec: tao })); kiem(c, tao ? VIEC : TIN, `Quay lại học, tạo ${tao}`);
      });
    }
    const c = cn(), L = lop(c), ds = [em(L), em(L), em(L)];
    await vaoNgay(T6, async () => { lam(() => hl.chay(loadPrincipal(c.head), { viec: 'tam-dung', studentIds: ds.map((x) => x.sid) })); kiem(c, TIN, 'ba HV'); });
  });
  await checkAsync('70-2f · Kết thúc học một HV, nhiều HV, hẹn từ tuần sau: đúng một tin mỗi Admin, không việc; tới tuần không báo thêm', async () => {
    for (const kieu of ['một', 'nhiều', 'hẹn']) {
      const c = cn(), L = lop(c), ds = [em(L), em(L)];
      await vaoNgay(T6, async () => {
        if (kieu === 'một') lam(() => hv.doiTrangThai(loadPrincipal(c.head), ds[0].sid, { status: 'finished', date: T6, reason: 'Thử', huyLenh: true, taoViec: true }));
        else if (kieu === 'nhiều') lam(() => hl.chay(loadPrincipal(c.head), { viec: 'ket-thuc', studentIds: ds.map((x) => x.sid) }));
        else lam(() => lenhSvc.raLenh(loadPrincipal(c.head), { lopNguonId: L.id, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: ds[0].sid, huong: 'dung_hoc', toClassId: null, tuan: KE, lyDo: 'Thử' }] }));
        kiem(c, TIN, kieu);
      });
      if (kieu === 'hẹn') { await toi(KE); kiem(c, TIN, 'tới tuần'); }
    }
  });
  const taoLop = (c: Cn, soLop: number, tao: boolean) => lam(() => intake.taoLopHangLoat(loadPrincipal(c.head), { taoViec: tao, idempotencyKey: `d70-${++seq}`, rows: Array.from({ length: soLop }, () => ({ branchId: c.id, chuongTrinh: 'FT', loTrinh: 'LT1', so: String(9000 + (++seq % 900)) })) }));
  await checkAsync('70-2g · Lớp mới: không "Tạo việc" thì chỉ Admin có tin (GVCN, BPXL như trước: không tin); có thì một việc; tạo ba lớp một lần: các việc về cùng một Admin, Admin khác một tin', async () => {
    for (const tao of [true, false]) {
      const c = cn(), xep = nguoi(['scheduler', [c.ma]]);
      await vaoNgay(T6, async () => { bang(taoLop(c, 1, tao).ok, true); kiem(c, tao ? VIEC : TIN, `một lớp, tạo ${tao}`); bang(tin(xep).length, tao ? 1 : 0, 'BPXL như trước'); });
      const c3 = cn(); nguoi(['scheduler', [c3.ma]]);
      await vaoNgay(T6, async () => { bang(taoLop(c3, 3, tao).ok, true); kiem(c3, tao ? [[3, 3], [0, 1], [0, 1]] : TIN, `ba lớp, tạo ${tao}`); });
    }
  });

  // ---- hẹn tuần
  const LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const chon = (x: Em, body: any, ai = x.L.cn.head) => lam(() => bt.chonBuocTiepCoHoanTac(loadPrincipal(ai), x.cy, body));
  const luiMot = (x: Em) => lam(() => bt.boChonBuocTiep(loadPrincipal(x.L.cn.head), x.cy, true));
  await checkAsync('70-2h · Lộ trình mới, Học tiếp giữ lớp hẹn tuần: việc sinh ngay, hạn Chủ nhật trước tuần đó; đổi tuần thì đúng việc đó đổi hạn, đổi mô tả, giữ người, không thêm tin khi chưa đọc; Hoàn tác trả đủ; tới tuần không sinh, không báo thêm', async () => {
    for (const LUA of [LTM, { chon: 'hoc_tiep', batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true }]) {
      const c = cn(), L = lop(c), x = emThi(L);
      await vaoNgay(T6, async () => {
        chon(x, LUA); kiem(c, VIEC, `${LUA.chon}: hẹn`); const v = mo(c)[0]; bang([v.loai, v.han], [LUA.chon, CN(BA)], 'hạn');
        chon(x, { ...LUA, sua: true, batDau: BON }); kiem(c, VIEC, `${LUA.chon}: đổi tuần`);
        bang([mo(c)[0].id, mo(c)[0].u, mo(c)[0].han], [v.id, v.u, CN(BON)], 'cùng việc, cùng người'); assert(mo(c)[0].note.replace(/\u00a0/g, ' ').includes(W(BON)), `mô tả: ${mo(c)[0].note}`);
        luiMot(x); kiem(c, VIEC, `${LUA.chon}: Hoàn tác`); bang([mo(c)[0].id, mo(c)[0].han, mo(c)[0].note], [v.id, v.han, v.note], 'về như cũ');
      });
      const v0 = mo(c); await toi(BA); await toi(cong(BA, 1));
      kiem(c, VIEC, `${LUA.chon}: tới tuần`); bang(mo(c).map((v) => [v.id, v.u, v.han]), v0.map((v) => [v.id, v.u, v.han]), 'việc y nguyên');
    }
  });
  await checkAsync('70-2i · đã đọc rồi đổi tuần: mỗi Admin thêm đúng một tin "Cập nhật"; đã xong rồi đổi tuần: không việc mới, chỉ tin "Cập nhật"', async () => {
    for (const daXong of [false, true]) {
      const c = cn(), L = lop(c), x = emThi(L);
      await vaoNgay(T6, async () => {
        chon(x, LTM); if (daXong) xong(mo(c)[0].u, mo(c)[0].id); for (const u of c.ad) doc(u);
        const n0 = c.ad.map((u) => tin(u).length);
        chon(x, { ...LTM, sua: true, batDau: BON });
        bang(c.ad.map((u, i) => tin(u).slice(n0[i]).map((r) => r.title.split(' · ')[0])), c.ad.map(() => ['Cập nhật']), `xong ${daXong}: ${chu(c)}`); bang([mo(c).length, viec(c).length], [daXong ? 0 : 1, 1], `xong ${daXong}: việc`);
      });
    }
  });
  await checkAsync('70-2k · huỷ hẹn: việc dừng, việc chính dừng, tin chưa đọc gỡ; chọn lại đúng hẹn đó thì việc cũ mở lại, không việc thứ hai', async () => {
    const c = cn(), L = lop(c), x = emThi(L);
    await vaoNgay(T6, async () => {
      chon(x, LTM); const v = mo(c)[0];
      lam(() => bt.boChonBuocTiep(loadPrincipal(c.head), x.cy)); kiem(c, KHONG, 'huỷ'); bang(viec(c).map((r) => [r.tt, r.cha_tt]), [['stopped', 'stopped']], 'dừng cả việc chính');
      chon(x, LTM); kiem(c, VIEC, 'chọn lại'); bang([mo(c)[0].id, viec(c).length], [v.id, 1]);
    });
  });
  await checkAsync('70-2o · đang hẹn (giữ lớp, sang lớp khác) mà HV Kết thúc học: việc Admin dừng, mỗi Admin một tin Kết thúc học; Hoàn tác thì việc, tin y như trước', async () => {
    for (const chonGi of ['lo_trinh_moi', 'hoc_tiep']) for (const sang of [false, true]) {
      const c = cn(), A = lop(c), B = lop(c), x = emThi(A), nhan = `${chonGi}, ${sang ? 'lớp khác' : 'giữ lớp'}`;
      const anh = () => JSON.stringify([viec(c).map((v) => [v.id, v.u, v.han, v.tt, v.cha_tt]), c.ad.map((u) => tin(u).map((r) => [r.title, r.body, r.duong]))]);
      const chay = (viecLam: string) => { const r = lam(() => voiXacNhan(() => hl.chay(Q(c), { viec: viecLam, studentIds: [x.sid], date: T6 }))) as any; assert(!r.failed.length, `${nhan}: ${JSON.stringify(r.failed)}`); };
      await vaoNgay(T6, async () => {
        chon(x, { ...LTM, chon: chonGi, ...(chonGi === 'hoc_tiep' ? { route: undefined, monDangKy: undefined } : {}), ...(sang ? { lopMoiId: B.id } : {}) }); kiem(c, VIEC, nhan);
        const truoc = anh();
        chay('ket-thuc'); kiem(c, TIN, `${nhan}: Kết thúc học`); for (const u of c.ad) assert(tin(u)[0].title.startsWith('Kết thúc học'), chu(c));
        chay('hoan-tac-ket-thuc'); assert(anh() === truoc, `${nhan}: Hoàn tác: ${anh()} ≠ ${truoc}`);
      });
    }
  });
  await checkAsync('70-2l · đang chờ mà Admin giữ việc hết vai: việc sang Admin khác, người đó một tin; giao tay cho người khác rồi đổi tuần thì giữ người', async () => {
    const c = cn(), L = lop(c), x = emThi(L), v = await vaoNgay(T6, async () => { chon(x, LTM); return mo(c)[0]; });
    await vaoNgay(T6, async () => {
      lam(() => voiXacNhan(() => accounts.setRoles(P.admin, c.ad[0], [{ role: 'teacher', branches: [c.ma] }])));
      bang(mo(c).map((r) => [r.id, r.u]), [[v.id, c.ad[1]]], 'sang Admin khác'); bang(tin(c.ad[1]).filter((r) => r.title.startsWith('Việc mới')).length, 1, chu(c));
    });
    const c2 = cn(), x2 = emThi(lop(c2));
    await vaoNgay(T6, async (goi) => {
      chon(x2, LTM); const id = mo(c2)[0].id; await goi(c2.head, `/mgmt-tasks/${id}`, { assigneeUserId: c2.ad[2] }, 'PATCH');
      chon(x2, { ...LTM, sua: true, batDau: BON }); bang(mo(c2).map((r) => [r.id, r.u, r.han]), [[id, c2.ad[2], CN(BON)]], 'giao tay');
    });
  });
  await checkAsync('70-2m · hẹn đặt trước Đợt 70 (chưa kể Admin): xét lại, tới tuần không sinh bù, không báo; người dùng đổi hẹn thì Admin có việc, có tin', async () => {
    for (const doi of [false, true]) {
      const c = cn(), L = lop(c), x = emThi(L);
      await vaoNgay(T6, async () => {
        chon(x, LTM);
        /* Dựng lại đúng như bản cũ: không việc, không tin, hẹn không có ô Admin. */
        for (const v of viec(c)) { for (const [b, k] of [['task_students', 'task_id'], ['task_history', 'task_id'], ['tasks', 'id']]) conn.prepare(`DELETE FROM ${b} WHERE ${k} = ?`).run(v.id); conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`).run(v.id); }
        xoaTin(c);
        const vh = JSON.parse(one('SELECT buoc_tiep_json AS j FROM learning_cycles WHERE id = ?', x.cy).j); delete vh.viecHen.vai[tl.DAU_ADMIN]; vh.viecHen.nhan = vh.viecHen.nhan.filter((u: number) => !c.ad.includes(u));
        conn.prepare('UPDATE learning_cycles SET buoc_tiep_json = ? WHERE id = ?').run(JSON.stringify(vh), x.cy);
        const vhSvc: any = await import('../worklist/viecHen.ts'); lam(() => vhSvc.xetLaiHen(null, { hv: [x.sid] })); kiem(c, KHONG, 'xét lại');
        if (doi) { chon(x, { ...LTM, sua: true, batDau: BON }); kiem(c, VIEC, 'đổi hẹn'); bang(mo(c)[0].han, CN(BON)); }
      });
      if (!doi) { await toi(BA); kiem(c, KHONG, 'tới tuần'); }
    }
  });
  await checkAsync('70-2n · Quay lại học hẹn tuần, có và không "Tạo việc": việc hoặc tin sinh ngay; huỷ hẹn dọn; tới tuần không báo thêm', async () => {
    for (const tao of [true, false]) {
      const c = cn(), x = em(lop(c));
      await vaoNgay(T6, async () => {
        lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử' })); xoaTin(c);
        const hen = () => lam(() => hv.quayLaiHoc(loadPrincipal(c.head), x.sid, { cach: 'hoc_tiep', tuan: BA, taoViec: tao }));
        hen(); kiem(c, tao ? VIEC : TIN, `hẹn, tạo ${tao}`); if (tao) bang(mo(c)[0].han, CN(BA));
        lam(() => hv.suaHenQuayLai(loadPrincipal(c.head), x.sid, 'huy')); kiem(c, KHONG, `huỷ, tạo ${tao}`);
        hen(); xoaNho();
      });
      const n = so(c); await toi(BA); kiem(c, n, `tới tuần, tạo ${tao}`);
    }
  });

  // ------------------------------------------------------------------ 3 · chuyển lớp
  const chuyen = (goi: Goi, x: Em, B: Lop, tuan: string, them = {}, ai = x.L.cn.head) => goi(ai, `/students/${x.sid}/transfer`, { toClassId: B.id, huong: 'chuyen_lop', tuan, lyDo: 'Thử', ...them });
  const lenhCua = (x: Em) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid)?.id as number;
  const raLo = (c: Cn, A: Lop, cap: [Em, Lop][], tuan = BA, boiCanh = 'giua-khoa') => { const r = lam(() => lenhSvc.raLenh(loadPrincipal(c.head), { lopNguonId: A.id, boiCanh, tuanChung: null, dongs: cap.map(([x, B]) => ({ studentId: x.sid, huong: boiCanh === 'cuoi-khoa' ? 'len_lop' : 'chuyen_lop', toClassId: B.id, tuan, lyDo: 'Thử', mucTieu: 6.5 })) })); bang(r.failed, [], 'ra quyết định'); return r; };
  await checkAsync('70-3a · Chuyển lớp một HV từ tuần sau: một việc trong tuyến Chuyển lớp, hạn Chủ nhật trước tuần vào, mô tả có lớp cũ, lớp mới, tuần, HV; hộp báo đúng người, đúng hạn; tới tuần không thêm gì', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A);
    await vaoNgay(T6, async (goi) => {
      const hop = lam(() => llt.xemChuyenLop(loadPrincipal(c.head), x.sid, B.id)).seGiao.viecGiao[BA].filter((v: any) => v.vai === 'Admin');
      await chuyen(goi, x, B, BA); kiem(c, VIEC, 'hẹn'); const v = mo(c)[0];
      bang([v.loai, v.lop, v.han], ['chuyen_lop', B.id, CN(BA)]); for (const s of [A.ma, B.ma, W(BA), x.ten]) assert(v.note.replace(/\u00a0/g, ' ').includes(s), `mô tả thiếu ${s}: ${v.note}`);
      bang(hop.map((h: any) => [h.nguoi, h.han]), [[[ten(v.u)], v.han]], 'hộp báo');
    });
    const v0 = mo(c); await toi(BA); await toi(cong(BA, 1)); kiem(c, VIEC, 'tới tuần'); bang(mo(c).map((v) => [v.id, v.u, v.han]), v0.map((v) => [v.id, v.u, v.han]));
  });
  await checkAsync('70-3b · 25 HV sang ba lớp cùng chi nhánh trong một lần (giữa khoá, Cuối khoá): một việc, mỗi Admin khác một tin; thêm HV cùng ngày vào việc đang mở', async () => {
    for (const boiCanh of ['giua-khoa', 'cuoi-khoa']) {
      const c = cn(), A = lop(c), dich = [lop(c), lop(c), lop(c)], ds = Array.from({ length: 25 }, () => em(A)), them = em(A);
      if (boiCanh === 'cuoi-khoa') for (const [L, ma] of [[A, 'FOU'], ...dich.map((B) => [B, 'BE'])] as [Lop, string][]) conn.prepare('UPDATE classes SET is_fast_track = 0, route = NULL, kind = ?, programme_code = ? WHERE id = ?').run(ma, ma, L.id);
      await vaoNgay(T6, async () => {
        raLo(c, A, ds.map((x, i) => [x, dich[i % 3]]), BA, boiCanh); kiem(c, VIEC, boiCanh); bang(one('SELECT COUNT(*) AS n FROM task_students WHERE task_id = ?', mo(c)[0].id).n, 25, 'đủ HV');
        const id = mo(c)[0].id; raLo(c, A, [[them, dich[0]]], BA, boiCanh); bang(mo(c).map((v) => v.id), [id], `${boiCanh}: thêm HV cùng ngày`); assert(mo(c)[0].note.includes(them.ten), 'mô tả có HV mới');
      });
    }
  });
  await checkAsync('70-3c · một lần chuyển sang hai chi nhánh: mỗi chi nhánh một việc; lớp cũ khác chi nhánh: việc của Admin chi nhánh lớp mới, Admin chi nhánh lớp cũ mỗi người một tin', async () => {
    const k = cn(), k2 = cn(), A2 = lop(k), B2 = lop(k), D2 = lop(k2);
    await vaoNgay(T6, async (goi) => { const x = em(A2), y = em(A2); await chuyen(goi, x, B2, BA, { luot: 'luot-d70-hai-cn' }); await chuyen(goi, y, D2, BA, { luot: 'luot-d70-hai-cn' }); kiem(k2, VIEC, 'chi nhánh lớp mới'); kiem(k, VIEC, 'chi nhánh lớp cũ, cũng là lớp mới của HV kia'); });
    const m = cn(), m2 = cn(), A3 = lop(m), D3 = lop(m2);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, em(A3), D3, BA); kiem(m2, VIEC, 'lớp mới'); kiem(m, TIN, 'lớp cũ chỉ tin'); });
  });
  await checkAsync('70-3d · huỷ, đổi lớp, đổi tuần, khôi phục: đúng việc đó dừng, đổi, mở lại; việc chính không đứng mở khi HV cuối huỷ; đã xong rồi đổi tuần: một tin "Cập nhật", không việc mới', async () => {
    const c = cn(), A = lop(c), B = lop(c), D = lop(c), x = em(A), y = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const id = mo(c)[0].id;
      await chuyen(goi, x, D, BA); bang(mo(c).map((v) => [v.id, v.lop]), [[id, D.id]], 'đổi lớp'); await chuyen(goi, x, D, BON); bang(mo(c).map((v) => [v.id, v.han]), [[id, CN(BON)]], 'đổi tuần'); kiem(c, VIEC, 'đổi khi chưa đọc: không thêm tin');
      const l = lenhCua(x); lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), l)); kiem(c, KHONG, 'huỷ'); bang(viec(c).map((v) => [v.tt, v.cha_tt]), [['stopped', 'stopped']], 'huỷ: việc chính cũng dừng');
      lam(() => lenhSvc.khoiPhucLenh(loadPrincipal(c.head), [l])); kiem(c, VIEC, 'khôi phục'); bang([mo(c)[0].id, viec(c).length], [id, 1]);
      await chuyen(goi, y, B, BA); lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), l)); bang(mo(c).length, 1, 'còn HV khác thì việc còn'); lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(y))); bang(mo(c).length, 0, 'HV cuối huỷ');
    });
    const c2 = cn(), A2 = lop(c2), B2 = lop(c2), z = em(A2);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, z, B2, BA); xong(mo(c2)[0].u, mo(c2)[0].id); for (const u of c2.ad) doc(u); const n0 = c2.ad.map((u) => tin(u).length);
      await chuyen(goi, z, B2, BON); bang(c2.ad.map((u, i) => tin(u).slice(n0[i]).map((r) => r.title.split(' · ')[0])), c2.ad.map(() => ['Cập nhật']), chu(c2)); bang([mo(c2).length, viec(c2).length], [0, 1]);
    });
  });
  await checkAsync('70-3e · "Ngay hôm nay", bỏ "Cần bàn giao": chỉ tin, mỗi Admin một; nhiều HV cùng lượt một tin; Hoàn tác gỡ', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A), htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
    await vaoNgay(T6, async (goi) => { const r = await chuyen(goi, x, B, T6); kiem(c, TIN, 'ngay'); lam(() => htcn.hoanTacChuyenNgay(loadPrincipal(c.head), x.sid, r.dao)); kiem(c, KHONG, 'Hoàn tác'); });
    const c2 = cn(), A2 = lop(c2), B2 = lop(c2);
    await vaoNgay(T6, async (goi) => { for (const y of [em(A2), em(A2), em(A2)]) await chuyen(goi, y, B2, T6, { luot: 'luot-d70-ngay' }); kiem(c2, TIN, 'ba HV cùng lượt'); });
    const c3 = cn(), A3 = lop(c3), B3 = lop(c3);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, em(A3), B3, BA, { banGiao: false }); kiem(c3, TIN, 'bỏ Cần bàn giao'); });
    await toi(BA); kiem(c3, TIN, 'bỏ Cần bàn giao, tới tuần');
  });
  await checkAsync('70-3f · Lộ trình mới, Học tiếp sang lớp khác hẹn tuần: Admin một việc, GVCN lớp mới giữ việc của mình (N559), không ai trùng tin; hộp báo một dòng Admin; huỷ dọn; Hoàn tác huỷ trả lại', async () => {
    for (const chonGi of ['lo_trinh_moi', 'hoc_tiep']) {
      const c = cn(), A = lop(c), B = lop(c), x = emThi(A), LUA = { ...LTM, chon: chonGi, ...(chonGi === 'hoc_tiep' ? { route: undefined, monDangKy: undefined } : {}), lopMoiId: B.id };
      await vaoNgay(T6, async () => {
        if (chonGi === 'lo_trinh_moi') bang(lam(() => bt.xemTruocLoTrinhMoi(loadPrincipal(c.head), x.cy, LUA)).viec.filter((v: any) => v.vai === 'Admin').map((v: any) => [v.nguoi, v.han]), [[[ten(c.ad[0])], CN(BA)]], 'hộp báo');
        chon(x, LUA); kiem(c, VIEC, chonGi); const id = mo(c)[0].id;
        bang(all(`SELECT 1 FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE 'GVCN nhận thông tin%' AND t.progress = 'not_started'`, x.sid).length, chonGi === 'lo_trinh_moi' ? 1 : 0, 'việc GVCN như trước');
        lam(() => bt.boChonBuocTiep(loadPrincipal(c.head), x.cy)); kiem(c, KHONG, `${chonGi}: huỷ`); chon(x, LUA); kiem(c, VIEC, `${chonGi}: Hoàn tác huỷ`); bang(mo(c)[0].id, id);
      });
      await toi(BA); kiem(c, VIEC, `${chonGi}: tới tuần`);
    }
  });
  await checkAsync('70-3g · Admin kiêm BPXL đang nhận việc của lớp đến: một việc, một tin, việc Admin về người khác; hẹn rồi đổi thành ngay: việc dừng, một tin', async () => {
    const c = cn(0), kep = nguoi(['office_admin', [c.ma]], ['scheduler', [c.ma]]); c.ad.push(kep, nguoi(['office_admin', [c.ma]]));
    const A = lop(c), B = lop(c, undefined, { bpxl: kep }), x = em(A);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, x, B, BA); kiem(c, [[0, 1], [1, 1]], 'hẹn'); bang(one(`SELECT COUNT(*) AS n FROM viec_nhan_tin WHERE trang_thai = 'mo' AND COALESCE(phu_trach_id, nguoi_luat) = ?`, kep).n, 1, 'giữ việc BPXL'); });
    const c2 = cn(), A2 = lop(c2), B2 = lop(c2), y = em(A2);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, y, B2, BA); await chuyen(goi, y, B2, T6); kiem(c2, TIN, 'đổi thành ngay'); });
  });

  await checkAsync('70-3h · Lộ trình mới làm ngay sang lớp khác, có "Tạo việc": Admin một việc như GVCN, Admin khác một tin; Quay lại học ngay sang lớp chi nhánh khác: Admin chi nhánh cũ mỗi người một tin', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = emThi(A);
    await vaoNgay(T6, async () => { chon(x, { chon: 'lo_trinh_moi', route: 'LT2', batDau: 'ngay', mucTieu: '7', lopMoiId: B.id, taoViec: true }); kiem(c, VIEC, 'Lộ trình mới'); });
    const c2 = cn(), c3 = cn(), y = em(lop(c2)), D = lop(c3);
    await vaoNgay(T6, async () => {
      lam(() => hv.doiTrangThai(loadPrincipal(c2.head), y.sid, { status: 'inactive', date: T6, reason: 'Thử' })); xoaTin(c2);
      lam(() => hv.quayLaiHoc(P.admin, y.sid, { cach: 'hoc_tiep', lopMoiId: D.id, taoViec: true })); kiem(c3, VIEC, 'chi nhánh mới'); kiem(c2, TIN, 'chi nhánh cũ');
    });
  });
  await checkAsync('70-3i · một lần bấm Quay lại học ba HV, có "Tạo việc": mỗi việc chính một việc, cùng một Admin; Admin khác một tin gộp', async () => {
    const c = cn(), L = lop(c), ds = [em(L), em(L), em(L)];
    await vaoNgay(T6, async () => {
      for (const x of ds) lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử' })); xoaTin(c);
      for (const x of ds) lam(() => hv.quayLaiHoc(loadPrincipal(c.head), x.sid, { taoViec: true, luot: 'luot-d70-ba-hv' }));
      kiem(c, [[3, 3], [0, 1], [0, 1]], 'ba HV');
    });
  });

  // ------------------------------------------------------------------ 4 · đổi GV
  const luuGv = (c: Cn, ls: { L: Lop; mon: string[]; u: number; tao?: boolean }[], ngay = false) => lam(() => pc.luuPhanCong(loadPrincipal(c.head), { hieuLuc: ngay ? { loai: 'hom-nay' } : { loai: 'tuan', tuanId: week.ensurePeriod(BA).id }, lop: ls.map(({ L, mon, u, tao = true }) => ({ classId: L.id, banGiao: Object.fromEntries(mon.map((m) => [m, tao])),
    slots: [{ userId: L.gvcn, skill: null, isCore: true }, ...['listening', 'reading', 'writing', 'speaking'].map((m) => ({ userId: mon.includes(m) ? u : one(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND skill = ? AND status = 'active'`, L.id, m)?.u, skill: m, isCore: false })).filter((s) => s.userId)] })) }));
  const lopBa = (c: Cn) => { const L = lop(c); for (const m of ['listening', 'writing']) cho(L.gvbm, L.id, 0, m); cho(L.gvcn, L.id, 0, 'speaking'); xoaNho(); return L; };
  await checkAsync('70-4a · đổi 1 môn, đổi 3 môn cùng lần lưu: một việc trong tuyến Đổi GV, hạn Chủ nhật trước tuần đó; lưu thêm khi việc còn mở: vào việc đó; Hoàn tác, huỷ lịch dọn hết', async () => {
    for (const mon of [['reading'], ['listening', 'reading', 'writing']]) {
      const c = cn(), L = lopBa(c), gv = nguoi(['teacher', [c.ma]]);
      await vaoNgay(T6, async () => {
        const r = luuGv(c, [{ L, mon, u: gv }]); kiem(c, VIEC, `${mon.length} môn`); bang([mo(c)[0].loai, mo(c)[0].lop, mo(c)[0].han], ['doi_gv', L.id, CN(BA)]);
        lam(() => pc.hoanTacLuu(loadPrincipal(c.head), { lo: r.lo })); kiem(c, KHONG, `Hoàn tác ${mon.length} môn`);
      });
    }
    const c = cn(), L = lopBa(c), gv = nguoi(['teacher', [c.ma]]);
    await vaoNgay(T6, async () => {
      luuGv(c, [{ L, mon: ['reading'], u: gv }]); const id = mo(c)[0].id; luuGv(c, [{ L, mon: ['listening'], u: gv }]); bang(mo(c).map((v) => v.id), [id], 'lưu thêm'); assert(mo(c)[0].note.includes(ten(gv)), 'mô tả có GV mới');
      lam(() => pc.huyCho(loadPrincipal(c.head), all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, L.id).map((r) => r.id))); bang([mo(c).length, viec(c)[0].cha_tt], [0, 'stopped'], 'huỷ lịch đổi');
    });
  });
  await checkAsync('70-4b · nhiều lớp cùng chi nhánh trong một lần lưu: mỗi việc chính một việc, cùng một Admin; không tích thì mỗi Admin một tin; đổi rồi đổi lại trong ngày: hết việc', async () => {
    const c = cn(), ls = [lopBa(c), lopBa(c)], gv = nguoi(['teacher', [c.ma]]);
    await vaoNgay(T6, async () => { luuGv(c, ls.map((L) => ({ L, mon: ['reading'], u: gv }))); bang([mo(c).length, new Set(mo(c).map((v) => v.u)).size], [2, 1]); for (const u of c.ad.slice(1)) bang(tin(u).length, 1, chu(c)); });
    const c2 = cn(), L2 = lopBa(c2), gv2 = nguoi(['teacher', [c2.ma]]);
    await vaoNgay(T6, async () => { luuGv(c2, [{ L: L2, mon: ['reading'], u: gv2, tao: false }]); kiem(c2, TIN, 'không tích'); });
    const c3 = cn(), L3 = lopBa(c3), gv3 = nguoi(['teacher', [c3.ma]]);
    await vaoNgay(T6, async () => { luuGv(c3, [{ L: L3, mon: ['reading'], u: gv3 }], true); bang(mo(c3).length, 1, 'đổi ngay'); luuGv(c3, [{ L: L3, mon: ['reading'], u: L3.gvbm, tao: false }], true); bang(mo(c3).length, 0, 'đổi lại'); });
  });
  await checkAsync('70-4c · nhiều lớp một lần lưu, không tích "Tạo việc": mỗi Admin một tin gộp; Hoàn tác cả lần lưu gỡ hết; số câu của Admin không theo số lớp', async () => {
    const dem = async (n: number): Promise<number[]> => {
      const c = cn(), ls = Array.from({ length: n }, () => lopBa(c)), gv = nguoi(['teacher', [c.ma]]);
      return vaoNgay(T6, async () => {
        const r = luuGv(c, ls.map((L) => ({ L, mon: ['reading'], u: gv, tao: false }))) as any; kiem(c, TIN, `${n} lớp`);
        for (const u of c.ad) bang(tin(u)[0].title, `Đổi GV · ${n} lớp`);
        const a = soCauSql(); lam(() => pc.hoanTacLuu(loadPrincipal(c.head), { lo: r.lo })); const b = soCauSql() - a; kiem(c, KHONG, `${n} lớp: Hoàn tác`);
        return [b];
      });
    };
    const [[hai], [nam]] = [await dem(2), await dem(5)];
    console.log(`    (đo: Hoàn tác không tích 2 lớp ${hai} câu · 5 lớp ${nam} câu)`);
    assert(nam - hai <= 6, `Hoàn tác 5 lớp ${nam} câu, 2 lớp ${hai} câu`);
  });

  await checkAsync('70-4d · Đợt 78b: việc Đổi GV lưu trước N589 (ô chưa có GV cũ ghi "—") mà lịch không đổi thì Admin không nhận thêm tin', async () => {
    const c = cn(), L = lopBa(c), gv = nguoi(['teacher', [c.ma]]), { dongBoAdminDoi } = await import('../worklist/viecAdmin.ts');
    await vaoNgay(T6, async () => {
      const dong = () => lam(() => dongBoAdminDoi(all('SELECT id FROM doi_phan_cong WHERE class_id = ?', L.id).map((r) => r.id as number), c.head));
      luuGv(c, [{ L, mon: ['reading'], u: gv }]); conn.prepare('UPDATE doi_phan_cong SET nguoi_cu = NULL WHERE class_id = ?').run(L.id); dong();
      const v = mo(c)[0]; assert(v.note.includes(': – → '), `tiền đề: ${v.note}`);
      conn.prepare('UPDATE tasks SET note = ? WHERE id = ?').run(v.note.replaceAll(': – → ', ': — → '), v.id); conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ?').run(NOW, v.u);
      const truoc = chu(c); dong(); bang(chu(c), truoc, 'tin của Admin');
    });
  });

  // ------------------------------------------------------------------ 5 · chỉ tin
  await checkAsync('70-5a · Kết thúc lớp: mỗi Admin một tin "Lớp … đã kết thúc", bấm mở trang lớp; N606: GVCN, GV bộ môn cũng một tin như vậy, không việc; CVXL, người bấm không; hệ thống tự đóng lớp: không tin; Mở lại lớp gỡ tin chưa đọc', async () => {
    const c = cn(), L = lop(c);
    await vaoNgay(T6, async () => {
      lam(() => voiXacNhan(() => ktl.ketThucLop(loadPrincipal(c.head), L.id))); kiem(c, TIN, 'kết thúc'); const r = tin(c.ad[0])[0]; bang([r.title, r.duong, r.cua], [`Lớp ${L.ma} đã kết thúc`, `/hoc-vien/lop/${L.id}`, 0]);
      const { KIND_DA_BO_CHUONG } = await import('../migrate/prChuongTinBo.ts'); assert(!(KIND_DA_BO_CHUONG as readonly string[]).includes(one('SELECT kind FROM notifications WHERE id = ?', r.id).kind), 'khởi động máy chủ không được đánh dấu tin này đã đọc');
      bang([L.gvcn, L.gvbm].map((u) => tin(u).map((x) => [x.title, x.duong])), [[[`Lớp ${L.ma} đã kết thúc`, `/hoc-vien/lop/${L.id}`]], [[`Lớp ${L.ma} đã kết thúc`, `/hoc-vien/lop/${L.id}`]]], 'GV của lớp'); bang([L.bpxl, c.head].map((u) => tin(u).length), [0, 0], 'CVXL, người bấm');
      bang(all('SELECT id FROM tasks WHERE assignee_user_id IN (?, ?)', L.gvcn, L.gvbm).length, 0, 'GV không thêm việc'); lam(() => ktl.moLaiLop(loadPrincipal(c.head), L.id)); kiem(c, KHONG, 'mở lại'); bang([L.gvcn, L.gvbm].map((u) => tin(u).length), [0, 0], 'mở lại gỡ tin GV');
      lam(() => ktl.ketThucLop(null, L.id, { lyDo: 'Tự động' })); kiem(c, KHONG, 'hệ thống'); bang([L.gvcn, L.gvbm].map((u) => tin(u).length), [0, 0], 'hệ thống tự đóng: GV không tin');
    });
  });
  await checkAsync('70-5c · Kết thúc lớp còn HV: HV kết thúc học theo, mỗi Admin chỉ có tin "Lớp … đã kết thúc", không thêm tin Kết thúc học; N606: GV của lớp cũng đúng một tin đó', async () => {
    const c = cn(), L = lop(c); em(L); em(L);
    await vaoNgay(T6, async () => {
      lam(() => voiXacNhan(() => ktl.ketThucLop(loadPrincipal(c.head), L.id))); kiem(c, TIN, 'kết thúc lớp còn HV');
      for (const u of c.ad) bang(tin(u)[0].title, `Lớp ${L.ma} đã kết thúc`); for (const u of [L.gvcn, L.gvbm]) bang(tin(u).map((r) => r.title), [`Lớp ${L.ma} đã kết thúc`], 'GV một tin');
    });
  });
  await checkAsync('70-5b · đổi ngày khai giảng: mỗi Admin một tin, ghi tuần cũ → tuần mới; đổi tiếp khi chưa đọc: vẫn một tin; đổi lại như cũ trong ngày: gỡ; N606: GVCN, GV bộ môn cũng vậy, CVXL không; đổi ô khác không tin', async () => {
    const c = cn(), L = lop(c, BA), dat = (n: string) => lam(() => sch.setClassProgress(loadPrincipal(c.head), L.id, { startPeriodId: week.ensurePeriod(n).id }));
    await vaoNgay(T6, async () => {
      dat(BON); kiem(c, TIN, 'đổi'); bang(tin(c.ad[0]).map((r) => [r.title.replace(/\u00a0/g, ' '), r.duong, r.cua]), [[`${L.ma} · khai giảng ${W(BA)} → ${W(BON)}`, `/hoc-vien/lop/${L.id}`, 0]]);
      dat(KE); kiem(c, TIN, 'đổi tiếp'); assert(tin(c.ad[0])[0].title.replace(/\u00a0/g, ' ').includes(`${W(BA)} → ${W(KE)}`), tin(c.ad[0])[0].title); bang([L.gvcn, L.gvbm, L.bpxl].map((u) => tin(u).map((x) => x.title)), [[tin(c.ad[0])[0].title], [tin(c.ad[0])[0].title], []], 'GV, CVXL');
      dat(BA); kiem(c, KHONG, 'đổi lại như cũ'); bang([L.gvcn, L.gvbm].map((u) => tin(u).length), [0, 0], 'đổi lại: gỡ tin GV'); dat(BA); kiem(c, KHONG, 'không đổi gì');
    });
  });

  // ------------------------------------------------------------------ 6 · quyền, người nghỉ, chỗ hiện
  await checkAsync('70-6a · Admin giữ việc đọc tiến trình chuyển lớp dù lớp cũ ở chi nhánh khác, chỉ đọc, không mở được hồ sơ HV; Admin cùng chi nhánh không giữ việc, Admin chi nhánh khác: chặn; giao việc cho người khác thì quyền đi theo', async () => {
    const c = cn(), c2 = cn(), la = cn(1), A = lop(c), B = lop(c2), x = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const v = mo(c2)[0], url = `/tuyen/chuyen_lop_lo/${lenhCua(x)}`;
      const ma = async (u: number, duong: string, body?: unknown, m?: string) => { try { await goi(u, duong, body, m); return 200; } catch (e: any) { return Number(/→ (\d+)/.exec(e.message)?.[1]); } };
      const r = await goi(v.u, url); assert(r.buoc.length >= 3, 'có bước'); for (const b of r.buoc) bang([b.chiTiet, b.viec, b.coNoiDung], [null, null, false], `bước ${b.khoa}`);
      bang([await ma(la.ad[0], url), await ma(c2.ad[1], url), await ma(v.u, `${url}/theo-doi`, {})], [404, 404, 404], 'chặn'); assert([403, 404].includes(await ma(v.u, `/students/${x.sid}`)), 'hồ sơ HV chi nhánh khác');
      conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(c2.ad[1], v.id); xoaNho(); bang([await ma(v.u, url), await ma(c2.ad[1], url)], [404, 200], 'giao người khác');
    });
  });
  await checkAsync('70-6b · Admin đang giữ việc Chuyển lớp, Đổi GV mà hết vai hoặc xoá tài khoản: việc sang Admin khác của chi nhánh như việc BPXL; không còn Admin nào thì việc dừng, không về Head', async () => {
    for (const cach of ['hết vai', 'xoá']) for (const n of [2, 1]) {
      const c = cn(n), A = lop(c), B = lop(c), x = em(A);
      await vaoNgay(T6, async (goi) => {
        await chuyen(goi, x, B, BA); const v = mo(c)[0];
        if (cach === 'xoá') lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, v.u))); else lam(() => voiXacNhan(() => accounts.setRoles(P.admin, v.u, [{ role: 'teacher', branches: [c.ma] }])));
        const nay = one('SELECT assignee_user_id AS u, progress AS tt FROM tasks WHERE id = ?', v.id); if (n === 2) bang([nay.u, nay.tt], [c.ad[1], 'not_started'], cach); else { bang(nay.tt, 'stopped', `${cach}, hết Admin`); assert(nay.u !== c.head, 'không về Head'); }
      });
    }
  });
  /* Ba tuyến hẹn tuần, mỗi tuyến: việc của lần làm đầu và một lần sửa sau đó (đổi tuần, thêm môn). */
  const LUONG: Record<string, (c: Cn, goi: Goi) => { lam: () => unknown; sua: () => unknown; han: string; tienTrinh?: () => string }> = {
    lo_trinh_moi: (c) => { const x = emThi(lop(c)); return { lam: () => chon(x, LTM), sua: () => chon(x, { ...LTM, sua: true, batDau: BON }), han: CN(BON) }; },
    chuyen_lop: (c, goi) => { const A = lop(c), B = lop(c), x = em(A); return { lam: () => chuyen(goi, x, B, BA), sua: () => chuyen(goi, x, B, BON), han: CN(BON), tienTrinh: () => `/tuyen/chuyen_lop_lo/${lenhCua(x)}` }; },
    doi_gv: (c) => { const L = lopBa(c), gv = nguoi(['teacher', [c.ma]]); return { lam: () => luuGv(c, [{ L, mon: ['reading'], u: gv }]), sua: () => luuGv(c, [{ L, mon: ['listening'], u: gv }]), han: CN(BA) }; },
  };
  /** Mọi tin của việc `id` gửi `u`. */
  const tinViec = (u: number, id: number) => tin(u).filter((r) => String(r.k).startsWith(`gv:van_hanh:${id}:`));
  const phuTrach = (id: number) => one('SELECT assignee_user_id AS u, due_date AS han, progress AS tt FROM tasks WHERE id = ?', id);
  const theoDoiTay = (id: number, u: number) => !!one(`SELECT 1 AS co FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`, id, u);
  await checkAsync('70-6e · Admin giữ việc chuyển phụ trách cho Admin khác, BPXL, TVV, GV, người chi nhánh khác: người mới đúng một tin được giao việc, người chuyển theo dõi, các Admin còn lại vẫn đúng một tin; Hoàn tác trả đủ; sửa quyết định sau đó giữ người mới', async () => {
    const ai: Record<string, (c: Cn) => number> = { 'Admin khác': (c) => c.ad[1], 'chi nhánh khác': () => nguoi(['scheduler', [cn(0).ma]]), BPXL: (c) => nguoi(['scheduler', [c.ma]]), TVV: (c) => c.tvv, GV: (c) => nguoi(['teacher', [c.ma]]) };
    for (const [tuyen, dung] of Object.entries(LUONG)) for (const [vai, chonAi] of Object.entries(ai).slice(0, tuyen === 'chuyen_lop' ? 5 : 2)) {
      const c = cn(), moi = chonAi(c), nhan = `${tuyen}, sang ${vai}`, conLai = c.ad.slice(1).filter((u) => u !== moi);
      await vaoNgay(T6, async (goi) => {
        const l = dung(c, goi); await l.lam(); kiem(c, VIEC, nhan);
        const id = mo(c)[0].id, giu = c.ad[0], sangNguoi = () => goi(giu, `/mgmt-tasks/${id}`, { assigneeUserId: moi }, 'PATCH');
        doc(giu); const n0 = tin(giu).length;   // người chuyển đã mở việc
        await sangNguoi(); bang([phuTrach(id).u, theoDoiTay(id, giu), tin(giu).length], [moi, true, n0], `${nhan}: chuyển`);
        bang(tinViec(moi, id).map((r) => [r.loai, r.cua]), [['giao', 1]], `${nhan}: tin người mới`); bang(conLai.map((u) => tin(u).length), conLai.map(() => 1), `${nhan}: Admin còn lại`);
        await goi(giu, `/mgmt-tasks/${id}`, { hoanTacGiao: true }, 'PATCH'); bang([phuTrach(id).u, theoDoiTay(id, giu), tinViec(moi, id).length], [giu, false, 0], `${nhan}: Hoàn tác`);
        await sangNguoi(); await l.sua(); bang([phuTrach(id).u, phuTrach(id).han, phuTrach(id).tt], [moi, l.han, 'not_started'], `${nhan}: sửa sau khi chuyển`);
        bang(tinViec(moi, id).length, 1, `${nhan}: người mới không thêm tin khi chưa đọc`); bang(conLai.map((u) => tin(u).length), conLai.map(() => (tuyen === 'doi_gv' ? 2 : 1)), `${nhan}: Admin còn lại, sau khi sửa`);   // Đợt 92: đổi thêm môn khác là lần khác, tin riêng
        bang(all(`SELECT 1 FROM tasks WHERE title LIKE 'Admin nhận thông tin%' AND parent_task_id = (SELECT parent_task_id FROM tasks WHERE id = ?)`, id).length, 1, `${nhan}: không việc thứ hai`);
        if (l.tienTrinh) assert((await goi(moi, l.tienTrinh())).buoc.length >= 3, `${nhan}: đọc tiến trình`);
      });
    }
  });
  await checkAsync('70-6f · đã chuyển phụ trách rồi: Admin cũ hết vai vẫn giữ người mới; người mới và các vai kia xong thì việc chính xong; huỷ hẹn thì việc dừng', async () => {
    for (const huy of [false, true]) {
      const c = cn(), x = emThi(lop(c)), moi = nguoi(['scheduler', [c.ma]]);
      await vaoNgay(T6, async (goi) => {
        chon(x, LTM); const v = mo(c)[0]; await goi(c.ad[0], `/mgmt-tasks/${v.id}`, { assigneeUserId: moi }, 'PATCH');
        lam(() => voiXacNhan(() => accounts.setRoles(P.admin, c.ad[0], [{ role: 'teacher', branches: [c.ma] }]))); bang([phuTrach(v.id).u, viec(c).length], [moi, 1], 'Admin cũ hết vai');
        if (huy) { lam(() => bt.boChonBuocTiep(loadPrincipal(c.head), x.cy)); bang([phuTrach(v.id).tt, phuTrach(v.cha).tt], ['stopped', 'stopped'], 'huỷ hẹn'); return; }
        for (const k of all(`SELECT id, assignee_user_id AS u FROM tasks WHERE parent_task_id = ?`, v.cha)) { bang(phuTrach(v.cha).tt === 'done', false, 'chưa xong hết'); xong(k.u, k.id); }
        bang(phuTrach(v.cha).tt, 'done', 'việc chính');
      });
    }
  });
  await checkAsync('70-6g · đã chuyển phụ trách rồi: thêm HV cùng ngày, đổi lớp cùng chi nhánh thì giữ người mới; lớp đến sang chi nhánh khác thì Admin chi nhánh đó nhận, người đang giữ có tin', async () => {
    const c = cn(), c2 = cn(), A = lop(c), B = lop(c), D = lop(c), E = lop(c2), x = em(A), y = em(A), moi = nguoi(['scheduler', [c.ma]]);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const id = mo(c)[0].id; await goi(c.ad[0], `/mgmt-tasks/${id}`, { assigneeUserId: moi }, 'PATCH');
      await chuyen(goi, x, D, BA); bang(phuTrach(id).u, moi, 'đổi lớp cùng chi nhánh');
      await chuyen(goi, y, D, BA); bang([phuTrach(id).u, mo(c).length], [moi, 1], 'thêm HV'); assert(one('SELECT note FROM tasks WHERE id = ?', id).note.includes(y.ten), 'mô tả có HV mới');
      lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(y))); doc(moi); const n0 = tin(moi).length;
      await chuyen(goi, x, E, BA); kiem(c2, VIEC, 'chi nhánh mới'); bang(tin(moi).length, n0 + 1, `người đang giữ có tin: ${JSON.stringify(tin(moi).map((r) => r.title))}`);
      bang(all(`SELECT 1 FROM tasks WHERE assignee_user_id = ? AND progress NOT IN ('done', 'stopped') AND title LIKE 'Admin nhận%'`, moi).length, 0, 'không còn giữ việc');
    });
  });
  check('70-6c · chuông và danh sách gọi việc Admin là "Nhận thông tin" như việc GVCN, BPXL', () => {
    bang(['GVCN', 'BPXL', 'Admin'].map((v) => d.tenTin('van_hanh', `${v} nhận thông tin · Lê An`)), Array(3).fill('Nhận thông tin · Lê An'));
  });
  await checkAsync('70-6d · số câu SQL của Admin không theo số HV: thêm 30 HV và chuyển 30 HV tốn đúng như một HV về phần Admin', async () => {
    const dem = (n: number, fn: (k: number) => void) => { xoaNho(); const s0 = soCauSql(); chayTrongRequest('POST', () => fn(n)); return soCauSql() - s0; };
    /** Câu thêm vì có Admin = chi nhánh 3 Admin trừ chi nhánh không Admin, cùng thao tác. */
    const them = (n: number, lamGi: (c: Cn, n: number) => () => void) => { const [co, khong] = [cn(3), cn(0)].map((c) => dem(n, lamGi(c, n))); return co - khong; };
    await vaoNgay(T6, async () => {
      const nhapN = (c: Cn, n: number) => { const L = lop(c); return () => { nhap(c, L, n); }; }, chuyenN = (c: Cn, n: number) => { const A = lop(c), B = lop(c), ds = Array.from({ length: n }, () => em(A)); return () => { raLo(c, A, ds.map((x) => [x, B])); }; };
      const so4 = [them(1, nhapN), them(30, nhapN), them(1, chuyenN), them(30, chuyenN)]; console.log(`    câu thêm vì Admin: thêm 1 HV ${so4[0]}, 30 HV ${so4[1]} · chuyển 1 HV ${so4[2]}, 30 HV ${so4[3]}`);
      bang([so4[1] - so4[0], so4[3] - so4[2]], [0, 0], `không theo số HV: ${so4}`);
    });
  });

  await checkAsync('70-6h · Admin kiêm TVV, kiêm GV (hoặc cả hai) mở Công việc thấy việc "Nhận thông tin" của mình, số ở menu tính cả việc đó; xong thì hết và số giảm đúng một', async () => {
    for (const kiem1 of [[], ['consultant'], ['teacher'], ['consultant', 'teacher']]) for (const kieu of ['HV mới', 'Chuyển lớp']) {
      const c = cn(0), kep = nguoi(['office_admin', [c.ma]], ...kiem1.map((v): [string, string[]] => [v, [c.ma]])), nhan = `Admin kiêm ${kiem1.join(', ') || 'không'}, ${kieu}`; c.ad.push(kep);
      const A = lop(c), B = lop(c); if (kiem1.includes('teacher')) lop(c, undefined, { gvcn: kep });   // đang dạy một lớp khác
      let v!: any;
      await vaoNgay(T6, async (goi) => { if (kieu === 'HV mới') nhap(c, A, 1); else await chuyen(goi, em(A), B, BA); kiem(c, [[1, 1]], nhan); v = mo(c)[0]; });
      await vaoNgay(v.han, async (goi) => {
        const docHet = async () => { const ra = []; for (const duong of ['/my-work', `/my-work?branchId=${c.id}`]) { const r = await goi(kep, duong); ra.push({ co: (r.dong as any[]).flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.key === `mgmt:${v.id}`).map((x) => x.mine), so: r.summary.canLamNgay as number }); } return ra; };
        const truoc = await docHet(); bang(truoc.map((x) => x.co), [[true], [true]], `${nhan}: việc của mình hiện một lần`);
        xong(kep, v.id); const sau = await docHet(); bang(sau.map((x, k) => [x.co, truoc[k].so - x.so]), [[[], 1], [[], 1]], `${nhan}: số ở menu`);
      });
    }
  });

  // ------------------------------------------------------------------ 7 · bấm tin mở panel công việc (N570)
  type SuKien = { lam: () => unknown; cns: Cn[]; /** Tuần hẹn. */ tuan?: string; lui?: () => unknown };
  const NGAY = { batDau: 'ngay', taoViec: true };
  const nghiTruoc = (x: Em) => { lam(() => hv.doiTrangThai(loadPrincipal(x.L.cn.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử' })); conn.prepare(`DELETE FROM notifications WHERE user_id IN (SELECT user_id FROM user_roles WHERE branch_id = ?)`).run(x.L.cn.id); };
  /** Mọi thao tác có việc chính. */
  const SU_KIEN: Record<string, (goi: Goi) => SuKien> = {
    'HV mới': () => { const c = cn(), L = lop(c); let lo = 0; return { cns: [c], lam: () => { lo = nhap(c, L, 2).nhap; }, lui: () => lam(() => intake.hoanTacNhap(loadPrincipal(c.head), lo)) }; },
    'Lộ trình mới, ngay': () => { const x = emThi(lop(cn())); return { cns: [x.L.cn], lam: () => chon(x, { chon: 'lo_trinh_moi', route: 'LT2', mucTieu: '7', ...NGAY }), lui: () => lam(() => bt.boChonBuocTiep(Q(x.L.cn), x.cy)) }; },
    'Học tiếp, ngay': () => { const x = emThi(lop(cn())); return { cns: [x.L.cn], lam: () => chon(x, { chon: 'hoc_tiep', ...NGAY }), lui: () => lam(() => bt.boChonBuocTiep(Q(x.L.cn), x.cy)) }; },
    'Tạm dừng': () => { const x = em(lop(cn())), c = x.L.cn; return { cns: [c], lam: () => lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'inactive', date: T6, reason: 'Thử', taoViec: true })), lui: () => lam(() => st.hoanTacTamDung(loadPrincipal(c.head), x.sid)) }; },
    'Quay lại học, ngay': () => { const x = em(lop(cn())), c = x.L.cn; nghiTruoc(x); return { cns: [c], lam: () => lam(() => hv.quayLaiHoc(loadPrincipal(c.head), x.sid, { taoViec: true })) }; },
    'Lớp mới': () => { const c = cn(); nguoi(['scheduler', [c.ma]]); return { cns: [c], lam: () => bang(taoLop(c, 1, true).ok, true) }; },
    'Lộ trình mới, hẹn': () => { const x = emThi(lop(cn())); return { cns: [x.L.cn], tuan: BA, lam: () => chon(x, LTM), lui: () => lam(() => bt.boChonBuocTiep(Q(x.L.cn), x.cy)) }; },
    'Học tiếp, hẹn': () => { const x = emThi(lop(cn())); return { cns: [x.L.cn], tuan: BA, lam: () => chon(x, { chon: 'hoc_tiep', batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true }), lui: () => lam(() => bt.boChonBuocTiep(Q(x.L.cn), x.cy)) }; },
    'Quay lại học, hẹn': () => { const x = em(lop(cn())), c = x.L.cn; nghiTruoc(x); return { cns: [c], tuan: BA, lam: () => lam(() => hv.quayLaiHoc(loadPrincipal(c.head), x.sid, { cach: 'hoc_tiep', tuan: BA, taoViec: true })), lui: () => lam(() => hv.suaHenQuayLai(loadPrincipal(c.head), x.sid, 'huy')) }; },
    'Chuyển lớp': (goi) => { const c = cn(), A = lop(c), B = lop(c), x = em(A); return { cns: [c], tuan: BA, lam: () => chuyen(goi, x, B, BA), lui: () => lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(x))) }; },
    'Chuyển lớp, hai chi nhánh': (goi) => { const c = cn(), c2 = cn(), A = lop(c), B = lop(c2), x = em(A); return { cns: [c, c2], tuan: BA, lam: () => chuyen(goi, x, B, BA), lui: () => lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(x))) }; },
    'Lộ trình mới sang lớp khác': () => { const c = cn(), A = lop(c), B = lop(c), x = emThi(A); return { cns: [c], tuan: BA, lam: () => chon(x, { ...LTM, lopMoiId: B.id }), lui: () => lam(() => bt.boChonBuocTiep(Q(c), x.cy)) }; },
    'Lộ trình mới sang lớp khác, ngay': () => { const c = cn(), A = lop(c), B = lop(c), x = emThi(A); return { cns: [c], lam: () => chon(x, { chon: 'lo_trinh_moi', route: 'LT2', mucTieu: '7', ...NGAY, lopMoiId: B.id }) }; },
    'Đổi GV': () => { const c = cn(), L = lopBa(c), gv = nguoi(['teacher', [c.ma]]); let lo: unknown; return { cns: [c], tuan: BA, lam: () => { lo = luuGv(c, [{ L, mon: ['reading'], u: gv }]).lo; }, lui: () => lam(() => pc.hoanTacLuu(loadPrincipal(c.head), { lo })) }; },
  };
  const nguoiCn = (cns: Cn[]) => all(`SELECT DISTINCT user_id AS u FROM user_roles WHERE branch_id IN (SELECT value FROM json_each(?)) ORDER BY user_id`, JSON.stringify(cns.map((c) => c.id))).map((r) => r.u as number);
  /** Việc mà đường của tin mở (cùng cách web đọc `theo-doi=` và `viec=`); null = không mở panel công việc; việc khung của tuyến (Bàn giao, Bước tiếp…) trả id 0. */
  const viecCuaDuong = (duong: string | null): { loai: string; id: number; theoDoi: boolean } | null => {
    if (!duong?.startsWith('/cong-viec?')) return null;
    const q = new URL(duong, 'http://x').searchParams, td = /^([a-z_]+):(\d+)$/.exec(q.get('theo-doi') ?? ''), key = q.get('viec');
    if (td) return { loai: td[1], id: Number(td[2]), theoDoi: true };
    const g = key ? d.giaoCuaDong({ key }) : null;
    return g ? { loai: g[0], id: g[1], theoDoi: false } : key ? { loai: 'khung', id: 0, theoDoi: false } : null;
  };
  /** Gọi đúng cổng đọc panel bằng tài khoản người nhận; lỗi thì ném, kèm mã. */
  const moPanel = (goi: Goi, u: number, v: { loai: string; id: number }) => (v.id ? goi(u, v.loai === 'van_hanh' ? `/mgmt-tasks/${v.id}` : `/giao-viec/${v.loai}/${v.id}`) : null);
  const moHet = async (goi: Goi, cns: Cn[], nhan: string) => {
    for (const u of nguoiCn(cns)) for (const r of tin(u)) {
      const v = viecCuaDuong(r.duong); assert(v, `${nhan}: tin "${r.title}" mở ${r.duong}, không mở panel`);
      const g = await Promise.resolve(moPanel(goi, u, v!)).catch((e: Error) => { throw new Error(`${nhan}: ${ten(u)} bấm "${r.title}": ${e.message}`); });
      if (v!.theoDoi && v!.loai === 'van_hanh') { bang(one('SELECT parent_task_id AS cha FROM tasks WHERE id = ?', v!.id).cha, null, `${nhan}: "${r.title}" mở việc chính`); assert((g as any).theoDoi.some((x: any) => x.id === u), `${nhan}: ${ten(u)} có tin "${r.title}" mà không ở Theo dõi`); }
    }
  };
  await checkAsync('70-7a · N570 ③ mỗi thao tác có việc chính: từng tin của từng người mở được đúng panel bằng tài khoản của họ; tin để biết mở việc chính và người đó ở Theo dõi', async () => {
    for (const [nhan, dung] of Object.entries(SU_KIEN)) await vaoNgay(T6, async (goi) => {
      const s = dung(goi); await s.lam(); assert(nguoiCn(s.cns).some((u) => tin(u).some((r) => viecCuaDuong(r.duong)?.theoDoi)), `${nhan}: chưa ai có tin mở việc chính`); await moHet(goi, s.cns, nhan);
    });
  });
  await checkAsync('70-7b · N570 ② tin gửi ngay lúc đặt: tới tuần, và ngày sau đó, không ai thêm tin', async () => {
    for (const [nhan, dung] of Object.entries(SU_KIEN)) {
      let s!: SuKien; await vaoNgay(T6, async (goi) => { s = dung(goi); if (s.tuan) await s.lam(); }); if (!s.tuan) continue;
      const dem = () => nguoiCn(s.cns).map((u) => [ten(u), tin(u).map((r) => r.title).filter((x) => !x.startsWith('Bạn báo PH nốt')).sort()]), luc = dem();   /* N295 ⑰: TVV cũ còn việc chưa làm khi HV đã sang chi nhánh khác, chỉ biết được lúc đó */ assert(luc.some(([, n]) => n.length), `${nhan}: chưa ai có tin`);
      await toi(s.tuan); await toi(cong(s.tuan, 1)); bang(dem(), luc, nhan);
    }
  });
  await checkAsync('70-7c · tin cũ vẫn mở được: người đã tự bỏ theo dõi, HV đã vào lớp mới, việc đã dừng', async () => {
    for (const nhan of ['Chuyển lớp', 'Chuyển lớp, hai chi nhánh', 'Lộ trình mới, hẹn', 'Đổi GV']) for (const dung of [false, true]) {
      let s!: SuKien, mucTin: [number, { loai: string; id: number; theoDoi: boolean }][] = [];
      const moLai = async (goi: Goi, luc: string) => { for (const [u, v] of mucTin) await Promise.resolve(moPanel(goi, u, v)).catch((e: Error) => { throw new Error(`${nhan}, ${luc}: ${ten(u)}: ${e.message}`); }); };
      await vaoNgay(T6, async (goi) => {
        s = SU_KIEN[nhan](goi); await s.lam(); mucTin = nguoiCn(s.cns).flatMap((u) => { doc(u); return tin(u).flatMap((r) => { const v = viecCuaDuong(r.duong); return v ? [[u, v] as [number, typeof v]] : []; }); }); assert(mucTin.length, `${nhan}: có tin`);
        for (const [u, v] of mucTin) if (v.theoDoi && v.loai === 'van_hanh') await Promise.resolve(goi(u, `/mgmt-tasks/${v.id}/tu-theo-doi`, undefined, 'DELETE')).catch((e: Error) => { throw new Error(`${nhan}: ${ten(u)} bỏ theo dõi, tin ${JSON.stringify(tin(u).map((r) => [r.title, r.duong, r.cua]))}: ${e.message}`); }); await moLai(goi, 'đã bỏ theo dõi');
        if (dung) { await s.lui!(); await moLai(goi, 'đã dừng'); }
      });
      if (!dung) { await toi(s.tuan!); await vaoNgay(cong(s.tuan!, 1), (goi) => moLai(goi, 'đã tới tuần')); }
    }
  });
  await checkAsync('70-7d · Hoàn tác, huỷ: tin chưa đọc gỡ hết; tin đã đọc còn lại không dẫn tới trang lỗi', async () => {
    for (const [nhan, dung] of Object.entries(SU_KIEN)) for (const daDoc of [false, true]) await vaoNgay(T6, async (goi) => {
      const s = dung(goi); if (!s.lui) return; await s.lam(); if (daDoc) for (const u of nguoiCn(s.cns)) doc(u); await s.lui();
      if (!daDoc) bang(nguoiCn(s.cns).flatMap((u) => tin(u).map((r) => r.title)).filter((x) => !/đã bỏ chọn bước tiếp|^Dừng hẳn · Chuyển lớp · |^Việc mới · Trao đổi với PH · /.test(x)), [], `${nhan}: chưa đọc`);   // có từ trước Đợt 70, gửi lúc huỷ: "đã bỏ chọn", "Dừng hẳn" của việc chính; tin Trao đổi với PH ẩn lúc đọc (N279 ①)
      else for (const u of nguoiCn(s.cns)) for (const r of tin(u)) { const v = viecCuaDuong(r.duong); if (v) await Promise.resolve(moPanel(goi, u, v)).catch((e: Error) => { throw new Error(`${nhan}, đã đọc: "${r.title}": ${e.message}`); }); }
    });
  });
  await checkAsync('70-7f · Đổi GV nhiều lớp một lần lưu rồi huỷ lịch của một lớp: tin gộp chưa đọc chỉ còn lớp kia; Lộ trình mới làm ngay sang lớp khác rồi Hoàn tác: hết việc, hết tin', async () => {
    const c = cn(), ls = [lopBa(c), lopBa(c), lopBa(c)], gv = nguoi(['teacher', [c.ma]]);
    await vaoNgay(T6, async () => {
      luuGv(c, ls.map((L) => ({ L, mon: ['reading'], u: gv }))); const biet = c.ad.filter((u) => !mo(c).some((v) => v.u === u)); assert(biet.length, 'có Admin chỉ nhận tin');
      for (const u of biet) bang(tin(u).map((x) => x.duong), ['/cong-viec?nhom=theo-doi'], 'khác lớp: Đang theo dõi');
      const { duongGop } = await import('../worklist/viecAdmin.ts'); bang([duongGop([[7, 'A'], [9, 'A']]), duongGop([[-3, 'A'], [9, 'A']]), duongGop([[7, 'A'], [9, 'B']]), duongGop([[-3, 'A'], [-4, 'B']])], ['/cong-viec?theo-doi=van_hanh:7', '/cong-viec?theo-doi=van_hanh:9', '/cong-viec?nhom=theo-doi', '/hoc-vien'], 'tin gộp mở đâu');
      for (const L of ls.slice(0, 2)) lam(() => pc.huyCho(loadPrincipal(c.head), all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, L.id).map((r) => r.id)));
      for (const u of biet) { const r = tin(u); bang(r.map((x) => x.title), [`Đổi GV · ${ls[2].ma}`]); assert(viecCuaDuong(r[0].duong)?.theoDoi, 'còn một lớp: mở việc chính'); }
      bang(mo(c).map((v) => v.lop), [ls[2].id], 'việc còn của lớp kia');
    });
    const c2 = cn(), A = lop(c2), B = lop(c2), x = emThi(A);
    await vaoNgay(T6, async () => {
      const r = chon(x, { chon: 'lo_trinh_moi', route: 'LT2', mucTieu: '7', ...NGAY, lopMoiId: B.id }) as any; kiem(c2, VIEC, 'làm ngay');
      lam(() => bt.hoanTacHocTiepDoiLop(Q(c2), x.cy, r.dao)); kiem(c2, KHONG, 'Hoàn tác');
      bang(one(`SELECT COUNT(*) AS n FROM viec_theo_doi t WHERE t.loai = 'van_hanh' AND NOT EXISTS (SELECT 1 FROM tasks k WHERE k.id = t.ref_id)`).n, 0, 'không còn dòng theo dõi của việc đã gỡ');
    });
  });
  await checkAsync('70-7e · không có việc chính (không tích, làm ngay): tin giữ đường cũ, mở lớp hoặc hồ sơ HV', async () => {
    const c = cn(), L = lop(c), c2 = cn(), A = lop(c2), B = lop(c2), x = em(A);
    await vaoNgay(T6, async (goi) => {
      nhap(c, L, 1, { tao: false }); await chuyen(goi, x, B, T6);
      for (const k of [c, c2]) { const ds = k.ad.flatMap((u) => tin(u)); bang(ds.length, 3, 'mỗi Admin một tin'); for (const r of ds) assert(r.duong?.startsWith('/hoc-vien/'), `"${r.title}" mở ${r.duong}`); }
    });
  });

  // ------------------------------------------------------------------ 8 · rà mã trước khi gộp
  const ma = async (goi: Goi, u: number, duong: string, body?: unknown, m?: string) => { try { await goi(u, duong, body, m); return 200; } catch (e: any) { return Number(/→ (\d+)/.exec(e.message)?.[1]); } };
  const chaCua = (x: Em) => one(`SELECT t.id FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.tuyen_loai = 'chuyen_lop' ORDER BY t.id DESC`, x.sid).id as number;
  /** Mọi tin của người này bấm vào không gặp lỗi. */
  const bamHet = async (goi: Goi, us: number[], nhan: string) => { for (const u of us) for (const r of tin(u)) { const v = viecCuaDuong(r.duong); if (v) await Promise.resolve(moPanel(goi, u, v)).catch((e: Error) => { throw new Error(`${nhan}: ${ten(u)} bấm "${r.title}" (${r.duong}): ${e.message}`); }); } };
  const tieuDe = (u: number, tu = 0) => tin(u).slice(tu).map((r) => r.title);
  await checkAsync('70-8a · quyền xem việc chính sau khi tự bỏ theo dõi: được mời lại rồi bị gỡ thì hết; đổi sang chi nhánh khác thì hết; chỉ tự bỏ thì tin cũ vẫn mở', async () => {
    const c = cn(), la = cn(0), A = lop(c), B = lop(c), x = em(A), gv = nguoi(['teacher', [la.ma]]);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const cha = chaCua(x), xem = (u: number) => ma(goi, u, `/mgmt-tasks/${cha}`), moi = async (co: boolean) => { const ds = (await goi(c.head, `/mgmt-tasks/${cha}`)).theoDoi.map((x: any) => x.id).filter((u: number) => u !== gv); await goi(c.head, `/mgmt-tasks/${cha}`, { theoDoiIds: co ? [...ds, gv] : ds }, 'PATCH'); };
      const tuBo = (u: number) => goi(u, `/mgmt-tasks/${cha}/tu-theo-doi`, undefined, 'DELETE');
      await moi(true); bang(await xem(gv), 200, 'được mời'); await tuBo(gv); bang(await xem(gv), 403, 'người ngoài chi nhánh tự bỏ'); await moi(true); await moi(false); bang(await xem(gv), 403, 'mời lại rồi gỡ hẳn');
      const ad = c.ad[1]; await tuBo(ad); bang(await xem(ad), 200, 'Admin tự bỏ'); lam(() => voiXacNhan(() => accounts.setRoles(P.admin, ad, [{ role: 'teacher', branches: [la.ma] }]))); bang(await xem(ad), 403, 'sang chi nhánh khác');
    });
  });
  await checkAsync('70-8b · người máy thêm vào Theo dõi: HV đổi về chi nhánh cũ, đổi lớp, hoặc người đó đổi chi nhánh thì thôi xem việc chính, tin cũ không dẫn tới trang lỗi; người được mời tay thì giữ', async () => {
    for (const daDoc of [false, true]) {
      const c = cn(), c2 = cn(), la = cn(0), A = lop(c), B = lop(c), E = lop(c2), x = em(A), moiTay = nguoi(['teacher', [la.ma]]);
      await vaoNgay(T6, async (goi) => {
        await chuyen(goi, x, E, BA); const cha = chaCua(x), xem = (u: number) => ma(goi, u, `/mgmt-tasks/${cha}`), ben = [...c2.ad, c2.head, E.gvcn, E.gvbm];
        await goi(c.head, `/mgmt-tasks/${cha}`, { theoDoiIds: [...(await goi(c.head, `/mgmt-tasks/${cha}`)).theoDoi.map((x: any) => x.id), moiTay] }, 'PATCH');
        bang(await xem(c2.ad[1]), 200, 'đang liên quan'); if (daDoc) for (const u of ben) doc(u);
        await chuyen(goi, x, B, BA); for (const u of ben) bang(await xem(u), 403, `${['Admin 1', 'Admin 2', 'Admin 3', 'Head', 'GVCN', 'GVBM'][ben.indexOf(u)]}, đã đọc ${daDoc}`); await bamHet(goi, ben, `đã đọc ${daDoc}`); bang(await xem(moiTay), 200, 'mời tay');
        bang(all(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id IN (SELECT value FROM json_each(?))`, cha, JSON.stringify(ben)).length, 0, 'không còn ở Theo dõi');
        await chuyen(goi, x, E, BA); bang(await xem(c2.ad[1]), 200, `HV quay lại chi nhánh đó, đã đọc ${daDoc}`); await bamHet(goi, ben, 'quay lại');
      });
    }
    const c = cn(), c2 = cn(), A = lop(c), E = lop(c2), x = em(A), y = em(A), F = lop(c2);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, E, BA); await chuyen(goi, y, F, BA); const cha = chaCua(x), xem = (u: number) => ma(goi, u, `/mgmt-tasks/${cha}`);
      const dayE = E.gvbm; bang(await xem(dayE), 200, 'GV lớp đến'); await chuyen(goi, x, F, BA); bang(await xem(dayE), 403, 'HV sang lớp khác cùng chi nhánh'); bang(await xem(c2.ad[1]), 200, 'Admin chi nhánh đó còn HV');
      lam(() => voiXacNhan(() => accounts.setRoles(P.admin, c2.ad[1], [{ role: 'office_admin', branches: [cn(0).ma] }]))); bang(await xem(c2.ad[1]), 403, 'Admin đổi chi nhánh');
    });
  });
  await checkAsync('70-8c · xoá HV đang hẹn: việc Admin, GVCN chỉ còn HV đó thì dừng, còn HV khác thì việc và tin chỉ nói HV còn lại; khôi phục HV thì trở lại', async () => {
    const xoaHv: any = await import('../students/xoaHocVien.ts'), rac: any = await import('../platform/khoiPhucRac.ts');
    const conMo = (cha: number) => all(`SELECT title FROM tasks WHERE parent_task_id = ? AND progress NOT IN ('done', 'stopped') AND title NOT LIKE 'BPXL%' ORDER BY title`, cha).map((r) => r.title.split(' · ')[0]);
    for (const kieu of ['Chuyển lớp', 'Lộ trình mới sang lớp khác', 'Lộ trình mới giữ lớp']) {
      const c = cn(), A = lop(c), B = lop(c), x = emThi(A);
      await vaoNgay(T6, async (goi) => {
        if (kieu === 'Chuyển lớp') await chuyen(goi, x, B, BA); else chon(x, kieu.endsWith('khác') ? { ...LTM, lopMoiId: B.id } : LTM);
        const v = mo(c)[0], truoc = conMo(v.cha), r = lam(() => xoaHv.xoaHocVien(loadPrincipal(c.head), x.sid)); bang(conMo(v.cha), [], `${kieu}: việc con còn mở`);
        lam(() => rac.khoiPhucRac(loadPrincipal(c.head), r.thungRacId)); bang([conMo(v.cha), mo(c).map((k) => k.id)], [truoc, [v.id]], `${kieu}: khôi phục`);
      });
    }
    const c = cn(), A = lop(c), B = lop(c), x = em(A), y = em(A);
    await vaoNgay(T6, async () => {
      raLo(c, A, [[x, B], [y, B]]); const v = mo(c)[0], chu = () => JSON.stringify([all('SELECT title, note FROM tasks WHERE id IN (?, ?)', v.id, v.cha), c.ad.map((u) => tin(u).map((r) => [r.title, r.body]))]);
      const truoc = chu(), r = lam(() => xoaHv.xoaHocVien(loadPrincipal(c.head), x.sid)); assert(!chu().includes(x.ten) && !chu().includes('2 HV') && chu().includes(y.ten), `còn HV đã xoá: ${chu()}`); kiem(c, VIEC, 'không thêm tin');
      lam(() => rac.khoiPhucRac(loadPrincipal(c.head), r.thungRacId)); bang(JSON.parse(chu()), JSON.parse(truoc), 'khôi phục'); kiem(c, VIEC, 'khôi phục, không thêm tin');
    });
  });
  await checkAsync('70-8d · hai HV hẹn, một HV đổi sang làm ngay: Admin xong hoặc chuyển phụ trách việc còn lại thì Head vẫn Hoàn tác được; việc đã xong giữ, HV trở lại có việc', async () => {
    const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
    for (const kieu of ['để nguyên', 'xong', 'chuyển phụ trách']) {
      const c = cn(), A = lop(c), B = lop(c), x = em(A), y = em(A);
      await vaoNgay(T6, async (goi) => {
        raLo(c, A, [[x, B], [y, B]]); const v = mo(c)[0], r = await chuyen(goi, x, B, T6);
        if (kieu === 'xong') xong(v.u, v.id); if (kieu === 'chuyển phụ trách') await goi(v.u, `/mgmt-tasks/${v.id}`, { assigneeUserId: c.tvv }, 'PATCH');
        lam(() => htcn.hoanTacChuyenNgay(loadPrincipal(c.head), x.sid, r.dao));
        const hvCua = (id: number) => all('SELECT student_id AS s FROM task_students WHERE task_id = ? ORDER BY 1', id).map((k) => k.s), tt = one('SELECT progress AS tt, assignee_user_id AS u FROM tasks WHERE id = ?', v.id);
        if (kieu === 'xong') { bang([tt.tt, hvCua(v.id)], ['done', [y.sid]], kieu); bang(mo(c).map((k) => hvCua(k.id)), [[x.sid]], 'HV trở lại có việc'); }
        else bang([tt.tt, tt.u, hvCua(v.id)], ['not_started', kieu === 'để nguyên' ? v.u : c.tvv, [x.sid, y.sid]], kieu);
      });
    }
  });
  await checkAsync('70-8q · quyết định hẹn đã tới đúng tuần mà còn chờ: đổi sang làm ngay rồi Hoàn tác thì việc chính, việc Admin mở lại', async () => {
    const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
    for (const xongTruoc of [false, true]) {
      const c = cn(), A = lop(c), B = lop(c), x = em(A); let v: any;
      await vaoNgay(T6, async (goi) => { await chuyen(goi, x, B, BA); v = mo(c)[0]; });
      await vaoNgay(BA, async (goi) => {
        if (xongTruoc) xong(v.u, v.id); const chinh = one('SELECT parent_task_id AS c FROM tasks WHERE id = ?', v.id).c, r = await chuyen(goi, x, B, BA); lam(() => htcn.hoanTacChuyenNgay(loadPrincipal(c.head), x.sid, r.dao));
        bang([one('SELECT progress AS tt FROM tasks WHERE id = ?', v.id).tt, mo(c).map((k) => k.id), one('SELECT progress AS tt FROM tasks WHERE id = ?', chinh).tt === 'stopped'], xongTruoc ? ['done', [], false] : ['not_started', [v.id], false], `xong trước ${xongTruoc}`);
      });
    }
  });
  await checkAsync('70-8e · cùng ngày có HV hẹn tuần và HV làm ngay: HV làm ngay không vào việc Admin, không sinh việc; HV hẹn tới tuần thì giữ', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A), y = em(A), z = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const v = mo(c)[0]; await chuyen(goi, y, B, T6); assert(!mo(c)[0].note.includes(y.ten) && mo(c)[0].title.includes(x.ten), `việc: ${mo(c)[0].title}`);
      xong(v.u, v.id); await chuyen(goi, z, B, T6); bang([mo(c).length, viec(c).length], [0, 1], 'không việc mới');
    });
    await toi(BA); bang([viec(c).length, viec(c)[0].title.includes(x.ten)], [1, true], 'tới tuần');
  });
  await checkAsync('70-8f · Admin có tin để biết nay nhận việc của lần chuyển đó: tin cũ chưa đọc gỡ, chỉ còn tin việc mới', async () => {
    const c = cn(), c2 = cn(), A = lop(c), B = lop(c), D = lop(c), x = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const v = mo(c)[0]; bang(v.u, c.ad[0]);
      conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(c.ad[0]); xoaNho(); await chuyen(goi, x, D, BA);
      bang([mo(c)[0].u, tieuDe(c.ad[1]).map((s) => s.split(' · ')[0])], [c.ad[1], ['Việc mới']], JSON.stringify(tieuDe(c.ad[1])));
    });
    void c2;
  });
  await checkAsync('70-8g · đã đọc rồi đổi hẹn Lộ trình mới giữ lớp sang lớp khác và ngược lại: mỗi Admin đúng một tin mỗi lần bấm; về giữ lớp là tin "Cập nhật", mở việc chính', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = emThi(A);
    await vaoNgay(T6, async (goi) => {
      chon(x, LTM); for (const u of c.ad) doc(u); let n = c.ad.map((u) => tin(u).length); const buoc = (nhan: string) => { const ds = c.ad.map((u, i) => tin(u).slice(n[i])); assert(ds.every((d2) => d2.length === 1), `${nhan}: ${JSON.stringify(ds.map((d2) => d2.map((r) => [r.title, r.body, r.duong])))}`); for (const u of c.ad) doc(u); n = c.ad.map((u) => tin(u).length); return ds.map((d2) => d2[0]); };
      chon(x, { ...LTM, sua: true, lopMoiId: B.id }); for (const r of buoc('sang lớp khác')) assert(viecCuaDuong(r.duong), `sang lớp khác: ${r.duong}`);
      chon(x, { ...LTM, sua: true }); const ds = buoc('về giữ lớp'); assert(ds.every((r) => !r.title.startsWith('Đã huỷ')), JSON.stringify(ds.map((r) => r.title)));
      for (const [i, r] of ds.entries()) { const v = viecCuaDuong(r.duong); assert(v, `về giữ lớp: "${r.title}" mở ${r.duong}`); await moPanel(goi, c.ad[i], v!); }
    });
  });
  await checkAsync('70-8h · Lộ trình mới sang lớp khác từ hẹn tuần đổi sang Ngay bây giờ: Admin đang giữ việc vẫn giữ việc mới; đã chuyển tay cho TVV mà nay làm ngay thì TVV có tin "Dừng hẳn"', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = emThi(A);
    await vaoNgay(T6, async (goi) => {
      chon(x, { ...LTM, lopMoiId: B.id }); await goi(c.ad[0], `/mgmt-tasks/${mo(c)[0].id}`, { assigneeUserId: c.ad[2] }, 'PATCH'); doc(c.ad[2]);
      chon(x, { ...LTM, sua: true, batDau: 'ngay', lopMoiId: B.id }); bang(mo(c).map((v) => v.u), [c.ad[2]], 'giữ người');
    });
    const c2 = cn(), A2 = lop(c2), B2 = lop(c2), y = em(A2);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, y, B2, BA); await goi(c2.ad[0], `/mgmt-tasks/${mo(c2)[0].id}`, { assigneeUserId: c2.tvv }, 'PATCH'); doc(c2.tvv); const n = tin(c2.tvv).length;
      await chuyen(goi, y, B2, T6); bang(tieuDe(c2.tvv, n).filter((s) => s.startsWith('Dừng hẳn')).length, 1, JSON.stringify(tieuDe(c2.tvv, n))); for (const u of c2.ad.slice(1)) bang(tin(u).length, 1, 'Admin khác một tin');
    });
  });
  await checkAsync('70-8i · dừng việc chính kèm huỷ quyết định: Admin đã đọc nhận đúng một tin', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); const cha = chaCua(x); for (const u of c.ad) doc(u); const n = c.ad.map((u) => tin(u).length);
      const mgmt: any = await import('../worklist/mgmttasks.ts'); lam(() => voiXacNhan(() => mgmt.updateMgmtTask(loadPrincipal(c.head), cha, { progress: 'stopped', reason: 'Thử', huyChuyen: true }))); bang(one('SELECT trang_thai AS t FROM lenh_chuyen_lop WHERE student_id = ?', x.sid).t, 'huy', 'huỷ kèm');
      bang(c.ad.map((u, i) => tin(u).length - n[i]), [1, 1, 1], JSON.stringify(c.ad.map((u, i) => tieuDe(u, n[i]))));
    });
  });
  await checkAsync('70-8j · đã xong việc HV đầu, thêm HV sau rồi huỷ HV sau: không thêm tin về HV đầu; Admin tự thêm HV cùng ngày thì tin chưa đọc của mình còn', async () => {
    const c = cn(1), A = lop(c), B = lop(c), x = em(A), y = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA); xong(c.ad[0], mo(c)[0].id); doc(c.ad[0]); await chuyen(goi, y, B, BA); const n = tin(c.ad[0]).filter((r) => r.read_at).length;
      lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(y))); bang(tieuDe(c.ad[0], n), [], 'không tin thừa');
    });
    const c2 = cn(2), A2 = lop(c2), B2 = lop(c2), z = em(A2), t2 = em(A2);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, z, B2, BA); const b = c2.ad[1], cu = tieuDe(b); bang(cu.length, 1); await chuyen(goi, t2, B2, BA, {}, b); bang(tin(b).length, 1, 'tin của mình còn'); });
  });
  await checkAsync('70-8k · Admin duy nhất tự chuyển hai HV, Head cho một HV Kết thúc học: Admin không có việc, tin về quyết định của chính mình', async () => {
    const c = cn(1), A = lop(c), B = lop(c), x = em(A), y = em(A);
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, B, BA, {}, c.ad[0]); await chuyen(goi, y, B, BA, {}, c.ad[0]); kiem(c, [[0, 0]], 'tự chuyển');
      lam(() => hv.doiTrangThai(loadPrincipal(c.head), x.sid, { status: 'finished', date: T6, reason: 'Thử', huyLenh: true })); bang([mo(c).length, tieuDe(c.ad[0]).filter((s) => s.startsWith('Chuyển lớp'))], [0, []], JSON.stringify(tieuDe(c.ad[0])));
    });
  });
  await checkAsync('70-8l · Lớp thường còn HV đã chốt lộ trình, Head bấm Kết thúc lớp: mỗi Admin một tin ngay lúc đó, tới lúc lớp tự đóng không thêm', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A); em(A); for (const [L, k] of [[A, 'FOU'], [B, 'BE']] as [Lop, string][]) conn.prepare('UPDATE classes SET is_fast_track = 0, route = NULL, kind = ?, programme_code = ? WHERE id = ?').run(k, k, L.id);
    await vaoNgay(T6, async () => {
      raLo(c, A, [[x, B]], BA, 'cuoi-khoa'); xoaTin(c); const r = lam(() => voiXacNhan(() => ktl.ketThucLop(loadPrincipal(c.head), A.id))) as any; bang(r.hen, true, 'hẹn kết thúc');
      bang(c.ad.map((u) => tin(u).length), [1, 1, 1], 'lúc bấm'); const gv = [A.gvcn, A.gvbm].map((u) => tin(u).filter((x) => x.k.startsWith('ket-thuc-lop:')).map((x) => x.title)); bang(gv, [[`Lớp ${A.ma} sắp kết thúc`], [`Lớp ${A.ma} sắp kết thúc`]], 'GV lúc bấm'); for (const u of c.ad) assert(tieuDe(u)[0].includes(A.ma), tieuDe(u)[0]);
    });
    await toi(BA); await vaoNgay(cong(BA, 1), async () => { lam(() => ktl.dongLopTrong(cong(BA, 1))); }); bang(one('SELECT status AS s FROM classes WHERE id = ?', A.id).s, 'finished', 'lớp tự đóng'); bang(c.ad.map((u) => tin(u).length), [1, 1, 1], 'tự đóng');
  });
  await checkAsync('70-8m · Admin giữ việc của mọi tuyến không hẹn mà bị xoá tài khoản, hết vai: việc sang Admin khác; đã chuyển tay thì giữ người', async () => {
    for (const cach of ['xoá', 'hết vai']) for (const nhan of ['HV mới', 'Lộ trình mới, ngay', 'Tạm dừng', 'Quay lại học, ngay', 'Học tiếp, ngay', 'Lớp mới', 'Lộ trình mới sang lớp khác, ngay']) await vaoNgay(T6, async (goi) => {
      const s = SU_KIEN[nhan](goi), c = s.cns[0]; await s.lam(); const v = mo(c)[0];
      if (cach === 'xoá') lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, v.u))); else lam(() => voiXacNhan(() => accounts.setRoles(P.admin, v.u, [{ role: 'teacher', branches: [c.ma] }])));
      const nay = one('SELECT assignee_user_id AS u, progress AS tt FROM tasks WHERE id = ?', v.id); assert(nay.u !== v.u && c.ad.includes(nay.u) && nay.tt === 'not_started', `${nhan}, ${cach}: ${JSON.stringify(nay)}`);
    });
  });
  await checkAsync('70-8n · duyệt đề xuất chuyển lớp bấm đôi, lượt tự duyệt chạy hai lần: một việc, mỗi Admin khác một tin; Admin đã xong việc thì Head huỷ quyết định ở Chuyển lớp vẫn được', async () => {
    const yc: any = await import('../duyet/yeuCau.ts');
    for (const cach of ['Head duyệt', 'tự duyệt']) {
      const c = cn(), A = lop(c), B = lop(c), x = em(A); let id = 0;
      await vaoNgay(T6, async () => { lam(() => lenhSvc.guiDeXuatChuyenLop(loadPrincipal(A.gvcn), x.sid, { toClassId: B.id, tuan: BON, lyDo: 'Thử' })); id = one(`SELECT id FROM yeu_cau_duyet WHERE doi_tuong_id = ? AND loai = 'de_xuat_chuyen_lop' ORDER BY id DESC`, x.sid).id; });
      const han = one('SELECT han_duyet AS h FROM yeu_cau_duyet WHERE id = ?', id)?.h as string | null;
      await vaoNgay(cach === 'Head duyệt' ? T6 : cong(han!, 1), async () => {
        const lan = () => { try { lam(() => (cach === 'Head duyệt' ? yc.duyetYeuCau(loadPrincipal(c.head), id, { duLieu: { lopDichId: B.id, tuan: BON, resetBac: false } }) : yc.quetYeuCau())); } catch (e: any) { if (n++ === 0 || ![400, 404, 409].includes(e.status)) throw e; } }; let n = 0;
        lan(); n = 1; lan(); xoaNho(); bang(one('SELECT trang_thai AS t FROM yeu_cau_duyet WHERE id = ?', id).t, 'duyet', cach); kiem(c, VIEC, cach);
        const v = mo(c)[0]; xong(v.u, v.id); lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), lenhCua(x))); bang(all(`SELECT 1 FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid).length, 0, `${cach}: huỷ`);
      });
    }
  });
  await checkAsync('70-8o · xoá lớp vừa tạo: việc Admin "Lớp mới" dừng, tin chưa đọc của nó gỡ; khôi phục lớp thì trở lại', async () => {
    const rac: any = await import('../platform/khoiPhucRac.ts'), c = cn();
    await vaoNgay(T6, async () => {
      taoLop(c, 1, true); const v = mo(c)[0], id = one('SELECT class_id AS l FROM tasks WHERE id = ?', v.id).l, n = tin(v.u).length;
      const r = lam(() => ktl.xoaLop(loadPrincipal(c.head), id)) as any; bang([mo(c).length, tin(v.u).length], [0, n - 1], 'xoá lớp'); lam(() => rac.khoiPhucRac(loadPrincipal(c.head), r.thungRacId)); bang([mo(c).map((k) => k.id), tin(v.u).length], [[v.id], n], 'khôi phục');
    });
  });
  await checkAsync('70-8p · việc GVCN lớp mới đã dừng thì GVCN vẫn đọc tiến trình như trước; hôm sau đổi HV hẹn sang làm ngay thì HV đó cũng rời việc Admin', async () => {
    const c = cn(), c2 = cn(), A = lop(c), B = lop(c2), x = emThi(A);
    await vaoNgay(T6, async (goi) => {
      chon(x, { ...LTM, lopMoiId: B.id }); const url = `/tuyen/chuyen_lop_lo/${lenhCua(x)}`; bang(await ma(goi, B.gvcn, url), 200, 'đang giữ');
      conn.prepare(`UPDATE tasks SET progress = 'stopped' WHERE assignee_user_id = ? AND title LIKE 'GVCN nhận thông tin%'`).run(B.gvcn); xoaNho(); bang(await ma(goi, B.gvcn, url), 200, 'đã dừng');
    });
    const c3 = cn(), A3 = lop(c3), B3 = lop(c3), y = em(A3), z = em(A3);
    await vaoNgay(T6, async (goi) => { await chuyen(goi, y, B3, BA); await chuyen(goi, z, B3, BA); });
    await vaoNgay(cong(T6, 1), async (goi) => { await chuyen(goi, y, B3, cong(T6, 1)); assert(!mo(c3)[0].title.includes('2 HV') && mo(c3)[0].title.includes(z.ten), `việc: ${mo(c3)[0].title}`); });
  });
}
