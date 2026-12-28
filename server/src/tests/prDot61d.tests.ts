/** PHÉP KIỂM ĐỢT 61, lô 6 và lô 7 (`docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md`, ý 46 đến 59). Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runPrDot61dTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 61 · lô 6, 7: điểm, Test, vắng, Báo cáo PH');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const regular: any = await import('../normal/regular.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const loiCua = (fn: () => unknown) => { try { lam(fn); return null; } catch (e: any) { return e.message as string; } };

  // ---------------------------------------------------------------- ý 47 · Vắng lần nữa khi tuần đã dời tới CHƯA TỚI
  const WS = '2026-11-02', W1S = '2026-11-09', TRONG = '2026-11-04', BU = '2026-11-11';
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const FT = classId('MB FT 101');
  const luotMt = all(
    `SELECT a.id, a.student_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock') ORDER BY a.id LIMIT 1`, FT)[0] as { id: number; student_id: number };
  const luotSach = () => {
    const aid = luotMt.id, W = pid(WS);
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(W, aid);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?) AND attempt_id != ?').run(W, pid(W1S), aid);
    return aid;
  };
  const ky = (aid: number, k: string) => get('SELECT k.absence_move_count lan, k.sit_status sit, rp.week_start tuan FROM attempt_skills k LEFT JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill = ?', aid, k);
  const cu = (aid: number) => conn.prepare(`UPDATE assessment_scores SET no_show_at = '2026-11-04T01:00:00.000Z' WHERE attempt_id = ?`).run(aid);
  const oMock = (aid: number, k: string, today: string) => lam(() => attempts.classScoreSheet(P.mbManager, FT, pid(W1S), today)).rows.find((r: any) => r.attemptId === aid)?.cells.find((c: any) => c.skill === k);
  check('D61d-47a · Mock đã dời vì vắng, tuần mới chưa tới: ghi vắng nữa thì máy chủ từ chối, lần vắng 1 còn nguyên; tới tuần mới thì ghi được', thu(() => {
    const aid = luotSach(), ghi = (k: string, today: string) => attempts.saveScore(P.mbManager, aid, k, { noShow: true }, today);
    lam(() => ghi('reading', TRONG)); lam(() => ghi('writing1', TRONG)); cu(aid);
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'vắng 1');
    const truoc = all('SELECT * FROM assessment_scores WHERE attempt_id = ?', aid);
    for (const k of ['reading', 'writing2']) {
      const l = loiCua(() => ghi(k, TRONG));
      assert(!!l && /W2 NOV/.test(l), `${k}: ${l}`);
    }
    bang(all('SELECT * FROM assessment_scores WHERE attempt_id = ?', aid), truoc, 'dòng điểm');
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'sau từ chối');
    lam(() => ghi('reading', BU));
    bang(ky(aid, 'reading').sit, 'cancelled', 'tới tuần: huỷ');
    lam(() => attempts.saveScore(P.mbManager, aid, 'reading', { noShow: false }, BU));
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'Hoàn tác chỉ gỡ lần 2');
  }));
  check('D61d-47b · ô đã dời, tuần mới chưa tới: không có "Vắng → huỷ bài" ở lưới điểm lẫn Kế hoạch Test; tới tuần thì có', thu(() => {
    const aid = luotSach();
    lam(() => attempts.saveScore(P.mbManager, aid, 'reading', { noShow: true }, TRONG));
    const oKh = (today: string) => (Object.values(lam(() => kh.luoiFT(P.mbManager, FT, today)).hang.find((x: any) => x.studentId === luotMt.student_id).dot) as any[]).find((x) => x.attemptId === aid).kn.reading;
    assert(!oMock(aid, 'reading', TRONG).vangRa && !oKh(TRONG).vangRa, JSON.stringify([oMock(aid, 'reading', TRONG).vangRa, oKh(TRONG).vangRa]));
    bang([oMock(aid, 'reading', BU).vangRa?.kq, oKh(BU).vangRa?.kq], ['huy', 'huy'], 'tới tuần');
  }));
  check('D61d-47c · lớp thường cùng luật: đã dời mà tuần mới chưa tới thì từ chối, gửi lặp ngay sau khi ghi thì báo "lặp", không ghi thêm', thu(() => {
    const FOU = classId('MB FOU 12'), now = new Date().toISOString(), W = pid(WS);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-D61D', 'Hoc vien D61D', 'hoc vien d61d', (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`).run(FOU, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, FOU, now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-10-05', 'active', ?)`).run(sid, now).lastInsertRowid);
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'progress',?,?, 'planned', ?)`).run(cy, sid, FOU, W, now).lastInsertRowid);
    ss.ensureSkillRows(aid);
    const ghi = () => regular.saveRegularScore(P.mbManager, aid, 'listening', { noShow: true }, TRONG);
    assert(lam(ghi).moved, 'vắng 1');
    const l = lam(ghi); assert(l.lapVang && !l.moved, `gửi lặp: ${JSON.stringify(l)}`);
    cu(aid);
    assert(/W2 NOV/.test(loiCua(ghi) ?? ''), 'từ chối');
    bang(ky(aid, 'listening').tuan, W1S, 'tuần giữ');
  }));
}
