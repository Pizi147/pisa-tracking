/**
 * PR-HAN-XAC-NHAN (chủ sản phẩm 08/10, đặc tả cuối khoá §4): hạn Xác nhận nguyên nhân Case SOS và Xác nhận PA = 5 ngày (tính cả ngày đầu);
 * Gấp hoặc SOS 3 = 3 ngày. Một hàm quyết số ngày (`soNgayHanXacNhan`) — `hanXacNhan` (Case từ SOS) và `planDueDate` (Case tạo tay) đều gọi qua đó.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrHanTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const attemptsSvc: any = await import('../fasttrack/attempts.ts');
  const weekSvc: any = await import('../platform/week.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const intake: any = await import('../classes/intake.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  console.log('\nPR-HAN · hạn xác nhận 5 ngày (Gấp / SOS 3: 3 ngày)');

  check('HAN1 · hanXacNhan (N480 ①): mọi mức cùng Chủ nhật tuần mở, tối thiểu 4 ngày; hạn Nhận Case (hanNhanCase) giữ 5 / 3 ngày', () => {
    const h = (m: object) => d.hanXacNhan('2026-09-14', m), nc = (m: object) => d.hanNhanCase('2026-09-14', m);
    assert([{ sosLevel: 1 }, { sosLevel: 2 }, { sosLevel: 3 }, { urgency: 'urgent' }, {}].every((m) => h(m) === '2026-09-20'), 'mọi mức cùng hạn Chủ nhật');
    assert(nc({ sosLevel: 1 }) === '2026-09-18' && nc({}) === '2026-09-18' && nc({ sosLevel: 3 }) === '2026-09-16' && nc({ urgency: 'urgent' }) === '2026-09-16', 'Nhận Case giữ 5 / 3 ngày');
    assert(d.soNgayHanXacNhan({ urgency: 'attention' }) === 5 && d.soNgayHanXacNhan({ sosLevel: 3 }) === 3, 'soNgayHanXacNhan');
  });
  check('HAN2 · Case tạo tay (planDueDate): mọi mức gấp, mọi SOS cùng hạn Chủ nhật, tối thiểu 4 ngày (N479)', () => {
    for (const m of ['urgent', 'attention', null, ...[1, 2, 3].map((s) => d.urgencyFromSos(s))]) {
      assert(d.planDueDate('2026-09-14', m) === '2026-09-20' && d.planDueDate('2026-09-18', m) === '2026-09-22', `mức ${m}: T2 → CN, T6 → T3`);
    }
  });

  // ------------------------------------------------------------------ dữ liệu thử (dựng qua hàm dịch vụ như prSos.tests.ts)
  const CLASS = t.classId('MB FT 101');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const makeStudent = (name: string) => {
    intake.commitIntake(P.admin, { classId: CLASS, rows: [{ fullName: `HAN ${name}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `han-${name}` });
    const st = get('SELECT id FROM students WHERE full_name = ?', `HAN ${name}`);
    const cy = get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id);
    boLichTuTao(conn, cy.id);
    return { id: st.id as number, cycleId: cy.id as number };
  };
  const PAST_WEEK = weekSvc.mondayOf(addDays(TODAY, -14));
  const mkAttempt = (st: { id: number; cycleId: number }, no: number): any => luotThu(conn, attemptsSvc.createAttempt, P.admin, { chot: true,
    studentId: st.id, cycleId: st.cycleId, classId: CLASS, no, periodId: weekSvc.ensurePeriod(PAST_WEEK).id });
  const enter = (a: any, skill: string, band: number) => attemptsSvc.saveScore(P.admin, a.id, skill,
    skill === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(band) }
      : skill === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(band) }
      : { criteria: tieuChiThu(band) });
  const han = (sid: number, cat: string) => get('SELECT han_xac_nhan h FROM sos_cases WHERE student_id = ? AND category = ? ORDER BY id DESC LIMIT 1', sid, cat).h;
  const cn = d.hanChuNhat(TODAY, 4);   // N480 ①: mọi mức SOS một hạn

  check('HAN3 · Case SOS FT: SOS 1, 2, 3 cùng hạn Chủ nhật, tối thiểu 4 ngày (N480 ①)', () => {
    const s1 = makeStudent('S1'); enter(mkAttempt(s1, 1), 'listening', 5);
    assert(han(s1.id, 'listening') === cn, `SOS 1: ${han(s1.id, 'listening')}`);
    const s2 = makeStudent('S2'); const a2 = mkAttempt(s2, 1); enter(a2, 'listening', 5); enter(a2, 'reading', 5);
    assert(han(s2.id, 'listening') === cn && han(s2.id, 'reading') === cn, `SOS 2: ${han(s2.id, 'listening')} ${han(s2.id, 'reading')}`);
    const s3 = makeStudent('S3'); const a3 = mkAttempt(s3, 1); for (const k of ['listening', 'reading', 'speaking']) enter(a3, k, 5);
    assert(han(s3.id, 'speaking') === cn && han(s3.id, 'listening') === cn && han(s3.id, 'reading') === cn,
      `SOS 3: ${han(s3.id, 'listening')} ${han(s3.id, 'reading')} ${han(s3.id, 'speaking')}`);
  });

  check('HAN4 · PA chờ xác nhận (trượt lại, Case đã có nguyên nhân): Chủ nhật, tối thiểu 4 ngày, cả Case Gấp', () => {
    for (const [ten, urgency, mong] of [['PA', 'attention', cn], ['PAgap', 'urgent', cn]] as const) {
      const st = makeStudent(ten); enter(mkAttempt(st, 1), 'listening', 5);
      const c = get(`SELECT id FROM sos_cases WHERE student_id = ? AND category = 'listening'`, st.id);
      conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, created_at) VALUES (?, 'primary', ?, ?)`)
        .run(c.id, d.issuesForTopic('listening', null)[0].code, new Date().toISOString());
      conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ? WHERE case_id = ?`).run(TODAY, new Date().toISOString(), c.id);
      conn.prepare(`UPDATE sos_cases SET urgency = ?, han_xac_nhan = ? WHERE id = ?`).run(urgency, addDays(TODAY, -10), c.id);
      enter(mkAttempt(st, 2), 'listening', 5);
      assert(han(st.id, 'listening') === mong, `${ten}: ${han(st.id, 'listening')} ≠ ${mong}`);
    }
  });

  check('HAN5 · Quay lại học (datLaiHanCase): hạn mới = Chủ nhật, tối thiểu 4 ngày, mọi mức', () => {
    const st = makeStudent('QL3'); const a = mkAttempt(st, 1); for (const k of ['listening', 'reading', 'speaking']) enter(a, k, 5);
    const s1 = makeStudent('QL1'); enter(mkAttempt(s1, 1), 'listening', 5);
    conn.prepare(`UPDATE sos_cases SET han_xac_nhan = ? WHERE student_id IN (?, ?)`).run(addDays(TODAY, -10), st.id, s1.id);
    sosAuto.datLaiHanCase(st.id, TODAY); sosAuto.datLaiHanCase(s1.id, TODAY);
    assert(han(st.id, 'speaking') === cn && han(s1.id, 'listening') === cn, `${han(st.id, 'speaking')} ${han(s1.id, 'listening')}`);
  });
}
