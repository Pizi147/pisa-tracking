/**
 * ĐỢT 43b-1 (`docs/superpowers/specs/2026-12-26-sau-v75/43b-chuyen-lop.md` mục 4; 43b thay N140 ở chuyển lớp, đổi GV): Case, PA sang GV mới ĐÚNG NGÀY, không chờ GV cũ ghi kỳ
 * cuối, không phải bấm Tiếp tục / Dừng hẳn. GV nghỉ, mất vai và 26 Case đang treo giữ luật cũ (N140, N219, N325).
 * Chạy đúng đường thật: `chuyenNgayCoHoanTac` + `raLenh` · `chotCaLop` · `luuPhanCong` · `hoanTacChuyenNgay` · `quetLenhDenHan`.
 */
export async function runPrDot43bTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  if (!conn) return;
  console.log('\nĐợt 43b — Case sang GV mới đúng ngày');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const own: any = await import('../cases/owner.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const cases: any = await import('../cases/cases.ts');
  const ss: any = await import('../cases/sosState.ts');
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const pcg: any = await import('../classes/phanCongGv.ts');
  const soNv: any = await import('../phanTich/soNghiaVu.ts');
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
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const NOW = new Date().toISOString();
  const T1 = '2026-11-23', T2 = '2026-11-25', BD = '2026-10-20';
  const HAN = d.hanKyGhiKetQua(BD, T1) as string;   // hạn kỳ của A
  const NGAY_GOC = getConfig('demo_date');
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { ngay(T1); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  let so = 0;
  type O = [skill: string | null, gv: number];   // null = GVCN · 'W' = ô Writing của lớp (FT: Task 1)
  const oW = (id: number, s: string | null) => (s !== 'W' ? s : get('SELECT kind k FROM classes WHERE id = ?', id).k === 'FT' ? 'writing1' : 'writing');
  const lop = (o: O[] = [], kind = 'FT') => {
    const bat = kind === 'FT' ? '2026-09-07' : '2026-10-05';
    const id = (intake.createClass(P.admin, { code: `MB 43B-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat,
      startPeriodId: week.ensurePeriod(bat).id }) as any).id as number;
    for (const [s, gv] of o) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-09-01', 'active', ?)`)
      .run(gv, id, oW(id, s), s ? 0 : 1, NOW);
    return id;
  };
  const W = (gv: number): O[] => [['W', gv]];
  const themPa = (cid: number, u: number, kind = 'tutor') => Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at)
    VALUES (?, ?, ?, 'started', ?, ?, ?, ?)`).run(cid, kind, kind === 'tutor' ? 'Học Tutor' : 'Bổ trợ', u, BD, HAN, NOW).lastInsertRowid);
  type Hv = { sid: number; cid: number; pa: number; khoa: string };
  const themCase = (sid: number, khoa: string | null, cat: string, chu = A): { cid: number; pa: number } => {
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key)
      VALUES (?, ?, ?, ?, ?, 'in_progress', ?, 'teacher_report', ?)`).run(sid, cyc, cat, cat, chu, NOW, khoa).lastInsertRowid);
    return { cid, pa: themPa(cid, chu) };
  };
  const hvTron = (lopId: number, ma?: string) => {
    const t1 = `Học viên Giả 43B ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-43B-${so}`, t1, util.normalizeName(t1), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, lopId, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 6, '2026-10-05', 'active', ?)`)
      .run(sid, ma ? null : 'LT1', ma ?? 'FT', NOW);
    return sid;
  };
  /** HV đang học `lopId`, một Case Writing của A có PA Tutor hạn `HAN` chưa ghi. */
  const hv = (lopId: number, ma?: string): Hv => {
    const sid = hvTron(lopId, ma), khoa = `43b:${sid}`;
    return { sid, ...themCase(sid, khoa, ma ? 'writing' : 'writing1'), khoa };
  };
  /** Head chuyển MỘT HV "Ngay hôm nay" → `dao`. `banGiao` = ô Tạo bàn giao. */
  const chuyen = (x: { sid: number }, den: number, n: string, banGiao = true): number => {
    ngay(n);
    const enr = llt.lopHienTaiCua(x.sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: x.sid, huong, toClassId: den, lyDo: 'Phép kiểm 43b', mucTieu: 6, banGiao })] }), (k: any) => k.daChuyen.includes(x.sid));
    assert(r.dao && get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c === den, `tiền đề: chuyển ngay — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
    return r.dao;
  };
  const lui = (id: number, dao: number, loai: 'students' | 'classes' = 'students') => { xoaNho(); htcn.hoanTacChuyenNgay(QL, id, dao, loai); xoaNho(); };

  const giuDs = (cid: number) => all(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const giu = (cid: number) => giuDs(cid)[0];
  const cs = (cid: number) => get('SELECT owner_user_id u, dedup_key k, status FROM sos_cases WHERE id = ?', cid);
  const paCua = (id: number) => get('SELECT performer_user_id u, action_due h, status FROM case_interventions WHERE id = ?', id);
  const lanChuyen = (cid: number) => all(`SELECT loai, viec_id, han_cu, han_moi, nguoi_cu, ngay FROM viec_han_lan WHERE loai LIKE 'chuyen_lop:%'
    AND (viec_id = ?1 OR viec_id IN (SELECT id FROM case_interventions WHERE case_id = ?1)) ORDER BY id`, cid);
  const doiChu = (cid: number) => all(`SELECT old_value cu, new_value moi, actor_user_id boi FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id`, cid);

  /* ——— Việc 1 */
  check('43b-1a · giaoCaseLo: cả lô về B, PA Bổ trợ ở lại A, mỗi Case một dòng lịch sử + một mốc; Case vừa đổi tay sang C giữ C; số câu không theo số Case', thu(() => {
    const X = lop(W(A));
    const mot = () => { const x = hv(X); return { ...x, bt: themPa(x.cid, A, 'bo_tro') }; };
    const ds = [mot(), mot(), mot()];
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(C, ds[2].cid);
    const kq = hcl.giaoCaseLo(ds.map((x) => ({ caseId: x.cid, cu: A, moi: B })), QL.userId, NOW);
    assert(JSON.stringify([...kq].sort((a, b) => a - b)) === JSON.stringify([ds[0].cid, ds[1].cid]), `Case đổi được: ${JSON.stringify(kq)}`);
    for (const x of ds.slice(0, 2)) {
      assert(cs(x.cid).u === B && paCua(x.pa).u === B && paCua(x.bt).u === A, `Case, PA Tutor về B, Bổ trợ ở A: ${JSON.stringify([cs(x.cid), paCua(x.pa), paCua(x.bt)])}`);
      assert(JSON.stringify(doiChu(x.cid)) === JSON.stringify([{ cu: String(A), moi: String(B), boi: QL.userId }]), `lịch sử chủ: ${JSON.stringify(doiChu(x.cid))}`);
      const moc = lanChuyen(x.cid).filter((r) => r.loai === 'chuyen_lop:moc');
      assert(moc.length === 1 && moc[0].nguoi_cu === A && moc[0].ngay === T1, `mốc: ${JSON.stringify(moc)}`);
      const ls = all(`SELECT new_value v FROM sos_case_history WHERE case_id = ? AND field = 'pa_performer'`, x.cid);
      assert(ls.length === 1 && ls[0].v.startsWith(`${ten(A)} → ${ten(B)}`), `lịch sử PA: ${JSON.stringify(ls)}`);
    }
    assert(cs(ds[2].cid).u === C && paCua(ds[2].pa).u === A && !doiChu(ds[2].cid).length && !lanChuyen(ds[2].cid).length, 'Case đã sang C: không đụng');
    const dem = (n: number) => {
      const v = Array.from({ length: n }, () => hv(X)), c0 = soCauSql();
      hcl.giaoCaseLo(v.map((x) => ({ caseId: x.cid, cu: A, moi: B })), QL.userId, NOW);
      return soCauSql() - c0;
    };
    const [m, b] = [dem(1), dem(4)];
    console.log(`    (đo: giaoCaseLo 1 Case ${m} câu · 4 Case ${b} câu)`);
    assert(m === b, `số câu theo số Case: ${m} → ${b}`);
  }));

  check('43b-1b · giaoChuCase giữ nguyên cách dùng cũ', thu(() => {
    const X = lop(W(A)), x = hv(X);
    assert(hcl.giaoChuCase(x.cid, C, B, null, NOW) === false && cs(x.cid).u === A, 'chủ khác → false, không ghi');
    assert(hcl.giaoChuCase(x.cid, A, B, null, NOW) === true && cs(x.cid).u === B, 'đúng chủ → đổi');
  }));
  void own; void cases; void ss; void nhanSvc; void pcg; void soNv; void myWork; void loadPrincipal; void T2; void giu; void chuyen; void lui;
}
