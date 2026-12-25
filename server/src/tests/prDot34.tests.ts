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
  const chuyen = (x: Hv, den: number, n: string): number => {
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
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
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
    assert(cs(x.cid)?.status !== 'done' && cs(x.cid).u === A && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, 'tiền đề: Case về, HV ở lớp mới');
  };
  for (const xongKy of [false, true]) {
    const luc = xongKy ? 'đang chờ GV lớp trước nhận' : 'GV cũ còn kỳ cuối';
    check(`d34-3 · HV nghỉ rồi vào lớp có GV khác, ${luc}: Case mời GV lớp đang học, không mời GV lớp trước`, thu(() => {
      const Y = lop(W(B)), Z = lop(W(C)), x = hv(lop(W(A)));
      chuyen(x, Y, T1);
      if (xongKy) { ghiKyCuoi(x); choNhan(x, B, 'tiền đề'); } else assert(giu(x.cid).nguoi_moi === B, 'tiền đề: hẹn B');
      nghiRoiVao(x, Z, T2);
      if (!xongKy) ghiKyCuoi(x);
      quet();
      choNhan(x, C, 'vào lớp C');
      assert(!chuong(x.cid, B), 'chuông Nhận Case của GV lớp trước còn');
    }));
    check(`d34-4 · HV nghỉ rồi vào lớp GV cũ dạy, ${luc}: Case ở hẳn GV cũ`, thu(() => {
      const Y = lop(W(B)), X2 = lop(W(A)), x = hv(lop(W(A)));
      chuyen(x, Y, T1);
      if (xongKy) { ghiKyCuoi(x); choNhan(x, B, 'tiền đề'); }
      nghiRoiVao(x, X2, T2);
      quet();
      oA(x, 'về lớp GV cũ');
      assert(!chuong(x.cid, B), 'chuông Nhận Case của GV lớp trước còn');
    }));
  }

  // ---------------------------------------------------------------- ý 3 · người nhận nghỉ / mất vai lúc Case chờ nhận
  const CP = get(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).code as string;
  const NGHI: [string, (u: number) => void, (u: number) => void][] = [
    ['mất vai ở chi nhánh', (u) => voiXacNhan(() => accounts.setRoles(P.admin, u, [{ role: 'teacher', branches: [CP] }])), (u) => voiXacNhan(() => accounts.setRoles(P.admin, u, [{ role: 'teacher', branches: ['MB'] }]))],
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
  }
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
}
