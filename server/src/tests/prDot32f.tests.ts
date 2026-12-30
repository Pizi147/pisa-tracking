/**
 * ĐỢT 32f (N465, chủ SP chọn 25/12 "Ở lại GV cũ" — `docs/superpowers/specs/2026-12-25-dot-32/ke-hoach.md` mục 32f): HV sang lớp CHƯA CÓ GV → Case giữ ở GV cũ
 * (dòng `cho_chuyen` không người nhận) tới khi lớp có GV môn đó, rồi lượt quét mời GV mới nhận như thường (N140).
 * Đường thật: `chuyenNgayCoHoanTac` + `raLenh` · `chotCaLop` · `hocLai` · `luuPhanCong` / `hoanTacLuu` · `banGiaoCaseCho` / `quetLenhDenHan`.
 */
export async function runPrDot32fTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  if (!conn) return;
  console.log('\nĐợt 32f (N465) — HV sang lớp chưa có GV: Case ở lại GV cũ, lớp có GV thì tự bàn giao');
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
  const { treoCu } = await import('./treoCu.ts');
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
    const id = (intake.createClass(P.admin, { code: `MB 32F-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat,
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
    const ten = `Học viên Giả 32F ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-32F-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, lopId, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, '2026-10-05', 'active', ?)`)
      .run(sid, o.ma ? null : 'LT1', o.ma ?? 'FT', NOW);
    const khoa = `32f:${sid}`;
    return { sid, ...themCase(sid, khoa, o.cat !== undefined ? o.cat : o.ma ? 'writing' : 'writing1'), khoa };
  };
  /** Head chuyển MỘT HV "Ngay hôm nay" (như POST /students/:id/transfer) → `dao`. */
  const chuyen = (x: Hv, den: number, n: string): number => {
    ngay(n);
    const enr = llt.lopHienTaiCua(x.sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: den, lyDo: 'Phép kiểm 32f', mucTieu: 6 })] }), (k: any) => k.daChuyen.includes(x.sid));
    assert(r.dao && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, `tiền đề: chuyển ngay — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  /** 43b thay N140: Case treo từ trước (chờ kỳ cuối / chờ nhận) sau lần chuyển này — chuyển mới thì Case sang thẳng (`prDot43b`). */
  const treo = treoCu(conn, own, xoaNho);
  const chuyenCu = (x: Hv, den: number, n: string): number => { const id = chuyen(x, den, n); for (const c of all(`SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done'`, x.sid)) treo(c.id, A, n); return id; };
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
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid).map((it) => it.key as string); };
  /** Case giữ ở A, không người nhận, mốc `moc`; đúng MỘT dòng giữ, nhớ khoá. `co` 1 = chờ lớp có GV rồi sang thẳng, Case giữ khoá (43b); 0 = Case treo từ trước, bỏ khoá. */
  const giuRong = (x: Hv, luc: string, moc = T1, khoa: string | null = x.khoa, co = 1) => {
    const g = giu(x.cid), c = cs(x.cid);
    assert(giuDs(x.cid).length === 1 && g.loai === 'cho_chuyen' && g.mac_dinh === co && g.nguoi_moi === null && g.nguoi_cu === A && g.ngay === moc && g.han_cu === khoa,
      `${luc}: phải giữ ở A, không người nhận — ${JSON.stringify(giuDs(x.cid))}`);
    assert(c.u === A && (c.k === null || (co === 1 && c.k === khoa)) && c.status !== 'done' && paCua(x.pa).u === A, `${luc}: Case / PA ở A — ${JSON.stringify([c, paCua(x.pa)])}`);
  };
  /** 43b: Case sang hẳn `u`, không mời nhận. */
  const sang = (x: Hv, u: number, luc: string, khoa = x.khoa) => assert(cs(x.cid).u === u && cs(x.cid).k === khoa && paCua(x.pa).u === u && !giu(x.cid) && !chuong(x.cid, u),
    `${luc}: phải sang hẳn ${u} — ${JSON.stringify([cs(x.cid), paCua(x.pa), giuDs(x.cid), !!chuong(x.cid, u)])}`);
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

  check('32f-1 · A → B (lớp B chưa có GV) lần đầu, kỳ cuối xong TRƯỚC khi B có GV: giữ ở A không người nhận; ghi kỳ cuối + quét vẫn giữ; B có GV → sang B ngay, khoá về đúng (43b thay N140)', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    giuRong(x, 'sau chuyển');
    ghiKyCuoi(x);
    giuRong(x, 'A ghi kỳ cuối');
    quet();
    giuRong(x, 'quét');
    luu(Y, W(B));
    sang(x, B, 'B có GV');
    quet();
    sang(x, B, 'quét');
  }));

  check('32f-2 (43b thay N140) · A → B chưa có GV, B có GV TRƯỚC khi A xong kỳ cuối: sang B ngay, không chờ A ghi', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    giuRong(x, 'chưa có GV');
    luu(Y, W(B));
    sang(x, B, 'B có GV');
  }));

  check('32f-3 · Case không còn gì của A (PA đã xong kỳ) → sang lớp chưa có GV vẫn GIỮ chờ, không rơi mất dòng giữ', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    conn.prepare(`UPDATE case_interventions SET action_due = date(?, '+14 days') WHERE id = ?`).run(HAN, x.pa);
    chuyen(x, Y, T1);
    giuRong(x, 'thả ngay lúc chuyển');
    luu(Y, W(B)); quet();
    sang(x, B, 'B có GV');
  }));

  for (const xong of [false, true]) for (const daDoc of xong ? [false, true] : [false]) {
    check(`32f-4 (43b) · A → C (treo) → B (B chưa có GV) lúc ${xong ? 'chờ nhận' : 'chờ chuyển'}: hết trỏ C, ở A chờ B có GV${xong ? `; chuông của C ${daDoc ? 'đã đọc → giữ' : 'chưa đọc → gỡ'}` : ''}`, thu(() => {
      const X = lop(W(A)), Z = lop(W(C)), Y = lop(), x = hv(X);
      chuyenCu(x, Z, T1);
      if (xong) { ghiKyCuoi(x); choNhan(x, C, 'tiền đề'); if (daDoc) doc(x.cid, C); }
      chuyen(x, Y, T2);
      giuRong(x, 'sang lớp B', T2);
      assert(!!chuong(x.cid, C) === daDoc && !viecCua(C, x.cid).length, `C còn chuông / việc: ${JSON.stringify([chuong(x.cid, C), viecCua(C, x.cid)])}`);
      luu(Y, W(B)); quet();
      sang(x, B, 'B có GV');
    }));
  }

  check('32f-5 · A → B (chưa có GV) → A: Case ở hẳn A, hết dòng giữ, khoá trả lại', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    chuyen(x, X, T2);
    oA(x, 'về lớp A');
    ghiKyCuoi(x); quet();
    oA(x, 'quét sau khi về');
  }));

  check('32f-6 · B có GVCN mà thiếu GV Writing: GVCN nhận như đang chạy', thu(() => {
    const X = lop(W(A)), Y = lop([[null, C]]), x = hv(X);
    chuyen(x, Y, T1);
    sang(x, C, 'GVCN nhận ngay (43b thay N140)');
  }));

  check('32f-7 · B có GV hẹn ngày: chưa tới ngày thì A giữ; tới ngày, MỘT lượt quét thật áp lịch rồi Case sang B', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    luu(Y, W(B), '2026-11-30');
    quet();
    giuRong(x, 'chưa tới ngày');
    ngay('2026-11-30');
    conn.prepare(`DELETE FROM moc_he_thong`).run();
    lenh.quetLenhDenHan('2026-11-30'); xoaNho();
    sang(x, B, 'tới ngày');
  }));

  for (const xong of [true, false]) {
    check(`32f-8 (43b thay N140) · Xếp B rồi Hoàn tác, A ${xong ? 'đã' : 'chưa'} ghi kỳ cuối: Case về chờ ở A, B hết chuông; xếp C → sang C`, thu(() => {
      const X = lop(W(A)), Y = lop(), x = hv(X);
      chuyen(x, Y, T1);
      if (xong) ghiKyCuoi(x);
      const lo = luu(Y, W(B)); quet();
      sang(x, B, 'tiền đề');
      luiLuu(lo);
      giuRong(x, 'Hoàn tác xếp GV');
      assert(!chuong(x.cid, B) && !viecCua(B, x.cid).length, 'B hết chuông / việc');
      luu(Y, W(C)); quet();
      sang(x, C, 'xếp C');
    }));
  }

  check('32f-9 · Gỡ B khỏi lớp (Chưa có) lúc Case treo chờ B nhận: về giữ ở A, chuông chưa đọc gỡ; Hoàn tác lần gỡ → lại chờ B nhận, chuông về y như trước', thu(() => {
    const X = lop(W(A)), Y = lop(W(B)), x = hv(X), y = hv(X);
    chuyenCu(x, Y, T1); chuyenCu(y, Y, T1);
    ghiKyCuoi(x);
    choNhan(x, B, 'tiền đề');
    const anh = () => JSON.stringify([giuDs(x.cid), { ...chuong(x.cid, B), id: 0 }, giuDs(y.cid)]);   // id chuông chèn lại được đổi (`ID_TU_DO`)
    const truoc = anh();
    assert(giu(y.cid).nguoi_moi === B, 'tiền đề: Case thứ hai giữ cho B');
    const lo = luu(Y, []);
    giuRong(x, 'gỡ B', T1, x.khoa, 0); giuRong(y, 'gỡ B (chưa xong kỳ cuối)', T1, y.khoa, 0);
    assert(!chuong(x.cid, B) && !viecCua(B, x.cid).length, 'B hết chuông / việc');
    quet();
    giuRong(x, 'quét sau khi gỡ', T1, x.khoa, 0);
    luiLuu(lo);
    assert(anh() === truoc, `Hoàn tác lần gỡ: ${truoc} → ${anh()}`);
  }));

  check('32f-10 · Gỡ B mà lớp còn GVCN: như đang chạy (B3-01) — Case vẫn chờ B', thu(() => {
    const X = lop(W(A)), Y = lop([['W', B], [null, C], ['listening', C]]), x = hv(X);
    chuyenCu(x, Y, T1);
    ghiKyCuoi(x);
    luu(Y, [[null, C], ['listening', C]]);
    assert(giu(x.cid)?.loai === 'cho_nhan' && giu(x.cid).nguoi_moi === B, JSON.stringify(giu(x.cid)));
  }));

  for (const luc of ['lần đầu', 'chờ chuyển', 'chờ nhận'] as const) {
    check(`32f-11 · Hoàn tác lần chuyển sang lớp chưa có GV (${luc}): cả DB về y như trước`, thu(() => {
      const X = lop(W(A)), Z = lop(W(C)), Y = lop(), x = hv(X);
      if (luc !== 'lần đầu') chuyenCu(x, Z, T1);
      if (luc === 'chờ nhận') ghiKyCuoi(x);
      const truoc = chup();
      const dao = chuyen(x, Y, T2);
      giuRong(x, 'tiền đề', T2);
      lui(x.sid, dao);
      giongTruoc(truoc, 'Hoàn tác');
    }));
  }

  for (const xong of [false, true]) {
    check(`32f-12 · Chốt cả lớp ngay A → C → B (B chưa có GV) lúc ${xong ? 'chờ nhận' : 'chờ chuyển'}, và A → B lần đầu: ở A chờ GV, khoá theo lộ trình mới; B có GV → sang B; Hoàn tác về y như trước`, thu(() => {
      const X = lop(W(A), 'BE'), Z = lop(W(C), 'BE'), Y = lop([], 'BE'), x = hv(X, { ma: 'BE' }), y = hv(X, { ma: 'BE' });
      hv(X, { ma: 'BE' }); hv(Z, { ma: 'BE' });   // lớp còn HV khác, không tự kết thúc
      const chot = (v: Hv, tu: number, den: number, n: string): number => {
        ngay(n);
        const r = htcn.chotCaLop(QL, tu, { tuanChung: null, dongs: [{ studentId: v.sid, huong: 'hoc_lai', toClassId: den, tuan: n, lyDo: 'Phép kiểm 32f' }] });
        assert(r.dao && r.daChuyen.includes(v.sid), `tiền đề: chốt — ${JSON.stringify(r).slice(0, 300)}`);
        xoaNho();
        return r.dao;
      };
      chot(x, X, Z, T1); treo(x.cid, A, T1);
      if (xong) { ghiKyCuoi(x); assert(giu(x.cid).loai === 'cho_nhan' && chuong(x.cid, C), 'tiền đề: chờ C nhận'); }
      const giua = chup();
      const dao = chot(x, Z, Y, T2);
      giuRong(x, 'cả lớp sang B', T2, khoaNay(x.sid));
      assert(!chuong(x.cid, C), 'chuông C gỡ');
      lui(Z, dao, 'classes');
      giongTruoc(giua, 'Hoàn tác');
      chot(x, Z, Y, T2); chot(y, X, Y, T2);
      giuRong(y, 'lần đầu', T2, khoaNay(y.sid));
      luu(Y, W(B)); quet();
      sang(x, B, 'B có GV', khoaNay(x.sid)); sang(y, B, 'B có GV', khoaNay(y.sid));
    }));
  }

  check('32f-13 · HV rời hết lớp: Case thôi giữ, ở A, khoá trả lại (như cũ); vào lại lớp chưa có GV (`hocLai`) → giữ lại ở A', thu(() => {
    const X = lop(W(A)), Y = lop(), Y2 = lop(), x = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(T2, x.sid);
    quet();
    oA(x, 'hết lớp');
    conn.prepare(`UPDATE enrollments SET end_kind = 'ket_thuc' WHERE student_id = ? AND ended_at = ?`).run(x.sid, T2);
    conn.prepare(`UPDATE students SET status = 'finished', finished_at = ? WHERE id = ?`).run(T2, x.sid);
    conn.prepare(`UPDATE learning_cycles SET status = 'abandoned', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(T2, x.sid);
    ngay(T2);
    st.hocLai(QL, x.sid, { date: T2, lopMoiId: Y2, mucTieu: 6, lyDo: 'Phép kiểm 32f' }); xoaNho();
    giuRong(x, 'học lại', T2);
  }));

  for (const coHead of [true, false]) {
    check(`32f-14 · GV cũ mất vai lúc lớp chưa có GV, ${coHead ? 'có Head: giữ (Head làm thay)' : 'không ai làm thay: bỏ dòng giữ, Case hiện "chưa có người phụ trách"'}`, thu(() => {
      const X = lop(W(A)), Y = lop(), x = hv(X);
      chuyen(x, Y, T1);
      ghiKyCuoi(x);
      conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(A);
      if (!coHead) conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE role_id IN (SELECT id FROM roles WHERE key IN ('manager', 'system_admin'))`).run();
      quet();
      if (coHead) { giuRong(x, 'có Head'); return; }
      assert(!giu(x.cid) && cs(x.cid).u === A && get(`SELECT ${own.KHONG_CHU_SQL} k FROM sos_cases sc WHERE sc.id = ?`, x.cid).k === 1, `bỏ giữ: ${JSON.stringify([giuDs(x.cid), cs(x.cid)])}`);
    }));
  }

  check('32f-15 · GV cũ cũng dạy Writing ở B: không sinh dòng giữ; Case không kỹ năng: chưa GVCN thì giữ, có GVCN thì sang', thu(() => {
    const X = lop([['W', A], [null, A]]), X2 = lop(W(A)), Y = lop(), x = hv(X), y = hv(X, { cat: null });
    chuyen(x, X2, T1);
    oA(x, 'lớp B cùng GV');
    chuyen(y, Y, T1);
    giuRong(y, 'Case không kỹ năng');
    ghiKyCuoi(y);
    luu(Y, W(B)); quet();
    giuRong(y, 'có GV môn mà chưa GVCN');
    luu(Y, [['W', B], [null, C], ['listening', C]]); quet();
    sang(y, C, 'có GVCN');
  }));

  check('32f-16 · Head "Bàn giao ngay" khi lớp chưa có GV: báo như cũ (409), dòng giữ còn nguyên', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    const truoc = JSON.stringify(giuDs(x.cid));
    const e = loiCua(() => nhanSvc.banGiaoNgay(QL, x.cid, { lyDo: 'Phép kiểm 32f' }));
    assert(e?.status === 409 && /Không tìm được người nhận/.test(e.message), `báo: ${e?.status} ${e?.message}`);
    assert(JSON.stringify(giuDs(x.cid)) === truoc, `dòng giữ: ${truoc} → ${JSON.stringify(giuDs(x.cid))}`);
  }));

  check('32f-17 · Khoá chống trùng: dòng giữ cũ không có khoá mà Case còn khoá → giữ lại khoá của Case', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1 }], null);
    conn.prepare('UPDATE viec_han_lan SET han_cu = NULL WHERE viec_id = ? AND loai = ?').run(x.cid, 'cho_chuyen');
    conn.prepare('UPDATE sos_cases SET dedup_key = ? WHERE id = ?').run(x.khoa, x.cid);
    chuyen(x, Y, T2);
    giuRong(x, 'khoá', T2);
  }));

  check('32f-18 · Quét hai lần liền: không thêm chuông, không đổi dòng giữ (lúc chờ lớp có GV và lúc đã sang)', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1); ghiKyCuoi(x);
    const lan = (luc: string) => { quet(); const t0 = [soChuong(), JSON.stringify(giuDs(x.cid))]; quet(); assert(JSON.stringify([soChuong(), JSON.stringify(giuDs(x.cid))]) === JSON.stringify(t0), luc); };
    lan('lúc giữ');
    giuRong(x, 'quét');
    luu(Y, W(B));
    lan('lúc đã sang');
    sang(x, B, 'quét');
  }));

  check('32f-19 · Trong lúc chờ lớp có GV: A sửa được Case và có việc Kết quả PA kỳ kế ở Công việc', thu(() => {
    const X = lop(W(A)), Y = lop(), x = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x); quet();
    ngay(paCua(x.pa).h);
    assert(cases.suaDuocCase(loadPrincipal(A), cases.loadCase(x.cid)), 'A sửa được Case');
    assert(viecCua(A, x.cid).length > 0, `A có việc của Case: ${viecCua(A, x.cid)}`);
    assert(!viecCua(B, x.cid).length, 'B không có việc');
  }));

  check('32f-20 · Phiếu bàn giao: lớp đích chưa có GV → hiện người đang giữ, không hiện người nhận của lần trước; chưa chọn lớp đích → như cũ', thu(() => {
    const X = lop(W(A)), Z = lop(W(C)), Y = lop(), x = hv(X);
    chuyenCu(x, Z, T1);
    const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n;
    const xem = (dich: number | null) => bg.tuDienTheoLo({ id: Z, ct: 'FT' }, [{ id: 1, student_id: x.sid, lop_dich_id: dich }]).get(1).caseMo.find((c: any) => c.id === x.cid).nguoiNhan;
    assert(xem(Y) === ten(A), `lớp chưa có GV: ${xem(Y)}`);
    assert(xem(null) === ten(C), `chưa chọn lớp: ${xem(null)}`);
    assert(xem(lop(W(B))) === ten(B), 'lớp có GV');
  }));

  check('32f-21 · Case Writing Task 1: lớp B chỉ có ô Writing chung → GV Writing nhận (không coi là lớp chưa có GV); A dạy Writing chung ở B → không giữ', thu(() => {
    const X = lop(W(A)), Y = lop([['writing', B]]), X2 = lop([['writing', A]]), x = hv(X), y = hv(X);
    chuyen(x, Y, T1);
    sang(x, B, 'Writing chung');
    chuyen(y, X2, T1);
    oA(y, 'A dạy Writing chung');
  }));

  check('32f-22 · Người trong phân công lớp B đã mất vai = lớp chưa có GV: giữ ở A, không trỏ người của lớp vừa rời', thu(() => {
    const X = lop(W(A)), Z = lop(W(C)), Y = lop(W(B)), x = hv(X);
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(B);
    chuyenCu(x, Z, T1);
    ghiKyCuoi(x);
    /* gợi ý người nhận không xét vai (có từ trước) — gọi thẳng bước chung */
    conn.prepare(`UPDATE enrollments SET class_id = ?, started_at = ? WHERE student_id = ? AND status = 'active'`).run(Y, T2, x.sid); xoaNho();
    own.ganChuCaseThieu({ studentIds: [x.sid], actorId: null, luc: NOW, ngay: T2 }); xoaNho();
    giuRong(x, 'GV mất vai', T2);
    assert(!chuong(x.cid, C), 'chuông C gỡ');
  }));

  check('32f-23 · Số câu: chuyển sang lớp chưa có GV và lượt quét không tăng theo số Case', thu(() => {
    const X = lop(W(A)), Z = lop(W(C)), Y = lop();
    const dem = (them: number) => {
      const x = hv(X);
      const them_ = Array.from({ length: them }, (_, i) => themCase(x.sid, `32f:${x.sid}:${i}`));
      chuyenCu(x, Z, T1);
      for (const v of [x, ...them_]) ghiKyCuoi({ ...x, ...v });
      let c0 = soCauSql();
      chuyen(x, Y, T2);
      const nChuyen = soCauSql() - c0;
      xoaNho(); c0 = soCauSql();
      own.banGiaoCaseCho();
      const nQuet = soCauSql() - c0;
      assert([x, ...them_].every((v) => giu(v.cid)?.loai === 'cho_chuyen' && giu(v.cid).nguoi_moi === null), 'mọi Case giữ ở A');
      return [nChuyen, nQuet];
    };
    dem(0);   // Đợt 70 (N569): HV thứ hai trở đi vào việc Admin đang mở, không phải theo số Case
    const mot = dem(0), bon = dem(3);
    console.log(`    (đo: chuyển 1 Case ${mot[0]} câu · 4 Case ${bon[0]} câu; lượt quét ${mot[1]} · ${bon[1]} câu)`);
    assert(bon[0] <= mot[0] && bon[1] <= mot[1], `tăng theo số Case: ${JSON.stringify([mot, bon])}`);
  }));
}
