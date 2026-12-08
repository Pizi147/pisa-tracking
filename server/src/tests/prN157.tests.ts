/**
 * N157 (chủ SP 09/12, LỖI): thêm PA mới KHÔNG đóng / hoàn thành PA đang chạy; một Case tối đa 3 PA đang chạy (PA xong không tính), chặn ở máy chủ
 * kèm lý do; mỗi PA có việc / hạn / kết quả riêng.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN157Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  console.log('\nN157 · PA song song, tối đa 3 PA đang chạy');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];

  const caseThu = (ten: string) => {
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: `N157 ${ten}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n157-${ten}` });
    const sid = get('SELECT id FROM students WHERE full_name = ?', `N157 ${ten}`).id;
    return (cases.reportIssue(P.lrTeacher, {
      title: `N157 ${ten}`, primaryCode: 'student.listening.technique', studentId: sid, topic: 'listening',
      summary: 'Case dựng cho phép kiểm N157.', idempotencyKey: `n157-case-${ten}`, parallel: true,
    }) as any).id as number;
  };
  const LOAI = ['tutor', 'self_study', 'teaching_adjust', 'extra_support'];
  const themPa = (caseId: number, i: number) => cases.recordIntervention(P.lrTeacher, caseId, {
    kind: LOAI[i % LOAI.length], description: `PA ${i + 1} — luyện nghe chép chính tả mỗi ngày`, status: 'started', performerSelf: true,
  });
  const dangChay = (caseId: number) => all(`SELECT id, status, closed_reason, action_due FROM case_interventions WHERE case_id = ? AND status IN ('planned', 'started') ORDER BY id`, caseId);

  check('N157-1 · thêm PA thứ hai KHÔNG khép PA đang chạy — cả hai chạy, mỗi PA hạn riêng', () => {
    const c = caseThu('hai');
    themPa(c, 0); themPa(c, 1);
    const ds = all('SELECT id, status, closed_reason, superseded_by, action_due FROM case_interventions WHERE case_id = ? ORDER BY id', c);
    assert(ds.length === 2, `2 PA, có ${ds.length}`);
    assert(ds.every((x) => x.status === 'started' && x.closed_reason === null && x.superseded_by === null), `cả hai đang chạy: ${JSON.stringify(ds)}`);
    assert(ds.every((x) => x.action_due), 'mỗi PA có hạn Ghi kết quả riêng');
  });

  check('N157-2 · đủ 3 PA đang chạy → PA thứ 4 bị chặn (400, nói lý do); PA đã xong không tính', () => {
    const c = caseThu('bon');
    for (let i = 0; i < 3; i++) themPa(c, i);
    let loi: any = null;
    try { themPa(c, 3); } catch (e) { loi = e; }
    assert(loi && loi.status === 400 && /3 PA/.test(String(loi.message)), `chặn PA thứ 4: ${loi?.status} ${loi?.message}`);
    assert(dangChay(c).length === 3, 'vẫn 3 PA đang chạy, không PA nào bị khép');
    /* Một PA xong → thêm được PA mới. */
    const pa1 = dangChay(c)[0].id;
    conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = '2026-01-01', closed_reason = 'done' WHERE id = ?`).run(pa1);
    themPa(c, 3);
    assert(dangChay(c).length === 3, 'PA xong không tính — thêm được PA thứ 4');
    /* PA "Đã xong" nhập bù (status completed) không tính và không bị chặn dù đã đủ 3. */
    cases.recordIntervention(P.lrTeacher, c, { kind: 'tutor', description: 'PA đã làm trước đây — luyện nghe', status: 'completed', completedDate: '2026-01-02', performerSelf: true });
  });

  check('N157-3 · caseDetail báo đủ 3 PA đang chạy (cờ + lý do cho nút + PA)', () => {
    const c = caseThu('co');
    themPa(c, 0); themPa(c, 1);
    const d1 = cases.caseDetail(P.lrTeacher, c) as any;
    assert(d1.themPaChan === null, `chưa đủ 3: ${d1.themPaChan}`);
    themPa(c, 2);
    const d2 = cases.caseDetail(P.lrTeacher, c) as any;
    assert(typeof d2.themPaChan === 'string' && /3 PA/.test(d2.themPaChan), `đủ 3: ${d2.themPaChan}`);
  });

  check('N157-4 · PA đang chờ được thay (Đổi PA chờ Head — `superseded_by`) không tính: PA gốc + PA mới chờ duyệt = 1 chỗ', () => {
    const c = caseThu('doi');
    themPa(c, 0); themPa(c, 1);
    const [goc, moi] = dangChay(c).map((x) => x.id);
    conn.prepare('UPDATE case_interventions SET superseded_by = ? WHERE id = ?').run(moi, goc);
    assert((cases.caseDetail(P.lrTeacher, c) as any).themPaChan === null, 'caseDetail đếm cả PA gốc đang chờ đổi');
    themPa(c, 2); themPa(c, 3);   // 4 dòng đang chạy = 3 chỗ (gốc chờ đổi không tính)
    assert((cases.caseDetail(P.lrTeacher, c) as any).themPaChan !== null, 'đủ 3 chỗ thì chặn');
  });
}
