/**
 * PHÉP KIỂM PR-19 (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-19 "Test & điểm").
 *  RA19-1 rawTotalMockKhoa: API từ chối tổng câu tuỳ ý cho L/R Mock (K5-03); xoá điểm rồi nhập lại không giữ tổng cũ.
 *  RA19-2 hàng lớp Lịch Test: chỉ còn S Mock chấm chéo + người xem là GV Speaking → `phan.khac.chamCheo` (chữ "GV chấm chéo", K5-11 · T18).
 * Mỗi phép kiểm cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrRaPr19Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const cham: any = await import('../cham/canCham.ts');
  const permMod: any = await import('../permissions.ts');
  console.log('\nPR-19 · Test & điểm');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const one = (sql: string, ...a: unknown[]) => (conn.prepare(sql).all(...a) as any[])[0];
  const loi = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const TRONG = '2026-11-04';
  const luotMock = () => {
    const aid = one(
      `SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
        WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.id DESC LIMIT 1`, classId('MB FT 101'))?.id as number;
    assert(aid, 'cần một lượt MT ở MB FT 101');
    const W = week.ensurePeriod('2026-11-02').id as number;
    skillSchedule.ensureSkillRows(aid);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ?').run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(W, aid);
    xoaNho();
    return aid;
  };
  const oL = (aid: number) => one(`SELECT raw_score, raw_total, band FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, aid);

  check('RA19-1 · rawTotalMockKhoa: L/R Mock không nhận tổng câu tuỳ ý; xoá điểm thì xoá tổng (K5-03)', () => thu(() => {
    const aid = luotMock();
    const e = loi(() => attempts.saveScore(P.admin, aid, 'listening', { rawScore: 20, rawTotal: 10 }, TRONG));
    assert(e?.status === 400 && /40/.test(e.message), `tổng 10 phải 400: ${e?.status} ${e?.message}`);
    assert(!oL(aid)?.raw_score, 'bị chặn thì không ghi');
    attempts.saveScore(P.admin, aid, 'listening', { rawScore: 20, rawTotal: 40 }, TRONG);
    assert(oL(aid).raw_total === 40, `tổng 40 được nhận: ${JSON.stringify(oL(aid))}`);
    attempts.saveScore(P.admin, aid, 'listening', { rawScore: null }, TRONG);
    assert(oL(aid).raw_score == null && oL(aid).raw_total == null, `xoá số câu → xoá tổng: ${JSON.stringify(oL(aid))}`);
    conn.prepare(`UPDATE assessment_scores SET raw_total = 10 WHERE attempt_id = ? AND skill = 'listening'`).run(aid);   // dữ liệu cũ hỏng
    attempts.saveScore(P.admin, aid, 'listening', { rawScore: 30 }, TRONG);
    assert(oL(aid).raw_score === 30 && oL(aid).raw_total == null, `nhập lại sau khi xoá không bám tổng cũ: ${JSON.stringify(oL(aid))}`);
    attempts.saveScore(P.admin, aid, 'listening', { band: 6.5 }, TRONG);
    assert(oL(aid).raw_total == null && oL(aid).band === 6.5, `band nhập thẳng không có tổng: ${JSON.stringify(oL(aid))}`);
  }));

  check('RA19-2 · Lịch Test: chỉ còn S Mock chấm chéo, người xem là GV Speaking → chamCheo; còn môn GV khác → không (K5-11)', () => thu(() => {
    const aid = luotMock();
    const cid = classId('MB FT 101');
    const W = week.ensurePeriod('2026-11-02').id as number;
    /* Chỉ giữ lượt này ở tuần W (lượt khác của lớp có thể còn ô của GV khác). */
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id = ? AND attempt_id != ? AND attempt_id IN (SELECT id FROM assessment_attempts WHERE class_id = ?)`).run(W, aid, cid);
    conn.prepare(`UPDATE assessment_attempts SET planned_period_id = NULL WHERE planned_period_id = ? AND id != ? AND class_id = ?`).run(W, aid, cid);
    const gvS = one(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND skill = 'speaking' AND status = 'active' LIMIT 1`, cid)?.id as number;
    assert(gvS, 'cần GV Speaking ở MB FT 101');
    const pS = permMod.loadPrincipal(gvS);
    const khac = () => (cham.lichTest(pS, W, null, TRONG, { classId: cid }).lop as any[]).find((l) => l.classId === cid)?.phan?.khac;
    const monKhac = (conn.prepare(`SELECT DISTINCT skill FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND skill IS NOT NULL AND skill != 'speaking'
      AND skill NOT IN (SELECT skill FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active' AND skill IS NOT NULL)`).all(cid, cid, gvS) as any[]).map((r) => r.skill as string);
    assert(monKhac.length, 'cần một môn của GV khác ở MB FT 101');
    const k0 = khac();
    assert(k0 && !k0.chamCheo, `còn ${monKhac.join(', ')} của GV khác → "Chờ GV khác": ${JSON.stringify(k0)}`);
    for (const kn of ['listening', 'reading', 'writing1', 'writing2']) attempts.saveScore(P.admin, aid, kn, { band: 6 }, TRONG);
    xoaNho();
    const k1 = khac();
    assert(k1?.chamCheo === true && k1.kyNang.join() === 'speaking', `chỉ còn S chấm chéo → chamCheo: ${JSON.stringify(k1)}`);
    const ql = (cham.lichTest(P.admin, W, null, TRONG, { classId: cid }).lop as any[]).find((l) => l.classId === cid);
    assert(ql && ql.phan === null, 'Quản trị không có phan — giữ nhãn cũ');
  }));
}
