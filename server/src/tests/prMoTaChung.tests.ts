/**
 * PHÉP KIỂM MO-TA-CHUNG (góp ý GV 03/12 mục A — `docs/superpowers/specs/2026-12-03-gop-y-gv-design.md`):
 *   GV ghi Mô tả Case MT của một HV; cùng HV + cùng lượt còn Case khác CHÍNH GV đó phụ trách CHƯA có mô tả → panel có "Dùng chung cho {kỹ năng}"
 *   (`caseDetail.moTaChung`). Lưu (`PATCH /cases/:id` + `dungChung`) = MỘT giao dịch ghi cả các Case tick; Case đã có mô tả (người khác / sửa riêng) không bị đè;
 *   mỗi Case có lịch sử + nhật ký riêng; sau đó mỗi Case tách hẳn.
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
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  console.log('\nMO-TA-CHUNG · Mô tả Case dùng chung cho Case khác cùng HV + cùng lượt của chính GV');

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

  check('MTC-1 · caseDetail: Case MT chưa mô tả có `moTaChung` = Case khác cùng HV + cùng lượt của chính GV, chưa mô tả (kèm tên kỹ năng); Case đã có mô tả → rỗng', () => thu(() => {
    const { c1, c2, gv } = haiCase();
    const ct = cases.caseDetail(gv, c1.id);
    assert(Array.isArray(ct.moTaChung) && ct.moTaChung.length === 1 && ct.moTaChung[0].id === c2.id && /W2|Writing 2|Task 2/i.test(ct.moTaChung[0].ten),
      `moTaChung: ${JSON.stringify(ct.moTaChung)}`);
    /* Người xem không phụ trách Case kia → không gợi ý. */
    const khac = P.mbManager.userId === gv.userId ? P.admin : P.mbManager;
    assert(!(cases.caseDetail(khac, c1.id).moTaChung ?? []).length, 'người không phụ trách Case W2: không có ô dùng chung');
    cases.suaCase(gv, c2.id, { observation: 'W2 viết riêng: lạc đề, ý chưa phát triển.', nhom: [nhomW()] });
    xoaNho();
    assert(!(cases.caseDetail(gv, c1.id).moTaChung ?? []).length, 'Case W2 đã có mô tả: không còn ô dùng chung');
  }));

  check('MTC-2 · Lưu Mô tả W1 + dungChung [W2] → cả hai có mô tả (người ghi = GV, tách khỏi nhận xét), lịch sử + nhật ký riêng mỗi Case; gõ tiếp cùng phiên → W2 đi theo', () => thu(() => {
    const { c1, c2, gv } = haiCase();
    cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()], dungChung: [c2.id] });
    const m1 = moTa(c1.id), m2 = moTa(c2.id);
    assert(m1?.observation === MT && m2?.observation === MT, `mô tả: ${JSON.stringify([m1, m2])}`);
    assert(m2.created_by === gv.userId, 'Case W2: người ghi = GV (sửa riêng, nhận xét sau không đè)');
    assert(one(`SELECT 1 x FROM sos_case_history WHERE case_id = ? AND field = 'observation' AND new_value = ?`, c2.id, MT), 'lịch sử Case W2');
    assert(one(`SELECT 1 x FROM audit_logs WHERE action = 'case.edit' AND entity_id = ? AND after_json LIKE ?`, c2.id, '%dungChungTu%'), 'nhật ký Case W2 ghi nguồn dùng chung');
    /* Ô tự lưu: gõ tiếp cùng phiên → bản mới đi theo cho Case W2 (chưa ai sửa riêng). */
    const MT2 = `${MT} Cần luyện câu tổng quan.`;
    cases.suaCase(gv, c1.id, { observation: MT2, dungChung: [c2.id] });
    assert(moTa(c2.id)?.observation === MT2, `gõ tiếp: W2 phải theo: ${moTa(c2.id)?.observation}`);
  }));

  check('MTC-3 · không đè: Case W2 đã có mô tả khác / sửa riêng sau đó / người khác phụ trách / lượt khác → giữ nguyên', () => thu(() => {
    const { c1, c2, gv } = haiCase();
    cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()], dungChung: [c2.id] });
    const RIENG = 'W2 sửa riêng: ý chưa phát triển, thiếu ví dụ.';
    cases.suaCase(gv, c2.id, { observation: RIENG });
    cases.suaCase(gv, c1.id, { observation: `${MT} Thêm.`, dungChung: [c2.id] });
    assert(moTa(c2.id)?.observation === RIENG, `W2 đã sửa riêng bị đè: ${moTa(c2.id)?.observation}`);
    /* Người khác phụ trách / lượt khác. */
    const b = haiCase();
    run('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', P.admin.userId === b.gv.userId ? QL.userId : P.admin.userId, b.c2.id);
    xoaNho();
    cases.suaCase(b.gv, b.c1.id, { observation: MT, nhom: [nhomW()], dungChung: [b.c2.id, c2.id] });
    assert(!moTa(b.c2.id)?.observation, 'Case của người khác: không ghi');
    assert(moTa(c2.id)?.observation === RIENG, 'Case lượt khác: không ghi');
  }));

  check('MTC-4 · Turso: lưu kèm 1 Case dùng chung ≤ lưu riêng + 10 câu (thay vì gọi lần hai ~ cả đường lưu), ≤ trần `moTaChung`', () => {
    const dem = (fn: () => unknown) => { xoaNho(); const s0 = soCauSql(); fn(); return soCauSql() - s0; };
    const rieng = thu(() => { const { c1, gv } = haiCase(); return dem(() => cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()] })); });
    const chung = thu(() => { const { c1, c2, gv } = haiCase(); return dem(() => cases.suaCase(gv, c1.id, { observation: MT, nhom: [nhomW()], dungChung: [c2.id] })); });
    console.log(`    MTC-4 đo: lưu riêng ${rieng} câu · kèm 1 Case dùng chung ${chung} câu`);
    assert(chung <= rieng + 10, `kèm dùng chung ${chung} > riêng ${rieng} + 10`);
    assert(chung <= TRAN_GHI_LO.moTaChung, `trần ${chung}/${TRAN_GHI_LO.moTaChung}`);
  });

  check('MTC-5 · web: ô Mô tả Case có tick "Dùng chung cho {kỹ năng}" (mặc định bật) và gửi `dungChung` cùng lần lưu', () => {
    const cp = fs.readFileSync(path.join(REPO, 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    assert(/Dùng chung cho \{kn\}/.test(cp), 'thiếu nhãn "Dùng chung cho {kn}"');
    assert(/dungChung/.test(cp) && /moTaChung/.test(cp), 'thiếu gửi dungChung / đọc moTaChung');
  });
}
