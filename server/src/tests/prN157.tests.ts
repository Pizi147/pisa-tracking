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
  const mig = { a3: await import('../migrate/prA3DuLieu.ts') as any, dd: await import('../demoConfig.ts') as any };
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
    assert(d1.paChay.toiDa === 3 && d1.paChay.n < 3, `n / 3 chưa đủ: ${JSON.stringify(d1.paChay)}`);
    themPa(c, 2);
    const d2 = cases.caseDetail(P.lrTeacher, c) as any;
    assert(typeof d2.themPaChan === 'string' && /3 PA/.test(d2.themPaChan), `đủ 3: ${d2.themPaChan}`);
    assert(d2.paChay.n === 3, `n / 3 đủ: ${JSON.stringify(d2.paChay)}`);   // S9 PR 3: số ở đầu khối PA cùng nguồn với nút tắt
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

  check('A3 dữ liệu · migrate mở lại PA GV bị Xác nhận PA quy chế luật cũ khép "Được thay thế": về đang chạy, kỳ quá hạn → kỳ mới; chạy lại không đổi; Case đủ 3 PA bỏ qua; khôi phục trả lại', () => {
    conn.exec('SAVEPOINT a3pa');
    try {
      const { demoToday } = mig.dd;
      const homNay = demoToday();
      const khep = (c: number, st = 'started') => {
        themPa(c, 0); themPa(c, 1);
        const [gv, q] = dangChay(c).map((x) => x.id);
        conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = '2026-11-22', closed_reason = 'superseded', superseded_by = ?, action_due = '2026-01-06' WHERE id = ?`).run(q, gv);
        /* ACTION viết hoa như bản chính (bộ nhớ "kiểm trên bản chép thật") */
        conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at) VALUES (NULL, 'CASE.PRESET.CONFIRM', 'case_intervention', ?, 'thử', '{}', ?, ?)`)
          .run(q, JSON.stringify({ paGvThay: [{ id: gv, truoc: { status: st, completed_date: null, closed_reason: null, superseded_by: null } }] }), new Date().toISOString());
        return gv;
      };
      const c = caseThu('mo-lai'), gv = khep(c);
      const d = caseThu('mo-lai-du'), gvDu = khep(d);
      themPa(d, 2); themPa(d, 3);   // Case d: 3 PA đang chạy
      const e = caseThu('mo-lai-cho'), gvCho = khep(e, 'planned');   // PA trước đó chờ bắt đầu
      const f = caseThu('mo-lai-da-ghi'), gvGhi = khep(f);   // mở lại rồi có Kết quả mới → khôi phục bỏ qua, nhật ký giữ
      const k = mig.a3.moLaiPaN157(conn);
      const iv = get('SELECT status, completed_date, closed_reason, superseded_by, action_due, cycle_started_on FROM case_interventions WHERE id = ?', gv);
      assert(k.moLai.includes(gv) && iv.status === 'started' && iv.completed_date === null && iv.closed_reason === null && iv.superseded_by === null, `mở lại: ${JSON.stringify(iv)}`);
      assert(iv.action_due >= homNay && iv.cycle_started_on === homNay, `kỳ mới từ hôm nay: ${JSON.stringify(iv)}`);
      assert(!k.moLai.includes(gvDu) && k.boQua.some((b: any) => b.id === gvDu && /3 PA/.test(b.lyDo)), `Case đủ 3 PA bỏ qua: ${JSON.stringify(k.boQua)}`);
      assert(get('SELECT status FROM case_interventions WHERE id = ?', gvDu).status === 'completed', 'PA bỏ qua giữ nguyên');
      assert(!mig.a3.moLaiPaN157(conn).moLai.includes(gv), 'chạy lại không đổi');
      assert(k.moLai.includes(gvCho) && get('SELECT status FROM case_interventions WHERE id = ?', gvCho).status === 'planned', 'PA chờ bắt đầu mở lại về chờ');
      conn.prepare('UPDATE case_interventions SET status = ? WHERE id = ?').run('completed', gvGhi);   // người dùng đổi sau khi mở lại
      const kp = mig.a3.khoiPhucPaN157(conn);
      assert(kp.includes(gv) && kp.includes(gvCho) && !kp.includes(gvGhi), `khôi phục cả started + planned, bỏ PA đã đổi: ${JSON.stringify(kp)}`);
      assert(get('SELECT status FROM case_interventions WHERE id = ?', gvCho).status === 'completed', 'PA chờ khôi phục về như trước');
      const nk = (id: number) => get(`SELECT action FROM audit_logs WHERE entity_id = ? AND action LIKE 'case.intervention.mo_lai_n157%' ORDER BY id DESC LIMIT 1`, id).action;
      assert(nk(gvGhi) === 'case.intervention.mo_lai_n157' && nk(gvCho) === 'case.intervention.mo_lai_n157_khoi_phuc', `chỉ dòng đã khôi phục đổi nhật ký: ${nk(gvGhi)} / ${nk(gvCho)}`);
      const sau = get('SELECT status, closed_reason, superseded_by, action_due FROM case_interventions WHERE id = ?', gv);
      assert(sau.status === 'completed' && sau.closed_reason === 'superseded' && sau.superseded_by !== null && sau.action_due === '2026-01-06', `khôi phục về như trước: ${JSON.stringify(sau)}`);
    } finally { conn.exec('ROLLBACK TO a3pa'); conn.exec('RELEASE a3pa'); }
  });
}
