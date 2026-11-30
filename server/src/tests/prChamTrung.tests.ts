/**
 * PR logic-cham-case (PTA 30/11, kiểm kê 1 B1 / B3 / B4 / B5 · N81 · N90):
 *   CT · hai người cùng chấm một ô — máy chủ so "điểm lúc mở" (`diemLucMo`); ô có điểm của NGƯỜI KHÁC khác lúc mở → hỏi (409 `canXacNhan`), không ghi im lặng.
 *   QS · N81 áp cả S chấm chéo (hàm đêm huỷ ô) · lớp đã kết thúc: Công việc ẩn sau 30 ngày, KHÔNG huỷ ô.
 *   N90 · kỳ Kết quả PA quá hạn 30 ngày → hạn hiệu lực sang kỳ kế (việc vẫn hiện) · Mô tả / Xác nhận Case / Xác nhận PA không ẩn.
 * Mỗi ca dựng trạng thái trong một giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runPrChamTrungTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const regular: any = await import('../normal/regular.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const metrics: any = await import('../worklist/metrics.ts');
  const week: any = await import('../platform/week.ts');
  const oCho: any = await import('../fasttrack/conOCho.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  console.log('\nlogic-cham-case · chấm trùng ô · N81 S chéo / lớp kết thúc · N90 Kết quả PA');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const HN = demoToday();
  const WS = d.mondayOfDate(HN), CU = d.addDaysIso(WS, -42);
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const lop = classId('MB FT 101');
  const QL = P.mbManager, gvL = P.lrTeacher;
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const diemO = (aid: number, k: string) => one('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, k);

  /** Một lượt Mock sạch của lớp: mọi kỹ năng tuần này (S: tuần `tuanS`), chưa điểm. */
  const dung = (tuanS = WS): number => {
    const { id: aid } = one(
      `SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
        JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
       WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
         AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
       ORDER BY a.id LIMIT 1`, lop);
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'speaking'`).run(pid(tuanS), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?) AND attempt_id != ?`).run(pid(WS), pid(CU), aid);
    oCho.capNhatConOCho([aid]);
    xoaNho();
    return aid;
  };
  const TRONG = [null, null, null, null, null, null];

  check('CT-1 · FT: GV mở ô trống, Head lưu 6.5 trước → GV lưu (điểm lúc mở trống) bị HỎI, điểm Head giữ; đồng ý → ghi đè, nhật ký có cả hai', () => thu(() => {
    const aid = dung();
    attempts.saveScore(QL, aid, 'listening', { rawScore: 26, diemLucMo: TRONG }, HN);   // Head lưu trước (ô trống lúc mở — không ai khác)
    const truoc = diemO(aid, 'listening');
    const e = loi(() => attempts.saveScore(gvL, aid, 'listening', { rawScore: 30, diemLucMo: TRONG }, HN));
    assert(e && e.status === 409 && e.details?.canXacNhan && e.details?.chamTrung, `hỏi một câu: ${e?.status} ${e?.message}`);
    assert(/Đã chấm bởi/.test(String(e.message)) && e.details?.nut === 'Ghi đè' && e.details?.khong === 'Giữ điểm', `câu + hai nút: ${e.message} ${JSON.stringify(e.details)}`);
    assert(diemO(aid, 'listening').raw_score === 26, 'không ghi im lặng — điểm Head giữ');
    xoaNho();
    voiXacNhan(() => attempts.saveScore(gvL, aid, 'listening', { rawScore: 30, diemLucMo: TRONG }, HN));
    assert(diemO(aid, 'listening').raw_score === 30, 'Ghi đè → lưu');
    const nk = one(`SELECT before_json, after_json FROM audit_logs WHERE entity_type = 'assessment_attempt' AND entity_id = ? AND entity_label = 'listening' ORDER BY id DESC LIMIT 1`, aid);
    assert(JSON.parse(nk.before_json).raw_score === truoc.raw_score && JSON.parse(nk.after_json).raw_score === 30, `lịch sử ô ghi cả hai: ${JSON.stringify(nk)}`);
  }));

  check('CT-2 · FT: không hỏi khi lúc mở = hiện tại · người lưu là chính người nhập cuối · không gửi điểm lúc mở (đường máy) · chỉ nhận xét', () => thu(() => {
    const aid = dung();
    const lucMo = (o: any) => [o?.raw_score ?? null, o?.band ?? null, o?.c1 ?? null, o?.c2 ?? null, o?.c3 ?? null, o?.c4 ?? null];
    attempts.saveScore(QL, aid, 'listening', { rawScore: 26, diemLucMo: TRONG }, HN);
    attempts.saveScore(gvL, aid, 'listening', { rawScore: 28, diemLucMo: lucMo(diemO(aid, 'listening')) }, HN);   // đã thấy điểm Head
    attempts.saveScore(gvL, aid, 'listening', { rawScore: 29, diemLucMo: TRONG }, HN);   // chính GV sửa lại (lưới chưa tải lại)
    attempts.saveScore(QL, aid, 'listening', { rawScore: 27 }, HN);   // không gửi = không kiểm
    attempts.saveScore(gvL, aid, 'listening', { nhanXet: 'Nghe ổn', diemLucMo: TRONG }, HN);   // chỉ nhận xét: không đè điểm
    assert(diemO(aid, 'listening').raw_score === 27, 'các lần lưu đều qua');
    const e = loi(() => attempts.saveScore(gvL, aid, 'listening', { noShow: true, diemLucMo: lucMo({ raw_score: 29 }) }, HN));
    assert(e?.status === 409 && e.details?.chamTrung, `"-" đè điểm người khác cũng hỏi: ${e?.status}`);
    const sai = loi(() => attempts.saveScore(gvL, aid, 'listening', { rawScore: 30, diemLucMo: ['x'] }, HN));
    assert(sai?.status === 400, `điểm lúc mở hỏng → 400: ${sai?.status}`);
  }));

  check('CT-3 · lớp thường: GVBM mở ô trống, Admin lưu trước → GVBM lưu bị hỏi; đồng ý → ghi đè', () => thu(() => {
    const LOP = classId('MB FOU 12');
    const mon = all(`SELECT skill FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active' AND skill IN ('listening','reading','writing','speaking')`,
      LOP, P.normalSubjectTeacher.userId).map((x) => x.skill)[0];
    assert(mon, 'seed: GVBM có môn ở MB FOU 12');
    const a = one(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
        JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
      WHERE a.class_id = ? AND a.kind IN ('progress', 'final') AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, LOP);
    assert(a, 'seed: có bài lớp thường');
    ss.ensureSkillRows(a.id);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(a.id, mon);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, huy_vang = 0 WHERE attempt_id = ? AND skill = ?`).run(pid(WS), a.id, mon);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned' WHERE id = ?`).run(a.id);
    xoaNho();
    regular.saveRegularScore(P.admin, a.id, mon, { score: 30, total: 40, diemLucMo: [null, null] }, HN);
    const e = loi(() => regular.saveRegularScore(P.normalSubjectTeacher, a.id, mon, { score: 20, total: 40, diemLucMo: [null, null] }, HN));
    assert(e?.status === 409 && e.details?.chamTrung && /30\/40/.test(String(e.message)), `hỏi kèm điểm đang có: ${e?.status} ${e?.message}`);
    assert(diemO(a.id, mon).raw_score === 30, 'điểm Admin giữ');
    regular.saveRegularScore(P.normalSubjectTeacher, a.id, mon, { score: 31, total: 40, diemLucMo: [30, 40] }, HN);   // đã thấy 30/40 → không hỏi
    xoaNho();
    const e2 = loi(() => regular.saveRegularScore(P.admin, a.id, mon, { score: 32, total: 40, diemLucMo: [30, 40] }, HN));
    assert(e2?.status === 409, 'Admin đang xem 30/40 cũ → hỏi');
    voiXacNhan(() => regular.saveRegularScore(P.admin, a.id, mon, { score: 32, total: 40, diemLucMo: [30, 40] }, HN));
    assert(diemO(a.id, mon).raw_score === 32, 'Ghi đè → lưu');
  }));

  check('QS-1 · N81 × S chấm chéo: bài S Mock quá hạn chấm > 30 ngày → hàm đêm huỷ "quá hạn chấm"', () => thu(() => {
    const aid = dung(CU);
    xoaNho();
    assert(absence.huyQuaHan30(HN) >= 1, 'có huỷ');
    const k = one('SELECT * FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, 'speaking');
    assert(k.sit_status === 'cancelled' && k.huy_vang === 3, `ô S "Đã huỷ · quá hạn chấm": ${JSON.stringify(k)}`);
  }));

  check('QS-2 · N81 × lớp đã kết thúc: không huỷ ô; Công việc ẩn dòng chấm > 30 ngày; Phân tích (kemQuaHan30) vẫn có', () => thu(() => {
    const aid = dung();
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'listening'`).run(pid(CU), aid);
    oCho.capNhatConOCho([aid]);
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${d.addDaysIso(HN, -3)}T00:00:00.000Z`, lop);
    xoaNho();
    absence.huyQuaHan30(HN);
    assert(one('SELECT huy_vang FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, 'listening').huy_vang === 0, 'không huỷ ô lớp kết thúc');
    const viec = (kem: boolean) => { xoaNho(); return ((mw.myWork(gvL, kem ? { kemQuaHan30: true } : {}) as any).items ?? []) as any[]; };
    const cu = (ds: any[]) => ds.filter((it) => it.group === 'score' && it.classId === lop && d.quaHan30(it.due, HN));
    assert(cu(viec(true)).length > 0, `Phân tích còn dòng chấm quá hạn > 30 ngày của lớp kết thúc`);
    assert(cu(viec(false)).length === 0, 'Công việc ẩn');
  }));

  /** Một PA đang chạy có việc "Ghi kết quả PA" của ai đó (seed). */
  const paCoViec = () => {
    for (const p of [QL, ...Object.values(P)]) {
      xoaNho();
      const it = (((mw.myWork(p as any, { nguoi: 'tat-ca' }) as any).items ?? []) as any[]).find((x) => x.group === 'ghi_ket_qua_pa' && x.paId);
      if (it) return { p, it };
    }
    return null;
  };

  check('N90-1 · Kết quả PA quá hạn 45 ngày → việc vẫn hiện, hạn hiệu lực = kỳ kế chưa quá 30 ngày (hạn gốc + 28)', () => thu(() => {
    const x = paCoViec();
    assert(x, 'seed: có việc Ghi kết quả PA');
    const goc = d.addDaysIso(HN, -45);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(goc, x!.it.paId);
    xoaNho();
    const it = ((mw.myWork(x!.p, { nguoi: 'tat-ca' }) as any).items ?? []).find((y: any) => y.key === x!.it.key);
    assert(it, 'việc không biến (N81 không ẩn kỳ KQ PA — sang kỳ kế)');
    assert(it.due === d.addDaysIso(goc, 28) && it.urgency === 'overdue', `hạn kỳ kế: ${it.due} ${it.urgency}`);
    assert(d.hanKqPaHieuLuc(goc, HN) === d.addDaysIso(goc, 28) && d.hanKqPaHieuLuc(d.addDaysIso(HN, -30), HN) === d.addDaysIso(HN, -30), 'luật thuần');
    xoaNho();
    const tq = metrics.metricSet(QL, 'pa-can-cap-nhat', {});
    assert(tq.ids.includes(x!.it.paId), 'Tổng quan "PA cần cập nhật" vẫn đếm (cùng hạn hiệu lực)');
  }));

  check('N90-2 · Mô tả / Xác nhận Case, Xác nhận PA quá hạn > 30 ngày KHÔNG ẩn (Công việc + Tổng quan)', () => thu(() => {
    const NHOM = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'xac_nhan_pa']);
    xoaNho();
    const it = (((mw.myWork(QL, { nguoi: 'tat-ca' }) as any).items ?? []) as any[]).find((y) => NHOM.has(y.group) && y.caseId);
    assert(it, 'seed: có việc Mô tả / Xác nhận Case / PA');
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(d.addDaysIso(HN, -40), it.caseId);
    xoaNho();
    const sau = (((mw.myWork(QL, { nguoi: 'tat-ca' }) as any).items ?? []) as any[]).find((y) => y.key === it.key);
    assert(sau && sau.urgency === 'overdue' && d.quaHan30(sau.due, HN), `vẫn hiện, quá hạn: ${JSON.stringify(sau && { due: sau.due, u: sau.urgency })}`);
    xoaNho();
    const kem = metrics.metricSet(QL, 'case-xac-dinh-nguyen-nhan-qua-han', { kemQuaHan30: true }), mac = metrics.metricSet(QL, 'case-xac-dinh-nguyen-nhan-qua-han', {});
    assert(JSON.stringify(kem.ids) === JSON.stringify(mac.ids), 'Tổng quan "Case chưa chốt PA quá hạn" không bỏ mục > 30 ngày');
  }));
}
