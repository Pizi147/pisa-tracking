/**
 * PHÉP KIỂM ĐỢT 43a-2 (N477 mục 6, N517 ③; `docs/superpowers/specs/2026-12-26-sau-v75/43a-ho-so-hv.md` Việc 5 đến 8): tab Hành trình của Hồ sơ HV. Phần máy chủ dựng trong
 * giao dịch rồi cuộn lại (`thu`).
 */
import path from 'node:path';

const REPO = process.cwd();
export async function runPrDot43a2Tests(t: any) {
  const { assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 43a-2 · Hành trình của Hồ sơ HV');
  const d: any = await import('../../../shared/domain/index.ts');
  const { chayTrongRequest, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod }: any = await import('../platform/week.ts');
  const { loadPrincipal, moXemCaCn }: any = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const bgGv: any = await import('../classes/banGiaoGv.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const { suKienHocVien }: any = await import('../students/suKien.ts');
  const { studentProfile }: any = await import('../students/profile.ts');
  const { setConfig }: any = await import('../demoConfig.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;
  const ma = (fn: () => unknown): number => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', TODAY); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = (kind = 'FT') => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `MB D43A2-${++seq}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  const em = (classId: number, ct = 'FT', bd = addDays(T2, -70)) => {
    seq += 1;
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D43A2-${seq}`, `Học viên D43A2 ${seq}`, `hoc vien d43a2 ${seq}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,?,?,6.5,?,?, 'active', ?)`, sid, ct === 'FT' ? 'LT1' : null, ct, ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const cyCua = (sid: number) => get('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid).id as number;
  const nguoi = (vai = 'teacher') => accounts.createAccount(P.admin, { email: `d43a2.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d43a2', fullName: `Người D43A2 ${seq}`, roles: [{ role: vai, branches: ['MB'] }] }).userId as number;
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const gan = (l: number, u: number, skill: string | null = null) => them(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);
  const chuyen = (sid: number, den: number, n = TODAY, banGiao = true) => {
    setConfig('demo_date', n); xoaNho();
    const enr = llt.lopHienTaiCua(sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(den, enr.class_id), n, llt.tuCuoiKhoaCua(enr, n, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, sid, [enr.class_id, den], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: n,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: den, lyDo: 'Phép kiểm 43a2', mucTieu: 6, banGiao })] }), (k: any) => k.daChuyen.includes(sid));
    assert(r.dao, `chuyển ngay: ${JSON.stringify(r).slice(0, 300)}`); xoaNho();
    return { id: get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', sid).id as number, dao: r.dao as number };
  };
  const nguoiXem = (u: number | any) => moXemCaCn(typeof u === 'number' ? loadPrincipal(u) : u);
  const sk = (u: number | any, sid: number, cy: number | null = null) => { xoaNho(); return chayTrongRequest('GET', () => suKienHocVien(nguoiXem(u), sid, cy)); };
  const cua = (r: any, loai: string) => [...r.moc, ...r.khac].filter((x: any) => x.loai === loai);
  const demCau = (fn: () => void) => { let n = 0; const goc = conn.prepare.bind(conn); (conn as any).prepare = (s: string) => { n += 1; return goc(s); }; try { fn(); } finally { (conn as any).prepare = goc; } return n; };
  /** Một lượt MT có điểm Reading 5 (SOS mức `muc`), ba bước phối hợp GVCN, hai Case L và R. */
  const sos = (sid: number, classId: number, so: number, tuan: string, o: { muc?: number; buoc?: number; cases?: string[]; bai?: boolean } = {}) => {
    const cy = cyCua(sid), luc = `${addDays(tuan, 2)}T03:00:00.000Z`;
    const a = them(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, attempt_no, kind, status, planned_period_id, created_at) VALUES (?,?,?,?, 'mock', 'done', ?, ?)`, sid, cy, classId, so, ensurePeriod(tuan).id, luc);
    const kns = o.cases ?? ['listening', 'reading'];
    for (const k of ['listening', 'reading']) {
      them(`INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?,?,5)`, a, k);
      them(`INSERT INTO case_signals (attempt_id, student_id, skill, sos_level, status, detected_on, raised_on, verify_due, created_at) VALUES (?,?,?,?, 'linked', ?, ?, ?, ?)`, a, sid, k, o.muc ?? 2, luc.slice(0, 10), luc.slice(0, 10), luc.slice(0, 10), luc);
    }
    const ids = kns.map((k) => them(`INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, status, title, created_at) VALUES (?,?,?,?,?, 'open', ?, ?)`, a, sid, cy, k, k, `Case ${k}`, luc));
    for (const k of ['remind_class', 'talk_student', 'extra_homework'].slice(0, o.buoc ?? 3))
      them(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?,?,?, 'pending', ?)`, a, sid, k, luc);
    xoaNho(); return { a, cases: ids };
  };
  const xongBuoc = (a: number) => { chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE attempt_id = ?`, TODAY, a); xoaNho(); };

  // ---------------------------------------------------------------- Việc 5
  check('43a2-5a · SOS một MT là đúng một mốc gồm các bước và các Case; còn Case thì còn theo dõi, hết cả hai mới xong', thu(() => {
    const X = lop(), a = nguoi(), sid = em(X); gan(X, a);
    const s1 = sos(sid, X, 1, addDays(T2, -42));
    const doc = () => { const m = cua(sk(a, sid), 'sos'); assert(m.length === 1, `số mốc SOS: ${JSON.stringify(m)}`); return m[0]; };
    const m = doc();
    bang([m.ten, m.luotId, m.ngay, m.dang, m.buoc.length, m.mo], ['SOS 2 · MT 1', s1.a, addDays(T2, -40), true, 5, { loai: 'sos_cha', id: s1.a }], 'mốc SOS');
    bang(m.buoc.slice(3).map((b: any) => [b.ten, b.viec, b.trangThai]), [['Case Listening', { loai: 'case', id: s1.cases[0] }, 'dang'], ['Case Reading', { loai: 'case', id: s1.cases[1] }, 'dang']], 'dòng Case');
    bang(cua(sk(a, sid), 'case'), [], 'Case của lượt không đứng riêng');
    xongBuoc(s1.a); chay(`UPDATE sos_cases SET status = 'done', closed_at = ? WHERE id = ?`, NOW, s1.cases[0]);
    assert(doc().dang === true, 'hết bước, còn một Case mà không còn theo dõi');
    chay(`UPDATE sos_cases SET status = 'done', closed_at = ? WHERE id = ?`, NOW, s1.cases[1]);
    assert(doc().dang === false, 'hết cả Case mà vẫn theo dõi');
    const le = them(`INSERT INTO sos_cases (student_id, cycle_id, topic, category, status, title, created_at) VALUES (?,?, 'speaking', 'speaking', 'open', 'x', ?)`, sid, cyCua(sid), NOW);
    bang(cua(sk(a, sid), 'case').map((x: any) => [x.ten, x.mo.id, x.luotId ?? null]), [['Case Speaking', le, null]], 'Case không gắn lượt');
  }));
  check('43a2-5a2 · chuyển lớp: Hoàn tác thì mốc mất; đổi GV chỉ tính lúc HV đang học lớp đó, có bàn giao là mốc, không có thì gập', thu(() => {
    const [X, Y] = [lop(), lop()], [a, b, c] = [nguoi(), nguoi(), nguoi()], sid = em(X, 'FT', addDays(T2, -30)); gan(X, a); gan(Y, b);
    const l1 = chuyen(sid, Y, addDays(TODAY, -20)); setConfig('demo_date', TODAY);
    const m = cua(sk(QL, sid), 'chuyen_lop');
    bang(m.map((x: any) => [x.khoa, x.ngay, x.banGiao.id, x.banGiao.du, x.banGiao.doc]), [[`chuyen_lop:${l1.id}`, addDays(TODAY, -20), l1.id, false, true]], 'chuyển lớp');
    assert(m[0].banGiao.cho.includes(ten(a)), `còn chờ: ${JSON.stringify(m[0].banGiao.cho)}`);
    const doiGv = (l: number, n: string, cu: number, moi: number, coBg: boolean) => {
      const id = them(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_ban_giao, tao_boi, tao_luc, ap_luc) VALUES (?, 'listening', ?, ?, ?, 'da_ap', ?, ?, ?, ?)`, l, cu, moi, n, coBg ? 1 : 0, QL.userId, NOW, NOW);
      if (coBg) { const g = them(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?,?,?,?,?, 'mo', ?, ?)`, l, cu, cu, n, n, NOW, QL.userId); them(`INSERT INTO ban_giao_gv_mon (ban_giao_id, mon, nguoi_moi, doi_id, trang_thai) VALUES (?, 'listening', ?, ?, 'mo')`, g, moi, id); return g; }
      return id;
    };
    doiGv(X, addDays(T2, -35), a, c, false); doiGv(Y, addDays(TODAY, -25), b, c, true);   // trước ngày HV vào từng lớp
    bang(cua(sk(QL, sid), 'doi_gv'), [], 'đổi GV lúc HV chưa học lớp đó');
    const g = doiGv(Y, addDays(TODAY, -5), b, c, true); doiGv(X, addDays(TODAY, -25), a, c, false);
    const r = sk(QL, sid);
    bang(r.moc.filter((x: any) => x.loai === 'doi_gv').map((x: any) => [x.phu, x.banGiao]), [[`L: ${ten(b)} → ${ten(c)}`, { id: g, loai: 'gv', cho: [ten(b)], du: false, doc: true }]], 'có bàn giao');
    bang(r.khac.filter((x: any) => x.loai === 'doi_gv').map((x: any) => x.ngay), [addDays(TODAY, -25)], 'không bàn giao');
    htcn.hoanTacChuyenNgay(QL, sid, l1.dao, 'students');
    bang(cua(sk(QL, sid), 'chuyen_lop'), [], 'Hoàn tác chuyển lớp');
  }));
  check('43a2-5a3 · sự kiện đứng đúng lộ trình: lộ trình khác, HV khác thì 404; tình hình, Tạm dừng, Target, xử lý vi phạm đủ và mất khi rút', thu(() => {
    const X = lop(), a = nguoi(), sid = em(X), s2 = em(X), c1 = cyCua(sid); gan(X, a);
    const D = (n: number) => `${addDays(TODAY, n)}T03:00:00.000Z`;
    const th = them(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai) VALUES (?,?, 'gv_tvv', 'NOI DUNG RIENG', ?, ?, 'mo')`, sid, X, a, D(-30));
    for (const [k, n] of [['pause', -28], ['resume', -21]] as const) them(`INSERT INTO journey_events (student_id, event_type, event_date, title, detail, created_at) VALUES (?,?,?,?,?,?)`, sid, k, addDays(TODAY, n), k, 'Đi du lịch', NOW);
    them(`INSERT INTO cycle_target_revisions (cycle_id, old_target, new_target, effective_from, created_at) VALUES (?, 6, 6.5, ?, ?)`, c1, addDays(TODAY, -26), NOW);
    const xl = them(`INSERT INTO discipline_measures (student_id, cycle_id, class_id, kind, status, performed_on, violation_count_at_confirm, created_at, created_by) VALUES (?,?,?, 'report_1', 'done', ?, 3, ?, ?)`, sid, c1, X, addDays(TODAY, -15), NOW, QL.userId);
    const g = (r: any) => [...r.moc, ...r.khac].map((x: any) => [x.loai, x.ngay, x.ten, x.phu ?? null]);
    bang(g(sk(a, sid)), [['vi_pham', addDays(TODAY, -15), 'Vi phạm · RP 1.1', '3 vi phạm'], ['tinh_hinh', addDays(TODAY, -30), 'Tình hình học tập', ten(a)], ['tam_dung', addDays(TODAY, -28), 'Tạm dừng', null],
      ['tam_dung', addDays(TODAY, -21), 'Quay lại học', null], ['target', addDays(TODAY, -26), 'Đổi Target', '6.0 → 6.5']], 'đủ sự kiện');
    assert(!JSON.stringify(sk(a, sid)).includes('NOI DUNG RIENG'), 'mốc tình hình không mang nội dung');
    const c2 = them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,2,'LT2','FT',7,?,?, 'active', ?)`, sid, ensurePeriod(T2).id, addDays(TODAY, -21), NOW);
    chay(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`, addDays(TODAY, -23), c1);
    bang([g(sk(a, sid)).map((x) => x[2]), g(sk(a, sid, c1)).map((x) => x[2])], [['Quay lại học'], ['Vi phạm · RP 1.1', 'Tình hình học tập', 'Tạm dừng', 'Đổi Target']], 'mỗi sự kiện một lộ trình; không ghi lộ trình thì theo ngày');
    void c2;
    chay(`UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?`, xl); chay(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'rut' WHERE id = ?`, th);
    bang(g(sk(a, sid, c1)).map((x) => x[2]), ['Tạm dừng', 'Đổi Target'], 'thu hồi, rút');
    bang([ma(() => sk(a, sid, cyCua(s2))), ma(() => sk(a, sid, 999999))], [404, 404], 'lộ trình không của HV');
  }));
  check('43a2-5b · việc tay chỉ người liên quan thấy, việc tự giao thì Head cũng không; BPXL chỉ có tên và ngày SOS', thu(() => {
    const X = lop(), [a, b, theo] = [nguoi(), nguoi(), nguoi()], sid = em(X); gan(X, a); gan(X, b, 'reading');
    const tvv = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.branch_id = ? AND NOT EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = ur.user_id AND k.id != ur.id) LIMIT 1`, MB)?.id;
    const bp = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND NOT EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = ur.user_id AND k.id != ur.id) LIMIT 1`)?.id;
    assert(tvv && bp, 'thiếu tài khoản TVV, BPXL'); chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, sid);
    const tay = (title: string, tao: number, lam: number, them1: object = {}) => {
      const id = them(`INSERT INTO tasks (code, title, branch_id, assignee_user_id, created_by, kind, progress, created_at) VALUES (?,?,?,?,?, 'branch_ops', 'not_started', ?)`, `D43A2-${++seq}`, title, MB, lam, tao, NOW);
      for (const [k, v] of Object.entries(them1)) chay(`UPDATE tasks SET ${k} = ? WHERE id = ?`, v, id);
      them(`INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)`, id, sid, NOW); return id;
    };
    const v1 = tay('VIEC HEAD GIAO', QL.userId, a); tay('VIEC TU GIAO', a, a);
    tay('VIEC CON', QL.userId, a, { parent_task_id: v1 }); tay('VIEC KHUNG', QL.userId, a, { tuyen_loai: 'hv_moi', tuyen_khoa: sid }); tay('VIEC CUA CASE', QL.userId, a, { cha_loai: 'sos', cha_id: 1 });
    them(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('van_hanh', ?, ?, 'tay', ?)`, v1, theo, NOW); gan(X, theo, 'listening');
    const thay = (u: number | any) => { const s = JSON.stringify(sk(u, sid)); return ['VIEC HEAD GIAO', 'VIEC TU GIAO', 'VIEC CON', 'VIEC KHUNG', 'VIEC CUA CASE'].filter((x) => s.includes(x)); };
    bang([thay(a), thay(QL), thay(theo), thay(b), thay(tvv)], [['VIEC HEAD GIAO', 'VIEC TU GIAO'], ['VIEC HEAD GIAO'], ['VIEC HEAD GIAO'], [], []], 'ai thấy việc nào');
    bang(cua(sk(b, sid), 'viec_tay').length, 0, 'người không liên quan không nhận số đếm');
    const s1 = sos(sid, X, 1, addDays(T2, -28)); them(`INSERT INTO discipline_measures (student_id, cycle_id, class_id, kind, status, performed_on, created_at, created_by) VALUES (?,?,?, 'report_1', 'done', ?, ?, ?)`, sid, cyCua(sid), X, TODAY, NOW, QL.userId);
    them(`INSERT INTO case_interventions (case_id, kind, description, status, created_at) VALUES (?, 'tutor', 'PA RIENG', 'started', ?)`, s1.cases[0], NOW);
    bang(sk(bp, sid), { moc: [{ khoa: `sos:${s1.a}`, loai: 'sos', ngay: addDays(T2, -26), luotId: s1.a, ten: 'SOS 2 · MT 1' }], khac: [] }, 'BPXL');
    const chu = JSON.stringify(sk(bp, sid)); for (const x of ['Case', 'RP', 'REPORT', 'PA RIENG', ten(a), ten(b), 'VIEC']) assert(!chu.includes(x), `BPXL thấy "${x}"`);
    const ngoai = accounts.createAccount(P.admin, { email: `d43a2.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d43a2', fullName: 'GV chi nhánh khác', roles: [{ role: 'teacher', branches: [get(`SELECT code FROM branches WHERE id != ? AND code != 'HO' LIMIT 1`, MB).code] }] }).userId;
    bang(ma(() => sk(ngoai, sid)), 403, 'GV chi nhánh khác');
  }));
  check('43a2-5c · số câu không theo số mốc', thu(() => {
    const [X, Y] = [lop(), lop()], [a, b] = [nguoi(), nguoi()], it = em(X), nhieu = em(X); gan(X, a); gan(Y, b); gan(Y, a, 'reading');
    sos(it, X, 1, addDays(T2, -49));
    for (const [k, n] of [[1, -56], [2, -42], [3, -28], [4, -14]] as const) sos(nhieu, X, k, addDays(T2, n));
    for (let k = 0; k < 6; k++) them(`INSERT INTO discipline_measures (student_id, cycle_id, class_id, kind, status, performed_on, created_at, created_by) VALUES (?,?,?, 'report_1', 'done', ?, ?, ?)`, nhieu, cyCua(nhieu), X, addDays(TODAY, -k), NOW, QL.userId);
    chuyen(nhieu, Y, addDays(TODAY, -12)); chuyen(it, Y, addDays(TODAY, -12)); setConfig('demo_date', TODAY);
    const so = (u: any, s: number) => { const p = nguoiXem(u); sk(p, s); return demCau(() => sk(p, s)); };
    assert(sk(QL, nhieu).moc.length >= 11, `số mốc ${sk(QL, nhieu).moc.length}`);
    console.log(`      (đo câu Sự kiện: ít mốc QL ${so(QL, it)} GV ${so(a, it)} · nhiều mốc QL ${so(QL, nhieu)} GV ${so(a, nhieu)})`);
    bang([so(QL, nhieu), so(a, nhieu)], [so(QL, it), so(a, it)], 'số câu');
  }));
  check('43a2-5d · tình hình: TVV hỏi mở được, GV báo thì mở việc Trao đổi với PH, chưa có việc đó thì không bấm được', thu(() => {
    const X = lop(), a = nguoi(), sid = em(X); gan(X, a);
    const th = (chieu: string) => them(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai) VALUES (?,?,?, 'x', ?, ?, 'mo')`, sid, X, chieu, a, NOW);
    const [hoi, bao, le] = [th('tvv_gvcn'), th('gv_tvv'), th('gv_tvv')], v = them(`INSERT INTO viec_bao_ph (student_id, tinh_hinh_id, nhan, han, trang_thai, tao_luc) VALUES (?,?, 'x', ?, 'mo', ?)`, sid, bao, TODAY, NOW);
    const m = new Map(cua(sk(a, sid), 'tinh_hinh').map((x: any) => [x.khoa, x.mo ?? null]));
    bang([hoi, bao, le].map((id) => m.get(`tinh_hinh:${id}`)), [{ loai: 'tinh_hinh', id: hoi }, { loai: 'bao_ph', id: v }, null], 'mở gì');
  }));
  check('43a2-5e · N539 ⑰: GV cùng chi nhánh thấy GV cũ, GV mới, ai còn nợ bàn giao như người của lớp, Head, TVV; không mở được phiếu; GV chi nhánh khác 403, BPXL không có mốc', thu(() => {
    const [X, Y, Z] = [lop(), lop(), lop()], [a, b, c, e, la] = [nguoi(), nguoi(), nguoi(), nguoi(), nguoi()], sid = em(X), n = addDays(TODAY, -5), n2 = addDays(TODAY, -3);
    gan(X, a); gan(Y, b); gan(Y, e, 'reading'); gan(Z, la); chuyen(sid, Y, addDays(TODAY, -12)); setConfig('demo_date', TODAY);
    const doi = (khoa: string, ngay: string) => them(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_ban_giao, tao_boi, tao_luc, ap_luc) VALUES (?,?,?,?,?, 'da_ap', 1, ?, ?, ?)`, Y, khoa, c, e, ngay, QL.userId, NOW, NOW);
    const g = them(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?,?,?,?,?, 'mo', ?, ?)`, Y, c, c, n, n, NOW, QL.userId);
    them(`INSERT INTO ban_giao_gv_mon (ban_giao_id, mon, nguoi_moi, doi_id, trang_thai) VALUES (?, 'reading', ?, ?, 'mo')`, g, e, doi('reading', n)); doi('listening', n2);
    const chu = (u: number | any) => JSON.stringify(sk(u, sid)), r = sk(la, sid);
    /* Chỉ thêm ba điều đó: ngoài tên người thì cùng trường, không mở được phiếu. */
    bang(cua(r, 'doi_gv').map((x: any) => [x.phu, x.banGiao?.cho ?? null, x.banGiao?.du ?? null, x.banGiao?.doc ?? null]), [[`R: ${ten(c)} → ${ten(e)}`, [ten(c)], false, false], [`L: ${ten(c)} → ${ten(e)}`, null, null, null]], 'đổi GV');
    bang([ma(() => bgGv.phieuBanGiaoGv(nguoiXem(la), g))], [403], 'phiếu');
    const ngoai = accounts.createAccount(P.admin, { email: `d43a2.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d43a2', fullName: 'GV chi nhánh khác', roles: [{ role: 'teacher', branches: [get(`SELECT code FROM branches WHERE id != ? AND code != 'HO' LIMIT 1`, MB).code] }] }).userId;
    bang([ma(() => sk(ngoai, sid)), cua(sk(nguoi('scheduler'), sid), 'doi_gv').length, cua(sk(nguoi('scheduler'), sid), 'chuyen_lop').length], [403, 0, 0], 'người không được');
    for (const u of [la, b, e, QL, nguoi('consultant')]) { const s = chu(u); assert(s.includes(`R: ${ten(c)} → ${ten(e)}`) && cua(sk(u, sid), 'chuyen_lop')[0].banGiao.cho.includes(ten(a)), `mất tên: ${s.slice(0, 400)}`); }
  }));
  // ---------------------------------------------------------------- Việc 6
  check('43a2-6 · chia giai đoạn: Case của MT 1 mở sau MT 2 vẫn ở MT 1, mốc trước MT đầu ở dưới cùng, MT chưa điểm là Sắp tới, không mất mốc', () => {
    const m = (khoa: string, ngay: string, luotId?: number) => ({ khoa, ngay, luotId, loai: 'sos', ten: khoa });
    const L = [{ khoa: 'a1', id: 1, iso: '2026-09-07', coDiem: true }, { khoa: 'a2', id: 2, iso: '2026-10-05', coDiem: true }, { khoa: 'a3', id: 3, iso: '2026-10-19', coDiem: false }];
    const moc = [m('case', '2026-10-08', 1), m('tinh', '2026-10-08'), m('target', '2026-09-01'), m('mt3', '2026-10-13', 3)], khac = [m('viec', '2026-09-20'), m('viec2', '2026-10-05')];
    const r = d.chiaGiaiDoan(L, '2026-10-14', { moc, khac }), k = (x: any) => [x.khoa ?? 'dau', x.moc.map((y: any) => y.khoa), x.khac.map((y: any) => y.khoa)];
    bang([r.sapToi, r.giaiDoan.map(k), k(r.dau)], [['a3'], [['a2', ['mt3', 'tinh'], ['viec2']], ['a1', ['case'], ['viec']]], ['dau', ['target'], []]], 'giai đoạn');
    const dem = (x: any) => [...x.giaiDoan, x.dau].reduce((n: number, g: any) => n + g.moc.length + g.khac.length, 0);
    bang(dem(r), moc.length + khac.length, 'tổng mốc');
    const r0 = d.chiaGiaiDoan([], '2026-10-14', { moc, khac }); bang([r0.giaiDoan, dem(r0), r0.dau.moc[0].khoa], [[], 6, 'mt3'], 'chưa có MT nào');
    bang(d.chiaGiaiDoan([{ khoa: 'cu', id: 9, iso: '2026-09-28', coDiem: false }], '2026-10-14', { moc: [], khac: [] }), { sapToi: [], giaiDoan: [{ khoa: 'cu', moc: [], khac: [] }], dau: { moc: [], khac: [] } }, 'MT tuần cũ chưa điểm không phải Sắp tới');
  });
  // ---------------------------------------------------------------- Việc 7
  check('43a2-7 · phiếu bàn giao cũ: GVCN lớp cũ sửa được, GVBM chỉ môn mình, GV lớp mới chỉ đọc, BPXL không mở; chỉ đúng HV của mốc', thu(() => {
    const [X, Y, Z] = [lop(), lop(), lop()], [cn, l1, moi] = [nguoi(), nguoi(), nguoi()], bp = nguoi('scheduler'), [h1, h2, h3] = [em(X), em(X), em(X)], cu = addDays(TODAY, -60);
    gan(X, cn); gan(X, l1, 'listening'); gan(Y, moi); gan(Z, nguoi());
    const lx = chuyen(h1, Y, cu), l2 = chuyen(h2, Z, cu); bg.xacNhanBanGiao(loadPrincipal(cn), lx.id, 'Nhận xét chung của phép kiểm'); setConfig('demo_date', TODAY); xoaNho();
    const doc = (u: number) => { xoaNho(); return bg.phieuBanGiao(nguoiXem(u), { lenhId: lx.id }); }, sua = (u: number) => doc(u).ds[0].suaDuoc;
    bang([sua(cn), doc(cn).nguoiXem.xacNhan], [true, true], 'GVCN lớp cũ'); bang([sua(l1), doc(l1).nguoiXem.xacNhan, doc(l1).nguoiXem.monGhi], [true, false, ['listening']], 'GVBM lớp cũ');
    bang([sua(moi), doc(moi).nguoiXem.xemTuNguon], [false, false], 'GV lớp mới');
    bg.ghiMon(loadPrincipal(l1), lx.id, 'listening', 'Nghe ổn'); bang([ma(() => bg.ghiMon(loadPrincipal(l1), lx.id, 'reading', 'x')), ma(() => bg.ghiMon(loadPrincipal(moi), lx.id, 'listening', 'x'))], [403, 403], 'sửa ngoài phần mình');
    bang(ma(() => doc(bp)), 403, 'BPXL'); bang(sk(bp, h1).moc, [], 'BPXL không có mốc chuyển lớp');
    bang(doc(cn).ds.map((e: any) => e.lenhId), [lx.id], 'chỉ HV của mốc'); void l2;
    const mocCua = (u: number) => cua(sk(u, h1), 'chuyen_lop')[0].banGiao; bang([mocCua(cn).doc, mocCua(moi).doc, mocCua(cn).id], [true, true, lx.id], 'mốc mở đúng phiếu');
    chuyen(h3, Y, TODAY, false); const k = cua(sk(cn, h3), 'chuyen_lop')[0]; bang([k.banGiao ?? null, k.chuyen.lyDo, k.chuyen.nguoi], [null, 'Phép kiểm 43a2', ten(QL.userId)], 'không bàn giao thì có phiếu chuyển lớp');
  }));
  // ---------------------------------------------------------------- Việc 8
  const { build }: any = await import('esbuild');
  const goi = await build({ entryPoints: [path.join(REPO, 'web/src/modules/students/hoSo/oDiem.tsx')], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', alias: { '@shared': path.join(REPO, 'shared') }, logLevel: 'error', define: { window: '__w' }, banner: { js: 'const __w = { addEventListener() {} };' } });
  const { diemLoTrinh }: any = await import(`data:text/javascript;base64,${Buffer.from(goi.outputFiles[0].contents).toString('base64')}`);
  check('43a2-8 · bảng điểm của HV chuyển lớp giữa lộ trình như HV thường: cùng môn, cùng kỹ năng, cùng mốc; chỉ khác vạch chuyển lớp', thu(() => {
    const [X, Y] = [lop(), lop()], [o, c] = [em(X), em(X)]; for (const s of [o, c]) sos(s, X, 1, addDays(T2, -42)); chuyen(c, Y, addDays(TODAY, -14)); setConfig('demo_date', TODAY);
    const ve = (sid: number) => {
      xoaNho(); const r = chayTrongRequest('GET', () => studentProfile(nguoiXem(QL), sid)) as any;
      return diemLoTrinh({ cy: r.cycle, attempts: r.attempts, rows: r.bangKyNang?.rows ?? [], lopQua: r.enrollments, loTrinhs: r.cycles ?? [], homNay: TODAY, ketThuc: null });
    };
    const [a, b] = [ve(o), ve(c)], gon = (r: any) => [r.mon, r.ratio, r.coOvr, r.ds.map((x: any) => [x.category, x.band]), r.moc.map((m: any) => [m.loai, m.iso, m.v]), r.ds.map((x: any) => r.moc.map((m: any) => r.o(x.category, m).v))];
    assert(a.moc.length >= 1 && a.moc.some((m: any) => m.v != null || m.rieng), 'bộ mẫu không có mốc có điểm'); bang(gon(b), gon(a), 'bảng điểm'); bang([a.chuyen.length, b.chuyen.length], [0, 1], 'vạch chuyển lớp');
  }));
}
