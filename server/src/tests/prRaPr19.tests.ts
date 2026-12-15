/**
 * PHÉP KIỂM PR-19 (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-19 "Test & điểm").
 *  RA19-1 rawTotalMockKhoa: API từ chối tổng câu tuỳ ý cho L/R Mock (K5-03); xoá điểm rồi nhập lại không giữ tổng cũ.
 * Mỗi phép kiểm cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrRaPr19Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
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
}
