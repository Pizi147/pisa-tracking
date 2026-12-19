/**
 * PHÉP KIỂM PR-24 (chữ: câu chặn đúng vai, hồ sơ cá nhân, 403 trước 400, chuông) + N244 ④ (Head xoá tutor 0 buổi mình thêm nhầm).
 * `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md` mục PR-24. Mỗi ca ghi dữ liệu cuộn lại (`thu`).
 */
import { PERMISSIONS, ROLES, VAI_MO_TRANG, laVaiQuanLy, tenVai, type Role } from '../../../shared/domain/index.ts';

export async function runPrChuTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  const tr: any = await import('../tutors/trang.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const tinhHinh: any = await import('../yThuc/tinhHinh.ts');
  const { vaiDuocPhep, VAI_NHU } = await import('../permissions.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-24 · câu chặn đúng vai · 403 trước 400 · hồ sơ cá nhân · chuông · N244 ④ Head xoá tutor thêm nhầm');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const vaiCo = (quyen: string): Role[] => ROLES.filter((r) => r !== 'system_admin' && ROLE_PERMISSIONS[r]?.includes(quyen));
  const HMB = P.mbManager;
  const HCP = P.cpManager;
  const GV = P.lrTeacher;
  const QT = P.admin;

  check('PR-24 (K4-19) · câu chặn nêu đúng các vai đang có quyền trong DB; Quản trị đổi bảng quyền thì câu đổi theo', () => thu(() => {
    for (const q of [PERMISSIONS.TUTOR_MANAGE, PERMISSIONS.CLASS_EDIT]) assert(vaiDuocPhep(q).chu === tenVai(vaiCo(q)), `${q}: ${vaiDuocPhep(q).chu} ≠ ${tenVai(vaiCo(q))}`);
    run(`DELETE FROM role_permissions WHERE role_id = (SELECT id FROM roles WHERE key = 'head_tutor') AND permission_id = (SELECT id FROM permissions WHERE key = ?)`, PERMISSIONS.TUTOR_MANAGE);
    assert(vaiDuocPhep(PERMISSIONS.TUTOR_MANAGE).chu === tenVai(['system_admin']), `bỏ quyền Head tutor → còn Quản trị: ${vaiDuocPhep(PERMISSIONS.TUTOR_MANAGE).chu}`);
  }));

  check('PR-24 · VAI_MO_TRANG (câu "Trang này dành cho") khớp ma trận quyền mặc định', () => {
    const bang = (a: readonly string[], b: readonly string[]) => [...a].sort().join() === [...b].sort().join();
    /* N218: BPXL mở Phân tích (chỉ Test + SOS) dù không có `analysis.view`. */
    const qt = (ds: Role[], q: string): Role[] => ROLE_PERMISSIONS.system_admin.includes(q) ? [...ds, 'system_admin'] : ds;
    assert(bang(VAI_MO_TRANG.test, qt(vaiCo(PERMISSIONS.TEST_VIEW), PERMISSIONS.TEST_VIEW)), `test: ${vaiCo(PERMISSIONS.TEST_VIEW)}`);
    assert(bang(VAI_MO_TRANG.congViec, [...qt(vaiCo(PERMISSIONS.WORK_VIEW), PERMISSIONS.WORK_VIEW), 'consultant', 'head_tutor']), `congViec: ${vaiCo(PERMISSIONS.WORK_VIEW)}`);   // TVV, Head tutor (N287): Công việc của chính mình
    assert(bang(VAI_MO_TRANG.phanTich, [...qt(vaiCo(PERMISSIONS.ANALYSIS_VIEW), PERMISSIONS.ANALYSIS_VIEW), 'scheduler']), `phanTich: ${VAI_MO_TRANG.phanTich} ≠ ${vaiCo(PERMISSIONS.ANALYSIS_VIEW)}`);
    assert(bang(VAI_MO_TRANG.tabGiaoVien, qt(vaiCo(PERMISSIONS.ANALYSIS_VIEW_TEACHER), PERMISSIONS.ANALYSIS_VIEW_TEACHER)), `tabGiaoVien: ${vaiCo(PERMISSIONS.ANALYSIS_VIEW_TEACHER)}`);
    assert(bang(VAI_MO_TRANG.quanTri, ROLES.filter((r) => ROLE_PERMISSIONS[r]?.includes(PERMISSIONS.ADMIN_CONFIG) || laVaiQuanLy([VAI_NHU[r] ?? r]))), 'quanTri');   // GĐCN tính như Head (`VAI_NHU`)
  });

  check('N244 ④ · Head xoá được tutor 0 buổi do MÌNH thêm ở chi nhánh mình, khôi phục được; tutor người khác / chi nhánh khác / GV → 403', () => thu(() => {
    const cn = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const K = { tu: '2026-01-05', den: '2026-12-27' };
    const cuaToi = tr.luuTutor(HMB, { ten: 'PR24 Thêm Nhầm', noiDay: cn, kyNang: ['L'] }).id as number;
    const cuaQt = tr.luuTutor(QT, { ten: 'PR24 Quản Trị Thêm', noiDay: cn, kyNang: ['L'] }).id as number;
    assert(tr.panelTutor(HMB, cuaToi, K).coBuoi === false, 'panel: hiện nút Xoá cho tutor mình thêm, 0 buổi');
    assert(tr.panelTutor(HMB, cuaQt, K).coBuoi === true, 'panel: không hiện nút Xoá cho tutor người khác thêm');
    assert(ma(() => tr.xoaTutor(HMB, cuaQt)) === 403 && ma(() => tr.xoaTutor(HCP, cuaToi)) === 403 && ma(() => tr.xoaTutor(GV, cuaToi)) === 403, 'ngoài phạm vi → 403');
    const { thungRacId } = tr.xoaTutor(HMB, cuaToi);
    assert(!one('SELECT 1 AS x FROM tutors WHERE id = ?', cuaToi), 'đã xoá');
    assert(rac.danhSachRac(HMB, 'tutor').some((m: any) => m.id === thungRacId), 'Đã xoá: Head thấy mục mình xoá');
    assert(ma(() => rac.khoiPhucRac(HCP, thungRacId)) === 403, 'Head khác không khôi phục');
    assert(ma(() => rac.khoiPhucRac(HMB, thungRacId)) === 200, 'Hoàn tác');
    assert(one('SELECT created_by FROM tutors WHERE id = ?', cuaToi)?.created_by === HMB.userId, 'khôi phục đúng dòng, còn người thêm');
    assert(ma(() => rac.khoiPhucRac(HMB, tr.xoaTutor(QT, cuaToi).thungRacId)) === 403, 'mục người khác xoá: Head không khôi phục');
  }));

  check('PR-24 (K1-22) · SĐT mới không đọc được → 400; số cũ gửi lại nguyên thì qua', () => thu(() => {
    assert(ma(() => accounts.updateProfile(GV, { phone: '12ab' })) === 400, 'số sai');
    assert(ma(() => accounts.updateProfile(GV, { phone: '0912345678' })) === 200, 'số đúng');
    run(`UPDATE users SET phone = 'cũ sai' WHERE id = ?`, GV.userId);
    assert(ma(() => accounts.updateProfile(GV, { phone: 'cũ sai' })) === 200, 'số cũ không đổi');
  }));

  check('PR-24 (K11-03) · thiếu quyền → 403 trước 400 (gửi tình hình)', () => thu(() => {
    const sid = one(`SELECT student_id AS id FROM enrollments WHERE status = 'active' LIMIT 1`).id as number;
    assert(ma(() => tinhHinh.guiTinhHinh(GV, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: '' })) === 403, 'GV gửi chiều TVV hỏi');
  }));

  await checkAsync('PR-24 (K11-03, K11-05) · HTTP: đổi người Case / chuyển lớp / xuất MT thiếu quyền → 403; chuông không phải của mình → 404', async () => {
    const may = createApp().listen(0);
    try {
      const cong = (may.address() as any).port as number;
      const goi = async (uid: number, url: string, method = 'GET', body?: unknown) => (await fetch(`http://127.0.0.1:${cong}/api${url}`, {
        method, headers: { cookie: `pisa_demo_session=${createSession(uid)}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
      })).status;
      const tvv = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE x.user_id = ur.user_id AND y.key <> 'consultant' AND x.status = 'active') LIMIT 1`).id as number;
      const caseId = one('SELECT id FROM sos_cases ORDER BY id LIMIT 1').id as number;
      const sid = one(`SELECT student_id AS id FROM enrollments WHERE status = 'active' LIMIT 1`).id as number;
      for (const [url, method, body] of [[`/cases/${caseId}/nguoi-phu-trach`, 'POST', {}], [`/students/${sid}/transfer`, 'POST', {}], ['/xuat-mt/xem-truoc', 'GET', undefined]] as const) {
        const s = await goi(tvv, url, method, body);
        assert(s === 403, `TVV ${method} ${url} → ${s}`);
      }
      assert((await goi(GV.userId, '/notifications/999999999/read', 'POST')) === 404, 'chuông id lạ → 404');
    } finally { may.close(); }
  });
}
