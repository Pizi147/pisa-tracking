/**
 * PR-12 (rà toàn web 16/12) · đổi mốc / lịch Test: dời đúng, đủ bài.
 *  DM-1 `doiMocDatLaiVang` (K5-05): đổi mốc Progress → ô "-" của bài dời theo đặt lại (N38: dời = reset), lần vắng về 0, ô không còn "-".
 *  DM-2 dấu "-" cũ muộn hơn tuần môn không hiện "-" / "dời"; dấu sớm hơn (dời thật) vẫn hiện.
 *  DM-3 `doiMocSinhBaiThieu` (B5-01): Progress từ tuần đã qua sang tuần tới → HV chỉ có Final có thêm bài Progress.
 *  DM-4 `keHoachTestDotDangChay` (K5-12): hàng lớp FT lấy đợt chứa tuần hiện tại — lượt cũ chưa chấm không "đang làm bài".
 *  DM-5 (B5-08): BPXL xếp lại kỹ năng vắng → tin chuông vắng bớt HV (hết HV → xoá).
 *  DM-6 (A7): lớp FT đổi khai giảng → HV bắt đầu từ tuần cũ, chưa có điểm, dời Tuần bắt đầu + lịch MT; HV có điểm giữ; trả `hvDoiMt`.
 *  DM-7 (B5-07): đổi Tuần bắt đầu có Hoàn tác (`dao`) — đảo về như cũ; lần hai 409; người không sửa được 403; trần câu.
 *  DM-8 (B5-06): `soBaiTheoMoc` đếm bài chưa điểm ở đúng tuần mốc.
 *  DM-9 (K5-13): hộp kỹ năng luôn xin Hoàn tác — dời một kỹ năng có `dao`, Hoàn tác về như cũ; đo câu có / không chụp.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDoiMocTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId, TODAY, addDays } = t as any;
  const schedule: any = await import('../classes/schedule.ts');
  const regular: any = await import('../normal/regular.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const htl: any = await import('../keHoach/hoanTacLich.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, soDongSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  console.log('\nPR-12 · đổi mốc / lịch Test: dời = reset vắng, đủ bài, đợt đang chạy, tin vắng, khai giảng FT, Hoàn tác Tuần bắt đầu');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); skillSch.clearScoringModeCache(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); skillSch.clearScoringModeCache(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e.status ?? 500; } };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const today = demoToday();
  const T2 = week.mondayOf(today) as string;
  const W = (n: number) => addDays(T2, 7 * n);
  const pid = (ws: string) => week.ensurePeriod(ws).id as number;
  let dem = 0;

  /* ------------------------------------------------------------ lớp thường (MB FOU 12) */
  const LOP = classId('MB FOU 12');
  const datMoc = () => { schedule.setClassProgress(P.mbManager, LOP, { progressWeek: 3, finalWeek: 6 }); xoaNho(); return schedule.classProgress(LOP); };
  /** Em mới vào lớp thường, bài ở tuần mốc hiện tại (`kinds`). */
  const emThuong = (kinds: Array<'progress' | 'final'> = ['progress', 'final']) => {
    const tag = `DM${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-${tag}`, `Học viên ${tag}`, `hoc vien ${tag.toLowerCase()}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, LOP, '2026-01-01', now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-01-01', 'active', ?)`)
      .run(sid, now).lastInsertRowid);
    const cp = schedule.classProgress(LOP);
    const ids: Record<string, number> = {};
    kinds.forEach((kind, i) => {
      const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,?,?,?,?, 'planned', ?)`)
        .run(cy, sid, i + 1, kind, LOP, pid(kind === 'progress' ? cp.progressWeekStart : cp.finalWeekStart), now).lastInsertRowid);
      skillSch.ensureSkillRows(aid);
      ids[kind] = aid;
    });
    return { sid, cy, ...ids } as { sid: number; cy: number; progress: number; final: number };
  };
  const datDau = (aid: number, skill: string, ws: string, cu = 0) => {
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_settled_at, no_show_cu) VALUES (?,?,?,?,?,?,?)`)
      .run(aid, skill, pid(ws), P.admin.userId, `${ws}T03:00:00Z`, `${ws}T03:00:00Z`, cu);
  };
  const tuanKn = (aid: number, skill: string) => one(`SELECT p.week_start w, k.absence_move_count n FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill = ?`, aid, skill);
  const oSheet = (aid: number, skill: string) => {
    xoaNho();
    const dong = (regular.regularSheet(P.mbManager, LOP).rows as any[]).find((r) => r.attemptId === aid);
    return dong?.skillSchedule.find((s: any) => s.skill === skill);
  };

  check('DM-1 · doiMocDatLaiVang: đổi mốc Progress → dấu "-" của kỹ năng dời theo bỏ, lần vắng về 0, ô không "-" (N38 dời = reset)', () => thu(() => {
    const cp = datMoc();
    const e = emThuong();
    datDau(e.progress, 'listening', cp.progressWeekStart, 1);   // Không dự thi ở đúng tuần mốc (ca lớp 86)
    conn.prepare(`UPDATE attempt_skills SET absence_move_count = 1 WHERE attempt_id = ? AND skill = 'listening'`).run(e.progress);
    assert(oSheet(e.progress, 'listening')?.noShow === true, 'tiền đề: ô có "-"');
    schedule.setClassProgress(P.mbManager, LOP, { progressWeek: cp.progressWeek - 1 });
    xoaNho();
    const moi = schedule.classProgress(LOP).progressWeekStart;
    const kn = tuanKn(e.progress, 'listening');
    assert(kn.w === moi && kn.n === 0, `kỹ năng dời theo mốc + lần vắng về 0: ${JSON.stringify(kn)} / ${moi}`);
    assert(one(`SELECT no_show_period_id x FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, e.progress).x === null, 'dấu "-" bỏ');
    const o = oSheet(e.progress, 'listening');
    assert(o.noShow === false && o.movedFrom === null && o.khongDuThi === false, `ô sạch: ${JSON.stringify(o)}`);
  }));

  check('DM-2 · dấu "-" cũ muộn hơn tuần môn: không "-", không "dời"; dấu sớm hơn (dời thật) vẫn "-" + dời từ tuần dấu', () => thu(() => {
    const cp = datMoc();
    const e = emThuong();
    datDau(e.progress, 'listening', addDays(cp.progressWeekStart, 7));   // dữ liệu trước PR: dấu ở tuần sau tuần môn
    const cu = oSheet(e.progress, 'listening');
    assert(cu.noShow === false && cu.movedFrom === null && cu.goDau === false, `dấu cũ không hiện: ${JSON.stringify(cu)}`);
    assert(cu.overdue === oSheet(e.progress, 'writing')?.overdue, 'ô dấu cũ = ô chờ chấm thường (quá hạn như ô cùng tuần không dấu)');
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'reading'`).run(pid(addDays(cp.progressWeekStart, 7)), e.progress);
    datDau(e.progress, 'reading', cp.progressWeekStart);
    const that = oSheet(e.progress, 'reading');
    assert(that.noShow === true && that.movedFromStart === cp.progressWeekStart, `dời thật vẫn hiện: ${JSON.stringify(that)}`);
  }));

  check('DM-3 · doiMocSinhBaiThieu: HV chỉ có Final, dời khai giảng để Progress sang tuần tới → có bài Progress ở mốc mới (không trùng)', () => thu(() => {
    datMoc();
    const e = emThuong(['final']);
    schedule.setClassProgress(P.mbManager, LOP, { startPeriodId: pid(W(-1)) });   // tuần học 3 = W(+1)
    xoaNho();
    const cp = schedule.classProgress(LOP);
    assert(cp.progressWeekStart === W(1), `tiền đề mốc Progress tuần tới: ${cp.progressWeekStart}`);
    const p = all(`SELECT a.id, rp.week_start w FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.cycle_id = ? AND a.kind = 'progress' AND a.status != 'cancelled'`, e.cy);
    assert(p.length === 1 && p[0].w === W(1), `có đúng một bài Progress tuần tới: ${JSON.stringify(p)}`);
    schedule.setClassProgress(P.mbManager, LOP, { finalWeek: 7 });
    xoaNho();
    assert(one(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND kind = 'progress'`, e.cy).n === 1, 'đổi mốc lần nữa không tạo trùng');
  }));

  check('DM-8 · soBaiTheoMoc: đếm bài chưa điểm ở đúng tuần mốc; có điểm thì không đếm', () => thu(() => {
    const cp = datMoc();
    const n0 = schedule.soBaiTheoMoc(LOP, cp);
    const [a] = [emThuong(), emThuong()];
    const n1 = schedule.soBaiTheoMoc(LOP, cp);
    assert(n1.progress === n0.progress + 2 && n1.final === n0.final + 2, `${JSON.stringify(n0)} → ${JSON.stringify(n1)}`);
    regular.saveRegularScore(P.admin, a.progress, 'listening', { score: 15, total: 20 });
    assert(schedule.soBaiTheoMoc(LOP, cp).progress === n0.progress + 1, 'bài có điểm không dời → không đếm');
  }));

  /* ------------------------------------------------------------ Fast Track */
  const FT101 = classId('MB FT 101');

  check('DM-4 · keHoachTestDotDangChay: lượt cũ chưa chấm (tuần đã qua) không "đang làm bài"; đợt chứa tuần này thì có', () => thu(() => {
    const luot = all(
      `SELECT a.id, a.attempt_no FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
        WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' ORDER BY a.attempt_no DESC, a.id`, FT101);
    assert(luot.length >= 1, `tiền đề: lớp có lượt kế hoạch (${luot.length})`);
    const datTuan = (aid: number, ws: string) => {
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND sit_status != 'cancelled'`).run(pid(ws), aid);
      conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(pid(ws), aid);
    };
    for (const l of luot) datTuan(l.id, W(-3));
    const hang = () => { xoaNho(); return (kh.danhSachLop(P.mbManager, { branchId: MB }).lop as any[]).find((l) => l.id === FT101); };
    const h0 = hang();
    assert(!/đang làm bài/.test(h0.dotChay ?? '') && !/đang làm bài/.test(h0.tomTat ?? ''), `lượt tuần đã qua không đang làm: ${h0.dotChay} · ${h0.tomTat}`);
    datTuan(luot[0].id, T2);   // lượt số cao nhất ở tuần này
    const h1 = hang();
    assert(h1.dotChay === `MT${luot[0].attempt_no} đang làm bài` && h1.tomTat.startsWith(`MT${luot[0].attempt_no} đang làm bài`), `${h1.dotChay} · ${h1.tomTat}`);
  }));

  check('DM-5 · B5-08: BPXL xếp lại kỹ năng vắng → tin chuông vắng bớt HV, hết HV → xoá', () => thu(() => {
    const bp = accounts.createAccount(P.admin, { email: `pr12.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-pr12', fullName: 'Thử BPXL PR12',
      roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId as number;
    conn.prepare('INSERT OR REPLACE INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?, ?, ?)').run(FT101, bp, '2026-01-01');
    const em = all(
      `SELECT a.id, k.skill FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id JOIN report_periods rp ON rp.id = k.planned_period_id
        WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND k.required = 1 AND k.sit_status = 'scheduled'
          AND rp.week_start = ? AND k.skill IN ('listening', 'reading') GROUP BY a.student_id ORDER BY a.id`, FT101, T2);
    assert(em.length >= 2, `tiền đề: 2 HV chờ thi tuần này (${em.length})`);
    absence.baoVang(P.mbManager, em[0].id, em[0].skill, null, today);
    absence.baoVang(P.mbManager, em[1].id, em[1].skill, null, today);
    const tin = () => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'vang_lop'`, bp);
    assert(tin().length === 1 && /^2 HV vắng/.test(tin()[0].title), `tiền đề tin: ${JSON.stringify(tin())}`);
    const xep = (e: any) => {
      const k = one('SELECT planned_period_id p FROM attempt_skills WHERE attempt_id = ? AND skill = ?', e.id, e.skill);
      skillSch.setSkillWeek(P.mbManager, e.id, e.skill, k.p, { reason: 'Xếp lại thử', force: true });   // N38 L5: Dời đúng tuần đang có = xếp lại từ đầu
      xoaNho();
    };
    xep(em[1]);
    assert(tin().length === 1 && /^1 HV vắng/.test(tin()[0].title), `bớt HV: ${JSON.stringify(tin())}`);
    xep(em[0]);
    assert(tin().length === 0, 'hết HV → xoá tin');
  }));

  /** Lớp FT mới khai giảng `W(1)` + HV vào từ khai giảng (lịch MT mặc định tự tạo). */
  const lopFt = (n: number) => {
    const lop = intake.createClass(P.admin, { code: `MB FT PR12-${++dem}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: W(1), startPeriodId: pid(W(1)) }).id as number;
    const r = intake.commitIntake(P.admin, { classId: lop, rows: Array.from({ length: n }, (_, i) => ({ fullName: `PR12 HV ${dem}-${i}`, target: 6.5, startWeek: W(1), email: emailThu(), dob: '2010-01-01' })) });
    assert(r.added === n, JSON.stringify(r.failed));
    xoaNho();
    return { lop, cys: (r.studentIds as number[]).map((sid) => one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number) };
  };
  const lichMt = (cy: number) => all(
    `SELECT a.attempt_no no, p.week_start tuan FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'planned' ORDER BY a.attempt_no`, cy);
  const batDau = (cy: number) => one('SELECT p.week_start w FROM learning_cycles c JOIN report_periods p ON p.id = c.start_period_id WHERE c.id = ?', cy).w as string;

  check('DM-6 · A7: lớp FT đổi khai giảng → HV từ khai giảng cũ chưa điểm dời Tuần bắt đầu + MT; HV có điểm giữ; hvDoiMt đúng', () => thu(() => {
    const { lop, cys: [a, b] } = lopFt(2);
    const truoc = lichMt(a);
    assert(truoc.length >= 1, 'tiền đề: có lịch MT');
    const mt1b = one(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' ORDER BY attempt_no LIMIT 1`, b).id;
    conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)').run(mt1b, 'listening', 6, today);
    const r = schedule.setClassProgress(P.admin, lop, { startPeriodId: pid(W(3)), doiMt: true });
    xoaNho();
    assert(r.hvDoiMt === 1, `hvDoiMt ${r.hvDoiMt}`);
    assert(batDau(a) === W(3) && batDau(b) === W(1), `Tuần bắt đầu: ${batDau(a)} / ${batDau(b)}`);
    const sau = lichMt(a);
    assert(sau.every((x, i) => x.tuan === addDays(truoc[i].tuan, 14)), `MT dời 2 tuần: ${JSON.stringify(truoc)} → ${JSON.stringify(sau)}`);
  }));

  check(`DM-7 · B5-07: đổi Tuần bắt đầu có Hoàn tác — đảo về như cũ, lần hai 409, người không sửa được 403; trần ≤ ${TRAN_GHI_LO.doiTuanBatDauHoanTac} / ${TRAN_GHI_LO.hoanTacTuanBatDau}`, () => thu(() => {
    const { cys: [a] } = lopFt(1);
    const truoc = lichMt(a);
    assert(!('dao' in cycles.updateCycleCoHoanTac(P.admin, a, { note: 'không đổi tuần' })), 'lần lưu không gửi Tuần bắt đầu: không chụp');
    xoaNho(); let s0 = soCauSql(), d0 = soDongSql();
    const r = cycles.updateCycleCoHoanTac(P.admin, a, { startWeek: W(4), doiMt: true });
    const n = soCauSql() - s0, dong = soDongSql() - d0;
    assert(r.dao > 0 && batDau(a) === W(4) && lichMt(a)[0].tuan !== truoc[0].tuan, `đổi: dao ${r.dao}, ${batDau(a)}`);
    assert(ma(() => cycles.hoanTacTuanBatDau(P.normalSubjectTeacher, a, r.dao)) === 403, 'GV không sửa được → 403');
    xoaNho(); s0 = soCauSql(); d0 = soDongSql();
    cycles.hoanTacTuanBatDau(P.admin, a, r.dao);
    const h = soCauSql() - s0, dongH = soDongSql() - d0;
    xoaNho();
    assert(batDau(a) === W(1) && JSON.stringify(lichMt(a)) === JSON.stringify(truoc), `về như cũ: ${batDau(a)} ${JSON.stringify(lichMt(a))}`);
    assert(ma(() => cycles.hoanTacTuanBatDau(P.admin, a, r.dao)) === 409, 'Hoàn tác hai lần → 409');
    console.log(`    (đo: đổi Tuần bắt đầu ${n} câu ${dong} dòng · Hoàn tác ${h} câu ${dongH} dòng)`);
    assert(n <= TRAN_GHI_LO.doiTuanBatDauHoanTac && h <= TRAN_GHI_LO.hoanTacTuanBatDau, `${n} / ${h}`);
  }));

  check(`DM-9 · K5-13: dời một kỹ năng MT ở hộp kỹ năng có Hoàn tác (\`dao\`) → Hoàn tác về như cũ; trần ≤ ${TRAN_GHI_LO.dotCoHoanTac}`, () => thu(() => {
    const { cys: [a, b] } = lopFt(2);
    const mt1 = (cy: number) => one(`SELECT a.id, k.planned_period_id p FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening'
                                      WHERE a.cycle_id = ? AND a.kind = 'mock' ORDER BY a.attempt_no LIMIT 1`, cy);
    const doi = (cy: number, chup: boolean) => {
      const m = mt1(cy), sau = pid(addDays(week.periodById(m.p).weekStart, 7));
      xoaNho(); const s0 = soCauSql();
      const kq = htl.emCoHoanTac(P.mbManager, chup || undefined, { attemptId: m.id },
        () => kh.luuDot(P.mbManager, { attemptId: m.id, kyNang: [{ skill: 'listening', periodId: sau }], force: true, reason: 'Dời thử' }));
      return { kq, n: soCauSql() - s0, m };
    };
    const khong = doi(b, false), co = doi(a, true);
    console.log(`    (đo: dời một kỹ năng ${khong.n} câu không chụp · ${co.n} câu có chụp)`);
    assert(!khong.kq.dao && co.kq.dao > 0 && mt1(a).p !== co.m.p, `dao ${co.kq.dao}`);
    assert(co.n <= TRAN_GHI_LO.dotCoHoanTac, `${co.n} > ${TRAN_GHI_LO.dotCoHoanTac}`);
    htl.hoanTacXep(P.mbManager, co.kq.dao);
    xoaNho();
    assert(mt1(a).p === co.m.p, 'Hoàn tác về tuần cũ');
  }));
}
