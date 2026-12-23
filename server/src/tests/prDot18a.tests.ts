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
  const { ensurePeriod } = await import('../platform/week.ts');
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
}
