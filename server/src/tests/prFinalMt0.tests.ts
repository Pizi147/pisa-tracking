/**
 * PHÉP KIỂM đợt Final + MT0 (N335, N340 — kế hoạch 2026-12-22-final-mt0-tuan-11): lớp có Final từ tuần 04/01/2027 → Final xong, tuần sau mới MT0 +
 * bổ trợ, tuần kế vào FT; lớp Final trước mốc giữ cách cũ. Mỗi phép chạy trong một giao dịch rồi ROLLBACK, ngày thử đặt bằng `demo_date`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrFinalMt0Tests(t: YThucTestKit) {
  const { check, assert, conn, P, addDays } = t;
  console.log('\nFinal + MT0 (N335, N340)');
  const d: any = await import('../../../shared/domain/index.ts');
  const week: any = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const schedule: any = await import('../classes/schedule.ts');
  const loTrinh: any = await import('../classes/loTrinhTiep.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const cfg: any = await import('../demoConfig.ts');
  const mig: any = await import('../migrate/prFinalMt0.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  /** Ngày thử `nay`, chạy `fn` trong giao dịch rồi bỏ hết. */
  const thu = <T>(nay: string, fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { cfg.setConfig('demo_date', nay); xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };

  const tuanFinal = (k: string): number => regular.allProgrammes().get(k).checkpoints.find((x: any) => x.kind === 'final').studyWeek;
  let seq = 0;
  /** Lớp thường có tuần Final = `final`, `soEm` HV + khoá + bài Progress / Final. */
  const taoLop = (kind: 'FOU' | 'BE' | 'ELE' | 'PREFOU', final: string, soEm = 1, target: number | null = 6) => {
    seq += 1;
    const dau = addDays(final, -7 * (tuanFinal(kind) - 1));
    const lop = intake.createClass(P.admin, { code: `MB FM-${seq}`, branchId: MB, kind, isFastTrack: false, startDate: dau, startPeriodId: week.ensurePeriod(dau).id });
    const now = new Date().toISOString();
    const sids: number[] = [];
    for (let i = 0; i < soEm; i++) {
      const tag = `FM-${seq}-${i}`;
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
        .run(`PISA-${tag}`, `Học viên ${tag}`, `hoc vien ${tag.toLowerCase()}`, MB, now).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lop.id, dau, now);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, ?, ?, ?, 'active', ?)`)
        .run(sid, kind, target, dau, now);
      sids.push(sid);
    }
    regular.planRegularTests(P.admin, lop.id);
    const f = schedule.classProgress(lop.id).finalWeekStart;
    assert(f === final, `tiền đề: Final ${f}, cần ${final}`);
    return { classId: lop.id as number, sids, dau };
  };
  /** Dời cả lịch lớp `ngay` ngày (BE, ELE hết khoá đúng tuần Final nên không dời riêng Final muộn hơn được). */
  const doiKhaiGiang = (l: { classId: number; dau: string }, ngay: number) => schedule.setClassProgress(QL, l.classId, { startPeriodId: ky(addDays(l.dau, ngay)) });
  const mt0Cua = (sid: number) => conn.prepare(`SELECT * FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' ORDER BY id`).all(sid) as any[];
  const finalCua = (sid: number) => get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'final'`, sid).id as number;
  /** Các tuần đang xếp của một lượt (môn) — cả dòng kỹ năng lẫn dòng lượt phải cùng tuần. */
  const tuanCua = (aid: number) => {
    const kn = (conn.prepare(`SELECT DISTINCT p.week_start w FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id = ? ORDER BY 1`).all(aid) as any[]).map((r) => r.w).join();
    const l = get(`SELECT p.week_start w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.id = ?`, aid).w;
    return kn === l ? kn : `${kn} · lượt ${l}`;
  };
  const tuanMt0 = (sid: number) => tuanCua(mt0Cua(sid)[0].id);
  const lenFt = (sid: number) => loTrinh.ghiLoTrinhTiep(QL, sid, { huong: 'fast_track' });
  const ky = (w: string) => week.ensurePeriod(w).id as number;

  // ------------------------------------------------------------------ Việc 1 · tuần MT0
  check('FinalMt0-1a · luật thuần: mốc 04/01/2027, tuần MT0, muộn nhất, hạn', () => {
    assert(d.finalRoiMt0('2027-01-04') && d.finalRoiMt0('2027-01-11') && !d.finalRoiMt0('2026-12-28') && !d.finalRoiMt0(null), 'mốc');
    assert(d.tuanMt0({ tuanFinalLop: '2027-01-11', tuanFinalCuoi: '2027-01-11' }) === '2027-01-18', 'mới');
    assert(d.tuanMt0({ tuanFinalLop: '2027-01-11', tuanFinalCuoi: '2027-01-20' }) === '2027-01-25', 'Final kéo, ngày giữa tuần');
    assert(d.tuanMt0({ tuanFinalLop: '2027-01-11', tuanFinalCuoi: null }) === '2027-01-18', 'HV chưa có bài Final → theo lớp');
    assert(d.tuanMt0({ tuanFinalLop: '2026-12-28', tuanFinalCuoi: '2027-01-04' }) === '2026-12-28', 'cũ');
    assert(d.tuanMt0({ tuanFinalLop: null, tuanFinalCuoi: null }) === null, 'lớp chưa có tuần Final');
    assert(d.tuanMuonNhatMt0({ tuanBatDauFt: null, tuanCuoiKhoa: '2027-01-11' }) === '2027-02-01', 'mới: + 21 ngày');
    assert(d.tuanMuonNhatMt0({ tuanBatDauFt: null, tuanCuoiKhoa: '2026-12-28' }) === '2027-01-11', 'cũ: + 14 ngày');
    assert(d.tuanMuonNhatMt0({ tuanBatDauFt: '2027-01-25', tuanCuoiKhoa: '2027-01-11' }) === '2027-02-01', 'có tuần FT');
  });

  check('FinalMt0-1b · chốt Lên FT: Final 11/01 → MT0 18/01 (BE, ELE, FOU); Final 28/12 → MT0 28/12; Pre FOU không có', () => {
    thu('2027-01-05', () => {
      for (const k of ['BE', 'ELE', 'FOU'] as const) {
        const l = taoLop(k, '2027-01-11');
        lenFt(l.sids[0]);
        assert(tuanMt0(l.sids[0]) === '2027-01-18', `${k}: ${tuanMt0(l.sids[0])}`);
        const su = get(`SELECT event_date, title FROM journey_events WHERE student_id = ? AND event_type = 'mock_scheduled' AND dedup_key LIKE 'mt0:%'`, l.sids[0]);
        assert(su.event_date === '2027-01-18', `hành trình: ${JSON.stringify(su)}`);
      }
      const pre = taoLop('PREFOU', '2027-01-11');
      lenFt(pre.sids[0]);
      assert(mt0Cua(pre.sids[0]).length === 0, 'Pre FOU');
    });
    thu('2026-12-22', () => {
      const l = taoLop('BE', '2026-12-28');
      lenFt(l.sids[0]);
      assert(tuanMt0(l.sids[0]) === '2026-12-28', `cũ: ${tuanMt0(l.sids[0])}`);
    });
  });

  check('FinalMt0-1c · Final kéo hai tuần 11/01 và 18/01 → MT0 25/01: chốt sau khi kéo, và kéo sau khi chốt (kể cả báo vắng); cùng lớp HV khác vẫn 18/01', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11', 3);
      const [A, B, C] = l.sids;
      skillSch.setSkillWeek(QL, finalCua(A), 'speaking', ky('2027-01-18'));
      loTrinh.ghiLoTrinhTiepCaLop(QL, l.classId, { items: l.sids.map((sid) => ({ studentId: sid, huong: 'fast_track' })) });
      assert(tuanMt0(A) === '2027-01-25' && tuanMt0(B) === '2027-01-18', `chốt sau: ${tuanMt0(A)} · ${tuanMt0(B)}`);
      skillSch.setSkillWeek(QL, finalCua(B), 'speaking', ky('2027-01-18'));
      assert(tuanMt0(B) === '2027-01-25', `kéo sau: ${tuanMt0(B)}`);
      skillSch.setSkillWeek(QL, finalCua(B), 'speaking', ky('2027-01-11'));
      assert(tuanMt0(B) === '2027-01-18', `kéo về: ${tuanMt0(B)}`);
      const ls = get(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? ORDER BY id DESC LIMIT 1`, mt0Cua(B)[0].id);
      assert(ls.reason === 'Theo tuần Final Test', `lịch sử: ${JSON.stringify(ls)}`);
      attempts.setPlanningWeek(QL, finalCua(C), ky('2027-01-18'));
      assert(tuanMt0(C) === '2027-01-25', `cả bài: ${tuanMt0(C)}`);
    });
  });

  check('FinalMt0-1d · lớp dời Final: 11/01 → 18/01 thì MT0 25/01; qua mốc hai chiều theo luật của tuần mới', () => {
    const doi = (kind: 'BE', tu: string, sang: string, nay: string) => thu(nay, () => {
      const l = taoLop(kind, tu, 2);
      for (const s of l.sids) lenFt(s);
      doiKhaiGiang(l, (Date.parse(sang) - Date.parse(tu)) / 86400e3);
      assert(schedule.classProgress(l.classId).finalWeekStart === sang, `tiền đề: ${schedule.classProgress(l.classId).finalWeekStart}`);
      return l.sids.map(tuanMt0).join();
    });
    const a = doi('BE', '2027-01-11', '2027-01-18', '2027-01-05');
    assert(a === '2027-01-25,2027-01-25', `11/01 → 18/01: ${a}`);
    const b = doi('BE', '2026-12-28', '2027-01-04', '2026-12-22');
    assert(b === '2027-01-11,2027-01-11', `28/12 → 04/01: ${b}`);
    const c = doi('BE', '2027-01-04', '2026-12-28', '2026-12-22');
    assert(c === '2026-12-28,2026-12-28', `04/01 → 28/12: ${c}`);
  });

  check('FinalMt0-1e · đã dời tay hoặc đã có điểm → giữ khi Final đổi tuần', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11', 2);
      const [A, B] = l.sids;
      for (const s of l.sids) lenFt(s);
      attempts.setPlanningWeek(QL, mt0Cua(A)[0].id, ky('2027-01-25'));
      conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?,?,?,?)').run(mt0Cua(B)[0].id, 'listening', 5, '2027-01-05');
      schedule.setClassProgress(QL, l.classId, { finalWeek: tuanFinal('BE') - 1 });
      assert(tuanMt0(A) === '2027-01-25' && tuanMt0(B) === '2027-01-18', `${tuanMt0(A)} · ${tuanMt0(B)}`);
    });
  });

  check('FinalMt0-1f · bỏ Lên FT → huỷ; Final đổi tuần trong lúc huỷ; chọn lại → mở lại đúng tuần mới; dời tay trước khi huỷ thì giữ', () => {
    thu('2027-01-05', () => {
      const l = taoLop('ELE', '2027-01-11', 2);
      const [A, B] = l.sids;
      for (const s of l.sids) lenFt(s);
      attempts.setPlanningWeek(QL, mt0Cua(B)[0].id, ky('2027-01-25'));
      for (const s of l.sids) loTrinh.ghiLoTrinhTiep(QL, s, { huong: 'hoc_lai' });
      assert(mt0Cua(A)[0].status === 'cancelled', 'huỷ');
      doiKhaiGiang(l, 7);
      for (const s of l.sids) lenFt(s);
      assert(mt0Cua(A).length === 1 && mt0Cua(A)[0].status === 'planned' && tuanMt0(A) === '2027-01-25', `mở lại: ${tuanMt0(A)}`);
      assert(mt0Cua(B).length === 1 && tuanMt0(B) === '2027-01-25', `dời tay: ${tuanMt0(B)}`);
    });
  });

  check('FinalMt0-1g · chốt muộn: tuần sau Final đã qua → tuần này; sửa Final sau đó không kéo MT0 về tuần đã qua', () => {
    thu('2027-01-27', () => {
      const l = taoLop('BE', '2027-01-11');
      const s = l.sids[0];
      lenFt(s);
      assert(tuanMt0(s) === '2027-01-25', `chốt muộn: ${tuanMt0(s)}`);
      skillSch.recomputeCompletionWeek(finalCua(s), QL.userId);
      assert(tuanMt0(s) === '2027-01-25', `không về tuần đã qua: ${tuanMt0(s)}`);
    });
  });

  check('FinalMt0-1h · dời tay MT0: sớm nhất tuần sau Final, muộn nhất Final + 3 tuần (chỉ hỏi lại)', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11');
      lenFt(l.sids[0]);
      const m = mt0Cua(l.sids[0])[0].id;
      const som = loi(() => attempts.setPlanningWeek(QL, m, ky('2027-01-11')));
      assert(som?.status === 409 && /sớm nhất/.test(som.message), `tuần Final: ${som?.status} ${som?.message}`);
      const muon = loi(() => attempts.setPlanningWeek(QL, m, ky('2027-02-08')));
      assert(muon?.status === 409 && /muộn nhất/.test(muon.message), `+4: ${muon?.status} ${muon?.message}`);
      attempts.setPlanningWeek(QL, m, ky('2027-02-01'));
      assert(tuanMt0(l.sids[0]) === '2027-02-01', 'biên + 3 tuần');
    });
  });

  check('FinalMt0-1i · migrate: MT0 tạo ở tuần Final trước khi có luật mới → tuần sau, một lần; dời tay, lớp cũ, đã có điểm giữ; chạy lại không đổi', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11', 3), cu = taoLop('BE', '2026-12-28');
      const ds = [...l.sids, cu.sids[0]];
      for (const s of ds) lenFt(s);
      const [A, B, C, D] = ds.map((s) => mt0Cua(s)[0].id as number);
      for (const m of [A, B, C]) {
        conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(ky('2027-01-11'), m);
        conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(ky('2027-01-11'), m);
      }
      conn.prepare(`UPDATE attempt_skills SET plan_source = 'manual' WHERE attempt_id = ? AND skill = 'speaking'`).run(B);
      conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, nhap_dau_ngay) VALUES (?,?,?,?)').run(C, 'listening', 5, '2027-01-05');
      const truocD = tuanCua(D);
      const a1: string[] = [];
      mig.migratePrFinalMt0(conn, a1);
      assert(tuanCua(A) === '2027-01-18' && tuanCua(B) === '2027-01-11' && tuanCua(C) === '2027-01-11' && tuanCua(D) === truocD, [A, B, C, D].map(tuanCua).join(' · '));
      assert(get(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? ORDER BY id DESC LIMIT 1`, A).reason === 'Theo tuần Final Test', 'lịch sử');
      assert(a1.length === 1, a1.join());
      const dem = () => get('SELECT COUNT(*) n, MAX(id) m FROM attempt_schedule_history');
      const t1 = JSON.stringify(dem()), a2: string[] = [];
      mig.migratePrFinalMt0(conn, a2);
      assert(a2.length === 0 && JSON.stringify(dem()) === t1, `lần hai: ${a2.join()}`);
    });
  });
}
