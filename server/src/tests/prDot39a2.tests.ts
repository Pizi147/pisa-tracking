/**
 * Đợt 39a-2 (N487, N495 ⑥ ⑫, khung v75): một hàm đếm Chấm Test, dòng Chấm Test gộp theo tuần, chip lớp là lọc, Admin ba góc nhìn, panel 720.
 * Ca có ghi dữ liệu chạy trong giao dịch cuộn lại; hàm web chạy thật (esbuild).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chuCua, napDanhSach, napLopCuaToi, napWeb } from './prDot25d.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot39a2Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const theoDoi: any = await import('../worklist/theoDoiViec.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const dem: any = await import('../cham/demChamTest.ts');
  const dhv: any = await import('../classes/dongHocVien.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const oCho: any = await import('../fasttrack/conOCho.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const veDs = await napDanhSach();
  console.log('\nĐỢT 39a-2 — Chấm Test một hàm đếm');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = all(`SELECT id FROM branches WHERE code = 'MB'`)[0].id as number, NOW = new Date().toISOString();
  const T2 = d.mondayOfDate(TODAY) as string, TRUOC = addDays(T2, -7) as string, CU = addDays(T2, -21) as string;
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const tong = (ds: any[], f: (x: any) => number) => ds.reduce((n, x) => n + f(x), 0);
  let so = 0;
  const gv = (skills: string[] = []) => accounts.createAccount(P.admin, { email: `d39a2.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d39a2', fullName: `Thử D39a2 ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }], skills }).userId as number;
  const lopMoi = (ft: boolean) => { const bat = addDays(T2, -70); const code = `MB D39A2-${++so}`;
    return { code, id: intake.createClass(P.admin, { code, branchId: MB, kind: ft ? 'FT' : 'FOU', isFastTrack: ft, route: ft ? 'LT1' : null, startDate: bat, startPeriodId: pid(bat) }).id as number }; };
  const day = (u: number, lop: number, skill: string | null, core = 0) =>
    them(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, status, effective_from, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, u, lop, skill, core, addDays(T2, -70), NOW);
  const hv = (lop: number, ct: string) => {
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D39A2-${++so}`, `Học viên D39a2 ${so}`, `hoc vien d39a2 ${so}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, addDays(T2, -70), NOW);
    const cy = them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, ?, 'active', ?)`, sid, ct === 'FT' ? 'LT1' : null, ct, addDays(T2, -70), NOW);
    return { sid, cy, lop };
  };
  /** Một lượt chưa có điểm: mọi kỹ năng ở `tuan`, `rieng` = tuần riêng của từng kỹ năng. */
  const bai = (h: { sid: number; cy: number; lop: number }, kind: string, no: number, tuan: string, rieng: Record<string, string> = {}) => {
    const id = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, target_at_attempt, created_at) VALUES (?,?,?,?,?,?, 'planned', 6, ?)`, h.cy, h.sid, no, kind, h.lop, pid(tuan), NOW);
    ss.ensureSkillRows(id);
    for (const [k, w] of Object.entries(rieng)) conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = ?').run(pid(w), id, k);
    return id;
  };
  const nap = () => { oCho.capNhatConOChoTatCa(); xoaNho(); };
  const lichTest = (p: any) => { xoaNho(); return canCham.lichTest(p, pid(T2), null, TODAY, {}).chamTest; };
  const viec = (p: any, o: object = {}) => { xoaNho(); return mywork.myWork(p, o); };
  const diemCuaToi = (p: any, o: object = {}) => (viec(p, o).items as any[]).filter((x) => x.group === 'score' && x.mine && !d.laViecChamCheo(x));
  /** Bốn nơi: `/my-work` (số gập), các dòng việc, Lịch Test, hàm cho nơi khác. Trả số chung; lệch thì báo. */
  const bonNoi = (p: any, ten: string) => {
    const a = viec(p).chamTest, b = tong(diemCuaToi(p), (x) => x.soBai), c = lichTest(p);
    xoaNho(); const e = dem.demChamTestCua(p, { homNay: TODAY });
    assert(a.tong === b && a.tong === c.tong && a.tong === e.tong, `${ten}: my-work ${a.tong} · dòng việc ${b} · Lịch Test ${c.tong} · hàm ${e.tong}`);
    assert(JSON.stringify(a.theoLop) === JSON.stringify(c.theoLop) && JSON.stringify(a.theoLop) === JSON.stringify(e.theoLop), `${ten}, theo lớp: ${JSON.stringify([a.theoLop, c.theoLop, e.theoLop]).slice(0, 600)}`);
    assert(JSON.stringify(a.chung) === JSON.stringify(c.chung) && JSON.stringify(a.chung) === JSON.stringify(e.chung), `${ten}, chung: ${JSON.stringify([a.chung, c.chung, e.chung])}`);
    for (const l of a.theoLop) {
      xoaNho();
      const rieng = dem.demChamTestCua(p, { classIds: [l.classId], homNay: TODAY });
      assert(l.bai === rieng.tong && l.bai === tong(l.tuan, (x: any) => x.bai), `${ten} ${l.code}: ${l.bai} · riêng lớp ${rieng.tong}`);
      assert(l.tuan.map((x: any) => x.weekStart).join() === [...l.tuan.map((x: any) => x.weekStart)].sort().join(), `${ten} ${l.code}: tuần cũ nhất phải đứng đầu`);
    }
    return a;
  };

  // ---------------------------------------------------------------- Việc 3
  check('D39a2-1 vaoChamTest · quá hạn, tuần trước trở về, Speaking thêm tuần này; bài chưa có tuần vẫn tính', () => {
    const v = (skill: string, weekStart: string | null, overdue = false) => d.vaoChamTest({ skill, weekStart, overdue }, '2026-12-21');
    const ca: [string, boolean, boolean][] = [['L 14/12', v('listening', '2026-12-14'), true], ['L 21/12', v('listening', '2026-12-21'), false], ['S 21/12', v('speaking', '2026-12-21'), true],
      ['S 28/12', v('speaking', '2026-12-28'), false], ['R 28/12 quá hạn', v('reading', '2026-12-28', true), true], ['W chưa có tuần', v('writing1', null), true]];
    for (const [ten, co, mong] of ca) assert(co === mong, `${ten}: ${co}`);
  });

  check('D39a2-2 bốn nơi cùng số · GV L R W, GV Speaking, GVCN có dạy, Head cũng dạy, và mọi GV của bộ mẫu', thu(() => {
    const L = lopMoi(true), M = lopMoi(true), lrw = gv(), cn = gv(), sp = gv(['speaking']);
    for (const k of ['listening', 'reading']) { day(lrw, L.id, k); day(lrw, M.id, k); }
    day(lrw, L.id, 'writing1'); day(cn, L.id, 'writing2', 1); day(P.mbManager.userId, M.id, 'writing1'); day(sp, L.id, 'speaking');
    them(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'teacher'`, P.mbManager.userId, MB, NOW);
    const h = [hv(L.id, 'FT'), hv(L.id, 'FT'), hv(L.id, 'FT'), hv(M.id, 'FT')];
    bai(h[0], 'mock', 1, TRUOC); bai(h[1], 'mock', 1, CU); bai(h[2], 'mock', 1, T2); bai(h[3], 'mock', 1, TRUOC);
    nap();
    const a = bonNoi(loadPrincipal(lrw), 'GV L R W');
    const lop = (x: any, l: { id: number }) => x.theoLop.find((y: any) => y.classId === l.id);
    assert(lop(a, L)?.bai === 6 && lop(a, M)?.bai === 2, `GV L R W: ${JSON.stringify(a.theoLop)}`);   // hai HV × L R W1; HV thi tuần này chưa tính
    assert(lop(a, L).tuan.map((x: any) => `${x.weekStart}:${x.bai}`).join() === `${CU}:3,${TRUOC}:3`, JSON.stringify(lop(a, L).tuan));
    assert(lop(bonNoi(loadPrincipal(cn), 'GVCN'), L)?.bai === 2, 'GVCN dạy W2: hai bài');
    assert(lop(bonNoi(loadPrincipal(P.mbManager.userId), 'Head cũng dạy'), M)?.bai === 1, 'Head dạy W1 lớp M: một bài');
    const s = bonNoi(loadPrincipal(sp), 'GV Speaking');
    assert(!lop(s, L) && s.chung.bai >= 4, `Speaking của MT vào phần chung: ${JSON.stringify(s)}`);
    const ds = all(`SELECT DISTINCT ta.user_id u FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active' WHERE ta.status = 'active' ORDER BY ta.user_id`);
    let co = 0;
    for (const { u } of ds.slice(0, 25)) co += bonNoi(loadPrincipal(u), `người ${u}`).tong ? 1 : 0;
    assert(co > 3, `bộ mẫu phải có GV còn bài chấm: ${co}`);
  }));

  check('D39a2-2b Của GV · số bài Head thấy của một GV bằng số GV đó thấy', thu(() => {
    const ql = (viec(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).filter((x) => x.group === 'score' && x.ownerId && !d.laViecChamCheo(x));
    const nguoi = [...new Set(ql.map((x) => x.ownerId as number))].filter((u) => u !== P.mbManager.userId).slice(0, 12);
    assert(nguoi.length > 2, `cần vài GV còn bài: ${nguoi.length}`);
    for (const u of nguoi) {
      const cuaHo = diemCuaToi(loadPrincipal(u)), khoa = new Map(cuaHo.map((x) => [x.key, x.soBai]));
      for (const x of ql.filter((y) => y.ownerId === u)) assert(khoa.get(x.key) === x.soBai, `người ${u} ${x.key}: Head ${x.soBai} · GV ${khoa.get(x.key)}`);
    }
  }));

  check('D39a2-3 phần chung · Speaking của MT tuần này chỉ ở phần chung; Speaking của Progress tuần này là bài của GV được phân', thu(() => {
    const F = lopMoi(true), N = lopMoi(false), sp = gv(['speaking']);
    day(sp, N.id, 'speaking');
    const p = () => loadPrincipal(sp);
    nap();
    const truoc = bonNoi(p(), 'trước');
    bai(hv(F.id, 'FT'), 'mock', 1, T2); bai(hv(N.id, 'FOU'), 'progress', 1, T2);
    nap();
    const sau = bonNoi(p(), 'sau');
    assert(sau.chung.bai === truoc.chung.bai + 1 && sau.chung.lop === truoc.chung.lop + 1, `chung: ${JSON.stringify([truoc.chung, sau.chung])}`);
    assert(sau.tong === truoc.tong + 1 && sau.theoLop.find((x: any) => x.classId === N.id)?.bai === 1, `của mình: ${JSON.stringify(sau)}`);
  }));

  check('D39a2-4 HV đã chuyển lớp · bài MT0 tính cho lớp cũ ở cả bốn nơi, và ở hàng HV thì theo lớp đang học', thu(() => {
    const A = lopMoi(false), B = lopMoi(true), u = gv();
    day(u, A.id, 'listening', 1);
    const x = hv(A.id, 'FOU'), o = hv(A.id, 'FOU');
    bai(x, 'mt0', 0, TRUOC); bai(o, 'mt0', 0, TRUOC);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`).run(TODAY, x.sid);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, x.sid, B.id, TODAY, NOW);
    nap();
    const a = bonNoi(loadPrincipal(u), 'GV lớp cũ');
    assert(a.theoLop.length === 1 && a.theoLop[0].classId === A.id && a.theoLop[0].bai === 2, JSON.stringify(a.theoLop));
  }));

  check('D39a2-5 Đang theo dõi · việc chấm tuần này rời Công việc nhưng người theo dõi vẫn thấy "Chưa nhập điểm", không thành đã xong', thu(() => {
    const L = lopMoi(true), u = gv();
    day(u, L.id, 'listening', 1);
    bai(hv(L.id, 'FT'), 'mock', 1, T2);
    nap();
    assert(!diemCuaToi(loadPrincipal(u)).some((x) => x.classId === L.id), 'bài L tuần này chưa là việc');
    const khoa = `score:${L.id}|mock|p${pid(T2)}|u${u}`;
    const QL = P.mbManager;
    xoaNho();
    theoDoi.themTheoDoiViec(QL, 'cham', khoa, { userIds: [QL.userId] });
    xoaNho();
    const g = (theoDoi.nhomTheoDoiViec(QL) as any[]).find((y) => y.loai === 'cham'), chu = JSON.stringify(g ?? null);
    assert(g?.mo.some((y: any) => JSON.stringify(y).includes(khoa)) && /Chưa nhập điểm/.test(chu) && !JSON.stringify(g.vuaXong).includes(khoa), chu.slice(0, 700));
  }));

  check('D39a2-5b hàng HV · nhãn Nhập điểm theo cùng luật: L tuần này chưa hiện, L tuần trước hiện', thu(() => {
    const L = lopMoi(true), u = gv();
    day(u, L.id, 'listening', 1);
    const a = hv(L.id, 'FT'), b = hv(L.id, 'FT');
    bai(a, 'mock', 1, T2); bai(b, 'mock', 1, TRUOC);
    nap();
    const m = dhv.nhapDiemTheoEm(loadPrincipal(u), [L.id], TODAY, () => L.id);
    assert(!m.has(a.sid) && m.get(b.sid)?.kyNang.join() === 'listening', JSON.stringify([...m]));
    xoaNho();
    assert(!mywork.viecNhapDiemCuaEm(loadPrincipal(u), a.sid, TODAY, L.id).length && mywork.viecNhapDiemCuaEm(loadPrincipal(u), b.sid, TODAY, L.id).length === 1, 'việc của một HV');
  }));

  /* ------------------------------------------------------------------ Việc 4 · dòng Chấm Test */
  const { moSangTest, lamTaiCho } = await napWeb('lamTaiCho.ts'), { xepDeHien } = await napWeb('vuaXong.ts');
  const { timDongTheoKhoa }: any = await import('../worklist/moViec.ts');
  const lct = await napLopCuaToi();
  let soMa = 0;
  const cham = (lop: number, tuan: string, o: any = {}): any => ({
    key: `score:${lop}|mock|p${tuan === CU ? 1 : 2}|u7${o.duoi ?? ''}`, group: 'score', kind: 'mock', urgency: 'overdue', due: addDays(tuan, 9 + soMa++ % 2), studentId: null, studentName: `Lớp MB FT 0${lop}`, classId: lop, classCode: `MB FT 0${lop}`,
    ownerId: 7, mine: true, khung: 'ft', tuanThi: tuan, periodId: tuan === CU ? 1 : 2, contextLabel: null, count: 3, soBai: 3, emIds: [lop * 10, lop * 10 + 1, lop * 10 + 2], href: '/test/lich', actionLabel: 'Nhập điểm', tieuDe: 'Nhập điểm Reading', kns: ['reading'], ...o,
  });
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  const xep = (ds: any[], gopCham = true, xong: string[] = []) => xepDeHien(ds, TODAY, new Set(xong), new Map(ds.map((x, i) => [x.key, i])), gopCham) as any[];
  const nam = () => [cham(1, CU), cham(2, CU, { soBai: 5 }), cham(3, CU, { soBai: 1 }), cham(1, TRUOC), cham(2, TRUOC, { soBai: 2 })];

  check('D39a2-6 gộp · một dòng mỗi tuần thi, "n bài" = tổng các lớp, hạn sớm nhất; tắt gộp thì mỗi lớp một dòng; Speaking chung, dòng không tuần, dòng vừa xong đứng riêng', () => {
    const goc = nam(), ds = xep(goc);
    nhu(ds.map((x) => [x.tuanThi, x.soBai, x.con.length, x.due]), [[CU, 9, 3, goc.slice(0, 3).map((x) => x.due).sort()[0]], [TRUOC, 5, 2, goc.slice(3).map((x) => x.due).sort()[0]]], 'hai dòng');
    nhu(xep(goc, false).map((x) => x.key), goc.map((x) => x.key), 'có cột Phụ trách: không gộp');
    const rieng = [cham(1, CU), cham(2, CU, { key: 'gop:cham-cheo:c2|cc' }), cham(3, CU, { tuanThi: null }), cham(4, CU, { ownerId: 8 }), cham(5, CU, { khan: true })];
    nhu(xep(rieng).map((x) => x.key), rieng.map((x) => x.key), 'phải đứng riêng');
    const ba = nam().slice(0, 3);
    nhu(xep(ba, true, [ba[0].key]).map((x) => (x.con ? x.con.length : x.key)), [2, ba[0].key], 'lớp vừa xong đứng riêng cuối mục');
  });
  check('D39a2-6b vẽ · 3 lớp ghi "3 lớp", 2 lớp ghi hai mã, một lớp giữ ô kỹ năng; ô HV ghi "n bài"; không nút xổ', () => {
    const goc = [...nam(), cham(4, T2, { soBai: 2, periodId: 3 })];
    const html = veDs({ muc: [{ key: 'cham-test', label: 'Chấm Test', items: xep(goc) }], dem: new Map([['cham-test', { n: 6, quaHan: 0, ganHan: 0 }]]), soHien: 10, onOpen() {}, chon: null, xong: new Set(), moTrang: () => true, moCaDong: () => false, theoDoi: () => false, sangTest: () => true });
    const dong = html.split('data-hd="cv-dong"').slice(1).map((x: string) => chuCua(`<i ${x}`));
    assert(dong.length === 3 && /3 lớp/.test(dong[0]) && /9 bài/.test(dong[0]) && /MB FT 01/.test(dong[1]) && /MB FT 02/.test(dong[1]) && /5 bài/.test(dong[1]) && /MB FT 04/.test(dong[2]) && /2 bài/.test(dong[2]) && / R /.test(` ${dong[2]} `), JSON.stringify(dong));
    assert(!/aria-expanded="(true|false)"[^>]*>[^<]*<span>9 bài/.test(html) && /MB FT 01, MB FT 02, MB FT 03/.test(html), 'đủ mã ở title, không xổ');
  });
  check('D39a2-7 bấm · một lớp sang đúng tuần + lớp, từ hai lớp chỉ tuần; danh sách có cột Phụ trách, việc đã xong, Speaking chung, dòng không có tuần: panel như cũ', () => {
    const [hai] = xep([cham(1, CU), cham(2, CU)]), mot = cham(3, TRUOC);
    nhu([moSangTest(mot, false), moSangTest(hai, false)], [d.duongLichTest({ periodId: 2, classId: 3 }), d.duongLichTest({ periodId: 1 })], 'đường');
    nhu([moSangTest(mot, true), moSangTest({ ...mot, xong: TODAY }, false), moSangTest(cham(1, CU, { duoi: '|cc' }), false), moSangTest({ ...mot, key: d.KHOA_CHAM_SPEAKING }, false), moSangTest({ ...mot, periodId: null }, false), moSangTest({ ...mot, group: 'cause' }, false)], [null, null, null, null, null, null], 'mở panel');
    assert(lamTaiCho({ ...mot, luot: 'mt:1' }) === true, 'link chuông, Nhắc việc vẫn mở panel');
    const tab = readFileSync(new URL('../../../../web/src/modules/congViec/HoTroHocVienTab.tsx', import.meta.url), 'utf8');
    assert(/x\.key === viec \|\| !moSangTest\(x, !chamCuaMinh\)/.test(tab), 'Việc tiếp bỏ dòng Chấm Test');
  });
  check('D39a2-8 giữ khoá · khoá việc của từng lớp còn trong `con`, link cũ tìm ra việc đó', () => {
    const goc = nam(), ds = xep(goc);
    nhu(ds.flatMap((x) => x.con.map((c: any) => c.key)).sort(), goc.map((x) => x.key).sort(), 'khoá');
    for (const g of goc) assert(timDongTheoKhoa(ds.flatMap((x) => x.con), g.key)?.key === g.key, g.key);
  });
  check('D39a2-9 tìm · mã lớp, "MT0", lớp HV đang học, lọc một lớp vẫn ra dòng gộp (N475)', () => {
    const [x] = xep([cham(1, CU, { chuTim: ['CP FT 088', 'MT0'] }), cham(2, CU)]);
    for (const chu of ['mb ft 02', 'mt0', 'cp ft 088']) assert(d.khopTimViec(x, chu), chu);
    assert(d.viecCuaLop(x, 2) && !d.viecCuaLop(x, 9), 'lọc lớp');
  });

  /* ------------------------------------------------------------------ Việc 5 · chip Lớp của tôi */
  check('D39a2-10 chip · lớp có 2 việc chấm, 1 việc SOS → một chip "Học thuật 3"; bấm = lọc hạng mục + lớp, bấm lại = bỏ cả hai; danh sách còn đúng 3 việc, Chấm Test đứng đầu; BPXL thấy "Xếp lịch họp"', () => {
    const viec = (group: string, o: any = {}) => ({ ...cham(7, TRUOC), key: `${group}:${JSON.stringify(o)}`, group, studentId: 70, studentName: 'HV Mẫu', tuanThi: null, soBai: undefined, kind: undefined, emIds: undefined, tieuDe: '', ...o });
    const ds = [cham(7, TRUOC), cham(7, CU), viec('phoi_hop_sos', { key: 'phoi_hop:1' }), cham(8, TRUOC)], chip = lct.chipViecLop(ds, 7);
    nhu(chip.map((c: any) => `${c.nhan} ${c.so}`), ['Học thuật 3'], 'chip');
    nhu([lct.bamChipLop({ tab: 'tat-ca', lop: null }, chip[0].tab, 7), lct.bamChipLop({ tab: 'case-hoc-thuat', lop: 7 }, chip[0].tab, 7), lct.bamChipLop({ tab: 'case-hoc-thuat', lop: 8 }, chip[0].tab, 7)], [['case-hoc-thuat', 7], ['tat-ca', null], ['case-hoc-thuat', 7]], 'bấm');
    const con = ds.filter((x) => d.tabCuaViec(x) === 'case-hoc-thuat' && d.viecCuaLop(x, 7)), muc = d.chiaMucTab(con);
    assert(con.length === 3 && muc[0].key === 'cham-test', JSON.stringify(muc.map((m: any) => m.key)));
    nhu(['case-hoc-thuat', 'y-thuc'].map((tab) => lct.chipViecEm([viec('meeting_xep_lich', tab === 'y-thuc' ? { xuLyId: 3 } : { phoiHopId: 3 })]).map((c: any) => [c.tab, c.nhan])[0]), [['case-hoc-thuat', 'Xếp lịch họp'], ['y-thuc', 'Xếp lịch họp']], 'BPXL');
    const html = lct.ve({ dong: [{ classId: 7, code: 'MB FT 07', mon: ['R'], chuNhiem: false, test: null, chip }], dangLoc: { tab: 'case-hoc-thuat', lop: 7 }, onLoc() {}, dangTai: false, loi: null });
    assert(/aria-pressed="true"[^>]*title="3 việc"/.test(html), html.slice(-700));
  });

  /* ------------------------------------------------------------------ Việc 6 · Admin ba góc nhìn */
  const taiKhoan = (role: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d39a2.ad${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d39a2', fullName: `Thử D39a2 ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number);
  const ngoc = (p: any, nguoi: 'toi' | 'gv' | 'tat-ca') => (viec(p, nguoi === 'toi' ? {} : { nguoi: 'tat-ca', tachCuaToi: true }).items as any[]).filter((x) => d.khopNguoiViec(x, nguoi) && (nguoi !== 'gv' || d.viecGapCuaGv(x, TODAY)));
  check('D39a2-11 quyền Admin · ở cả ba góc nhìn chỉ có việc chấm, theo dõi Báo cáo PH, việc giao cho chính Admin; không Case, SOS, vi phạm; chi nhánh khác không ra dòng nào', thu(() => {
    const ad = taiKhoan('office_admin'), CP = all(`SELECT id FROM branches WHERE code = 'CP'`)[0].id;
    const head = new Set((viec(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).map((x) => x.group));
    assert(['no_plan', 'cause', 'yt_xu_ly', 'phoi_hop_sos'].some((g) => head.has(g)), `bộ mẫu phải có việc Admin không được xem: ${[...head]}`);
    for (const n of ['toi', 'gv', 'tat-ca'] as const) {
      const la = ngoc(ad, n).filter((x) => x.group !== 'score' && x.group !== 'bc_ph_dot' && !(x.group === 'mgmt' && x.mine));
      nhu(la.map((x) => [n, x.group, x.key]), [], `Admin · ${n}`);
    }
    assert(ngoc(ad, 'tat-ca').some((x) => x.group === 'score'), 'Admin phải thấy việc chấm');
    let loi: any = null, dong: any[] = [];
    try { dong = viec(ad, { branchId: CP, nguoi: 'tat-ca', tachCuaToi: true }).items; } catch (e) { loi = e; }
    assert(loi ? loi.status === 403 : !dong.some((x) => x.group === 'score' || x.group === 'bc_ph_dot'), `chi nhánh khác: ${dong.length} dòng`);
  }));
  check('D39a2-12 góc nhìn · Của tôi chỉ có việc của mình (đủ như đường "của tôi"); Của GV không có dòng theo dõi Báo cáo PH, không việc của mình, mỗi GV một dòng', thu(() => {
    const ad = taiKhoan('office_admin');
    const tatCa = ngoc(ad, 'tat-ca'), toi = ngoc(ad, 'toi'), cuaGv = ngoc(ad, 'gv');
    assert(toi.every((x) => x.mine), 'Của tôi');
    nhu(tatCa.filter((x) => d.khopNguoiViec(x, 'toi')).map((x) => x.key).sort(), toi.map((x) => x.key).sort(), 'web lọc từ "Tất cả" = đường của tôi');
    assert(cuaGv.length > 0 && cuaGv.every((x) => !x.mine && x.group === 'score'), JSON.stringify(cuaGv.map((x) => x.group)));
    const tab = readFileSync(new URL('../../../../web/src/modules/congViec/HoTroHocVienTab.tsx', import.meta.url), 'utf8');
    assert(/chiChamDiem && nguoi === 'tat-ca' \? gopDiemAdmin\(ds\) : ds/.test(tab) && /const coPhamVi = laQuanLy;/.test(tab) && /coPt=\{nguoi !== 'toi' && !xemMotGv && laQuanLy\}/.test(tab), 'màn Admin');
  }));

  /* ------------------------------------------------------------------ Việc 7 · panel 720, dòng đang mở, hàng kỹ năng */
  check('D39a2-13 Việc tiếp · A, nhóm 3 HV, B đi A → HV1 → HV2 → HV3 → B; HV2 xong giữa chừng vẫn tới HV3; nhóm đang gập thì vẫn vào HV của nhóm trước khi sang việc khác hạng mục', () => {
    const v = (key: string, con?: any[]) => ({ key, nhom: 'hoc-thuat', mine: true, ...(con ? { con } : {}) });
    const di = [v('A'), v('gop', [v('HV1'), v('HV2'), v('HV3')]), v('B')].flatMap((x) => x.con ?? [x]);   // như `thuTu` ở HoTroHocVienTab
    const ke = (tu: string, xong: string[] = [], an: string[] = []) => d.viecTiepTheo(di, tu, (x: any) => !xong.includes(x.key), (x: any) => !an.includes(x.key))?.key ?? null;
    nhu(['A', 'HV1', 'HV2', 'HV3'].map((x) => ke(x)), ['HV1', 'HV2', 'HV3', 'B'], 'đi hết nhóm');
    nhu(ke('HV1', ['A', 'HV1', 'HV2']), 'HV3', 'HV2 xong giữa chừng');
    nhu(ke('B', ['A', 'B'], ['HV1', 'HV2', 'HV3']), 'HV1', 'nhóm đang gập');
  });
  check('D39a2-14 khung việc · mọi nơi 720, chỉ lưới nhiều HV toàn màn; hàng kỹ năng năm cột; nhãn và giá trị kẻ bảng', () => {
    const doc = (x: string) => readFileSync(new URL(`../../../../web/src/${x}`, import.meta.url), 'utf8');
    const khung = doc('ui/KhungPanel.tsx'), css = doc('index.css');
    assert(!/PanelViec60|60vw|960px/.test(khung) && !/PanelViec60/.test(doc('modules/classes/ClassOverviewPage.tsx') + doc('modules/students/StudentDetailPage.tsx')), 'còn bề rộng khác 720');
    nhu(css.match(/--pn-w: [^;]+/g), ['--pn-w: min(60vw, 720px)', '--pn-w: 720px'], 'khung việc ở Công việc');
    assert(/\[data-pn\]:has\(\.hs-tk\) \{ width: 720px;/.test(css), 'khung thi thật');
    assert(/\n  \.kn-tabs, \.cs-lo-tab \{ display: grid; grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);/.test(css), 'hàng kỹ năng');
    assert(/\.kgv:not\(\.vt-kgv\) > \.kgv-theo \{[^}]*border-top: 1px solid var\(--line\)/.test(css), 'kẻ giữa hai hàng của khối đầu');
    assert(/\.cv-trang\.co-pn \.cvA-v \.cvA-pt \.ten-gon \{ display: inline; \}/.test(css), 'khung 720: người phụ trách dưới mã lớp ghi tên gọn');
    assert(/ghiLop=\{maLopCham\.length > 1\}/.test(doc('modules/congViec/DanhSachViec.tsx')) && /nhieuLop = ghiLop \|\|/.test(doc('modules/congViec/ODoiCham.tsx')), 'dòng nhiều lớp: hộp đổi người chấm ghi mã lớp');
  });

  void fileURLToPath; void classId;
}
