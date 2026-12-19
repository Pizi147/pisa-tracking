/**
 * PR-13 (rà toàn web 16/12 — K9-01, K1-25): GV chưa phân công lớp nào vẫn được giao việc tay (N59) → phải có Công việc "Của tôi", chuông, ô tìm.
 * Menu (`navOf`) đi cùng cổng máy chủ (`can` anyScope), không đòi có lớp; mọi vai có trong ô Giao việc đều mở được Công việc.
 */
export async function runPrGvChuaLopTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nPR-13 · GV chưa có lớp: Công việc · tìm kiếm · chuông');

  const { navOf } = await import('../platform/nav.ts');
  const { loadPrincipal, can, scopeFor } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { khuVucHienThi, tabCongViecHienThi, PERMISSIONS, ROLES } = await import('../../../shared/domain/index.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const students: any = await import('../students/students.ts');
  const { timNguoi } = await import('../platform/timNguoi.ts');

  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as { id: number }).id;
  const gvId = accounts.createAccount(P.admin, {
    email: `gv.chualop${accounts.EMAIL_SUFFIX}`, password: 'matkhau-gv-chua-lop', fullName: 'GV Chưa Có Lớp', roles: [{ role: 'teacher', branches: ['MB'] }],
  }).userId as number;
  const gv = () => loadPrincipal(gvId);

  check('gvChuaCoLopCoCongViec · menu như GV khác: Công việc là trang đầu, Việc học viên + Yêu cầu của tôi, có tìm kiếm', () => {
    assert(gv().assignments.length === 0, 'tiền đề: không phân công');
    const n = navOf(gv());
    assert(n.work && n.workSupport && n.workRequests && !n.overview, `work ${n.work} · support ${n.workSupport} · yêu cầu ${n.workRequests} · tổng quan ${n.overview}`);
    assert(n.students, 'ô tìm kiếm ở đầu trang hiện theo nav.students');
    assert(khuVucHienThi(n).map((k) => k.key).join() === 'cong-viec,hoc-vien', khuVucHienThi(n).map((k) => k.key).join());
    assert(tabCongViecHienThi(n).join() === 'ho-tro,yeu-cau', tabCongViecHienThi(n).join());
    assert(!n.test && !n.workOps && !n.workApprove && !n.analysis && !n.admin, 'không mở thêm khu khác');
    assert(can(gv(), PERMISSIONS.WORK_VIEW, { anyScope: true }), 'cổng máy chủ cùng điều kiện (F3)');
  });

  check('gvChuaCoLopCoCongViec · được giao việc → nằm trong "Của tôi"; tìm học viên trả rỗng, không lộ ai', () => {
    const rong = myWork(gv()) as any;
    assert(!rong.scopeEmpty && rong.items.length === 0, `chưa có việc → danh sách rỗng thường: ${rong.scopeEmpty} ${(rong.items ?? []).map((i: any) => i.key).join()}`);
    const viec = mg.createMgmtTask(P.mbManager, { title: 'PR13 việc cho GV chưa có lớp', branchId: mb, assigneeUserId: gvId, due: addDays(TODAY, 1) });
    const w = myWork(gv()) as any;
    assert(!w.scopeEmpty && w.items.some((it: any) => it.key === `mgmt:${viec.id}`), `Của tôi: ${(w.items ?? []).map((i: any) => i.key).join()}`);
    assert(students.listStudents(gv(), { q: 'ng' }).rows.length === 0, 'chưa có lớp → tìm không ra học viên nào');
  });

  check('gvChuaCoLopCoCongViec · mọi vai có trong ô Giao việc đều mở được Công việc; vai khác không có trong ô', () => {
    assert(timNguoi(P.mbManager, { moiVai: true, chiNhanh: mb, q: 'GV Chưa Có Lớp' }).some((x) => x.id === gvId), 'GV chưa có lớp chọn được');
    const goc = conn.prepare('SELECT role_id, branch_id FROM user_roles WHERE user_id = ?').get(gvId) as { role_id: number; branch_id: number };
    const doi = (vai: string) => conn.prepare('UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE key = ?) WHERE user_id = ?').run(vai, gvId);
    try {
      /* N287: ô Giao việc hiện mọi vai → vai nào cũng phải có Công việc để mở việc được giao. */
      const ket = ROLES.filter((vai) => { doi(vai); return !navOf(gv()).work; });
      assert(!ket.length, `vai chọn được mà không có Công việc: ${ket.join(', ')}`);
      doi('head_tutor');
      assert(navOf(gv()).work, 'N287: Head tutor có Công việc');
      assert(timNguoi(P.mbManager, { moiVai: true, chiNhanh: mb, q: 'GV Chưa Có Lớp' }).some((x) => x.id === gvId), 'N287: và nằm trong ô Giao việc');
    } finally {
      conn.prepare('UPDATE user_roles SET role_id = ? WHERE user_id = ?').run(goc.role_id, gvId);
    }
  });

  check('gvChuaCoLopCoCongViec · bị gỡ khỏi MỌI lớp: ô nợ chấm, Case đang giữ (N140), việc bàn giao vẫn ở Công việc', () => {
    const ngayGoc = getConfig('demo_date');
    conn.exec('BEGIN IMMEDIATE');
    try {
      setConfig('demo_date', '2026-09-23'); xoaNho();   // FOU khai giảng 03/08 → Final tuần 21/09 đã tới, chưa nhập điểm
      const [cu, moi] = [1, 2].map((i) => accounts.createAccount(P.admin, {
        email: `gv.go-lop${i}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-gv-go-lop', fullName: `GV Gỡ Lớp ${i}`, roles: [{ role: 'teacher', branches: ['MB'] }],
      }).userId as number);
      const lop = intake.createClass(P.admin, { code: 'MB PR13-GO', branchId: mb, kind: 'FOU', isFastTrack: false, route: null, startDate: '2026-08-03',
        startPeriodId: week.ensurePeriod('2026-08-03').id }).id as number;
      const now = new Date().toISOString();
      const cho = (u: number) => [null, 'listening', 'reading', 'writing', 'speaking'].map((skill) => ({ userId: u, skill, isCore: skill === null }));
      for (const s of cho(cu)) conn.prepare(
        `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
      ).run(cu, lop, s.skill, s.isCore ? 1 : 0, now);
      intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Hoc vien PR13 go lop', target: 5, email: 'pr13-go@thu.pisa', dob: '2012-01-01' }], idempotencyKey: 'pr13-go' });
      const sid = conn.prepare(`SELECT id FROM students WHERE full_name = 'Hoc vien PR13 go lop'`).get().id as number;
      const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report')`)
        .run(sid, cu, now).lastInsertRowid);
      const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', ?, '2026-09-01', '2026-09-22', ?)`)
        .run(cid, cu, now).lastInsertRowid);
      const con = () => {
        xoaNho();
        const ds = ((myWork(loadPrincipal(cu)) as any).items ?? []) as any[];
        return { noCham: ds.some((i) => i.group === 'score'), case: ds.some((i) => i.key === `action:${pa}`), banGiao: ds.some((i) => String(i.key).startsWith('ban_giao_gv:')) };
      };
      const truoc = con();
      assert(truoc.noCham && truoc.case, `tiền đề: ${JSON.stringify(truoc)}`);
      pc.luuPhanCong(P.mbManager, { lop: [{ classId: lop, slots: cho(moi) }] });
      xoaNho();
      assert(scopeFor(loadPrincipal(cu), PERMISSIONS.ATTEMPT_VIEW).none, 'tiền đề: không còn lớp nào');
      const sau = con();
      assert(sau.noCham && sau.case && sau.banGiao, `mất việc cũ: ${JSON.stringify(sau)}`);
    } finally {
      conn.exec('ROLLBACK'); setConfig('demo_date', ngayGoc); xoaNho();
    }
  });
}
