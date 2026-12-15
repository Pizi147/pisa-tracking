/**
 * PR-13 (rà toàn web 16/12 — K9-01, K1-25): GV chưa phân công lớp nào vẫn được giao việc tay (N59) → phải có Công việc "Của tôi", chuông, ô tìm.
 * Menu (`navOf`) đi cùng cổng máy chủ (`can` anyScope), không đòi có lớp; mọi vai có trong ô Giao việc đều mở được Công việc.
 */
export async function runPrGvChuaLopTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nPR-13 · GV chưa có lớp: Công việc · tìm kiếm · chuông');

  const { navOf } = await import('../platform/nav.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { khuVucHienThi, tabCongViecHienThi, PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const students: any = await import('../students/students.ts');
  const { VAI_GIAO_VIEC, timNguoi } = await import('../platform/timNguoi.ts');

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
      const ket = VAI_GIAO_VIEC.filter((vai) => { doi(vai); return !navOf(gv()).work; });
      assert(!ket.length, `vai chọn được mà không có Công việc: ${ket.join(', ')}`);
      doi('head_tutor');
      assert(!navOf(gv()).work, 'Head tutor không có khu Công việc');
      assert(!timNguoi(P.mbManager, { moiVai: true, chiNhanh: mb, q: 'GV Chưa Có Lớp' }).some((x) => x.id === gvId), 'nên không nằm trong ô Giao việc');
    } finally {
      conn.prepare('UPDATE user_roles SET role_id = ? WHERE user_id = ?').run(goc.role_id, gvId);
    }
  });
}
