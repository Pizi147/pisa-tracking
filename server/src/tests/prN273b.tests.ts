/**
 * PHÉP KIỂM PR-54 (N273 c14 · 23 · 24, chủ SP 18/12) — mọi ca ghi chạy trong giao dịch cuộn lại:
 *  c14 vi phạm của HV vừa chuyển lớp → GVCN lớp mới, hạn tính lại từ ngày vào lớp (sửa N140 / N83 / N219 A3 riêng việc vi phạm)
 *  23 Khôi phục lần thu hồi: tin cho GVCN + "✓ · Hoàn tác" (đảo y nguyên)
 *  24 báo cáo PH tháng bỏ đợt mở sau ngày lớp kết thúc · "Lớp của tôi" có lớp chỉ còn việc của tôi
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN273bTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays, classId } = t;
  console.log('\nPR-54 · N273 c14 · 23 · 24');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const { nguoiGiuYThuc, trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const { lamXuLyDuocGiao } = await import('../yThuc/access.ts');
  const { xemGiaoViec } = await import('../worklist/giaoViec.ts');
  const { tuyenCuaViec } = await import('../yThuc/tuyen.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  if (!conn) return;
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string | null, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { if (homNay) setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };

  /* c14: lớp X, Y cùng chi nhánh; GVCN A (X), B (Y); HV chuyển X → Y ngày T. */
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B] = (conn.prepare(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 2`).all(MB) as any[])
    .map((r) => r.user_id as number);
  const NOW = new Date().toISOString();
  const T = '2026-11-23';
  const dungLop = () => {
    const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
      startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
    const X = lop(`MB N273b-${Math.random().toString(36).slice(2, 6)}`), Y = lop(`MB N273b-${Math.random().toString(36).slice(2, 6)}`);
    for (const [u, l] of [[A, X], [B, Y]]) run(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-09-01', 'active', ?)`, u, l, NOW);
    const ten = `Thử N273b ${Math.random().toString(36).slice(2, 6)}`;
    const sid = Number(run(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
      `PISA-N273b-${ten.slice(-4)}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    run(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`, sid, X, T, NOW);
    run(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, Y, T, NOW);
    return { X, Y, sid };
  };

  check('N273 c14 · vi phạm ở lớp X (yêu cầu xử lý), HV chuyển sang Y trước hạn → việc Xử lý vi phạm về GVCN Y (không khoá người cũ), hạn tính lại từ ngày vào Y', thu('2026-11-25', () => {
    const { X, sid } = dungLop();
    run(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-20', '2026-11-20', ?, '', 1, ?)`, sid, X, A, NOW);
    xoaNho();
    const ems = trangThaiYThuc([sid], '2026-11-25');
    const e = ems.get(sid)!;
    assert(e.soBatBuoc > 0 && e.gocXl === X, `có việc, lớp gốc X: ${e.soBatBuoc} ${e.gocXl}`);
    assert(!nguoiGiuYThuc(ems, '2026-11-25').has(`x:${sid}`), `không khoá A: ${JSON.stringify([...nguoiGiuYThuc(ems, '2026-11-25')])}`);
    assert(!!e.hanXl && e.hanXl >= T, `hạn tính từ ngày vào Y (${T}): ${e.hanXl}`);
  }));

  check('N273 c14 · lần xử lý Head đã duyệt (chờ "Đã thực hiện") trước khi chuyển → về GVCN Y, hạn tính lại từ ngày vào Y', thu('2026-11-25', () => {
    const { X, sid } = dungLop();
    const v = Number(run(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-10', '2026-11-10', ?, '', 1, ?)`, sid, X, A, NOW).lastInsertRowid);
    const m = Number(run(`INSERT INTO discipline_measures (student_id, kind, status, quyet_luc, created_at, created_by) VALUES (?, 'report_1', 'da_duyet', '2026-11-12T03:00:00Z', ?, ?)`,
      sid, NOW, A).lastInsertRowid);
    run(`INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)`, m, v, A, NOW);
    run(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, trang_thai, tao_luc, xu_ly_luc)
        VALUES ('y_thuc', 'y_thuc', 'discipline_measure', ?, ?, ?, 'duyet', '2026-11-11T03:00:00Z', '2026-11-12T03:00:00Z')`, m, sid, A);   // thẻ Head đã duyệt (Tuyến)
    xoaNho();
    const ems = trangThaiYThuc([sid], '2026-11-25');
    const d = ems.get(sid)!.daDuyet.find((x) => x.id === m);
    assert(!!d && d.goc === X, `có việc Đã thực hiện, lớp gốc X: ${JSON.stringify(d)}`);
    assert(!nguoiGiuYThuc(ems, '2026-11-25').has(`d:${m}`), 'không khoá A');
    assert(!!d!.han && d!.han >= T, `hạn từ ngày vào Y: ${d!.han}`);
    /* Bấm thử PR-54: GVCN cũ không còn làm được; Tuyến + panel cùng hạn mới; việc xong sau khi chuyển giữ hạn lúc làm. */
    const pA = (xoaNho(), loadPrincipal(A));
    assert(!lamXuLyDuocGiao(pA, one('SELECT * FROM discipline_measures WHERE id = ?', m)), 'GVCN cũ (A) không làm được "Đã thực hiện"');
    xoaNho();
    const b = tuyenCuaViec(loadPrincipal(B), 'da_thuc_hien', m)?.buoc.find((x: any) => x.khoa === 'thuc_hien');
    assert(b?.han === d!.han, `Tuyến cùng hạn ${d!.han}: ${b?.han}`);
    run(`UPDATE discipline_measures SET status = 'done', performed_on = '2026-11-26', confirmed_by = ?, confirmed_at = ? WHERE id = ?`, B, NOW, m);
    xoaNho();
    const k = xemGiaoViec(loadPrincipal(B), 'da_thuc_hien', m);
    assert(k.han === d!.han, `việc xong giữ hạn lúc làm ${d!.han}: ${k.han}`);
  }));

  check('N273 c14 · HV không còn lớp nào (lớp gốc kết thúc) → vẫn GVCN lớp gốc (N71)', thu('2026-11-25', () => {
    const { X, Y, sid } = dungLop();
    run(`DELETE FROM enrollments WHERE student_id = ? AND class_id = ?`, sid, Y);
    run(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-20', '2026-11-20', ?, '', 1, ?)`, sid, X, A, NOW);
    xoaNho();
    const ems = trangThaiYThuc([sid], '2026-11-25');
    assert(nguoiGiuYThuc(ems, '2026-11-25').get(`x:${sid}`) === A, `A giữ: ${JSON.stringify([...nguoiGiuYThuc(ems, '2026-11-25')])}`);
  }));

  /* 23: dựng HV + vi phạm + lần xử lý như R50-7. */
  const moiEm = (): number => {
    const ten = `N273b HV ${Math.random().toString(36).slice(2, 8)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n273b-${ten}` });
    const st = one('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return st.id as number;
  };
  const tin = (uid: number, khoa: string) => one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ?', uid, khoa).n as number;

  check('N273 23 · Head Khôi phục lần đã thu hồi → tin cho GVCN; Hoàn tác (người vừa bấm) → về Đã thu hồi, thẻ + tin thu hồi trả lại, tin khôi phục gỡ; người khác 400', thu(null, () => {
    const sid = moiEm();
    const v = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'homework', ten: 'Không làm bài', occurredOn: addDays(TODAY, -1) }).violation.id;
    const id = xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: [v], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' }).id as number;
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    const GV = P.coreTeacher.userId;
    assert(tin(GV, `yt-thu-hoi:${id}`) === 1, 'nền: tin thu hồi cho người lập');
    xoaNho(); xu.khoiPhucThuHoi(P.mbManager, id);
    assert(one('SELECT status FROM discipline_measures WHERE id = ?', id).status === 'done', 'về done');
    assert(tin(GV, `yt-khoi-phuc:${id}`) === 1 && tin(GV, `yt-thu-hoi:${id}`) === 0, 'GVCN nhận tin khôi phục, tin thu hồi rút');
    assert(ma(() => xu.hoanTacKhoiPhucThuHoi(P.coreTeacher, id)) === 400, 'người khác Hoàn tác → 400');
    xoaNho(); xu.hoanTacKhoiPhucThuHoi(P.mbManager, id);
    assert(one('SELECT status FROM discipline_measures WHERE id = ?', id).status === 'thu_hoi', 'Hoàn tác → Đã thu hồi');
    assert(one(`SELECT COUNT(*) AS n FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'duyet'`, id).n === 1, 'thẻ thu hồi về duyet');
    assert(tin(GV, `yt-thu-hoi:${id}`) === 1 && tin(GV, `yt-khoi-phuc:${id}`) === 0, `tin thu hồi trả lại, tin khôi phục gỡ: ${tin(GV, `yt-thu-hoi:${id}`)} ${tin(GV, `yt-khoi-phuc:${id}`)} ${JSON.stringify(conn.prepare('SELECT user_id, dedup_key FROM notifications WHERE dedup_key LIKE ?').all('yt-%:' + id))}`);
    xoaNho(); xu.khoiPhucThuHoi(P.mbManager, id);
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    assert(tin(GV, `yt-khoi-phuc:${id}`) === 0, 'thu hồi lại: tin "đã khôi phục" cũ gỡ');
    xoaNho(); xu.khoiPhucThuHoi(P.coreTeacher, id);
    assert(tin(GV, `yt-khoi-phuc:${id}`) === 0 && one('SELECT status FROM discipline_measures WHERE id = ?', id).status === 'done', 'GVCN tự khôi phục: không tin cho mình');
    assert(/khoi-phuc\/hoan-tac/.test(doc('server/src/routes/index.ts')) && /khoi-phuc\/hoan-tac/.test(doc('web/src/modules/yThuc/XemXuLyPanel.tsx')), 'route + web gọi Hoàn tác');
  }));

  check('N273 24 · lớp đã kết thúc: báo cáo PH tháng bỏ đợt mở sau ngày kết thúc, giữ đợt mở trước', thu(null, () => {
    const c = one(`SELECT * FROM classes WHERE programme_code IS NOT NULL AND status != 'finished' ORDER BY id LIMIT 1`);
    const mo = bc.dotCuaLop(c, '2027-06-30');
    const ds = [...mo.ds, ...mo.sapMo];
    assert(ds.length >= 2, `nền: lớp có ≥ 2 đợt: ${ds.length}`);
    const het = ds.map((d: any) => d.mo).sort()[0];
    const kq = bc.dotCuaLop({ ...c, status: 'finished', finished_at: `${het}T10:00:00Z` }, '2027-06-30');
    const sau = [...kq.ds, ...kq.sapMo, ...kq.daBo, ...(kq.dau ? [kq.dau] : [])];
    assert(sau.length > 0 && sau.every((d: any) => d.mo <= het), `chỉ còn đợt mở ≤ ${het}: ${JSON.stringify(sau.map((d: any) => d.mo))}`);
    assert(bc.dotCuaLop({ ...c, status: 'finished', finished_at: null }, '2027-06-30').ds.length === mo.ds.length, 'không ngày kết thúc → như cũ');
  }));

  check('N273 24 · "Lớp của tôi" thêm lớp chỉ còn việc của tôi (dòng "Lớp cũ", sau lớp đang chạy)', () => {
    const s = doc('web/src/modules/congViec/LopCuaToi.tsx');
    assert(/!x\.mine \|\| x\.classId == null \|\| lop\.has\(x\.classId\)/.test(s) && /lopCu: true/.test(s) && /t\('Lớp cũ'\)/.test(s), 'dựng dòng lớp cũ');
  });
}
