/**
 * PHÉP KIỂM N239 (chủ SP 17/12, PR-29 — thiết kế `docs/superpowers/specs/2026-12-17-n239-so-mt-design.md` mục 5):
 *  A. Thứ tự MT: tuần hoàn thành MT(n) > MT(n−1) — CHẶN ở mọi đường đặt tuần (một chốt `giuThuTuMt` trong `recomputeCompletionWeek` + tạo MT);
 *     Quản trị vượt qua hộp xác nhận (ghi nhật ký), vai khác gửi xác nhận vẫn bị chặn; vắng dời MT1 → MT2 chưa điểm lịch tự động lùi theo;
 *     MT2 chốt tay → kỹ năng vắng về "Chưa xếp lịch" (không ghi đảo, không chặn ghi vắng — PTA [XM] 17/12).
 *  B. "Số lượng MT" (`learning_cycles.so_mt`): nhập HV 5 → tạo 5 MT đúng tuần, thứ tự tăng; trống ở lớp FT → lưu 0 + "Thiếu thông tin", vẫn có MT mặc định;
 *     sai → lỗi dòng; thiếu MT so với số này; tăng ở Sửa thông tin → máy xếp thêm; không tạo MT từ tuần ngày thi + lý do trong việc "Xếp lịch MT";
 *     máy dời theo mốc không làm đảo thứ tự với MT chốt tay.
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
  const at: any = await import('../fasttrack/attempts.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const { xoaNho, voiXacNhan, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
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

  check('N239-A6 · vắng (PTA chốt 18/12): MT2 chưa điểm lùi theo — tự động hay xếp tay; MT2 đã có điểm không lùi, vắng vẫn ghi, lộ trình lệch (chip), không về Chưa xếp lịch', () => thu(() => {
    const homNay = t.addDays(tuan(3).weekStart, 1);
    for (const nguon of [['manual', 'auto', 'auto'], ['manual', 'manual', 'manual']]) {
      const a = emMoi([3, 4, 9], nguon);
      abs.baoVang(QL, a.m[0], 'listening', null, homNay);
      const w1 = tuanXong(a.m[0])!, w2 = tuanXong(a.m[1])!;
      assert(w1 > tuan(3).weekStart && w2 > w1, `${nguon[1]}: MT2 phải lùi theo: MT1 ${w1}, MT2 ${w2}`);
      assert(tuanXong(a.m[2])! > w2, `${nguon[1]}: MT3 vẫn sau MT2`);
    }
    const b = emMoi([3, 4, 9], ['manual', 'manual', 'manual']);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, band, entered_at) VALUES (?, 'reading', 20, 40, 5.5, ?)`).run(b.m[1], homNay);
    const kq = abs.baoVang(QL, b.m[0], 'listening', null, homNay);
    const k = conn.prepare(`SELECT planned_period_id p, absence_move_count n FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`).get(b.m[0]) as any;
    assert(k.p !== null && k.n === 1, `vắng vẫn ghi, có tuần mới: ${JSON.stringify(k)} · ${JSON.stringify(kq)}`);
    assert(tuanXong(b.m[1]) === tuan(4).weekStart, 'MT2 có điểm không được dời');
    assert(tuanXong(b.m[0])! >= tuan(4).weekStart && d.lechThuTuMt(conn.prepare(`SELECT attempt_no no, (SELECT MAX(pr.week_start) FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id WHERE k.attempt_id = x.id AND k.required = 1) tuan
      FROM assessment_attempts x WHERE x.id IN (?, ?, ?) ORDER BY attempt_no`).all(...b.m)), 'lộ trình lệch thứ tự (chip)');
    assert(!conn.prepare(`SELECT 1 FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_unscheduled'`).get(b.m[0]), 'không về Chưa xếp lịch');
  }));

  check('N239-A7 · khôi phục kỹ năng đã huỷ (Head chọn tuần) vẫn chặn như xếp tay', () => thu(() => {
    const a = emMoi();
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1 WHERE attempt_id = ? AND skill = 'listening'`).run(a.m[0]);
    const r = loi(() => abs.restoreCancelledSkill(QL, a.m[0], 'listening', tuan(8).id));
    assert(r.status === 400 && /^MT1 phải trước MT2/.test(r.msg), JSON.stringify(r));
  }));
  check('N239-A8 · nhập điểm (PTA 18/12): kỹ năng chưa xếp tuần, máy dời về tuần này đứng trước MT1 → vẫn lưu điểm, lộ trình lệch (chip), không 400, không về Chưa xếp lịch', () => thu(() => {
    const a = emMoi([3, 6, 10]);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?`).run(a.m[1]);   // MT2 chưa xếp tuần
    xoaNho();
    const r = loi(() => at.saveScore(QL, a.m[1], 'listening', { band: 6 }, TODAY));
    assert(r.status === 0, `nhập điểm không được chặn: ${JSON.stringify(r)}`);
    const diem = conn.prepare(`SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`).get(a.m[1]) as any;
    assert(diem?.band === 6, `điểm phải lưu: ${JSON.stringify(diem)}`);
    assert(tuanXong(a.m[1]) === tuanNay && tuanXong(a.m[0]) === tuan(3).weekStart, `MT2 về tuần này, MT1 giữ: ${tuanXong(a.m[1])} · ${tuanXong(a.m[0])}`);
    assert(d.lechThuTuMt([{ no: 1, tuan: tuanXong(a.m[0]) }, { no: 2, tuan: tuanXong(a.m[1]) }]), 'lộ trình lệch thứ tự (chip)');
    assert(!conn.prepare(`SELECT 1 FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_unscheduled'`).get(a.m[1]), 'không về Chưa xếp lịch');
    /* Xếp tay vẫn chặn: Head dời MT1 sang sau MT3 → 400. */
    const r2 = loi(() => ss.setSkillWeek(QL, a.m[0], 'listening', tuan(11).id, { force: true }));
    assert(r2.status === 400, `xếp tay vẫn chặn: ${JSON.stringify(r2)}`);
  }));

  check('N239-C4 · Xếp hàng loạt: em đảo thứ tự MT ở hàng "loi" kèm câu chặn, em khác vẫn lưu', () => thu(() => {
    const ok = emMoi([2, 10, 14]), hong = emMoi([2, 6, 10]);
    const kq = kh.xepHangLoat(QL, { classId: LOP, attemptNo: 1, studentIds: [ok.sid, hong.sid], tuan: Object.fromEntries(KN.map((k) => [k, tuan(8).id])), force: true, xemTruoc: false });
    const dong = kq.dong.find((x: any) => x.studentId === hong.sid);
    assert(kq.daLuu === 1 && dong?.hanhDong === 'loi' && /MT1 phải trước MT2/.test(dong.loi ?? ''), JSON.stringify(kq));
    assert(tuanXong(ok.m[0]) === tuan(8).weekStart && tuanXong(hong.m[0]) === tuan(2).weekStart, 'em đúng lưu, em đảo giữ tuần cũ');
  }));

  check('N239-C5 · xem trước Xếp đợt (PTA 18/12): dời MT1 qua MT2 → dòng "chan" kèm đúng câu 400 lúc lưu (Head); Quản trị → "canh-bao" câu hỏi, "Vẫn xếp" (force) lưu không hỏi lần hai; trong khoảng → không báo', () => thu(() => {
    const a = emMoi();
    const ky = (n: number) => KN.map((skill) => ({ skill, periodId: tuan(n).id }));
    const head = kh.kiemDot(QL, { attemptId: a.m[0], kyNang: ky(8) });
    assert(head.bai.length === 4 && head.bai.every((b: any) => b.ghiChu === 'chan' && /^MT1 phải trước MT2 \(W\d [A-Z]{3}\)\. Dời MT2 trước/.test(b.cau ?? '')), `Head: ${JSON.stringify(head.bai)}`);
    const qt = kh.kiemDot(P.admin, { attemptId: a.m[0], kyNang: ky(8) });
    assert(qt.bai.every((b: any) => b.ghiChu === 'canh-bao' && /^MT2 sẽ đứng trước MT1 \(W\d [A-Z]{3}\) — vẫn lưu\?$/.test(b.cau ?? '')), `QT: ${JSON.stringify(qt.bai)}`);
    const ok = kh.kiemDot(QL, { attemptId: a.m[0], kyNang: ky(4) });
    assert(ok.bai.every((b: any) => b.ghiChu !== 'chan' && !/MT\d (phải|sẽ)/.test(b.cau ?? '')), `trong khoảng: ${JSON.stringify(ok.bai)}`);
    assert(tuanXong(a.m[0]) === tuan(2).weekStart, 'xem trước không ghi');
    /* Quản trị đã đồng ý cảnh báo ở xem trước ("Vẫn xếp vào tuần này" = `force`) → lưu không hỏi lại lần hai; không `force` → vẫn hộp 409. */
    const r = loi(() => chayTrongRequest('POST', () => kh.luuDot(P.admin, { attemptId: a.m[0], kyNang: ky(8) })));
    assert(r.status === 409 && /^MT2 sẽ đứng trước MT1/.test(r.msg), `QT không force: ${JSON.stringify(r)}`);
    chayTrongRequest('POST', () => kh.luuDot(P.admin, { attemptId: a.m[0], kyNang: ky(8), force: true }));
    assert(tuanXong(a.m[0]) === tuan(8).weekStart, 'QT force phải lưu');
    assert(conn.prepare(`SELECT 1 FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'vuot_thu_tu'`).get(a.m[0]), 'nhật ký vuot_thu_tu');
  }));

  check('N239-C6 · xem trước Xếp hàng loạt: em đảo thứ tự ở hàng "loi" kèm câu + bước tiếp, em khác "doi"; Quản trị → cảnh báo tại dòng, không lỗi; MT mới đứng trước MT có sẵn cũng báo', () => thu(() => {
    const ok = emMoi([2, 10, 14]), hong = emMoi([2, 6, 10]);
    const vao = { classId: LOP, attemptNo: 1, studentIds: [ok.sid, hong.sid], tuan: Object.fromEntries(KN.map((k) => [k, tuan(8).id])), xemTruoc: true };
    const kq = kh.xepHangLoat(QL, vao);
    const dong = (r: any, sid: number) => r.dong.find((x: any) => x.studentId === sid);
    assert(dong(kq, hong.sid)?.hanhDong === 'loi' && /^MT1 phải trước MT2 \(W\d [A-Z]{3}\)\. Dời MT2 trước/.test(dong(kq, hong.sid).loi ?? ''), `em đảo: ${JSON.stringify(dong(kq, hong.sid))}`);
    assert(dong(kq, ok.sid)?.hanhDong === 'doi', `em đúng: ${JSON.stringify(dong(kq, ok.sid))}`);
    const qt = kh.xepHangLoat(P.admin, vao);
    const h = dong(qt, hong.sid);
    assert(h?.hanhDong === 'doi' && h.bai.some((b: any) => b.ghiChu === 'canh-bao' && /^MT2 sẽ đứng trước MT1/.test(b.cau ?? '')), `QT: ${JSON.stringify(h)}`);
    /* MT mới (MT4) ở tuần trước MT3 → lỗi dòng ngay ở xem trước. */
    const moi = kh.xepHangLoat(QL, { ...vao, attemptNo: 4, studentIds: [hong.sid] });
    assert(dong(moi, hong.sid)?.hanhDong === 'loi' && /^MT4 phải sau MT3/.test(dong(moi, hong.sid).loi ?? ''), `MT mới: ${JSON.stringify(dong(moi, hong.sid))}`);
    assert(tuanXong(hong.m[0]) === tuan(2).weekStart, 'xem trước không ghi');
  }));

  // ---------------------------------------------------------------- B. Số lượng MT
  const sch: any = await import('../classes/schedule.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const moc: any = await import('../worklist/mocQuyChe.ts');
  const mtCua = (sid: number) => conn.prepare(`SELECT a.id, a.attempt_no no, pr.week_start w FROM assessment_attempts a LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
      WHERE a.student_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.attempt_no`).all(sid) as any[];
  const themHv = (row: any) => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `N239 B ${++dem}`, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01', ...row }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    xoaNho();
    return r.studentIds[0] as number;
  };

  check('N239-B1 · soMtCan / thieuMt: trống (NULL / 0) = mặc định lộ trình; có số thì so số đó; lộ trình không MT = 0', () => {
    assert(d.soMtCan(null, 3) === 3 && d.soMtCan(0, 3) === 3 && d.soMtCan(5, 3) === 5 && d.soMtCan(5, 0) === 0, 'soMtCan');
    assert(!d.thieuMt(3, 3) && d.thieuMt(3, 3, 5) && !d.thieuMt(5, 3, 5) && d.thieuMt(2, 3, 0), 'thieuMt theo so_mt');
  });

  check('N239-B2 · nhập HV lớp FT "Số lượng MT" 5 → so_mt 5, tạo đủ MT1..5 tuần học 6·12·16·20·24 (LT1), tuần tăng dần', () => thu(() => {
    const sid = themHv({ soMt: 5 });
    const cy = conn.prepare('SELECT so_mt FROM learning_cycles WHERE student_id = ?').get(sid) as any;
    assert(cy.so_mt === 5, `so_mt: ${JSON.stringify(cy)}`);
    const ds = mtCua(sid);
    assert(ds.map((x) => x.no).join() === '1,2,3,4,5', `số MT: ${JSON.stringify(ds)}`);
    const ky = [6, 12, 16, 20, 24].map((w) => t.addDays(tuanNay, 7 * (w - 1)));
    assert(ds.every((x, i) => String(x.w).slice(0, 10) === ky[i]), `tuần: ${ds.map((x) => x.w).join()} ≠ ${ky.join()}`);
  }));

  check('N239-B3 · nhập HV lớp FT để trống ô → lưu được (lưu ý, không lỗi), so_mt 0 (không gửi khoá = NULL), MT mặc định 3, "Thiếu thông tin: Số lượng MT"; 25 → lỗi dòng', () => thu(() => {
    const xem = intake.previewIntake(P.admin, { classId: LOP, rows: [{ fullName: 'N239 xem', target: 6.5, startWeek: tuanNay, soMt: '' }, { fullName: 'N239 xem 2', target: 6.5, startWeek: tuanNay, soMt: 25 }] });
    const vd = xem.issues.filter((i: any) => i.field === 'soMt');
    assert(vd.some((i: any) => i.row === 1 && i.muc === 'luu_y' && /Thiếu thông tin/.test(i.message)), `trống = lưu ý: ${JSON.stringify(vd)}`);
    assert(vd.some((i: any) => i.row === 2 && i.muc === 'loi' && /1–20/.test(i.message)), `25 = lỗi: ${JSON.stringify(vd)}`);
    const sid = themHv({ soMt: '' });   // web luôn gửi ô — trống
    const cy = conn.prepare('SELECT * FROM learning_cycles WHERE student_id = ?').get(sid) as any;
    const khongKhoa = conn.prepare('SELECT so_mt FROM learning_cycles WHERE student_id = ?').get(themHv({})) as any;
    assert(khongKhoa.so_mt === null, `không gửi khoá (seed, script) = mặc định NULL: ${khongKhoa.so_mt}`);
    assert(cy.so_mt === 0 && mtCua(sid).length === 3, `so_mt ${cy.so_mt}, MT ${mtCua(sid).length}`);
    const thieu = sch.missingForStudent({ cycle: cy, student: { dob: '2010-01-01', email: 'a@b.vn' }, isFastTrack: true }).map((m: any) => m.label);
    assert(thieu.join() === 'Số lượng MT', `thiếu: ${thieu.join()}`);
    assert(!sch.missingForStudent({ cycle: { ...cy, so_mt: null }, student: { dob: '2010-01-01', email: 'a@b.vn' }, isFastTrack: true }).length, 'NULL (mặc định) không thiếu');
  }));

  check('N239-B4 · Sửa thông tin: Số lượng MT 0 → 5 → máy xếp thêm MT4, MT5 sau MT3, hết thiếu thông tin; 30 → 400', () => thu(() => {
    const sid = themHv({});
    const cyId = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ?').get(sid) as any).id;
    const r = loi(() => cyc.updateCycle(QL, cyId, { soMt: 30 }));
    assert(r.status === 400 && /1–20/.test(r.msg), JSON.stringify(r));
    cyc.updateCycle(QL, cyId, { soMt: 5 });
    const ds = mtCua(sid);
    assert(ds.length === 5 && ds.every((x, i) => i === 0 || String(x.w) > String(ds[i - 1].w)), `MT sau khi tăng: ${JSON.stringify(ds)}`);
    assert((conn.prepare('SELECT so_mt FROM learning_cycles WHERE id = ?').get(cyId) as any).so_mt === 5, 'so_mt');
  }));

  check('N239-B5 · ngày thi: không tạo MT từ tuần ngày thi trở đi; việc "Xếp lịch MT" ghi "MTn không còn tuần trước ngày thi dd/mm"', () => thu(() => {
    const ngayThi = t.addDays(tuanNay, 7 * 17 + 2);   // tuần học 18: trước MT4 (tuần 20)
    const sid = themHv({ soMt: 5, examDate: ngayThi });
    assert((conn.prepare('SELECT exam_date FROM learning_cycles WHERE student_id = ?').get(sid) as any).exam_date === ngayThi, 'ngày thi');
    assert(mtCua(sid).length === 3, `MT4/5 rơi sau ngày thi không được tạo: ${JSON.stringify(mtCua(sid))}`);
    const v = moc.viecMoc({ moc_quy_che: 'until_next_mt', attempt_no: 3, full_name: 'X', ngay_thi: ngayThi, tuan_mt_cuoi: t.addDays(tuanNay, 7 * 16) });   // MT cuối ngay tuần trước tuần thi
    assert(v.reason === `MT4 không còn tuần trước ngày thi ${ngayThi.slice(8, 10)}/${ngayThi.slice(5, 7)}/${ngayThi.slice(2, 4)} — xếp tay sớm hơn hoặc giảm Số lượng MT`, v.reason);
    const v2 = moc.viecMoc({ moc_quy_che: 'until_next_mt', attempt_no: 3, full_name: 'X', ngay_thi: t.addDays(tuanNay, 7 * 30), tuan_mt_cuoi: t.addDays(tuanNay, 7 * 15) });
    assert(/chưa có lịch/.test(v2.reason), 'còn tuần → câu cũ');
  }));

  check('N239-B6 · đổi tuần bắt đầu (theoMoc): MT1 tự động không dời qua MT2 chốt tay — giữ tuần cũ, thứ tự không đảo', () => thu(() => {
    const a = emMoi([5, 6, 15], ['auto', 'manual', 'auto']);
    conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(tuan(3).id, a.cy);
    xoaNho();
    sch.apLichMacDinh(a.cy, QL.userId, { theoMoc: true });
    const w1 = tuanXong(a.m[0])!, w2 = tuanXong(a.m[1])!, w3 = tuanXong(a.m[2])!;
    assert(w1 < w2 && w2 < w3, `thứ tự: MT1 ${w1} · MT2 ${w2} · MT3 ${w3}`);
    assert(w2 === tuan(6).weekStart, 'MT2 chốt tay đứng yên');
  }));

  check('N239-B7 · Lộ trình mới "đi thẳng" (hoàn tác chính xác không được, em đã ở lộ trình mới): Số lượng MT 5 vẫn áp vào lộ trình mới, máy xếp đủ MT1..5 tăng dần', () => thu(() => {
    const sid = themHv({});
    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ?').get(sid) as any).id;
    conn.prepare('UPDATE learning_cycles SET target_score = 7, khong_cam_ket = 0 WHERE id = ?').run(cy);
    thiThat.datKetQuaThiThat(QL, cy, { ngayThi: TODAY, l: 6, r: 6, w: 6, s: 6 });
    xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'lo_trinh_moi' });
    const moi = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(sid) as any).id;
    assert(moi !== cy, 'tiền đề lộ trình mới');
    conn.prepare(`UPDATE assessment_attempts SET status = 'done' WHERE id = (SELECT id FROM assessment_attempts WHERE cycle_id = ? ORDER BY attempt_no LIMIT 1)`).run(moi);   // hoàn tác chính xác vướng
    xoaNho();
    const r = bt.chonBuocTiep(QL, cy, { chon: 'lo_trinh_moi', soMt: 5 });
    const g = JSON.parse((conn.prepare('SELECT buoc_tiep_json j FROM learning_cycles WHERE id = ?').get(cy) as any).j);
    assert(r.chon === 'lo_trinh_moi' && g.diThang, `phải đi thẳng: ${JSON.stringify({ chon: r.chon, diThang: g.diThang })}`);
    assert((conn.prepare('SELECT so_mt FROM learning_cycles WHERE id = ?').get(moi) as any).so_mt === 5, 'so_mt lộ trình mới');
    const ds = conn.prepare(`SELECT a.attempt_no no, pr.week_start w FROM assessment_attempts a LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.attempt_no`).all(moi) as any[];
    assert(ds.length === 5, `đủ 5 MT: ${JSON.stringify(ds)}`);
  }));
}
