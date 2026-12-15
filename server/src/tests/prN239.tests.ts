/**
 * PHÉP KIỂM N239 (chủ SP 17/12, PR-29 — thiết kế `docs/superpowers/specs/2026-12-17-n239-so-mt-design.md` mục 5):
 *  A. Thứ tự MT: tuần hoàn thành MT(n) > MT(n−1) — CHẶN ở mọi đường đặt tuần (một chốt `giuThuTuMt` trong `recomputeCompletionWeek` + tạo MT);
 *     Quản trị vượt qua hộp xác nhận (ghi nhật ký), vai khác gửi xác nhận vẫn bị chặn; vắng dời MT1 → MT2 chưa điểm lịch tự động lùi theo;
 *     MT2 chốt tay → kỹ năng vắng về "Chưa xếp lịch" (không ghi đảo, không chặn ghi vắng — PTA [XM] 17/12).
 * Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN239Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const abs: any = await import('../fasttrack/absence.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN239 · thứ tự MT chặn · Số lượng MT');

  const QL = P.mbManager;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  const tuan = (n: number) => week.ensurePeriod(t.addDays(tuanNay, 7 * n));
  const KN = ['listening', 'reading', 'writing', 'speaking'];
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loi = (fn: () => unknown): { status: number; msg: string } => {
    try { fn(); return { status: 0, msg: '' }; } catch (e: any) { return { status: e?.status ?? -1, msg: String(e?.message ?? e) }; }
  };
  let dem = 0;
  /** Em mới ở MB FT 101: MT1..3 ở tuần `ws`, chưa điểm; `nguon` = plan_source của từng MT (mặc định 'manual'). */
  const emMoi = (ws: number[] = [2, 6, 10], nguon: string[] = ['manual', 'manual', 'manual']) => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `N239 HV ${++dem}`, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const ds = conn.prepare(`SELECT id, cycle_id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no`).all(sid) as any[];
    ws.forEach((w, i) => {
      ss.ensureSkillRows(ds[i].id);
      conn.prepare(`UPDATE assessment_attempts SET planned_period_id = ?, plan_source = ? WHERE id = ?`).run(tuan(w).id, nguon[i], ds[i].id);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = ? WHERE attempt_id = ?`).run(tuan(w).id, nguon[i], ds[i].id);
    });
    xoaNho();
    return { sid, cy: ds[0].cycle_id as number, m: ds.map((x) => x.id as number) };
  };
  const tuanXong = (id: number) => (conn.prepare(`SELECT MAX(pr.week_start) w FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
      WHERE k.attempt_id = ? AND k.required = 1 AND k.sit_status != 'cancelled'`).get(id) as any).w as string | null;

  // ---------------------------------------------------------------- A. hàm thuần
  check('N239-A1 · viPhamThuTuMt / lechThuTuMt: so tuần hoàn thành; MT chưa tuần bỏ qua; cùng tuần = vi phạm', () => {
    const ds = [{ id: 1, no: 1, tuan: '2026-10-05' }, { id: 2, no: 2, tuan: '2026-11-02' }, { id: 3, no: 3, tuan: null }];
    let v = d.viPhamThuTuMt(ds, { no: 2, tuan: '2026-10-05' });
    assert(v.truoc?.no === 1 && v.sau.length === 0, `MT2 cùng tuần MT1: ${JSON.stringify(v)}`);
    v = d.viPhamThuTuMt(ds, { no: 1, tuan: '2026-11-09' });
    assert(!v.truoc && v.sau.map((x: any) => x.no).join() === '2', `MT1 sau MT2: ${JSON.stringify(v)}`);
    v = d.viPhamThuTuMt(ds, { no: 4, tuan: '2026-11-09' });
    assert(!v.truoc && !v.sau.length, 'MT4 sau mọi MT có tuần (MT3 chưa tuần không tính)');
    assert(d.lechThuTuMt([{ no: 1, tuan: '2026-10-05' }, { no: 2, tuan: '2026-09-28' }]) && d.lechThuTuMt([{ no: 1, tuan: '2026-10-05' }, { no: 2, tuan: '2026-10-05' }]), 'lệch / cùng tuần');
    assert(!d.lechThuTuMt([{ no: 1, tuan: '2026-10-05' }, { no: 2, tuan: null }, { no: 3, tuan: '2026-10-19' }]), 'đúng thứ tự (bỏ MT chưa tuần)');
  });

  // ---------------------------------------------------------------- A. chặn ở máy chủ
  check('N239-A2 · Head dời MT1 sang sau MT2 (setSkillWeek) → 400 câu tại chỗ, không ghi; gửi xác nhận vẫn 400; dời trong khoảng → được', () => thu(() => {
    const a = emMoi();
    const r = loi(() => ss.setSkillWeek(QL, a.m[0], 'listening', tuan(7).id, { force: true }));
    assert(r.status === 400 && /^MT1 phải trước MT2 \(W\d [A-Z]{3}\)\. Dời MT2 trước hoặc chọn tuần trước W\d [A-Z]{3}\.$/.test(r.msg), `câu chặn: ${JSON.stringify(r)}`);
    assert(tuanXong(a.m[0]) === tuan(2).weekStart, 'bị chặn mà vẫn ghi');
    const r2 = loi(() => voiXacNhan(() => ss.setSkillWeek(QL, a.m[0], 'listening', tuan(8).id, { force: true })));
    assert(r2.status === 400 && /^MT1 phải trước MT2/.test(r2.msg), `Head gửi xác nhận vẫn phải chặn: ${JSON.stringify(r2)}`);
    ss.setSkillWeek(QL, a.m[0], 'listening', tuan(4).id, { force: true });
    assert(tuanXong(a.m[0]) === tuan(4).weekStart, 'dời trong khoảng phải được');
  }));

  check('N239-A3 · Kế hoạch Test luuDot MT3 về trước MT2 → 400 "MT3 phải sau MT2"', () => thu(() => {
    const a = emMoi();
    const r = loi(() => kh.luuDot(QL, { attemptId: a.m[2], kyNang: KN.map((skill) => ({ skill, periodId: tuan(5).id })), force: true }));
    assert(r.status === 400 && /MT3 phải sau MT2 \(W\d [A-Z]{3}\)/.test(r.msg), JSON.stringify(r));
  }));

  check('N239-A4 · Quản trị: chưa xác nhận → 409 "MT1 sẽ đứng trước…" kiểu nêu đúng MT; xác nhận → lưu + nhật ký "vuot_thu_tu"', () => thu(() => {
    const a = emMoi();
    const r = loi(() => ss.setSkillWeek(P.admin, a.m[1], 'listening', tuan(1).id, { force: true }));
    assert(r.status === 0, `MT2 chỉ dời một kỹ năng: tuần hoàn thành vẫn W+6, không vi phạm: ${JSON.stringify(r)}`);
    const r2 = loi(() => ss.setSkillWeek(P.admin, a.m[0], 'listening', tuan(8).id, { force: true }));
    assert(r2.status === 409 && /^MT2 sẽ đứng trước MT1 \(W\d [A-Z]{3}\) — vẫn lưu\?$/.test(r2.msg), `QT phải được hỏi: ${JSON.stringify(r2)}`);
    voiXacNhan(() => ss.setSkillWeek(P.admin, a.m[0], 'listening', tuan(8).id, { force: true }));
    assert(tuanXong(a.m[0]) === tuan(8).weekStart, 'QT xác nhận mà không lưu');
    const log = conn.prepare(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'vuot_thu_tu'`).get(a.m[0]) as any;
    assert(/Vượt thứ tự MT — Quản trị xác nhận \(MT2 trước MT1\)/.test(log?.reason ?? ''), `nhật ký: ${JSON.stringify(log)}`);
  }));

  check('N239-A5 · tạo MT (xepMoi) ở tuần trước MT có sẵn → chặn; tạo sau → được', () => thu(() => {
    const a = emMoi();
    const w = (n: number) => Object.fromEntries(KN.map((k) => [k, tuan(n).id]));
    const r = loi(() => kh.xepMoi(QL, { studentId: a.sid, attemptNo: 4, tuan: w(8), force: true }));
    assert(r.status === 400 && /MT4 phải sau MT3/.test(r.msg), JSON.stringify(r));
    assert(kh.xepMoi(QL, { studentId: a.sid, attemptNo: 4, tuan: w(12), force: true })?.id, 'MT4 sau MT3 phải tạo được');
  }));

  check('N239-A6 · vắng dời MT1 vào tuần MT2 lịch tự động chưa điểm → MT2 lùi theo, thứ tự giữ; MT2 chốt tay → kỹ năng về Chưa xếp lịch', () => thu(() => {
    const a = emMoi([3, 4, 9], ['manual', 'auto', 'auto']);
    const homNay = t.addDays(tuan(3).weekStart, 1);
    abs.baoVang(QL, a.m[0], 'listening', null, homNay);
    const w1 = tuanXong(a.m[0])!, w2 = tuanXong(a.m[1])!;
    assert(w1 > tuan(3).weekStart && w2 > w1, `MT2 phải lùi theo: MT1 ${w1}, MT2 ${w2}`);
    assert(tuanXong(a.m[2])! > w2, 'MT3 vẫn sau MT2');
    const b = emMoi([3, 4, 9], ['manual', 'manual', 'manual']);
    const kq = abs.baoVang(QL, b.m[0], 'listening', null, homNay);
    const k = conn.prepare(`SELECT planned_period_id p, absence_move_count n FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`).get(b.m[0]) as any;
    assert(k.p === null && k.n === 1, `MT2 chốt tay: L về Chưa xếp lịch (giữ lần vắng): ${JSON.stringify(k)} · ${JSON.stringify(kq)}`);
    assert(tuanXong(b.m[1]) === tuan(4).weekStart, 'MT2 chốt tay không được dời');
  }));
}
