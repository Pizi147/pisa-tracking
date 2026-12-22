/**
 * PHÉP KIỂM MÔ TẢ RIÊNG TỪNG CASE (Đợt 11 · Việc 7, N331) — thay MO-TA-CHUNG (góp ý GV 03/12 A): bỏ "Dùng chung cho {kỹ năng}", mỗi Case một mô tả.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { emailThu } from '../seed/emailThu.ts';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrMoTaChungTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, classId, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const cases: any = await import('../cases/cases.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nMÔ TẢ RIÊNG · mỗi Case một mô tả, không dùng chung (Đợt 11 · Việc 7)');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const QL = P.mbManager;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  let dem = 0;
  /** Em MT ở MB FT 101, lượt chốt: L R S đạt, W1 W2 4.0 KHÔNG nhận xét → hai Case MT (W1, W2) chưa có mô tả, cùng một GV phụ trách. */
  const haiCase = () => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `MTC HV ${++dem}`, target: 7, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const ds = all(`SELECT id, attempt_no FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no`, sid);
    [-1, 0, 4].forEach((w, i) => {
      const pid = week.ensurePeriod(addDays(tuanNay, 7 * w)).id;
      skillSch.ensureSkillRows(ds[i].id);
      const a = one('SELECT * FROM assessment_attempts WHERE id = ?', ds[i].id);
      run(`UPDATE assessment_attempts SET planned_period_id = ?, plan_source = 'manual', lich_su = 0, target_at_attempt = ? WHERE id = ?`,
        pid, 6.5 + d.expectationDelta(a.attempt_no, svc.routeCuaLuot(a)), ds[i].id);
      run(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'manual', sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`, pid, ds[i].id);
    });
    xoaNho();
    const aid = ds[0].id as number;
    for (const k of ['listening', 'reading']) svc.saveScore(QL, aid, k, { band: 6.5, nhanXet: 'Ổn, giữ nhịp làm bài.' }, TODAY);
    svc.saveScore(QL, aid, 'speaking', { criteria: tieuChiThu(6.5), nhanXet: 'Ổn, giữ nhịp làm bài.' }, TODAY);
    for (const k of ['writing1', 'writing2']) svc.saveScore(QL, aid, k, { criteria: tieuChiThu(4) }, TODAY);
    xoaNho();
    const c1 = one(`SELECT * FROM sos_cases WHERE attempt_id = ? AND topic = 'writing1' AND status != 'done'`, aid);
    const c2 = one(`SELECT * FROM sos_cases WHERE attempt_id = ? AND topic = 'writing2' AND status != 'done'`, aid);
    assert(c1 && c2, 'phải có Case W1 và W2');
    const gvId = (c1.owner_user_id ?? QL.userId) as number;
    run('UPDATE sos_cases SET owner_user_id = ? WHERE id IN (?, ?)', gvId, c1.id, c2.id);
    xoaNho();
    return { c1, c2, aid, sid, gv: loadPrincipal(gvId) };
  };
  const moTa = (id: number) => one(`SELECT observation, created_by FROM case_issues WHERE case_id = ? AND role = 'primary' ORDER BY id LIMIT 1`, id);
  const nhomW = () => d.issuesForTopic('writing1')[0].code as string;
  const MT = 'Task 1 chưa nêu xu hướng chính, thiếu so sánh số liệu.';

  check('MTC-1 · Đợt 11 Việc 7 (N331): Case không còn gợi ý dùng chung; web cũ gửi `dungChung` → không lỗi, chỉ Case đang mở đổi; Case kia giữ nguyên cả lịch sử', () => thu(() => {
    const { c1, c2, gv } = haiCase();
    assert(!('moTaChung' in cases.caseDetail(gv, c1.id)), 'không còn `moTaChung`');
    const suCu = all('SELECT * FROM sos_case_history WHERE case_id = ?', c2.id).length;
    cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()], dungChung: [c2.id] });
    assert(moTa(c1.id)?.observation === MT, `W1 phải có mô tả: ${JSON.stringify(moTa(c1.id))}`);
    assert(!moTa(c2.id)?.observation, `W2 không được đổi: ${JSON.stringify(moTa(c2.id))}`);
    assert(all('SELECT * FROM sos_case_history WHERE case_id = ?', c2.id).length === suCu, 'W2 không thêm lịch sử');
  }));

  check('MTC-2 · mô tả hai Case giống nhau (đã chép trước đây) → sửa Case này không kéo theo Case kia', () => thu(() => {
    const { c1, c2, gv } = haiCase();
    cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()] });
    cases.suaCase(gv, c2.id, { observation: MT, nhom: [nhomW()] });
    cases.suaCase(gv, c1.id, { observation: `${MT} Thêm.`, dungChung: [c2.id] });
    assert(moTa(c2.id)?.observation === MT, `W2 giữ nguyên: ${moTa(c2.id)?.observation}`);
  }));

  check('MTC-3 · web: ô Mô tả Case không còn "Dùng chung cho {kỹ năng}"', () => {
    const cp = fs.readFileSync(path.join(REPO, 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    assert(!/Dùng chung cho|dungChung|moTaChung/.test(cp), 'CasePanel còn phần dùng chung mô tả');
  });
}
