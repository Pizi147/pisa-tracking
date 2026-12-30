/**
 * N219 A2 (chủ SP 13/12 duyệt khuôn — `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md` mục 1): Case / PA theo NƠI PHÁT SINH.
 * Bỏ các đường tự đổi chủ / người làm khi em chuyển lớp (N217): (1) `lopChuCase` · (3) `banGiaoPaQuyChe` · (4) Kết quả PA kỳ chưa tới hạn về GVBM lớp hiện tại;
 * (5) N140 chỉ thả khi GV cũ đã làm xong kỳ cuối. Quyền đi cùng việc: người giữ Case làm được Case dù em đã rời lớp / lớp đã kết thúc; mất vai thì không.
 */
export async function runPrN219A2Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN219 A2 — Case / PA theo nơi phát sinh');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const own: any = await import('../cases/owner.ts');
  const cases: any = await import('../cases/cases.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const { nguoiGiuKetQua } = await import('../cases/giuKetQua.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
    startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
  const X = lop('MB N219A2-1'), Y = lop('MB N219A2-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23';   // ngày em chuyển X → Y (thứ Hai)
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const pc = (u: number, l: number, skill: string | null, tu = '2026-09-01') => Number(conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?, 'active', ?)`,
  ).run(u, l, skill, skill ? 0 : 1, tu, NOW).lastInsertRowid);
  const ketThucPc = (id: number, ngay: string) => conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE id = ?`).run(ngay, id);
  const matVai = (u: number) => conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u);
  let so = 0;
  /** Em học X; `daChuyen` → tới `T` rồi sang Y (ghi danh đã đổi). */
  const em = (daChuyen = true) => {
    const ten = `Thử N219A2 ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N219A2-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?,?, '2026-09-07', ?, ?)`)
      .run(sid, X, daChuyen ? 'transferred' : 'active', daChuyen ? T : null, NOW);
    if (daChuyen) conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, Y, T, NOW);
    return sid;
  };
  /** Case Writing chủ `chu` + PA Tutor đang chạy (người làm `nguoi`, hạn `han`). */
  const caseMoi = (sid: number, o: { chu: number; han: string; nguoi?: number; bd?: string; preset?: boolean; moTa?: boolean }) => {
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, han_xac_nhan) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report', ?)`)
      .run(sid, o.chu, NOW, o.moTa === false ? '2026-11-14' : null).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, preset, confirmed_at, created_at)
        VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?, ?, ?)`)
      .run(cid, o.nguoi ?? o.chu, o.bd ?? '2026-10-20', o.han, o.preset ? 1 : 0, o.preset ? NOW : null, NOW).lastInsertRowid);
    return { cid, pa };
  };
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid); };
  const p = (u: number) => { xoaNho(); return loadPrincipal(u); };

  check('Đường 1 · Case / PA sinh SAU ngày chuyển từ lượt lớp cũ → người giữ phần đó ở LỚP CŨ lúc em rời lớp (không GV lớp mới); lớp cũ không còn ai → lớp đang học', thu('2026-12-02', () => {
    const aX = pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const chu = () => { xoaNho(); return own.suggestCaseOwner({ classId: X, category: 'writing', studentId: sid }); };
    assert(chu() === A, `lượt lớp X → A (GV Writing X lúc em rời), không B lớp mới: ${chu()}`);
    ketThucPc(aX, '2026-11-30');   // lớp X kết thúc sau ngày em rời — A vẫn giữ phần Writing lúc em rời
    assert(chu() === A, `X kết thúc sau ngày rời → vẫn A: ${chu()}`);
    assert(own.suggestCaseOwner({ classId: X, category: 'writing', studentId: em(false) }) === null, 'em còn học X, X đã hết phân công → không ai (như cũ)');
    matVai(A);   // A mất vai → lớp X không còn ai → lớp đang học
    assert(chu() === B, `A mất vai → B lớp đang học: ${chu()}`);
  }));

  check('Đường 1 · GV Writing X đổi TRƯỚC ngày em rời → người giữ lúc em rời (C), không người cũ (A) hay GV lớp mới (B)', thu('2026-12-02', () => {
    ketThucPc(pc(A, X, 'writing'), '2026-11-01'); pc(C, X, 'writing', '2026-11-02'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    xoaNho();
    assert(own.suggestCaseOwner({ classId: X, category: 'writing', studentId: sid }) === C, 'người giữ lúc rời = C');
  }));

  check('Đường 3 · Chuyển lớp FT → FT: PA quy chế KHÔNG đổi người làm (bỏ `banGiaoPaQuyChe`) — PA đi theo chủ lúc bàn giao Case', thu(T, () => {
    pc(A, X, 'writing'); pc(A, Y, 'writing');   // A dạy Writing cả hai lớp → Case không giữ / không bàn giao
    const sid = em(false);
    const x = caseMoi(sid, { chu: A, nguoi: C, han: '2026-12-01', preset: true, moTa: true });
    xoaNho(); llt.apDungMotDong(P.admin, { sid, toClassId: Y, ngay: T, boiCanh: 'giua-khoa' }); xoaNho();
    assert(get('SELECT class_id c FROM enrollments WHERE student_id = ? AND status = ?', sid, 'active').c === Y, 'em đã sang Y');
    assert(get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', x.pa).u === C, 'PA quy chế đổi người khi chuyển lớp');
    assert(!get(`SELECT 1 x FROM sos_case_history WHERE case_id = ? AND field = 'pa_performer'`, x.cid), 'có lịch sử bàn giao PA');
  }));

  check('Đường 4 · Kết quả PA kỳ CHƯA tới hạn (Case không giữ, em đã sang Y) → chủ Case (A), không GVBM lớp hiện tại (B); A có việc ở Công việc', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const x = caseMoi(sid, { chu: A, bd: '2026-11-25', han: '2026-12-04', moTa: true });   // kỳ trong cửa sổ Công việc, chưa quá hạn
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    xoaNho();
    const giu = nguoiGiuKetQua([{ id: x.pa, topic: 'writing', nhomBoTro: null, classId: Y, ownerUserId: A, pa: iv, studentId: sid }], '2026-12-02').get(x.pa);
    assert(giu === A, `người giữ kỳ chưa tới hạn = chủ Case A: ${giu}`);
    assert(viecCua(A, x.cid).some((it) => it.key === `action:${x.pa}` && it.mine), 'A không có việc Kết quả PA');
    assert(!viecCua(B, x.cid).some((it) => it.mine), 'B có việc của Case A');
  }));

  /* N556 (chủ SP 30/12 "Người đang giữ"): việc quá hạn ở nguyên người giữ nó ngày hạn, không nhảy sang GV dạy môn. */
  const giuPa = (x: { pa: number }, sid: number, chu: number, lopNay: number, ngay: string) => {
    xoaNho();
    return nguoiGiuKetQua([{ id: x.pa, topic: 'writing', nhomBoTro: null, classId: lopNay, ownerUserId: chu, pa: get('SELECT * FROM case_interventions WHERE id = ?', x.pa), studentId: sid }], ngay).get(x.pa);
  };
  check('N556 · chủ Case (C) không phải GV dạy môn (A): qua hạn một ngày việc vẫn của C, A không tự dưng có việc', thu('2026-12-04', () => {
    pc(A, X, 'writing');
    const sid = em(false), x = caseMoi(sid, { chu: C, bd: '2026-11-05', han: '2026-12-03', moTa: true });
    const [n0, n1] = ['2026-12-03', '2026-12-04'].map((d) => giuPa(x, sid, C, X, d));
    assert(n0 === C && n1 === C, `ngày hạn ${n0} · hôm sau ${n1}`);
    const cua = (u: number) => viecCua(u, x.cid).find((it) => it.key === `action:${x.pa}` && it.mine);
    assert(cua(C)?.urgency === 'overdue', 'C không có việc quá hạn');
    assert(!cua(A), 'A có việc của C');
    assert(ma(() => cases.kiemQuyenPa(p(C), get('SELECT * FROM case_interventions WHERE id = ?', x.pa), cases.loadCase(x.cid))) === 200, 'C không ghi được');
  }));

  check('N556 · Case đổi chủ SAU hạn (có mốc chuyển): kỳ quá hạn vẫn của người cũ (N83), người cũ mất vai → chủ nay; Head đổi tay (không mốc) → người được giao', thu('2026-12-04', () => {
    pc(C, X, 'writing');
    const sid = em(false), x = caseMoi(sid, { chu: B, bd: '2026-11-05', han: '2026-12-01', moTa: true });
    assert(giuPa(x, sid, B, X, '2026-12-04') === B, 'đổi tay: người được giao giữ');
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_moi, mac_dinh, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, '2026-12-02', 0, ?, ?, '2026-12-02')`).run(x.cid, NOW, A);
    assert(giuPa(x, sid, B, X, '2026-12-04') === A, 'có mốc sau hạn: người cũ giữ');
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run('2026-12-02', x.pa);
    assert(giuPa(x, sid, B, X, '2026-12-04') === B, 'hạn đúng ngày chuyển: người mới giữ');
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run('2026-12-01', x.pa);
    matVai(A);
    assert(giuPa(x, sid, B, X, '2026-12-04') === B, 'người cũ mất vai → chủ nay');
  }));

  check('Quyền theo việc · chủ Case làm được Case khi em đã rời lớp và lớp cũ kết thúc > 30 ngày (sửa, hoàn thành, Kết quả PA); mất vai thì không', thu('2027-01-11', () => {
    ketThucPc(pc(A, X, 'writing'), '2026-11-30'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const x = caseMoi(sid, { chu: A, bd: '2026-12-28', han: '2027-01-19', moTa: true });
    const c = () => { xoaNho(); return cases.loadCase(x.cid); };
    assert(cases.suaDuocCase(p(A), c()) === true, 'A (chủ) không sửa được Case');
    assert(cases.canCloseCase(p(A), c()) === true, 'A (chủ) không hoàn thành được Case');
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    assert(ma(() => cases.kiemQuyenPa(p(A), iv, c())) === 200, 'A (chủ) không ghi được Kết quả PA');
    assert(ma(() => cases.caseDetail(p(A), x.cid)) === 200, 'A (chủ) không mở được Case');
    assert(cases.suaDuocCase(p(C), c()) === false, 'GV không liên quan sửa được Case');
    matVai(A);
    assert(cases.suaDuocCase(p(A), c()) === false && cases.canCloseCase(p(A), c()) === false, 'A mất vai vẫn làm được Case');
    /* PTA rà #2907 (4): chỉ còn quyền tạm (Người dạy Bổ trợ của em, GV lớp cũ chỉ xem) → vẫn không sửa / chốt Case */
    const tam = { ...p(A), boTro: [{ studentId: sid, classId: X }], xemTam: [{ classId: X, tu: '2026-01-01', den: '2027-12-31', doiId: 0 }] };
    assert(cases.suaDuocCase(tam, c()) === false && cases.canCloseCase(tam, c()) === false, 'quyền tạm mở sửa Case');
    /* Ghi Kết quả PA khi mất vai: đổi vai thật (`accounts.ts` luuVai) chuyển Case / PA cho người khác trước (xemTruocChuyen) — ở đây chỉ kiểm lớp quyền. */
  }));

  check('Đường 5 (hồi quy Case 237) · Case treo từ trước 43b, chưa mô tả + PA còn kỳ quá hạn: GIỮ ở GV cũ; qua ngày cuối kỳ cuối mà chưa ghi → vẫn giữ, không thả', thu('2026-11-23', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const x = caseMoi(sid, { chu: A, han: '2026-11-17', moTa: false });
    xoaNho(); own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T }], null, NOW); xoaNho();   // 43b: chuyển lớp mới thì sang thẳng; đây là Case treo từ trước
    const giu = () => get(`SELECT loai, nguoi_cu FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, x.cid);
    assert(giu()?.loai === 'cho_chuyen' && giu()?.nguoi_cu === A, `giữ ở A: ${JSON.stringify(giu())}`);
    setConfig('demo_date', '2026-12-09'); xoaNho();
    hcl.banGiaoCaseCho([x.cid]); xoaNho();
    assert(giu()?.loai === 'cho_chuyen' && get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', x.cid).u === A, `chưa ghi mà thả: ${JSON.stringify(giu())}`);
  }));

  /* ---------------------------------------------------------------- N219 A5: sửa sau rà #2907 (A2) */
  check('Rà A2 (1) · chủ Case NGHỈ (mất mọi vai), Case không giữ → Kết quả PA về GVBM lớp hiện tại (B), không người đã nghỉ (A)', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const x = caseMoi(sid, { chu: A, bd: '2026-11-25', han: '2026-12-04', moTa: true });
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    matVai(A); xoaNho();
    const giu = nguoiGiuKetQua([{ id: x.pa, topic: 'writing', nhomBoTro: null, classId: Y, ownerUserId: A, pa: iv, studentId: sid }], '2026-12-02').get(x.pa);
    assert(giu === B, `chủ nghỉ → GVBM lớp hiện tại B: ${giu}`);
  }));

  check('Rà A2 (2) · Case đang GIỮ, GV cũ còn vai nhưng vai không có sos.edit → MỘT điều kiện: Head làm thay (giuMatVai) ⇔ GV cũ không sửa được ⇔ không chờ GV cũ (cu_con_lam)', thu('2026-11-23', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    const x = caseMoi(sid, { chu: A, han: '2026-11-17', moTa: false });
    xoaNho(); own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T }], null, NOW); xoaNho();   // 43b: chuyển lớp mới thì sang thẳng; đây là Case treo từ trước
    const c = () => { xoaNho(); return cases.loadCase(x.cid); };
    assert(!hcl.giuMatVai().has(x.cid) && cases.suaDuocCase(p(A), c()) === true, 'A còn vai GV: phải tự làm');
    conn.prepare(`UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE key = 'consultant') WHERE user_id = ?`).run(A);
    xoaNho();
    const matLam = hcl.giuMatVai().has(x.cid);
    assert(matLam && cases.suaDuocCase(p(A), c()) === false, `vai không sos.edit: Head làm thay ${matLam}, A sửa ${cases.suaDuocCase(p(A), c())}`);
    const conLam = get(`SELECT ${hcl.GIU_CON_LAM_SQL('?1', '?2')} AS v`, A, MB).v;
    assert(conLam === 0, 'GIU_CON_LAM_SQL coi vai TVV là còn làm Case');
  }));

  check('Rà A2 (3) · chốt Case (C02): GV dạy lớp TRƯỚC khi em vào (phân công kết thúc trước ngày ghi danh) không đóng được Case', thu('2026-12-02', () => {
    ketThucPc(pc(C, X, 'writing', '2026-08-01'), '2026-09-01');   // dạy X trước khi em vào (07/09)
    pc(A, X, 'writing');
    const sid = em(false);
    const x = caseMoi(sid, { chu: C, han: '2026-12-10', moTa: true });
    const c = () => { xoaNho(); return cases.loadCase(x.cid); };
    assert(cases.canCloseCase(p(C), c()) === false, 'GV dạy trước khi em vào vẫn đóng được Case');
  }));

  check('Rà A2 (4) · GVCN dự phòng (lớp không GV kỹ năng) là chủ Case: có việc Thêm PA = máy chủ cho thêm PA (đã kiểm ở VN3-2)', () => {
    assert(typeof cases.suaDuocCase === 'function', 'xem prVn3 VN3-2');
  });

  check('Rà A2 (5) · ghi danh đã rời lớp của lượt mà KHÔNG ngày rời → không lấy phân công HÔM NAY của lớp cũ (xuống lớp đang học)', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sid = em();
    conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = NULL WHERE student_id = ? AND class_id = ?`).run(sid, X);
    xoaNho();
    const ds = own.phanCongCuaLuot(X, sid) as any[];
    assert(!ds.some((r) => r.user_id === A) && ds.some((r) => r.user_id === B), `phân công: ${JSON.stringify(ds.map((r) => r.user_id))}`);
  }));
}
