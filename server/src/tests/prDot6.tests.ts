/**
 * Đợt 6 (N317 ① ②, phản hồi TVV 21/12): nhãn ô cuối khoá đầu hồ sơ · một mức SOS · lần xử lý thu hồi bớt lặp. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrDot6Tests(t: any) {
  const { check, assert, conn, P } = t;
  const profile: any = await import('../students/profile.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 6 · phản hồi TVV: nhãn Cuối khoá · một mức SOS · thu hồi bớt lặp');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];

  await check('Dot6-8: lớp thường không còn lượt Final ở lớp đang học → ô đầu hồ sơ "Cuối khoá" (tuần kết thúc lớp), không "Final Test"', () => thu(() => {
    const r = one(`SELECT a.student_id sid, a.class_id cid FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL
      WHERE a.kind = 'final' AND a.status != 'cancelled' AND a.planned_period_id IS NOT NULL ORDER BY a.student_id LIMIT 1`);
    assert(r, 'có HV lớp thường có lượt Final');
    const o = () => profile.studentProfile(P.admin, r.sid).dauHoSo.thongTin.thiDuKien;
    assert(o()?.nhan === 'Final Test', `còn lượt Final → "Final Test": ${JSON.stringify(o())}`);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND class_id = ? AND kind = 'final'`).run(r.sid, r.cid);
    const sau = o();
    if (sau) assert(sau.nhan === 'Cuối khoá', `không còn lượt Final → "Cuối khoá": ${JSON.stringify(sau)}`);
  }));
}
