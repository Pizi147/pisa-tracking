/**
 * PHÉP KIỂM N204 ① (chủ SP 11/12): TUẦN GỐC của lượt (`assessment_attempts.tuan_goc_id`).
 * Luật chủ SP 13/12: tạo lượt → gốc = tuần lúc tạo (trigger) · CHỈ dời vì vắng / nghỉ giữ gốc; mọi đổi tuần khác (bấm dời, kéo, đổi mốc, máy tính lại,
 * nhập sớm / muộn) = kế hoạch mới → gốc theo · điền ngược từ lịch sử · hiển thị gốc đậm + tuần bù, chip kỹ năng vắng (ô Kế hoạch Test ca 1–11).
 * Mọi ca chạy trong giao dịch rồi ROLLBACK.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrN204TuanGocTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const { TUAN_GOC_DIEN_NGUOC_SQL } = await import('../migrate/prN204TuanGoc.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN204 ① · tuần gốc của lượt');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const QL = P.mbManager;
  const TRONG = '2026-11-04';
  const W = week.ensurePeriod('2026-11-02').id as number, W1 = week.ensurePeriod('2026-11-09').id as number, W2 = week.ensurePeriod('2026-11-16').id as number;
  const W3 = week.ensurePeriod('2026-11-23').id as number;
  const ma = (id: number) => one('SELECT code FROM report_periods WHERE id = ?', id).code as string;
  /* Lượt MT CUỐI của một em đang học MB FT 101 (không có lượt sau để luật thứ tự đợt chặn lần dời). */
  const aid = one(
    `SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
     ORDER BY a.id LIMIT 1`, classId('MB FT 101')).id as number;
  /** Lượt sạch ở tuần W (mọi kỹ năng bắt buộc, chưa điểm), gốc W; lượt khác rời các tuần dựng ca. */
  const dung = () => {
    skillSchedule.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ?, tuan_goc_id = ?, deadline_override = NULL WHERE id = ?`).run(W, W, aid);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?, ?) AND attempt_id != ?').run(W, W1, W2, aid);
    xoaNho();
  };
  const kyNang = () => (conn.prepare('SELECT skill FROM attempt_skills WHERE attempt_id = ? AND required = 1').all(aid) as any[]).map((r) => r.skill as string);
  const doiCa = (den: number, nguon?: string) => {
    for (const s of kyNang()) skillSchedule.setSkillWeek(QL, aid, s, den, { today: TRONG, force: true, ...(nguon ? { nguon } : {}) });
    xoaNho();
    return one('SELECT planned_period_id AS hien, tuan_goc_id AS goc FROM assessment_attempts WHERE id = ?', aid);
  };

  check('N204-1 · tạo lượt (mọi đường INSERT) → trigger ghi gốc = tuần lúc tạo; tạo khi chưa có tuần → gốc trống', () => thu(() => {
    const cot = (conn.prepare('PRAGMA table_info(assessment_attempts)').all() as any[]).map((c) => c.name as string)
      .filter((c) => !['id', 'attempt_no', 'planned_period_id', 'tuan_goc_id'].includes(c));
    const chep = (pid: number | null) => conn.prepare(`INSERT INTO assessment_attempts (${cot.join(', ')}, attempt_no, planned_period_id)
      SELECT ${cot.join(', ')}, attempt_no + 100 + ?, ? FROM assessment_attempts WHERE id = ?`).run(pid ?? 0, pid, aid).lastInsertRowid as number;
    const moi = chep(W1), trong = chep(null);
    assert(one('SELECT tuan_goc_id g FROM assessment_attempts WHERE id = ?', moi).g === W1, 'gốc = tuần lúc tạo');
    assert(one('SELECT tuan_goc_id g FROM assessment_attempts WHERE id = ?', trong).g === null, 'chưa có tuần → gốc trống');
  }));

  check('N204-2 · đổi tuần không do vắng / nghỉ (bấm dời, kéo, Kế hoạch Test, máy tính lại — không nguồn) → gốc theo tuần mới', () => thu(() => {
    dung();
    const r = doiCa(W1);
    assert(r.hien === W1 && r.goc === W1, JSON.stringify(r));
    const k = doiCa(W2);
    assert(k.hien === W2 && k.goc === W2, JSON.stringify(k));
  }));

  check('N204-3 · dời vì vắng / tạm nghỉ → giữ gốc; kế hoạch mới sau đó → gốc theo; lượt chưa có gốc thì lấy tuần đầu tiên', () => thu(() => {
    for (const nguon of ['vang', 'nghi']) {
      dung();
      const r = doiCa(W1, nguon);
      assert(r.hien === W1 && r.goc === W, `${nguon}: ${JSON.stringify(r)}`);
      const s = doiCa(W2);
      assert(s.hien === W2 && s.goc === W2, `${nguon} rồi xếp lại: ${JSON.stringify(s)}`);
    }
    dung();
    conn.prepare('UPDATE assessment_attempts SET tuan_goc_id = NULL WHERE id = ?').run(aid);
    const r = doiCa(W1, 'vang');
    assert(r.goc === W1, `gốc trống → ${JSON.stringify(r)}`);
  }));

  check('N204-4 · điền ngược: gốc ≠ tuần đang xếp CHỈ khi lần đổi tuần cuối do vắng / nghỉ (gốc = tuần trước chuỗi vắng cuối); còn lại = tuần đang xếp', () => thu(() => {
    const ls = (action: string, field: string | null, cu: string | null, moi: string | null, luc: string, reason: string | null = null) =>
      conn.prepare(`INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(aid, action, field, cu, moi, reason, QL.userId, luc);
    const goc = (hien: number) => {
      conn.prepare('UPDATE assessment_attempts SET tuan_goc_id = NULL, planned_period_id = ? WHERE id = ?').run(hien, aid);
      conn.prepare(TUAN_GOC_DIEN_NGUOC_SQL).run();
      return one('SELECT tuan_goc_id g FROM assessment_attempts WHERE id = ?', aid).g as number | null;
    };
    conn.prepare('DELETE FROM attempt_schedule_history WHERE attempt_id = ?').run(aid);
    assert(goc(W2) === W2, 'không lịch sử → tuần đang xếp');
    ls('created', 'planned_period', null, ma(W), '2026-10-20 08:00:00');
    ls('skill_week_moved_absence', 'listening', ma(W), ma(W1), '2026-11-04 09:00:00', 'Vắng lần 1');
    ls('week_set', 'planned_period', ma(W), ma(W1), '2026-11-04 09:00:01');
    assert(goc(W1) === W, 'dời vắng → gốc = tuần trước khi vắng');
    ls('week_set', 'planned_period', ma(W1), ma(W2), '2026-11-10 10:00:00');
    assert(goc(W2) === W2, 'xếp tay / đổi mốc / máy tính lại sau vắng = kế hoạch mới → gốc = tuần đang xếp');
    ls('skill_week_set', 'listening', ma(W2), ma(W1), '2026-11-13 08:00:00', 'Báo vắng · dời');
    ls('week_set', 'planned_period', ma(W2), ma(W1), '2026-11-13 08:00:01');
    ls('skill_week_set', 'listening', ma(W1), ma(W3), '2026-11-14 08:00:00', 'Quay lại học — lịch dời theo thời gian nghỉ');
    ls('week_set', 'planned_period', ma(W1), ma(W3), '2026-11-14 08:00:02');
    assert(goc(W3) === W2, 'vắng rồi nghỉ liền nhau → gốc = tuần trước chuỗi (W2)');
    ls('week_set', 'planned_period', ma(W3), ma(W1), '2026-11-20 08:00:00', 'Đổi mốc Final của lớp');
    assert(goc(W1) === W1, 'đổi mốc lớp cuối cùng → gốc theo');
  }));

  check('N204-5 · hiển thị: gốc đậm + tuần bù ("W1 NOV · bù W2 NOV" khi chỉ có chữ), không mũi tên; trùng / chưa có gốc → như cũ', () => {
    const hn = '2026-11-04';
    assert(d.tuanGocLich('2026-11-02', '2026-11-09', hn) === 'W1 NOV · bù W2 NOV', d.tuanGocLich('2026-11-02', '2026-11-09', hn));
    const b = d.tuanGocBu('2026-11-02', '2026-11-09', hn);
    assert(b.goc === 'W1 NOV' && b.hien === 'W2 NOV', JSON.stringify(b));
    assert(d.tuanGocLich('2026-11-09', '2026-11-09', hn) === 'W2 NOV' && d.tuanGocBu(null, '2026-11-09', hn).goc === null, 'trùng / trống');
    const kn = { listening: { tuan: '2026-11-09', diem: null, trangThai: 'da-xep', periodId: null, doiTu: null, batBuoc: true, khoa: null, sit: null, tuanKetThuc: null, choDuyet: false } };
    const o = d.oMt({ so: 2, attemptId: 1, kn, cu: false, goc: '2026-11-02' }, hn);
    const cu = d.oMt({ so: 2, attemptId: 1, kn, cu: false }, hn);
    assert(o.tuan === cu.tuan && o.goc === 'W1 NOV' && !o.chu.includes('→') && o.doc.includes(`tuần gốc W1 NOV, bù ${cu.tuan}`), JSON.stringify(o));
    assert(!d.oMt({ so: 2, attemptId: 1, kn, cu: false, goc: '2026-11-09' }, hn).goc && !cu.goc, 'trùng gốc → như cũ');
  });

  check('N204-7 · ô Kế hoạch Test: gốc + dòng bù, chip vắng ở tuần vắng (ca 1, 3, 5–9 chủ SP 13/12)', () => {
    const hn = '2026-11-04';
    const g = '2026-11-02', b1 = '2026-11-09', b2 = '2026-11-16';
    const o = (tuan: string | null, x: Record<string, unknown> = {}) => ({ trangThai: 'da-xep', tuan, periodId: null, doiTu: null, batBuoc: true, khoa: null, sit: null,
      tuanKetThuc: null, choDuyet: false, hanCham: null, ...x });
    const bon = (x: Record<string, unknown>) => ({ listening: o(g), reading: o(g), writing: o(g), speaking: o(g), ...x });
    const hang = (kn: any) => d.oGon(kn, hn).dong.map((r: any) => `${r.tuan ?? '—'}${r.bu ? '(bù)' : ''}:${r.mon.map((m: any) => `${m.k[0].toUpperCase()}${m.loai === 'vang' ? '~' : ''}`).join('')}`).join(' | ');
    const ca = (ten: string, kn: any, mong: string) => { const h = hang(kn); assert(h === mong, `${ten}: ${h}`); };
    ca('1 bình thường', bon({}), 'W1 NOV:LRWS');
    ca('3 bấm dời / đổi mốc', bon({ listening: o(b1), reading: o(b1), writing: o(b1), speaking: o(b1) }), 'W2 NOV:LRWS');
    ca('5 vắng W đã bù', bon({ writing: o(b1, { doiTu: g, trangThai: 'da-doi' }) }), 'W1 NOV:LRW~S | W2 NOV(bù):W');
    const v = { doiTu: g, trangThai: 'da-doi' };
    ca('6 vắng cả MT đã bù', { listening: o(b1, v), reading: o(b1, v), writing: o(b1, v), speaking: o(b1, v) }, 'W1 NOV:L~R~W~S~ | W2 NOV(bù):LRWS');
    ca('7 vắng S 2 lần', bon({ speaking: o(b2, { doiTu: b1, vangTu: [g, b1], trangThai: 'da-doi' }) }), 'W1 NOV:LRWS~ | W2 NOV(bù):S~ | W3 NOV(bù):S');
    ca('8 vắng chưa xếp bù', bon({ speaking: o(null, { doiTu: g, trangThai: 'chua-xep' }) }), 'W1 NOV:LRWS~ | —:S');
    const h9 = d.oGon(bon({ speaking: o(g, { huyVang: true, trangThai: 'da-huy' }) }), hn);
    assert(hang(bon({ speaking: o(g, { huyVang: true, trangThai: 'da-huy' }) })) === 'W1 NOV:LRWS~' && /vắng 2 lần/.test(h9.vangHuy ?? ''), `9: ${JSON.stringify(h9)}`);
    /* PTA 13/12: chữ "… vắng · dời W…" không hiện dưới ô (chỉ câu đọc `vang`); chỉ "đã huỷ · vắng 2 lần" hiện (`vangHuy`). */
    const h6 = d.oGon({ listening: o(b1, v), reading: o(b1, v), writing: o(b1, v), speaking: o(b1, v) }, hn);
    assert(h6.vangHuy === null && /dời/.test(h6.vang ?? ''), `6: ${JSON.stringify(h6)}`);
  });
}
