/**
 * PHÉP KIỂM S5 thong-bao (`docs/chuyen-giao-lms/luat-cong-viec.md` L43 · L44 / L44a): chuông "để biết", không tạo việc, người thao tác không nhận, gộp theo lô.
 *  · TB-1 / 2 · TB-7…9: PR-TB2 (N209 bảng 5, chủ SP 11/12) thay L43 / L44a — đổi lịch MT, đổi mốc lớp, đổi TVV, kết thúc lớp là nhật ký: không chuông.
 *  · TB-3 L44 HV mới → GV bộ môn lớp (GVCN / BPXL đã có ở S3).  · TB-4 L44 việc chính tuyến tự xong / Dừng hẳn → người theo dõi, trừ người thao tác.
 *  · TB-5 `baoTheoDoiLo` / `notifyLo`: một câu đọc + một câu chèn cho cả lô.
 *  · TB-6 Head duyệt thẻ dời → người xếp lịch (XM-a).
 *  · TB-10 / 11 N177: Kết thúc học → GVCN · TVV · BPXL chuông, không việc; hàng loạt = một chuông / người.
 * Mọi ca chạy trong giao dịch cuộn lại, qua đường nghiệp vụ thật.
 */
export async function runPrThongBaoTests(t: any) {
  const { check, assert, conn, TODAY, P, classId } = t;
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const audit: any = await import('../platform/audit.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const sched: any = await import('../classes/schedule.ts');
  const students: any = await import('../students/students.ts');
  const xk: any = await import('../classes/xoaKetThucLop.ts');
  const hangLoat: any = await import('../students/hangLoat.ts');
  console.log('\nS5 · Chuông L43 / L44');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  const tuan = (n: number) => week.ensurePeriod(t.addDays(tuanNay, 7 * n));
  const vai = (k: string) => all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users x ON x.id = ur.user_id
      WHERE r.key = ? AND ur.status = 'active' AND ur.branch_id = ? AND x.status = 'active' AND x.deleted_at IS NULL`, k, MB).map((r) => r.u as number);
  const HEAD = vai('manager');
  const CVXL = get(`SELECT user_id u FROM lop_xep_lich WHERE class_id = ?`, LOP)?.u as number | undefined;
  const BPXL = CVXL ? [CVXL] : vai('scheduler');
  const GVCN = all(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, LOP).map((r) => r.u as number);
  const GVBM = all(`SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 0 AND status = 'active'`, LOP).map((r) => r.u as number);
  let dem = 0;
  const emMoi = () => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `PRTB HV ${++dem}`, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const m1 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no LIMIT 1`, sid).id as number;
    skillSch.ensureSkillRows(m1);
    conn.prepare(`UPDATE assessment_attempts SET planned_period_id = ?, plan_source = 'manual', lich_su = 0 WHERE id = ?`).run(tuan(1).id, m1);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'manual' WHERE attempt_id = ?`).run(tuan(1).id, m1);
    xoaNho();
    return { sid, m1 };
  };
  const tin = (kind: string, id: number, loai = 'assessment_attempt') => all(`SELECT user_id u, title, duong FROM notifications WHERE kind = ? AND entity_type = ? AND entity_id = ?`, kind, loai, id);

  check('TB-1 · PR-TB2 (N209 bảng 5, thay L43): dời lịch MT là nhật ký — không chuông doi_lich_mt, không việc', () => thu(() => {
    const { m1 } = emMoi();
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    const soViec = () => get(`SELECT COUNT(*) n FROM tasks`).n as number;
    const viecTruoc = soViec();
    skillSch.setSkillWeek(P.admin, m1, 'speaking', tuan(3).id, {});
    keHoach.luuDot(P.admin, { attemptId: m1, kyNang: [{ skill: 'listening', periodId: tuan(3).id }, { skill: 'reading', periodId: tuan(3).id }] });
    assert(!tin('doi_lich_mt', m1).length && soViec() === viecTruoc, `vẫn chuông / tạo việc: ${JSON.stringify(tin('doi_lich_mt', m1))}`);
  }));

  check('TB-2 · PR-TB2: hàng loạt MT 3 HV → không chuông cả lớp, không chuông từng HV', () => thu(() => {
    const ds = [emMoi(), emMoi(), emMoi()];
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    const bon = (n: number) => ({ listening: tuan(n).id, reading: tuan(n).id, writing: tuan(n).id, speaking: tuan(n).id });
    const r = keHoach.xepHangLoat(P.admin, { classId: LOP, attemptNo: 1, studentIds: ds.map((x) => x.sid), tuan: bon(5) }, TODAY);
    assert(r.daLuu === 3, JSON.stringify(r.dong.map((x: any) => x.loi)));
    assert(ds.every((x) => !tin('doi_lich_mt', x.m1).length) && !tin('doi_lich_mt', LOP, 'class').length, 'PR-TB2: vẫn chuông doi_lich_mt');
  }));

  check('TB-3 · L44 HV mới → GV bộ môn lớp MỘT chuông / lô (2 HV); GVCN không nhận thêm chuông "hv_moi"; người thêm không nhận', () => thu(() => {
    const bm = all(`SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 0`, LOP).map((r) => r.u as number)
      .filter((u) => !GVCN.includes(u) && u !== P.mbManager.userId && !BPXL.includes(u));
    assert(bm.length > 0, 'lớp thử không có GVBM');
    const r = intake.commitIntake(P.mbManager, { classId: LOP, rows: ['Tb An', 'Tb Binh'].map((x) => ({ fullName: x, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' })) });
    const ds = all(`SELECT user_id u, title, body FROM notifications WHERE kind = 'hv_moi' AND dedup_key = ?`, `hv-moi:${r.nhap}:${LOP}`);
    for (const u of bm) assert(ds.filter((x) => x.u === u).length === 1, `GVBM ${u}: ${JSON.stringify(ds)}`);
    assert(ds.every((x) => !GVCN.includes(x.u) && x.u !== P.mbManager.userId) && /^HV mới · 2 HV · /.test(ds[0].title) && ds[0].body.includes('Tb An'), JSON.stringify(ds));
  }));

  check('TB-4 · L44 việc chính tuyến: việc con cuối xong → người theo dõi việc chính nhận "Xong"; người bấm xong không nhận; Dừng hẳn (Hoàn tác thêm HV) → chỉ người đã đọc "Việc mới" nhận "Dừng hẳn"', () => thu(() => {
    const r = intake.commitIntake(P.mbManager, { classId: LOP, rows: [{ fullName: 'Tb Chi', target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }], taoViec: true });
    const c = get(`SELECT * FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`, r.nhap);
    assert(c, 'không có việc chính');
    /* #2790: người theo dõi mặc định không còn là dòng `viec_theo_doi` (tính lúc gửi) — người nhận "Xong" kiểm ở `xong` bên dưới. */
    const con = all(`SELECT id, assignee_user_id u FROM tasks WHERE parent_task_id = ?`, c.id);
    assert(con.length, 'không có việc con');
    /* Xong từng việc con bằng người giữ (đường thật `ghiTienDoMgmt` qua Hoàn thành). */
    const pOf = (u: number) => loadPrincipal(u);
    for (const x of con) { mgmt.updateMgmtTask(pOf(x.u), x.id, { progress: "done" }); xoaNho(); }
    const xong = all(`SELECT user_id u FROM notifications WHERE kind = 'giao_viec' AND dedup_key LIKE ? AND title LIKE 'Xong · %'`, `gv:van_hanh:${c.id}:xong:%`).map((x) => x.u);
    const cuoi = con[con.length - 1].u;
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'việc chính chưa tự xong');
    assert(xong.length > 0 && !xong.includes(cuoi), `xong: ${xong} · người bấm cuối ${cuoi}`);
    /* Dừng hẳn: Hoàn tác lô thêm HV (tuyến mới) → việc chính + con Dừng hẳn. Đợt 61 ý 74: tin "Việc mới" chưa đọc thì thu; ai đã đọc mới nhận "Dừng hẳn". */
    const r2 = intake.commitIntake(P.mbManager, { classId: LOP, rows: [{ fullName: 'Tb Dung', target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }], taoViec: true });
    const c2 = get(`SELECT id FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`, r2.nhap);
    const giu = all(`SELECT assignee_user_id u, id FROM tasks WHERE parent_task_id = ?`, c2.id);
    const daDoc = giu.find((x) => x.u !== P.mbManager.userId && conn.prepare(`UPDATE notifications SET read_at = created_at WHERE user_id = ? AND dedup_key LIKE ?`).run(x.u, `gv:van_hanh:${x.id}:giao:%`).changes === 1);
    assert(daDoc, 'không có tin Việc mới');
    intake.hoanTacNhap(P.mbManager, r2.nhap);
    for (const x of giu) assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND (dedup_key LIKE ? OR dedup_key LIKE ?)`, x.u, `gv:van_hanh:${x.id}:dung:%`, `gv:van_hanh:${x.id}:giao:%`).n === (x.id === daDoc?.id ? 2 : 0), `dừng: ${x.u}`);
    assert(!get(`SELECT 1 x FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, P.mbManager.userId, `gv:van_hanh:${c2.id}:dung:%`), 'người Hoàn tác nhận chuông');
  }));

  check('TB-5 · `baoTheoDoiLo` 5 việc = 3 câu (đọc người nhận + việc chính của các việc, N499 ⑩ + chèn tin); `notifyLo` 3 tin = 1 câu, dedup như `notify`', () => thu(() => {
    const ids = all(`SELECT id FROM tasks WHERE assignee_user_id IS NOT NULL AND progress NOT IN ('done', 'stopped') AND branch_id = ? LIMIT 5`, MB).map((x) => x.id as number);
    assert(ids.length === 5, `ít việc: ${ids.length}`);
    xoaNho();
    const s0 = soCauSql();
    const ra = giao.baoTheoDoiLo('van_hanh', ids.map((id) => ({ id, suKien: 'xong', tieuDe: `Việc ${id}`, khoa: 'tb5' })), 0);
    assert(soCauSql() - s0 === 3 && ra.size >= 1, `câu: ${soCauSql() - s0} · ${ra.size}`);
    const u = P.mbManager.userId;
    const mau = (k: string, title: string) => ({ userId: u, kind: 'tb5', title, dedupKey: k });
    const s1 = soCauSql();
    audit.notifyLo([mau('a', 'A'), mau('b', 'B'), mau('a', 'A2')]);
    assert(soCauSql() - s1 === 1, `notifyLo: ${soCauSql() - s1} câu`);
    const ds = all(`SELECT dedup_key k, title FROM notifications WHERE user_id = ? AND kind = 'tb5' ORDER BY k`, u);
    assert(JSON.stringify(ds) === JSON.stringify([{ k: 'a', title: 'A2' }, { k: 'b', title: 'B' }]), JSON.stringify(ds));
  }));

  check('TB-6 · XM-a: Head duyệt thẻ dời MT → người xếp lịch nhận MỘT chuông; Head (người quyết) và người xin không nhận · đọc người nhận + chèn = 2 câu', () => thu(() => {
    const { m1 } = emMoi();
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    const k = get(`SELECT planned_period_id p FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, m1);
    const xin = BPXL[0];
    const id = Number(conn.prepare(`INSERT INTO skill_move_requests (attempt_id, skill, move_no, from_period_id, to_period_id, reason, requested_by, requested_on, decide_by, status, created_at)
      VALUES (?, 'listening', 1, ?, ?, 'thử', ?, ?, ?, 'pending', ?)`).run(m1, k.p, tuan(3).id, xin, TODAY, t.addDays(TODAY, 3), new Date().toISOString()).lastInsertRowid);
    absence.decideAbsenceMove(P.mbManager, id, { approve: true });
    const nhan = tin('doi_lich_mt', m1).map((r) => r.u);
    const mong = BPXL.filter((u) => u !== xin && u !== P.mbManager.userId);
    assert(nhan.length === mong.length && mong.every((u) => nhan.includes(u)) && !HEAD.some((u) => nhan.includes(u)), `nhận ${nhan} · mong ${mong}`);
    /* Số câu: dời tay một kỹ năng — chuông L43 thêm đúng 2 câu (một câu đọc + một câu chèn). */
    const a = get('SELECT id, class_id, student_id, kind, attempt_no FROM assessment_attempts WHERE id = ?', m1);
    const den = tuan(5).weekStart;
    xoaNho();
    const s0 = soCauSql();
    skillSch.baoDoiLichMt(P.admin, a, den, TODAY);
    assert(soCauSql() - s0 <= 2, `chuông dời MT: ${soCauSql() - s0} câu`);
  }));

  check('TB-7 · PR-TB2 (thay L44a): đổi tuần bắt đầu lớp là nhật ký — không chuông doi_lich_lop', () => thu(() => {
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_lop'`).run();
    const cu = get('SELECT start_period_id s FROM classes WHERE id = ?', LOP).s;
    sched.setClassProgress(P.admin, LOP, { startPeriodId: cu === tuan(-1).id ? tuan(-2).id : tuan(-1).id });
    assert(!all(`SELECT 1 FROM notifications WHERE kind = 'doi_lich_lop' AND entity_id = ?`, LOP).length, 'PR-TB2: vẫn chuông đổi lịch lớp');
  }));

  check('TB-8 · Đợt 23 (N397, thay PR-TB2): đổi TVV của HV → chỉ TVV mới có MỘT chuông doi_tvv, TVV cũ không', () => thu(() => {
    const tvv = vai('consultant');
    const em = get(`SELECT s.id, s.consultant_user_id c FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE c.branch_id = ? AND s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1`, MB);
    const moi = tvv.find((u) => u !== em?.c);
    assert(em && moi, `thiếu em / TVV MB: ${JSON.stringify(em)} · ${tvv}`);
    students.updateStudent(P.admin, em.id, { consultantUserId: moi });
    assert(get('SELECT consultant_user_id c FROM students WHERE id = ?', em.id).c === moi, 'đổi TVV không lưu');
    const n = all(`SELECT user_id u FROM notifications WHERE kind = 'doi_tvv' AND entity_id = ?`, em.id);
    assert(n.length === 1 && n[0].u === moi, `chuông đổi TVV: ${JSON.stringify(n)}`);
  }));

  check('TB-9 · PR-TB2 (thay L44a): kết thúc lớp là nhật ký — không chuông ket_thuc_lop', () => thu(() => {
    const lop = classId('MB FOU 12');
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND status = 'active'`).run(lop);
    xk.ketThucLop(P.admin, lop);
    assert(!all(`SELECT 1 FROM notifications WHERE kind = 'ket_thuc_lop' AND entity_id = ?`, lop).length, 'PR-TB2: vẫn chuông kết thúc lớp');
  }));

  /* N177, N553: người nhận = GVCN lớp + TVV của em + BPXL lớp + GV bộ môn, Head, GĐCN, trừ người bấm; không việc mới. */
  const ktHoc = (n: number) => {
    const tvv = vai('consultant')[0];
    const ems = Array.from({ length: n }, () => emMoi().sid);
    for (const sid of ems) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    conn.prepare(`DELETE FROM notifications WHERE kind = 'ket_thuc_hoc'`).run();
    xoaNho();
    return { tvv, ems, viec: (get('SELECT COUNT(*) n FROM tasks').n as number) };
  };
  const canNhan = (tvv: number) => [...new Set([...GVCN, ...BPXL, tvv, ...GVBM, HEAD[0], ...vai('branch_director').slice(0, 1)])].filter((x) => x !== P.admin.userId);

  check('TB-10 · N177 Kết thúc học một HV → GVCN · TVV · BPXL GV bộ môn · Head · GĐCN (N553) mỗi người MỘT chuông, không việc; người bấm không nhận', () => thu(() => {
    const { tvv, ems: [sid], viec } = ktHoc(1);
    students.setStudentStatus(P.admin, sid, 'finished', TODAY, 'Học xong');
    const ds = all(`SELECT user_id u, title, duong FROM notifications WHERE kind = 'ket_thuc_hoc'`);
    const us = ds.map((x) => x.u as number);
    assert(new Set(us).size === us.length && !us.includes(P.admin.userId), `trùng / người bấm: ${JSON.stringify(ds)}`);
    for (const u of canNhan(tvv)) assert(us.includes(u), `thiếu ${u}: ${JSON.stringify(ds)}`);
    assert(/^Kết thúc học · PRTB HV \d+ · MB FT 101$/.test(ds[0].title) && ds[0].duong, JSON.stringify(ds[0]));
    assert(get('SELECT COUNT(*) n FROM tasks').n === viec, 'Kết thúc học tạo việc');
  }));

  check('TB-11 · N177 Kết thúc học hàng loạt 3 HV → MỘT chuông / người liệt kê cả ba; Lộ trình mới (`giuViec`) không chuông', () => thu(() => {
    const { tvv, ems } = ktHoc(3);
    const kq = hangLoat.chay(P.admin, { viec: 'ket-thuc', studentIds: ems, date: TODAY });
    assert(kq.ok.length === 3, JSON.stringify(kq));
    const ds = all(`SELECT user_id u, title, body FROM notifications WHERE kind = 'ket_thuc_hoc'`);
    assert(ds.length === new Set([...canNhan(tvv), ...vai('office_admin')]).size && ds.every((x) => /^Kết thúc học · 3 HV · MB FT 101$/.test(x.title) && x.body.split(', ').length === 3), JSON.stringify(ds));
    conn.prepare(`DELETE FROM notifications WHERE kind = 'ket_thuc_hoc'`).run();
    const sid = emMoi().sid;
    students.setStudentStatus(P.admin, sid, 'finished', TODAY, undefined, 'ket_thuc', { giuViec: true });
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE kind = 'ket_thuc_hoc'`).n === 0, 'Lộ trình mới gửi chuông');
  }));
}
