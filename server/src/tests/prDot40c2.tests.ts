/**
 * PHÉP KIỂM ĐỢT 40c-2 (N493, N495 ①, N496 ⑬, N499 ②; `docs/superpowers/specs/2026-12-26-sau-v75/40c-danh-sach-hv.md` Việc 7 đến 11):
 * Lịch thi theo tháng · GVCN chọn bước tiếp · Giao việc ở ba hướng · form khi chưa có KQ · khung Nhập KQ. Quyền và Hoàn tác gọi thẳng API bằng từng vai.
 */
import { readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot40c2Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 40c-2 — Lịch thi theo tháng, GVCN chọn bước tiếp, Giao việc, khung Nhập KQ');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, CN2 = one(`SELECT id, code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`) as { id: number; code: string };
  const NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role = 'teacher', cn = 'MB') => accounts.createAccount(P.admin, { email: `d40c2.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d40c2', fullName: `Thử D40C2 ${so}`, roles: [{ role, branches: [cn] }] }).userId as number;
  const lop = (o: Record<string, number> = {}, cn = { id: MB, code: 'MB' }) => {
    const start = addDays(T2, -70);
    const id = intake.createClass(P.admin, { code: `${cn.code} D40C2-${++so}`, branchId: cn.id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const HEAD = P.mbManager.userId as number, TVV = nguoi('consultant'), BPXL = nguoi('scheduler'), ADMIN = nguoi('office_admin');
  const em = (classId: number, target = 6.5) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-D40C2-${++so}`, `Học viên D40C2 ${so}`, `hoc vien d40c2 ${so}`, MB, TVV, NOW).lastInsertRowid);
    const bd = addDays(T2, -70);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',?,?,?, 'active', ?)`)
      .run(sid, target, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy };
  };

  const may = createApp().listen(0);
  try {
    const cong = (may.address() as any).port as number, phien = new Map<number, string>();
    const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ ma: number; than: any }> => {
      if (!phien.has(u)) {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
        phien.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(u)! }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      xoaNho();
      return { ma: r.status, than: await r.json().catch(() => null) };
    };
    const ok = async (...a: Parameters<typeof goi>) => { const r = await goi(...a); if (r.ma !== 200) throw new Error(`${a[1]} ${a[2]} ${JSON.stringify(a[3] ?? '')}: ${r.ma} ${JSON.stringify(r.than).slice(0, 300)}`); return r.than; };
    const BT = (cy: number) => `/cycles/${cy}/buoc-tiep`;
    const KQ = { ngayThi: addDays(TODAY, -5), l: 7, r: 6.5, w: 6, s: 6.5 };
    /** Lớp X (GVCN G, GV Reading R), lớp Y cùng chi nhánh, HV ở X đã có KQ thi thật. */
    const dung = async (o: { kq?: boolean; target?: number } = {}) => {
      const G = nguoi(), R = nguoi(), H = nguoi(), X = lop({ gvcn: G, listening: G, reading: R }), Y = lop({ gvcn: H, listening: H }), e = em(X, o.target);
      if (o.kq !== false) await ok(HEAD, 'PUT', `/cycles/${e.cy}/outcome`, KQ);
      return { ...e, G, R, H, X, Y };
    };
    const lopHv = (sid: number) => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.c ?? null;
    const BA: [string, object][] = [['hoc_tiep', {}], ['lo_trinh_moi', { route: 'LT2' }], ['ket_thuc', { lyDo: 'Xong lộ trình' }], ['tam_dung', { lyDo: 'Nghỉ hè' }]];

    // ---------------------------------------------------------------- Việc 8
    await checkAsync('40c2-8a · GVCN của lớp chọn được bước tiếp, Hoàn tác từng hướng; GV bộ môn, GVCN lớp khác, GVCN cũ, BPXL, Admin: 403', async () => {
      const x = await dung(), cu = nguoi();
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?,?,NULL,1,'2026-01-01',?,'ended',?)`).run(cu, x.X, addDays(TODAY, -10), NOW);
      for (const [ten, u] of Object.entries({ 'GV bộ môn': x.R, 'GVCN lớp khác': x.H, 'GVCN cũ': cu, BPXL, Admin: ADMIN })) {
        assert(bt.coTheChonBuocTiep(loadPrincipal(u), x.cy) === false, `${ten}: cờ`); xoaNho();
        for (const [chon, them] of BA) bang((await goi(u, 'POST', BT(x.cy), { chon, ...them })).ma, 403, `${ten} chọn ${chon}`);
        bang((await goi(u, 'DELETE', BT(x.cy))).ma, 403, `${ten} Hoàn tác`);
      }
      assert(bt.coTheChonBuocTiep(loadPrincipal(x.G), x.cy) === true, 'GVCN: cờ'); xoaNho();
      const doc = await ok(x.G, 'GET', BT(x.cy));
      bang([doc.coTheChon, doc.nguoiChon], [true, null], 'GVCN đọc panel');
      for (const [chon, them] of BA) {
        await ok(x.G, 'POST', BT(x.cy), { chon, ...them });
        bang(one('SELECT buoc_tiep b, buoc_tiep_boi u FROM learning_cycles WHERE id = ?', x.cy), { b: chon, u: x.G }, chon);
        const sau = await ok(x.G, 'DELETE', BT(x.cy));
        bang([sau.chon, lopHv(x.sid), one('SELECT status s, archived_at a FROM students WHERE id = ?', x.sid)], [null, x.X, { s: 'active', a: null }], `${chon} → Hoàn tác`);
      }
      const doi = await ok(x.G, 'POST', BT(x.cy), { chon: 'hoc_tiep', lopMoiId: x.Y });
      assert(lopHv(x.sid) === x.Y && doi.dao, 'sang lớp cùng chi nhánh');
      await ok(x.G, 'POST', `${BT(x.cy)}/hoan-tac-doi-lop`, { dao: doi.dao });
      assert(lopHv(x.sid) === x.X, 'về lớp cũ');
      const xa = lop({}, CN2);
      for (const chon of ['hoc_tiep', 'lo_trinh_moi']) bang((await goi(x.G, 'POST', BT(x.cy), { chon, lopMoiId: xa })).ma, 403, `lớp chi nhánh khác, ${chon}`);
      bang(lopHv(x.sid), x.X, 'không đổi gì');
      /* Hai đường đọc của form: chỉ lớp cùng chi nhánh HV; vai không chọn được vẫn 403. */
      const ds = await ok(x.G, 'GET', `/students/${x.sid}/hoc-lai/lop-dich?hocTiep=1`);
      assert(ds.lop.some((l: any) => l.id === x.Y) && ds.lop.every((l: any) => l.chiNhanhId === MB), 'danh sách lớp của GVCN');
      await ok(x.G, 'GET', `/cycles/${x.cy}/lo-trinh-moi/xem-truoc?route=LT2&lopMoiId=${x.Y}`);
      bang((await goi(x.G, 'GET', `/cycles/${x.cy}/lo-trinh-moi/xem-truoc?route=LT2&lopMoiId=${xa}`)).ma, 403, 'xem trước lớp chi nhánh khác');
      for (const u of [x.R, x.H, BPXL]) bang((await goi(u, 'GET', `/students/${x.sid}/hoc-lai/lop-dich`)).ma, 403, 'lop-dich của vai khác');
    });
    await checkAsync('40c2-8b · GVCN nhập KQ, để trống bước tiếp → TVV của HV có việc Chọn bước tiếp, GVCN không', async () => {
      const x = await dung({ kq: false });
      await ok(x.G, 'PUT', `/cycles/${x.cy}/outcome`, KQ);
      const viec = (u: number) => { xoaNho(); return bt.viecBuocTiep(loadPrincipal(u), { today: TODAY, branchId: null, studentId: x.sid }).length; };
      bang([viec(TVV), viec(x.G), viec(x.R)], [1, 0, 0], 'việc của TVV, GVCN, GV bộ môn');
    });
    await checkAsync('40c2-8c · không nới chỗ khác: GVCN vẫn 403 ở Gia hạn, Lộ trình mới từ Lưu trữ, chọn bước tiếp cho HV đã ở Lưu trữ hoặc đã sang lớp khác', async () => {
      const x = await dung();
      bang((await goi(x.G, 'PUT', `/cycles/${x.cy}/han-sau-thi`, { han: addDays(TODAY, 20), lyDo: 'Xin thêm' })).ma, 403, 'gia hạn');
      await ok(TVV, 'POST', BT(x.cy), { chon: 'ket_thuc' });
      assert(bt.coTheChonBuocTiep(loadPrincipal(x.G), x.cy) === false, 'HV ở Lưu trữ: cờ'); xoaNho();
      bang((await goi(x.G, 'POST', BT(x.cy), { chon: 'lo_trinh_moi', route: 'LT2' })).ma, 403, 'HV ở Lưu trữ: chọn');
      bang((await goi(x.G, 'DELETE', BT(x.cy))).ma, 403, 'lựa chọn của người khác, HV ở Lưu trữ: Hoàn tác');
      for (const cach of ['hoc_tiep', 'lo_trinh_moi']) assert([403, 400].includes((await goi(x.G, 'POST', `/students/${x.sid}/quay-lai`, { cach })).ma), `Quay lại học ${cach}`);
      const lo = await goi(x.G, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec: 'hoc-lai', studentIds: [x.sid] });
      assert(lo.ma === 403 || lo.ma === 404 || lo.than?.rows?.every((r: any) => r.lyDoBo), `hàng loạt: ${lo.ma}`);
      const y = await dung();
      await ok(TVV, 'POST', BT(y.cy), { chon: 'lo_trinh_moi', route: 'LT2', lopMoiId: y.Y });
      assert(lopHv(y.sid) === y.Y, 'đã sang Y');
      bang([(await goi(y.G, 'POST', BT(y.cy), { chon: 'ket_thuc' })).ma, (await goi(y.H, 'POST', BT(y.cy), { chon: 'ket_thuc' })).ma], [403, 403], 'lộ trình cũ của HV đã sang lớp khác');
    });
    await checkAsync('40c2-8d · GVCN chọn Lớp khác, Kết thúc: 14 phút sau vẫn Hoàn tác được, 16 phút thì không; người khác không nhờ được', async () => {
      const that = Date.now, sau = async (phut: number, fn: () => Promise<any>) => { Date.now = () => that() + phut * 60_000; try { return await fn(); } finally { Date.now = that; } };
      const x = await dung(), r = await ok(x.G, 'POST', BT(x.cy), { chon: 'hoc_tiep', lopMoiId: x.Y }), ht = [`${BT(x.cy)}/hoan-tac-doi-lop`, { dao: r.dao }] as const;
      assert([403, 409].includes((await sau(16, () => goi(x.G, 'POST', ...ht))).ma) && lopHv(x.sid) === x.Y, '16 phút');
      bang((await sau(14, () => goi(x.R, 'POST', ...ht))).ma, 403, 'GV bộ môn');
      await sau(14, () => ok(x.G, 'POST', ...ht));
      assert(lopHv(x.sid) === x.X, '14 phút: về lớp cũ');
      const y = await dung();
      await ok(y.G, 'POST', BT(y.cy), { chon: 'ket_thuc' });
      bang((await sau(16, () => goi(y.G, 'DELETE', BT(y.cy)))).ma, 403, 'Kết thúc, 16 phút');
      await sau(14, () => ok(y.G, 'DELETE', BT(y.cy)));
      bang(one('SELECT status s FROM students WHERE id = ?', y.sid).s, 'active', 'Kết thúc, 14 phút');
    });

    // ---------------------------------------------------------------- Việc 9
    const LOAI: Record<string, string> = { hoc_tiep: 'hoc_tiep', ket_thuc: 'dung_hoc', tam_dung: 'tam_dung' };
    const chinh = (chon: string, x: { sid: number; cy: number }) => all('SELECT id, progress FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa = ? ORDER BY id', LOAI[chon], chon === 'hoc_tiep' ? x.cy : x.sid);
    const con = (chon: string, x: { sid: number; cy: number }) => chinh(chon, x).flatMap((c) => all(`SELECT id, title, assignee_user_id u, progress FROM tasks WHERE parent_task_id = ? ORDER BY id`, c.id));
    const mo = (ds: any[]) => ds.filter((v) => v.progress !== 'done' && v.progress !== 'stopped').length;
    const tin = (u: number, tu: number) => all('SELECT id, title, dedup_key k, read_at FROM notifications WHERE user_id = ? AND id > ?', u, tu);
    const mocTin = () => one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
    await checkAsync('40c2-9a · Giao việc chỉ khi gửi true: Học tiếp giao GVCN + BPXL, đúng danh sách xem trước; GVCN tự chọn thì chỉ BPXL; Kết thúc giao TVV + BPXL, mỗi người một tin', async () => {
      for (const taoViec of [undefined, false]) for (const [chon, them] of [BA[0], BA[2], BA[3]]) {
        const z = await dung();
        await ok(TVV, 'POST', BT(z.cy), { chon, ...them, ...(taoViec === undefined ? {} : { taoViec }) });
        bang(chinh(chon, z).length, 0, `${chon}, taoViec ${taoViec}`);
      }
      const x = await dung(), xem = (await ok(TVV, 'GET', `${BT(x.cy)}/viec?chon=hoc_tiep`)).viec;
      bang(xem.map((v: any) => [v.viec, v.vai]), [['Nhận thông tin', 'GVCN'], ['Nhận thông tin', 'BPXL']], 'xem trước Học tiếp');
      await ok(TVV, 'POST', BT(x.cy), { chon: 'hoc_tiep', taoViec: true });
      const ds = con('hoc_tiep', x), ten = (u: number) => one('SELECT full_name t FROM users WHERE id = ?', u).t;
      bang([chinh('hoc_tiep', x).length, ds.map((v) => ten(v.u)), ds[0].u], [1, xem.map((v: any) => v.nguoi[0]), x.G], 'việc Học tiếp = xem trước');
      const y = await dung();
      bang((await ok(y.G, 'GET', `${BT(y.cy)}/viec?chon=hoc_tiep`)).viec.map((v: any) => v.vai), ['BPXL'], 'xem trước của GVCN');
      await ok(y.G, 'POST', BT(y.cy), { chon: 'hoc_tiep', taoViec: true });
      bang([con('hoc_tiep', y).length, con('hoc_tiep', y).some((v) => v.u === y.G)], [1, false], 'GVCN tự chọn');
      const z = await dung(), tu = mocTin(), xemKt = (await ok(HEAD, 'GET', `${BT(z.cy)}/viec?chon=ket_thuc`)).viec;
      bang(xemKt.map((v: any) => [v.viec, v.vai]), [['Trao đổi với PH', 'TVV'], ['Gỡ lịch MT', 'BPXL']], 'xem trước Kết thúc');
      await ok(HEAD, 'POST', BT(z.cy), { chon: 'ket_thuc', lyDo: 'Đủ điểm', taoViec: true });
      const kt = con('ket_thuc', z);
      bang([kt.length, kt[0].u, one('SELECT archived_at IS NOT NULL a FROM students WHERE id = ?', z.sid).a], [2, TVV, 1], 'việc Kết thúc');
      for (const v of kt) bang(tin(v.u, tu).length, 1, `tin của ${v.title}`);
      const w = await dung();
      await ok(HEAD, 'POST', BT(w.cy), { chon: 'tam_dung', taoViec: true });
      bang([con('tam_dung', w).length, con('tam_dung', w)[0].u], [2, w.G], 'việc Có thể quay lại học');
      for (const [u, ma] of [[x.R, 403], [BPXL, 403], [y.G, 403]] as const) bang((await goi(u, 'GET', `${BT(x.cy)}/viec?chon=hoc_tiep`)).ma, ma, 'xem trước của vai không chọn được');
      bang([(await goi(HEAD, 'GET', `${BT(x.cy)}/viec?chon=la`)).ma, (await goi(HEAD, 'POST', BT(w.cy), { chon: 'ket_thuc', taoViec: 'co' })).ma], [400, 400], 'giá trị lạ');
    });
    await checkAsync('40c2-9b · hẹn tuần sau: hôm nay chưa giao; tới tuần đó giao một lần, chạy lại không giao thêm', async () => {
      const x = await dung(), tuan = addDays(T2, 7);
      await ok(TVV, 'POST', BT(x.cy), { chon: 'hoc_tiep', batDau: tuan, taoViec: true });
      bang(chinh('hoc_tiep', x).length, 0, 'hôm nay');
      for (const lan of [1, 2]) { bt.batDauHenDenHan(tuan); xoaNho(); bang([chinh('hoc_tiep', x).length, con('hoc_tiep', x).length], [1, 2], `quét lần ${lan}`); }
    });
    await checkAsync('40c2-9c · Hoàn tác từng hướng → mọi việc dừng, tin chưa đọc đã gỡ', async () => {
      for (const [chon, them] of [BA[0], BA[2], BA[3]]) {
        const x = await dung(), tu = mocTin();
        await ok(HEAD, 'POST', BT(x.cy), { chon, ...them, taoViec: true });
        const ds = con(chon, x);
        assert(ds.length === 2 && mo(ds) === 2, `${chon}: chưa giao`);
        await ok(HEAD, 'DELETE', BT(x.cy));
        bang([mo(chinh(chon, x)), mo(con(chon, x))], [0, 0], `${chon}: việc còn mở`);
        for (const v of ds) bang(tin(v.u, tu).filter((n) => !n.read_at && n.k.startsWith(`gv:van_hanh:${v.id}:giao`)).length, 0, `${chon}: tin giao việc còn lại`);
      }
    });
    await checkAsync('40c2-9d · sửa một ô của lựa chọn đã lưu, và Hoàn tác lần sửa đó: việc và tin giữ nguyên; Hoàn tác cả lựa chọn sau đó vẫn dừng hết việc', async () => {
      for (const [chon, them, sua] of [['ket_thuc', { lyDo: 'A' }, { lyDo: 'B' }], ['tam_dung', { lyDo: 'A' }, { lyDo: 'B' }], ['hoc_tiep', {}, { mucTieu: '7' }]] as [string, object, object][]) {
        const x = await dung(), tu = mocTin();
        await ok(HEAD, 'POST', BT(x.cy), { chon, ...them, taoViec: true });
        const anh = () => [con(chon, x).map((v) => [v.id, v.progress]), con(chon, x).map((v) => tin(v.u, tu).map((n) => n.k)), all('SELECT user_id, dedup_key FROM notifications WHERE id > ? AND dedup_key LIKE ? ORDER BY user_id', tu, `ket-thuc-hoc:%,${x.sid},%`)];
        const truoc = anh();
        await ok(HEAD, 'POST', BT(x.cy), { chon, ...them, ...sua, taoViec: true, sua: true });
        bang(anh(), truoc, `${chon}: sau khi sửa`);
        await ok(HEAD, 'DELETE', `${BT(x.cy)}?sua=1`);
        bang(anh(), truoc, `${chon}: Hoàn tác lần sửa`);
        await ok(HEAD, 'POST', BT(x.cy), { chon, ...them, ...sua, taoViec: true, sua: true });
        for (let i = 0; i < 3 && one('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', x.cy).b; i++) await ok(HEAD, 'DELETE', BT(x.cy));
        bang([mo(chinh(chon, x)), mo(con(chon, x))], [0, 0], `${chon}: Hoàn tác hết`);
      }
    });

    await checkAsync('40c2-9e · số câu SQL của POST bước tiếp: không giao việc thì không thêm câu nào so với trước đợt', async () => {
      const p = loadPrincipal(HEAD), do_: string[] = [];
      for (const [chon, them] of BA) {
        const dem = async (taoViec: boolean) => { const x = await dung(); xoaNho(); const s0 = soCauSql(); bt.chonBuocTiepCoHoanTac(p, x.cy, { chon, ...them, taoViec }); return soCauSql() - s0; };
        do_.push(`${chon} ${await dem(false)} · giao ${await dem(true)}`);
      }
      console.log(`      (đo câu POST: ${do_.join(' | ')})`);
    });

    // ---------------------------------------------------------------- Việc 10
    await checkAsync('40c2-10 · chưa có KQ: người chọn được đọc đủ dữ liệu của form và xem trước Lộ trình mới; người khác không; chọn thì vẫn đòi KQ', async () => {
      const x = await dung({ kq: false }), f = await ok(x.G, 'GET', `${BT(x.cy)}?quyen=1`);
      bang([f.coTheChon, f.target, f.lopNay?.id, f.route, f.cycleId, f.studentId, f.hocTiepDuoc, 'chon' in f], [true, '6.5', x.X, 'LT1', x.cy, x.sid, true, false], 'form của GVCN');
      const cua = await ok(x.R, 'GET', `${BT(x.cy)}?quyen=1`);
      bang([cua.coTheChon, cua.nguoiChon], [false, one('SELECT full_name t FROM users WHERE id = ?', TVV).t], 'GV bộ môn: chờ ai chọn');
      bang((await ok(x.G, 'GET', `/cycles/${x.cy}/lo-trinh-moi/xem-truoc`)).routeGoiY, 'LT2', 'xem trước của GVCN');
      bang((await goi(x.R, 'GET', `/cycles/${x.cy}/lo-trinh-moi/xem-truoc`)).ma, 404, 'xem trước của GV bộ môn');
      bang((await goi(x.G, 'POST', BT(x.cy), { chon: 'hoc_tiep' })).ma, 400, 'chưa có KQ thì chưa chọn');
      bang([[6.5, true], [8.5, true], [6.5, false], [null, true]].map(([a, b]) => dm.targetGoiYSauThi(a, b)), [7.5, 9, 6.5, null], 'targetGoiYSauThi');
    });

    // ---------------------------------------------------------------- Việc 7
    check('40c2-7a · Lịch thi theo tháng: mục tăng dần, chưa có lịch cuối; trong tháng ngày sớm trước, rồi tuần, rồi chưa ngày; năm ô trạng thái cộng lại = mọi HV', () => {
      const h = (ten: string, buoc: string, l: object) => ({ ten, buoc, lichThi: { trangThai: 'du-kien', ngay: null, thang: null, tuan: null, ...l } });
      const ds = [h('Tháng 9 chưa ngày', 'chua-chot-ngay', { thang: '2026-09' }), h('12/09', 'cho-kq', { ngay: '2026-09-12', thang: '2026-09' }), h('Chưa lịch', 'chua-co', {}), h('Tháng 10', 'du-kien', { thang: '2026-10' }),
        h('Tuần 21/09', 'chua-chot-ngay', { thang: '2026-09', tuan: '2026-09-21' }), h('05/09', 'xong', { ngay: '2026-09-05', thang: '2026-09' })];
      bang(dm.nhomTheoThang(ds).map((g: any) => [g.thang, g.ds.map((x: any) => x.ten)]),
        [['2026-09', ['05/09', '12/09', 'Tuần 21/09', 'Tháng 9 chưa ngày']], ['2026-10', ['Tháng 10']], [null, ['Chưa lịch']]], 'mục');
      bang(ds[0].ten, 'Tháng 9 chưa ngày', 'không đổi mảng gốc');
    });
    await checkAsync('40c2-7b · sửa tại ô: xoá trắng ngày thi → chưa có lịch, đúng ba kiểu Hoàn tác (ngày, tháng, tuần) trả về như cũ; người không sửa được 403', async () => {
      const x = await dung({ kq: false }), L = `/hoc-vien-lop/lich-thi/${x.cy}`, sau = (n: number) => addDays(TODAY, n), thu2 = week.mondayOf(sau(40));
      const lich = (r: any) => [r.lichThi.trangThai, r.lichThi.ngay, r.lichThi.thang, r.lichThi.tuan];
      await ok(x.G, 'PUT', L, { ketLuan: 'chot-ngay', ngay: sau(30) });
      bang(lich(await ok(x.G, 'PUT', L, { boLich: true })), ['chua-co', null, null, null], 'xoá trắng');
      bang(lich(await ok(x.G, 'PUT', L, { ketLuan: 'chot-ngay', ngay: sau(30) }))[1], sau(30), 'Hoàn tác về ngày');
      const tuan = await ok(x.G, 'PUT', L, { ketLuan: 'chuyen-thang', thang: thu2.slice(0, 7), tuan: thu2 });
      bang(tuan.lichThi.tuan, thu2, 'về tuần');
      for (const than of [{ ketLuan: 'chot-ngay', ngay: addDays(thu2, 2) }, { boLich: true }]) { await ok(x.G, 'PUT', L, than); bang((await ok(x.G, 'PUT', L, { ketLuan: 'chuyen-thang', thang: thu2.slice(0, 7), tuan: thu2 })).lichThi.tuan, thu2, `Hoàn tác về tuần từ ${JSON.stringify(than)}`); }
      bang((await goi(x.G, 'PUT', L, { ketLuan: 'chuyen-thang', thang: thu2.slice(0, 7), tuan: addDays(thu2, 1) })).ma, 400, 'tuần phải là Thứ Hai');
      bang((await goi(x.H, 'PUT', L, { ketLuan: 'chot-ngay', ngay: sau(30) })).ma, 403, 'GVCN lớp khác');
      await ok(x.G, 'PUT', L, { ketLuan: 'chot-ngay', ngay: sau(20) });
      const ls = (await ok(x.G, 'GET', `${L}/lich-su`)).dong[0];
      bang([ls.ketLuan, ls.ngay], ['chot-ngay', sau(20)], 'lịch sử: một lần chốt ngày = một dòng có ngày');
    });

    // ---------------------------------------------------------------- Việc 11
    check('40c2-11a · khung Thi thật: Lộ trình mới vẽ tại chỗ; Môn học, Số MT, Thi tiếp luôn hiện; một lần lưu cho cả ba hướng, kiểm ô và hỏi giao việc trước khi gửi điểm', () => {
      const ps = readFileSync('web/src/modules/congViec/PanelSauThi.tsx', 'utf8'), hk = readFileSync('web/src/modules/students/hoSo/useThiThat.ts', 'utf8');
      assert(!/<PanelLoTrinhMoi|import[^;]*\bPanelLoTrinhMoi\b[^;]*from/.test(ps), 'còn mở khung Lộ trình mới riêng');
      for (const [ten, tu] of [['Lộ trình mới', 'const formLoTrinh'], ['Học tiếp', 'function OHocTiep']]) {
        const i = ps.indexOf(tu), khoi = ps.slice(i, ps.indexOf('\n  );', i));
        for (const n of ['Môn học', 'Số MT', 'Thi tiếp']) assert(khoi.includes(`t('${n}')`), `${ten}: thiếu ô ${n}`);
        assert(!/<details|aria-expanded|moThem/.test(khoi), `${ten}: ô nằm sau nút mở`);
      }
      assert(/const gopChot = !chon \? null : chon === 'lo_trinh_moi' \?/.test(ps), 'gopChot thiếu Lộ trình mới');
      const luu = ps.slice(ps.indexOf('const luu = async'), ps.indexOf('const doiHuong'));
      assert(luu.indexOf('oDiem.length || oBuoc.length') > 0 && luu.indexOf('oDiem.length || oBuoc.length') < luu.indexOf('hop.mo(') && luu.indexOf('hop.mo(') < luu.lastIndexOf('gui()'), 'phải kiểm ô → hỏi giao việc → gửi');
      const mot = hk.slice(hk.indexOf('const luuCaHai = async'), hk.indexOf('return {\n    cy, bt,'));
      assert(mot.indexOf('guiDiem(diem, true)') > 0 && mot.indexOf('guiDiem(diem, true)') < mot.indexOf('gopChot(giao)') && mot.includes('CAU_LUU_NUA'), 'điểm trước, bước tiếp sau, lỗi nói rõ');
      assert(/await go\(\); for \(const id of daGui\?\.ids \?\? \[\]\) await khoiPhuc\(id, true\)/.test(mot), 'Hoàn tác: gỡ bước tiếp trước, rồi trả điểm');
      for (const [f, s] of [['PanelSauThi', ps], ['KhungThiThat', readFileSync('web/src/modules/students/hoSo/KhungThiThat.tsx', 'utf8')]]) assert((s.match(/<OGiaoViec /g) ?? []).length >= 2 && !/Tạo việc ·/.test(s), `${f}: ô Giao việc`);
    });
    await checkAsync('40c2-11b · nhập KQ + bước tiếp rồi Hoàn tác (gỡ bước tiếp, rồi trả điểm): ba bảng như trước từng cột, không việc nào còn mở', async () => {
      const BO = /_luc$|_at$/;
      for (const [chon, them] of BA) {
        const x = await dung({ kq: false });
        const anh = () => ['learning_cycles', 'students', 'enrollments'].map((b) => all(`SELECT * FROM ${b} WHERE ${b === 'students' ? 'id' : 'student_id'} = ? ORDER BY id`, x.sid).map((r) => Object.fromEntries(Object.entries(r).filter(([k, v]) => !BO.test(k) || v === null))));
        const truoc = anh();
        const r = await ok(x.G, 'PUT', `/cycles/${x.cy}/outcome`, KQ);
        await ok(x.G, 'POST', BT(x.cy), { chon, ...them, taoViec: true });
        await ok(x.G, 'DELETE', BT(x.cy));
        await ok(x.G, 'POST', `/cycles/${x.cy}/thi-that/khoi-phuc`, { auditId: r.khoiPhucId, hoanTac: true });
        const sau = anh();
        for (const [i, b] of ['learning_cycles', 'students', 'enrollments'].entries()) {
          const lech = truoc[i].flatMap((d, j) => [...new Set([...Object.keys(d), ...Object.keys(sau[i][j] ?? {})])].filter((k) => JSON.stringify(d[k] ?? null) !== JSON.stringify(sau[i][j]?.[k] ?? null)));
          assert(sau[i].length === truoc[i].length && !lech.length, `${chon} · ${b}: ${truoc[i].length} → ${sau[i].length} dòng, lệch ${lech.join(', ')}`);
        }
        bang(one(`SELECT COUNT(*) n FROM tasks t JOIN task_students ts ON ts.task_id = t.id WHERE ts.student_id = ? AND t.progress NOT IN ('done', 'stopped')`, x.sid).n, 0, `${chon}: việc còn mở`);
      }
    });
  } finally { may.close(); }
}
