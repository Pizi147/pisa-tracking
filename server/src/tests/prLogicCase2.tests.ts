/**
 * PR logic-cham-case PR2 (PTA 30/11, kiểm kê 1 B2 · B6 · B7 · B8 · B9):
 *   NP · "Thêm PA" hạn hôm nay → "hôm nay" (vào badge cần làm ngay) như mọi việc.
 *   LK · link ngoài (chuông / Nhắc): Xác nhận PA mở đúng PA + form; Xác nhận / Mô tả Case mở đúng form; Xếp lịch MT / MT sau ngày thi mở Lịch MT đúng lộ trình.
 *   MC · Công việc của Head KHÔNG ghi mốc PA quy chế trong lượt đọc (đọc một lần); MT vừa xếp → việc hết ngay; hàm đêm điền mốc.
 * Mỗi ca dựng trạng thái trong một giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrLogicCase2Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const dem: any = await import('../ops/doiChieuSo.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const cas: any = await import('../cases/cases.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  console.log('\nlogic-cham-case PR2 · Thêm PA hôm nay · link đúng PA / MT · Công việc không ghi mốc khi đọc');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const HN = demoToday();
  const viec = (p: any) => { xoaNho(); return (((mw.myWork(p, { nguoi: 'tat-ca' }) as any).items ?? []) as any[]); };
  const ai = (loc: (it: any) => boolean) => {
    for (const p of [P.mbManager, ...Object.values(P)]) { const it = viec(p).find(loc); if (it) return { p, it }; }
    return null;
  };

  check('NP-1 · "Thêm PA" hạn đúng hôm nay → urgency "today" (vào badge cần làm ngay)', () => thu(() => {
    const x = ai((it) => it.group === 'no_plan' && it.caseId);
    assert(x, 'seed: có việc Thêm PA');
    conn.prepare('UPDATE sos_cases SET han_them_pa = ? WHERE id = ?').run(HN, x!.it.caseId);
    const it = viec(x!.p).find((y) => y.key === x!.it.key);
    assert(it && it.due === HN && it.urgency === 'today', `hôm nay: ${JSON.stringify(it && { due: it.due, u: it.urgency })}`);
  }));

  check('LK-1 · link ngoài Case: Xác nhận PA mở đúng PA + form; Xác nhận / Mô tả Case mở đúng form; tham số đọc lại được', () => {
    const pa = ai((it) => it.group === 'xac_nhan_pa' && it.paId);
    assert(pa, 'seed: có việc Xác nhận PA');
    const q = d.docThamSoHoSo((k: string) => new URL(pa!.it.href, 'http://x').searchParams.get(k));
    assert(q.caseId === pa!.it.caseId && q.paId === pa!.it.paId && q.viec === 'xac-nhan-pa', `Xác nhận PA: ${pa!.it.href}`);
    for (const [g, v] of [['cause', 'xac-nhan'], ['ghi_nhan_xet', 'ghi-nhan-xet']] as const) {
      const x = ai((it) => it.group === g);
      if (!x) continue;   // seed có thể không có loại này
      const qq = d.docThamSoHoSo((k: string) => new URL(x.it.href, 'http://x').searchParams.get(k));
      assert(qq.caseId === x.it.caseId && qq.viec === v, `${g}: ${x.it.href}`);
    }
  });

  /** PA quy chế "đến MT kế" của Case `caseId` (seed) chuyển sang đang chạy, chưa mốc; `boLich`: lộ trình thiếu MT sau (thành việc Xếp lịch MT). */
  const paMoc = (caseId: number, boLich: boolean): number => {
    const iv = conn.prepare(`SELECT iv.id, a.cycle_id, a.attempt_no FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE iv.case_id = ? AND iv.preset = 1`).get(caseId) as any;
    conn.prepare(`UPDATE case_interventions SET status = 'started', moc_quy_che = 'until_next_mt', followup_due = NULL, started_date = '2026-07-01', bo_qua_moc = NULL WHERE id = ?`).run(iv.id);
    if (boLich) conn.prepare(`UPDATE assessment_attempts SET kind = 'checkpoint', planned_period_id = NULL WHERE cycle_id = ? AND attempt_no > ?`).run(iv.cycle_id, iv.attempt_no);   // lộ trình thiếu MT kế
    xoaNho();
    return iv.id;
  };

  check('LK-2 · link ngoài "Xếp lịch MT" / "MT sau ngày thi": mở Lịch MT đúng lộ trình (không hồ sơ trơn)', () => thu(() => {
    paMoc(37, true);
    let co = 0;
    for (const loc of [(it: any) => it.key.startsWith('moc:') && it.kind !== 'thi', (it: any) => it.key.startsWith('mt-thi:')]) {
      const x = ai(loc);
      if (!x) continue;
      co++;
      const q = d.docThamSoHoSo((k: string) => new URL(x.it.href, 'http://x').searchParams.get(k));
      assert(q.mo === 'lo-trinh' && q.loTrinh === x.it.cycleId, `${x.it.key}: ${x.it.href}`);
    }
    assert(co > 0, 'có việc Xếp lịch MT hoặc MT sau ngày thi');
  }));

  check('MC-1 · Công việc Head không GHI mốc PA quy chế khi đọc; việc vẫn đúng; hàm đêm điền mốc', () => thu(() => {
    /* Câu ghi vào case_interventions trong lượt đọc myWork của mọi người = 0. */
    const proto = Object.getPrototypeOf(conn.prepare('SELECT 1'));
    const goc = proto.run;
    let ghi = 0;
    const keys = new Set<string>();
    proto.run = function (...a: unknown[]) { if (/UPDATE\s+case_interventions/i.test(String((this as any).sql ?? ''))) ghi++; return goc.apply(this, a); };
    try {
      paMoc(36, false);   // MT kế đã xếp tuần — mốc điền được
      conn.prepare(`UPDATE case_interventions SET followup_due = NULL WHERE preset = 1 AND status = 'started' AND moc_quy_che IN ('until_next_mt', 'until_exam')`).run();
      ghi = 0;
      for (const p of Object.values(P)) for (const it of viec(p)) keys.add(it.key);
    } finally { proto.run = goc; }
    assert(ghi === 0, `lượt đọc không ghi mốc: ${ghi} câu UPDATE`);
    /* PA đã có lịch để điền mốc (MT kế đã xếp / có ngày thi) — không là việc "Xếp lịch MT / Nhập dự kiến thi" dù mốc chưa ghi. */
    const coMoc = sosAuto.keHoachMocQuyChe({ tatCa: true }).map((r: any) => r.id as number);
    assert(coMoc.length > 0, 'seed: có PA mốc điền được');
    assert(!coMoc.some((id: number) => keys.has(`moc:${id}`)), 'PA đã có lịch không thành việc');
    const conTrong = () => (conn.prepare(`SELECT COUNT(*) n FROM case_interventions WHERE preset = 1 AND status = 'started' AND followup_due IS NULL AND moc_quy_che IN ('until_next_mt', 'until_exam')`).get() as any).n;
    const truoc = conTrong();
    xoaNho();
    dem.doiChieuSo(HN, [], true);
    assert(conTrong() < truoc, `hàm đêm điền mốc: ${truoc} → ${conTrong()}`);
  }));

  check('MC-2 · xếp tuần MT kế (setSkillWeek) cho HV có PA quy chế "đến MT kế" → mốc điền NGAY trong giao dịch ghi (không chờ đêm); Công việc không có "Xếp lịch MT", GET không ghi', () => thu(() => {
    const ivId = paMoc(37, false);
    const iv = conn.prepare(`SELECT a.cycle_id, a.attempt_no FROM case_interventions i JOIN sos_cases sc ON sc.id = i.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE i.id = ?`).get(ivId) as any;
    const ke = conn.prepare(`SELECT id, planned_period_id FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = ? AND kind = 'mock'`).get(iv.cycle_id, iv.attempt_no + 1) as any;
    assert(ke?.planned_period_id, 'seed: MT kế có tuần');
    const pid = ke.planned_period_id;
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(ke.id);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(ke.id);
    xoaNho();
    const moc = () => (conn.prepare('SELECT followup_due FROM case_interventions WHERE id = ?').get(ivId) as any).followup_due;
    assert(moc() === null, 'chưa có mốc khi MT kế chưa xếp');
    const ql = P.mbManager;
    for (const k of ['listening', 'reading', 'writing', 'speaking']) {
      try { voiXacNhan(() => ss.setSkillWeek(ql, ke.id, k, pid, {})); } catch (e: any) { if (!/không nằm|không bắt buộc|bỏ/i.test(String(e?.message))) throw e; }
    }
    xoaNho();
    assert(moc() !== null, `mốc điền ngay sau khi xếp lịch (không chạy đêm): ${moc()}`);
    const proto = Object.getPrototypeOf(conn.prepare('SELECT 1'));
    const goc = proto.run; let ghi = 0;
    proto.run = function (...a: unknown[]) { if (/^\s*(UPDATE|INSERT|DELETE)/i.test(String((this as any).sql ?? ''))) ghi++; return goc.apply(this, a); };
    let co = true;
    try { co = viec(ql).some((it) => it.key === `moc:${ivId}`); } finally { proto.run = goc; }
    assert(!co && ghi === 0, `Công việc: hết việc Xếp lịch MT, GET không ghi (${ghi} câu ghi)`);
  }));

  check('MC-3 · mở Case (caseDetail) / bảng kỹ năng HV (skillSupportBoard) KHÔNG ghi — mốc PA quy chế đã điền ở đường ghi lịch + hàm đêm', () => thu(() => {
    const ivId = paMoc(36, false);   // PA có lịch để điền mốc nhưng mốc còn trống (như trước lượt đêm)
    const r = conn.prepare(`SELECT sc.id AS case_id, sc.student_id FROM case_interventions i JOIN sos_cases sc ON sc.id = i.case_id WHERE i.id = ?`).get(ivId) as any;
    const cases: any = cas;
    const proto = Object.getPrototypeOf(conn.prepare('SELECT 1'));
    const goc = proto.run; const ghi: string[] = [];
    proto.run = function (...a: unknown[]) { const q = String((this as any).sql ?? ''); if (/^\s*(UPDATE|INSERT|DELETE)/i.test(q)) ghi.push(q.slice(0, 60)); return goc.apply(this, a); };
    try {
      xoaNho(); cases.caseDetail(P.mbManager, r.case_id);
      xoaNho(); cases.skillSupportBoard(P.mbManager, r.student_id);
    } finally { proto.run = goc; xoaNho(); }
    assert(ghi.length === 0, `GET không ghi: ${JSON.stringify(ghi)}`);
  }));
}
