/**
 * PHÉP KIỂM N394 — hạn có ngày và giờ đúng theo giờ VN kể cả khi trang để mở.
 *  · GH-1…6 (web): đồng hồ chung `web/src/lib/dongHo.ts` — sang ngày mới, tới giờ hạn, đồng hồ máy lệch, tab ẩn, ngày demo.
 *  · GH-7…13 (máy chủ): chỗ trước so ngày mà bỏ giờ; ngày VN khi máy chủ chạy UTC, 00:00–07:00.
 */
export async function runPrGioHanTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const { mock } = await import('node:test');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const dh: any = await import('../../../web/src/lib/dongHo.ts');
  const ua: any = await import('../../../web/src/lib/useApi.ts');
  const { invalidateAll } = await import('../../../web/src/lib/api.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const vn = (s: string) => Date.parse(`${s.replace(' ', 'T')}+07:00`);

  console.log('\nN394 — đồng hồ của trang đang mở');
  /** Trang giả: đồng hồ máy = giờ thật + `lech`; máy chủ trả phiên theo giờ thật. `di(ms)` cho thời gian trôi. */
  const trang = (batDau: string, o: { lech?: number; demo?: string; loi?: boolean } = {}, fn: (x: any) => void) => {
    const lech = o.lech ?? 0;
    const gocDoc = (globalThis as any).document;
    const nghe = new Set<() => void>();
    const doc = { hidden: false, addEventListener: (_k: string, f: () => void) => nghe.add(f), removeEventListener: (_k: string, f: () => void) => nghe.delete(f) };
    (globalThis as any).document = doc;
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: vn(batDau) + lech });
    const x: any = {
      goi: 0, loi: o.loi ?? false, phien: null as any, lamMoi: 0,
      that: () => Date.now() - lech,
      traPhien: () => ({ authenticated: true, demoDate: o.demo ?? new Date(x.that() + 7 * 3_600_000).toISOString().slice(0, 10), bayGio: x.that(), ngayDemo: !!o.demo }),
      tai: () => { x.goi++; if (x.loi) return; const moi = x.traPhien(); if (dh.quaNgay(x.phien, moi)) x.lamMoi++; x.phien = moi; dh.khopGio(moi); },
      di: (phut: number) => { for (let i = 0; i < phut * 6; i++) mock.timers.tick(10_000); },
      an: (v: boolean) => { doc.hidden = v; for (const f of [...nghe]) f(); },
      /** Màu của hạn như `useNgayNghiepVu` + `mucHan` tính. */
      mau: (han: string, gio: string | null) => d.mucHan(han, x.phien.demoDate, gio, dh.gioNayCua(x.phien.demoDate)),
    };
    x.phien = x.traPhien(); dh.khopGio(x.phien);
    const tat = dh.chayDongHo(x.tai);
    try { fn(x); } finally { tat(); dh.khopGio({ authenticated: false, demoDate: '' }); mock.timers.reset(); (globalThis as any).document = gocDoc; }
  };

  check('GH-1 · 23:59 → 00:01 khi tab đang mở: tải lại phiên MỘT lần, hạn hôm trước từ vàng sang đỏ; không gọi thêm trong 3 giờ sau', () => trang('2026-12-23 23:59:20', {}, (x) => {
    bang([x.mau('2026-12-23', null), x.mau('2026-12-24', null)], ['sap', 'sap'], 'trước nửa đêm');
    x.di(2);
    bang([x.phien.demoDate, x.goi, x.lamMoi, x.mau('2026-12-23', null), x.mau('2026-12-24', null)], ['2026-12-24', 1, 1, 'qua', 'sap'], 'sau nửa đêm');
    x.di(180);
    bang(x.goi, 1, 'số lần hỏi phiên sau 3 giờ');
  }));

  check('GH-2 · tab ẩn qua đêm: lúc ẩn không gọi máy chủ; quay lại thì tải lại đúng một lần', () => trang('2026-12-23 22:00:00', {}, (x) => {
    x.an(true); x.di(600);
    bang(x.goi, 0, 'lúc ẩn');
    x.an(false);
    bang([x.goi, x.phien.demoDate, x.mau('2026-12-23', '14:00')], [1, '2026-12-24', 'qua'], 'quay lại');
    x.an(true); x.an(false); x.di(10);
    bang(x.goi, 1, 'cùng ngày thì không gọi lại');
  }));

  check('GH-3 · đồng hồ máy chạy nhanh / chậm 3 giờ, 2 ngày: ngày và giờ theo máy chủ, không gọi lặp, tới nửa đêm thật mới đổi', () => {
    for (const lech of [3, -3, 48, -48].map((h) => h * 3_600_000)) trang('2026-12-23 14:00:00', { lech }, (x) => {
      bang([dh.gioNayCua('2026-12-23'), x.mau('2026-12-23', '14:00')], ['14:00', 'sap'], `lệch ${lech / 3_600_000} giờ, 14:00`);
      x.di(2);
      bang(x.mau('2026-12-23', '14:00'), 'qua', `lệch ${lech / 3_600_000} giờ, 14:02`);
      x.di(590);
      bang([x.goi, x.phien.demoDate], [0, '2026-12-23'], `lệch ${lech / 3_600_000} giờ, 23:52`);
      x.di(20);
      bang([x.goi, x.phien.demoDate], [1, '2026-12-24'], `lệch ${lech / 3_600_000} giờ, sau nửa đêm`);
    });
  });

  check('GH-4 · mất mạng lúc sang ngày: hạn có giờ của hôm qua vẫn đỏ, thử lại cách ≥ 5 phút, có mạng là đúng', () => trang('2026-12-23 23:58:00', { loi: true }, (x) => {
    x.di(32);   // 00:30
    assert(x.goi >= 2 && x.goi <= 7, `30 phút mất mạng gọi ${x.goi} lần`);
    bang([x.phien.demoDate, x.mau('2026-12-23', '14:00')], ['2026-12-23', 'qua'], 'phiên chưa mới');
    x.loi = false; x.di(6);
    bang([x.phien.demoDate, x.mau('2026-12-23', null)], ['2026-12-24', 'qua'], 'có mạng');
  }));

  check('GH-5 · bản thử có ngày demo: qua nửa đêm không gọi, không đổi ngày, giờ vẫn là đầu ngày', () => trang('2026-12-23 23:59:00', { demo: '2026-09-14' }, (x) => {
    let n = 0; const bo = dh.ngheMoc({ dong: [{ due: '2026-09-14', gio: '14:00' }] }, () => { n++; });
    x.di(120); bo();
    bang([x.goi, n, x.phien.demoDate, dh.gioNayCua('2026-09-14'), x.mau('2026-09-14', '14:00')], [0, 0, '2026-09-14', '00:00', 'sap'], 'ngày demo');
  }));

  check('GH-6 · hạn 14:00 khi trang đang mở: 14:00 còn kịp, 14:01 báo tải lại MỘT lần; tab ẩn thì đợi hiện; việc hạn ngày khác không báo', () => trang('2026-12-23 13:58:00', {}, (x) => {
    let n = 0, khac = 0;
    const bo = [dh.ngheMoc({ dong: [{ due: '2026-12-23', gio: '14:00' }, { con: [{ han: '2026-12-23', gio: '15:30' }] }] }, () => { n++; }),
      dh.ngheMoc({ dong: [{ due: '2026-12-25', gio: '14:00' }, { due: '2026-12-23' }, { due: '2026-12-23', gio: '09:00' }] }, () => { khac++; })];
    x.di(2.5);
    bang([n, dh.gioNayCua('2026-12-23')], [0, '14:00'], '14:00:30');
    x.di(1);
    bang([n, dh.gioNayCua('2026-12-23')], [1, '14:01'], '14:01:30');
    x.di(60);
    bang(n, 1, 'một mốc báo một lần');
    x.an(true); x.di(60);
    bang(n, 1, '15:30 trôi qua lúc tab ẩn');
    x.an(false);
    bang([n, khac, x.goi], [2, 0, 0], 'tab hiện lại; danh sách khác không bị gọi; không hỏi phiên');
    bo.forEach((f: () => void) => f());
  }));

  await checkAsync('GH-6b · bản đã tải trước giờ hạn: trang mở sau giờ hạn tải bản mới, trước giờ hạn thì dùng lại', async () => {
    const goc = globalThis.fetch; let goi = 0;
    globalThis.fetch = (async () => { goi++; return { ok: true, status: 200, text: async () => JSON.stringify({ dong: [{ due: '2026-12-23', gio: '14:00' }] }) } as Response; }) as typeof fetch;
    const gocNow = Date.now; let nay = vn('2026-12-23 13:59:00'); Date.now = () => nay;
    try {
      invalidateAll(); dh.khopGio({ authenticated: true, demoDate: '2026-12-23', bayGio: nay, ngayDemo: false });
      await ua.taiVaNho('/my-work?gh=6b'); ua.taiTruoc('/my-work?gh=6b');
      bang(goi, 1, 'trước giờ hạn');
      nay += 150_000; ua.taiTruoc('/my-work?gh=6b'); await new Promise((r) => setImmediate(r));
      bang(goi, 2, '14:01:30');
    } finally { Date.now = gocNow; globalThis.fetch = goc; dh.khopGio({ authenticated: false, demoDate: '' }); invalidateAll(); }
  });

  /* ------------------------------------------------------------------ máy chủ */
  console.log('\nN394 — máy chủ tính quá hạn theo giờ');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const trong = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lucIso = <T>(iso: string, fn: () => T): T => { mock.timers.enable({ apis: ['Date'], now: new Date(iso) }); try { xoaNho(); return fn(); } finally { mock.timers.reset(); xoaNho(); } };
  const luc = <T>(gio: string, fn: () => T): T => lucIso(`${TODAY}T${gio}:30+07:00`, fn);
  const datGio = (loai: string, id: number, gio: string, ngay = TODAY) => { conn.prepare('INSERT OR REPLACE INTO viec_han_gio (loai, ref_id, ngay, gio, luc) VALUES (?,?,?,?,?)').run(loai, id, ngay, gio, '2026-01-01T00:00:00.000Z'); xoaNho(); };
  const hai = <T>(fn: () => T): [T, T] => [luc('14:00', fn), luc('14:01', fn)];
  const dm: any = await import('../demoConfig.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const mt: any = await import('../worklist/meeting.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const vh: any = await import('../worklist/mgmttasks.ts');
  const hv: any = await import('../students/viecHocVien.ts');
  const nhac: any = await import('../ops/thuNhacViec.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const vte: any = await import('../classes/viecTheoEm.ts');
  const tq: any = await import('../worklist/tongQuan.ts');
  const hl: any = await import('../worklist/hieuLuc.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');

  check('GH-7 · máy chủ chạy UTC: 23:59 và 00:00–07:00 VN ra đúng ngày, giờ VN', () => trong(() => {
    conn.prepare("DELETE FROM demo_config WHERE key = 'demo_date'").run(); xoaNho();
    const o = (iso: string) => lucIso(iso, () => [dm.demoToday(), dm.gioNay()]);
    bang([o('2026-12-23T16:59:00Z'), o('2026-12-23T17:00:00Z'), o('2026-12-23T23:30:00Z'), o('2026-12-24T00:00:00Z')],
      [['2026-12-23', '23:59'], ['2026-12-24', '00:00'], ['2026-12-24', '06:30'], ['2026-12-24', '07:00']], 'ngày giờ VN');
    const p = lucIso('2026-12-23T17:00:00Z', () => dm.mocPhien());
    bang(p, { bayGio: Date.parse('2026-12-23T17:00:00Z'), ngayDemo: false }, 'mốc giờ của phiên');
    dm.setConfig('demo_date', '2026-09-14'); xoaNho();
    bang(dm.mocPhien().ngayDemo, true, 'có ngày demo');
  }));

  check('GH-8 · panel trả lại: hạn 14:00 hôm nay — 14:00 còn kịp, 14:01 quá hạn; không giờ thì hết ngày', () => trong(() => {
    const v = get('SELECT v.id, v.student_id AS sid FROM violations v WHERE NOT EXISTS (SELECT 1 FROM vi_pham_tra_lai r WHERE r.violation_id = v.id) ORDER BY v.id LIMIT 1');
    const id = Number(conn.prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan) VALUES (?,?,'thử',?,?,?,?)`)
      .run(v.sid, v.id, P.admin.userId, `${TODAY}T01:00:00.000Z`, TODAY, P.w1Teacher.userId).lastInsertRowid);
    const q = () => tl.xemTraLai(P.admin, id).quaHan;
    bang(hai(q), [false, false], 'không giờ');
    datGio('tra_lai', id, '14:00');
    bang(hai(q), [false, true], 'có giờ');
  }));

  check('GH-9 · Họp tuần: việc quá giờ là Quá hạn ở danh sách và ở việc nối của báo cáo; việc đã đóng thì không', () => trong(() => {
    const id = vh.createMgmtTask(P.mbManager, { title: 'Việc thử giờ', branchId: P.mbManager.grants[0].branchId, assigneeUserId: P.mbManager.userId, due: TODAY, gio: '14:00' }).id; xoaNho();
    const tt = () => mt.listTasks(P.admin).rows.find((x: any) => x.id === id)?.dueState;
    bang(hai(tt), ['due_soon', 'overdue'], 'danh sách');
    bang(hai(() => mt.listTasks(P.admin, { view: 'overdue' }).rows.some((x: any) => x.id === id)), [false, true], 'lọc Quá hạn');
    const r = get(`SELECT r.id, COALESCE(r.period_id, (SELECT id FROM report_periods ORDER BY id LIMIT 1)) AS ky FROM unit_reports r JOIN reporting_units u ON u.id = r.reporting_unit_id AND u.kind = 'branch' WHERE r.period_id IS NOT NULL ORDER BY r.id DESC LIMIT 1`);
    assert(r, 'seed: cần một báo cáo tuần');
    conn.prepare('INSERT INTO unit_report_task_links (unit_report_id, task_id, created_at) VALUES (?,?,?)').run(r.id, id, '2026-01-01T00:00:00.000Z'); xoaNho();
    const noi = () => { const m = /\{"id":(\d+),[^{}]*"title":"Việc thử giờ"[^{}]*"overdue":(true|false)/.exec(JSON.stringify(mt.meetingBoard(P.admin, r.ky))); return m?.[2] ?? 'không thấy'; };
    bang(hai(noi), ['false', 'true'], 'việc nối');
    conn.prepare("UPDATE tasks SET progress = 'done' WHERE id = ?").run(id); xoaNho();
    bang(luc('14:01', tt), 'closed', 'đã xong');
  }));

  check('GH-10 · chỉ số Phối hợp SOS quá hạn theo giờ (cùng tập với Công việc)', () => trong(() => {
    const ds = conn.prepare(`SELECT x.id, x.attempt_id AS a, x.kind FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active'
       JOIN assessment_attempts t ON t.id = x.attempt_id AND t.status != 'cancelled' AND COALESCE(t.kind, 'mock') = 'mock' WHERE x.status = 'pending' ORDER BY x.id`).all() as any[];
    const x = ds.find((r) => d.maViecCoHan().includes(r.kind) && !/meeting/.test(r.kind)) ?? (ds[0] && { ...ds[0], doi: true });
    assert(x, 'seed: cần việc Phối hợp SOS đang mở');
    if (x.doi) { const k = d.maViecCoHan().find((m: string) => !/meeting/.test(m)); assert(k, 'có loại phối hợp không phải Meeting'); conn.prepare('UPDATE sos_coordination_actions SET kind = ? WHERE id = ?').run(k, x.id); }
    conn.prepare("UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'").run(TODAY, x.a);
    datGio('phoi_hop', x.id, '14:00');
    bang(hai(() => ph.phoiHopMetric(P.admin, 'phoi-hop-qua-han', {}).ids.includes(x.a)), [false, true], 'lượt trong tập');
  }));

  check('GH-11 · hồ sơ HV: "Chọn bước tiếp" và "Cập nhật kết quả thi thật" đỏ khi quá giờ, mang giờ của hạn', () => trong(() => {
    const it = bt.viecBuocTiep(P.admin, { today: TODAY, branchId: null, tatCa: true })[0];
    assert(it, 'seed: cần HV chờ chọn bước tiếp');
    const nguoi = loadPrincipal(it.ownerId ?? P.admin.userId);
    gv.suaHan(P.admin, 'buoc_tiep', it.cycleId, { han: TODAY, hanCu: null, gio: '14:00', gioCu: null }); xoaNho();
    const han = bt.viecBuocTiep(P.admin, { today: TODAY, branchId: null, tatCa: true }).find((x: any) => x.cycleId === it.cycleId).due;
    bang(han, TODAY, 'hạn đặt tay');
    const n = { trangThaiEm: 'inactive', lopId: null, chuongTrinh: null, yThuc: null, miniTest: null, dai: null };
    const dong = () => { const x = hv.viecCuaHocVien(nguoi, it.studentId, { rows: [] }, n).cuaBan.find((y: any) => y.loai === 'buoc-tiep'); return [x?.gap, x?.tone, x?.gio, x?.quaHanNgay]; };
    bang(hai(dong), [['gan', 'info', '14:00', null], ['qua-han', 'danger', '14:00', null]], 'Chọn bước tiếp');
    let ngayThi = TODAY; while (d.hanKqThiThat(ngayThi) !== TODAY && ngayThi > addDays(TODAY, -30)) ngayThi = addDays(ngayThi, -1);
    datGio('thi_that', it.cycleId, '14:00');
    const sauThi = { giaiDoan: 'da_thi_cho_kq', coTheNhap: true, cycleId: it.cycleId, ngayThi };
    const tt = () => { const x = hv.viecCuaHocVien(nguoi, it.studentId, { rows: [] }, { ...n, choBuocTiep: false, sauThi }).cuaBan.find((y: any) => y.loai === 'thi-that'); return [x?.han, x?.gap, x?.tone, x?.gio]; };
    bang(hai(tt), [[TODAY, 'gan', 'info', '14:00'], [TODAY, 'qua-han', 'danger', '14:00']], 'Cập nhật kết quả thi thật');
  }));

  check('GH-12 · thư nhắc: việc hôm nay đã qua giờ nằm ở Quá hạn; cùng ngày thì giờ sớm đứng trước', () => {
    const v = (due: string | null, gio?: string) => ({ due, gio: gio ?? null });
    const c = (gioNay: string) => { const k = nhac.chiaViec([v('2026-12-28'), v('2026-12-28', '09:00'), v('2026-12-28', '06:00'), v('2026-12-27', '23:00')], '2026-12-28', gioNay); return [k.quaHan, k.tuanNay].map((x: any[]) => x.map((y) => `${y.due.slice(8)} ${y.gio ?? ''}`.trim())); };
    bang([c('06:00'), c('07:05')], [[['27 23:00'], ['28 06:00', '28 09:00', '28']], [['27 23:00', '28 06:00'], ['28 09:00', '28']]], 'chia việc');
    const g = nhac.dongThu([{ key: 'a', group: 'viec_van_hanh', studentId: null, studentName: '', classCode: 'L', due: '2026-12-28', gio: '06:00', urgency: 'overdue', mine: true, actionLabel: '', tieuDe: 'Việc' }]);
    bang(g.map((x: any) => x.gio), ['06:00'], 'dòng thư mang giờ');
  });

  check('GH-13 · "Chờ GVCN sửa": GVCN mới nhận lớp hôm nay được nhận ra từ 00:00 giờ VN, không đợi tới 07:00', () => trong(() => {
    const x = get(`SELECT e.student_id AS sid, e.class_id AS lop, ta.id AS ta, ta.user_id AS gvcn, v.id AS vid FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
       JOIN violations v ON v.student_id = e.student_id WHERE e.status = 'active' AND NOT EXISTS (SELECT 1 FROM vi_pham_tra_lai r WHERE r.violation_id = v.id) ORDER BY v.id LIMIT 1`);
    conn.prepare("UPDATE teacher_assignments SET effective_from = '2026-12-24', effective_to = NULL WHERE user_id = ? AND class_id = ? AND is_core = 1").run(x.gvcn, x.lop);
    const id = Number(conn.prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan) VALUES (?,?,'thử',?,'2026-12-23','2026-12-25',?)`)
      .run(x.sid, x.vid, P.admin.userId, x.gvcn).lastInsertRowid);
    /* SQLite đọc đồng hồ máy: thay 'now' bằng mốc UTC để thử đúng câu đang dùng. */
    const o = (utc: string) => get(`SELECT ${hl.SUA_LA_GVCN_SQL('?', '?').replaceAll("'now'", `'${utc}'`)} AS ok`, x.sid, id).ok;
    bang([o('2026-12-23 16:59:00'), o('2026-12-23 17:01:00'), o('2026-12-24 01:00:00')], [0, 1, 1], '23:59 · 00:01 · 08:00 giờ VN');
  }));

  check('GH-14 · gói chỉ trả SỐ quá hạn (đầu hồ sơ lớp, Tổng quan) mang giờ hạn của việc nó đếm → trang tải lại khi qua giờ', () => trong(() => {
    const lop = get("SELECT id, branch_id AS cn FROM classes WHERE status = 'active' AND branch_id = ? ORDER BY id LIMIT 1", P.mbManager.grants[0].branchId);
    const nguoi = get("SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND user_id != ? LIMIT 1", lop.id, P.mbManager.userId).id;
    const id = vh.createMgmtTask(P.mbManager, { title: 'Việc thử mốc', branchId: lop.cn, classId: lop.id, assigneeUserId: nguoi, due: TODAY, gio: '14:00' }).id; xoaNho();
    const co = (g: unknown) => dh.quetMoc(JSON.parse(JSON.stringify(g)))?.moc.includes(`${TODAY} 14:00`);
    bang(luc('13:00', () => co(vte.viecTheoEmCuaLop(P.mbManager, lop.id, { chiToi: true }))), true, 'hồ sơ lớp');
    conn.prepare("UPDATE tasks SET progress = 'paused', review_on = ? WHERE id = ?").run(TODAY, id); xoaNho();
    const dong = luc('13:00', () => (tq.tongQuanQuanLy(P.mbManager, {}) as any));
    const x = JSON.stringify(dong).includes('van-hanh-can-quyet-dinh');
    if (x) bang(co(dong), true, 'Tổng quan'); else assert(false, 'seed: cần dòng Vận hành cần quyết định');
  }));
}
