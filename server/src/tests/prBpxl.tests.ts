/**
 * PHÉP KIỂM BPXL-1 (N57, chủ SP 20/11) — vai Chuyên viên Xếp lịch (`scheduler`): xếp / dời MT và lịch lớp thường; chỉ xem phần còn lại; không bị giao việc.
 *  BX-0 seed đúng 6 quyền, không quyền cấm · BX-1 migrate prBpxl: DB chưa có vai → vai + quyền, lần hai không đổi · BX-2 phạm vi (MB / toàn hệ thống)
 *  · BX-3 xếp / dời MT (chi nhánh mình được, chi nhánh khác 403) · BX-4 lịch lớp thường được, FT 403 · BX-5 khoá cuối tuần N15 như Admin (hỏi trước)
 *  · BX-6 từng đường sửa điểm / HV / chuyển lớp / Case / Ý thức / khôi phục lượt đã có điểm (N63 ②) / Phân tích → 403 · BX-7 /my-work rỗng, điều hướng, Tổng quan MT · N218-1..3 bảng Test + SOS mọi CN (chỉ bảng này), danh sách Case 403.
 */
export async function runPrBpxlTests(t: any) {
  const { check, checkAsync, assert, conn, P, classId } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const { migratePrBpxl } = await import('../migrate/prBpxl.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { loadPrincipal, can, duocSuaLichLop } = await import('../permissions.ts');
  const { PERMISSIONS, chiNhanhPhanTich } = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const { setConfig, getConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { createApp } = await import('../app.ts');
  const sEx: any = await import('../cham/sExpert.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const { KHOA_MO_SUA_LICH_TEST } = await import('../platform/moSuaLichTest.ts');
  console.log('\nBPXL-1 · Chuyên viên Xếp lịch: xếp / dời MT + lịch lớp thường, chỉ xem phần còn lại, không bị giao việc');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): string | null => { try { fn(); return null; } catch (e: any) { return e?.message ?? String(e); } };
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  let seq = 0;
  const tao = (branches: string[]) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `bpxl.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-bpxl', fullName: `Thử BPXL ${seq}`, roles: [{ role: 'scheduler', branches }] }).userId as number;
  };
  const idMb = tao(['MB']);
  const idAll = tao([]);
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB');
  /* Lớp thường đang mở ở MB / ở chi nhánh khác MB (bộ demo CP không có lớp thường). */
  const lopThuong = (b: number, khac: boolean) => one(`SELECT c.id FROM classes c JOIN programmes pg ON pg.code = c.programme_code
      WHERE ${khac ? 'c.branch_id != ?' : 'c.branch_id = ?'} AND c.status = 'active' AND pg.scoring_mode = 'ratio' ORDER BY c.id LIMIT 1`, b)?.id as number;
  const MB_FT = classId('MB FT 101'); const CP_FT = classId('CP FT 110');
  const MB_THUONG = lopThuong(MB, false); const KHAC_THUONG = lopThuong(MB, true);
  const emCua = (lop: number) => one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY e.student_id LIMIT 1`, lop)?.id as number;
  const emMb = emCua(MB_FT); const emCp = emCua(CP_FT);
  const CAM = ['score.edit', 'score.override', 'student.edit_info', 'student.edit', 'student.edit_more', 'student.add', 'class.edit', 'class.create', 'class.assign', 'case.view',
    'sos.report', 'sos.edit', 'case.close', 'case.approve', 'analysis.view', 'analysis.view_teacher', 'attempt.cancel', 'violation.record', 'discipline.manage', 'discipline.stats',
    'cycle.edit', 'request.approve', 'admin.config', 'meeting.edit', 'tutor.view'];

  check('BX-0 · seed: BPXL đúng 6 quyền N57, không quyền sửa điểm / HV / lớp / Case / Ý thức / Phân tích / huỷ lượt', () => {
    assert(MB_THUONG && KHAC_THUONG && MB_FT && CP_FT && emMb && emCp, JSON.stringify({ MB_THUONG, KHAC_THUONG, MB_FT, CP_FT, emMb, emCp }));
    const q = [...ROLE_PERMISSIONS.scheduler].sort().join();
    assert(q === ['attempt.view', 'test.view', 'plan.week', 'schedule.move', 'student.view', 'work.view'].sort().join(), q);
    const db = all(`SELECT p.key FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id WHERE r.key = 'scheduler'`).map((x) => x.key).sort().join();
    assert(db === q, `DB: ${db}`);
    const thua = CAM.filter((k) => q.split(',').includes(k));
    assert(!thua.length, `bị nới ${thua.join(', ')}`);
  });

  check('BX-1 · migrate prBpxl: DB chưa có vai → vai + 6 quyền, vai khác không đổi; lần hai không đổi', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`DELETE FROM user_roles WHERE role_id = (SELECT id FROM roles WHERE key = 'scheduler')`).run();
      conn.prepare(`DELETE FROM role_permissions WHERE role_id = (SELECT id FROM roles WHERE key = 'scheduler')`).run();
      conn.prepare(`DELETE FROM roles WHERE key = 'scheduler'`).run();
      const khac = () => all(`SELECT role_id, permission_id FROM role_permissions WHERE role_id NOT IN (SELECT id FROM roles WHERE key = 'scheduler') ORDER BY 1, 2`)
        .map((x) => `${x.role_id}:${x.permission_id}`).join();
      const truoc = khac();
      const lan1: string[] = [];
      migratePrBpxl(conn, lan1);
      const vai = one(`SELECT id, name_vi, status FROM roles WHERE key = 'scheduler'`);
      const q = all('SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?', vai?.id).map((x) => x.key).sort().join();
      assert(vai?.name_vi === 'Chuyên viên Xếp lịch' && vai.status === 'active', JSON.stringify(vai));
      assert(q === [...ROLE_PERMISSIONS.scheduler].sort().join(), `quyền: ${q}`);
      assert(lan1.length === 1 && khac() === truoc, `lần 1: ${lan1.join(' | ')}`);
      const sau = all('SELECT 1 FROM role_permissions').length;
      const lan2: string[] = [];
      migratePrBpxl(conn, lan2);
      assert(!lan2.length && all('SELECT 1 FROM role_permissions').length === sau && all(`SELECT 1 FROM roles WHERE key = 'scheduler'`).length === 1, `lần 2 vẫn đổi: ${lan2.join(' | ')}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('BX-2 · phạm vi: BPXL MB xếp lịch / sửa lịch lớp thường MB, không CP; bỏ trống = toàn hệ thống; lớp FT không sửa lịch lớp; không quyền cấm', () => {
    const g = all(`SELECT ur.branch_id b FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND r.key = 'scheduler'`, idAll);
    assert(g.length === 1 && g[0].b === null, `toàn hệ thống: ${JSON.stringify(g)}`);
    const mb = loadPrincipal(idMb); const tat = loadPrincipal(idAll);
    const sai: string[] = [];
    /* VAI-0 (N77, chủ SP 26/11 "cứ cho xếp hết toàn bộ"): quyền lịch BPXL phủ mọi chi nhánh (thay N57 "chi nhánh khác 403"). */
    if (!can(mb, PERMISSIONS.PLAN_WEEK, { classId: MB_FT }) || !can(mb, PERMISSIONS.PLAN_WEEK, { classId: CP_FT })) sai.push('plan.week sai phạm vi');
    if (!can(tat, PERMISSIONS.PLAN_WEEK, { classId: CP_FT }) || !can(tat, PERMISSIONS.PLAN_WEEK, { classId: MB_FT })) sai.push('toàn hệ thống thiếu plan.week');
    if (!duocSuaLichLop(mb, MB_THUONG) || !duocSuaLichLop(mb, KHAC_THUONG) || !duocSuaLichLop(tat, KHAC_THUONG)) sai.push('lịch lớp thường sai phạm vi');
    if (duocSuaLichLop(mb, MB_FT) || duocSuaLichLop(tat, CP_FT)) sai.push('sửa được lịch lớp FT');
    for (const k of CAM) if (can(tat, k, { classId: MB_FT, studentId: emMb })) sai.push(`có ${k}`);
    assert(!sai.length, sai.join(' | '));
  });

  /* Em mới lớp `lop` (lịch tự tạo bỏ); `luot(no, tuan)` tạo MT ở tuần đó bằng Quản trị. Giao dịch cuộn lại. */
  const thu = <T>(fn: (doiNgay: (n: string) => void) => T): T => {
    const cu = getConfig('demo_date');
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn((n) => { setConfig('demo_date', n); xoaNho(); }); }
    finally { conn.exec('ROLLBACK'); setConfig('demo_date', cu); xoaNho(); }
  };
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const em = (lop: number) => {
    const ten = `BPXL HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `bpxl-${seq}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    return { sid, cy, luot: (no: number, w: string) => svc.createAttempt(P.admin, { studentId: sid, cycleId: cy, attemptNo: no, periodId: pid(w) }).id as number };
  };

  check('BX-3 · xếp / dời MT: BPXL MB tạo MT, dời một kỹ năng, đổi tuần lượt ở MB; lớp CP 403; toàn hệ thống xếp được CP', () => thu(() => {
    const mb = loadPrincipal(idMb); const tat = loadPrincipal(idAll);
    const a = em(MB_FT);
    const e1 = loi(() => svc.createAttempt(mb, { studentId: a.sid, cycleId: a.cy, attemptNo: 1, periodId: pid('2026-10-05') }));
    assert(e1 === null, `BPXL tạo MT: ${e1}`);
    const m1 = one('SELECT id FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = 1', a.cy).id as number;
    const e2 = loi(() => ss.setSkillWeek(mb, m1, 'listening', pid('2026-10-12'), {}));
    assert(e2 === null, `BPXL dời kỹ năng: ${e2}`);
    const e3 = loi(() => svc.setPlanningWeek(mb, m1, pid('2026-10-19'), null, { force: true }));
    assert(e3 === null, `BPXL đổi tuần lượt: ${e3}`);
    const b = em(CP_FT); const n1 = b.luot(1, '2026-10-05');
    /* VAI-0 (N77): BPXL MB xếp / dời lịch lớp CP được. */
    assert(loi(() => ss.setSkillWeek(mb, n1, 'listening', pid('2026-10-12'), {})) === null, 'BPXL MB dời MT lớp CP được (N77)');
    assert(loi(() => svc.createAttempt(mb, { studentId: b.sid, cycleId: b.cy, attemptNo: 2, periodId: pid('2026-10-26') })) === null, 'BPXL MB tạo MT lớp CP được (N77)');
    const e4 = loi(() => ss.setSkillWeek(tat, n1, 'reading', pid('2026-10-12'), {}));
    assert(e4 === null, `BPXL toàn hệ thống dời CP: ${e4}`);
    /* Huỷ / khôi phục lượt: không (`attempt.cancel`). */
    assert(ma(() => svc.huyLuot(mb, m1, {})) === 403, 'BPXL huỷ lượt phải 403');
  }));

  check('BX-3b · RA-2511 Q5 (N63 ②): BPXL Xoá / Khôi phục MỘT kỹ năng chưa có điểm được; kỹ năng có điểm / điểm đang cất → 403; chi nhánh khác 403', () => thu(() => {
    const mb = loadPrincipal(idMb);
    const a = em(MB_FT); const m = a.luot(1, '2026-10-05');
    const sk = (id: number, k: string) => one('SELECT required FROM attempt_skills WHERE attempt_id = ? AND skill = ?', id, k)?.required;
    assert(loi(() => svc.setSkillSkip(mb, m, 'reading', true, 'BPXL xoá')) === null && sk(m, 'reading') === 0, 'BPXL xoá kỹ năng chưa điểm');
    assert(loi(() => svc.setSkillSkip(mb, m, 'reading', false, null)) === null && sk(m, 'reading') === 1, 'BPXL khôi phục kỹ năng chưa điểm');
    svc.saveScore(P.admin, m, 'listening', { rawScore: 30, rawTotal: 40 });
    assert(ma(() => svc.setSkillSkip(mb, m, 'listening', true, 'BPXL xoá')) === 403 && sk(m, 'listening') === 1, 'kỹ năng có điểm: 403, không đổi');
    assert(ma(() => svc.setSkillSkip(mb, m, 'listening', true, 'BPXL xoá', { xoaDiem: true })) === 403, 'Xoá kèm điểm: 403');
    const b = em(CP_FT); const n = b.luot(1, '2026-10-05');
    assert(loi(() => svc.setSkillSkip(mb, n, 'reading', true, 'BPXL xoá')) === null, 'BPXL MB xoá kỹ năng chưa điểm lớp CP được (N77)');
  }));

  check('BX-5 · khoá cuối tuần N15 như Admin: T6 dời MT tuần này → hỏi "Vẫn đổi lịch"; tuần +3 → được', () => thu((doiNgay) => {
    const mb = loadPrincipal(idMb);
    const a = em(MB_FT); const m1 = a.luot(1, '2026-09-14');
    const b = em(MB_FT); const n1 = b.luot(1, '2026-10-12');
    doiNgay('2026-09-18');
    assert(loi(() => ss.setSkillWeek(mb, m1, 'listening', pid('2026-10-05'), {})) === 'Đang khoá đổi lịch MT cuối tuần (T6 – CN) — vẫn đổi lịch?', 'BPXL phải gặp câu hỏi khoá cuối tuần');
    const e = loi(() => ss.setSkillWeek(mb, n1, 'listening', pid('2026-10-05'), {}));
    assert(e === null, `tuần +3 → +4: ${e}`);
  }));

  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (method: string, url: string, cookie: string, body?: unknown) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
    let json: any = null;
    try { json = await res.json(); } catch { /* không thân */ }
    return { status: res.status, json };
  };
  const vao = async (userId: number) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
    return (res.headers.get('set-cookie') ?? '').split(';')[0];
  };

  try {
    const ck = await vao(idMb);

    await checkAsync('BX-4 · lịch lớp qua HTTP: PATCH /classes/:id/progress lớp thường MB 200 (lưu y nguyên); lớp FT MB, lớp thường chi nhánh khác 403', async () => {
      let r = await goi('PATCH', `/classes/${MB_THUONG}/progress`, ck, {});
      assert(r.status === 200, `lớp thường MB: ${r.status} ${r.json?.error}`);
      r = await goi('PATCH', `/classes/${MB_FT}/progress`, ck, {});
      assert(r.status === 403, `lớp FT MB: ${r.status}`);
      r = await goi('PATCH', `/classes/${KHAC_THUONG}/progress`, ck, {});
      assert(r.status === 200, `lớp thường chi nhánh khác (N77 được): ${r.status}`);
    });

    await checkAsync('BX-6 · chỉ xem: sửa điểm, sửa HV, thêm HV, chuyển lớp, báo Case, ghi vi phạm, khôi phục lượt, Phân tích → 403; xem HV CP → 403 / 404', async () => {
      const luot = one(`SELECT id FROM assessment_attempts WHERE class_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY id LIMIT 1`, MB_FT)?.id;
      const luotThuong = one(`SELECT id FROM assessment_attempts WHERE class_id = ? AND status != 'cancelled' ORDER BY id LIMIT 1`, MB_THUONG)?.id;
      const toi = one(`SELECT id FROM classes WHERE branch_id = ? AND status = 'active' AND id != ? AND is_fast_track = 1 ORDER BY id LIMIT 1`, MB, MB_FT)?.id;
      assert(luot && toi && luotThuong, JSON.stringify({ luot, toi, luotThuong }));
      const duong: [string, string, unknown?][] = [
        ['PUT', `/attempts/${luot}/scores/listening`, { rawScore: 20, rawTotal: 40 }],
        ['PUT', `/attempts/${luot}/scores/listening`, { noShow: true }],
        ['PUT', `/regular/attempts/${luotThuong}/scores/listening`, { score: 5, total: 10 }],
        ['PATCH', `/students/${emMb}`, { note: 'BPXL thử' }],
        ['POST', '/intake/commit', { classId: MB_FT, rows: [{ fullName: 'BPXL Ngoài', target: 7, email: emailThu(), dob: '2010-01-01' }] }],
        ['POST', `/students/${emMb}/transfer`, { toClassId: toi, lyDo: 'BPXL thử' }],
        ['POST', '/cases/report', { studentId: emMb, summary: 'BPXL thử báo Case' }],
        ['POST', '/violations', { studentId: emMb, category: 'khac', description: 'BPXL thử', occurredOn: '2026-09-14' }],
        ['GET', '/phan-tich/giao-vien'],
        ['GET', '/phan-tich/ket-qua-thi'],
        ['GET', '/phan-tich/hieu-qua-pa'],
      ];
      const sai: string[] = [];
      for (const [m, u, b] of duong) {
        const r = await goi(m, u, ck, b);
        if (r.status !== 403) sai.push(`${m} ${u}: ${r.status} ${r.json?.error ?? ''}`);
      }
      const r = await goi('GET', `/students/${emCp}`, ck);
      if (r.status !== 403 && r.status !== 404) sai.push(`xem HV CP: ${r.status}`);
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-7 · /my-work rỗng (không việc theo luật); nav Test · Học viên & Lớp · Công việc, trang đầu Kế hoạch Test; Tổng quan MT đọc được', async () => {
      const w = await goi('GET', '/my-work', ck);
      assert(w.status === 200 && !(w.json.dong ?? []).length && !(w.json.groups ?? []).length && w.json.summary.mine === 0, `my-work: ${w.status} ${JSON.stringify(w.json?.summary)}`);
      const s = await goi('GET', '/demo/session', ck);
      const n = s.json?.nav ?? {};
      assert(n.trangDauTest && !n.overview && n.test && n.testPlan && n.students && n.work && n.analysis && n.chiTestSos && !n.tutor && !n.admin && !n.workApprove && !n.workChamDiem,
        `nav: ${JSON.stringify(n)}`);
      const dh: any = await import('../../../shared/domain/dieuHuong.ts');
      const keys = dh.khuVucHienThi(n).map((k: any) => k.key).join();
      assert(keys === 'test,hoc-vien,cong-viec,phan-tich', keys);
      const tq = await goi('GET', `/tong-quan/mock-test?branchId=${MB}`, ck);
      /* BPXL-2: nhánh BPXL — "Bài chưa có điểm" thật (nợ điểm FT), "Chưa xếp lịch MT" cộng ở Kế hoạch Test (null ở đây). */
      assert(tq.status === 200 && tq.json?.chuaXepLich === null && typeof tq.json.oChuaNhap.so === 'number' && !!tq.json.lopCo, `tong-quan/mock-test: ${tq.status} ${tq.json?.error}`);
      const kh = await goi('GET', '/ke-hoach-test/lop', ck);
      assert(kh.status === 200, `Kế hoạch Test: ${kh.status} ${kh.json?.error}`);
    });

    /* N218 (chủ SP 13/12): BPXL xem bảng Test + SOS MỌI chi nhánh; web mặc định chi nhánh mình. */
    const CP = cn('CP');
    const sos = (q: string, ckX = ck) => goi('GET', `/phan-tich/tong-hop?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn${q}`, ckX);
    const khoaCua = async (q: string, ckX = ck) => { const r = await sos(q, ckX); assert(r.status === 200, `${q}: ${r.status} ${r.json?.error}`); return r.json.hang.map((h: any) => h.khoa).sort().join(); };

    await checkAsync('N218-1 · BPXL MB: bảng Test + SOS mọi CN (= Quản trị), lọc CN khác có lượt, ô mở danh sách KHÔNG điểm (N77); lớp của CN khác có trong ô Lớp', async () => {
      const ckQt = await vao(P.admin.userId);
      const [cuaToi, qt] = [await khoaCua(''), await khoaCua('', ckQt)];
      assert(cuaToi === qt && cuaToi.includes(`cn:${CP}`) && cuaToi.includes(`cn:${MB}`), `BPXL ${cuaToi} · QT ${qt}`);
      assert(await khoaCua(`&branchId=${CP}`) === `cn:${CP}`, 'lọc CP');
      const o = await goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn&branchId=${CP}&khoa=tong&cot=luot`, ck);
      assert(o.status === 200 && o.json.n > 0 && o.json.rows.length === o.json.n && o.json.rows.every((x: any) => x.title && x.sub), `ô lượt CP: ${o.status} ${o.json?.error ?? o.json?.n}`);
      /* N77 "ẩn điểm, chỉ lịch" — mọi chi nhánh, cả CN mình: ô lượt, ô SOS, ô kỹ năng (đếm HV), ô lớp thường không trả điểm / band / overall. */
      const CO_DIEM = /"(luotDiem|baiThuong|diemHv|diemCase|ovr|overall|band|kyVong|nguong)":/;
      const oO = (q: string, k = ck) => goi('GET', `/phan-tich/tong-hop/o?tu=2026-01-01&den=2026-12-31&theo=cn&khoa=tong&${q}`, k);
      for (const q of ['ct=ft&cot=luot', `ct=ft&cot=luot&branchId=${MB}`, 'ct=ft&cot=sos1', 'ct=ft&cot=kn:reading', 'ct=thuong&cot=luot']) {
        const r = await oO(q);
        assert(r.status === 200 && !CO_DIEM.test(JSON.stringify(r.json)), `${q}: ${r.status} ${JSON.stringify(r.json).match(CO_DIEM)?.[0] ?? r.json?.error}`);
      }
      assert((await oO('ct=ft&cot=sos1')).json.rows.every((x: any) => x.sub.endsWith('SOS 1')), 'ô SOS 1: mức SOS ở dòng');
      assert(CO_DIEM.test(JSON.stringify((await oO('ct=ft&cot=luot', ckQt)).json)), 'Quản trị vẫn thấy điểm');
      /* N57: dòng HV ngoài chi nhánh gán không link hồ sơ, HV thuộc chi nhánh mình vẫn có — kể cả khi lọc "Tất cả". Đối chiếu từng dòng với `can`. */
      const goc = loadPrincipal(idMb);
      for (const q of ['', `&branchId=${CP}`, `&branchId=${MB}`]) {
        const rows = (await oO(`ct=ft&cot=luot${q}`)).json.rows as any[];
        const sai = rows.filter((x) => !!x.href !== can(goc, PERMISSIONS.ATTEMPT_VIEW, { studentId: one('SELECT student_id s FROM assessment_attempts WHERE id = ?', x.id).s }));
        assert(rows.length > 0 && !sai.length, `link hồ sơ "${q}": ${sai.length}/${rows.length} dòng sai`);
        const coLink = rows.filter((x) => x.href).length;
        assert(q.endsWith(`=${CP}`) ? coLink === 0 : q ? coLink > 0 : coLink > 0 && coLink < rows.length, `"${q}": ${coLink}/${rows.length} dòng có link`);
      }
      assert(((await oO('ct=ft&cot=luot', ckQt)).json.rows as any[]).every((x) => x.href), 'Quản trị: mọi dòng có link');
      const lop = await goi('GET', `/ref/classes?muc=test-sos&branchId=${CP}&kieu=khoang&tu=2026-01-01&den=2026-12-31`, ck);
      assert(lop.status === 200 && lop.json.some((c: any) => c.id === CP_FT), `ô Lớp CP: ${lop.status} ${lop.json?.length}`);
    });

    await checkAsync('N218-2 · chỉ mở bảng này: danh sách Case 403, ô Lớp thường (không muc) vẫn theo CN gán, Lịch / HV CP không nới', async () => {
      const x = await goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn&khoa=tong&cot=case`, ck);
      assert(x.status === 403, `danh sách Case: ${x.status} ${x.json?.error}`);
      const hvCase = await goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn&khoa=tong&cot=hvCoCase&branchId=${MB}`, ck);
      assert(hvCase.status === 403, `HV có Case: ${hvCase.status} ${hvCase.json?.error}`);
      const bang = (await sos('')).json;
      assert(bang.tongKhongCase === true && bang.hang.every((h: any) => h.khongCase === true), 'BPXL: ô Case không bấm được');
      const lop = await goi('GET', `/ref/classes?branchId=${CP}`, ck);
      assert(lop.status === 200 && lop.json.length === 0, `ô Lớp CP không muc: ${lop.json?.length}`);
      const hv = await goi('GET', `/students/${emCp}`, ck);
      assert(hv.status === 403 || hv.status === 404, `HV CP: ${hv.status}`);
    });

    await checkAsync('N218-3 · Admin / Lead TVV chi nhánh MB: chỉ CN mình phụ trách, lọc CN khác rỗng; TVV 403', async () => {
      for (const role of ['office_admin', 'lead_consultant'] as const) {
        seq += 1;
        const id = accounts.createAccount(P.admin, { email: `n218.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n218', fullName: `Thử N218 ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId;
        const k = await vao(id);
        assert(await khoaCua('', k) === `cn:${MB}`, `${role}: ${await khoaCua('', k)}`);
        assert(await khoaCua(`&branchId=${CP}`, k) === '', `${role} lọc CP`);
        const o = await goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn&khoa=tong&cot=case`, k);
        assert(o.status === 200, `${role} danh sách Case: ${o.status} ${o.json?.error}`);
      }
      seq += 1;
      const tvv = accounts.createAccount(P.admin, { email: `n218.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n218', fullName: 'Thử N218 TVV', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId;
      const r = await sos('', await vao(tvv));
      assert(r.status === 403, `TVV: ${r.status}`);
    });

    /* PTA 14/12: người kiêm vai — bảng mọi CN; danh sách Case lọc theo phạm vi Phân tích thật (không 403), CN ngoài phạm vi chỉ có số. */
    await checkAsync('N218-5 · kiêm BPXL + Lead TVV MB: "Tất cả" trả Case của riêng MB; CP 403, ô CP không bấm được, không điểm', async () => {
      seq += 1;
      const id = accounts.createAccount(P.admin, { email: `n218.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n218', fullName: 'Thử N218 kiêm', roles: [{ role: 'scheduler', branches: ['MB'] }, { role: 'lead_consultant', branches: ['MB'] }] }).userId;
      const k = await vao(id);
      const bang = (await sos('', k)).json;
      const hang = new Map<string, any>(bang.hang.map((h: any) => [h.khoa, h]));
      assert(hang.get(`cn:${CP}`)?.khongCase === true && !hang.get(`cn:${MB}`)?.khongCase && bang.tongKhongCase === true, `cờ ô Case: ${JSON.stringify(bang.hang.map((h: any) => [h.khoa, h.khongCase]))}`);
      const ds = (q: string, k2 = k) => goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=cn&khoa=tong${q}`, k2);
      for (const cot of ['case', 'hvCoCase']) {
        const [tatCa, mb, cp] = [await ds(`&cot=${cot}`), await ds(`&cot=${cot}&branchId=${MB}`), await ds(`&cot=${cot}&branchId=${CP}`)];
        assert(tatCa.status === 200 && mb.status === 200 && cp.status === 403, `${cot}: Tất cả ${tatCa.status}, MB ${mb.status}, CP ${cp.status}`);
        const ids = (r: any) => r.json.rows.map((x: any) => x.id).join();
        assert(mb.json.n > 0 && ids(tatCa) === ids(mb), `${cot}: Tất cả ${tatCa.json.n} · MB ${mb.json.n}`);
      }
      /* G-10 ở "Tất cả": ô Case nào BẤM được (dòng / Tổng không `khongCase`) thì danh sách dài đúng bằng số trên ô; dòng gộp hai chi nhánh không bấm được. */
      let soO = 0;
      for (const theo of ['cn', 'tuan', 'dot']) {
        const b = (await goi('GET', `/phan-tich/tong-hop?ct=ft&tu=2026-01-01&den=2026-12-31&theo=${theo}`, k)).json;   // `sos` đã kèm theo=cn
        const dong = [...b.hang.flatMap((h: any) => [h, ...(h.con ?? [])]), { khoa: 'tong', o: b.tong, khongCase: b.tongKhongCase }];
        assert(b.tongKhongCase === true, `${theo}: ô Tổng gộp CP + MB không bấm được`);
        for (const h of dong.filter((x: any) => !x.khongCase)) for (const cot of ['case', 'hvCoCase']) {
          if (!h.o[cot]) continue;
          const r = await goi('GET', `/phan-tich/tong-hop/o?ct=ft&tu=2026-01-01&den=2026-12-31&theo=${theo}&khoa=${encodeURIComponent(h.khoa)}&cot=${cot}`, k);
          assert(r.status === 200 && r.json.rows.length === h.o[cot], `${theo} ${h.khoa} ${cot}: ô ${h.o[cot]} · danh sách ${r.json.rows?.length} (${r.status})`);
          soO += 1;
        }
      }
      assert(soO > 0, 'không có ô Case nào bấm được để so');
      const luotCp = await ds(`&cot=luot&branchId=${CP}`);
      assert(luotCp.status === 200 && !JSON.stringify(luotCp.json).includes('luotDiem'), `ô lượt CP: ${luotCp.status}`);
      assert(JSON.stringify((await ds(`&cot=luot&branchId=${MB}`)).json).includes('luotDiem'), 'CN mình (Lead TVV) vẫn thấy điểm');
    });

    /* Rà bảo mật PTA: qua tuyến CHỈ Bàn giao / Trao đổi với PH, và chỉ khi được đọc nội dung CHÍNH việc đó — BPXL xem khung tuyến không kèm quyền đó. */
    await checkAsync('N218-4 · BPXL: bình luận qua tuyến (?tuyen=) — được đọc nội dung bước → 200; không → 403 (CN mình lẫn CN khác; phối hợp SOS); "@" ở việc X không mở việc Y', async () => {
      const ty: any = await import('../yThuc/tuyen.ts');
      xoaNho();
      const tuyen = ty.dungTuyenLo(loadPrincipal(idMb), all(`SELECT 'chuyen_lop' AS loai, CAST(id AS TEXT) AS khoa FROM lenh_chuyen_lop`));
      const ds: { loai: string; id: number; tuyen: string }[] = [];
      for (const tu of tuyen) for (const b of tu.buoc) {
        if (b.viec?.xem && (b.viec.loai === 'ban_giao' || b.viec.loai === 'bao_ph') && !ds.some((x) => x.loai === b.viec.loai && x.id === b.viec.id)) ds.push({ loai: b.viec.loai, id: b.viec.id, tuyen: b.viec.xem });
      }
      assert(ds.some((x) => x.loai === 'ban_giao') && ds.some((x) => x.loai === 'bao_ph'), `seed: cần bước Bàn giao và Trao đổi với PH chỉ xem (${ds.map((x) => x.loai)})`);
      for (const x of ds) {
        const r = await goi('GET', `/binh-luan/${x.loai}/${x.id}?tuyen=${x.tuyen}`, ck);
        assert(r.status === 403, `${x.loai}:${x.id} qua tuyến: ${r.status} ${r.json?.error ?? JSON.stringify(r.json).slice(0, 80)}`);
      }
      /* Ca ĐỌC ĐƯỢC: người đã ghi "Chưa liên hệ được" (có mặt ở bước) nhưng việc không còn của họ — cổng việc 403, qua tuyến đọc được. */
      const cu = ds.find((v) => v.loai === 'bao_ph' && !one(`SELECT 1 AS x FROM viec_bao_ph_lan WHERE viec_id = ? AND ket_qua != 'da_bao'`, v.id))!;
      const ckCu = await vao(idAll);
      try {
        conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?)`)
          .run(cu.id, new Date().toISOString().slice(0, 10), idAll, new Date().toISOString());
        xoaNho();
        const [thang, qua] = [await goi('GET', `/binh-luan/bao_ph/${cu.id}`, ckCu), await goi('GET', `/binh-luan/bao_ph/${cu.id}?tuyen=${cu.tuyen}`, ckCu)];
        assert(thang.status === 403 && qua.status === 200, `người giữ cũ: cổng việc ${thang.status} · qua tuyến ${qua.status} ${qua.json?.error ?? ''}`);
      } finally { conn.prepare(`DELETE FROM viec_bao_ph_lan WHERE viec_id = ? AND ghi_boi = ?`).run(cu.id, idAll); xoaNho(); }
      /* Phối hợp SOS: BPXL có mặt trong tuyến (theo dõi việc chính) thấy khung — trao đổi GVCN–GVBM không mở (N57 / N63 ⑤). */
      const { laViecTvvBaoPh } = await import('../../../shared/domain/sos.ts');   // dòng nguồn của TVV không phải việc `phoi_hop` (400)
      const ph = all(`SELECT id, attempt_id a, kind FROM sos_coordination_actions WHERE status = 'pending' AND kind NOT LIKE 'meeting%' ORDER BY id`).find((x) => !laViecTvvBaoPh(x.kind));
      const ckAll = await vao(idAll);
      try {
        conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('sos', ?, ?, 'tay', ?)`).run(ph.a, idAll, new Date().toISOString());
        xoaNho();
        const khung = await goi('GET', `/tuyen/phoi_hop/${ph.a}`, ckAll);
        assert(khung.status === 200, `khung tuyến SOS: ${khung.status} ${khung.json?.error}`);
        const r = await goi('GET', `/binh-luan/phoi_hop/${ph.id}?tuyen=phoi_hop:${ph.a}`, ckAll);
        assert(r.status === 403, `phoi_hop qua tuyến: ${r.status} ${r.json?.error}`);
      } finally { conn.prepare('DELETE FROM viec_theo_doi WHERE user_id = ?').run(idAll); }
      /* "@" ở Bàn giao X → vào Theo dõi X, đọc X; Trao đổi với PH (việc khác) vẫn 403. */
      const x = ds.find((v) => v.loai === 'ban_giao')!; const y = ds.find((v) => v.loai === 'bao_ph')!;
      const truoc = one('SELECT COALESCE(MAX(id), 0) i FROM viec_binh_luan').i as number;
      try {
        const g = await goi('POST', `/binh-luan/${x.loai}/${x.id}`, await vao(P.admin.userId), { noiDung: 'N218 nhắc', nhac: [idAll] });
        assert(g.status === 200, `admin "@": ${g.status} ${g.json?.error}`);
        xoaNho();
        const [rx, ry] = [await goi('GET', `/binh-luan/${x.loai}/${x.id}`, ckAll), await goi('GET', `/binh-luan/${y.loai}/${y.id}?tuyen=${y.tuyen}`, ckAll)];
        assert(rx.status === 200 && ry.status === 403, `X ${rx.status} ${rx.json?.error ?? ''} · Y ${ry.status}`);
      } finally {
        conn.prepare('DELETE FROM viec_binh_luan WHERE id > ?').run(truoc);
        conn.prepare('DELETE FROM viec_theo_doi WHERE user_id = ?').run(idAll);
      }
    });

    /* ---------------------------------------------------------------- PTA rà #1923 */
    const HOI = 'Đang khoá đổi lịch MT cuối tuần (T6 – CN) — vẫn đổi lịch?';
    const knCua = (k: string) => (k.startsWith('writing') ? 'writing' : k);
    const coDiem = one(`SELECT s.attempt_id a, s.skill k FROM assessment_scores s JOIN assessment_attempts t ON t.id = s.attempt_id
        WHERE t.class_id = ? AND t.kind = 'mock' AND t.status != 'cancelled' AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL) ORDER BY s.id LIMIT 1`, MB_FT);
    const luotMb = one(`SELECT id FROM assessment_attempts WHERE class_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY id LIMIT 1`, MB_FT)?.id as number;
    const luotThuongMb = one(`SELECT id FROM assessment_attempts WHERE class_id = ? AND status != 'cancelled' ORDER BY id LIMIT 1`, MB_THUONG)?.id as number;
    const sai403 = async (ds: [string, string, unknown?][], ckX = ck) => {
      const sai: string[] = [];
      for (const [m, u, b] of ds) {
        const x = await goi(m, u, ckX, b);
        if (x.status !== 403) sai.push(`${m} ${u}: ${x.status} ${x.json?.error ?? ''}`);
      }
      return sai;
    };

    await checkAsync('BX-8 · (1) huỷ điểm hai chiều / vắng lớp thường qua HTTP → 403 (canRequest = qlDiem); Vắng MT được (N161)', async () => {
      assert(coDiem && luotMb && luotThuongMb, JSON.stringify({ coDiem, luotMb, luotThuongMb }));
      const sai = await sai403([
        ['POST', `/attempts/${coDiem.a}/skills/${knCua(coDiem.k)}/huy-diem`, { huy: true, lyDo: 'BPXL thử' }],
        ['POST', `/attempts/${coDiem.a}/skills/${knCua(coDiem.k)}/huy-diem`, { huy: false }],
        ['PUT', `/regular/attempts/${luotThuongMb}/scores/listening`, { noShow: true, lyDo: 'BPXL thử' }],
      ]);
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-9 · (2)(4) S Ex: tạo lượt trống 200; tạo kèm điểm / nhận xét, chấm, chi nhánh khác 403; xoá / khôi phục lượt trống 200, lượt đã chấm 403', async () => {
      const tuan = '2026-09-14';   // tuần demo (thứ Hai — ngoài khoá N15); điểm chỉ nhận tới tuần này
      const sai = await sai403([
        ['POST', '/s-expert', { studentId: emMb, tuan, diem: 6.5 }],
        ['POST', '/s-expert', { studentId: emMb, tuan, nhanXet: 'BPXL thử' }],
      ]);
      let x = await goi('POST', '/s-expert', ck, { studentId: emMb, tuan });
      if (x.status !== 200 || !x.json?.id) sai.push(`tạo lượt trống: ${x.status} ${x.json?.error}`);
      const id = x.json?.id;
      if (id) {
        sai.push(...await sai403([['PUT', `/s-expert/${id}`, { diem: 6.5 }]]));
        x = await goi('DELETE', `/s-expert/${id}`, ck);
        if (x.status !== 200) sai.push(`xoá lượt trống: ${x.status} ${x.json?.error}`);
        x = await goi('POST', `/s-expert/${id}/khoi-phuc`, ck);
        if (x.status !== 200) sai.push(`khôi phục lượt trống: ${x.status} ${x.json?.error}`);
      }
      const chamRoi = sEx.themSEx(P.admin, { studentId: emMb, tuan, diem: 6.5 }).id as number;
      sai.push(...await sai403([['DELETE', `/s-expert/${chamRoi}`]]));
      sEx.xoaSEx(P.admin, chamRoi);
      sai.push(...await sai403([['POST', `/s-expert/${chamRoi}/khoi-phuc`]]));
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-10 · (3) + N63 ②: khôi phục lượt MT ĐÃ CÓ ĐIỂM (cất) / kết quả MT: 403 cả khi công tắc "Mở sửa lịch Test" TẮT lẫn BẬT; lượt chưa điểm khôi phục được', async () => {
      const a = em(MB_FT); const m = a.luot(1, '2026-09-14');
      svc.saveScore(P.admin, m, 'listening', { rawScore: 30, rawTotal: 40 });
      svc.huyLuot(P.admin, m, {});
      const sai = await sai403([['POST', `/attempts/${m}/reopen`, {}], ['POST', `/attempts/${m}/khoi-phuc-ket-qua`, {}]]);
      const cu = getConfig(KHOA_MO_SUA_LICH_TEST);
      setConfig(KHOA_MO_SUA_LICH_TEST, JSON.stringify({ bat: true, nguoi: 'Thử', luc: '2026-09-14T00:00:00.000Z' })); xoaNho();
      try {
        sai.push(...(await sai403([['POST', `/attempts/${m}/reopen`, {}], ['POST', `/attempts/${m}/khoi-phuc-ket-qua`, {}]])).map((y) => `BẬT: ${y}`));
        if (ma(() => svc.reopenAttempt(loadPrincipal(idMb), m)) !== 403) sai.push('BẬT: reopenAttempt (dịch vụ) không 403');
      } finally { setConfig(KHOA_MO_SUA_LICH_TEST, cu ?? JSON.stringify({ bat: false })); xoaNho(); }
      /* N63 ②: lượt chưa có điểm — BPXL khôi phục được; lượt lớp khác chi nhánh vẫn 403. */
      const b = em(MB_FT); const m2 = b.luot(1, '2026-10-19');
      svc.huyLuot(P.admin, m2, {});
      const r = await goi('POST', `/attempts/${m2}/reopen`, ck, {});
      if (r.status !== 200) sai.push(`khôi phục lượt chưa điểm: ${r.status} ${r.json?.error ?? ''}`);
      const c = em(CP_FT); const m3 = c.luot(1, '2026-10-19');
      svc.huyLuot(P.admin, m3, {});
      const r3 = await goi('POST', `/attempts/${m3}/reopen`, ck, {});   // VAI-0 (N77): lịch mọi chi nhánh — lượt chưa điểm lớp CP khôi phục được
      if (r3.status !== 200) sai.push(`CP lượt chưa điểm: ${r3.status} ${r3.json?.error ?? ''}`);
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-11 · đường ghi điểm / nhận xét / hạn / bỏ kỹ năng / HV / lớp / Ý thức / duyệt / chi nhánh khác → 403', async () => {
      const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, emMb)?.id;
      const xuLy = one(`SELECT m.id FROM discipline_measures m JOIN enrollments e ON e.student_id = m.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
          WHERE c.branch_id = ? ORDER BY m.id LIMIT 1`, MB)?.id;
      const yc = one(`SELECT id FROM yeu_cau_duyet WHERE trang_thai = 'cho' ORDER BY id LIMIT 1`)?.id;
      assert(cy && xuLy && yc, `thiếu dữ liệu: ${JSON.stringify({ cy, xuLy, yc })}`);
      const sai = await sai403([
        ['PUT', `/attempts/${luotMb}/scores/speaking/phu-trach`, { nhanXetPhuTrach: 'BPXL thử' }],
        ['PUT', `/attempts/${luotMb}/scores/writing1`, { nhanXet: 'BPXL thử nhận xét' }],
        ['PUT', '/cham/gv-cham-cot', { classId: MB_FT, dot: 'mt1', gv: P.admin.userId }],
        ['POST', `/attempts/${luotMb}/skills/listening/deadline`, { deadline: '2026-10-30', reason: 'BPXL thử' }],
        ['POST', `/attempts/${luotMb}/deadline`, { deadline: '2026-10-30', reason: 'BPXL thử' }],
        ['POST', `/students/${emMb}/status`, { status: 'inactive', reason: 'BPXL thử' }],
        ['POST', `/students/${emMb}/xoa`, {}],
        ['PATCH', `/cycles/${cy}`, { targetScore: 7 }],
        ['PATCH', `/classes/${MB_FT}/thong-tin`, {}],
        ['PUT', `/classes/${MB_FT}/teachers`, { slots: [] }],
        ['POST', '/classes', { branchId: MB, chuongTrinh: 'FT', loTrinh: 'LT1', so: '991' }],
        ['POST', `/y-thuc/xu-ly/${xuLy}/gui`, {}],
        ['POST', `/yeu-cau/${yc}/duyet`, {}],
      ]);
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-12 · (5) Case + Kết quả đầu ra: /cases rỗng, /cases/:id 403, /classes/:FT/ket-qua-dau-ra 403', async () => {
      const cs = one(`SELECT id FROM sos_cases WHERE goc_class_id = ? ORDER BY id LIMIT 1`, MB_FT)?.id;
      assert(cs, 'demo cần Case ở MB FT 101');
      const ds = await goi('GET', '/cases', ck);
      const sai: string[] = [];
      if (ds.status !== 200 || (ds.json?.rows ?? []).length) sai.push(`/cases: ${ds.status} ${(ds.json?.rows ?? []).length} dòng`);
      sai.push(...await sai403([['GET', `/cases/${cs}`], ['GET', `/classes/${MB_FT}/ket-qua-dau-ra`]]));
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-13 · (6) thi lại / xoá MT đã có điểm: 403 ngay (trước câu hỏi), không ghi gì', async () => {
      const dem = () => one('SELECT COUNT(*) n FROM assessment_scores WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL)', coDiem.a).n as number;
      const truoc = dem();
      const sai = await sai403([
        ['POST', '/ke-hoach-test/thi-lai', { attemptId: coDiem.a, skills: [knCua(coDiem.k)], periodId: pid('2026-10-26') }],
        ['POST', `/attempts/${coDiem.a}/xoa`, {}],
      ]);
      if (dem() !== truoc) sai.push(`điểm đổi ${truoc} → ${dem()}`);
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('BX-14 · vai ghép GV lớp A + BPXL: ghi điểm lớp B 403 (Vắng MT lớp B được — N161); /my-work giữ việc của vai GV; không trang đầu Kế hoạch Test', async () => {
      const id = accounts.createAccount(P.admin, { email: `bpxl.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-bpxl', fullName: 'Thử BPXL GV',
        roles: [{ role: 'teacher', branches: ['MB'] }, { role: 'scheduler', branches: ['MB'] }] }).userId as number;
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,0,'2026-01-01','active',?)`)
        .run(id, MB_FT, 'listening', '2026-09-14T00:00:00.000Z');
      xoaNho();
      const lopB = one(`SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE c.branch_id = ? AND c.id != ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, MB, MB_FT)?.id;
      assert(lopB, 'thiếu lượt lớp B');
      const ckGv = await vao(id);
      const sai = await sai403([['PUT', `/attempts/${lopB}/scores/listening`, { rawScore: 20, rawTotal: 40 }]], ckGv);
      const w = await goi('GET', '/my-work', ckGv);
      if (w.status !== 200 || !(w.json?.dong ?? []).length) sai.push(`/my-work GV + BPXL: ${w.status} ${(w.json?.dong ?? []).length} dòng`);
      const s = await goi('GET', '/demo/session', ckGv);
      if (s.json?.nav?.trangDauTest) sai.push('GV + BPXL vẫn trang đầu Kế hoạch Test');
      assert(!sai.length, sai.join(' | '));
    });

    check('BX-15 · N15 như Admin: T6 xếp mới MT, hàng loạt, thêm S Ex tuần này → câu hỏi "Vẫn đổi lịch"', () => thu((doiNgay) => {
      const mb = loadPrincipal(idMb);
      const a = em(MB_FT); a.luot(1, '2026-09-14');
      const b = em(MB_FT);
      doiNgay('2026-09-18');
      const tuan = Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((k) => [k, pid('2026-09-21')]));
      assert(loi(() => kh.xepMoi(mb, { studentId: b.sid, attemptNo: 1, tuan, force: true })) === HOI, 'xếp mới');
      let kq: any = null;
      const e = loi(() => { kq = kh.xepHangLoat(mb, { classId: MB_FT, attemptNo: 2, studentIds: [a.sid], tuan, force: true }, '2026-09-18'); });
      assert(e === HOI || JSON.stringify(kq ?? {}).includes(HOI), `hàng loạt: ${e} ${JSON.stringify(kq)?.slice(0, 200)}`);
      assert(loi(() => sEx.themSEx(mb, { studentId: a.sid, tuan: '2026-09-14' })) === HOI, 'thêm S Ex');
    }));

    await checkAsync('N218-6 · web: kiêm BPXL + vai khác một CN vẫn chọn được mọi CN ở Test + SOS (mặc định CN mình); ngoài phạm vi vai kia ẩn khối PA; tab khác bỏ chọn', () => {
      const xl = { role: 'scheduler', branchId: 1 }, lead = { role: 'lead_consultant', branchId: 1 };
      const f = (o: Partial<Parameters<typeof chiNhanhPhanTich>[0]>) => { const r = chiNhanhPhanTich({ vai: [xl, lead], chiTestSos: false, tabSos: true, nhieuCn: false, cn: null, macDinh: null, ...o }); return `${r.branchId} ${r.moiCn} ${r.anPhanRieng}`; };
      const ra = [f({}), f({ cn: '3' }), f({ cn: 'all' }), f({ tabSos: false, cn: '3' }), f({ vai: [xl], chiTestSos: true }),
        f({ vai: [xl, { role: 'manager', branchId: null }], cn: '3' }), f({ vai: [lead], cn: '3' })].join(' | ');
      assert(ra === '1 true false | 3 true true | null true true | null false false | 1 true true | 3 true false | 3 false false', ra);
    });

    await checkAsync('BX-16 · đăng ký vai Chuyên viên Xếp lịch (không chi nhánh) → chờ duyệt, chưa có vai', async () => {
      const email = `bpxl.dk${accounts.EMAIL_SUFFIX}`;
      const x = await goi('POST', '/auth/register', '', { email, password: 'matkhau-bpxl-dk', fullName: 'Thử BPXL Đăng ký', role: 'scheduler', branches: [] });
      assert(x.status === 200 && x.json?.pending, `đăng ký: ${x.status} ${x.json?.error}`);
      const u = one('SELECT id, approval_state s, requested_role r FROM users WHERE email = ?', email);
      const g = one('SELECT COUNT(*) n FROM user_roles WHERE user_id = ?', u?.id).n;
      assert(u?.s === 'pending' && u.r === 'scheduler' && g === 0, JSON.stringify({ u, g }));
    });
  } finally {
    may.close();
    xoaNho();
  }
}
