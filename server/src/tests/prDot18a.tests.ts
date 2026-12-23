/**
 * PHÉP KIỂM Đợt 18a (N383): thứ gắn với MỘT kỹ năng ghi tuần thi thật của kỹ năng đó; tuần gốc chỉ còn ở nơi xếp lịch.
 * Mọi ca chạy trong giao dịch rồi ROLLBACK.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot18aTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const { attemptDetail, listAttempts } = await import('../fasttrack/attempts.ts');
  const { studentProfile } = await import('../students/profile.ts');
  const { lichMtLoTrinh, luoiFT } = await import('../keHoach/keHoachTest.ts');
  const { cauPaGhiKetQua, myWork } = await import('../worklist/mywork.ts');
  const { caseDetail, skillSupportBoard } = await import('../cases/cases.ts');
  const { chuDaGhiLop } = await import('../classes/chuDaGhi.ts');
  const { diemGoc } = await import('../classes/baoCaoPh.ts');
  const { ensurePeriod } = await import('../platform/week.ts');
  const { DA_THI_THAT_SQL } = await import('../students/tamDung.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐợt 18a · tuần thi thật của từng kỹ năng (N383)');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const W2 = '2026-11-02', W4 = '2026-11-16';
  const p2 = ensurePeriod(W2).id as number, p4 = ensurePeriod(W4).id as number;
  const lop = classId('MB FT 101');
  const luot = one(
    `SELECT a.id, a.student_id AS hv, a.cycle_id AS lt FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND NOT EXISTS (SELECT 1 FROM learning_cycles cy WHERE cy.id = a.cycle_id AND ${DA_THI_THAT_SQL('cy')})
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
     ORDER BY a.id LIMIT 1`, lop) as { id: number; hv: number; lt: number };
  /** Lượt MT: Listening, Reading, Writing thi W2 NOV; Speaking thi bù W4 NOV → tuần của lượt W4 NOV, tuần gốc W2 NOV. */
  const dung = () => {
    skillSchedule.ensureSkillRows(luot.id);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?) AND attempt_id != ?').run(p2, p4, luot.id);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = CASE skill WHEN 'speaking' THEN ? ELSE ? END, sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`).run(p4, p2, luot.id);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, tuan_goc_id = ? WHERE id = ?').run(p4, p2, luot.id);
    xoaNho();
  };
  const dongHs = () => (studentProfile(P.admin, luot.hv) as any).attempts.find((x: any) => x.id === luot.id);

  check('18a-1 · phiếu điểm, ô chọn đợt: không gửi tuần gốc, chỉ tuần của lượt', () => thu(() => {
    dung();
    const ct = attemptDetail(P.admin, luot.id) as any;
    const ds = (listAttempts(P.admin, { studentId: luot.hv }).rows as any[]).find((x) => x.id === luot.id);
    for (const [ten, x] of [['phiếu', ct], ['danh sách', ds]] as const) {
      assert(x.period.weekStart === W4, `${ten}: tuần ${x.period.weekStart}`);
      assert(!('goc' in x.period), `${ten}: còn gửi tuần gốc ${x.period.goc}`);
    }
    const kn = Object.fromEntries(ct.skillSchedule.map((r: any) => [r.skill, r.weekStart]));
    assert(kn.writing === W2 && kn.speaking === W4, JSON.stringify(kn));
  }));

  check('18a-2 · màn phiếu điểm không còn chỗ nào in tuần gốc', () => {
    const s = fs.readFileSync('web/src/modules/fasttrack/MockDetailPage.tsx', 'utf8');
    const sot = s.match(/TuanGoc|tuanGoc\w*|\bgoc\b|Lịch gốc/g);
    assert(!sot, `còn: ${[...new Set(sot)].join(', ')}`);
  });

  check('18a-3 · hồ sơ HV: tuanKyNang = tuần từng kỹ năng thi khác tuần của lượt; kỹ năng huỷ / không thi không có; không gửi tuần gốc', () => thu(() => {
    dung();
    const a = dongHs();
    assert(!('goc' in a), `còn gửi tuần gốc ${a.goc}`);
    assert(a.weekStart === W4, `tuần lượt ${a.weekStart}`);
    const kn = (x: any) => JSON.stringify(Object.entries(x ?? null).sort());
    assert(kn(a.tuanKyNang) === kn({ listening: W2, reading: W2, writing: W2 }), JSON.stringify(a.tuanKyNang));
    conn.prepare("UPDATE attempt_skills SET sit_status = 'cancelled' WHERE attempt_id = ? AND skill = 'listening'").run(luot.id);
    conn.prepare("UPDATE attempt_skills SET required = 0 WHERE attempt_id = ? AND skill = 'reading'").run(luot.id);
    xoaNho();
    assert(kn(dongHs().tuanKyNang) === kn({ writing: W2 }), `huỷ / không thi: ${JSON.stringify(dongHs().tuanKyNang)}`);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(p4, luot.id);
    xoaNho();
    assert(kn(dongHs().tuanKyNang) === kn({}), `cùng tuần → rỗng: ${JSON.stringify(dongHs().tuanKyNang)}`);
  }));

  check('18a-4 · nơi xếp lịch vẫn có tuần gốc: Kế hoạch Test và bảng Lịch MT của HV', () => thu(() => {
    dung();
    /** `goc` của mọi nút có `attemptId` = lượt này (đi hết cây dữ liệu trả về). */
    const gocCua = (x: any): unknown[] => !x || typeof x !== 'object' ? []
      : [...(x.attemptId === luot.id && 'goc' in x ? [x.goc] : []), ...Object.values(x).flatMap(gocCua)];
    assert(gocCua(luoiFT(P.admin, lop)).includes(W2), 'Kế hoạch Test mất tuần gốc');
    assert(gocCua(lichMtLoTrinh(luot.lt)).includes(W2), 'bảng Lịch MT mất tuần gốc');
  }));

  // ---------------------------------------------------------------- Việc 2: tuần của đúng kỹ năng
  const chen = (bang: string, cot: Record<string, unknown>) => Number(conn.prepare(
    `INSERT INTO ${bang} (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`).run(...Object.values(cot)).lastInsertRowid);
  const mau = one("SELECT * FROM sos_cases WHERE origin_kind = 'mock' AND attempt_id IS NOT NULL AND tam = 0 AND kck = 0 ORDER BY id LIMIT 1");
  /** Case mở, chưa Mô tả, gắn lượt đã dựng (hoặc `luotId`), chủ đề `topic`. */
  const caseMoi = (topic: string, luotId: number | null = luot.id): number => {
    const { id: _, ...cot } = mau;
    const id = chen('sos_cases', { ...cot, student_id: luot.hv, cycle_id: luot.lt, attempt_id: luotId, topic, category: topic === 'speaking' ? 'speaking' : cot.category,
      status: 'open', disposition: null, dedup_key: null, sos_level: 2, summary: `Mô tả ${topic}`, reported_by: null, owner_user_id: P.lrTeacher.userId });
    chen('case_interventions', { case_id: id, kind: 'self_study', status: 'planned', preset: 1, description: 'PA quy chế', created_at: '2026-11-20T00:00:00.000Z' });   // Case SOS của MT luôn có PA máy điền → việc "Mô tả Case"
    if (luotId) chen('case_milestones', { case_id: id, kind: 'opened', attempt_id: luotId, attempt_no: one('SELECT attempt_no n FROM assessment_attempts WHERE id = ?', luotId).n, occurred_on: '2026-11-20', created_at: '2026-11-20T00:00:00.000Z' });
    return id;
  };
  const diem = (skill: string) => {
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(luot.id, skill);
    chen('assessment_scores', { attempt_id: luot.id, skill, band: 5, comment: `Nhận xét ${skill}`, nhap_dau_ngay: '2026-11-20' });
  };
  const TUAN: Record<string, string> = { writing: W2, writing1: W2, writing2: W2, speaking: W4 };
  const maTuan = (w: string) => ensurePeriod(w).code as string;

  check('18a-5 · Công việc: việc của Case ghi tuần thi của đúng kỹ năng (cả writing1 / writing2)', () => thu(() => {
    dung();
    for (const [topic, tuan] of Object.entries(TUAN)) {
      const id = caseMoi(topic);
      xoaNho();
      const viec = (myWork(P.mbManager, { nguoi: 'tat-ca' }) as any).items.filter((x: any) => x.caseId === id);
      assert(viec.length > 0, `${topic}: Case không sinh việc`);
      for (const v of viec) assert(v.tuanThi === tuan, `${topic} · ${v.key}: ${v.tuanThi}, cần ${tuan}`);
    }
  }));

  check('18a-6 · Kết quả PA: tuần của đúng kỹ năng', () => thu(() => {
    dung();
    const ids = Object.fromEntries(Object.keys(TUAN).map((topic) => {
      const id = caseMoi(topic);
      chen('case_interventions', { case_id: id, kind: 'homework', status: 'started', description: 'PA', action_due: '2026-11-20', started_date: '2026-11-18', created_at: '2026-11-18T00:00:00.000Z' });
      return [topic, id];
    }));
    const rows = conn.prepare(cauPaGhiKetQua()).all('2026-12-31') as any[];
    for (const [topic, id] of Object.entries(ids)) {
      const r = rows.find((x) => x.case_id === id);
      assert(r, `${topic}: PA không có trong câu Kết quả PA`);
      assert(r.tuan_thi === TUAN[topic], `${topic}: ${r.tuan_thi}, cần ${TUAN[topic]}`);
    }
  }));

  check('18a-7 · panel Case và thẻ Case ở hồ sơ: dòng Lượt, chân thẻ, điểm kỹ năng ghi tuần của đúng kỹ năng', () => thu(() => {
    dung();
    diem('writing1'); diem('speaking');
    const ids = Object.fromEntries(Object.keys(TUAN).map((k) => [k, caseMoi(k)]));
    xoaNho();
    const bang = skillSupportBoard(P.admin, luot.hv, luot.lt) as any;
    const the = new Map<number, any>();
    const di = (x: any): void => { if (!x || typeof x !== 'object') return; if (Array.isArray(x.attempts) && 'luot' in x) the.set(x.id ?? x.caseId, x); Object.values(x).forEach(di); };
    di(bang);
    for (const [topic, id] of Object.entries(ids)) {
      const luotCase = (caseDetail(P.admin, id) as any).luot;
      assert(luotCase?.tuan === TUAN[topic], `${topic} · panel: ${luotCase?.tuan}, cần ${TUAN[topic]}`);
      const c = the.get(id);
      assert(c, `${topic}: không có thẻ`);
      assert(c.luot.tuan === TUAN[topic], `${topic} · thẻ: ${c.luot.tuan}`);
      assert(c.attempts.length === 1 && c.attempts[0].week === TUAN[topic], `${topic} · chân thẻ: ${JSON.stringify(c.attempts)}`);
    }
    const hang = Object.fromEntries((bang.rows as any[]).map((r) => [r.category, r]));
    assert(hang.speaking.bandAttemptId === luot.id && hang.speaking.bandWeek === maTuan(W4), `speaking: ${hang.speaking.bandWeek}`);
    const w = (bang.rows as any[]).find((r) => /writing/.test(r.category) && r.bandAttemptId === luot.id);
    assert(w?.bandWeek === maTuan(W2), `writing: ${w?.bandWeek}, cần ${maTuan(W2)}`);
  }));

  check('18a-8 · "Từ đã ghi" và Báo cáo PH: tuần của đúng kỹ năng', () => thu(() => {
    dung();
    conn.prepare("UPDATE assessment_attempts SET status = 'done' WHERE id = ?").run(luot.id);
    for (const k of ['writing1', 'writing2', 'speaking']) diem(k);
    xoaNho();
    const ghi = (chuDaGhiLop(P.admin, lop, { tu: '2026-11-15', den: '2026-11-30' }) as any);
    const c = one('SELECT * FROM classes WHERE id = ?', lop);
    for (const k of ['writing1', 'writing2', 'speaking']) {
      const nx = JSON.stringify(ghi).match(new RegExp(`\\{[^{}]*"chu":"Nhận xét ${k}"[^{}]*\\}`))?.[0];
      assert(nx && JSON.parse(nx).tuan === TUAN[k], `Từ đã ghi ${k}: ${nx}`);
      const g = diemGoc(c, { ma: 'them:0', loai: 'them', mo: '2026-11-20', han: '2026-11-30' } as any, k, [luot.hv]).get(luot.hv);
      assert(g?.tuan === TUAN[k], `Báo cáo PH ${k}: ${g?.tuan}, cần ${TUAN[k]}`);
    }
  }));

  check('18a-9 · kỹ năng không có tuần riêng → tuần của lượt; Case không gắn lượt → trống, không lỗi', () => thu(() => {
    dung();
    conn.prepare("DELETE FROM attempt_skills WHERE attempt_id = ? AND skill = 'writing'").run(luot.id);
    conn.prepare("UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ? AND skill = 'listening'").run(luot.id);
    const id = { writing: caseMoi('writing1'), listening: caseMoi('listening'), khong: caseMoi('reading', null) };
    xoaNho();
    const viec = (myWork(P.mbManager, { nguoi: 'tat-ca' }) as any).items as any[];
    for (const k of ['writing', 'listening'] as const) {
      assert(viec.filter((x) => x.caseId === id[k]).every((x) => x.tuanThi === W4), `${k}: việc không lấy tuần của lượt`);
      assert((caseDetail(P.admin, id[k]) as any).luot.tuan === W4, `${k}: panel không lấy tuần của lượt`);
    }
    assert(viec.filter((x) => x.caseId === id.khong).every((x) => x.tuanThi === null), 'Case không gắn lượt mà có tuần');
    assert((caseDetail(P.admin, id.khong) as any).luot === null, 'Case không gắn lượt mà có dòng Lượt');
  }));
}
