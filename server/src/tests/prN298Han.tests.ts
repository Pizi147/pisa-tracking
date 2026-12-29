/**
 * PHÉP KIỂM PR-89 (N298 ⑧, chủ SP 20/12) — sửa hạn Báo cáo PH cho MỌI lớp FT trong một dòng theo dõi: ghi cả lô hoặc không ghi gì, dòng khác giữ nguyên,
 * Hoàn tác trả đúng từng lớp, mỗi GV một tin cho một lần bấm, số câu SQL không tăng theo số lớp.
 */
export async function runPrN298HanTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const td: any = await import('../classes/theoDoiBcPh.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const cfg: any = await import('../demoConfig.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  const { xoaNho } = nc;
  console.log('\nPR-89 — Sửa hạn Báo cáo PH cho mọi lớp trong dòng (N298 ⑧)');
  /* Ngày thử 25/12: đợt tháng 12 đang mở (20 → 30). ROLLBACK trả lại. */
  const NGAY = '2026-12-25', DOT = 'thang:2026-12', TEN = 'Báo cáo tháng · Tháng 12';
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { cfg.setConfig('demo_date', NGAY); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho(); return fn(); }
    finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  };
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const FT101 = classId('MB FT 101'), FT102 = classId('MB FT 102');
  const hang = (sql: string, ...a: any[]) => conn.prepare(sql).all(...a) as any[];
  const ganVai = (userId: number, vai: string, cn = 'MB') => {
    conn.prepare(`INSERT OR IGNORE INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, r.id, b.id, 'active', '2026-01-01T00:00:00Z' FROM roles r, branches b WHERE r.key = ? AND b.code = ?`).run(userId, vai, cn);
    return loadPrincipal(userId);
  };
  const nguoi = (vai: string) => {
    const r = hang(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, vai, MB)[0];
    return r ? loadPrincipal(r.id) : null;
  };
  const loiCua = (fn: () => unknown): { ma: number; chu: string; them?: any } => { try { fn(); return { ma: 200, chu: '' }; } catch (e: any) { return { ma: e.status ?? e.statusCode ?? 500, chu: String(e.message), them: e.details }; } };
  const dong = (ten = TEN) => { xoaNho(); return (td.dongTheoDoiBcPh([MB], NGAY) as any[]).filter((r) => r.ten === ten); };
  const dongCo = (id: number, ten = TEN) => dong(ten).find((r) => r.lop.some((l: any) => l.id === id));
  const ids = (r: any) => (r?.lop ?? []).map((l: any) => l.id).sort((a: number, b: number) => a - b);
  const gui = (p: any, r: any, han: string, them: object = {}) => { const k = dq.doiDotBaoCaoPh(p, { viec: 'han-dong', key: r.key, han, lop: r.lop.map((l: any) => ({ classId: l.id, ma: l.dot.ma })), ...them }); xoaNho(); return k; };
  const hoan = (p: any, r: any) => { const k = dq.doiDotBaoCaoPh(p, { viec: 'han-dong', hoanTac: true, han: r.han, lop: r.truoc }); xoaNho(); return k; };
  const suaLe = (lop: number, han: string | null, them: object = {}) => { const k = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: lop, ma: DOT, han, ...them }); xoaNho(); return k; };
  const hanCua = (lop: number, ma = DOT) => { xoaNho(); return bc.trangBaoCaoPh(P.mbManager, lop, ma).dsDot.find((x: any) => x.ma === ma); };
  const duHet = (lop: number, dot = DOT) => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, dot);
    const ghi = conn.prepare(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, du, sua_luc) VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT (dot, student_id, phan) DO UPDATE SET du = 1, sua_luc = excluded.sua_luc`);
    for (const e of tr.em) for (const ph of tr.phan) ghi.run(lop, dot, e.id, ph.khoa, `${NGAY}T03:00:00.000Z`);
    xoaNho();
  };
  const demHan = () => hang('SELECT COUNT(*) n FROM bao_cao_ph_han')[0].n as number;

  check('PR89-H1 · sửa hạn dòng tháng: mọi lớp đổi (cả lớp đủ), lớp ở dòng hạn riêng giữ; panel trả về mang khoá mới; nhật ký từng lớp', () => thu(() => {
    suaLe(FT102, '2027-01-08');
    duHet(FT101);
    const r = dongCo(FT101), lop = ids(r);
    assert(lop.length >= 2 && !lop.includes(FT102), `dòng chung có từ 2 lớp, không FT 102: ${lop}`);
    const p0 = td.panelDotBc(P.mbManager, r.key);
    assert(p0.suaHan?.toiThieu === '2026-12-20' && p0.suaHan.hanGoc === null, 'panel cho sửa: ' + JSON.stringify(p0.suaHan));
    const k = gui(P.mbManager, r, '2027-01-03');
    for (const id of lop) assert(hanCua(id).han === '2027-01-03' && hanCua(id).hanGoc === '2026-12-30', `lớp ${id}: ${JSON.stringify(hanCua(id))}`);
    assert(hanCua(FT102).han === '2027-01-08', 'FT 102 giữ hạn riêng');
    const moi = dongCo(FT101);
    assert(k.panel?.key === moi.key && moi.key !== r.key && moi.han === '2027-01-03' && ids(moi).join() === lop.join(), `khoá mới: ${k.panel?.key} / ${moi.key}`);
    assert(k.panel.ten === 'Báo cáo tháng 12' && k.panel.suaHan.hanGoc === '2026-12-30', 'tên giữ, có Về mặc định: ' + JSON.stringify(k.panel.suaHan));
    const nk = hang(`SELECT entity_id AS id, before_json AS b, after_json AS a FROM audit_logs WHERE action = 'bao_cao_ph.dot_han' AND json_extract(after_json, '$.han') = '2027-01-03'`);
    assert(nk.map((x) => x.id).sort((a, b) => a - b).join() === lop.join() && nk.every((x) => JSON.parse(x.b).han === '2026-12-30'), 'nhật ký: ' + JSON.stringify(nk));
    gui(P.mbManager, moi, '2026-12-30');
    assert(demHan() === 1 && hanCua(FT101).hanGoc === null, 'về hạn tính = xoá dòng hạn sửa, chỉ còn FT 102');
  }));

  check('PR89-H2 · dòng đợt thêm FT (mỗi lớp một `them:{id}`): hạn đổi ở `bao_cao_ph_dot`; hạn trước ngày mở muộn nhất → 400, không lớp nào đổi', () => thu(() => {
    const m = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [FT101, FT102], ten: 'Đợt PR89', mo: '2026-12-21', han: '2026-12-28' });
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: m.dotIds[1], ten: 'Đợt PR89', mo: '2026-12-23', han: '2026-12-28' });
    const hanDb = () => hang(`SELECT han FROM bao_cao_ph_dot WHERE id IN (?, ?) ORDER BY id`, ...m.dotIds).map((x) => x.han).join();
    const r = dongCo(FT101, 'Đợt PR89');
    assert(r && ids(r).length === 2, 'một dòng 2 lớp');
    const x = loiCua(() => gui(P.mbManager, r, '2026-12-22'));
    assert(x.ma === 400 && x.chu.includes('23/12/26') && hanDb() === '2026-12-28,2026-12-28', `${x.ma} ${x.chu} · ${hanDb()}`);
    assert(td.panelDotBc(P.mbManager, r.key).suaHan.toiThieu === '2026-12-23', 'lịch mờ trước ngày mở muộn nhất');
    const k = gui(P.mbManager, r, '2027-01-04');
    assert(hanDb() === '2027-01-04,2027-01-04' && demHan() === 0 && k.panel?.han === '2027-01-04', `đổi: ${hanDb()}`);
    const nk = hang(`SELECT before_json AS b, after_json AS a FROM audit_logs WHERE action = 'bao_cao_ph.dot_sua' ORDER BY id DESC LIMIT 2`).map((y) => [JSON.parse(y.b), JSON.parse(y.a)]);
    assert(nk.every(([b, a]) => b.han === '2026-12-28' && a.han === '2027-01-04' && a.ten === 'Đợt PR89' && a.mo === b.mo), 'nhật ký: ' + JSON.stringify(nk));
    assert(hoan(P.mbManager, k).boQua.length === 0 && hanDb() === '2026-12-28,2026-12-28', 'Hoàn tác đợt thêm');
  }));

  check('PR89-H3 · Head, GĐCN, Admin, QT sửa được; GV, GVCN, TVV, CX, BPXL, Head chi nhánh khác 403; dòng Checkpoint / lớp thường chỉ xem, gửi thẳng → 400', () => thu(() => {
    const cp = P.cpManager.userId as number, tam = (vai: string) => nguoi(vai) ?? ganVai(cp, vai);
    let han = 3;
    for (const [ten, p] of [['Head', P.mbManager], ['GĐCN', tam('branch_director')], ['Admin', tam('office_admin')], ['QT', P.admin]] as const) {
      const r = dongCo(FT101), h = `2027-01-0${han++}`;
      assert(td.panelDotBc(p, r.key).suaHan, `${ten}: ô hạn bấm được`);
      const x = loiCua(() => gui(p, r, h));
      assert(x.ma === 200 && hanCua(FT101).han === h, `${ten} sửa được: ${x.ma} ${x.chu}`);
    }
    conn.prepare('DELETE FROM user_roles WHERE user_id = ? AND branch_id = ?').run(cp, MB);
    const truoc = demHan(), r = dongCo(FT101);
    for (const [ten, p] of [['GV', P.lrTeacher], ['GVCN', P.coreTeacher], ['Head CP', loadPrincipal(cp)], ['TVV', nguoi('consultant')], ['CX', nguoi('cx')], ['BPXL', nguoi('bpxl')]] as const) {
      if (!p) { console.log(`    bộ mẫu không có ${ten} ở MB`); continue; }
      assert(loiCua(() => gui(p, r, '2027-01-09')).ma === 403, `${ten} → 403`);
    }
    assert(demHan() === truoc && hanCua(FT101).han === '2027-01-06', 'không ai đổi được');
    const FOU12 = classId('MB FOU 12');
    conn.prepare('UPDATE classes SET moc_lap = 1 WHERE id = ?').run(FOU12);
    const c = dongCo(FOU12, 'Báo cáo Checkpoint · Tháng 12');
    assert(c && td.panelDotBc(P.mbManager, c.key).suaHan === null, 'Checkpoint: chỉ xem');
    assert(loiCua(() => gui(P.mbManager, c, '2027-01-09')).ma === 400, 'Checkpoint gửi thẳng → 400');
    assert(loiCua(() => gui(P.mbManager, { key: r.key, lop: [{ id: FT101, dot: { ma: 'progress:2026-12-21' } }] }, '2027-01-09')).ma === 400, 'mã Progress → 400');
    assert(loiCua(() => gui(P.mbManager, r, 'x')).ma === 400 && loiCua(() => gui(P.mbManager, { key: r.key, lop: [] }, '2027-01-09')).ma === 400, 'ngày lạ, không lớp → 400');
  }));

  check('PR89-H4 · một lớp vừa bị đổi hạn → 409 nêu mã lớp, cả lô không ghi; thiếu lớp của dòng cũng 409', () => thu(() => {
    const r = dongCo(FT101);
    suaLe(FT102, '2027-01-08');
    const x = loiCua(() => gui(P.mbManager, r, '2027-01-03'));
    assert(x.ma === 409 && x.chu.includes('MB FT 102') && !x.chu.includes('MB FT 101'), `${x.ma} ${x.chu}`);
    assert(hanCua(FT101).han === '2026-12-30' && demHan() === 1, 'không lớp nào đổi');
    const n = dongCo(FT101);
    assert(loiCua(() => gui(P.mbManager, { ...n, lop: n.lop.slice(1) }, '2027-01-03')).ma === 409, 'gửi thiếu lớp → 409');
    /* Cả dòng vừa sang hạn khác: khoá cũ không còn → 409 kèm khoá + hạn mới (Tải lại mở đúng dòng); câu báo tối đa 3 mã. */
    assert(x.them?.key === r.key, 'dòng cũ còn → khoá cũ: ' + JSON.stringify(x.them));
    for (const id of ids(n)) suaLe(id, '2027-01-06');
    const y = loiCua(() => gui(P.mbManager, n, '2027-01-03')), moi = dongCo(FT101);
    assert(y.ma === 409 && y.them?.key === moi.key && y.them?.han === '2027-01-06' && moi.key !== n.key, JSON.stringify(y));
    assert((y.chu.match(/MB FT/g) ?? []).length === Math.min(3, n.lop.length) && (n.lop.length <= 3 || y.chu.includes(`+${n.lop.length - 3}`)), y.chu);
  }));

  check('PR89-H5 · Hoàn tác: hạn tính về hạn tính, hạn sửa về hạn sửa; lớp người khác đổi sau đó giữ nguyên và nằm trong `boQua`', () => thu(() => {
    for (const id of ids(dongCo(FT101))) suaLe(id, '2027-01-02');
    const k = gui(P.mbManager, dongCo(FT101), '2027-01-05');
    assert(k.truoc.every((x: any) => x.han === '2027-01-02'), 'truoc: ' + JSON.stringify(k.truoc));
    suaLe(FT102, '2027-01-09');
    const h = hoan(P.mbManager, k);
    assert(h.boQua.join() === 'MB FT 102' && hanCua(FT102).han === '2027-01-09', 'bỏ qua FT 102: ' + JSON.stringify(h.boQua));
    assert(hanCua(FT101).han === '2027-01-02' && hanCua(FT101).hanGoc === '2026-12-30', 'FT 101 về hạn sửa trước: ' + JSON.stringify(hanCua(FT101)));
    assert(h.panel?.lop.some((l: any) => l.id === FT101) && h.panel.han === '2027-01-02', 'panel về dòng đã trả');
    for (const id of ids(dongCo(FT101))) suaLe(id, null);
    const k2 = gui(P.mbManager, dongCo(FT101), '2027-01-05');
    hoan(P.mbManager, k2);
    assert(hanCua(FT101).han === '2026-12-30' && hanCua(FT101).hanGoc === null && demHan() === 1, 'về hạn tính = không để dòng thừa');
    assert(loiCua(() => dq.doiDotBaoCaoPh(P.lrTeacher, { viec: 'han-dong', hoanTac: true, han: k2.han, lop: k2.truoc })).ma === 403, 'GV Hoàn tác → 403');
  }));

  check('PR89-H6 · hạn trùng một dòng khác → hai dòng thành một; Hoàn tác tách lại đúng hai dòng', () => thu(() => {
    suaLe(FT102, '2027-01-08');
    const anh = () => dong().map((r) => `${r.han}=${ids(r)}`).sort().join(' | ');
    const truoc = anh(), k = gui(P.mbManager, dongCo(FT101), '2027-01-08');
    assert(dong().length === 1 && k.panel.lop.some((l: any) => l.id === FT101) && k.panel.lop.some((l: any) => l.id === FT102), 'một dòng: ' + anh());
    assert(!k.truoc.some((x: any) => x.classId === FT102), 'chỉ nhớ các lớp vừa đổi');
    hoan(P.mbManager, k);
    assert(anh() === truoc, `${truoc} → ${anh()}`);
  }));

  check('PR89-H7 · kéo sớm: mỗi GV MỘT tin (một lớp: tin lẻ như nay; từ hai lớp: tin gộp), người bấm không; đổi lần nữa → thay; kéo dài / Hoàn tác → gỡ; đổi riêng một lớp → tin gộp còn', () => thu(() => {
    const dich = dongCo(FT101), lop = ids(dich) as number[];
    /* GV ba lớp: người giữ phần ở FT 101 nhận thêm cùng phần ở hai lớp khác của dòng. */
    const pc = hang(`SELECT * FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active'`, FT101, P.lrTeacher.userId);
    const them = lop.filter((x) => x !== FT101).slice(0, 2), du = lop.find((x) => x !== FT101 && !them.includes(x));
    assert(pc.length && them.length === 2 && du, 'GV LR có phân công ở FT 101, dòng có từ 4 lớp');
    for (const c of them) for (const { id: _bo, ...mau } of pc) {
      conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ? AND skill IS ?').run(c, mau.skill);
      conn.prepare(`INSERT INTO teacher_assignments (${Object.keys(mau).join()}) VALUES (${Object.keys(mau).map(() => '?').join()})`).run(...Object.values({ ...mau, class_id: c }) as any[]);
    }
    duHet(du!);
    const viec = (r: any) => { xoaNho(); const m = new Map<number, number[]>();
      for (const v of xb.viecBaoCaoPhGv([{ userId: 0, assignments: [], lopCu: ids(r) }], NGAY, '2026-11-01', { tatCa: new Set(ids(r)) })) if (v.dot === DOT) m.set(v.userId, [...(m.get(v.userId) ?? []), v.classId]);
      return m; };
    const tin = () => hang(`SELECT user_id AS u, title, body, duong, dedup_key AS k, entity_id AS e FROM notifications WHERE kind = 'bc_ph_han' ORDER BY user_id`);
    const m = viec(dich);
    const motLop = [...m].filter(([, c]) => c.length === 1).map(([u]) => u), nhieu = [...m].filter(([, c]) => c.length > 1).map(([u]) => u);
    assert(motLop.length >= 2 && nhieu.includes(P.lrTeacher.userId), `có GV một lớp và nhiều lớp: ${JSON.stringify([...m])}`);
    const bam = ganVai(motLop[0], 'manager');   // người bấm cũng là GV của lớp
    const k = gui(bam, dich, '2026-12-28');
    assert(tin().map((x) => x.u).join() === [...m.keys()].filter((u) => u !== bam.userId).sort((a, b) => a - b).join(), 'mỗi GV một tin, trừ người bấm: ' + JSON.stringify(tin()));
    const gop = tin().find((x) => x.u === P.lrTeacher.userId)!, le = tin().find((x) => x.u === motLop[1])!;
    const n = m.get(P.lrTeacher.userId)!.length;
    assert(gop.title === `Báo cáo tháng 12 · ${n} lớp: hạn sớm hơn, 28/12/26` && gop.duong === '/cong-viec' && gop.body.includes('MB FT 101') && gop.body.split(', ').length === n, 'tin gộp: ' + JSON.stringify(gop));
    assert(/^Báo cáo PH MB FT .*: hạn sớm hơn, 28\/12\/26$/.test(le.title) && le.k === `bc-ph-han:${le.e}:${DOT}` && le.duong.includes(`/lop/${le.e}?`), 'tin lẻ như nay: ' + JSON.stringify(le));
    const k2 = gui(bam, dongCo(FT101), '2026-12-27');
    assert(tin().length === m.size - 1 && tin().every((x) => x.title.endsWith('27/12/26')), 'đổi lần nữa → thay: ' + JSON.stringify(tin().map((x) => x.title)));
    suaLe(FT101, '2026-12-26');
    const cuaGv = tin().filter((x) => x.u === P.lrTeacher.userId).map((x) => x.title).sort();
    assert(cuaGv.length === 2 && cuaGv[0].startsWith('Báo cáo PH MB FT 101') && cuaGv[1].startsWith('Báo cáo tháng 12 ·'), 'đổi riêng một lớp: tin gộp còn + tin lẻ của lớp: ' + cuaGv);
    suaLe(FT101, '2026-12-27', { hoanTac: true });
    hoan(bam, k2);
    assert(!tin().length, 'Hoàn tác → gỡ hết: ' + JSON.stringify(tin()));
    gui(bam, dongCo(FT101), '2026-12-27');
    assert(tin().length, 'kéo sớm lại có tin');
    gui(bam, dongCo(FT101), '2027-01-05');
    assert(!tin().length && k.truoc.length === lop.length, 'kéo dài → gỡ, không tin mới');
  }));

  check('PR89-H8 · số câu SQL với 2 lớp = với mọi lớp FT của chi nhánh; dưới trần', () => {
    const do_ = (giu: number | null) => thu(() => {
      if (giu) for (const id of ids(dongCo(FT101)).filter((x: number) => x !== FT101 && x !== FT102)) suaLe(id, '2027-01-20');
      const r = dongCo(FT101);
      const dem = (fn: () => any) => nc.chayTrongRequest('POST', () => { const c0 = nc.soCauSql(); const k = fn(); return { cau: nc.soCauSql() - c0, k }; });
      const a = dem(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han-dong', key: r.key, han: '2026-12-28', lop: r.lop.map((l: any) => ({ classId: l.id, ma: l.dot.ma })) }));
      const b = dem(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han-dong', hoanTac: true, han: a.k.han, lop: a.k.truoc }));
      return { lop: r.lop.length, sua: a.cau, hoan: b.cau };
    });
    const hai = do_(2), het = do_(null);
    console.log(`    đo sửa hạn cả dòng: ${hai.lop} lớp ${hai.sua} câu (Hoàn tác ${hai.hoan}) · ${het.lop} lớp ${het.sua} câu (Hoàn tác ${het.hoan})`);
    assert(hai.lop === 2 && het.lop > 2 && hai.sua === het.sua && hai.hoan === het.hoan, JSON.stringify({ hai, het }));
    assert(Math.max(het.sua, het.hoan) <= TRAN_GHI_LO.suaHanDongBaoCaoPh, `${het.sua} câu > ${TRAN_GHI_LO.suaHanDongBaoCaoPh}`);
  });

  check('PR89-H9 · hạn lùi quá 30 ngày: vẫn lưu, `panel` null (panel đóng); Hoàn tác từ thông báo trả đúng, dòng có lại', () => thu(() => {
    /* Đợt tháng 10 lớp cũ: mở 20/10, hạn sửa 20/12 còn trong cửa sổ; đổi về 21/10 thì rời danh sách. */
    cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-10-01'); xoaNho();
    const M10 = 'thang:2026-10', T10 = 'Báo cáo tháng · Tháng 10';
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: FT101, ma: M10, han: '2026-12-20' });
    const r = dongCo(FT101, T10);
    assert(r, 'dòng tháng 10 còn theo dõi');
    const k = gui(P.mbManager, r, '2026-10-21');
    assert(k.panel === null && !dongCo(FT101, T10) && hanCua(FT101, M10).han === '2026-10-21', 'lưu, rời danh sách: ' + JSON.stringify(k));
    const h = hoan(P.mbManager, k);
    assert(h.panel?.key === r.key && hanCua(FT101, M10).han === '2026-12-20' && !h.boQua.length, 'Hoàn tác: ' + JSON.stringify({ key: h.panel?.key, r: r.key }));
  }));

  /* Đợt 3 · Việc 10: dòng Theo dõi BC đợt có Mô tả + theo dõi + việc con + Khẩn — sửa hạn cả dòng đổi khoá, mọi thứ đi theo; Hoàn tác về khoá cũ, vẫn đủ. */
  const tdv: any = await import('../worklist/theoDoiViec.ts');
  const vhm: any = await import('../worklist/mgmttasks.ts');
  const kdm: any = await import('../worklist/khanDong.ts');
  const ganDu = (r: any, moTa: string, ai: number) => {
    tdv.themTheoDoiKhoa(P.mbManager, 'bc_ph_dot', r.key, { userIds: [ai] });
    tdv.suaMoTaKhoa(P.mbManager, 'bc_ph_dot', r.key, { moTa, moTaCu: null });
    const con = vhm.createMgmtTask(P.mbManager, { title: `Nhắc GV ${moTa}`, chaLoai: 'khoa', chaKhoa: { loai: 'bc_ph_dot', khoa: r.key }, assigneeUserId: ai, due: '2027-01-02' });
    xoaNho();
    return con.id as number;
  };
  const khoi = (key: string) => { xoaNho(); return tdv.docKhoiKhoa(P.mbManager, 'bc_ph_dot', key); };
  const khanO = (key: string) => hang('SELECT han FROM viec_khan_dong WHERE khoa = ?', key)[0]?.han ?? null;
  check('Dot3-10 · sửa hạn cả dòng Theo dõi BC đợt: khoá mới mang Mô tả, theo dõi, việc con, Khẩn; Hoàn tác về khoá cũ vẫn đủ; hai dòng thành một → gộp, tách lại → dòng kia vẫn đủ', () => thu(() => {
    const r = dongCo(FT101), ai = P.lrTeacher.userId;
    const con = ganDu(r, 'Ghi chú dòng', ai);
    kdm.datKhanDong(P.mbManager, { khoa: r.key, khan: true, khanCu: false, nhom: 'bc_ph_dot' }); xoaNho();
    assert(khanO(r.key) === r.han, 'Khẩn bật theo khoá + hạn');
    const du = (key: string, han: string, nhan: string) => {
      const b = khoi(key);
      assert(b.theoDoi.some((x: any) => x.id === ai) && b.moTa?.noiDung === 'Ghi chú dòng' && b.viecCon.some((c: any) => c.id === con) && khanO(key) === han,
        `${nhan}: ${JSON.stringify({ td: b.theoDoi, mt: b.moTa, con: b.viecCon, khan: khanO(key) })}`);
    };
    const k = gui(P.mbManager, r, '2027-01-05');
    assert(k.panel?.key && k.panel.key !== r.key, 'khoá đổi theo hạn');
    du(k.panel.key, '2027-01-05', 'khoá mới');
    assert(!hang(`SELECT 1 FROM viec_khoa WHERE loai = 'bc_ph_dot' AND khoa = ?`, r.key).length && khanO(r.key) === null, 'khoá cũ không còn gì');
    const h = hoan(P.mbManager, k);
    assert(h.panel?.key === r.key, 'Hoàn tác về khoá cũ');
    du(r.key, r.han, 'Hoàn tác');

    /* Hai dòng thành một (PR89-H6): dòng FT 102 hạn riêng có Mô tả riêng (mới hơn) + người theo dõi khác. */
    suaLe(FT102, '2027-01-08');
    const r2 = dongCo(FT102), ai2 = P.mbManager.userId === ai ? P.admin.userId : nguoi('office_admin')!.userId;
    const con2 = ganDu(r2, 'Ghi chú dòng 2', ai2);
    const g = gui(P.mbManager, dongCo(FT101), '2027-01-08');
    assert(g.panel?.key === r2.key, 'gộp vào dòng đã có');
    const b = khoi(r2.key);
    assert(b.theoDoi.some((x: any) => x.id === ai) && b.theoDoi.some((x: any) => x.id === ai2) && b.moTa?.noiDung === 'Ghi chú dòng 2'
      && b.viecCon.some((c: any) => c.id === con) && b.viecCon.some((c: any) => c.id === con2), 'gộp: ' + JSON.stringify({ td: b.theoDoi, mt: b.moTa, con: b.viecCon }));
    hoan(P.mbManager, g);
    const a = khoi(dongCo(FT101).key), b2 = khoi(r2.key);
    assert(a.theoDoi.some((x: any) => x.id === ai) && b2.theoDoi.some((x: any) => x.id === ai2) && b2.viecCon.some((c: any) => c.id === con2) && b2.moTa?.noiDung === 'Ghi chú dòng 2',
      'tách lại: dòng FT 102 vẫn đủ, dòng FT 101 có theo dõi: ' + JSON.stringify({ a: a.theoDoi, b: b2.theoDoi, con: b2.viecCon }));
  }));

}
