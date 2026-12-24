/**
 * PHÉP KIỂM ĐỢT 25b — lớp, chuyển lớp, phân công, Cuối khoá (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ban-giao-dot-25b.md).
 */
export async function runPrDot25bTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const util: any = await import('../util.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { capNhatConOCho }: any = await import('../fasttrack/conOCho.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const QL = P.mbManager;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const start = addDays(T2, -28);
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d25b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25b', fullName: `Thử D25B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number) => {
    const ten = `Thử D25B HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D25B-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  /** Lớp A (GVCN, L, S) · C (R) · D (W1, W2), một HV; B chưa dạy. */
  const dung = (code = 'MB D25B-X') => {
    const [A, B, C, D] = [nguoi(), nguoi(), nguoi(), nguoi()];
    const X = lopFt(code, { gvcn: A, listening: A, reading: C, writing1: D, writing2: D, speaking: A });
    xoaNho();
    return { A, B, C, D, X, hv: hvMoi(X) };
  };

  /* ------------------------------------------------------------------ b1 · bài đã có điểm ở lại lớp cũ */
  console.log('\nĐỢT 25b — b1: chuyển lớp Ngay hôm nay, bài đã có điểm');
  /** Bài MT tuần `tuan`: `diem` = ô đã chấm, `huy` = kỹ năng Đã huỷ. */
  const bai = (sid: number, lop: number, no: number, tuan: string, diem: string[], huy: string[] = []) => {
    const ky = week.ensurePeriod(tuan).id as number, cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const id = Number(chay(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, plan_source, created_at) VALUES (?,?,?,'mock',?,'planned',?,'auto',?)`, sid, lop, cy, no, ky, NOW).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) chay(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, created_at) VALUES (?,?,1,?,?,?)`, id, k, huy.includes(k) ? 'cancelled' : 'scheduled', ky, NOW);
    for (const k of diem) chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,5,?)`, id, k, NOW);
    capNhatConOCho([id]);
    return id;
  };
  const lopBai = (id: number) => get('SELECT class_id c FROM assessment_attempts WHERE id = ?', id).c as number;
  check('D25b-1 · bài đủ điểm trừ kỹ năng Đã huỷ ở lại lớp cũ; bài chưa thi và bài tuần này còn dở đi theo HV; Hoàn tác về đúng', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y');
    const xong = bai(x.hv, x.X, 1, addDays(T2, -14), ['listening', 'reading', 'writing1', 'writing2'], ['speaking']);
    const dang = bai(x.hv, x.X, 2, T2, ['listening']);
    const sau = bai(x.hv, x.X, 3, addDays(T2, 14), []);
    const o = get('SELECT status s, o_cho_tu o FROM assessment_attempts WHERE id = ?', xong);
    bang([o.s, o.o], ['planned', null], 'tiền đề: bài chưa "done" mà không còn ô chờ');
    xoaNho();
    const r = htcn.chuyenNgayCoHoanTac(QL, x.hv, [x.X, y.X], () => lenh.raLenh(QL, { lopNguonId: x.X, boiCanh: 'giua-khoa', tuanChung: TODAY, dongs: [lenh.dongTuBody({ studentId: x.hv, huong: 'chuyen_lop', toClassId: y.X, lyDo: 'D25b' })] }), (k: any) => k.daChuyen.length > 0);
    assert(r.dao, JSON.stringify(r)); xoaNho();
    bang([lopBai(xong), lopBai(dang), lopBai(sau)], [x.X, y.X, y.X], 'lớp của ba bài');
    htcn.hoanTacChuyenNgay(QL, x.hv, r.dao); xoaNho();
    bang([lopBai(xong), lopBai(dang), lopBai(sau)], [x.X, x.X, x.X], 'sau Hoàn tác');
  }));
}
