/**
 * PHÉP KIỂM S5 thong-bao (`docs/chuyen-giao-lms/luat-cong-viec.md` L43 · L44 / L44a): chuông "để biết", không tạo việc, người thao tác không nhận, gộp theo lô.
 *  · TB-1 L43 đổi lịch MT (Mock) → Head CN + BPXL; hộp đợt nhiều kỹ năng = một chuông / người.  · TB-2 hàng loạt MT nhiều HV → một chuông cả lớp / người.
 *  · TB-3 L44 HV mới → GV bộ môn lớp (GVCN / BPXL đã có ở S3).  · TB-4 L44 việc chính tuyến tự xong / Dừng hẳn → người theo dõi, trừ người thao tác.
 *  · TB-5 `baoTheoDoiLo` / `notifyLo`: một câu đọc + một câu chèn cho cả lô.
 *  · TB-6 Head duyệt thẻ dời → người xếp lịch (XM-a).  · TB-7…9 L44a: đổi mốc lớp · đổi TVV · kết thúc lớp.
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

  check('TB-1 · L43 QT dời MT1 → Head CN + BPXL mỗi người MỘT chuông (không việc); dời thêm 2 kỹ năng qua hộp đợt cùng ngày vẫn một; người dời / GVCN không nhận', () => thu(() => {
    assert(HEAD.length && BPXL.length, `thiếu Head / BPXL MB: ${HEAD} · ${BPXL}`);
    const { m1 } = emMoi();
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    const soViec = () => get(`SELECT COUNT(*) n FROM tasks`).n as number;
    const viecTruoc = soViec();
    skillSch.setSkillWeek(P.admin, m1, 'speaking', tuan(3).id, {});
    keHoach.luuDot(P.admin, { attemptId: m1, kyNang: [{ skill: 'listening', periodId: tuan(3).id }, { skill: 'reading', periodId: tuan(3).id }] });
    const ds = tin('doi_lich_mt', m1);
    const nhan = ds.map((r) => r.u);
    assert(new Set(nhan).size === nhan.length, `trùng chuông: ${JSON.stringify(ds)}`);
    for (const u of [...HEAD, ...BPXL]) assert(nhan.includes(u), `thiếu ${u}: ${JSON.stringify(ds)}`);
    assert(!nhan.includes(P.admin.userId) && GVCN.every((u) => !HEAD.includes(u) && !BPXL.includes(u) ? !nhan.includes(u) : true), `người dời / GVCN: ${nhan}`);
    assert(/^MT1 · PRTB HV \d+ · dời sang W\d [A-Z]{3}$/.test(ds[0].title) && ds[0].duong, JSON.stringify(ds[0]));
    assert(soViec() === viecTruoc, 'không tạo việc');
    /* Head tự dời → Head không nhận, BPXL nhận. */
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    skillSch.setSkillWeek(P.mbManager, m1, 'speaking', tuan(4).id, {});
    const n2 = tin('doi_lich_mt', m1).map((r) => r.u);
    assert(!n2.includes(P.mbManager.userId) && BPXL.every((u) => n2.includes(u)), `Head tự dời: ${n2}`);
    /* Xếp đúng tuần cũ (không đổi) → không chuông. */
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    skillSch.setSkillWeek(P.admin, m1, 'speaking', tuan(4).id, {});
    assert(!tin('doi_lich_mt', m1).length, 'tuần không đổi vẫn báo');
  }));

  check('TB-2 · L43 hàng loạt MT 3 HV → MỘT chuông cả lớp mỗi người, không chuông từng HV', () => thu(() => {
    const ds = [emMoi(), emMoi(), emMoi()];
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_mt'`).run();
    const bon = (n: number) => ({ listening: tuan(n).id, reading: tuan(n).id, writing: tuan(n).id, speaking: tuan(n).id });
    const r = keHoach.xepHangLoat(P.admin, { classId: LOP, attemptNo: 1, studentIds: ds.map((x) => x.sid), tuan: bon(5) }, TODAY);
    assert(r.daLuu === 3, JSON.stringify(r.dong.map((x: any) => x.loi)));
    assert(ds.every((x) => !tin('doi_lich_mt', x.m1).length), 'chuông từng HV');
    const lop = tin('doi_lich_mt', LOP, 'class');
    assert(lop.length === new Set([...HEAD, ...BPXL]).size && lop.every((x) => /^MT1 · 3 HV · đổi lịch$/.test(x.title)), JSON.stringify(lop));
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

  check('TB-4 · L44 việc chính tuyến: việc con cuối xong → người theo dõi việc chính nhận "Xong"; người bấm xong không nhận; Dừng hẳn (Hoàn tác thêm HV) → "Dừng hẳn"', () => thu(() => {
    const r = intake.commitIntake(P.mbManager, { classId: LOP, rows: [{ fullName: 'Tb Chi', target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }], taoViec: true });
    const c = get(`SELECT * FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`, r.nhap);
    assert(c, 'không có việc chính');
    const theo = all(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, c.id).map((x) => x.u as number);
    const con = all(`SELECT id, assignee_user_id u FROM tasks WHERE parent_task_id = ?`, c.id);
    assert(con.length && theo.length, JSON.stringify({ con, theo }));
    /* Xong từng việc con bằng người giữ (đường thật `ghiTienDoMgmt` qua Hoàn thành). */
    const pOf = (u: number) => loadPrincipal(u);
    for (const x of con) { mgmt.updateMgmtTask(pOf(x.u), x.id, { progress: "done" }); xoaNho(); }
    const xong = all(`SELECT user_id u FROM notifications WHERE kind = 'giao_viec' AND dedup_key LIKE ? AND title LIKE 'Xong · %'`, `gv:van_hanh:${c.id}:xong:%`).map((x) => x.u);
    const cuoi = con[con.length - 1].u;
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'việc chính chưa tự xong');
    assert(xong.length > 0 && !xong.includes(cuoi), `xong: ${xong} · người bấm cuối ${cuoi}`);
    /* Dừng hẳn: Hoàn tác lô thêm HV (tuyến mới) → việc chính + con Dừng hẳn → người giữ việc con nhận "Dừng hẳn". */
    const r2 = intake.commitIntake(P.mbManager, { classId: LOP, rows: [{ fullName: 'Tb Dung', target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }], taoViec: true });
    const c2 = get(`SELECT id FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`, r2.nhap);
    const giu = all(`SELECT assignee_user_id u, id FROM tasks WHERE parent_task_id = ?`, c2.id);
    intake.hoanTacNhap(P.mbManager, r2.nhap);
    for (const x of giu) assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, x.u, `gv:van_hanh:${x.id}:dung:%`).n === 1, `dừng: ${x.u}`);
    assert(!get(`SELECT 1 x FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, P.mbManager.userId, `gv:van_hanh:${c2.id}:dung:%`), 'người Hoàn tác nhận chuông');
  }));

  check('TB-5 · `baoTheoDoiLo` 5 việc = 2 câu (đọc người nhận + chèn tin); `notifyLo` 3 tin = 1 câu, dedup như `notify`', () => thu(() => {
    const ids = all(`SELECT id FROM tasks WHERE assignee_user_id IS NOT NULL AND progress NOT IN ('done', 'stopped') AND branch_id = ? LIMIT 5`, MB).map((x) => x.id as number);
    assert(ids.length === 5, `ít việc: ${ids.length}`);
    xoaNho();
    const s0 = soCauSql();
    const ra = giao.baoTheoDoiLo('van_hanh', ids.map((id) => ({ id, suKien: 'xong', tieuDe: `Việc ${id}`, khoa: 'tb5' })), 0);
    assert(soCauSql() - s0 === 2 && ra.size >= 1, `câu: ${soCauSql() - s0} · ${ra.size}`);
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

  check('TB-7 · L44a đổi tuần bắt đầu lớp → GV lớp + người xếp lịch + TVV của HV lớp, MỘT chuông / người; người sửa không nhận', () => thu(() => {
    conn.prepare(`DELETE FROM notifications WHERE kind = 'doi_lich_lop'`).run();
    const cu = get('SELECT start_period_id s FROM classes WHERE id = ?', LOP).s;
    sched.setClassProgress(P.admin, LOP, { startPeriodId: cu === tuan(-1).id ? tuan(-2).id : tuan(-1).id });
    const ds = all(`SELECT user_id u FROM notifications WHERE kind = 'doi_lich_lop' AND entity_id = ?`, LOP).map((r) => r.u as number);
    const tvv = all(`SELECT DISTINCT s.consultant_user_id u FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active'
      AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL`, LOP).map((r) => r.u as number);
    assert(new Set(ds).size === ds.length, `trùng: ${ds}`);
    for (const u of [...BPXL, ...tvv, ...GVCN].filter((x) => x !== P.admin.userId)) assert(ds.includes(u), `thiếu ${u}: ${ds}`);
    assert(!ds.includes(P.admin.userId), 'người sửa nhận');
  }));

  check('TB-8 · L44a đổi TVV của HV → TVV mới + TVV cũ mỗi người MỘT chuông; người đổi không nhận', () => thu(() => {
    const tvv = vai('consultant');
    const em = get(`SELECT s.id, s.consultant_user_id c FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE c.branch_id = ? AND s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1`, MB);
    const moi = tvv.find((u) => u !== em?.c);
    assert(em && moi, `thiếu em / TVV MB: ${JSON.stringify(em)} · ${tvv}`);
    students.updateStudent(P.admin, em.id, { consultantUserId: moi });
    const ds = all(`SELECT user_id u, title FROM notifications WHERE kind = 'doi_tvv' AND entity_id = ?`, em.id);
    assert(ds.length === 2 && ds.some((x) => x.u === moi) && ds.some((x) => x.u === em.c) && /^Đổi TVV · /.test(ds[0].title), JSON.stringify(ds));
  }));

  check('TB-9 · L44a kết thúc lớp → GV lớp + người xếp lịch MỘT chuông / người; người kết thúc không nhận', () => thu(() => {
    const lop = classId('MB FOU 12');
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND status = 'active'`).run(lop);
    xk.ketThucLop(P.admin, lop);
    const ds = all(`SELECT user_id u FROM notifications WHERE kind = 'ket_thuc_lop' AND entity_id = ?`, lop).map((r) => r.u as number);
    const gv = all(`SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop).map((r) => r.u as number);
    const xl = get('SELECT user_id u FROM lop_xep_lich WHERE class_id = ?', lop)?.u;
    assert(new Set(ds).size === ds.length && !ds.includes(P.admin.userId), `trùng / người bấm: ${ds}`);
    for (const u of [...gv, ...(xl ? [xl] : BPXL)].filter((x) => x !== P.admin.userId)) assert(ds.includes(u), `thiếu ${u}: ${ds}`);
  }));

  /* N177: người nhận = GVCN lớp + TVV của em + BPXL lớp, trừ người bấm; không việc mới. */
  const ktHoc = (n: number) => {
    const tvv = vai('consultant')[0];
    const ems = Array.from({ length: n }, () => emMoi().sid);
    for (const sid of ems) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    conn.prepare(`DELETE FROM notifications WHERE kind = 'ket_thuc_hoc'`).run();
    xoaNho();
    return { tvv, ems, viec: (get('SELECT COUNT(*) n FROM tasks').n as number) };
  };
  const canNhan = (tvv: number) => [...new Set([...GVCN, ...BPXL, tvv])].filter((x) => x !== P.admin.userId);

  check('TB-10 · N177 Kết thúc học một HV → GVCN · TVV · BPXL mỗi người MỘT chuông, không việc; người bấm không nhận', () => thu(() => {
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
    assert(ds.length === canNhan(tvv).length && ds.every((x) => /^Kết thúc học · 3 HV · MB FT 101$/.test(x.title) && x.body.split(', ').length === 3), JSON.stringify(ds));
    conn.prepare(`DELETE FROM notifications WHERE kind = 'ket_thuc_hoc'`).run();
    const sid = emMoi().sid;
    students.setStudentStatus(P.admin, sid, 'finished', TODAY, undefined, 'ket_thuc', { giuViec: true });
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE kind = 'ket_thuc_hoc'`).n === 0, 'Lộ trình mới gửi chuông');
  }));
}
