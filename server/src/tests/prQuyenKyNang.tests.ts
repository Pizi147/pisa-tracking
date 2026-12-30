/**
 * PHÉP KIỂM QUYỀN-KỸ-NĂNG + GIAO-VIỆC-CN (chủ SP 10/11, plan.md B' mục 7 + 9).
 * 7: chỉ QL / Quản trị sửa kỹ năng hồ sơ GV — GV chỉ xem (Hồ sơ cá nhân gửi kỹ năng khác → 403; gửi lại đúng bộ cũ → được).
 * 9: Việc quản lý (`/mgmt-tasks`) giao / theo dõi cho mọi tài khoản còn làm việc (N287 ③ sửa N59); bộ lọc `chiNhanh` của ô chọn người như cũ.
 * Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrQuyenKyNangTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const accounts: any = await import('../platform/accounts.ts');
  const hoSo: any = await import('../giaoVien/hoSo.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const timNguoi: any = await import('../platform/timNguoi.ts');
  const xoaTK: any = await import('../platform/xoaTaiKhoan.ts');
  const profile: any = await import('../students/profile.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  console.log('\nQUYEN-KY-NANG · chỉ QL / QT sửa kỹ năng GV · GIAO-VIEC-CN · Việc quản lý giao ai còn làm việc (N287)');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const kn = (id: number) => (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ? ORDER BY skill').all(id) as any[]).map((r) => r.skill as string);
  const MB = (conn.prepare("SELECT id FROM branches WHERE code = 'MB'").get() as any).id as number;
  const CP = (conn.prepare("SELECT id FROM branches WHERE code = 'CP'").get() as any).id as number;
  const gv = P.lrTeacher;

  // ---------------------------------------------------------------- 7
  check('7 · GV tự đổi kỹ năng ở Hồ sơ cá nhân → 403, không ghi; gửi lại đúng bộ cũ (lưu tên) → được', () => thu(() => {
    const cu = kn(gv.userId);
    const moi = cu.includes('speaking') ? cu.filter((k) => k !== 'speaking') : [...cu, 'speaking'];
    const e = loiCua(() => accounts.updateProfile(gv, { skills: moi }));
    assert(e?.status === 403, `kỳ vọng 403, được ${e?.status ?? 'không ném'} ${e?.message ?? ''}`);
    assert(JSON.stringify(kn(gv.userId)) === JSON.stringify(cu), 'kỹ năng đã đổi');
    const r = accounts.updateProfile(gv, { fullName: 'Tên thử', skills: [...cu].reverse() });
    assert(r.fullName === 'Tên thử' && r.suaKyNang === false, `lưu tên + cờ suaKyNang: ${JSON.stringify(r).slice(0, 200)}`);
  }));

  check('7 · QL MB sửa kỹ năng GV MB được (lịch sử kỹ năng ghi); QL CP sửa GV MB → 403; QT sửa được', () => thu(() => {
    const cu = kn(gv.userId);
    const moi = cu.includes('speaking') ? cu.filter((k) => k !== 'speaking') : [...cu, 'speaking'];
    const ls = () => (conn.prepare('SELECT COUNT(*) n FROM user_skill_lich_su WHERE user_id = ?').get(gv.userId) as any).n as number;
    const lsTruoc = ls();
    const e = loiCua(() => accounts.setUserSkills(P.cpManager, gv.userId, moi));
    assert(e?.status === 403, `QL CP: ${e?.status ?? 'không ném'}`);
    assert(JSON.stringify(accounts.setUserSkills(P.mbManager, gv.userId, moi).skills) === JSON.stringify([...moi].sort()), 'QL MB không sửa được');
    assert(ls() > lsTruoc, 'không ghi lịch sử kỹ năng');
    assert(JSON.stringify(accounts.setUserSkills(P.admin, gv.userId, cu).skills) === JSON.stringify([...cu].sort()), 'QT không sửa được');
    const e2 = loiCua(() => accounts.setUserSkills(gv, P.w1Teacher.userId, moi));
    assert(e2?.status === 403, `GV sửa GV khác: ${e2?.status ?? 'không ném'}`);
  }));

  check('7 · Hồ sơ GV: cờ suaKyNang — QL MB có, GV xem chính mình không; Hồ sơ cá nhân QL có', () => {
    assert(hoSo.hoSoGiaoVien(P.mbManager, gv.userId).gv.suaKyNang === true, 'QL MB phải sửa được');
    assert(hoSo.hoSoGiaoVien(gv, gv.userId).gv.suaKyNang === false, 'GV tự xem không được sửa');
    assert(accounts.myProfile(P.mbManager).suaKyNang === true && accounts.myProfile(gv).suaKyNang === false, 'myProfile.suaKyNang');
  });

  // ---------------------------------------------------------------- 9
  /* N287 ③ sửa N59 (chủ SP 20/12): người ĐƯỢC chọn = mọi tài khoản đang hoạt động còn ít nhất một vai, không xét chi nhánh. Người GIAO vẫn phải có quyền ở chi nhánh của việc. */
  check('9 · N287 ③: việc chi nhánh MB chọn QL CP phụ trách / theo dõi → tạo và sửa đều được, việc vẫn của MB', () => thu(() => {
    const viec = (id: number) => conn.prepare('SELECT branch_id AS cn, assignee_user_id AS pt FROM tasks WHERE id = ?').get(id) as any;
    const theoDoi = (id: number) => !!conn.prepare("SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?").get(id, P.cpManager.userId);
    const tao = (them: object) => mgmt.createMgmtTask(P.admin, { title: 'Việc MB', group: 'curriculum', branchId: MB, ...them }).id as number;
    const a = tao({ assigneeUserId: P.cpManager.userId });
    assert(viec(a).cn === MB && viec(a).pt === P.cpManager.userId, `tạo, phụ trách: ${JSON.stringify(viec(a))}`);
    for (const them of [{ watcherUserId: P.cpManager.userId }, { theoDoiIds: [P.cpManager.userId] }]) {
      const b = tao(them);
      assert(viec(b).cn === MB && theoDoi(b), `tạo, ${Object.keys(them)[0]}`);
      const c = tao({ assigneeUserId: P.mbManager.userId });
      mgmt.editMgmtTask(P.admin, c, them);
      assert(viec(c).cn === MB && viec(c).pt === P.mbManager.userId && theoDoi(c), `sửa, ${Object.keys(them)[0]}`);
    }
    const d = tao({ assigneeUserId: P.mbManager.userId });
    mgmt.editMgmtTask(P.admin, d, { assigneeUserId: P.cpManager.userId });
    assert(viec(d).cn === MB && viec(d).pt === P.cpManager.userId, `sửa, phụ trách: ${JSON.stringify(viec(d))}`);
    mgmt.createMgmtTask(P.admin, { title: 'Việc toàn hệ thống', group: 'curriculum', branchId: null, assigneeUserId: P.cpManager.userId });
  }));

  check('9 · N287 ③: tài khoản đã khoá / đã xoá / không còn vai nào → 400 khi tạo lẫn khi sửa, phụ trách lẫn theo dõi; không ghi dòng nào', () => thu(() => {
    const moi = (ten: string) => accounts.createAccount(P.admin, { email: `n59.${ten}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n59-${ten}`, fullName: `Thử ${ten}`, roles: [{ role: 'teacher', branches: ['CP'] }] }).userId as number;
    const khoa = moi('khoa'); const xoa = moi('xoa'); const hetVai = moi('hetvai');
    const id = mgmt.createMgmtTask(P.admin, { title: 'Việc MB', group: 'curriculum', branchId: MB, assigneeUserId: P.mbManager.userId }).id as number;
    /* Trước khi khoá / xoá / gỡ vai thì chọn được: 400 ở dưới đúng là vì tài khoản, không vì lý do khác. */
    for (const u of [khoa, xoa, hetVai]) mgmt.createMgmtTask(P.admin, { title: 'Còn làm', group: 'curriculum', branchId: MB, assigneeUserId: u });
    conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(khoa); xoaTK.xoaTaiKhoan(P.admin, xoa); voiXacNhan(() => accounts.setRoles(P.admin, hetVai, [])); xoaNho();
    const anh = () => JSON.stringify([
      conn.prepare('SELECT COUNT(*) n FROM tasks').get(), conn.prepare('SELECT * FROM tasks WHERE id = ?').get(id),
      conn.prepare("SELECT COUNT(*) n FROM viec_theo_doi").get(), conn.prepare('SELECT COUNT(*) n FROM task_history').get(),
    ], (k, v) => (k === '_metadata' ? undefined : v));
    const truoc = anh();
    for (const [ten, u] of [['khoá', khoa], ['xoá', xoa], ['hết vai', hetVai]] as const) {
      for (const truong of [{ assigneeUserId: u }, { watcherUserId: u }, { theoDoiIds: [u] }]) {
        const k = `${ten}, ${Object.keys(truong)[0]}`;
        const e = loiCua(() => mgmt.createMgmtTask(P.admin, { title: 'Việc lạ', group: 'curriculum', branchId: MB, ...truong }));
        assert(e?.status === 400, `tạo, ${k}: ${e?.status ?? 'không ném'} ${e?.message ?? ''}`);
        const e2 = loiCua(() => mgmt.editMgmtTask(P.admin, id, truong));
        assert(e2?.status === 400, `sửa, ${k}: ${e2?.status ?? 'không ném'} ${e2?.message ?? ''}`);
        assert(anh() === truoc, `${k}: đã ghi`);
      }
    }
  }));

  check('9 · N287 ③ chỉ mở người ĐƯỢC chọn: QL CP không tạo, không sửa được việc MB; được giao một việc thì chỉ mở và làm đúng việc đó, không thấy việc MB khác, không mở được HV MB', () => thu(() => {
    const tao = (them: object) => mgmt.createMgmtTask(P.admin, { title: 'Việc MB', group: 'curriculum', branchId: MB, ...them }).id as number;
    const duoc = tao({ assigneeUserId: P.cpManager.userId }); const khac = tao({ assigneeUserId: P.mbManager.userId }); xoaNho();
    const ma = (fn: () => unknown) => loiCua(fn)?.status ?? 200;
    assert(ma(() => mgmt.createMgmtTask(P.cpManager, { title: 'Việc lạ', group: 'curriculum', branchId: MB, assigneeUserId: P.cpManager.userId })) === 403, 'QL CP tạo được việc MB');
    assert(ma(() => mgmt.editMgmtTask(P.cpManager, khac, { assigneeUserId: P.cpManager.userId })) === 403, 'QL CP sửa được việc MB khác');
    assert(ma(() => mgmt.mgmtTaskDetail(P.cpManager, khac)) === 403, 'QL CP mở được việc MB khác');
    assert(ma(() => mgmt.updateMgmtTask(P.cpManager, khac, { progress: 'done' })) === 403, 'QL CP làm xong được việc MB khác');
    assert(!mgmt.listMgmtTasks(P.cpManager, {}).rows.some((r: any) => r.id === khac), 'bảng việc của QL CP có việc MB khác');
    assert(ma(() => mgmt.mgmtTaskDetail(P.cpManager, duoc)) === 200 && ma(() => mgmt.updateMgmtTask(P.cpManager, duoc, { progress: 'done' })) === 200, 'việc được giao: phải mở và làm được');
    const hv = (conn.prepare("SELECT e.student_id AS id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active' LIMIT 1").get(MB) as any).id as number;
    assert(ma(() => profile.studentProfile(P.mbManager, hv)) === 200 && ma(() => profile.studentProfile(P.cpManager, hv)) === 403, 'QL CP mở được hồ sơ HV MB');
  }));

  check('9 · Việc cũ có người phụ trách ngoài chi nhánh: sửa tên (gửi lại người cũ) vẫn lưu', () => thu(() => {
    const v = mgmt.createMgmtTask(P.admin, { title: 'Việc cũ', group: 'curriculum', branchId: MB, assigneeUserId: P.mbManager.userId });
    const id = v.id ?? v.taskId;
    conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(P.cpManager.userId, id);
    mgmt.editMgmtTask(P.admin, id, { title: 'Việc cũ đổi tên', assigneeUserId: P.cpManager.userId });
  }));

  check('9 · Ô chọn người (`chiNhanh`): chỉ người có vai ở chi nhánh đó; chi nhánh ngoài phạm vi QL → rỗng', () => {
    const ds = timNguoi.timNguoi(P.admin, { nhom: 'nhan_vien', chiNhanh: MB }).map((r: any) => r.id);
    assert(ds.includes(P.mbManager.userId) && !ds.includes(P.cpManager.userId), `QT lọc MB: ${ds.length} người`);
    const cp = timNguoi.timNguoi(P.admin, { nhom: 'nhan_vien', chiNhanh: CP }).map((r: any) => r.id);
    assert(cp.includes(P.cpManager.userId) && !cp.includes(P.mbManager.userId), 'QT lọc CP');
    assert(timNguoi.timNguoi(P.mbManager, { nhom: 'nhan_vien', chiNhanh: CP }).length === 0, 'QL MB xem được người CP');
  });
}
