/**
 * PHÉP KIỂM N161 (chủ SP 08/12, sửa N57): ghi / gỡ vắng lịch MT theo vai — một luật cho Báo vắng (`baoVang`) và Bỏ vắng (`goVangDaChot` / `duocGoDau`).
 *  N161-1 được: Head, GĐCN, Admin, QT, GVCN, GV nhập ô, BPXL MB, Lead BPXL (toàn hệ thống), BPXL CP ở lớp MB (N77: lịch MT mọi chi nhánh)
 *  · N161-2 403: TVV, Lead TVV, CX — cả báo lẫn gỡ · N161-3 BPXL vẫn không đụng điểm: kỹ năng đã có điểm 403, Huỷ điểm 403, lớp thường (`duocGoDau` không `kind`) không
 *  · N161-4 bảng thao tác: BPXL có "Vắng" ở lịch MT, không ở lớp thường; vẫn không Huỷ điểm / Khôi phục điểm.
 */
export async function runPrN161VangTests(t: any) {
  const { check, assert, conn, P, classId } = t;
  if (!conn) return;
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { mondayOf } = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nN161 · vắng lịch MT theo vai: BPXL được (không điểm), TVV / Lead TVV / CX không');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  const today = demoToday();
  const lop = classId('MB FT 101');
  /** Kỹ năng Mock còn chờ thi tuần này ở MB FT 101 (L / R — không Writing hai ô). */
  const choThi = (kn: string[] = ['listening', 'reading']) => all(
    `SELECT a.id, a.class_id, a.student_id, a.kind, k.skill FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id
       JOIN report_periods rp ON rp.id = k.planned_period_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND k.required = 1 AND k.sit_status = 'scheduled'
        AND rp.week_start = ? AND k.skill IN (SELECT value FROM json_each(?))
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = k.skill AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
      ORDER BY a.id`, lop, mondayOf(today), JSON.stringify(kn));
  let seq = 0;
  const tao = (role: string, branches: string[]) => {
    seq += 1;
    return loadPrincipal(accounts.createAccount(P.admin, { email: `n161.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n161', fullName: `Thử N161 ${seq}`,
      roles: [{ role, branches }] }).userId as number);
  };
  /** Báo rồi gỡ bằng CHÍNH người đó: [mã báo, mã gỡ] (null = được). */
  const baoRoiGo = (p: any, kn?: string[]) => {
    const em = choThi(kn)[0];
    assert(em, 'cần một kỹ năng Mock chờ thi tuần này ở MB FT 101');
    const bao = ma(() => absence.baoVang(p, em.id, em.skill, 'N161 thử', today));
    if (bao !== null) absence.baoVang(P.mbManager, em.id, em.skill, null, today);   // người không báo được: Head ghi để thử gỡ
    const dau = absence.dauDaChot(em.id, em.skill);
    assert(dau, 'báo vắng phải để lại dấu "-" đã chốt');
    const go = ma(() => absence.goVangDaChot(p, em.id, em.skill, dau, today));
    return [bao, go];
  };

  check('N161-1 · được báo + gỡ vắng MT: Head, GĐCN, Admin, QT, GVCN, GV nhập ô, BPXL MB, Lead BPXL, BPXL CP (N77 mọi chi nhánh)', () => {
    const ca: [string, () => any][] = [
      ['Head', () => P.mbManager], ['GĐCN', () => tao('branch_director', ['MB'])], ['Admin', () => tao('office_admin', ['MB'])], ['QT', () => P.admin],
      ['GVCN', () => P.coreTeacher],
      ['BPXL MB', () => tao('scheduler', ['MB'])], ['Lead BPXL', () => tao('scheduler', [])], ['BPXL CP', () => tao('scheduler', ['CP'])],
    ];
    const sai = ca.flatMap(([ten, p]) => thu(() => { const [b, g] = baoRoiGo(p()); return b === null && g === null ? [] : [`${ten}: báo ${b} · gỡ ${g}`]; }));
    thu(() => { const [b, g] = baoRoiGo(P.lrTeacher, ['listening']); if (b !== null || g !== null) sai.push(`GV nhập ô L: báo ${b} · gỡ ${g}`); });
    assert(!sai.length, sai.join(' | '));
  });

  check('N161-2 · TVV, Lead TVV, CX: báo vắng 403, gỡ vắng 403', () => {
    const ca: [string, () => any][] = [['TVV', () => tao('consultant', ['MB'])], ['Lead TVV', () => tao('lead_consultant', ['MB'])], ['CX', () => tao('cx', ['MB'])]];
    const sai = ca.flatMap(([ten, p]) => thu(() => { const [b, g] = baoRoiGo(p()); return b === 403 && g === 403 ? [] : [`${ten}: báo ${b} · gỡ ${g}`]; }));
    assert(!sai.length, sai.join(' | '));
  });

  check('N161-3 · BPXL không đụng điểm: kỹ năng có điểm 403 (điểm giữ), Huỷ điểm 403; vai ghép GV + BPXL vẫn được; gỡ "-" lớp thường (không `kind`) không', () => thu(() => {
    const bp = tao('scheduler', ['MB']);
    const em = choThi()[0];
    svc.saveScore(P.mbManager, em.id, em.skill, { rawScore: 20, rawTotal: 40 });
    assert(ma(() => absence.baoVang(bp, em.id, em.skill, null, today)) === 403, 'BPXL báo vắng kỹ năng có điểm phải 403');
    assert(all('SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill = ? AND raw_score = 20', em.id, em.skill).length === 1, 'điểm phải giữ');
    assert(ma(() => absence.huyDiemKn(bp, em.id, em.skill, true, 'thử', today)) === 403, 'BPXL Huỷ điểm phải 403');
    /* Vai ghép GV nhập ô + BPXL: vẫn báo vắng được kỹ năng có điểm (quyền GV — rà bảo mật PR). */
    const ghep = loadPrincipal(accounts.createAccount(P.admin, { email: `n161.ghep${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n161', fullName: 'Thử N161 ghép',
      roles: [{ role: 'teacher', branches: ['MB'] }, { role: 'scheduler', branches: ['MB'] }] }).userId as number);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,0,'2026-01-01','active',?)`)
      .run(ghep.userId, lop, em.skill, '2026-09-14T00:00:00.000Z');
    xoaNho();
    const g = ma(() => absence.baoVang(loadPrincipal(ghep.userId), em.id, em.skill, null, today));
    assert(g === null, `GV + BPXL báo vắng kỹ năng có điểm: ${g}`);
    assert(absence.duocGoDau(bp, { classId: lop, skill: 'listening', today, kind: 'mock' }) === null, 'BPXL gỡ "-" Mock được');
    assert(absence.duocGoDau(bp, { classId: lop, skill: 'listening', today }) !== null, 'BPXL gỡ "-" lớp thường (không kind) vẫn không');
  }));

  check('N161-4 · bảng thao tác: BPXL (`diem: false`) có Vắng ở lịch MT đang thi, không ở lớp thường; vẫn không Huỷ / Khôi phục điểm', () => {
    const q = { nhapDiem: false, quanLy: true, gvcn: false, laFt: true, dotHoanTat: false, diemHuy: true, diem: false };
    const ft = dm.thaoTacKyNang('dang-thi', q).menu as string[];
    assert(ft.includes('bao-vang') && !ft.includes('huy-diem') && !ft.includes('khoi-phuc-diem'), ft.join());
    assert(!dm.thaoTacKyNang('dang-thi', { ...q, laFt: false }).menu.includes('bao-vang'), 'lớp thường: BPXL không Vắng');
    const hop = dm.menuHopKyNang('dang-thi', q, false).find((m: any) => m.muc === 'bao-vang');
    assert(hop.duoc && hop.viSao === null, JSON.stringify(hop));
  });
}
