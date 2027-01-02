/**
 * PHÉP KIỂM ĐỢT 77c (`docs/superpowers/specs/2026-12-31-dot-76/ke-hoach.md` mục 22, mẫu `thiet-ke/v80/ban-giao.html`): phiếu Bàn giao ba nhóm, ngày sinh HV trong gói trả về, dải bàn giao ở
 * Hồ sơ lớp cho GV mới khi phiếu còn dở. Tên trong ca là tên giả.
 */
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot77cTests({ check, checkAsync, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 77c · Phiếu Bàn giao');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const gv: any = await import('../classes/banGiaoGv.ts'), pc: any = await import('../classes/phanCongGv.ts'), lenh: any = await import('../classes/lenhChuyen.ts'), bg: any = await import('../classes/banGiao.ts'), { daiLop }: any = await import('../classes/daiChuyenLop.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, soCauSql }: any = await import('../platform/nguCanhRequest.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { lam(fn); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const thuA = (fn: () => Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d77c.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d77c', fullName: `Người D77C ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = (gan: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D77C-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gan)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho(); return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D77C ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D77C-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };

  const dungGv = (co: boolean[], hieuLuc?: string) => {
    const [a, b, k] = [nguoi('teacher'), nguoi('teacher'), nguoi('teacher')], A = loadPrincipal(a), X = lop({ gvcn: a, listening: a, reading: a, writing: k }), sid = co.map(() => em(X));
    lam(() => pc.luuPhanCong(HEAD, { ...(hieuLuc ? { hieuLuc } : {}), lop: [{ classId: X, slots: [{ userId: a, skill: null, isCore: true }, { userId: a, skill: 'reading', isCore: false }, { userId: k, skill: 'writing', isCore: false }, { userId: b, skill: 'listening', isCore: false }] }] }));
    const id = one('SELECT id FROM ban_giao_gv WHERE class_id = ?', X).id as number;
    const gop = (s: number) => lam(() => gv.ghiGopYGv(A, id, { studentId: s, mon: 'listening', noiDung: `Nhận xét riêng HV ${s}` })); co.forEach((c, i) => { if (c) gop(sid[i]); });
    const doc = (u: number) => lam(() => gv.phieuBanGiaoGv(loadPrincipal(u), id));
    return { a, b, k, A, X, sid, id, gop, doc };
  };

  const dai = (u: number, X: number) => lam(() => daiLop(loadPrincipal(u), X, { pr: {}, ft: true, ct: 'FT' })).banGiaoGv as any[];
  check('77c-1 · ngày sinh HV có trong phiếu Bàn giao chuyển lớp và Đổi GV, cả khi phiếu đã xong; HV chưa có ngày sinh thì null', thu(() => {
    const x = dungGv([true, true]); chay(`UPDATE students SET dob = '2010-09-04' WHERE id = ?`, x.sid[0]); const ns = (p: any) => Object.fromEntries(p.em.map((e: any) => [e.studentId, e.ngaySinh])), can = { [x.sid[0]]: '2010-09-04', [x.sid[1]]: null };
    bang(ns(x.doc(x.a)), can, 'đổi GV, còn mở'); lam(() => gv.xacNhanBanGiaoGv(x.A, x.id)); bang(ns(x.doc(x.b)), can, 'đổi GV, đã xong');
    const g = nguoi('teacher'), A = lop({ gvcn: g }), C = lop({ gvcn: nguoi('teacher') }), s = em(A); chay(`UPDATE students SET dob = '2011-02-17' WHERE id = ?`, s);
    bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: s, huong: 'chuyen_lop', toClassId: C, tuan: addDays(T2, 14), lyDo: 'Thử' }] })).ok.length, 1, 'dựng');
    const p = lam(() => bg.phieuBanGiao(loadPrincipal(g), { lopNguonId: A })); bang([p.ds[0].ngaySinh, p.ds[0].choTen], ['2011-02-17', one('SELECT full_name n FROM users WHERE id = ?', g).n], 'chuyển lớp');
  }));
  check('77c-2 · dải bàn giao ở Hồ sơ lớp hiện cho GV mới khi phiếu còn dở: chỉ khi đã có HV xác nhận, đếm đúng số HV đọc được; GV khác không thấy; Hoàn tác thì hết; xong thì về dải như cũ', thu(() => {
    const x = dungGv([true, true, false]); bang([dai(x.b, x.X).length, dai(x.k, x.X).length], [0, 0], 'chưa HV nào xác nhận');
    const r = lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] })), [d] = dai(x.b, x.X);
    bang([d?.id, d?.vai, d?.du, d?.tong, d?.xong], [x.id, 'nhan', 1, 3, false], 'dải'); bang(dai(x.k, x.X).length, 0, 'GV khác'); bang([dai(HEAD.userId, x.X)[0].vai, dai(HEAD.userId, x.X)[0].du], ['doc', 2], 'Head như cũ');
    const p = x.doc(x.b); const ten = one('SELECT full_name n FROM users WHERE id = ?', x.a).n; bang([p.em.length, p.tongHv, p.nguoiXem.nhan, x.doc(x.a).nguoiXem.nhan, p.em[0].xacNhanBoi, p.nguoiLam], [1, 3, true, false, ten, ten], 'phiếu GV mới đọc');
    lam(() => gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: r.xacNhan, luc: r.luc })); bang(dai(x.b, x.X).length, 0, 'Hoàn tác xác nhận');
    x.gop(x.sid[2]); lam(() => gv.xacNhanBanGiaoGv(x.A, x.id)); bang(dai(x.b, x.X).map((y: any) => [y.vai, y.xong]), [['doc', true]], 'phiếu xong');
  }));
  check('77c-3 · dải của GV mới thêm một câu, không theo số HV; người khác không thêm câu nào', thu(() => {
    const dem = (n: number) => { const x = dungGv(Array.from({ length: n }, () => true)); lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(0, -1) })); return [x.b, x.k].map((u) => { const p = loadPrincipal(u); xoaNho(); const d = soCauSql(); chayTrongRequest('GET', () => daiLop(p, x.X, { pr: {}, ft: true, ct: 'FT' })); return soCauSql() - d; }); };
    const [n2, n9] = [dem(2), dem(9)]; console.log(`      (dải Hồ sơ lớp: GV mới ${n2[0]} câu, GV khác ${n2[1]} câu)`); bang(n9, n2, 'theo số HV'); assert(n2[0] - n2[1] <= 1, `thêm quá một câu: ${n2}`);
  }));

  // ---------------------------------------------------------------- web
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  const g = globalThis as any, raf = g.requestAnimationFrame;
  try {
    const may = { cl: null as any, gv: null as any, loi: (_u: string): any => null };
    web = await napWebThiThat(async (m, u) => (m === 'GET' ? { ma: 200, than: /^\/ban-giao-gv|^\/lenh-chuyen/.test(u) ? JSON.parse(JSON.stringify(/ban-giao-gv/.test(u) ? may.gv : may.cl)) : [] } : may.loi(u) ?? { ma: 200, than: { ok: true } }), TODAY,
      `export { BanGiaoPanel } from './web/src/modules/classes/BanGiaoPanel.tsx'; export { BanGiaoGvPanel } from './web/src/modules/classes/BanGiaoGvPanel.tsx'; export { DaiLopChuyen } from './web/src/modules/classes/DaiChuyenLop.tsx'; export { OGopY } from './web/src/modules/classes/banGiaoChung.tsx';`);
    g.requestAnimationFrame = (f: () => void) => { f(); return 0; }; g.document.getElementById = () => null;
    const S = web.S, nghi = async () => { for (let i = 0; i < 6; i++) do await new Promise((r) => setTimeout(r, 0)); while (S.dang); };
    /** Chữ hiện trên màn, vẽ cả thành phần con không có trạng thái. */
    const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? (typeof x.type === 'function' ? chu(x.type(x.props)) : chu(x.props?.children)) : String(x));
    const nhom = (cay: any) => timPt(cay, (y) => typeof y.props.chu === 'string' && typeof y.props.n === 'number').map((y) => [y.props.nhom, y.props.chu, y.props.n]);
    const hang = (cay: any) => timPt(cay, (y) => typeof y.props.ten === 'string' && typeof y.props.onMo === 'function');
    /** Phiếu Chuyển lớp (Đợt 89): đầu mỗi khối lớp mới; dấu từng môn và Nhận xét của một HV; số HV theo trạng thái. */
    const khoi = (cay: any) => timPt(cay, (y) => y.type === 'h3' && y.props.className === 'bn-dau').map(chu), dauHv = (cay: any, id: number) => timPt(hang(cay).find((h) => h.props.id === id)!.props.dau, (y) => typeof y.props.k === 'string').map((y) => y.props.k);
    const thu3 = (cay: any) => hang(cay).map((h) => [h.props.id, h.props.nhom]);
    const oNx = (cay: any) => timPt(cay, (y) => y.type === 'textarea' && y.props['data-nx'] !== undefined)[0], oMon = (cay: any, ma: string) => timPt(cay, (y) => y.type === 'textarea' && String(y.props.id).endsWith(`|${ma}`))[0];
    const lui = (cay: any) => [...timPt(cay, (y) => typeof y.props.onLui === 'function'), ...timPt(hang(cay).map((h) => h.props.vua), (y) => typeof y.props.onLui === 'function')];
    const luiAi = (cay: any) => { const ai = timPt(cay, (y) => !!y.props.ai).map((y) => y.props.ai); return timPt(ai, (y) => typeof y.props.onLui === 'function'); };
    const NX = 'Chăm, làm bài đều.', mon = (ma: string, noiDung: string | null = null, o: object = {}) => ({ ma, ten: ma, ngan: ma, noiDung, nguoiGhi: noiDung ? 'A' : null, ghiLuc: noiDung ? NOW : null, dienThay: false, gvbm: ['GV'], lamLai: false, id: null, cungGv: false, canGhi: !noiDung, ...o });
    const hv = (id: number, o: object = {}) => ({ lenhId: id, studentId: id, ten: `HV ${id}`, ngaySinh: '2010-09-04', maHv: '', huong: 'chuyen_lop', trangThaiLenh: 'cho', lopDich: { id: 2, code: 'Y' }, tuan: T2, ngayXemLai: null, dot: T2, hanGvbm: null, hanGvcn: addDays(TODAY, 5), hanMacDinh: addDays(TODAY, 5),
      phieu: { khoa: 'dang' }, soMonDaGhi: 0, soMon: 0, tuDien: null, tuDienDaChup: false, mon: [], writingCu: null, nhanXetChung: null, diemMon: null, xacNhan: null, gvbmChuaBanGiao: [], suaDuoc: false, gvcnCung: false, monBo: [], xacNhanDuoc: true, cuaGvcnCu: false, choTen: 'GVCN Cũ', ...o });
    const phieu = (ds: any[], xem: object = {}) => ({ lop: { id: 7, code: 'X', ct: 'FT', ft: true, mon: [] }, homNay: TODAY, nguoiXem: { gvcn: true, qlThay: false, monGhi: [], monDay: ['W'], xacNhan: true, xemTuNguon: true, ql: false, suaPhieu: false, lamThay: null, ...xem },
      tong: ds.length, daXacNhan: 0, dot: [{ tuan: T2, tong: ds.length, daXacNhan: 0 }], hanGvcn: null, hanGvcnEm: null, theoMon: [], ds });
    const than = (goc: any) => { const p = [goc].flat()[0]; return p.props?.dto ? p.type(p.props) : p; };
    const moCl = (o: object = {}) => web!.mo((m) => than(m.BanGiaoPanel({ classId: 7, onClose() {}, onDone() {}, ...o }))), moGv = (o: object = {}) => web!.mo((m) => than(m.BanGiaoGvPanel({ id: 5, onClose() {}, onDone() {}, ...o })));
    const XN = { boi: 'GVCN Cũ', luc: NOW, thay: false };
    const tab = () => { let chan = false; return { e: { key: 'Tab', shiftKey: false, preventDefault() { chan = true; } }, chan: () => chan }; };

    await checkAsync('77c-4 · web, chuyển lớp (Đợt 89): một khối mỗi lớp mới, HV thiếu đứng trước, đã xác nhận đứng cuối và vẫn hiện; dấu từng môn: đã viết, mình chưa viết, GV khác chưa viết, cùng GV; xong hết thì không HV nào mở sẵn', async () => {
      may.cl = phieu([hv(1, { xacNhan: XN }), hv(2, { nhanXetChung: NX, mon: [mon('L'), mon('W'), mon('S')] }), hv(3, { mon: [mon('W', 'xong')] }), hv(4, { nhanXetChung: NX, mon: [mon('R', null, { cungGv: true })] })]);
      const ve = moCl(); let v = await ve();
      assert(khoi(v).length === 1 && /^→\s+Y.*[A-Z]$/.test(khoi(v)[0]), `đầu khối: ${khoi(v)}`); bang(thu3(v), [[3, 'thieu'], [2, 'cho'], [4, 'cho'], [1, 'xong']], 'hàng');
      bang([3, 2, 4, 1].map((i) => dauHv(v, i)), [['trong', 'co', 'trong', 'trong', 'toi'], ['cho', 'toi', 'cho', 'trong', 'co'], ['trong', 'trong', 'trong', 'cung', 'co'], ['trong', 'trong', 'trong', 'trong', 'cho']], 'dấu L, W, S, R, Nhận xét'); bang(hang(v).map((h) => h.props.mo), [true, false, false, false], 'mở HV thiếu đầu tiên');
      assert(/GVCN Cũ xác nhận/.test(hang(v).at(-1).props.chon.props.chu), 'HV đã xác nhận: ai, ngày'); may.cl = phieu([hv(1), hv(2, { lopDich: { id: 3, code: 'Z' } }), hv(3, { tuan: addDays(T2, 7) })]); bang(khoi(await moCl()()).length, 3, 'khác lớp hoặc khác tuần: khối riêng');
      const di: string[] = []; may.cl = phieu([hv(1, { xacNhan: XN }), hv(2, { xacNhan: XN })]); v = await moCl({ onTiep() { di.push('tiep'); } })();
      bang([thu3(v), hang(v).map((h) => h.props.mo), chu(v.props.chan.chinh)], [[[1, 'xong'], [2, 'xong']], [false, false], 'Việc tiếp ›'], 'xong hết');
      may.cl = phieu([hv(1, { nhanXetChung: NX })], { gvcn: false, xacNhan: false, monDay: [] }); v = await moCl()(); bang([dauHv(v, 1), v.props.chan.chinh, /Chờ GVCN Cũ xác nhận/.test(chu(v.props.children))], [[], undefined, true], 'người chỉ đọc, một HV: không cột dấu');
      may.cl = phieu([]); assert(/Không có HV cần bàn giao/.test(chu((await moCl()()).props.children)), 'rỗng');
    });

    await checkAsync('77c-5 · web, chuyển lớp: HV không nhảy nhóm lúc đang gõ; rời ô thì sang nhóm giữa, vẫn đang mở, có Đã lưu và Hoàn tác tại ô; Hoàn tác trả chữ cũ', async () => {
      may.cl = phieu([hv(1), hv(2, { nhanXetChung: NX })]); const ve = moCl(); let v = await ve();
      oNx(v).props.onChange({ target: { value: NX } }); v = await ve();
      bang([thu3(v), chu(v.props.chan.chinh)], [[[1, 'cho'], [2, 'cho']], 'Xác nhận 2 HV'], 'đang gõ: chỗ đứng giữ, số ở nút đổi ngay');
      oNx(v).props.onBlur(); await nghi(); v = await ve();
      bang([thu3(v), hang(v)[0].props.mo, S.gui], [[[1, 'cho'], [2, 'cho']], true, [{ m: 'PUT', u: '/lenh-chuyen/1/nhan-xet-nhap', b: { nhanXetChung: NX, vuaLuu: '' } }]], 'rời ô');
      S.gui.length = 0; lui(v)[0].props.onLui(); await nghi(); v = await ve();
      bang([S.gui, oNx(v).props.value, thu3(v)[0], lui(v).length], [[{ m: 'PUT', u: '/lenh-chuyen/1/nhan-xet-nhap', b: { nhanXetChung: '', vuaLuu: NX } }], '', [1, 'thieu'], 0], 'Hoàn tác');
    });

    await checkAsync('77c-6 · web: Tab ở ô Nhận xét lưu rồi mở HV thiếu kế, hàng vừa ghi có Đã lưu và Hoàn tác; HV cuối thì không mở thêm; Shift+Tab như thường', async () => {
      may.cl = phieu([hv(1), hv(2, { nhanXetChung: NX }), hv(3)]); const ve = moCl(); let v = await ve();
      const t0 = tab(); oNx(v).props.onKeyDown({ ...t0.e, shiftKey: true }); bang(t0.chan(), false, 'Shift+Tab');
      oNx(v).props.onChange({ target: { value: NX } }); v = await ve(); const t1 = tab(); oNx(v).props.onKeyDown(t1.e); await nghi(); v = await ve();
      bang([t1.chan(), S.gui.length, hang(v).filter((h) => h.props.mo).map((h) => h.props.id), chu(hang(v).find((h) => h.props.id === 1)!.props.vua)], [true, 1, [3], 'Hoàn tác'], 'sang HV thiếu kế');
      oNx(v).props.onChange({ target: { value: NX } }); v = await ve(); oNx(v).props.onKeyDown(tab().e); await nghi(); v = await ve();
      bang([S.gui.length, hang(v).filter((h) => h.props.mo).map((h) => h.props.id), chu(v.props.chan.chinh)], [2, [3], 'Xác nhận 3 HV'], 'HV cuối: tới nút chính');
    });

    await checkAsync('77c-7 · web, chuyển lớp: Hoàn tác câu môn viết lần đầu thì gỡ câu; câu đã có thì trả câu cũ', async () => {
      may.cl = phieu([hv(1, { mon: [mon('W'), mon('L', 'câu cũ')] })]); const ve = moCl(); let v = await ve();
      const viet = async (ma: string, x: string) => { oMon(v, ma).props.onChange({ target: { value: x } }); v = await ve(); oMon(v, ma).props.onBlur(); await nghi(); v = await ve(); };
      await viet('W', 'câu mới'); S.gui.length = 0; luiAi(v)[0].props.onLui(); await nghi(); v = await ve();
      bang([S.gui, oMon(v, 'W').props.value], [[{ m: 'POST', u: '/lenh-chuyen/1/ban-giao-mon/go-chen', b: { mon: 'W', noiDung: 'câu mới' } }], ''], 'câu đầu tiên');
      await viet('L', 'câu sửa'); S.gui.length = 0; luiAi(v)[0].props.onLui(); await nghi(); v = await ve();
      bang([S.gui, oMon(v, 'L').props.value], [[{ m: 'PUT', u: '/lenh-chuyen/1/ban-giao-mon', b: { mon: 'L', noiDung: 'câu cũ', vuaLuu: 'câu sửa' } }], 'câu cũ'], 'câu đã có');
    });

    await checkAsync('77c-8 · web, đổi GV: ba nhóm; gõ xong thì nút đếm ngay; Hoàn tác câu đầu tiên thì gỡ câu; GV mới thấy "a/b HV đã xác nhận" của cả phiếu, không có nút xác nhận', async () => {
      const e = (id: number, x: string | null, xn: string | null = null) => ({ studentId: id, ten: `HV ${id}`, ngaySinh: null, tuDien: null, gopY: { listening: x ? { noiDung: x, nguoiGhi: 'A', ghiLuc: NOW, dienThay: false } : null }, xacNhan: xn, xacNhanBoi: xn && 'A' });
      const p = (ds: any[], xem: object = {}) => ({ id: 5, lop: { id: 7, code: 'X', ct: 'FT' }, nguoiCu: { id: 1, ten: 'A' }, nguoiLam: 'A', cot: [{ mon: 'listening', nhan: 'L', ten: 'Listening', nguoiMoi: { id: 2, ten: 'B' } }], han: addDays(TODAY, 5), hieuLuc: TODAY, trangThai: 'mo', homNay: TODAY, nhanXetChung: null, xacNhan: null, em: ds, tongHv: 3, nguoiXem: { viet: true, xacNhan: true, thay: false, lamThay: null, moLai: false, ...xem }, viecChinh: null });
      may.gv = p([e(1, 'a', NOW), e(2, 'b'), e(3, null)]); const ve = moGv(); let v = await ve();
      bang([nhom(v), thu3(v), chu(v.props.dau.dong2[0]), chu(v.props.chan.trai), chu(v.props.chan.chinh)], [[['thieu', 'Thiếu nhận xét', 1], ['cho', 'Chờ bạn xác nhận', 1], ['xong', 'Đã xác nhận', 1]], [[3, 'thieu'], [2, 'cho']], '1/3 HV đã xác nhận', 'Còn 1 HV thiếu', 'Xác nhận 1 HV'], 'ba nhóm');
      const o = () => timPt(v, (y) => typeof y.props.onLuu === 'function' && y.props.khoa === '3|listening')[0].props;
      o().onGo('c'); v = await ve(); bang(chu(v.props.chan.chinh), 'Xác nhận 2 HV', 'đang gõ'); await o().onLuu('c'); await nghi(); v = await ve();
      S.gui.length = 0; o().onLui(); await nghi(); v = await ve(); bang([S.gui, o().giaTri, thu3(v)[0]], [[{ m: 'POST', u: '/ban-giao-gv/5/gop-y/go-chen', b: { studentId: 3, mon: 'listening', noiDung: 'c' } }], '', [3, 'thieu']], 'Hoàn tác');
      may.gv = p([e(1, 'a', NOW)], { viet: false, xacNhan: false, nhan: true }); v = await moGv()(); bang([nhom(v), chu(v.props.dau.dong2[0]), !!v.props.chan.chinh, hang(v).length], [[['xong', 'Đã xác nhận', 1]], '1/3 HV đã xác nhận', false, 1], 'GV mới');
    });

    await checkAsync('77c-9 · web: dải bàn giao của GV mới ghi số HV đã xác nhận và nút Đọc bàn giao; của Head vẫn là Xem', async () => {
      const mo: number[] = [], dai = (vai: string) => ({ banGiaoGv: [{ id: 9, monNgan: ['L'], nguoiCu: 'GV Cũ', nguoiMoi: 'GV Mới', du: 1, tong: 3, han: TODAY, vai, xong: false }], gop: {}, viewer: {}, banGiaoMon: [] });
      const ve = async (vai: string) => { const v = await web!.mo((m) => m.DaiLopChuyen({ dai: dai(vai), homNay: TODAY, onChuyenTiep() {}, onBanGiao() {}, onBanGiaoGv: (i: number) => mo.push(i) }))(), d = timPt(v, (y) => typeof y.type === 'function' && !!y.props.dai)[0]; const c = d ? d.type(d.props) : v; const x = timPt(c, (y) => typeof y.props.nhan === 'string' && 'nut' in y.props)[0]; return [x.props.nhan, chu(x.props.children), chu(x.props.nut), x]; };
      const [ten, than1, nut, x] = await ve('nhan'); bang([ten, than1, nut], ['Bàn giao L từ GV Cũ', '1/3 HV đã xác nhận', 'Đọc bàn giao'], 'GV mới'); (x as any).props.nut.props.onClick(); bang(mo, [9], 'mở');
      const h = await ve('doc'); bang([h[0], h[2]], ['Bàn giao L cho GV Mới', 'Xem'], 'Head');
    });

    // ---------------------------------------------------------------- lỗi rà lần 1
    const dungCl = (n = 1) => {
      const [g1, b1] = [nguoi('teacher'), nguoi('teacher')], A = lop({ gvcn: g1, listening: b1, reading: g1 }), C = lop({ gvcn: nguoi('teacher') }), sid = Array.from({ length: n }, () => em(A));
      bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: sid.map((s) => ({ studentId: s, huong: 'chuyen_lop', toClassId: C, tuan: addDays(T2, 14), lyDo: 'Thử' })) })).ok.length, n, 'dựng');
      return { g: g1, b: b1, G: loadPrincipal(g1), B: loadPrincipal(b1), A, C, sid, ds: sid.map((s) => one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ?', s).id as number) };
    };
    const emGv = (id: number, x: string | null, o: object = {}) => ({ studentId: id, ten: `HV ${id}`, ngaySinh: null, tuDien: null, gopY: { listening: x ? { noiDung: x, nguoiGhi: 'A', ghiLuc: NOW, dienThay: false } : null }, xacNhan: null, xacNhanBoi: null, ...o });
    const phieuGv = (ds: any[], o: object = {}) => ({ id: 5, lop: { id: 7, code: 'X', ct: 'FT' }, nguoiCu: { id: 1, ten: 'A' }, nguoiLam: 'A', cot: [{ mon: 'listening', nhan: 'L', ten: 'Listening', nguoiMoi: { id: 2, ten: 'B' } }], han: addDays(TODAY, 5), hieuLuc: TODAY, trangThai: 'mo', homNay: TODAY, nhanXetChung: null, xacNhan: null, em: ds, tongHv: ds.length, nguoiXem: { viet: true, xacNhan: true, thay: false, lamThay: null, moLai: false }, viecChinh: null, ...o });
    const oGv = (v: any, khoa: string) => timPt(v, (y) => typeof y.props.onLuu === 'function' && y.props.khoa === khoa)[0].props;
    /** Tải lại phiếu với bản máy chủ mới. */
    const taiLai = () => { for (const k of S.doc.keys()) S.cu.add(k); };
    const DUNG = { ma: 409, than: { error: 'Ô này vừa có người sửa' } };

    check('77c-10 · Hoàn tác một ô mà người khác đã sửa tiếp: 409, giữ chữ mới, ở cả năm ô của hai phiếu; chưa ai sửa thì Hoàn tác được', thu(() => {
      const x = dungGv([true]), s = x.sid[0], gop = (p: any, noiDung: string, vuaLuu?: string) => () => gv.ghiGopYGv(p, x.id, { studentId: s, mon: 'listening', noiDung, vuaLuu }), docGop = () => x.doc(x.a).em[0].gopY.listening.noiDung;
      lam(gop(x.A, 'A')); lam(gop(x.A, 'B')); lam(gop(HEAD, 'C')); bang([ma(gop(x.A, 'A', 'B')), docGop()], [409, 'C'], 'góp ý'); bang([ma(gop(HEAD, 'B', 'C')), docGop()], [200, 'B'], 'góp ý, không ai sửa tiếp');
      const chung = (p: any, c: string, v?: string) => () => gv.ghiNhanXetChungGv(p, x.id, c, v); lam(chung(x.A, 'B')); lam(chung(HEAD, 'C')); bang([ma(chung(x.A, '', 'B')), x.doc(x.a).nhanXetChung, ma(chung(HEAD, '', 'C')), x.doc(x.a).nhanXetChung], [409, 'C', 200, null], 'nhận xét chung');
      const y = dungCl(), l = y.ds[0], doc = () => lam(() => bg.phieuBanGiao(y.G, { lopNguonId: y.A })).ds[0], mon = (p: any, c: string, v?: string) => () => bg.ghiMon(p, l, 'listening', c, v), docMon = () => doc().mon.find((m: any) => m.ma === 'listening').noiDung;
      lam(mon(y.B, 'A')); lam(mon(y.B, 'B')); lam(mon(y.G, 'C')); bang([ma(mon(y.B, 'A', 'B')), docMon(), ma(mon(y.G, 'B', 'C')), docMon()], [409, 'C', 200, 'B'], 'câu môn');
      const nx = (p: any, c: string, v?: string) => () => bg.luuNhapNhanXet(p, l, c, v), [N1, N2, N3] = ['Nhận xét thứ nhất, đủ dài.', 'Nhận xét thứ hai, đủ dài.', 'Nhận xét thứ ba, đủ dài.'];
      lam(nx(y.G, N1)); lam(nx(HEAD, N2)); bang([ma(nx(y.G, '', N1)), doc().nhanXetChung, ma(nx(HEAD, N1, N2)), doc().nhanXetChung], [409, N2, 200, N1], 'nhận xét nháp');
      lam(() => bg.xacNhanBanGiao(y.G, l, N1)); const sua = (p: any, c: string, v?: string) => () => bg.suaBanGiao(p, l, c, v); lam(sua(y.G, N2)); lam(sua(HEAD, N3)); bang([ma(sua(y.G, N1, N2)), doc().nhanXetChung, ma(sua(HEAD, N2, N3)), doc().nhanXetChung], [409, N3, 200, N2], 'phiếu đã xác nhận');
    }));

    await checkAsync('77c-11 · web, đổi GV: Hoàn tác gửi kèm chữ vừa lưu; người khác đã sửa thì hiện chữ mới, hết nút Hoàn tác; phiếu tải lại có chữ người khác thì chữ đó thắng, bản tải trước lúc lưu thì giữ chữ vừa lưu', async () => {
      may.gv = phieuGv([emGv(1, 'a')], { nhanXetChung: 'n' }); const ve = moGv(); let v = await ve(); const O = () => oGv(v, '1|listening');
      await O().onLuu('b'); v = await ve(); taiLai(); v = await ve(); bang([O().giaTri, !!O().onLui], ['b', true], 'bản tải trước lúc lưu');
      may.loi = (u) => (/gop-y$/.test(u) ? DUNG : null); may.gv = phieuGv([emGv(1, 'c')], { nhanXetChung: 'n' }); S.gui.length = 0; S.bao.length = 0; O().onLui(); await nghi(); v = await ve(); may.loi = () => null;
      bang([S.gui[0].b, O().giaTri, !!O().onLui, S.bao.map((x: any) => x.chu)], [{ studentId: 1, mon: 'listening', noiDung: 'a', vuaLuu: 'b' }, 'c', false, ['Ô này vừa có người sửa']], 'người khác đã sửa');
      await O().onLuu('d'); v = await ve(); may.gv = phieuGv([emGv(1, 'e')], { nhanXetChung: 'm' }); taiLai(); v = await ve(); bang([O().giaTri, !!O().onLui], ['e', false], 'tải lại, chữ người khác');
      timPt(v, (y) => y.type === 'button' && y.props['aria-expanded'] === false && /Nhận xét chung/.test(chu(y)))[0]?.props.onClick(); v = await ve(); bang(oGv(v, 'chung').giaTri, 'm', 'nhận xét chung');
    });

    await checkAsync('77c-12 · web, chuyển lớp: Hoàn tác gửi kèm chữ vừa lưu; người khác đã sửa thì hiện chữ mới và không giữ chữ cũ chờ lưu lại; phiếu tải lại có chữ người khác thì chữ đó thắng, ô đang gõ dở thì giữ', async () => {
      const N1 = `${NX} Một.`, N2 = `${NX} Hai.`, N3 = `${NX} Ba.`, may1 = (nx: string, l: string) => { may.cl = phieu([hv(1, { nhanXetChung: nx, mon: [mon('L', l)] })]); };
      may1(N1, 'a'); const ve = moCl({ lenhId: 1 }); let v = await ve();
      const go = async (o: () => any, x: string, roi = true) => { o().props.onChange({ target: { value: x } }); v = await ve(); if (roi) { o().props.onBlur(); await nghi(); v = await ve(); } }, O = () => oNx(v), M = () => oMon(v, 'L');
      await go(M, 'b'); taiLai(); v = await ve(); bang([M().props.value, luiAi(v).length], ['b', 1], 'bản tải trước lúc lưu');
      may.loi = (u) => (/ban-giao-mon$|nhap$/.test(u) ? DUNG : null); may1(N1, 'c'); S.gui.length = 0; luiAi(v)[0].props.onLui(); await nghi(); v = await ve(); may.loi = () => null;
      bang([S.gui.map((x: any) => x.b), M().props.value, luiAi(v).length], [[{ mon: 'L', noiDung: 'a', vuaLuu: 'b' }], 'c', 0], 'câu môn'); M().props.onBlur(); await nghi(); bang(S.gui.length, 1, 'rời ô không lưu lại chữ cũ');
      await go(O, N2); may.loi = (u) => (/nhap$/.test(u) ? DUNG : null); may1(N3, 'c'); S.gui.length = 0; lui(v)[0].props.onLui(); await nghi(); v = await ve(); may.loi = () => null; bang([S.gui[0].b, O().props.value, lui(v).length], [{ nhanXetChung: N1, vuaLuu: N2 }, N3, 0], 'nhận xét');
      await go(O, N1); may1(N2, 'd'); taiLai(); v = await ve(); bang([O().props.value, M().props.value], [N2, 'd'], 'tải lại'); await go(O, `${N2} dở`, false); may1(N3, 'e'); taiLai(); v = await ve(); bang([O().props.value, M().props.value], [`${N2} dở`, 'e'], 'đang gõ dở');
    });

    check('77c-13 · Hoàn tác câu viết lần đầu: HV đã xác nhận (hoặc phiếu đã xong) thì không gỡ, 409; chưa xác nhận thì gỡ; câu môn viết SAU xác nhận vẫn gỡ được', thu(() => {
      const x = dungGv([true, true]), go = (i: number) => ma(() => assert(gv.goGopYVuaChen(x.A, x.id, { studentId: x.sid[i], mon: 'listening', noiDung: `Nhận xét riêng HV ${x.sid[i]}` }), 'không gỡ')), con = () => one('SELECT count(*) n FROM ban_giao_gv_em WHERE ban_giao_id = ?', x.id).n;
      lam(() => gv.xacNhanHvGv(HEAD, x.id, { ids: [x.sid[0]] })); bang([go(0), con(), go(1), con()], [409, 2, 200, 1], 'đổi GV, HV đã xác nhận'); x.gop(x.sid[1]); lam(() => gv.xacNhanBanGiaoGv(HEAD, x.id)); bang([go(1), con()], [409, 2], 'phiếu đã xong');
      const y = dungCl(), l = y.ds[0], goM = (m: string) => ma(() => assert(bg.goMonVuaChen(y.B, l, m, 'câu'), 'không gỡ')), co = () => one('SELECT count(*) n FROM ban_giao_mon WHERE lenh_id = ?', l).n, viet = () => lam(() => bg.ghiMon(y.B, l, 'listening', 'câu'));
      viet(); bang([goM('listening'), co()], [200, 0], 'chuyển lớp, chưa xác nhận'); viet(); lam(() => bg.xacNhanBanGiao(HEAD, l, 'Nhận xét của Head, đủ dài.')); bang([goM('listening'), co()], [409, 1], 'câu có lúc xác nhận');
      chay('DELETE FROM ban_giao_mon WHERE lenh_id = ?', l); chay(`UPDATE lenh_chuyen_lop SET xac_nhan_luc = '2026-01-01T00:00:00.000Z' WHERE id = ?`, l); viet(); bang([goM('listening'), co()], [200, 0], 'câu viết sau xác nhận');
    }));

    await checkAsync('77c-14 · web: xoá trắng ô bắt buộc đã lưu rồi rời ô thì trả câu đã lưu, không gửi gì, HV không kẹt ở Thiếu nhận xét', async () => {
      const gui: string[] = [], nhan: string[] = [], ve = web!.mo((m) => m.OGopY({ nhan: 'L', batBuoc: true, giaTri: 'câu cũ', onLuu: async (x: string) => { gui.push(x); }, onGo: (x: string) => nhan.push(x) })), o = (v: any) => timPt(v, (y) => y.type === 'textarea')[0].props; let v = await ve();
      o(v).onChange({ target: { value: '' } }); v = await ve(); o(v).onBlur(); await nghi(); v = await ve(); bang([gui, nhan, o(v).value, /đã giữ câu đã lưu/.test(chu(v))], [[], ['', 'câu cũ'], 'câu cũ', true], 'ô');
      may.gv = phieuGv([emGv(1, 'a'), emGv(2, 'b')]); const veP = moGv(); let p = await veP(); hang(p)[0].props.onMo(); p = await veP(); const go = async (x: string) => { oGv(p, '1|listening').onGo(x); p = await veP(); return thu3(p)[0]; };
      bang([await go(''), await go('a')], [[1, 'thieu'], [1, 'cho']], 'nhóm');
    });

    await checkAsync('77c-15 · web, mất mạng: HV vừa rời ghi "Không lưu được", không "Đủ nhận xét" hay "Đã lưu"; mở lại HV còn câu báo lỗi; lưu được thì hết', async () => {
      const tt = (v: any, id: number) => { const h = hang(v).find((x) => x.props.id === id)!; return [h.props.dau ? dauHv(v, id).at(-1) : chu(h.props.tt), chu(h.props.vua)]; };
      may.cl = phieu([hv(1), hv(2)]); let ve = moCl(), v = await ve(); const viet = async (x: string) => { oNx(v).props.onChange({ target: { value: x } }); v = await ve(); };
      await viet(NX); oNx(v).props.onBlur(); await nghi(); v = await ve(); S.loi = (m: string) => m === 'PUT'; await viet(`${NX} Thêm.`); oNx(v).props.onKeyDown(tab().e); await nghi(); v = await ve();
      bang([tt(v, 1), hang(v).find((h) => h.props.mo)!.props.id], [['loi', ''], 2], 'chuyển lớp'); hang(v).find((h) => h.props.id === 1)!.props.onMo(); v = await ve(); assert(/Không lưu được/.test(chu(hang(v).find((h) => h.props.id === 1)!.props.children)), 'mở lại mất câu báo');
      S.loi = () => false; oNx(v).props.onBlur(); await nghi(); v = await ve(); bang(tt(v, 1)[0], 'co', 'lưu lại được');
      may.gv = phieuGv([emGv(1, null), emGv(2, null)]); ve = moGv(); v = await ve(); await oGv(v, '1|listening').onLuu('b'); v = await ve(); S.loi = (m: string) => m === 'PUT'; oGv(v, '1|listening').hang.chuaLuu.set('1|listening', 'c'); await oGv(v, '1|listening').onLuu('c').catch(() => {}); v = await ve(); hang(v).find((h) => h.props.id === 2)!.props.onMo(); v = await ve();
      bang(tt(v, 1), ['Không lưu được', ''], 'đổi GV');
    });

    await checkAsync('77c-16 · web, chuyển lớp: HV người xem không xác nhận được, và phần của GVCN cũ, không tính vào phần của bạn, mở ra ghi "Chờ {tên} xác nhận"; số của bạn khớp nút và "Còn n HV thiếu"', async () => {
      may.cl = phieu([hv(1), hv(2, { xacNhanDuoc: false, choTen: 'GVCN Mới' }), hv(3, { nhanXetChung: NX }), hv(4, { nhanXetChung: NX, xacNhanDuoc: false, choTen: 'GVCN Mới' })]); let v = await moCl()();
      bang([thu3(v), chu(v.props.chan.trai), chu(v.props.chan.chinh), dauHv(v, 2), dauHv(v, 1)], [[[1, 'thieu'], [3, 'cho'], [2, 'khac'], [4, 'khac']], 'Còn 1 HV thiếu', 'Xác nhận 1 HV', ['cho'], ['toi']], 'GVCN cũ xem');
      may.cl = phieu([hv(1, { cuaGvcnCu: true, choTen: 'GVCN Cũ' }), hv(2, { nhanXetChung: NX, cuaGvcnCu: true, choTen: 'GVCN Cũ' }), hv(3, { nhanXetChung: NX })]); v = await moCl()();
      bang([thu3(v), hang(v).some((h) => h.props.mo), chu(v.props.chan.chinh), v.props.chan.trai], [[[3, 'cho'], [1, 'khac'], [2, 'khac']], false, 'Xác nhận 1 HV', undefined], 'GVCN mới xem');
      hang(v).find((h) => h.props.id === 2)!.props.onMo(); assert(!/undefined/.test(chu(v.props.chan.chinh)), 'mở HV của người khác');
    });

    check('77c-17 · tên người còn nợ xác nhận của từng HV cùng nguồn với việc Bàn giao: GVCN cũ giữ phiếu (đổi GVCN sau khi ra quyết định), hoặc người được giao tay; đã xác nhận thì trống', thu(() => {
      const y = dungCl(2), ten = (u: number) => one('SELECT full_name n FROM users WHERE id = ?', u).n, moi = nguoi('teacher'), doc = (P0: any) => lam(() => bg.phieuBanGiao(P0, { lopNguonId: y.A })).ds.map((e: any) => e.choTen);
      bang(doc(HEAD), [ten(y.g), ten(y.g)], 'GVCN đang giữ lớp');
      chay(`UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE lop_nguon_id = ?`, addDays(TODAY, -3), y.A); chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ? AND is_core = 1`, addDays(TODAY, -1), y.g, y.A);
      chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,?,'active',?)`, moi, y.A, addDays(TODAY, -1), NOW); bang([doc(HEAD), doc(loadPrincipal(moi))], [[ten(y.g), ten(y.g)], [ten(y.g), ten(y.g)]], 'GVCN cũ còn nợ');
      lam(() => bg.xacNhanBanGiao(HEAD, y.ds[0], 'Nhận xét của Head, đủ dài.')); bang(doc(HEAD).filter(Boolean), [ten(y.g)], 'đã xác nhận một HV');
    }));

    await checkAsync('77c-18 · web, cả hai phiếu: xoá trắng rồi rời ô lúc câu trước còn đang lưu thì trả đúng câu đang lưu, không gửi lần gỡ rỗng, không báo chưa lưu', async () => {
      const gui: string[] = []; let xong = () => {}; const ve = web!.mo((m) => m.OGopY({ nhan: 'L', batBuoc: true, giaTri: '', onLuu: (x: string) => { gui.push(x); return new Promise<void>((r) => { xong = r; }); } })), o = (v: any) => timPt(v, (y) => y.type === 'textarea')[0].props; let v = await ve();
      const go = async (x: string) => { o(v).onChange({ target: { value: x } }); v = await ve(); o(v).onBlur(); v = await ve(); };
      await go('câu mới'); await go(''); xong(); await nghi(); v = await ve(); bang([gui, o(v).value, /Không lưu được|Viết góp ý/.test(chu(v))], [['câu mới'], 'câu mới', false], 'đổi GV');
      may.cl = phieu([hv(1, { nhanXetChung: NX, mon: [mon('L')] })]); const veP = moCl({ lenhId: 1 }); v = await veP(); const M = () => oMon(v, 'L').props; S.gui.length = 0;
      M().onChange({ target: { value: 'câu mới' } }); v = await veP(); M().onBlur(); M().onChange({ target: { value: '' } }); v = await veP(); M().onBlur(); await nghi(); v = await veP(); bang([S.gui.map((x: any) => x.b), M().value], [[{ mon: 'L', noiDung: 'câu mới', vuaLuu: '' }], 'câu mới'], 'chuyển lớp');
    });

    await checkAsync('77c-19 · web, cả hai phiếu: người khác sửa tiếp rồi xác nhận lúc phiếu còn mở; Hoàn tác bị từ chối thì ô hiện chữ mới, chạm vào rồi rời ô không gửi gì; chữ đang gõ dở vẫn giữ', async () => {
      const N1 = `${NX} Một.`, N2 = `${NX} Hai.`, N3 = `${NX} Ba.`, XN = { xacNhan: { boi: 'Head', luc: NOW, thay: true }, suaDuoc: true }, may1 = (nx: string, o: object = {}) => { may.cl = phieu([hv(1, { nhanXetChung: nx, ...o })]); };
      may1(N1); const ve = moCl({ lenhId: 1 }); let v = await ve(); const go = async (x: string) => { oNx(v).props.onChange({ target: { value: x } }); v = await ve(); }, roi = async () => { oNx(v).props.onBlur(); await nghi(); v = await ve(); };
      await go(N2); await roi(); may.loi = (u) => (/nhap$/.test(u) ? DUNG : null); may1(N3, XN); S.gui.length = 0; lui(v)[0].props.onLui(); await nghi(); v = await ve(); may.loi = () => null;
      bang([S.gui[0].b, oNx(v).props.value], [{ nhanXetChung: N1, vuaLuu: N2 }, N3], 'chữ mới'); await roi(); bang(S.gui.length, 1, 'rời ô không ghi đè');
      await go(N2); may1(`${N3} Nữa.`, XN); taiLai(); v = await ve(); bang(oNx(v).props.value, N2, 'gõ dở sau xác nhận, dù trùng chữ đã lưu trước đó');
      may1(N1); const ve2 = moCl({ lenhId: 1 }); v = await ve2(); oNx(v).props.onChange({ target: { value: `${N1} dở` } }); v = await ve2(); may1(N3, XN); taiLai(); v = await ve2(); bang(oNx(v).props.value, `${N1} dở`, 'gõ dở lúc người khác xác nhận');
      may.gv = phieuGv([emGv(1, 'a')]); const veG = moGv(); v = await veG(); const G = () => oGv(v, '1|listening'); await G().onLuu('b'); v = await veG();
      may.loi = (u) => (/gop-y$/.test(u) ? DUNG : null); may.gv = phieuGv([emGv(1, 'c', { xacNhan: NOW, xacNhanBoi: 'Head' })]); G().onLui(); await nghi(); v = await veG(); may.loi = () => null; if (!hang(v)[0].props.mo) { hang(v)[0].props.onMo(); v = await veG(); }
      const o = timPt(v, (y) => y.props.khoa === '1|listening')[0].props; bang([o.giaTri, !!o.onLui], ['c', false], 'đổi GV');
    });
  } finally { web?.don(); g.requestAnimationFrame = raf; }
}
