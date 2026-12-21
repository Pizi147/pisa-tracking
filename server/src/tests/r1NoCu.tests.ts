/**
 * PHÉP KIỂM R1-NO-CU (đặc tả 27/10 mục 4.5, D17) → N154 (chủ SP 08/12) — đổi người phụ trách Case: CHỈ Head / Quản trị chi nhánh HV (GVCN 403);
 * PR-83: chọn được mọi tài khoản còn làm việc (GV kỹ năng + GVCN lớp phát sinh Case, lớp đang học lên đầu — `ungVien`); lịch sử + nhật ký + thông báo; hai người đổi cùng lúc → người sau 409.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runR1NoCuTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const owner: any = await import('../cases/owner.ts');
  const cases: any = await import('../cases/cases.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const perm: any = await import('../permissions.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nR1-NO-CU · đổi người phụ trách Case (QL + GVCN, ứng viên theo kỹ năng, lịch sử, 409)');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chuCua = (id: number) => one('SELECT owner_user_id o FROM sos_cases WHERE id = ?', id).o as number | null;
  /** Mã HTTP của lỗi ném ra (0 = không lỗi). */
  const maLoi = (fn: () => unknown) => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };

  const LOP = classId('MB FOU 12');
  const gvcn = () => one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, LOP).user_id as number;
  /** Case học thuật đang mở của em đang học ở MB FOU 12, môn có GV dạy (khác GVCN) — người phụ trách đặt về GVCN để có người khác mà đổi. */
  const caseCuaLop = () => {
    const c = all(`SELECT sc.* FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        JOIN enrollments e ON e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status = 'active'
        JOIN students s ON s.id = e.student_id AND s.archived_at IS NULL
       WHERE e.class_id = ? AND sc.status != 'done' AND sc.tam = 0 AND sc.category IS NOT NULL ORDER BY sc.id`, LOP)
      .find((r) => dm.CASE_CATEGORY_SKILL[r.category] && one(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND skill = ? AND status = 'active' AND user_id != ?`,
        LOP, dm.CASE_CATEGORY_SKILL[r.category], gvcn()));
    assert(c, 'demo phải có Case học thuật mở ở MB FOU 12 có GV môn khác GVCN');
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(gvcn(), c.id);
    const gvMon = one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND skill = ? AND status = 'active' AND user_id != ? ORDER BY id`,
      LOP, dm.CASE_CATEGORY_SKILL[c.category], gvcn()).user_id as number;
    return { id: c.id as number, gvMon, studentId: (c.student_id ?? one('SELECT student_id FROM assessment_attempts WHERE id = ?', c.attempt_id).student_id) as number };
  };
  /** Tài khoản đầu tiên của vai — ưu tiên chi nhánh MB (cùng chi nhánh lớp), không có thì chi nhánh khác. */
  const nguoiTheoVai = (vai: string) => one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? ORDER BY b.code = 'MB' DESC, ur.user_id`, vai).id as number;
  /** GV môn của MB FOU 12 không phải GVCN, không QL. */
  const gvMonThuan = () => perm.loadPrincipal(one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 0
      AND user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1) ORDER BY id`, LOP, LOP).user_id);

  check('CHU-1 QL đổi → 200: lịch sử cũ → mới (người đổi = QL), nhật ký case.owner_change, thông báo case_giao cho người mới', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?`).run(`case_giao:${c.id}`);
    const r = owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcn() });
    assert(r.ownerUserId === c.gvMon && chuCua(c.id) === c.gvMon, `chủ mới: ${JSON.stringify(r)}`);
    const ls = all(`SELECT * FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id DESC`, c.id)[0];
    assert(ls && ls.old_value === String(gvcn()) && ls.new_value === String(c.gvMon) && ls.actor_user_id === P.mbManager.userId, `lịch sử: ${JSON.stringify(ls)}`);
    const au = one(`SELECT * FROM audit_logs WHERE action = 'case.owner_change' AND entity_id = ? ORDER BY id DESC`, c.id);
    assert(au && au.actor_user_id === P.mbManager.userId && JSON.parse(au.after_json).ownerUserId === c.gvMon, `nhật ký: ${JSON.stringify(au)}`);
    assert(one(`SELECT 1 x FROM notifications WHERE user_id = ? AND kind = 'case_giao' AND dedup_key = ?`, c.gvMon, `case_giao:${c.id}`), 'người mới nhận thông báo giao Case');
    const d = cases.caseDetail(P.mbManager, c.id);
    assert(d.doiChu?.duoc === true && d.doiChu.ungVien.some((u: any) => u.id === c.gvMon) && d.doiChu.ungVien.some((u: any) => u.id === gvcn()),
      `chi tiết Case: ${JSON.stringify(d.doiChu)}`);
  }));

  check('CHU-2 N154: GVCN lớp HV 403 · GV môn 403 · TVV 403 · GVCN lớp khác 403 · Quản trị 200 (chi tiết: doiChu.duoc khớp)', () => thu(() => {
    const c = caseCuaLop();
    const pGvcn = perm.loadPrincipal(gvcn());
    const gvMon = gvMonThuan();
    const tvv = perm.loadPrincipal(nguoiTheoVai('consultant'));
    const lopKhac = perm.loadPrincipal(one(`SELECT user_id FROM teacher_assignments WHERE class_id != ? AND is_core = 1 AND status = 'active'
        AND user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active') ORDER BY id`, LOP, LOP).user_id);
    for (const [ten, p] of [['GVCN lớp HV', pGvcn], ['GV môn', gvMon], ['TVV', tvv], ['GVCN lớp khác', lopKhac]] as const) {
      assert(maLoi(() => owner.doiChuCase(p, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, `${ten} phải 403`);
      assert(!owner.duocDoiChuCase(p, c.id), `${ten}: duocDoiChuCase = false`);
    }
    assert(chuCua(c.id) === gvcn(), 'bị chặn thì không ghi');
    assert(cases.caseDetail(pGvcn, c.id).doiChu.duoc === false, 'GVCN: chi tiết Case không có nút đổi');
    assert(owner.duocDoiChuCase(P.admin, c.id), 'Quản trị: duocDoiChuCase = true');
    assert(owner.doiChuCase(P.admin, c.id, { ownerId: c.gvMon, ownerCu: gvcn() }).ownerUserId === c.gvMon, 'Quản trị đổi được');
  }));

  check('CHU-2b GVCN lớp cũ (HV đã chuyển) vẫn 403', () => thu(() => {
    const c = caseCuaLop();
    const pGvcn = perm.loadPrincipal(gvcn());
    const lopMoi = one(`SELECT id FROM classes WHERE id != ? AND status = 'active' AND id NOT IN (SELECT class_id FROM teacher_assignments WHERE user_id = ? AND status = 'active') ORDER BY id`, LOP, pGvcn.userId).id;
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(lopMoi, c.studentId);
    xoaNho();
    assert(maLoi(() => owner.doiChuCase(pGvcn, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, 'GVCN lớp cũ phải 403');
  }));

  check('CHU-3 PR-83: người không còn làm việc → 400 (còn làm việc thì ai cũng được) · trùng người hiện tại → 400 · RKC-2b: Case đã đóng đổi được', () => thu(() => {
    const c = caseCuaLop();
    const ngoai = one(`SELECT id FROM users WHERE id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active') ORDER BY id`, LOP).id;
    conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(ngoai);
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: ngoai, ownerCu: gvcn() })) === 400, 'người đã nghỉ → 400');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: gvcn(), ownerCu: gvcn() })) === 400, 'trùng người hiện tại → 400');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: 'x', ownerCu: gvcn() })) === 400, 'ownerId không phải số → 400');
    conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE id = ?`).run(c.id);
    assert(cases.caseDetail(P.mbManager, c.id).doiChu.duoc === true, 'Case đóng: doiChu.duoc = true');
    owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcn() });
    assert(chuCua(c.id) === c.gvMon && one(`SELECT status FROM sos_cases WHERE id = ?`, c.id).status === 'done', 'Case đóng: đổi người, vẫn đóng');
  }));

  check('CHU-4 ownerCu lệch giá trị hiện tại (người khác vừa đổi) → 409, không ghi', () => thu(() => {
    const c = caseCuaLop();
    const truoc = all(`SELECT id FROM sos_case_history WHERE case_id = ?`, c.id).length;
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: c.gvMon })) === 409, 'ownerCu lệch → 409');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon })) === 400, 'thiếu ownerCu → 400');
    assert(chuCua(c.id) === gvcn() && all(`SELECT id FROM sos_case_history WHERE case_id = ?`, c.id).length === truoc, 'không ghi gì');
  }));

  check('CHU-5 Case môn gộp (L+S): ứng viên = GV L + GV S + GV L+S + GVCN, không trùng người', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare(`UPDATE sos_cases SET category = 'listening_speaking', topic = 'listening_speaking' WHERE id = ?`).run(c.id);
    /* E-3 (N69): ứng viên phải có vai CÒN HIỆU LỰC ở chi nhánh của lớp (hoặc toàn hệ thống). */
    const gv = all(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' WHERE (ur.branch_id IS NULL OR ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?1))
      AND u.id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?1 AND status = 'active') ORDER BY u.id LIMIT 3`, LOP).map((r) => r.id);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE class_id = ? AND status = 'active' AND skill IN ('listening', 'speaking') AND is_core = 0`).run(LOP);
    const them = conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, ?, 0, 'active', '2026-09-01', '2026-09-01')`);
    them.run(LOP, gv[0], 'listening'); them.run(LOP, gv[1], 'speaking'); them.run(LOP, gv[2], 'listening_speaking');
    them.run(LOP, gvcn(), 'speaking');
    xoaNho();
    const ids = owner.ungVienChuCase(c.id).map((u: any) => u.id);
    assert(new Set(ids).size === ids.length, `không trùng: ${ids}`);
    for (const id of [gv[0], gv[1], gv[2], gvcn()]) assert(ids.includes(id), `thiếu ứng viên ${id}: ${ids}`);
    const reading = all(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND skill = 'reading' AND user_id != ?`, LOP, gvcn());
    assert(reading.every((r) => !ids.includes(r.user_id)), 'GV môn khác không là ứng viên');
  }));

  check('CHU-6 HV không có lớp, Case không lớp gốc: ứng viên rỗng nhưng Head vẫn đổi được (PR-83: bất kì ai); GVCN cũ 403', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE student_id = ? AND status = 'active'`).run(c.studentId);
    conn.prepare('UPDATE sos_cases SET goc_class_id = NULL WHERE id = ?').run(c.id);
    xoaNho();
    assert(owner.ungVienChuCase(c.id).length === 0, 'không lớp → không ứng viên');
    assert(cases.caseDetail(P.mbManager, c.id).doiChu.duoc === true, 'Head: doiChu.duoc = true (chọn mọi tài khoản)');
    assert(maLoi(() => owner.doiChuCase(perm.loadPrincipal(gvcn()), c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, 'GVCN cũ → 403');
    assert(owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcn() }).ownerUserId === c.gvMon, 'Head đổi được người ngoài ứng viên');
  }));

  check('CHU-6b ứng viên duy nhất là người đang phụ trách → hộp vẫn mở (PR-83: chọn mọi tài khoản, không hộp rỗng)', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE class_id = ? AND status = 'active' AND is_core = 0 AND user_id != ?`).run(LOP, gvcn());
    xoaNho();
    assert(owner.ungVienChuCase(c.id).map((u: any) => u.id).join() === String(gvcn()), 'chỉ còn GVCN');
    assert(cases.caseDetail(P.mbManager, c.id).doiChu.duoc === true, 'vẫn đổi được sang người ngoài danh sách → duoc = true');
  }));

  check('CHU-7 dòng việc "Chọn người phụ trách" (lớp đủ người): có lớp + Case (web mở hộp tại chỗ), không thieuNguoi; QL chọn xong → dòng hết', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare('UPDATE sos_cases SET owner_user_id = NULL WHERE id = ?').run(c.id);
    xoaNho();
    const dong = () => mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.find((it: any) => it.key === `owner:${c.id}`);
    const d = dong();
    assert(d && d.classId === LOP && d.caseId === c.id && !d.thieuNguoi && d.tieuDe === 'Chọn người phụ trách', `dòng: ${JSON.stringify(d)}`);
    const ct = cases.caseDetail(P.mbManager, c.id);
    assert(ct.doiChu.duoc && ct.ownerUserId === null, 'hộp mở được với Case chưa có người');
    owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: null });
    xoaNho();
    assert(!dong(), 'chọn xong → dòng việc hết');
  }));

  /* PTA security-review #606: chi nhánh khác / CX / Admin VP, Case không tồn tại, Case tạm, kiểu ô sai, ứng viên chỉ trả cho người đổi được, hai ghi danh. */
  check('CHU-8 QL chi nhánh khác · CX · Admin VP → 403; Case không tồn tại → 404; ownerCu chuỗi / ownerId null → 400', () => thu(() => {
    const c = caseCuaLop();
    for (const [ten, p] of [['Head CP', P.cpManager], ['CX', perm.loadPrincipal(nguoiTheoVai('cx'))], ['Admin VP', perm.loadPrincipal(nguoiTheoVai('office_admin'))]] as const) {
      assert(maLoi(() => owner.doiChuCase(p, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, `${ten} phải 403`);
    }
    assert(maLoi(() => owner.doiChuCase(P.mbManager, 99_999_999, { ownerId: c.gvMon, ownerCu: null })) === 404, 'Case không tồn tại → 404');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: String(gvcn()) })) === 400, 'ownerCu chuỗi → 400');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: null, ownerCu: gvcn() })) === 400, 'ownerId null → 400');
    assert(chuCua(c.id) === gvcn(), 'không ghi');
  }));

  check('CHU-9 Case tạm (chờ chốt SOS): Head đổi được người phụ trách (N271 e)', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare('UPDATE sos_cases SET tam = 1 WHERE id = ?').run(c.id);
    assert(cases.caseDetail(P.mbManager, c.id).doiChu.duoc === true, 'Case tạm: duoc = true');
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 0, 'Case tạm → đổi được');
    assert(chuCua(c.id) === c.gvMon, 'đã ghi');
  }));

  check('CHU-10 người không đổi được (GV môn) thấy ungVien rỗng; QL thấy danh sách', () => thu(() => {
    const c = caseCuaLop();
    const d = cases.caseDetail(gvMonThuan(), c.id).doiChu;
    assert(d.duoc === false && d.ungVien.length === 0, `GV môn: ${JSON.stringify(d)}`);
    assert(cases.caseDetail(P.mbManager, c.id).doiChu.ungVien.length > 0, 'QL có danh sách');
  }));

  check('CHU-11 HV có hai ghi danh đang học → lớp = ghi danh mới nhất (như activeClassOf): GVCN lớp cũ 403', () => thu(() => {
    const c = caseCuaLop();
    const pGvcn = perm.loadPrincipal(gvcn());
    const lopMoi = one(`SELECT id FROM classes WHERE id != ? AND status = 'active' AND id NOT IN (SELECT class_id FROM teacher_assignments WHERE user_id = ? AND status = 'active') ORDER BY id`, LOP, pGvcn.userId).id;
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', '2026-09-01', '2026-09-01')`).run(c.studentId, lopMoi);
    xoaNho();
    assert(maLoi(() => owner.doiChuCase(pGvcn, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, 'GVCN lớp cũ (ghi danh cũ hơn) → 403');
    assert(!owner.ungVienChuCase(c.id).some((u: any) => u.id === c.gvMon) || one(`SELECT 1 x FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active'`, lopMoi, c.gvMon), 'ứng viên theo lớp mới');
  }));

  /* D7 SAU-R1-MAY-CHU — ba mục "để sau" của #606. */
  check('CHU-12 đổi người qua quyền lớp mà KHÔNG xem được Case (kiemXemCase) → 403, không ghi', () => thu(() => {
    const c = caseCuaLop();
    const chiGan = { ...P.mbManager, grants: P.mbManager.grants.map((g: any) => ({ ...g, permissions: new Set([dm.PERMISSIONS.CLASS_ASSIGN]) })) };
    assert(maLoi(() => owner.doiChuCase(chiGan, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, 'không có quyền xem Case → 403');
    assert(chuCua(c.id) === gvcn(), 'không ghi');
  }));

  check('CHU-13 đổi người → updated_at của Case đổi; chi tiết Case trả mốc mới (capNhatLuc của Sửa Case)', () => thu(() => {
    const c = caseCuaLop();
    conn.prepare(`UPDATE sos_cases SET updated_at = '2026-01-01T00:00:00.000Z' WHERE id = ?`).run(c.id);
    owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcn() });
    const moi = one('SELECT updated_at u FROM sos_cases WHERE id = ?', c.id).u;
    assert(moi && moi !== '2026-01-01T00:00:00.000Z', `updated_at: ${moi}`);
    assert(cases.caseDetail(P.mbManager, c.id).capNhatLuc === moi, 'chi tiết Case trả mốc mới (Sửa Case so mốc này — mốc cũ thì 409)');
  }));

  check('CHU-14 MON_GOP chiều ngược: Case môn tách (L · W1) ← GV môn gộp (L+S · W · R+W) là ứng viên', () => thu(() => {
    const c = caseCuaLop();
    /* E-3 (N69): ứng viên phải có vai CÒN HIỆU LỰC ở chi nhánh của lớp (hoặc toàn hệ thống). */
    const gv = all(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' WHERE (ur.branch_id IS NULL OR ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?1))
      AND u.id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?1 AND status = 'active') ORDER BY u.id LIMIT 3`, LOP).map((r) => r.id);
    const them = conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, ?, 0, 'active', '2026-09-01', '2026-09-01')`);
    them.run(LOP, gv[0], 'listening_speaking'); them.run(LOP, gv[1], 'writing'); them.run(LOP, gv[2], 'reading_writing');
    xoaNho();
    const ungVien = (cat: string) => {
      conn.prepare('UPDATE sos_cases SET category = ?, topic = ? WHERE id = ?').run(cat, cat, c.id);
      return owner.ungVienChuCase(c.id).map((u: any) => u.id) as number[];
    };
    const l = ungVien('listening');
    assert(l.includes(gv[0]) && !l.includes(gv[1]) && !l.includes(gv[2]), `Case L: ${l}`);
    const w1 = ungVien('writing1');
    assert(w1.includes(gv[1]) && w1.includes(gv[2]) && !w1.includes(gv[0]), `Case W1: ${w1}`);
    const w = ungVien('writing');
    assert(w.includes(gv[1]) && w.includes(gv[2]) && !w.includes(gv[0]), `Case W: ${w}`);
  }));

  /* N154 (chủ SP 08/12): ứng viên TRƯỚC và SAU — lớp phát sinh Case (cả GV đã thôi dạy sau khi Case mở) ∪ lớp đang học; người ngoài cả hai → 400. */
  check('N154-1 HV chuyển lớp: ứng viên = GV kỹ năng + GVCN lớp gốc (kể cả GV cũ đã thôi sau khi Case mở) ∪ lớp mới; GV thôi TRƯỚC khi Case mở không là ứng viên', () => thu(() => {
    const c = caseCuaLop();
    const skill = dm.CASE_CATEGORY_SKILL[one('SELECT category FROM sos_cases WHERE id = ?', c.id).category];
    conn.prepare(`UPDATE sos_cases SET goc_class_id = ?, created_at = '2026-10-01T00:00:00.000Z' WHERE id = ?`).run(LOP, c.id);
    /* GV môn cũ thôi dạy 15/10 (sau khi Case mở) — vẫn là ứng viên (N140: GV cũ giữ tới hết kỳ). */
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = '2026-10-15' WHERE class_id = ? AND user_id = ? AND skill = ?`).run(LOP, c.gvMon, skill);
    /* Một GV khác dạy môn đó ở lớp gốc nhưng thôi TRƯỚC khi Case mở → không là ứng viên. */
    const gvTruoc = one(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher'
      WHERE (ur.branch_id IS NULL OR ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?1)) AND u.status = 'active'
        AND u.id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?1) ORDER BY u.id`, LOP).id;
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, effective_to, created_at) VALUES (?, ?, ?, 0, 'ended', '2026-09-01', '2026-09-20', '2026-09-01')`)
      .run(LOP, gvTruoc, skill);
    /* HV chuyển sang lớp khác cùng chi nhánh có GVCN. */
    const lopMoi = one(`SELECT c.id FROM classes c WHERE c.id != ? AND c.status = 'active' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)
        AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY c.id`, LOP, LOP).id;
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(lopMoi, c.studentId);
    xoaNho();
    const ids = owner.ungVienChuCase(c.id).map((u: any) => u.id) as number[];
    const gvcnMoi = one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, lopMoi).user_id;
    assert(ids.includes(c.gvMon), `GV môn cũ (thôi sau khi Case mở) phải là ứng viên: ${ids}`);
    assert(ids.includes(gvcn()), `GVCN lớp gốc phải là ứng viên: ${ids}`);
    assert(ids.includes(gvcnMoi), `GVCN lớp đang học phải là ứng viên: ${ids}`);
    assert(!ids.includes(gvTruoc), `GV thôi trước khi Case mở không là ứng viên: ${ids}`);
    assert(new Set(ids).size === ids.length, 'không trùng');
    /* Head đổi sang GVCN lớp mới (sau) → 200; Hoàn tác về GV cũ (trước) → 200; người đã nghỉ → 400 (PR-83: người ngoài danh sách còn làm việc thì được). */
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(c.gvMon, c.id);
    assert(owner.doiChuCase(P.mbManager, c.id, { ownerId: gvcnMoi, ownerCu: c.gvMon }).ownerUserId === gvcnMoi, 'Head đổi sang GV lớp đang học');
    assert(owner.doiChuCase(P.mbManager, c.id, { ownerId: c.gvMon, ownerCu: gvcnMoi }).ownerUserId === c.gvMon, 'Hoàn tác về GV lớp gốc');
    conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(gvTruoc);
    assert(maLoi(() => owner.doiChuCase(P.mbManager, c.id, { ownerId: gvTruoc, ownerCu: c.gvMon })) === 400, 'GV đã nghỉ → 400');
    assert(chuCua(c.id) === c.gvMon, 'bị chặn thì không ghi');
  }));

  check('N154-2 quyền cấp lẻ: tài khoản không vai Head nhưng có class.assign + case.approve (vai khác) → 403', () => thu(() => {
    const c = caseCuaLop();
    const gv = perm.loadPrincipal(gvcn());
    const coQuyen = { ...gv, grants: gv.grants.map((g: any) => ({ ...g, permissions: new Set([...g.permissions, dm.PERMISSIONS.CLASS_ASSIGN, dm.PERMISSIONS.CLASS_EDIT, dm.PERMISSIONS.CASE_APPROVE]) })) };
    assert(maLoi(() => owner.doiChuCase(coQuyen, c.id, { ownerId: c.gvMon, ownerCu: gvcn() })) === 403, 'không phải Head → 403');
    assert(chuCua(c.id) === gvcn(), 'không ghi');
  }));
}
