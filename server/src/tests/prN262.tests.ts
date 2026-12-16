/**
 * PHÉP KIỂM PR-41b · N262 (chủ SP 16/12): thi thật 7.0 đạt Target 7.0 → đổi Target 7.5 (Học tiếp ngay / hẹn tuần, hoặc sửa Target đầu hồ sơ):
 * hàng Thi thật + Kết luận vẫn "Đạt Target" (so Target lúc thi) · MT CHƯA có điểm + kỳ vọng cuối theo 7.5 · MT đã có điểm giữ kỳ vọng cũ. Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN262Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const profile: any = await import('../students/profile.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-41b · N262 Đạt Target giữ nguyên khi đổi Target');
  const QL = P.mbManager;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  const hen = t.addDays(tuanNay, 7);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  let dem = 0;
  /** HV Target 7, MT1 đã có điểm (kỳ vọng lúc đó 7), thi thật 7.0 → Đạt Target. */
  const emDat7 = () => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `N262 HV ${++dem}`, target: 7, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const cy = conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ?').get(sid).id as number;
    conn.prepare('UPDATE learning_cycles SET target_score = 7, khong_cam_ket = 0 WHERE id = ?').run(cy);
    conn.prepare(`UPDATE assessment_attempts SET target_at_attempt = 7 WHERE cycle_id = ? AND kind = 'mock'`).run(cy);
    const mt1 = conn.prepare(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND attempt_no = 1`).get(cy).id as number;
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, 'listening', 6.5, ?, ?)`).run(mt1, QL.userId, TODAY);
    thiThat.datKetQuaThiThat(QL, cy, { ngayThi: TODAY, l: 7, r: 7, w: 7, s: 7 });
    xoaNho();
    return { sid, cy, mt1 };
  };
  /** Bốn điểm N262 trên hồ sơ HV + DB. `daHocTiep`: KQ đã vào lịch sử (hàng Thi thật cũ), không thì vẫn ở lộ trình. */
  const kiem = (a: { sid: number; cy: number; mt1: number }, daHocTiep: boolean) => {
    const c = profile.studentProfile(QL, a.sid, a.cy).cycle;
    if (daHocTiep) {
      const tr = c.thiThatTruoc;
      const ls = conn.prepare('SELECT outcome, target FROM thi_that_lich_su WHERE cycle_id = ?').all(a.cy);
      assert(tr?.length === 1 && tr[0].ovr === 7 && tr[0].target === 7 && ls.length === 1 && ls[0].outcome === 'reached' && ls[0].target === 7,
        `(a) hàng Thi thật cũ vẫn Đạt Target 7: ${JSON.stringify({ tr, ls })}`);
    } else {
      assert(c.outcome?.outcome === 'reached' && c.outcome.label === 'Đạt Target' && c.thiThat?.target === 7 && c.thiThat.ovr === 7,
        `(a) Kết luận + hàng Thi thật vẫn Đạt Target 7: ${JSON.stringify({ o: c.outcome, th: c.thiThat })}`);
    }
    const mt = conn.prepare(`SELECT id, attempt_no AS so, target_at_attempt AS kv FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no`).all(a.cy) as any[];
    assert(mt.filter((x) => x.id !== a.mt1).length > 0 && mt.filter((x) => x.id !== a.mt1).every((x) => x.kv === 7.5), `(b) MT chưa có điểm theo Target 7.5: ${JSON.stringify(mt)}`);
    const pa = profile.studentProfile(QL, a.sid, a.cy).attempts.filter((x: any) => x.kind === 'mock');
    const cuoi = pa.reduce((m: any, x: any) => (x.attemptNo > m.attemptNo ? x : m));
    assert(c.target === 7.5 && cuoi.expectation === 7.5, `(c) kỳ vọng cuối 7.5: ${JSON.stringify({ target: c.target, cuoi: [cuoi.attemptNo, cuoi.expectation] })}`);
    assert(mt.find((x) => x.id === a.mt1)?.kv === 7, `(d) MT1 đã có điểm giữ kỳ vọng 7: ${JSON.stringify(mt)}`);
  };

  check('N262-1 · Học tiếp ngay, Target 7.5: thi cũ vẫn Đạt Target · MT chưa điểm + kỳ vọng cuối 7.5 · MT có điểm giữ 7', () => thu(() => {
    const a = emDat7();
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', mucTieu: '7.5', soMt: 5 });
    xoaNho();
    kiem(a, true);
  }));
  check('N262-2 · Học tiếp hẹn tuần sau, Target 7.5: tới tuần bắt đầu cùng bốn điểm như Học tiếp ngay', () => thu(() => {
    const a = emDat7();
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', batDau: hen, mucTieu: '7.5', soMt: 5 });
    xoaNho();
    const cu = dcfg.getConfig('demo_date');
    try { dcfg.setConfig('demo_date', hen); xoaNho(); assert(bt.batDauHenDenHan(hen) === 1, 'tới tuần hẹn: áp'); } finally { dcfg.setConfig('demo_date', cu); xoaNho(); }
    kiem(a, true);
  }));
  check('N262-3 · sửa Target 7.5 ở đầu hồ sơ (không qua Học tiếp): Kết luận + hàng Thi thật vẫn Đạt Target · MT chưa điểm + kỳ vọng cuối 7.5 · MT có điểm giữ 7', () => thu(() => {
    const a = emDat7();
    cycles.reviseTarget(QL, a.cy, { newTarget: 7.5, reason: 'N262' });
    xoaNho();
    kiem(a, false);
  }));
}
