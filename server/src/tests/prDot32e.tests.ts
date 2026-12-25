/**
 * ĐỢT 32e (N465, chủ SP duyệt 25/12 — `docs/superpowers/specs/2026-12-25-dot-32/ke-hoach.md` mục 32e): HV về lại lớp cũ lúc Case còn giữ ở GV cũ → Case Ở LẠI
 * GV cũ (bỏ dòng giữ / chờ nhận, gỡ chuông "Nhận Case" chưa đọc của GV lớp vừa rời), không bàn giao nhầm cho GV lớp đã rời.
 * Chạy ĐÚNG đường thật: `chuyenNgayCoHoanTac` + `raLenh` (một HV) · `chotCaLop` / `sauChuyenCuoiKhoa` (cả lớp) · `hoanTacChuyenNgay`.
 */
export async function runPrDot32eTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  if (!conn) return;
  console.log('\nĐợt 32e (N465) — HV về lại lớp cũ: Case ở đúng GV');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const own: any = await import('../cases/owner.ts');
  const cases: any = await import('../cases/cases.ts');
  const ss: any = await import('../cases/sosState.ts');
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const dao: any = await import('../platform/ghiDao.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { chayHenNgay } = await import('../db.ts');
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
  const T1 = '2026-11-23', T2 = '2026-11-25', BD = '2026-10-20';   // ngày sang lớp B · ngày về lớp A (cùng kỳ) · PA bắt đầu
  const HAN = d.hanKyGhiKetQua(BD, T1) as string;   // hạn kỳ cuối của A
  const NGAY_GOC = getConfig('demo_date');
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { ngay(T1); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  let so = 0;
  /** Lớp FT (hoặc lớp thường `kind`) có GV Writing `gv`. */
  const lop = (gv: number, kind = 'FT') => {
    const bat = kind === 'FT' ? '2026-09-07' : '2026-10-05';
    const id = (intake.createClass(P.admin, { code: `MB 32E-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat,
      startPeriodId: week.ensurePeriod(bat).id }) as any).id as number;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'writing', 0, '2026-09-01', 'active', ?)`).run(gv, id, NOW);
    return id;
  };
  type Hv = { sid: number; cid: number; pa: number; khoa: string };
  const themCase = (sid: number, khoa: string | null): { cid: number; pa: number } => {
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key)
      VALUES (?, ?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report', ?)`).run(sid, cyc, A, NOW, khoa).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at)
      VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?)`).run(cid, A, BD, HAN, NOW).lastInsertRowid);
    return { cid, pa };
  };
  /** HV đang học `lopId`, Case Writing của A có PA Tutor còn kỳ cuối. */
  const hv = (lopId: number, ma: string | null = null): Hv => {
    const ten = `Học viên Giả 32E ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-32E-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, lopId, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, '2026-10-05', 'active', ?)`)
      .run(sid, ma ? null : 'LT1', ma ?? 'FT', NOW);
    const khoa = `32e:${sid}`;
    return { sid, ...themCase(sid, khoa), khoa };
  };
  /** Head chuyển MỘT HV "Ngay hôm nay" (như POST /students/:id/transfer) → `dao`. */
  const chuyen = (x: Hv, den: number, n: string): number => {
    ngay(n);
    const enr = llt.lopHienTaiCua(x.sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: den, lyDo: 'Phép kiểm 32e', mucTieu: 6 })] }), (k: any) => k.daChuyen.includes(x.sid));
    assert(r.dao && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, `tiền đề: chuyển ngay — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  const giu = (cid: number) => get(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const cs = (cid: number) => get('SELECT owner_user_id u, dedup_key k, status FROM sos_cases WHERE id = ?', cid);
  /** Khoá chống trùng đúng của Case Writing theo lộ trình ĐANG học (lên lớp / học lại mở lộ trình mới). */
  const khoaNay = (sid: number) => d.caseDedupKey({ category: 'writing', studentId: sid, cycleId: get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id });
  const paCua = (id: number) => get('SELECT performer_user_id u, action_due h, status FROM case_interventions WHERE id = ?', id);
  const chuong = (cid: number, u: number) => get(`SELECT * FROM notifications WHERE user_id = ? AND dedup_key = ?`, u, `case_nhan:${cid}:${u}`);
  const doc = (cid: number, u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(NOW, chuong(cid, u).id);
  const ghiKyCuoi = (x: Hv) => {
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(x.pa);
    xoaNho(); ss.dongBoTrangThaiCase(x.cid); xoaNho();
  };
  const nhan = (u: number, cid: number) => { xoaNho(); nhanSvc.nhanCase(loadPrincipal(u), cid, { chon: 'tiep_tuc' }); xoaNho(); };
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid).map((it) => it.key as string); };
  /** Case ở hẳn A: chủ A, không dòng giữ, khoá chống trùng trả lại, PA + hạn nguyên. */
  const oA = (x: Hv, han: string, luc: string, khoa = x.khoa) => {
    const c = cs(x.cid), p = paCua(x.pa);
    assert(c.u === A && c.status !== 'done' && !giu(x.cid), `${luc}: Case phải ở A, hết giữ — ${JSON.stringify([c, giu(x.cid)])}`);
    assert(c.k === khoa, `${luc}: khoá chống trùng ${c.k} ≠ ${khoa}`);
    assert(p.u === A && p.h === han && p.status === 'started', `${luc}: PA / hạn đổi — ${JSON.stringify(p)}`);
  };
  /* So CẢ DB (kể cả chuông) trước / sau Hoàn tác. */
  const BO = new Set(['audit_logs', 'ghi_dao', 'moc_he_thong', 'demo_config']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
  const giongTruoc = (truoc: Map<string, string>, luc: string) => {
    const sau = chup();
    const khac = bang.filter((b) => truoc.get(b) !== sau.get(b));
    assert(!khac.length, `${luc}: còn khác ở ${khac.join(', ')}`);
  };
  const lui = (sid: number, dao: number, loai: 'students' | 'classes' = 'students') => { xoaNho(); htcn.hoanTacChuyenNgay(QL, sid, dao, loai); xoaNho(); };

  check('32e-1 · A → B → A lúc chờ chuyển (kỳ cuối chưa xong): Case ở A, hết dòng giữ, khoá về đúng, PA + hạn nguyên; A ghi kỳ cuối SAU khi về → vẫn ở A, B không có chuông / việc', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(X);
    chuyen(x, Y, T1);
    assert(giu(x.cid)?.loai === 'cho_chuyen' && giu(x.cid).nguoi_moi === B && cs(x.cid).k === null, `tiền đề: đang giữ — ${JSON.stringify(giu(x.cid))}`);
    chuyen(x, X, T2);
    oA(x, HAN, 'về lớp A');
    assert(cases.suaDuocCase(loadPrincipal(A), cases.loadCase(x.cid)), 'A sửa được Case');
    ghiKyCuoi(x);
    own.banGiaoCaseCho(); xoaNho();
    oA(x, d.addDaysIso(HAN, 14), 'A ghi kỳ cuối sau khi về');
    assert(!chuong(x.cid, B) && !viecCua(B, x.cid).length, `B còn việc: ${viecCua(B, x.cid)}`);
  }));

  for (const daDoc of [false, true]) {
    check(`32e-2 · A → B → A lúc chờ nhận (kỳ cuối xong TRƯỚC khi về), chuông "Nhận Case" của B ${daDoc ? 'đã đọc → giữ' : 'chưa đọc → gỡ'}: Case ở A, B hết việc Nhận Case`, thu(() => {
      const X = lop(A), Y = lop(B), x = hv(X);
      chuyen(x, Y, T1);
      ghiKyCuoi(x);
      const han = paCua(x.pa).h;
      assert(giu(x.cid)?.loai === 'cho_nhan' && chuong(x.cid, B) && viecCua(B, x.cid).includes(`nhan_case:${x.cid}`), `tiền đề: chờ B nhận — ${JSON.stringify(giu(x.cid))}`);
      if (daDoc) doc(x.cid, B);
      chuyen(x, X, T2);
      oA(x, han, 'về lớp A');
      assert(!!chuong(x.cid, B) === daDoc, `chuông của B: ${JSON.stringify(chuong(x.cid, B))}`);
      assert(!viecCua(B, x.cid).length, `B còn việc: ${viecCua(B, x.cid)}`);
      assert(!chuong(x.cid, A), 'A không nhận chuông Nhận Case của chính mình');
    }));
  }

  check('32e-3 · B đã Tiếp tục rồi HV về lớp A: Case của B bàn giao tiếp về A như chuyển thường (giữ ở B tới hết kỳ cuối của B, người nhận A)', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    nhan(B, x.cid);
    assert(cs(x.cid).u === B && !giu(x.cid), 'tiền đề: B đã nhận');
    chuyen(x, X, T2);
    const g = giu(x.cid);
    assert(cs(x.cid).u === B && g?.nguoi_cu === B && g.nguoi_moi === A && ['cho_chuyen', 'cho_nhan'].includes(g.loai), `bàn giao B → A: ${JSON.stringify(g)}`);
    if (g.loai === 'cho_chuyen') { ghiKyCuoi(x); own.banGiaoCaseCho(); xoaNho(); }
    nhan(A, x.cid);
    assert(cs(x.cid).u === A && paCua(x.pa).u === A && !giu(x.cid) && cs(x.cid).k === x.khoa, `A nhận lại: ${JSON.stringify([cs(x.cid), paCua(x.pa)])}`);
  }));

  for (const xong of [false, true]) {
    check(`32e-4 · A → B → C lúc ${xong ? 'chờ nhận' : 'chờ chuyển'}: người nhận là C, vẫn giữ ở A theo mốc đầu${xong ? '; chuông chưa đọc của B gỡ, C có chuông' : ''}`, thu(() => {
      const X = lop(A), Y = lop(B), Z = lop(C), x = hv(X);
      chuyen(x, Y, T1);
      if (xong) ghiKyCuoi(x);
      chuyen(x, Z, T2);
      const g = giu(x.cid);
      assert(cs(x.cid).u === A && g?.loai === (xong ? 'cho_nhan' : 'cho_chuyen') && g.nguoi_moi === C && g.nguoi_cu === A && g.ngay === T1, `người nhận C: ${JSON.stringify(g)}`);
      assert(!chuong(x.cid, B) && !!chuong(x.cid, C) === xong, `chuông B ${!!chuong(x.cid, B)} · C ${!!chuong(x.cid, C)}`);
      if (xong) nhan(C, x.cid);
      if (xong) assert(cs(x.cid).u === C && cs(x.cid).k === x.khoa, 'C nhận được');
    }));
  }

  check('32e-5 · Không có dòng giữ: HV đổi lớp mà GV Writing vẫn là A → không sinh dòng giữ, Case / khoá / PA nguyên (như cũ)', thu(() => {
    const X = lop(A), X2 = lop(A), x = hv(X);
    chuyen(x, X2, T1);
    oA(x, HAN, 'sang lớp khác cùng GV');
  }));

  check('32e-6 · Dòng `cho_khep` không đụng: HV về lớp của A → Case vẫn chờ khép ở A', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(Y);
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1, khep: 'moved_to_normal' }], null);
    const truoc = giu(x.cid);
    chuyen(x, X, T2);
    assert(JSON.stringify(giu(x.cid)) === JSON.stringify(truoc), `dòng chờ khép đổi: ${JSON.stringify([truoc, giu(x.cid)])}`);
  }));

  for (const luc of ['chờ chuyển', 'chờ nhận'] as const) for (const den of ['A', 'C'] as const) {
    check(`32e-7 · Hoàn tác từng lần chuyển A → B → ${den} lúc ${luc}: cả DB (dòng giữ, chuông, khoá, PA) về y như trước mỗi lần`, thu(() => {
      const X = lop(A), Y = lop(B), Z = lop(C), x = hv(X);
      const goc = chup();
      const dao1 = chuyen(x, Y, T1);
      if (luc === 'chờ nhận') ghiKyCuoi(x);
      const giua = chup();
      const dao2 = chuyen(x, den === 'A' ? X : Z, T2);
      lui(x.sid, dao2);
      giongTruoc(giua, 'Hoàn tác lần 2');
      if (luc === 'chờ nhận') return;   // A đã ghi kỳ cuối sau lần 1 → lần 1 không còn đảo được (luật cũ)
      lui(x.sid, dao1);
      giongTruoc(goc, 'Hoàn tác lần 1');
    }));
  }

  check('32e-8 · Hoàn tác lần về lớp A vẫn được khi HV KHÁC vừa chuyển sau đó (dòng giữ mới dùng lại id cũ): Case lại chờ B nhận, chuông B về', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(X), y = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    const truoc = giu(x.cid);
    const dao2 = chuyen(x, X, T2);
    chuyen(y, Y, T2);
    lui(x.sid, dao2);
    const g = giu(x.cid);
    assert(g?.loai === 'cho_nhan' && g.nguoi_moi === B && g.ngay === truoc.ngay && g.han_cu === truoc.han_cu && g.han_moi === truoc.han_moi && chuong(x.cid, B), `trả dòng giữ + chuông: ${JSON.stringify(g)}`);
    assert(giu(y.cid)?.nguoi_moi === B, 'dòng giữ của HV kia còn nguyên');
  }));

  check('32e-9 · Đọc dòng giữ một câu cho cả lần chuyển: về lớp A với 1 Case và 4 Case đang giữ tốn cùng số câu', thu(() => {
    const X = lop(A), Y = lop(B);
    const dem = (them: number) => {
      const x = hv(X);
      for (let i = 0; i < them; i++) themCase(x.sid, `32e:${x.sid}:${i}`);
      chuyen(x, Y, T1);
      const c0 = soCauSql();
      chuyen(x, X, T2);
      const n = soCauSql() - c0;
      assert(!all(`SELECT 1 FROM viec_han_lan h JOIN sos_cases c ON c.id = h.viec_id WHERE c.student_id = ? AND h.loai LIKE 'cho_%'`, x.sid).length, 'mọi Case hết giữ');
      return n;
    };
    const [mot, bon] = [dem(0), dem(3)];
    console.log(`    (đo: về lớp cũ 1 Case ${mot} câu · 4 Case ${bon} câu)`);
    assert(bon <= mot, `4 Case ${bon} câu > 1 Case ${mot} câu`);
  }));

  check('32e-13 · Học tiếp đổi lớp (`chayCoChup`) A → B → A lúc chờ nhận: đảo bản chụp → cả DB y như trước', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(X);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    ngay(T2);
    const enr = llt.lopHienTaiCua(x.sid), { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(X, enr.class_id), T2, llt.tuCuoiKhoaCua(enr, T2, undefined));
    const truoc = chup();
    const { g } = dao.chayCoChup(conn, htcn.dongDaoChuyenNgay(x.sid, [Y, X]), () => { lenh.raLenh(QL, { lopNguonId: Y, boiCanh, tuanChung: T2,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: X, lyDo: 'Phép kiểm 32e', mucTieu: 6 })] }); chayHenNgay(); });
    const id = dao.luuGhiDao(conn, { loai: '32e', bang: 'students', id: x.sid, nguoi: QL.userId, ghi: g });
    assert(!giu(x.cid) && !chuong(x.cid, B), 'tiền đề: về A');
    xoaNho();
    dao.daoLai(conn, get('SELECT * FROM ghi_dao WHERE id = ?', id), QL.userId);
    xoaNho();
    giongTruoc(truoc, 'đảo bản chụp');
  }));

  check('32e-14 · Duyệt đề xuất chuyển lớp về A lúc chờ nhận → Case ở A; Huỷ quyết định → Case lại chờ B nhận, đúng dòng giữ và chuông', thu(() => {
    const X = lop(A), Y = lop(B), x = hv(X);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-09-01', 'active', ?)`).run(B, Y, NOW);
    chuyen(x, Y, T1);
    ghiKyCuoi(x);
    ngay(T2);
    const { id } = lenh.guiDeXuatChuyenLop(loadPrincipal(B), x.sid, { toClassId: X, tuan: T2, lyDo: 'Phép kiểm 32e' });
    xoaNho();
    const [truoc, han] = [JSON.stringify([giu(x.cid), cs(x.cid), paCua(x.pa), chuong(x.cid, B)]), paCua(x.pa).h];
    yc.duyetYeuCau(QL, id, { duLieu: { lopDichId: X, tuan: T2, lyDo: 'Phép kiểm 32e' } });
    xoaNho();
    oA(x, han, 'duyệt về lớp A');
    assert(!chuong(x.cid, B), 'chuông chưa đọc của B gỡ');
    yc.huyQuyetDinh(QL, id);
    xoaNho();
    const sau = JSON.stringify([giu(x.cid), cs(x.cid), paCua(x.pa), chuong(x.cid, B)]);
    assert(sau === truoc, `Huỷ quyết định: ${truoc} → ${sau}`);
  }));

  /* ——— Cả lớp (Lên lớp / Học lại, `cuoiKhoa.ts`): HV đã đổi ghi danh + lộ trình như lệnh thi hành. */
  const sangKhoa = (x: Hv, tu: number, den: number, n: string) => {
    ngay(n);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(n, x.sid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(x.sid, den, n, NOW);
    const cu = get(`SELECT id, seq FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(cu.id);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, ?, NULL, 'BE', ?, 'active', ?)`).run(x.sid, cu.seq + 1, n, NOW);
    xoaNho();
    cuoiKhoa.sauChuyenCuoiKhoa(QL, [{ sid: x.sid, fromClassId: tu, toClassId: den, toFt: false, ngay: n, huong: 'hoc_lai' }]);
    xoaNho();
  };
  for (const xong of [false, true]) {
    check(`32e-10 · Cả lớp (cuoiKhoa) lúc ${xong ? 'chờ nhận' : 'chờ chuyển'}: A → B → A Case ở A; A → B → C người nhận là C, không giữ B`, thu(() => {
      const X = lop(A, 'BE'), Y = lop(B, 'BE'), Z = lop(C, 'BE');
      const x = hv(X, 'BE'), y = hv(X, 'BE');
      for (const v of [x, y]) { sangKhoa(v, X, Y, T1); if (xong) ghiKyCuoi(v); }
      assert(giu(x.cid)?.loai === (xong ? 'cho_nhan' : 'cho_chuyen') && !!chuong(x.cid, B) === xong, `tiền đề: ${JSON.stringify(giu(x.cid))}`);
      const han = paCua(x.pa).h;
      sangKhoa(x, Y, X, T2);
      oA(x, han, 'cả lớp về A', khoaNay(x.sid));
      assert(!chuong(x.cid, B), 'chuông chưa đọc của B gỡ');
      sangKhoa(y, Y, Z, T2);
      if (!xong) ghiKyCuoi(y);
      const g = giu(y.cid);
      assert(cs(y.cid).u === A && g?.loai === 'cho_nhan' && g.nguoi_moi === C && g.ngay === T1 && !chuong(y.cid, B) && chuong(y.cid, C), `người nhận C: ${JSON.stringify(g)}`);
      nhan(C, y.cid);
      assert(cs(y.cid).u === C && cs(y.cid).k === khoaNay(y.sid), `C nhận: ${JSON.stringify(cs(y.cid))} ≠ ${khoaNay(y.sid)}`);
    }));
  }

  check('32e-11 · Cả lớp A → B → C mà lần đầu Head chọn tay B (chuyển từng HV): sau khi lên lớp C, người nhận là C', thu(() => {
    const X = lop(A, 'BE'), Y = lop(B, 'BE'), Z = lop(C, 'BE'), x = hv(X, 'BE');
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T1, nguoiMoi: B }], null);
    sangKhoa(x, Y, Z, T2);
    assert(giu(x.cid)?.loai === 'cho_chuyen' && giu(x.cid).nguoi_moi === C && giu(x.cid).nguoi_cu === A, `người nhận: ${JSON.stringify(giu(x.cid))}`);
  }));

  check('32e-12 · Chốt cả lớp "Ngay hôm nay" (`chotCaLop`) A → B → A: Case ở A; Hoàn tác từng lần → cả DB y như trước', thu(() => {
    const X = lop(A, 'BE'), Y = lop(B, 'BE'), x = hv(X, 'BE');
    hv(X, 'BE'); hv(Y, 'BE');   // lớp còn HV khác, không tự kết thúc
    const chot = (tu: number, den: number, n: string): number => {
      ngay(n);
      const r = htcn.chotCaLop(QL, tu, { tuanChung: null, dongs: [{ studentId: x.sid, huong: 'hoc_lai', toClassId: den, tuan: n, lyDo: 'Phép kiểm 32e' }] });
      assert(r.dao && r.daChuyen.includes(x.sid), `tiền đề: chốt — ${JSON.stringify(r).slice(0, 300)}`);
      xoaNho();
      return r.dao;
    };
    const goc = chup();
    const dao1 = chot(X, Y, T1);
    assert(giu(x.cid)?.nguoi_cu === A, `tiền đề: giữ ở A — ${JSON.stringify(giu(x.cid))}`);
    const giua = chup();
    const dao2 = chot(Y, X, T2);
    assert(cs(x.cid).u === A && !giu(x.cid) && cs(x.cid).k === khoaNay(x.sid), `về A: ${JSON.stringify([cs(x.cid), giu(x.cid)])}`);
    lui(Y, dao2, 'classes');
    giongTruoc(giua, 'Hoàn tác lần 2');
    lui(X, dao1, 'classes');
    giongTruoc(goc, 'Hoàn tác lần 1');
  }));
}
