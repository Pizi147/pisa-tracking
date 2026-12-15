/**
 * PR-01 (rà toàn web 16/12, plan.md N237) — quyền máy chủ.
 *  K4-01 (P0) · soát trùng tên / email khi thêm HV không lộ tên, email, lớp của em NGOÀI phạm vi người nhập; email trùng vẫn chặn (câu chung) · trong phạm vi giữ câu cũ.
 *  K4-10 · thêm HV vào lớp đã kết thúc → 409 (xem trước + lưu).
 *  K11-02 · đổi trạng thái HV ngoài phạm vi → 403 trước câu chặn quyết định chuyển lớp (không lộ).
 *  K11-04 · theo dõi lại tuyến không xem được → 404 như xem.
 *  K11-06 · "Vào nhanh" + mật khẩu admin mặc định chỉ khi bật rõ (VAO_NHANH=1 hoặc CSDL seed), bản chính không bao giờ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrRa01QuyenTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const { can, loadPrincipal } = await import('../permissions.ts');
  const { updateStudent } = await import('../students/students.ts');
  const { doiTrangThai } = await import('../students/trangThaiHv.ts');
  const { theoDoiLaiTuyen } = await import('../yThuc/tuyen.ts');
  const { moDuongDemo } = await import('../moiTruong.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nPR-01 · Quyền máy chủ: soát trùng theo phạm vi · lớp đã kết thúc · đường còn hở');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a)[0] as any;
  const vai = (key: string, cn: string) => loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? AND b.code = ? AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`, key, cn).id);
  const loiCua = (f: () => unknown): any => { try { f(); } catch (e) { return e; } return null; };
  const UB = one(`SELECT id FROM branches WHERE code = 'UB'`).id as number;
  const tvvUb = vai('consultant', 'UB');
  const headUb = vai('manager', 'UB');
  const T2 = week.mondayOf(TODAY) as string;
  const taoLopUb = (code: string) => intake.createClass(P.admin, { code, branchId: UB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id }).id as number;
  const lopUb = taoLopUb('UB F91-1');
  /* Em MB (ngoài phạm vi TVV / Head UB) có email + ngày sinh; em UB (trong phạm vi) có email. */
  const emMb = one(`SELECT s.id, s.full_name, s.email, s.dob, c.code AS lop FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND s.email IS NOT NULL AND s.dob IS NOT NULL ORDER BY s.id LIMIT 1`);
  const emUb = (() => {
    const r = intake.commitIntake(P.admin, { classId: lopUb, rows: [{ fullName: 'Phạm Trong Phạm Vi', email: 'trong.pv@r01.vn', dob: '2010-02-02', target: 6.5 }], idempotencyKey: 'r01-ub' });
    return { id: r.studentIds[0] as number, ten: 'Phạm Trong Phạm Vi', email: 'trong.pv@r01.vn' };
  })();
  const xemTruoc = (p: any, rows: any[]) => intake.previewIntake(p, { classId: lopUb, rows });
  const chu = (kq: any) => kq.rows.flatMap((r: any) => r.issues).map((i: any) => i.message as string);

  check('PR-01 0 · tiền đề: TVV + Head UB không xem được em MB, xem được em UB', () => {
    assert(emMb, 'seed thiếu em MB có email + ngày sinh');
    assert(!can(tvvUb, PERMISSIONS.STUDENT_VIEW, { studentId: emMb.id }) && !can(headUb, PERMISSIONS.STUDENT_VIEW, { studentId: emMb.id }), 'TVV / Head UB xem được em MB');
    assert(can(tvvUb, PERMISSIONS.STUDENT_VIEW, { studentId: emUb.id }), 'TVV UB không xem được em UB');
  });

  check('PR-01 K4-01 soatTrungKhongLoNgoaiPhamVi · TVV UB dán tên + email em MB → không tên / email / lớp em MB; email vẫn chặn, câu chung', () => {
    const kq = xemTruoc(tvvUb, [{ fullName: emMb.full_name, dob: emMb.dob }, { fullName: 'Nguyễn Mới Toanh', email: emMb.email }]);
    const ds = chu(kq);
    assert(!ds.some((m: string) => m.includes(emMb.email) || m.includes(emMb.lop) || (m.startsWith('Có thể trùng') && m.includes(emMb.full_name))), `lộ em MB: ${JSON.stringify(ds)}`);
    const e2 = kq.rows[1].issues.filter((i: any) => i.field === 'email' && i.muc === 'loi').map((i: any) => i.message);
    assert(e2.length === 1 && e2[0] === 'Email đã có trong hệ thống', `email trùng phải chặn bằng câu chung: ${JSON.stringify(e2)}`);
    /* Cùng hàm ở đường lưu một em (students.ts) — Head UB đổi email em UB sang email em MB. */
    const e = loiCua(() => updateStudent(headUb, emUb.id, { email: emMb.email }));
    assert(e?.status === 400 && e.message === 'Email đã có trong hệ thống', `sửa một em: ${e?.status} ${e?.message}`);
  });

  check('PR-01 K4-01 soatTrungTrongPhamViGiuNguyen · em cùng chi nhánh → vẫn "Có thể trùng <tên> (<email>)" + "Email đã dùng cho <tên> · <lớp>"', () => {
    const kq = xemTruoc(tvvUb, [{ fullName: emUb.ten, dob: '2010-02-02' }, { fullName: 'Nguyễn Mới Hai', email: emUb.email }]);
    const ds = chu(kq);
    assert(ds.some((m: string) => m.startsWith(`Có thể trùng ${emUb.ten} (${emUb.email})`)), `mất gợi ý trùng tên: ${JSON.stringify(ds)}`);
    assert(ds.includes(`Email đã dùng cho ${emUb.ten} · UB F91-1`), `mất câu email trùng: ${JSON.stringify(ds)}`);
  });

  check('PR-01 K4-10 themHvLopKetThuc409 · lớp đã kết thúc → xem trước + lưu 409 "Lớp đã kết thúc — Mở lại lớp trước", không thêm em', () => {
    const lop = taoLopUb('UB F91-2');
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(lop);
    const truoc = (one(`SELECT COUNT(*) n FROM enrollments WHERE class_id = ?`, lop)).n;
    for (const [ten, f] of [
      ['xem trước', () => intake.previewIntake(headUb, { classId: lop, rows: [{ fullName: 'Lê Muộn' }] })],
      ['lưu', () => intake.commitIntake(headUb, { classId: lop, rows: [{ fullName: 'Lê Muộn', target: 6.5 }], idempotencyKey: 'r01-kt' })],
    ] as const) {
      const e = loiCua(f);
      assert(e?.status === 409 && e.message === 'Lớp đã kết thúc — Mở lại lớp trước', `${ten}: ${e?.status} ${e?.message}`);
    }
    assert(one(`SELECT COUNT(*) n FROM enrollments WHERE class_id = ?`, lop).n === truoc, 'đã thêm em vào lớp kết thúc');
  });

  check('PR-01 K11-02 doiTrangThaiNgoaiPhamVi403 · Head CP đổi trạng thái em MB có quyết định chờ → 403 phạm vi, không lộ quyết định', () => {
    const lop = one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, emMb.id).class_id;
    const coSan = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, emMb.id);
    const id = coSan ? null : conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, 'len_lop', 'cuoi_khoa', ?, ?, ?, ?)`).run(emMb.id, lop, week.mondayOf(t.addDays(TODAY, 14)), P.mbManager.userId, TODAY, TODAY).lastInsertRowid;
    const e = loiCua(() => doiTrangThai(P.cpManager, emMb.id, { status: 'inactive' }));
    if (id) conn.prepare(`DELETE FROM lenh_chuyen_lop WHERE id = ?`).run(id);
    assert(e?.status === 403 && e.message === 'Học viên này nằm ngoài phạm vi bạn được xem.', `${e?.status} ${e?.message}`);
  });

  check('PR-01 K11-04 theoDoiTuyenKhongXem · theo dõi lại tuyến không xem được → 404 như xem / Bỏ theo dõi', () => {
    const e = loiCua(() => theoDoiLaiTuyen(P.w1Teacher, { loai: 'phoi_hop', khoa: '987654321' }));
    assert(e?.status === 404, `trả ${e ? e.status : '200 ok'}`);
  });

  check('PR-01 K11-06 moDuongDemo · chỉ mở khi VAO_NHANH=1 hoặc CSDL seed; bản chính / Turso không bao giờ', () => {
    const co = () => true, khong = () => false;
    assert(!moDuongDemo(khong, {}), 'không cờ, không seed → phải tắt');
    assert(moDuongDemo(khong, { VAO_NHANH: '1' }) && moDuongDemo(co, {}), 'cờ hoặc seed → mở');
    assert(!moDuongDemo(co, { VAO_NHANH: '1', BAN_CHINH: '1' }) && !moDuongDemo(co, { VAO_NHANH: '1', TURSO_DATABASE_URL: 'libsql://x' }), 'bản chính / Turso phải tắt');
  });

  await checkAsync('PR-01 K11-06 vaoNhanhChiKhiCoCo · bản chép không cờ: POST /demo/session 404, /auth/info không mật khẩu; có cờ / dấu seed: mở', async () => {
    const may = createApp().listen(0);
    const url = `http://127.0.0.1:${(may.address() as any).port}/api`;
    const cu = process.env.VAO_NHANH;
    const vao = () => fetch(`${url}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: P.admin.userId }) });
    const coMatKhau = async () => !!((await (await fetch(`${url}/auth/info`)).json()) as any).demoAdmin;
    try {
      conn.prepare(`DELETE FROM demo_config WHERE key = 'du_lieu_demo'`).run();
      delete process.env.VAO_NHANH;
      const r = await vao();
      assert(r.status === 404, `không cờ: Vào nhanh trả ${r.status}`);
      assert(!(await coMatKhau()), 'không cờ: /auth/info vẫn gửi mật khẩu mặc định');
      assert((await fetch(`${url}/demo/session`)).status === 200, 'GET /demo/session (đăng nhập thật cần) phải còn');
      process.env.VAO_NHANH = '1';
      assert((await vao()).status === 200 && await coMatKhau(), 'có cờ VAO_NHANH=1: phải mở');
      delete process.env.VAO_NHANH;
      conn.prepare(`INSERT INTO demo_config (key, value, updated_at) VALUES ('du_lieu_demo', '1', ?)`).run(TODAY);
      assert((await vao()).status === 200, 'CSDL seed (có dấu): phải mở');
    } finally {
      conn.prepare(`DELETE FROM demo_config WHERE key = 'du_lieu_demo'`).run();
      if (cu === undefined) delete process.env.VAO_NHANH; else process.env.VAO_NHANH = cu;
      may.close();
    }
  });
}
