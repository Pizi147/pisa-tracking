/** PHÉP KIỂM ĐỢT 62, phần 62c · Điểm (N539 ⑦ ㉓ ㉔, `docs/superpowers/specs/2026-12-29-dot-62/ke-hoach.md`). Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot62cTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 62c · Điểm: MT0 nhập như MT, cột Đầu vào, MT thiếu kỹ năng, Hoàn tác lưu điểm');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const week: any = await import('../platform/week.ts');
  const bqd: any = await import('../platform/bangQuyDoi.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx }: any = await import('../db.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8').replace(/\r\n/g, '\n');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const HEAD = P.mbManager, FT = classId('MB FT 101'), T2 = week.mondayOf(TODAY) as string;
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  let so = 0;
  /** HV mới ở lớp FT mẫu, chưa có lịch MT nào; `luot(no)` xếp một lượt tuần này (0 = MT0). */
  const hvFt = (target = 6.5) => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: `Thu D62c ${so}`, target, dob: '2010-01-01', email: `dot62c.${so}@thu.vn` }], idempotencyKey: `dot62c-${so}` }).studentIds[0] as number;
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    for (const a of all('SELECT id FROM assessment_attempts WHERE cycle_id = ?', cy)) {
      for (const b of ['attempt_skills', 'attempt_schedule_history', 'assessment_scores']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, a.id);
      chay('DELETE FROM assessment_attempts WHERE id = ?', a.id);
    }
    xoaNho();
    const luot = (no: number, w = T2) => lam(() => att.createAttempt(HEAD, { studentId: sid, cycleId: cy, attemptNo: no, periodId: pid(w) })).id as number;
    return { sid, cy, luot };
  };
  const nhap = (aid: number, skill: string, patch: object, p = HEAD) => lam(() => att.saveScore(p, aid, skill, { ...(skill === 'speaking' && !('gvCham' in patch) ? { gvCham: { performerName: 'GV ngoài' } } : {}), ...patch }, TODAY));
  const oCua = (aid: number, skill: string) => lam(() => att.attemptDetail(HEAD, aid)).cells.find((c: any) => c.skill === skill);

  // ---------------------------------------------------------------- ý 1 · ㉓ MT0 nhập như mọi MT
  check('D62c-1a · MT0: L, R nhập số câu ra đúng band của bảng đang dùng; W1, W2, S bốn tiêu chí ra đúng band như MT', thu(() => {
    const h = hvFt(), mt0 = h.luot(0), b = bqd.bangHienHanh();
    for (const [k, cau] of [['listening', 27], ['reading', 21]] as const) {
      nhap(mt0, k, { rawScore: cau });
      const o = oCua(mt0, k);
      bang([o.rawScore, o.band], [cau, d.bandTuSoCau(b, k, cau)], `MT0 ${k}`);
    }
    for (const k of ['writing1', 'writing2', 'speaking']) { nhap(mt0, k, { criteria: [5, 5, 6, 5] }); bang([oCua(mt0, k).band, oCua(mt0, k).criteria], [5, [5, 5, 6, 5]], `MT0 ${k}`); }
    nhap(mt0, 'speaking', { band: 5.5 });
    bang(oCua(mt0, 'speaking').band, 5.5, 'gõ thẳng Band vẫn được');
    const ct = lam(() => att.attemptDetail(HEAD, mt0));
    assert(ct.result.expectation === null && !one('SELECT 1 FROM case_signals WHERE attempt_id = ?', mt0) && !one('SELECT 1 FROM sos_cases WHERE attempt_id = ?', mt0), 'MT0 không kỳ vọng, không Case');
  }));
  check('D62c-1b · hộp nhập: MT0 không còn nhánh một ô Band; L / R của MT0 cũ chỉ có band vẫn hiện band; vẫn không kỳ vọng, không nhắc nhận xét', () => {
    const s = web('modules/fasttrack/HopNhapDiemHop.tsx');
    assert(/const motO = laLR\(cell\.skill\);/.test(s) && !/theoBand/.test(s), 'một ô chỉ theo kỹ năng, không theo MT0');
    assert(/cell\.rawScore !== null \? String\(cell\.rawScore\) : cell\.band !== null \? fmtBand\(cell\.band\)/.test(s), 'ô chỉ có band thì mở ra hiện band');
    assert(/const kv = laMt0 \? null/.test(s) && /nenCoNhanXet && !laMt0/.test(s) && /coNhom && !laMt0/.test(s), 'T5: không kỳ vọng, không nhắc nhận xét, không nhóm nguyên nhân');
    bang([d.rawPatchFrom('5.5', {}), d.rawPatchFrom('27', {})], [{ band: 5.5 }, { rawScore: 27 }], 'band cũ gửi lại vẫn là band, số nguyên là số câu');
  });
}
