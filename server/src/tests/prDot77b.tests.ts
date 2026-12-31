/**
 * PHÉP KIỂM ĐỢT 77b: N585 ⑥ (tên BPXL phụ trách ở đầu Hồ sơ lớp: ai xem được lớp cũng thấy, chỉ người gán đổi được) · N586 (đổi Target không bắt buộc lý do) · N587, N588 (cụm Tham khảo ở ô viết Báo cáo PH).
 * Tên trong ca là tên giả.
 */
export async function runPrDot77bTests({ check, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 77b · BPXL ở đầu Hồ sơ lớp, lý do đổi Target');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const lopSvc: any = await import('../classes/classes.ts'), xl: any = await import('../classes/xepLichLop.ts'), cycles: any = await import('../fasttrack/cycles.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { getConfig, setConfig }: any = await import('../demoConfig.ts');
  const bc: any = await import('../classes/baoCaoPh.ts'), nv: any = await import('../classes/nguoiVietBc.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { return e; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => lam(() => accounts.createAccount(P.admin, { email: `d77b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d77b', fullName: `Người D77B ${so}`, roles: [{ role, branches: [cn] }] })).userId as number;
  const lop = (gvcn = nguoi('teacher')) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D77B-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, gvcn, id, NOW);
    xoaNho();
    return id;
  };
  const gvBm = (lopId: number, skill = 'listening') => { const u = nguoi('teacher'); chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,0,'2026-01-01','active',?)`, u, lopId, skill, NOW); xoaNho(); return u; };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D77B ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D77B-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    const cid = chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho();
    return { sid, cid };
  };

  // ---------------------------------------------------------------- Mục 18 · N585 ⑥
  const ganBpxl = (lopId: number) => { const b = nguoi('scheduler'); lam(() => xl.ganXepLich(P.mbManager, lopId, { userId: b, cu: null })); return b; };
  const tenNguoi = (uid: number) => one('SELECT full_name AS t FROM users WHERE id = ?', uid).t as string;

  check('77b-18a · ai xem được lớp đều nhận tên BPXL phụ trách ở gói đầu Hồ sơ lớp; chưa ai nhận thì null; người không xem được lớp vẫn 403', thu(() => {
    const gvcn = nguoi('teacher'), l = lop(gvcn), bm = gvBm(l), tvv = nguoi('consultant'), cx = nguoi('cx'), ad = nguoi('office_admin'), gd = nguoi('branch_director'), ngoai = nguoi('teacher');
    em(l, tvv);
    bang(lam(() => lopSvc.classOverview(P.mbManager, l)).bpxl, null, 'chưa ai nhận');
    const b = ganBpxl(l);
    const vai: [string, any][] = [['GVCN', loadPrincipal(gvcn)], ['GV bộ môn', loadPrincipal(bm)], ['TVV', loadPrincipal(tvv)], ['CX', loadPrincipal(cx)], ['Admin', loadPrincipal(ad)], ['GĐCN', loadPrincipal(gd)], ['Head', P.mbManager], ['QT', P.admin], ['BPXL', loadPrincipal(b)]];
    for (const [ten, p] of vai) bang(lam(() => lopSvc.classOverview(p, l)).bpxl, tenNguoi(b), ten);
    const e = loi(() => lopSvc.classOverview(loadPrincipal(ngoai), l));
    assert(e?.status === 403, `GV lớp khác xem được đầu lớp: ${e?.status}`);
    /* Người đã gỡ vai BPXL thì không còn tên (cùng luật `xemXepLich`). */
    chay(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`, b); xoaNho();
    bang(lam(() => lopSvc.classOverview(P.mbManager, l)).bpxl, null, 'đã gỡ vai BPXL');
  }));

  check('77b-18b · thấy tên không là đổi được: GVCN, GV bộ môn, TVV, CX, Admin đổi người phụ trách bị 403, không ghi; Head đổi được', thu(() => {
    const gvcn = nguoi('teacher'), l = lop(gvcn), bm = gvBm(l), tvv = nguoi('consultant'), cx = nguoi('cx'), ad = nguoi('office_admin');
    em(l, tvv);
    const b = ganBpxl(l), khac = nguoi('scheduler');
    for (const [ten, u] of [['GVCN', gvcn], ['GV bộ môn', bm], ['TVV', tvv], ['CX', cx], ['Admin', ad]] as const) {
      const p = loadPrincipal(u);
      assert(!xl.ganHoDuoc(p, l), `${ten} được gán hộ`);
      assert(lam(() => lopSvc.classOverview(p, l)).viewer.canGanXepLich !== true, `${ten}: cờ canGanXepLich`);
      const e = loi(() => xl.ganXepLich(p, l, { userId: khac, cu: b }));
      assert(e?.status === 403, `${ten} đổi được BPXL: ${e?.status} ${e?.message}`);
    }
    bang(lam(() => xl.xemXepLich(l))?.userId, b, 'vẫn người cũ');
    assert(lam(() => lopSvc.classOverview(P.mbManager, l)).viewer.canGanXepLich === true, 'Head thiếu cờ');
    lam(() => xl.ganXepLich(P.mbManager, l, { userId: khac, cu: b }));
    bang(lam(() => lopSvc.classOverview(loadPrincipal(gvcn), l)).bpxl, tenNguoi(khac), 'GVCN thấy tên mới');
  }));

  // ---------------------------------------------------------------- Mục 19 · N586
  const rev = (cid: number) => one('SELECT * FROM cycle_target_revisions WHERE cycle_id = ? ORDER BY id DESC LIMIT 1', cid);
  const target = (cid: number) => one('SELECT target_score AS t FROM learning_cycles WHERE id = ?', cid).t as number;
  const nk = (cid: number) => one(`SELECT actor_user_id AS ai, before_json AS t, after_json AS s FROM audit_logs WHERE action = 'cycle.target.revise' AND entity_id = ? ORDER BY id DESC LIMIT 1`, cid);

  check('77b-19a · đổi Target để trống lý do vẫn lưu; lịch sử vẫn ghi ai, lúc nào, từ mấy sang mấy; Hoàn tác trả đúng', thu(() => {
    const l = lop(), c = em(l);
    const r = lam(() => cycles.doiTargetCoHoanTac(P.mbManager, c.cid, { newTarget: 7 }));
    bang([target(c.cid), rev(c.cid).old_target, rev(c.cid).new_target, rev(c.cid).reason, rev(c.cid).actor_user_id, !!rev(c.cid).created_at], [7, 6.5, 7, null, P.mbManager.userId, true], 'bản ghi');
    const n = nk(c.cid);
    bang([n.ai, JSON.parse(n.t).target, JSON.parse(n.s).target], [P.mbManager.userId, 6.5, 7], 'nhật ký');
    const j = one(`SELECT title, detail FROM journey_events WHERE ref_table = 'cycle_target_revisions' AND student_id = ? ORDER BY id DESC LIMIT 1`, c.sid);
    bang([j.title, j.detail], ['Đổi Target 6.5 → 7.0', null], 'hành trình');
    lam(() => cycles.hoanTacTuanBatDau(P.mbManager, c.cid, r.dao));
    bang(target(c.cid), 6.5, 'hoàn tác');
  }));

  check('77b-19b · chữ toàn dấu cách coi như để trống; có chữ thì vẫn giữ chữ; đổi qua Sửa lộ trình (`updateCycle`) cũng không đòi lý do', thu(() => {
    const l = lop(), c = em(l);
    lam(() => cycles.reviseTarget(P.mbManager, c.cid, { newTarget: 7, reason: '   ' }));
    bang(rev(c.cid).reason, null, 'dấu cách');
    lam(() => cycles.reviseTarget(P.mbManager, c.cid, { newTarget: 7.5, reason: 'Gia đình đổi mục tiêu' }));
    bang(rev(c.cid).reason, 'Gia đình đổi mục tiêu', 'có chữ');
    lam(() => cycles.updateCycle(P.mbManager, c.cid, { targetScore: 6 }));
    bang([target(c.cid), rev(c.cid).new_target, rev(c.cid).reason], [6, 6, null], 'updateCycle');
  }));

  check('77b-19c · bỏ lý do không bỏ quyền: GVCN và GV bộ môn đổi thẳng vẫn 403, không ghi gì', thu(() => {
    const gvcn = nguoi('teacher'), l = lop(gvcn), bm = gvBm(l), c = em(l);
    for (const [ten, u] of [['GVCN', gvcn], ['GV bộ môn', bm]] as const) {
      const e = loi(() => cycles.reviseTarget(loadPrincipal(u), c.cid, { newTarget: 7 }));
      assert(e?.status === 403, `${ten}: ${e?.status} ${e?.message}`);
    }
    bang([target(c.cid), one('SELECT COUNT(*) n FROM cycle_target_revisions WHERE cycle_id = ?', c.cid).n], [6.5, 0], 'không ghi');
  }));

  // ---------------------------------------------------------------- Mục 17a · N587, N588
  /* Lớp có 2 HV, Tiến độ trên lớp và Mock Test ở Listening, trong kỳ đợt tháng này. */
  const caTk = () => {
    const gvcn = nguoi('teacher'), l = lop(gvcn), bm = gvBm(l), a = em(l), b = em(l);
    chay('UPDATE classes SET start_date = ?, start_period_id = ? WHERE id = ?', addDays(T2, -70), week.ensurePeriod(addDays(T2, -70)).id, l); xoaNho();   // lớp đã học hơn 2 tháng: có đợt đang mở
    const r = lam(() => bc.trangBaoCaoPh(P.mbManager, l)), dot = (r.dot ?? r.dsDot[0]?.ma) as string;
    const han = r.dsDot.find((d: any) => d.ma === dot)!.han as string, tuan = week.mondayOf(addDays(han, -7)) as string;
    const bai = (sid: number, skill: string, tuanCua: string, ten: string | null, diem: number | null, nx: string | null) =>
      chay(`INSERT INTO bai_tren_lop (student_id, class_id, skill, tuan, ten_bai, diem, thang, nhan_xet, ghi_boi, ghi_luc) VALUES (?,?,?,?,?,?,?,?,?,?)`, sid, l, skill, tuanCua, ten, diem, diem == null ? null : 10, nx, bm, NOW);
    bai(a.sid, 'listening', tuan, 'Map labelling', 7, 'Theo kịp bản đồ');
    bai(a.sid, 'listening', addDays(tuan, -7), null, null, 'Chủ động hỏi lại');
    bai(a.sid, 'listening', addDays(tuan, -7), null, null, '   ');
    bai(a.sid, 'listening', addDays(tuan, -400), 'Bài năm ngoái', 3, null);
    bai(a.sid, 'reading', tuan, 'Matching headings', 5, null);
    const mt = (sid: number, cid: number, so: number, nx: string | null) => {
      const at = chay(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, kind, attempt_no, status, created_at) VALUES (?,?,?, 'mock', ?, 'completed', ?)`, sid, cid, l, so, NOW);
      chay(`INSERT INTO assessment_scores (attempt_id, skill, band, comment) VALUES (?, 'listening', 5.5, ?)`, at, nx);
    };
    mt(a.sid, a.cid, 1, 'Nhận xét MT1 cũ');
    mt(a.sid, a.cid, 2, 'Nắm ý chính');
    mt(b.sid, b.cid, 1, 'Nhận xét cũ của B');
    mt(b.sid, b.cid, 2, null);
    xoaNho();
    return { gvcn, l, bm, a, b, dot, tuan };
  };

  check('77b-17a1 · gói phần chỉ mang số đếm (số tuần, nhãn MT gần nhất), không mang chữ; phần Chung không đếm', thu(() => {
    const x = caTk(), g = lam(() => bc.phanBaoCaoPh(loadPrincipal(x.bm), x.l, x.dot, 'listening'));
    bang(g.em.find((e: any) => e.id === x.a.sid).tk, { tuan: 2, mt: 'MT2' }, 'HV A');
    bang(g.em.find((e: any) => e.id === x.b.sid).tk, undefined, 'HV B: MT gần nhất chưa có nhận xét thì không lấy bài cũ');
    assert(!/Map labelling|Nắm ý chính/.test(JSON.stringify(g)), 'gói phần mang cả chữ tham khảo');
    assert(lam(() => bc.phanBaoCaoPh(P.mbManager, x.l, x.dot, 'chung')).em.every((e: any) => e.tk === undefined), 'phần Chung có cụm');
  }));

  check('77b-17a2 · đọc chữ: đúng kỹ năng, đúng kỳ, mới trước; MT gần nhất; bỏ dòng trống', thu(() => {
    const x = caTk(), k = lam(() => bc.thamKhaoBaoCaoPh(P.mbManager, x.l, x.dot)).em;
    bang(k[x.a.sid].listening, { lop: [{ tuan: x.tuan, ten: 'Map labelling', nx: 'Theo kịp bản đồ', kq: '7/10' }, { tuan: addDays(x.tuan, -7), ten: null, nx: 'Chủ động hỏi lại', kq: null }], mt: { nhan: 'MT2', nx: 'Nắm ý chính' } }, 'listening');
    bang(k[x.a.sid].reading.lop.map((d: any) => d.ten), ['Matching headings'], 'reading');
    bang(k[x.b.sid], undefined, 'HV B không có gì');
  }));

  check('77b-17a3 · quyền: GV lớp xem được; người viết hộ ngoài lớp (không xem được điểm lớp) không nhận chữ, không có số đếm; người ngoài 403', thu(() => {
    const x = caTk(), ngoai = nguoi('teacher'), la = nguoi('teacher');
    for (const u of [x.gvcn, x.bm]) assert(lam(() => bc.thamKhaoBaoCaoPh(loadPrincipal(u), x.l, x.dot)).em[x.a.sid]?.listening, 'GV lớp không nhận được');
    lam(() => nv.doiNguoiViet(P.mbManager, x.l, { dot: x.dot, phan: 'listening', userId: ngoai, nguoiCu: null }));
    const p = loadPrincipal(ngoai);
    bang(lam(() => bc.thamKhaoBaoCaoPh(p, x.l, x.dot)), { em: {} }, 'người viết hộ');
    assert(lam(() => bc.phanBaoCaoPh(p, x.l, x.dot, 'listening')).em.every((e: any) => e.tk === undefined), 'người viết hộ thấy số đếm');
    const e = loi(() => bc.thamKhaoBaoCaoPh(loadPrincipal(la), x.l, x.dot));
    assert(e?.status === 403, `người ngoài: ${e?.status} ${e?.message}`);
  }));
  // ---------------------------------------------------------------- Rà mã 77b (PTA): cụm Tham khảo
  const luot = (sid: number, cid: number, l: number, so: number, nx: string | null, them: { band?: number | null; tuan?: string; vang?: boolean } = {}) => {
    const at = chay(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, kind, attempt_no, status, planned_period_id, created_at) VALUES (?,?,?, 'mock', ?, 'completed', ?, ?)`,
      sid, cid, l, so, them.tuan ? week.ensurePeriod(them.tuan).id : null, NOW);
    chay(`INSERT INTO assessment_scores (attempt_id, skill, band, comment, no_show_period_id) VALUES (?, 'listening', ?, ?, ?)`, at, them.band === undefined ? 5.5 : them.band, nx, them.vang ? week.ensurePeriod(TODAY).id : null);
    xoaNho();
  };
  const loTrinhHai = (sid: number, cid: number) => {
    chay(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`, addDays(T2, -30), cid);
    const c2 = chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,2,'LT2','FT',7,?,?, 'active', ?)`, sid, week.ensurePeriod(addDays(T2, -30)).id, addDays(T2, -30), NOW);
    xoaNho();
    return c2;
  };
  const mtCua = (l: number, dot: string, sid: number) => lam(() => bc.thamKhaoBaoCaoPh(P.mbManager, l, dot)).em[sid]?.listening?.mt ?? null;

  check('77b-rà1 · Mock Test gần nhất là của lộ trình trong đợt: số lượt đếm lại ở lộ trình mới, không lấy MT8 của lộ trình cũ', thu(() => {
    const x = caTk(), c2 = loTrinhHai(x.a.sid, x.a.cid), c2b = loTrinhHai(x.b.sid, x.b.cid);
    luot(x.a.sid, x.a.cid, x.l, 8, 'Nhận xét MT8 lộ trình 1');
    luot(x.a.sid, c2, x.l, 2, 'Nhận xét MT2 lộ trình 2');
    assert(c2b, 'HV B chưa thi ở lộ trình 2');
    bang(mtCua(x.l, x.dot, x.a.sid), { nhan: 'MT2', nx: 'Nhận xét MT2 lộ trình 2' }, 'HV A');
    bang(mtCua(x.l, x.dot, x.b.sid), null, 'HV B');
    bang(lam(() => bc.phanBaoCaoPh(P.mbManager, x.l, x.dot, 'listening')).em.find((e: any) => e.id === x.a.sid).tk.mt, 'MT2', 'số đếm');
  }));

  check('77b-rà5 · vắng Mock Test chưa có điểm không tính là Mock Test gần nhất', thu(() => {
    const x = caTk();
    luot(x.a.sid, x.a.cid, x.l, 3, null, { band: null, vang: true });
    bang(mtCua(x.l, x.dot, x.a.sid), { nhan: 'MT2', nx: 'Nắm ý chính' }, 'HV A');
  }));

  check('77b-rà6 · nhận xét ghi trước khi có điểm: so tuần thi của lượt, lượt thi sau đợt không lọt', thu(() => {
    const x = caTk(), han = lam(() => bc.trangBaoCaoPh(P.mbManager, x.l, x.dot)).dsDot.find((d: any) => d.ma === x.dot).han as string;
    luot(x.a.sid, x.a.cid, x.l, 3, 'Ghi trước cho lần thi sau', { band: null, tuan: addDays(han, 21) });
    bang(mtCua(x.l, x.dot, x.a.sid), { nhan: 'MT2', nx: 'Nắm ý chính' }, 'lượt tuần sau đợt');
    luot(x.a.sid, x.a.cid, x.l, 4, 'Ghi trước, đã tới tuần thi', { band: null, tuan: addDays(han, -7) });
    bang(mtCua(x.l, x.dot, x.a.sid), { nhan: 'MT4', nx: 'Ghi trước, đã tới tuần thi' }, 'lượt trong đợt');
  }));

  check('77b-rà3 · đợt tháng lấy đúng các tuần của tháng: tuần chứa ngày 1 mà thuộc tháng trước thì không lấy', thu(() => {
    const x = caTk(), xa = addDays(T2, -420);
    chay('UPDATE classes SET start_date = ?, start_period_id = ? WHERE id = ?', xa, week.ensurePeriod(xa).id, x.l);
    chay('UPDATE enrollments SET started_at = ? WHERE class_id = ?', xa, x.l); xoaNho();
    const d = lam(() => bc.trangBaoCaoPh(P.mbManager, x.l)).dsDot.find((y: any) => y.ma.startsWith('thang:') && [5, 6, 0].includes(new Date(`${y.ma.slice(6)}-01T00:00:00Z`).getUTCDay()));
    assert(d, 'không có đợt tháng nào bắt đầu từ thứ Sáu tới Chủ nhật');
    const tuanMot = week.mondayOf(`${d.ma.slice(6)}-01`) as string;   // thuộc tháng trước
    for (const [t, ten] of [[tuanMot, 'Tuần tháng trước'], [addDays(tuanMot, 7), 'Tuần đầu'], [addDays(tuanMot, 28), 'Tuần sau đó'], [addDays(tuanMot, 42), 'Tuần tháng sau']] as const)
      chay(`INSERT INTO bai_tren_lop (student_id, class_id, skill, tuan, ten_bai, ghi_boi, ghi_luc) VALUES (?,?, 'listening', ?, ?, ?, ?)`, x.a.sid, x.l, t, ten, x.bm, NOW);
    xoaNho();
    bang(lam(() => bc.thamKhaoBaoCaoPh(P.mbManager, x.l, d.ma)).em[x.a.sid]?.listening?.lop.map((y: any) => y.ten).filter((t: any) => t?.startsWith('Tuần')), ['Tuần sau đó', 'Tuần đầu'], d.ma);
  }));
  /* HV đổi từ lớp A sang lớp B ngày 21/12: ba tuần tháng 12 ở A, hai ở B → N529 giao GV lớp A viết. Ngày thử 25/12/2026. */
  const ngayCu = getConfig('demo_date'), DOT12 = 'thang:2026-12';
  const thu12 = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', '2026-12-25'); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', ngayCu ?? ''); xoaNho(); }
  };
  const caDoiLop = () => {
    const A = lop(), B = lop(), gvA = gvBm(A), gvB = gvBm(B);
    for (const l of [A, B]) chay('UPDATE classes SET start_date = ?, start_period_id = ? WHERE id = ?', '2026-09-07', week.ensurePeriod('2026-09-07').id, l);
    const doiLop = () => {
      const x = em(A);
      chay(`UPDATE enrollments SET status = 'transferred', started_at = '2026-09-07', ended_at = '2026-12-21' WHERE student_id = ?`, x.sid);
      chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-12-21', ?)`, x.sid, B, NOW);
      for (const [l, tuan, ten, gv] of [[A, '2026-12-07', 'Bài ở lớp A', gvA], [B, '2026-12-21', 'Bài ở lớp B', gvB]] as const)
        chay(`INSERT INTO bai_tren_lop (student_id, class_id, skill, tuan, ten_bai, ghi_boi, ghi_luc) VALUES (?,?, 'listening', ?, ?, ?, ?)`, x.sid, l, tuan, ten, gv, NOW);
      luot(x.sid, x.cid, A, 1, 'MT1 thi ở lớp A', { tuan: '2026-11-02' });
      return x;
    };
    const x = doiLop(), x2 = doiLop(), y = em(B);
    chay(`UPDATE enrollments SET started_at = '2026-09-07' WHERE student_id = ?`, y.sid);
    chay(`INSERT INTO bai_tren_lop (student_id, class_id, skill, tuan, ten_bai, ghi_boi, ghi_luc) VALUES (?,?, 'listening', '2026-12-21', 'Bài của HV cũ lớp B', ?, ?)`, y.sid, B, gvB, NOW);
    xoaNho();
    return { A, B, gvA, gvB, x, x2, y };
  };
  const tenBai = (k: any, sid: number) => k[sid]?.listening?.lop.map((d: any) => d.ten);
  const doc12 = (uid: number, l: number) => lam(() => bc.thamKhaoBaoCaoPh(loadPrincipal(uid), l, DOT12)).em;
  const phan12 = (uid: number, l: number) => lam(() => bc.phanBaoCaoPh(loadPrincipal(uid), l, DOT12, 'listening')).em as any[];

  check('77b-rà4a · HV đổi lớp giữa tháng: báo cáo ở lớp mới lấy tuần ở mọi lớp HV học trong kỳ', thu12(() => {
    const c = caDoiLop(), k = doc12(c.gvB, c.B);
    bang(tenBai(k, c.x.sid), ['Bài ở lớp B', 'Bài ở lớp A'], 'GV lớp B');
    bang(phan12(c.gvB, c.B).find((e) => e.id === c.x.sid).tk, { tuan: 2, mt: 'MT1' }, 'số đếm');
  }));

  check('77b-rà4b · GV lớp cũ đang được giao viết HV đó (N529) thấy cụm Tham khảo ở lớp mới; HV mình không viết thì vẫn không thấy', thu12(() => {
    const c = caDoiLop();
    const em = phan12(c.gvA, c.B);
    bang(em.map((e) => e.id).sort(), [c.x.sid, c.x2.sid].sort(), 'GV A được giao đúng hai HV đổi lớp');
    bang(em.find((e) => e.id === c.x.sid).tk, { tuan: 2, mt: 'MT1' }, 'số đếm');
    let k = doc12(c.gvA, c.B);
    bang(tenBai(k, c.x.sid), ['Bài ở lớp B', 'Bài ở lớp A'], 'chữ');
    bang(k[c.x.sid].listening.mt, { nhan: 'MT1', nx: 'MT1 thi ở lớp A' }, 'MT');
    bang(k[c.y.sid], undefined, 'HV vốn ở lớp B');
    lam(() => nv.doiNguoiViet(P.mbManager, c.B, { dot: DOT12, phan: 'listening', studentId: c.x.sid, userId: c.gvB, nguoiCu: null }));
    k = doc12(c.gvA, c.B);
    bang(k[c.x.sid], undefined, 'đã giao HV này cho người khác');
    assert(k[c.x2.sid]?.listening, 'HV còn lại vẫn thấy');
  }));
  // ---------------------------------------------------------------- Rà mã 77b: Chèn / Hoàn tác chỉ đụng câu do nút chèn
  const cc: any = await import('../../../web/src/modules/classes/chenCau.ts');
  const ap = (v: string, l: { a: number; b: number; chu: string }) => v.slice(0, l.a) + l.chu + v.slice(l.b);

  check('77b-rà2a · chữ GV tự gõ trùng dòng tham khảo không thành "Hoàn tác"; chèn rồi hoàn tác trả đúng chữ cũ', () => {
    const goc = 'Tốt hơn tháng trước';
    assert(!cc.conChen(goc, undefined, 'Tốt'), 'chưa chèn mà đã hiện Hoàn tác');
    for (const p of [goc.length, 0]) {
      const l = cc.lenhChen(goc, p, 'Tốt'), sau = ap(goc, l);
      assert(cc.conChen(sau, l.nho, 'Tốt'), `chèn tại ${p}: không hiện Hoàn tác`);
      bang(ap(sau, cc.lenhGo(sau, l.nho)), goc, `hoàn tác tại ${p}`);
    }
    const l = cc.lenhChen(goc, goc.length, 'Tốt'), sau = ap(goc, l);
    bang(ap('Em ' + sau, cc.lenhGo('Em ' + sau, l.nho)), 'Em ' + goc, 'gõ thêm phía trước vẫn gỡ đúng câu đã chèn');
    assert(!cc.conChen(goc, l.nho, 'Tốt'), 'câu đã chèn bị xoá tay (hoặc Ctrl + Z) thì nút về Chèn');
    assert(!cc.conChen(sau, l.nho, 'Khá'), 'nội dung dòng đổi thì không gỡ theo mục nhớ cũ');
  });

  check('77b-rà2b · hai tuần cùng nhận xét: chèn một thì chỉ dòng đó hiện Hoàn tác; gỡ một, dòng kia còn đúng', () => {
    const kho = new Map<string, any>();
    let v = '';
    const chen = (k: string) => { const l = cc.lenhChen(v, v.length, 'Chăm phát biểu.'); kho.set(k, l.nho); v = ap(v, l); };
    const hien = (k: string) => cc.conChen(v, kho.get(k), 'Chăm phát biểu.');
    chen('w1');
    bang([hien('w1'), hien('w2')], [true, false], 'chèn một');
    chen('w2');
    bang([hien('w1'), hien('w2')], [true, true], 'chèn cả hai');
    v = ap(v, cc.lenhGo(v, kho.get('w1'))); cc.boNho(kho, 'w1');
    bang([v, hien('w1'), hien('w2')], ['Chăm phát biểu.', false, true], 'gỡ dòng đầu');
  });
  // ---------------------------------------------------------------- Rà mã 77b: hai lỗi chỉ thấy trên trình duyệt (kiểm theo mã; đã bấm thật khi sửa)
  const fs: any = await import('node:fs');
  const docMa = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n') as string;

  check('77b-rà7 · Ctrl + Enter chỉ lưu khi phím nằm trong form: khung Case, Ý thức mở từ dòng tham khảo không kéo form phía sau', () => {
    const s = docMa('web/src/modules/classes/TabBaoCaoPh.tsx');
    assert(/ev\.key !== 'Enter'[^\n]*!\(ev\.target as HTMLElement\)\.closest\('\.bbc-form'\)/.test(s), 'phím ở khung ngoài form vẫn lưu và nhảy HV');
    assert(docMa('web/src/modules/classes/VietBc.tsx').includes('className="bbc-form"'), 'form không còn lớp bbc-form');
  });

  check('77b-rà8a · đang sửa Target mà chuyển cửa sổ (Alt + Tab) thì chưa lưu', () => {
    assert(/onBlur=\{[^\n]*document\.hasFocus\(\)/.test(docMa('web/src/modules/students/hoSo/SuaTarget.tsx')), 'rời cửa sổ là lưu luôn');
  });

  check('77b-rà8b · số Target không đổi mà đã gõ Lý do thì giữ ô và báo, không đóng im lặng', () => {
    const s = docMa('web/src/modules/students/hoSo/SuaTarget.tsx');
    assert(/const khongDoi = \(\) => \(lyDo\.trim\(\) \? setLoi\(t\('Chưa đổi Target'\)\) : dong\(phim\)\)/.test(s) && /if \(moi === cu\) return khongDoi\(\)/.test(s), 'chữ Lý do bị mất khi số không đổi');
  });
}
