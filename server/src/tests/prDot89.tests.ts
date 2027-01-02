import fs from 'node:fs';
/** PHÉP KIỂM ĐỢT 89 (N618 đến N620, chủ SP 02/01/2027): panel Bàn giao, mô tả việc Trao đổi với PH khi chuyển lớp. Tên trong ca là tên giả. */
export async function runPrDot89Tests({ check, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 89 · Panel Bàn giao, mô tả Trao đổi với PH');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts'), bg: any = await import('../classes/banGiao.ts'), { daiLop }: any = await import('../classes/daiChuyenLop.ts'), { xemGiaoViec }: any = await import('../worklist/giaoViec.ts');
  const { loadPrincipal }: any = await import('../permissions.ts'), { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { tuanLich }: any = await import('../../../shared/domain/index.ts'), { demoToday }: any = await import('../demoConfig.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d89.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d89', fullName: `Người D89 ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = (gan: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D89-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gan)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho(); return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D89 ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D89-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };

  const TUAN = addDays(T2, 14);
  const raLenh = (tu: number, ds: [number, number][]) => bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: ds.map(([s, den]) => ({ studentId: s, huong: 'chuyen_lop', toClassId: den, tuan: TUAN, lyDo: '' })) })).ok.length, ds.length, 'dựng');
  const ten = (s: number) => one('SELECT full_name n FROM students WHERE id = ?', s).n as string, maLop = (l: number) => one('SELECT code c FROM classes WHERE id = ?', l).c as string;
  check('89-1 · HV chuyển lớp rồi tạm dừng: phiếu chưa xác nhận ra khỏi panel, dải Hồ sơ lớp và việc, ba nơi cùng số; phiếu đã xác nhận vẫn đọc được; học lại từ lúc đó không đổi HV khác', thu(() => {
    const g = nguoi('teacher'), G = loadPrincipal(g), A = lop({ gvcn: g }), B = lop({ gvcn: nguoi('teacher') }), [a, b, c] = [em(A), em(A), em(A)];
    raLenh(A, [[a, B], [b, B], [c, B]]);
    const so = () => { const p = lam(() => bg.phieuBanGiao(G, { lopNguonId: A })), v = lam(() => bg.viecBanGiao(g, null, A)).find((x: any) => x.loai === 'gvcn'), d = lam(() => daiLop(G, A, { pr: {}, ft: true, ct: 'FT' })).banGiao; return [p.ds.map((e: any) => e.studentId).sort(), p.tong, v?.n, d?.tong]; };
    bang(so(), [[a, b, c].sort(), 3, 3, 3], 'trước');
    chay(`UPDATE students SET status = 'inactive' WHERE id = ?`, b); bang(so(), [[a, c].sort(), 2, 2, 2], 'tạm dừng');
    const l = one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ?', c).id; lam(() => bg.xacNhanBanGiao(G, l, 'Nhận xét đủ mười lăm ký tự.')); chay(`UPDATE students SET status = 'inactive' WHERE id = ?`, c);
    assert(lam(() => bg.phieuBanGiao(G, { lopNguonId: A })).ds.some((e: any) => e.studentId === c && e.xacNhan), 'đã xác nhận rồi mới tạm dừng: vẫn đọc được');
  }));
  check('89-2 · Mô tả việc Trao đổi với PH khi chuyển lớp: kể đúng HV của lớp cũ do TVV này giữ, mỗi HV sang lớp nào, tuần nào; HV của TVV khác không có; một HV thì một câu có tên; huỷ một HV thì ra khỏi danh sách', thu(() => {
    const t1 = nguoi('consultant'), t2 = nguoi('consultant'), A = lop({ gvcn: nguoi('teacher') }), B = lop({ gvcn: nguoi('teacher') }), C = lop({ gvcn: nguoi('teacher') }), [a, b, c] = [em(A, t1), em(A, t1), em(A, t2)];
    raLenh(A, [[a, B], [b, C], [c, B]]); const tuan = tuanLich(TUAN, demoToday());
    const moTa = (s: number) => { const v = one(`SELECT v.id FROM viec_bao_ph v JOIN lenh_chuyen_lop l ON l.id = v.lenh_chuyen_id WHERE v.student_id = ? ORDER BY v.id DESC`, s); return lam(() => xemGiaoViec(P.admin, 'bao_ph', v.id)).moTaTuDong as string; };
    bang(moTa(b), ['TVV báo PH việc chuyển lớp.', `**${maLop(A)} · 2 HV**`, `- **${ten(b)}** → ${maLop(C)} · ${tuan}`, `- ${ten(a)} → ${maLop(B)} · ${tuan}`].join('\n'), 'hai HV của TVV 1');
    bang(moTa(c), `TVV báo PH: **${ten(c)}** chuyển ${maLop(A)} → ${maLop(B)} từ ${tuan}.`, 'một HV của TVV 2');
    lam(() => lenh.huyLenh(HEAD, one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ?', a).id, 'Thử')); bang(moTa(b), `TVV báo PH: **${ten(b)}** chuyển ${maLop(A)} → ${maLop(C)} từ ${tuan}.`, 'huỷ một HV');
  }));
  check('89-3 · ô gõ trong phiếu Bàn giao chữ nét thường (N620)', () => {
    const css = fs.readFileSync('web/src/index.css', 'utf8');
    for (const o of ['.bg-tr > dd > .field {', '.bg-kh .bg-o textarea.field {']) assert(/font-weight: 400/.test(css.slice(css.indexOf(o)).split('}')[0]), o);
  });
}
