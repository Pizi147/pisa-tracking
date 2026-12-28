/**
 * ĐỢT 34 phần 3 (`docs/superpowers/specs/2026-12-25-dot-34/ke-hoach.md`): các chỗ bàn giao Case do Đợt 32f đọc mã nêu ra — dựng lại được mới sửa.
 * Khung dựng lớp / HV / Case mượn `prDot32f.tests.ts`.
 */
export async function runPrDot34Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  if (!conn) return;
  console.log('\nĐợt 34 phần 3 — bàn giao Case: gợi ý người nhận, học lại, người nhận nghỉ, đổi môn / chương trình, điểm về muộn');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const own: any = await import('../cases/owner.ts');
  const cases: any = await import('../cases/cases.ts');
  const ss: any = await import('../cases/sosState.ts');
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const st: any = await import('../students/students.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const NOW = new Date().toISOString();
  const T1 = '2026-11-23', T2 = '2026-11-25', BD = '2026-10-20';
  const HAN = d.hanKyGhiKetQua(BD, T1) as string;
  const NGAY_GOC = getConfig('demo_date');
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { ngay(T1); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  let so = 0;
  type O = [skill: string | null, gv: number];   // null = GVCN · 'W' = ô Writing của lớp (FT: Task 1)
  const oW = (id: number, s: string | null) => (s !== 'W' ? s : get('SELECT kind k FROM classes WHERE id = ?', id).k === 'FT' ? 'writing1' : 'writing');
  const xep = (id: number, o: O) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-09-01', 'active', ?)`)
    .run(o[1], id, oW(id, o[0]), o[0] ? 0 : 1, NOW);
  /** Lớp FT (hoặc lớp thường `kind`) với các ô phân công cho sẵn — không ô nào = lớp chưa có GV. */
  const lop = (o: O[] = [], kind = 'FT') => {
    const bat = kind === 'FT' ? '2026-09-07' : '2026-10-05';
    const id = (intake.createClass(P.admin, { code: `MB D34-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat,
      startPeriodId: week.ensurePeriod(bat).id }) as any).id as number;
    for (const x of o) xep(id, x);
    return id;
  };
  const W = (gv: number): O[] => [['W', gv]];
  type Hv = { sid: number; cid: number; pa: number; khoa: string };
  const themCase = (sid: number, khoa: string | null, cat: string | null = 'writing1'): { cid: number; pa: number } => {
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key)
      VALUES (?, ?, ?, ?, ?, 'in_progress', ?, 'teacher_report', ?)`).run(sid, cyc, cat, cat, A, NOW, khoa).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at)
      VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?)`).run(cid, A, BD, HAN, NOW).lastInsertRowid);
    return { cid, pa };
  };
  /** HV đang học `lopId`, Case (mặc định Writing) của A có PA Tutor còn kỳ cuối. */
  const hv = (lopId: number, o: { ma?: string; cat?: string | null } = {}): Hv => {
    const ten = `Học viên Giả D34 ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D34-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, lopId, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, '2026-10-05', 'active', ?)`)
      .run(sid, o.ma ? null : 'LT1', o.ma ?? 'FT', NOW);
    const khoa = `d34:${sid}`;
    return { sid, ...themCase(sid, khoa, o.cat !== undefined ? o.cat : o.ma ? 'writing' : 'writing1'), khoa };
  };
  /** Head chuyển MỘT HV "Ngay hôm nay" (như POST /students/:id/transfer) → `dao`. */
  const chuyenMoi = (x: Hv, den: number, n: string): number => {
    ngay(n);
    const enr = llt.lopHienTaiCua(x.sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: den, lyDo: 'Phép kiểm d34', mucTieu: 6 })] }), (k: any) => k.daChuyen.includes(x.sid));
    assert(r.dao && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, `tiền đề: chuyển ngay — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  const giuDs = (cid: number) => all(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const giu = (cid: number) => giuDs(cid)[0];
  const cs = (cid: number) => get('SELECT owner_user_id u, dedup_key k, status FROM sos_cases WHERE id = ?', cid);
  const khoaNay = (sid: number) => d.caseDedupKey({ category: 'writing', studentId: sid, cycleId: get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id });
  const paCua = (id: number) => get('SELECT performer_user_id u, action_due h, status FROM case_interventions WHERE id = ?', id);
  const chuong = (cid: number, u: number) => get(`SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?`, u, `case_nhan:${cid}:${u}`);
  const soChuong = () => get('SELECT COUNT(*) n FROM notifications').n as number;
  const doc = (cid: number, u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(NOW, chuong(cid, u).id);
  const ghiKyCuoi = (x: Hv) => {
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(x.pa);
    xoaNho(); ss.dongBoTrangThaiCase(x.cid); xoaNho();
  };
  const quet = () => { xoaNho(); own.banGiaoCaseCho(); xoaNho(); };
  const nhan = (u: number, cid: number) => { xoaNho(); nhanSvc.nhanCase(loadPrincipal(u), cid, { chon: 'tiep_tuc' }); xoaNho(); };
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid).map((it) => it.key as string); };
  /** Case giữ ở A, không người nhận, mốc `moc`; đúng MỘT dòng giữ; khoá cất ở dòng giữ. */
  const giuRong = (x: Hv, luc: string, moc = T1, khoa: string | null = x.khoa) => {
    const g = giu(x.cid), c = cs(x.cid);
    assert(giuDs(x.cid).length === 1 && g.loai === 'cho_chuyen' && g.nguoi_moi === null && g.nguoi_cu === A && g.ngay === moc && g.han_cu === khoa,
      `${luc}: phải giữ ở A, không người nhận — ${JSON.stringify(giuDs(x.cid))}`);
    assert(c.u === A && c.k === null && c.status !== 'done' && paCua(x.pa).u === A, `${luc}: Case / PA ở A — ${JSON.stringify([c, paCua(x.pa)])}`);
  };
  /** Case chờ `u` nhận, có chuông. */
  const choNhan = (x: Hv, u: number, luc: string, moc = T1, khoa = x.khoa) => {
    const g = giu(x.cid);
    assert(giuDs(x.cid).length === 1 && g.loai === 'cho_nhan' && g.nguoi_moi === u && g.nguoi_cu === A && g.ngay === moc && g.han_cu === khoa && cs(x.cid).u === A && chuong(x.cid, u),
      `${luc}: phải chờ ${u} nhận — ${JSON.stringify([giuDs(x.cid), !!chuong(x.cid, u)])}`);
  };
  /** Case ở hẳn A: không dòng giữ, khoá trả lại. */
  const oA = (x: Hv, luc: string, khoa = x.khoa) => assert(cs(x.cid).u === A && cs(x.cid).k === khoa && cs(x.cid).status !== 'done' && !giu(x.cid) && paCua(x.pa).u === A,
    `${luc}: Case phải ở hẳn A — ${JSON.stringify([cs(x.cid), giuDs(x.cid)])}`);
  /* So CẢ DB (kể cả chuông) trước / sau Hoàn tác. */
  const BO = new Set(['audit_logs', 'ghi_dao', 'moc_he_thong', 'demo_config']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
  const giongTruoc = (truoc: Map<string, string>, luc: string) => {
    const sau = chup();
    const khac = bang.filter((b) => truoc.get(b) !== sau.get(b));
    assert(!khac.length, `${luc}: còn khác ở ${khac.join(', ')}`);
  };
  const lui = (id: number, dao: number, loai: 'students' | 'classes' = 'students') => { xoaNho(); htcn.hoanTacChuyenNgay(QL, id, dao, loai); xoaNho(); };
  /** Head lưu phân công (hôm nay, hoặc từ tuần `tuan`) — nguyên bức tranh `o`. */
  const luu = (lopId: number, o: O[], tuan?: string): number => {
    xoaNho();
    const r = pc.luuPhanCong(QL, { lop: [{ classId: lopId, slots: o.map(([skill, userId]) => ({ userId, skill: oW(lopId, skill), isCore: !skill })) }], ...(tuan ? { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(tuan).id } } : {}) });
    xoaNho();
    return r.lo;
  };
  const luiLuu = (lo: number) => { xoaNho(); pc.hoanTacLuu(QL, { lo }); xoaNho(); };
  const loiCua = (fn: () => void) => { try { fn(); } catch (e: any) { return e; } return null; };
  const accounts: any = await import('../platform/accounts.ts');
  const xoaTk: any = await import('../platform/xoaTaiKhoan.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const ttl: any = await import('../classes/thongTinLop.ts');
  const doiMon: any = await import('../platform/doiMonCt.ts');
  const { treoCu } = await import('./treoCu.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  /* 43b thay N140: lời mời nhận chỉ còn ở Case treo từ trước và GV nghỉ → lần chuyển dựng tiền đề để Case ở đúng trạng thái treo; HV đổi lớp tiếp thì Case sang thẳng. */
  const treo = treoCu(conn, own, xoaNho);
  const chuyen = (x: Hv, den: number, n: string): number => { const id = chuyenMoi(x, den, n); for (const c of all(`SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done'`, x.sid)) treo(c.id, A, n); return id; };
  const sang = (x: Hv, u: number, luc: string) => assert(cs(x.cid).u === u && cs(x.cid).k === x.khoa && paCua(x.pa).u === u && !giu(x.cid) && !chuong(x.cid, u),
    `${luc}: phải sang hẳn ${u} — ${JSON.stringify([cs(x.cid), paCua(x.pa), giuDs(x.cid), !!chuong(x.cid, u)])}`);
  const matVai = (u: number) => conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u);
  const chuTheo = (lopId: number, cat: string) => { xoaNho(); return llt.nguoiNhanGoiY([{ id: 1, category: cat }], lopId).get(1)?.id ?? null; };

  // ---------------------------------------------------------------- ý 1 · gợi ý người nhận lúc chuyển lớp
  check('d34-1 · gợi ý người nhận: GV ô đã mất vai không được gợi ý (→ GVCN, không GVCN → giữ người cũ)', thu(() => {
    const Y = lop([['W', B], [null, C]]), Z = lop(W(B));
    assert(chuTheo(Y, 'writing1') === B, 'tiền đề: còn vai thì gợi ý GV ô');
    matVai(B);
    assert(chuTheo(Y, 'writing1') === C && chuTheo(Z, 'writing1') === null, `mất vai: ${chuTheo(Y, 'writing1')} / ${chuTheo(Z, 'writing1')}`);
  }));
  check('d34-2 · gợi ý người nhận: Case Writing Task 1 / 2 về GV ô Writing chung (N208), không về GVCN', thu(() => {
    const Y = lop([[null, C]]);
    xep(Y, ['writing', B]);
    assert(chuTheo(Y, 'writing1') === B && chuTheo(Y, 'writing2') === B, `${chuTheo(Y, 'writing1')} / ${chuTheo(Y, 'writing2')} (cần ${B})`);
  }));

  // ---------------------------------------------------------------- ý 2 · HV nghỉ rồi vào lớp khác khi lời hẹn cũ còn trỏ GV lớp cũ
  /** Tạm dừng (Case vào Thùng rác) rồi Quay lại học ở lớp `den` — đường thật. */
  const nghiRoiVao = (x: Hv, den: number, n: string) => {
    ngay(n);
    thv.doiTrangThai(QL, x.sid, { status: 'inactive', date: n }); xoaNho();
    assert(!cs(x.cid), 'tiền đề: Tạm dừng → Case vào Thùng rác');
    thv.quayLaiHoc(QL, x.sid, { cach: 'hoc_tiep', lopMoiId: den, mucTieu: 6 }); xoaNho();
    assert(cs(x.cid) && cs(x.cid).status !== 'done' && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, 'tiền đề: Case về, HV ở lớp mới');
  };
  for (const xongKy of [false, true]) {
    const luc = xongKy ? 'đang chờ GV lớp trước nhận' : 'GV cũ còn kỳ cuối';
    check(`d34-3 · HV nghỉ rồi vào lớp có GV khác, ${luc}: Case sang GV lớp đang học (43b), không mời GV lớp trước`, thu(() => {
      const Y = lop(W(B)), Z = lop(W(C)), x = hv(lop(W(A)));
      chuyen(x, Y, T1);
      if (xongKy) { ghiKyCuoi(x); choNhan(x, B, 'tiền đề'); } else assert(giu(x.cid).nguoi_moi === B, 'tiền đề: hẹn B');
      nghiRoiVao(x, Z, T2);
      sang(x, C, 'vào lớp C');
      quet();
      sang(x, C, 'quét');
      assert(!chuong(x.cid, B), 'chuông Nhận Case của GV lớp trước còn');
    }));
    for (const [ma, ten, o] of [['4', 'GV cũ dạy', W(A)], ['4b', 'GV cũ là GVCN, không ai dạy môn của Case', [[null, A]]]] as [string, string, O[]][]) check(`d34-${ma} · HV nghỉ rồi vào lớp ${ten}, ${luc}: Case ở hẳn GV cũ`, thu(() => {
      const Y = lop(W(B)), X2 = lop(o), x = hv(lop(W(A)));
      chuyen(x, Y, T1);
      if (xongKy) { ghiKyCuoi(x); choNhan(x, B, 'tiền đề'); }
      nghiRoiVao(x, X2, T2);
      quet();
      oA(x, 'về lớp GV cũ');
      assert(!chuong(x.cid, B), 'chuông Nhận Case của GV lớp trước còn');
    }));
  }

  check('d34-4c · HV nghỉ rồi vào lớp mà người hẹn trước dạy môn khác: lớp có GV đúng môn → sang GV đó (43b); không có → sang người hẹn; người Head chọn tay → người đó', thu(() => {
    const [x, y, tay] = [hv(lop(W(A))), hv(lop(W(A))), hv(lop(W(A)))];
    chuyen(x, lop(W(B)), T1); chuyen(y, lop(W(B)), T1); chuyen(tay, lop(W(C)), T1);
    own.giuVaTha([{ caseId: tay.cid, nguoiCu: A, moc: T1, nguoiMoi: B }], QL.userId);
    nghiRoiVao(x, lop([['reading', B], ['W', C]]), T2);
    nghiRoiVao(y, lop([['reading', B], [null, C]]), T2);
    nghiRoiVao(tay, lop([['reading', B], ['W', C]]), T2);
    sang(x, C, 'lớp có GV Writing'); sang(y, B, 'lớp không có GV Writing'); sang(tay, B, 'Head chọn tay');
  }));
  for (const [ten, ve] of [['Quay lại học', (sid: number) => thv.quayLaiHoc(QL, sid, { cach: 'hoc_tiep' })], ['Hoàn tác Tạm dừng', (sid: number) => st.hoanTacTamDung(QL, sid)]] as [string, (sid: number) => void][]) {
    check(`d34-4d · người được mời hết vai lúc HV Tạm dừng, ${ten}: Case mời người theo lớp, không mời người đã hết vai`, thu(() => {
      const [x, con] = [hv(lop(W(A))), hv(lop(W(A)))];
      chuyen(x, lop([['W', B], [null, C]]), T1); chuyen(con, lop([['W', C]]), T1);
      for (const [v, u] of [[x, B], [con, C]] as const) { ghiKyCuoi(v); choNhan(v, u, 'tiền đề'); }
      ngay(T2);
      for (const v of [x, con]) thv.doiTrangThai(QL, v.sid, { status: 'inactive', date: T2 });
      matVai(B); xoaNho();
      for (const v of [x, con]) { ve(v.sid); xoaNho(); }
      quet();
      choNhan(x, C, 'B hết vai'); choNhan(con, C, 'C còn vai');
      assert(!chuong(x.cid, B), 'chuông của người hết vai còn');
    }));
  }

  // ---------------------------------------------------------------- ý 3 · người nhận nghỉ / mất vai lúc Case chờ nhận
  const CP = get(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).code as string;
  const NGHI: [string, (u: number) => void, (u: number) => void][] = [
    ['mất vai ở chi nhánh', (u) => voiXacNhan(() => accounts.setRoles(P.admin, u, [{ role: 'teacher', branches: [CP] }])), (u) => accounts.hoanTacDoiVai(P.admin, u, get(`SELECT MAX(id) id FROM audit_logs WHERE action = 'user_roles_set' AND entity_id = ?`, u).id)],
    ['xoá tài khoản', (u) => voiXacNhan(() => xoaTk.xoaTaiKhoan(P.admin, u)), (u) => xoaTk.khoiPhucTaiKhoan(P.admin, u)],
  ];
  for (const [ten, nghi, ve] of NGHI) {
    check(`d34-5 · người nhận ${ten} lúc Case chờ nhận: lớp có GVCN → mời GVCN; lớp không còn ai → giữ ở GV cũ`, thu(() => {
      const x = hv(lop(W(A))), y = hv(lop(W(A)));
      chuyen(x, lop([['W', B], [null, C]]), T1); chuyen(y, lop(W(B)), T1);
      ghiKyCuoi(x); ghiKyCuoi(y); choNhan(x, B, 'tiền đề x'); choNhan(y, B, 'tiền đề y');
      nghi(B); quet();
      choNhan(x, C, 'có GVCN'); giuRong(y, 'không còn ai');
      assert(!chuong(x.cid, B) && !chuong(y.cid, B), 'chuông của người nghỉ còn');
    }));
    check(`d34-6 · người nhận ${ten} rồi được trả lại ngay: Case lại mời đúng người đó`, thu(() => {
      const x = hv(lop(W(A)));
      chuyen(x, lop(W(B)), T1); ghiKyCuoi(x);
      nghi(B); ve(B); quet();
      choNhan(x, B, 'được trả lại');
    }));
    check(`d34-6b · người nhận ${ten}, GVCN đã được mời thay, rồi được trả lại ngay: lời mời về đúng người cũ, đúng hạn cũ; Case có người quyết rồi thì giữ`, thu(() => {
      const lopY = () => lop([['W', B], [null, C]]), [x, daNhan, daGiao] = [hv(lop(W(A))), hv(lop(W(A))), hv(lop(W(A)))];
      for (const v of [x, daNhan, daGiao]) { chuyen(v, lopY(), T1); if (v !== daGiao) { ghiKyCuoi(v); choNhan(v, B, 'tiền đề'); } }
      const cu = giu(x.cid);
      ngay(T2); nghi(B); quet();
      choNhan(x, C, 'mời GVCN thay');
      assert(giu(x.cid).han_moi !== cu.han_moi, 'tiền đề: lời mời thay có hạn khác');
      nhan(C, daNhan.cid);
      xoaNho(); nhanSvc.banGiaoNgay(QL, daGiao.cid, { lyDo: 'Phép kiểm d34' }); xoaNho();
      ve(B); quet();
      choNhan(x, B, 'được trả lại');
      assert(giu(x.cid).han_moi === cu.han_moi && !chuong(x.cid, C), `hạn cũ, gỡ chuông người được mời thay — ${JSON.stringify([giu(x.cid), cu])}`);
      assert(cs(daNhan.cid).u === C && !giu(daNhan.cid), 'GVCN đã Tiếp tục: Case ở GVCN');
      choNhan(daGiao, C, 'Head đã Bàn giao ngay cho GVCN');
    }));
    check(`d34-6c · người nhận do Head chọn tay (không dạy lớp HV đang học) ${ten} rồi được trả lại ngay: vẫn mời đúng người đó`, thu(() => {
      const x = hv(lop(W(A))), y = hv(lop(W(A)));
      for (const v of [x, y]) { chuyen(v, lop(W(C)), T1); own.giuVaTha([{ caseId: v.cid, nguoiCu: A, moc: T1, nguoiMoi: B }], QL.userId); }
      ghiKyCuoi(x); choNhan(x, B, 'tiền đề: đã mời');
      assert(giu(y.cid).loai === 'cho_chuyen' && giu(y.cid).nguoi_moi === B, 'tiền đề: còn kỳ cuối, hẹn B');
      nghi(B); ve(B); quet();
      choNhan(x, B, 'được trả lại');
      assert(giu(y.cid).loai === 'cho_chuyen' && giu(y.cid).nguoi_moi === B && !chuong(y.cid, B), `hẹn B như cũ — ${JSON.stringify(giuDs(y.cid))}`);
      ghiKyCuoi(y); quet(); choNhan(y, B, 'xong kỳ cuối');
    }));
  }
  /* Đợt 38: trả lại lời mời đọc dòng chờ theo số id — số id cũ có thể đã sang lần chuyển lớp khác, hoặc dòng chờ đã bị lượt quét bỏ. */
  for (const [ten, nghi, ve] of NGHI) {
    check(`d38-1a · người nhận ${ten}, HV chuyển tiếp sang lớp khác (Case sang thẳng, 43b), rồi được trả lại ngay: Case ở GV lớp mới, không về người cũ`, thu(() => {
      /* B còn đứng tên Case khác thì lúc nghỉ có thêm dòng giữ, số id cũ không được cấp lại */
      conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE owner_user_id = ?').run(C, B); xoaNho();
      const x = hv(lop(W(A)));
      chuyen(x, lop(W(B)), T1);
      nghi(B);
      chuyenMoi(x, lop(W(C)), T1);
      sang(x, C, 'tiền đề');
      ve(B); quet();
      sang(x, C, 'sau khi trả lại B');
      assert(!chuong(x.cid, B), 'B không dạy HV mà vẫn có chuông Nhận Case');
    }));
    for (const xongKy of [true, false]) check(`d38-1b · người nhận ${ten}, GV cũ là GVCN lớp mới (lượt quét bỏ dòng chờ, ${xongKy ? 'đã mời' : 'còn kỳ cuối'}), rồi được trả lại ngay: lời mời về đúng người, đúng hạn`, thu(() => {
      const x = hv(lop(W(A)));
      chuyen(x, lop([['W', B], [null, A]]), T1);
      if (xongKy) { ghiKyCuoi(x); choNhan(x, B, 'tiền đề'); }
      const { id: _, ...cu } = giu(x.cid);
      nghi(B);
      if (!xongKy) ghiKyCuoi(x);
      quet(); oA(x, 'tiền đề: lượt quét bỏ dòng chờ');
      ve(B); quet();
      choNhan(x, B, 'được trả lại');
      const { id: _2, ...moi } = giu(x.cid);
      if (xongKy) assert(JSON.stringify(moi) === JSON.stringify(cu), `dòng chờ như cũ — ${JSON.stringify([moi, cu])}`);
      assert(cs(x.cid).k === null, 'khoá chống trùng phải cất ở dòng chờ');
    }));
    check(`d38-1c · người nhận ${ten}, dòng chờ đã bỏ mà HV sang lớp khác, Head xếp GV cũ dạy, hoặc Case đã đóng: trả lại không tạo lời mời`, thu(() => {
      const lopY = () => lop([['W', B], [null, A]]);
      const [khac, xep2, dong] = [0, 1, 2].map(() => hv(lop(W(A)))), yXep = lopY();
      for (const [v, y] of [[khac, lopY()], [xep2, yXep], [dong, lopY()]] as [Hv, number][]) { chuyen(v, y, T1); ghiKyCuoi(v); }
      nghi(B);
      luu(yXep, [['W', A], [null, A]]);
      quet();
      for (const v of [khac, xep2, dong]) oA(v, 'tiền đề');
      chuyenMoi(khac, lop(W(A)), T1);
      conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE id = ?`).run(dong.cid);
      ve(B); quet();
      oA(khac, 'HV sang lớp khác'); oA(xep2, 'Head xếp A dạy Writing');
      assert(!giu(dong.cid) && !chuong(dong.cid, B), 'Case đã đóng');
    }));
  }
  for (const [ten, nghi, ve] of NGHI) check(`d38-1d · người nhận ${ten}, Head xếp GV khác dạy lớp đó, rồi được trả lại ngay: vẫn mời GV mới xếp`, thu(() => {
    const y = lop(W(B)), x = hv(lop(W(A)));
    chuyen(x, y, T1); ghiKyCuoi(x);
    nghi(B); luu(y, W(C)); quet(); choNhan(x, C, 'tiền đề');
    ve(B); quet(); choNhan(x, C, 'sau khi trả lại B');
  }));
  check('d34-6d · đổi vai người đang được mời nhận Case: hộp hỏi đếm cả Case đó', thu(() => {
    const doi = () => { xoaNho(); return loiCua(() => accounts.setRoles(P.admin, B, [{ role: 'teacher', branches: [CP] }]))?.bien?.n ?? 0; };
    const truoc = doi(), x = hv(lop(W(A)));
    chuyen(x, lop(W(B)), T1); ghiKyCuoi(x); choNhan(x, B, 'tiền đề');
    assert(doi() === truoc + 1, `trước ${truoc}, sau ${doi()}`);
    choNhan(x, B, 'chỉ hỏi, chưa đổi gì');
  }));
  check('d34-7 · người nhận mất vai ở chi nhánh KHÁC: Case ở chi nhánh này vẫn chờ người đó', thu(() => {
    const x = hv(lop(W(A)));
    accounts.setRoles(P.admin, B, [{ role: 'teacher', branches: ['MB', CP] }]);
    chuyen(x, lop(W(B)), T1); ghiKyCuoi(x);
    voiXacNhan(() => accounts.setRoles(P.admin, B, [{ role: 'teacher', branches: ['MB'] }])); quet();
    choNhan(x, B, 'còn vai ở MB');
  }));

  // ---------------------------------------------------------------- ý 4 · bỏ môn làm ô GV trống
  check('d34-8 · lớp đổi chương trình bỏ môn của người nhận, lớp không còn ai: Case về giữ ở GV cũ, gỡ chuông', thu(() => {
    const Y = lop([['listening', B]], 'BE'), x = hv(lop([['listening', A]], 'BE'), { ma: 'BE', cat: 'listening' });
    chuyen(x, Y, T1); ghiKyCuoi(x); choNhan(x, B, 'tiền đề');
    conn.prepare(`DELETE FROM programme_skills WHERE programme_code = 'FOU' AND skill = 'listening'`).run(); xoaNho();
    voiXacNhan(() => ttl.capNhatThongTinLop(P.admin, Y, { programmeCode: 'FOU' }));
    assert(!get(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, Y), 'tiền đề: ô Listening đã bỏ');
    quet(); giuRong(x, 'bỏ môn');
    assert(!chuong(x.cid, B), 'chuông của người thôi dạy còn');
  }));
  check('d34-9 · Quản trị bỏ môn của chương trình, lớp không còn ai: Case về giữ ở GV cũ, gỡ chuông', thu(() => {
    const Y = lop([['listening', B]], 'BE'), x = hv(lop([['listening', A]], 'BE'), { ma: 'BE', cat: 'listening' });
    chuyen(x, Y, T1); ghiKyCuoi(x); choNhan(x, B, 'tiền đề');
    voiXacNhan(() => doiMon.apDoiMon(conn, P.admin, 'BE', ['reading', 'writing', 'speaking'], T1));
    assert(!get(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, Y), 'tiền đề: ô Listening đã bỏ');
    quet(); giuRong(x, 'bỏ môn');
    assert(!chuong(x.cid, B), 'chuông của người thôi dạy còn');
  }));
  check('d34-10 · Quản trị gộp môn, GV đang được mời vẫn dạy lớp ở môn gộp: lời mời giữ nguyên', thu(() => {
    const Y = lop([['listening', B], ['speaking', B]], 'BE'), x = hv(lop([['listening', A]], 'BE'), { ma: 'BE', cat: 'listening' });
    chuyen(x, Y, T1); ghiKyCuoi(x); choNhan(x, B, 'tiền đề');
    voiXacNhan(() => doiMon.apDoiMon(conn, P.admin, 'BE', ['listening_speaking', 'reading_writing'], T1));
    assert(get(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'listening_speaking' AND status = 'active'`, Y, B), 'tiền đề: B dạy L+S');
    quet(); choNhan(x, B, 'gộp môn');
  }));

  // ---------------------------------------------------------------- nâng cấp bản sao lưu cũ
  const { voiBanSaoDb } = await import('./banSaoDb.ts');
  const { migrate } = await import('../migrate.ts');
  const { KHOA_PR_MON_CT_1311 } = await import('../migrate/prMonCt1311.ts');
  const { KHOA_PR_KET_PET_4KN } = await import('../migrate/prKetPet4Kn.ts');
  check('d34-11 · nâng cấp bản sao lưu trước 02/12 (bảng chờ bàn giao chưa có cột người nhận, KET / PET chưa đổi môn): chạy hết, đủ cột', () => {
    voiBanSaoDb('d34-b5', (ban) => {
      ban.exec('DROP TABLE viec_han_lan');
      ban.prepare('DELETE FROM demo_config WHERE key IN (?, ?)').run(KHOA_PR_MON_CT_1311, KHOA_PR_KET_PET_4KN);
      xoaNho();
      const mon = () => (ban.prepare(`SELECT group_concat(skill) m FROM (SELECT skill FROM programme_skills WHERE programme_code = 'PET' ORDER BY skill)`).get() as any).m;
      const truoc = mon(), { applied } = migrate();
      xoaNho();
      assert(applied.some((a) => /MON-CT-1311: PET/.test(a)) && applied.some((a) => /KET-PET-4KN: PET/.test(a)) && mon() === truoc, `hai bước đổi môn phải chạy: ${JSON.stringify(applied)}`);
      const cot = (c: any) => c.prepare(`SELECT group_concat(name) t FROM pragma_table_info('viec_han_lan')`).get().t;
      assert(cot(ban) === cot(conn), `cột: ${cot(ban)} ≠ ${cot(conn)}`);
    });
  });

  const { default: fs } = await import('node:fs');
  const goc = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8');
  check('d38-2a · Báo cáo PH: xoá hết chữ của HV đang mở rồi Lưu · HV tiếp thì thẻ cuối ghi "Còn n HV", đủ hết mới ghi Xong', () => {
    const f = goc('web/src/modules/classes/TabBaoCaoPh.tsx') + goc('web/src/modules/classes/VietBc.tsx');
    assert(/const con = dsViet\.length - soDu;/.test(f) && /xong \? <HetEm con=\{con\}/.test(f), 'thẻ cuối nhận số HV còn');
    assert(/\{con \? t\('Còn \{n\} HV', \{ n: con \}\) : onLui \? t\('Xong'\) : t\('Xong phần của bạn'\)\}/.test(f), 'còn HV thì không ghi Xong');
  });
  check('d38-2b · Báo cáo PH mở từ Hồ sơ lớp: hạn ở đầu panel là nhãn hạn chung (đỏ khi quá, xám khi đủ), không chữ thường', () => {
    const f = goc('web/src/modules/classes/TabBaoCaoPh.tsx');
    assert(!/const ngCanh = [^\n]*hạn \{ngay\}/.test(f), 'dòng phụ còn chữ hạn');
    assert(/const hanDau = data && !khoi && <HanViecXong\.Provider value=\{dsViet\.length && !con \?[^\n]*<ChipHan loai="viec-van-hanh" han=\{data\.dot\.han\}/.test(f) && /dau=\{\{[^\n]*han: hanDau/.test(f), 'đầu panel dùng ChipHan');
  });
  check('d38-3 · form trong thẻ (Chốt Case): chân panel đã có Đóng thì form chưa sửa không vẽ Đóng thứ hai', () => {
    const f = goc('web/src/ui/KhungPanel.tsx');
    assert(/\{huy && \(chan\.huy \|\| chan\.daSua \|\| !kheNgoai\?\.dong\) && nutHuy\(huy, chan\)\}/.test(f), 'nút Đóng của form');
    assert(/const coDong = !!chan && !chan\.v3 && chan\.huy !== null;/.test(f) && /dong: coDong/.test(f), 'khe báo chân đã có Đóng');
  });
  const { HUONG_DAN, tabCuaThe } = await import('../../../shared/huongDan/index.ts');
  const { EN } = await import('../../../shared/i18n/en.ts');
  check('d38-4 · nút "?": tin Báo cáo PH đủ theo cả đợt, người xuất có CX, thẻ Phân công đúng tab', () => {
    const chu = JSON.stringify(HUONG_DAN);
    assert(!chu.includes('bạn nhận tin Báo cáo PH đủ'), 'tin rời từng lớp đã bỏ');
    assert(d.VAI_XUAT_BC.includes('cx') && !/"việc của Head, Admin, TVV"/.test(chu), 'CX cũng xuất được Báo cáo PH');
    const the = HUONG_DAN.ql!.lam!.find((v: any) => v.id === 'phan-cong')!, tab = d.tabCuaViec({ group: 'no_owner', key: 'owner:1' });
    assert(tabCuaThe(the) === tab, `thẻ Phân công ở ${tabCuaThe(the)}, dòng việc ở ${tab}`);
    for (const k of ['Mọi lớp của chi nhánh viết đủ báo cáo PH của đợt: đêm đó bạn nhận một tin.', 'Đợt quá hạn còn lớp thiếu: mỗi đêm bạn nhận một tin.', 'việc của Head, Admin, TVV, CX']) assert(chu.includes(k) && (EN as any)[k], `thiếu câu hoặc bản tiếng Anh: ${k}`);
  });
}
