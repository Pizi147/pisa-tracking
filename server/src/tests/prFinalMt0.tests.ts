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
    assert(d.tuanMuonNhatMt0({ tuanBatDauFt: null, tuanCuoiKhoa: '2027-01-11' }) === '2027-01-25', 'mới, chưa có quyết định: + 14 ngày');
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

  const lenh: any = await import('../classes/lenhChuyen.ts');
  check('FinalMt0-1h · dời tay MT0: sớm nhất tuần sau Final, muộn nhất tuần sau tuần vào FT (chỉ hỏi lại)', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11');
      const ft = intake.createClass(P.admin, { code: 'MB FM0-1h', branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2027-01-25', startPeriodId: ky('2027-01-25') }).id;
      lenh.raLenh(QL, { lopNguonId: l.classId, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: l.sids[0], huong: 'fast_track', toClassId: ft, tuan: '2027-01-25', lyDo: 'Phép kiểm' }] });
      const m = mt0Cua(l.sids[0])[0].id;
      const som = loi(() => attempts.setPlanningWeek(QL, m, ky('2027-01-11')));
      assert(som?.status === 409 && /sớm nhất/.test(som.message), `tuần Final: ${som?.status} ${som?.message}`);
      const muon = loi(() => attempts.setPlanningWeek(QL, m, ky('2027-02-08')));
      assert(muon?.status === 409 && /muộn nhất/.test(muon.message), `+4: ${muon?.status} ${muon?.message}`);
      attempts.setPlanningWeek(QL, m, ky('2027-02-01'));
      assert(tuanMt0(l.sids[0]) === '2027-02-01', 'biên: tuần vào + 7');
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

  // ------------------------------------------------------------------ Việc 2 · bổ trợ Final trong tuần sau Final
  const GVS = (conn.prepare(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`).all(MB) as any[]).map((r) => r.u as number);
  const ganGv = (l: number, userId: number, skill: string | null) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(userId, l, skill, skill ? 0 : 1, new Date().toISOString());
  const lopDich = (kind: string, ft: boolean, dau = '2027-01-25') => {
    seq += 1;
    return intake.createClass(P.admin, { code: `MB FMD-${seq}`, branchId: MB, kind, isFastTrack: ft, route: ft ? 'LT1' : null, startDate: dau, startPeriodId: ky(dau) }).id as number;
  };
  const nhap = (sid: number, diem: Record<string, number>, tong = 100) => {
    for (const [k, v] of Object.entries(diem)) regular.saveRegularScore(P.admin, finalCua(sid), k, { score: v, total: tong, lyDo: 'Phép kiểm' });
  };
  const ra = (nguon: number, sid: number, huong: string, dich: number | null, tuan: string) => {
    const kq = lenh.raLenh(QL, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong, toClassId: dich, tuan, lyDo: 'Phép kiểm' }] });
    assert(get(`SELECT huong FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid)?.huong === huong, `lệnh ${huong}: ${JSON.stringify(kq).slice(0, 300)}`);
    return kq;
  };
  const mts = (sid: number) => conn.prepare('SELECT * FROM mini_test WHERE student_id = ?').all(sid) as any[];
  const paCua = (sid: number) => conn.prepare(
    `SELECT iv.*, sc.topic, sc.cycle_id, sc.owner_user_id AS chu, sc.status AS case_status FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      WHERE iv.nhom_bo_tro = ? AND iv.status != 'cancelled' ORDER BY iv.id`).all(`mt:${finalCua(sid)}`) as any[];
  const buoi = (sid: number) => paCua(sid).map((x) => `${x.topic}:${x.so_buoi}`).join(' ');
  const MON = (kind: string) => regular.allProgrammes().get(kind).skills.map((s: any) => s.skill ?? s) as string[];
  const deu = (kind: string, v: number) => Object.fromEntries(MON(kind).map((m) => [m, v]));

  check('FinalMt0-2a · luật thuần: số buổi mỗi kỹ năng khi lên FT, trần 6 buổi, luật cũ giữ nguyên', () => {
    const b = (ds: number[], dai: string) => d.buoiBoTroLenFt(ds.map((tyLe, i) => ({ ma: `m${i}`, tyLe })), dai).join();
    assert(b([0.5, 0.6, 0.6, 0.55], '60_69') === '1,1,1,1', b([0.5, 0.6, 0.6, 0.55], '60_69'));
    assert(b([0.6, 0.5, 0.65, 0.45], '50_59') === '1,2,1,2', b([0.6, 0.5, 0.65, 0.45], '50_59'));
    assert(b([0.5, 0.5, 0.5, 0.5], '50_59') === '2,2,1,1', 'bằng điểm: theo thứ tự môn');
    assert(b([0.5, 0.6, 0.4], '50_59') === '2,2,2' && b([0.5], '50_59') === '2', 'chưa vượt trần');
    const mon = [['listening', 0.6], ['reading', 0.5], ['writing', 0.65], ['speaking', 0.45]].map(([skill, ratio]) => ({ skill, ratio }));
    const g = (ct: string, tyLe: number, tuanFinalLop: string | null) => d.goiYCuoiKhoa({ ct, tyLe, monTruot: mon.map((m) => m.skill), mon, tuanFinalLop });
    const s = (x: any) => x && `${x.soBuoi}·${x.soTuan}·${(x.buoiMon ?? []).join('')}`;
    const len = (gy: any, toFt: boolean) => s(d.boTroKhiLen(gy, toFt));
    assert(len(g('BE', 0.55, '2027-01-11'), true) === '6·1·1212', `BE mới ${len(g('BE', 0.55, '2027-01-11'), true)}`);
    assert(len(g('BE', 0.55, '2027-01-11'), false) === '8·2·', 'BE → ELE như cũ');
    assert(len(g('ELE', 0.65, '2027-01-11'), true) === '4·1·1111' && g('ELE', 0.65, '2027-01-11').nhan.includes('4 buổi'), `ELE mới ${g('ELE', 0.65, '2027-01-11').nhan}`);
    for (const cu of ['2026-12-28', null]) {
      assert(len(g('BE', 0.55, cu), true) === null && len(g('ELE', 0.55, cu), true) === null, 'BE, ELE → FT luật cũ không bổ trợ');
      assert(len(g('FOU', 0.55, cu), true) === '8·2·', 'FOU → FT luật cũ');
    }
    assert(len(d.goiYCuoiKhoa({ ct: 'PREFOU', tyLe: 0.55, monTruot: ['tong_hop'], tuanFinalLop: '2027-01-11' }), true) === '4·2·', 'Pre FOU như cũ');
    assert(d.boTroKhiLen(g('BE', 0.45, '2027-01-11'), true) === null, 'dưới 50 %');
    const chan = (gy: any) => d.tacDongChot([{ huong: 'fast_track', goiY: gy, toFt: true, kyVong: null }]).caseBoTro;
    assert(chan(g('BE', 0.55, '2027-01-11')) === 4 && chan(g('BE', 0.55, '2026-12-28')) === 0, 'tóm tắt chân');
    const hop = (tuan: string) => d.chuHopKetLuan({ ct: 'ELE', tyLe: 0.55, scored: 4, required: 4, mon: [], goiY: g('ELE', 0.55, tuan), quyetDinh: { huong: 'fast_track', luc: '2027-01-12' }, ketLuanFt: null }).nhan;
    assert(hop('2027-01-11').includes('bổ trợ') && !hop('2026-12-28').includes('bổ trợ'), 'hộp Kết luận');
  });

  check('FinalMt0-2b · BE 65 % trượt 4, lên FT: 4 PA sinh ngay, mỗi PA 1 buổi, bắt đầu 18/01, Mini Test 24/01 hạn 26/01, GV cũ dạy, Case ở lộ trình lớp thường', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11'), [sid] = l.sids, ft = lopDich('FT', true);
      ganGv(l.classId, GVS[0], null); MON('BE').forEach((m, i) => ganGv(l.classId, GVS[i % 3], m)); ganGv(ft, GVS[3], null);
      lenFt(sid); ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
      const [m1, ...con] = MON('BE');
      nhap(sid, Object.fromEntries(con.map((m) => [m, 65])));
      assert(mts(sid).length === 0, 'chưa đủ điểm mà đã sinh');
      nhap(sid, { [m1]: 65 });
      const pa = paCua(sid), [m] = mts(sid);
      assert(pa.length === MON('BE').length && pa.every((x) => x.so_buoi === 1), buoi(sid));
      assert(pa.every((x) => x.started_date === '2027-01-18' && x.status === 'started' && x.action_due === '2027-01-26'), JSON.stringify(pa.map((x) => [x.started_date, x.status, x.action_due])));
      assert(m.ngay_du_kien === '2027-01-24' && m.han === '2027-01-26' && m.so_buoi === pa.length && m.len_ft === 1, JSON.stringify(m));
      const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
      assert(pa.every((x) => x.cycle_id === cyc) && m.cycle_id === cyc, 'lộ trình');
      assert(pa.every((x, i) => x.performer_user_id === GVS[i % 3]), pa.map((x) => x.performer_user_id).join());
      assert(pa[0].description === `Bổ trợ miễn phí · 1 buổi · trong tuần W3 JAN. Tuần này đã đủ ${pa.length} buổi.`, pa[0].description);
      assert(tuanMt0(sid) === '2027-01-18', `MT0 ${tuanMt0(sid)}`);
      const chuong = conn.prepare(`SELECT user_id u, title FROM notifications WHERE kind = 'bo_tro_mien_phi' AND entity_id = ?`).all(sid) as any[];
      assert(chuong.some((x) => x.u === GVS[1]) && !chuong.some((x) => x.u === GVS[3] || /Mang theo/.test(x.title)), JSON.stringify(chuong));
      ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
      nhap(sid, { [m1]: 65 });
      assert(paCua(sid).length === pa.length && mts(sid).length === 1, 'sinh trùng');
    });
  });

  check('FinalMt0-2c · ELE 55 %: trượt 4 → kỹ năng thấp điểm 2 buổi, còn lại 1; trượt 3 → 2, 2, 2', () => {
    thu('2027-01-13', () => {
      const l = taoLop('ELE', '2027-01-11', 2), [a, b] = l.sids, ft = lopDich('FT', true), mon = MON('ELE');
      for (const sid of l.sids) ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
      assert(mon.length === 4, mon.join());
      nhap(a, { [mon[0]]: 60, [mon[1]]: 50, [mon[2]]: 62, [mon[3]]: 48 });
      nhap(b, { [mon[0]]: 72, [mon[1]]: 50, [mon[2]]: 52, [mon[3]]: 50 });
      assert(paCua(a).map((x) => x.so_buoi).join() === '1,2,1,2' && mts(a)[0].so_buoi === 6, buoi(a));
      assert(paCua(b).map((x) => x.so_buoi).join() === '2,2,2' && mts(b)[0].so_buoi === 6, buoi(b));
      assert(paCua(a).every((x) => /Tuần này đã đủ 6 buổi\./.test(x.description)), paCua(a)[0].description);
    });
  });

  check('FinalMt0-2d · FOU → FT sinh ngay; BE → ELE, lớp Final 28/12 như cũ; điểm về muộn 20/01 bắt đầu 20/01', () => {
    thu('2027-01-13', () => {
      const f = taoLop('FOU', '2027-01-11'), ft = lopDich('FT', true);
      ra(f.classId, f.sids[0], 'fast_track', ft, '2027-01-25'); nhap(f.sids[0], deu('FOU', 65));
      assert(paCua(f.sids[0]).length === MON('FOU').length && paCua(f.sids[0])[0].started_date === '2027-01-18', `FOU ${buoi(f.sids[0])}`);
      const b = taoLop('BE', '2027-01-11'), ele = lopDich('ELE', false, '2027-01-18');
      ra(b.classId, b.sids[0], 'len_lop', ele, '2027-01-18'); nhap(b.sids[0], deu('BE', 55));
      const n = MON('BE').length;
      assert(paCua(b.sids[0]).every((x) => x.so_buoi === n * 2 && / 2 tuần /.test(x.description)) && mts(b.sids[0])[0].len_ft === 0 && mts(b.sids[0])[0].ngay_du_kien === '2027-01-31', `BE → ELE ${buoi(b.sids[0])}`);
    });
    thu('2027-01-20', () => {
      const l = taoLop('BE', '2027-01-11'), ft = lopDich('FT', true);
      ra(l.classId, l.sids[0], 'fast_track', ft, '2027-01-25'); nhap(l.sids[0], deu('BE', 65));
      const pa = paCua(l.sids[0]), [m] = mts(l.sids[0]);
      assert(pa.length > 0 && pa[0].started_date === '2027-01-20' && m.ngay_du_kien === '2027-01-24' && m.han === '2027-01-26', JSON.stringify([pa[0]?.started_date, m]));
    });
    thu('2026-12-30', () => {
      const l = taoLop('BE', '2026-12-28', 1), f = taoLop('FOU', '2026-12-28', 1), ft = lopDich('FT', true, '2027-01-04');
      for (const [x, k] of [[l, 'BE'], [f, 'FOU']] as const) { ra(x.classId, x.sids[0], 'fast_track', ft, '2027-01-04'); nhap(x.sids[0], deu(k, 65)); }
      assert(mts(l.sids[0]).length === 0 && mts(f.sids[0]).length === 0, 'lớp Final 28/12 sinh sớm cho FT');
    });
  });

  check('FinalMt0-2e · đổi quyết định trước khi chuyển: FT → lớp kế → FT → học lại → FT: huỷ rồi sinh đúng loại; dưới 50 % lên FT: không bổ trợ, vẫn có việc báo PH', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11', 2), [sid, duoi] = l.sids, ft = lopDich('FT', true), ele = lopDich('ELE', false, '2027-01-18'), be = lopDich('BE', false, '2027-01-18');
      const n = MON('BE').length, loai = () => `${mts(sid).map((m) => `${m.len_ft}:${m.so_buoi}`).join()}|${paCua(sid).length}`;
      ra(l.classId, sid, 'fast_track', ft, '2027-01-25'); nhap(sid, deu('BE', 65));
      assert(loai() === `1:${n}|${n}`, `FT ${loai()}`);
      ra(l.classId, sid, 'len_lop', ele, '2027-01-18');
      assert(loai() === `0:${n}|${n}` && mts(sid)[0].ngay_du_kien === '2027-01-24', `lớp kế ${loai()}`);
      ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
      assert(loai() === `1:${n}|${n}` && paCua(sid).every((x) => x.so_buoi === 1), `về FT ${loai()}`);
      ra(l.classId, sid, 'hoc_lai', be, '2027-01-18');
      assert(loai() === '|0', `học lại ${loai()}`);
      ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
      assert(loai() === `1:${n}|${n}`, `FT lần ba ${loai()}`);
      ra(l.classId, duoi, 'fast_track', ft, '2027-01-25'); nhap(duoi, deu('BE', 45));
      assert(mts(duoi).length === 0, 'dưới 50 % không bổ trợ');
      const tong = () => get(`SELECT COUNT(*) n FROM case_interventions WHERE kind = 'bo_tro_mien_phi' AND case_id IN (SELECT id FROM sos_cases WHERE student_id IN (?, ?))`, sid, duoi).n, truoc = tong();
      cfg.setConfig('demo_date', '2027-01-25'); xoaNho(); lenh.thiHanhLenhDenHan('2027-01-25');
      assert(get(`SELECT c.is_fast_track f FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status = 'active'`, sid).f === 1, 'chưa sang FT');
      assert(tong() === truoc && mts(duoi).length === 0, `thi hành sinh thêm: ${truoc} → ${tong()}`);
      assert(get(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE student_id = ?`, duoi).n >= 1, 'thiếu việc báo PH');
    });
  });

  // ------------------------------------------------------------------ Việc 3 · sang FT khi bổ trợ chưa ghi xong
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const tongQuan: any = await import('../worklist/tongQuan.ts');
  const xoaKt: any = await import('../classes/xoaKetThucLop.ts');
  const cases: any = await import('../cases/cases.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const hoSo: any = await import('../students/profile.ts');
  const thongBao: any = await import('../platform/thongBao.ts');
  const xn: any = await import('../platform/nguCanhRequest.ts');
  const doiNgay = (n: string) => { cfg.setConfig('demo_date', n); xoaNho(); };
  /** HV BE 65 % có bộ lên FT; GVS[0..2] dạy lớp cũ, GVS[3] chủ nhiệm lớp FT. Thêm một Case Listening thường (không thuộc bộ). */
  const dungLop = (kind: 'BE' | 'ELE' = 'BE') => {
    const l = taoLop(kind, '2027-01-11'), ft = lopDich('FT', true);
    ganGv(l.classId, GVS[0], null); MON(kind).forEach((m, i) => ganGv(l.classId, GVS[i % 3], m)); ganGv(ft, GVS[3], null);
    return { l, ft };
  };
  const dungSangFt = () => {
    const { l, ft } = dungLop(), [sid] = l.sids;
    lenFt(sid); ra(l.classId, sid, 'fast_track', ft, '2027-01-25'); nhap(sid, deu('BE', 65));
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const thuong = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, ?, 'other', 'listening', ?, 'in_progress', ?, 'teacher_report')`)
      .run(sid, cyc, GVS[1], new Date().toISOString()).lastInsertRowid);
    return { l, sid, ft, cyc, thuong };
  };
  const caseSt = (id: number) => get('SELECT status s, system_close_reason r FROM sos_cases WHERE id = ?', id);
  const giuCua = (id: number) => get(`SELECT ngay, han_cu, nguoi_cu FROM viec_han_lan WHERE loai = 'cho_khep' AND viec_id = ?`, id);
  const viecCua = (u: number, sid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((i) => i.studentId === sid && i.mine); };
  const ghiCuoi = (u: number, pa: any, ngay: string, mt = true) => { xoaNho(); return cases.updateResult(loadPrincipal(u), pa.id, { outcome: 'improved', note: 'HV làm bài tốt hơn hẳn tuần trước', observedOn: ngay, soBuoi: pa.so_buoi, ...(mt ? { miniTest: { dung: 40, tong: 50, ngay } } : {}) }); };

  check('FinalMt0-3a · sang FT T2 25/01: Case bổ trợ + Mini Test giữ cho GV cũ tới hết T4 27/01, Case thường khép ngay; T5 28/01 máy khép cả bộ', () => {
    thu('2027-01-13', () => {
      const x = dungSangFt();
      doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25');
      const pa = paCua(x.sid);
      assert(caseSt(x.thuong).s === 'done' && caseSt(x.thuong).r === 'moved_to_ft', `Case thường: ${JSON.stringify(caseSt(x.thuong))}`);
      assert(pa.length === MON('BE').length && pa.every((p) => p.status === 'started' && p.case_status !== 'done'), JSON.stringify(pa.map((p) => [p.status, p.case_status])));
      assert(pa.every((p) => giuCua(p.case_id)?.ngay === '2027-01-28' && giuCua(p.case_id).han_cu === 'moved_to_ft'), JSON.stringify(pa.map((p) => giuCua(p.case_id))));
      assert(mts(x.sid).length === 1 && mts(x.sid)[0].ty_le === null, 'Mini Test bị xoá lúc sang FT');
      doiNgay('2027-01-27'); hcl.banGiaoCaseCho();
      assert(paCua(x.sid).length === pa.length, 'T4 còn giữ');
      const cu = viecCua(pa[0].performer_user_id, x.sid);
      assert(cu.some((i) => i.group === 'mini_test' || i.group === 'ghi_ket_qua_pa'), `GV cũ có việc: ${JSON.stringify(cu.map((i) => i.key))}`);
      assert(!viecCua(GVS[3], x.sid).some((i) => i.group === 'mini_test' || i.group === 'ghi_ket_qua_pa'), 'GVCN lớp FT không có việc của bộ');
      xoaNho();
      assert(cases.suaDuocCase(loadPrincipal(pa[0].chu), { ...cases.loadCase(pa[0].case_id) }) && !!cases.caseDetail(loadPrincipal(pa[0].chu), pa[0].case_id), 'GV cũ mở, sửa được Case');
      doiNgay('2027-01-28'); hcl.banGiaoCaseCho(); xoaNho();
      assert(paCua(x.sid).length === 0 && mts(x.sid).length === 0, `T5 khép: ${JSON.stringify([paCua(x.sid).length, mts(x.sid)])}`);
      for (const p of pa) assert(caseSt(p.case_id).s === 'done' && caseSt(p.case_id).r === 'moved_to_ft' && !giuCua(p.case_id), JSON.stringify(caseSt(p.case_id)));
      assert(get(`SELECT COUNT(*) n FROM sos_case_history WHERE field = 'dong_mini_test' AND case_id IN (${pa.map((p) => p.case_id).join()})`).n === 1, 'lịch sử đóng Mini Test một dòng');
      xoaNho(); cases.moLaiCase(QL, pa[0].case_id); xoaNho();
      assert(caseSt(pa[0].case_id).s !== 'done', 'Head mở lại được Case đã khép');
    });
  });

  check('FinalMt0-3b · GV cũ ghi đủ T4 27/01 → Case Hoàn thành, Mini Test còn điểm; T5 máy không đụng', () => {
    thu('2027-01-13', () => {
      const x = dungSangFt();
      doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25');
      const pa = paCua(x.sid);
      doiNgay('2027-01-27');
      ghiCuoi(pa[0].performer_user_id, pa[0], '2027-01-27');
      assert(mts(x.sid)[0].ty_le === 0.8, JSON.stringify(mts(x.sid)[0]));
      for (const p of pa.slice(1)) ghiCuoi(p.performer_user_id, p, '2027-01-27', false);   // Đợt 11 · Việc 7: mỗi PA một kết quả
      assert(pa.every((p) => caseSt(p.case_id).s === 'done' && caseSt(p.case_id).r === null), `Hoàn thành: ${JSON.stringify(pa.map((p) => caseSt(p.case_id)))}`);
      doiNgay('2027-01-28'); hcl.banGiaoCaseCho();
      assert(mts(x.sid)[0]?.ty_le === 0.8 && pa.every((p) => caseSt(p.case_id).r === null && !giuCua(p.case_id)), 'T5 máy đụng Case đã xong');
    });
  });

  check('FinalMt0-3c · Chuyển ngay sang FT rồi Hoàn tác: Case, PA, Mini Test về như trước (cả khi sang sau T4, bộ bị khép ngay); sang sớm giữa tuần bổ trợ thì bộ còn tới T4 tuần sau', () => {
    for (const [nay, conBo] of [['2027-01-20', true], ['2027-02-05', false]] as const) thu('2027-01-13', () => {
      const x = dungSangFt();
      doiNgay(nay);
      const anh = () => JSON.stringify([conn.prepare('SELECT id, status, system_close_reason, owner_user_id, cycle_id FROM sos_cases WHERE student_id = ? ORDER BY id').all(x.sid), paCua(x.sid).map((p) => [p.id, p.status, p.performer_user_id]), mts(x.sid),
        conn.prepare(`SELECT COUNT(*) n FROM viec_han_lan WHERE loai = 'cho_khep' AND viec_id IN (SELECT id FROM sos_cases WHERE student_id = ?)`).get(x.sid)]);
      const truoc = anh();
      const r = htcn.chuyenNgayCoHoanTac(QL, x.sid, [x.l.classId, x.ft], () => lenh.raLenh(QL, { lopNguonId: x.l.classId, boiCanh: 'cuoi-khoa', tuanChung: nay,
        dongs: [lenh.dongTuBody({ studentId: x.sid, huong: 'fast_track', toClassId: x.ft, lyDo: 'Phép kiểm', mucTieu: 6 })] }), (k: any) => k.daChuyen.includes(x.sid));
      assert(r.dao, `chuyển ngay: ${JSON.stringify(r).slice(0, 300)}`);
      assert(paCua(x.sid).length === (conBo ? MON('BE').length : 0) && mts(x.sid).length === (conBo ? 1 : 0), `${nay}: ${paCua(x.sid).length} PA, ${mts(x.sid).length} Mini Test`);
      if (conBo) assert(paCua(x.sid).every((p) => giuCua(p.case_id)?.ngay === '2027-01-28'), JSON.stringify(giuCua(paCua(x.sid)[0].case_id)));
      xoaNho(); htcn.hoanTacChuyenNgay(QL, x.sid, r.dao); xoaNho();
      assert(anh() === truoc, `${nay}\n${truoc}\n${anh()}`);
    });
  });

  check('FinalMt0-3d · MT0 thấp không sinh Case; GVCN lớp FT mở Case mới cùng kỹ năng: Case riêng ở lộ trình FT, không gộp vào Case bổ trợ, không chép PA', () => {
    thu('2027-01-13', () => {
      const x = dungSangFt();
      doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25');
      const bo = paCua(x.sid), m = mt0Cua(x.sid)[0].id;
      const soCase = () => get('SELECT COUNT(*) n FROM sos_cases WHERE student_id = ?', x.sid).n;
      const truoc = soCase();
      for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) attempts.saveScore(QL, m, k, { band: 3 });
      assert(soCase() === truoc, 'MT0 sinh Case');
      xoaNho();
      const moi = cases.reportIssue(loadPrincipal(GVS[3]), { studentId: x.sid, topic: 'listening', title: 'Listening: hụt ý chính section 3', primaryCode: 'student.listening.technique', summary: 'HV nghe section 3 còn hụt nhiều ý chính' });
      const c = get('SELECT * FROM sos_cases WHERE student_id = ? ORDER BY id DESC LIMIT 1', x.sid);
      assert(soCase() === truoc + 1 && c.cycle_id !== x.cyc && !bo.some((p) => p.case_id === c.id), `${JSON.stringify(moi).slice(0, 200)} ${soCase()} ${truoc}`);
      assert(!get('SELECT 1 FROM case_interventions WHERE case_id = ?', c.id) && paCua(x.sid).length === bo.length, 'PA chép qua lại');
      assert(bo.every((p) => giuCua(p.case_id)?.ngay === '2027-01-28'), 'Case bổ trợ mất chỗ giữ');
    });
  });

  /** Bộ đã khép T5 28/01 (hai GV dạy trở lên); trả bộ trước lúc khép + PA của GV dạy thứ hai. */
  const dungDaKhep = () => {
    const x = dungSangFt();
    doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25');
    const pa = paCua(x.sid), m = mts(x.sid)[0], hai = pa.find((q) => q.performer_user_id !== pa[0].performer_user_id)!;
    doiNgay('2027-01-28'); hcl.banGiaoCaseCho(); xoaNho();
    assert(!paCua(x.sid).length && !mts(x.sid).length, 'bộ chưa khép');
    return { ...x, pa, m, hai };
  };
  const viecBo = (u: number, sid: number) => viecCua(u, sid).filter((i) => i.group === 'mini_test' || i.group === 'ghi_ket_qua_pa');
  const dem = (n: string) => { doiNgay(n); lenh.thiHanhLenhDenHan(n); hcl.banGiaoCaseCho(); xoaNho(); };

  check('FinalMt0-9b · N355 ②: Head mở lại Case bổ trợ sau ngày khép: PA + Mini Test của Case đó về như trước, việc hiện lại ở đúng GV; hàm đêm không khép lại; GV ghi bù, Hoàn tác, Head ghi thay đều được', () => {
    thu('2027-01-13', () => {
      const x = dungDaKhep(), gv = x.hai.performer_user_id;
      doiNgay('2027-02-01'); cases.moLaiCase(QL, x.hai.case_id); xoaNho();
      const bo = (r: any) => JSON.stringify([r.student_id, r.cycle_id, r.tu_attempt_id, r.nhom_bo_tro, r.so_buoi, r.ngay_du_kien, r.han, r.len_ft, r.ty_le, r.khong_lam]);
      const conMo = (l: string) => {
        assert(paCua(x.sid).map((q) => q.id).join() === String(x.hai.id) && paCua(x.sid)[0].status === 'started' && caseSt(x.hai.case_id).s !== 'done', `${l}: ${JSON.stringify([paCua(x.sid).map((q) => [q.id, q.status]), caseSt(x.hai.case_id)])}`);
        assert(mts(x.sid).length === 1 && bo(mts(x.sid)[0]) === bo(x.m), `${l}: ${JSON.stringify(mts(x.sid))}`);
        const v = viecBo(gv, x.sid);
        assert(v.length === 1 && v[0].caseId === x.hai.case_id && v[0].paId === x.hai.id, `${l}, việc của GV: ${JSON.stringify(v.map((i) => [i.key, i.caseId, i.paId]))}`);
        assert(!viecBo(x.pa[0].performer_user_id, x.sid).length && !viecBo(GVS[3], x.sid).length, `${l}: GV khác có việc`);
        assert(x.pa.filter((q) => q.id !== x.hai.id).every((q) => caseSt(q.case_id).s === 'done'), `${l}: Case khác mở theo`);
      };
      conMo('vừa mở lại');
      dem('2027-02-02'); dem('2027-02-11'); conMo('sau hàm đêm');
      ghiCuoi(gv, x.hai, '2027-02-11'); xoaNho();
      assert(mts(x.sid)[0].ty_le === 0.8 && caseSt(x.hai.case_id).s === 'done' && !viecBo(gv, x.sid).length, `ghi bù: ${JSON.stringify([mts(x.sid)[0], caseSt(x.hai.case_id)])}`);
      const lan = () => get('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC', x.hai.id).id;
      cases.hoanTacKetQua(loadPrincipal(gv), lan()); xoaNho(); conMo('sau Hoàn tác');
      ghiCuoi(QL.userId, x.hai, '2027-02-11'); xoaNho();
      assert(mts(x.sid)[0].ty_le === 0.8 && caseSt(x.hai.case_id).s === 'done', 'Head ghi thay');
    });
  });

  check('FinalMt0-9c · N355 ②: Head đóng Case vừa mở lại → việc hết, Mini Test không treo; mở lại Case thứ hai của bộ không sinh Mini Test thứ hai. Giữ như cũ: Case thường và bộ luật cũ mở lại thì PA giữ đã dừng', () => {
    thu('2027-01-13', () => {
      const x = dungDaKhep(), gv = x.hai.performer_user_id;
      doiNgay('2027-02-01'); cases.moLaiCase(QL, x.hai.case_id); xoaNho(); cases.moLaiCase(QL, x.pa[0].case_id); xoaNho();
      assert(mts(x.sid).length === 1 && paCua(x.sid).length === 2 && viecBo(x.pa[0].performer_user_id, x.sid).length === 1 && viecBo(gv, x.sid).length === 1, `hai Case: ${JSON.stringify(paCua(x.sid).map((q) => q.id))}`);
      for (const id of [x.hai.case_id, x.pa[0].case_id]) xn.voiXacNhan(() => cases.closeCaseOutcome(QL, id, { outcome: 'improved', note: 'Head đóng: HV đã học đủ ở lớp mới' }));
      xoaNho();
      assert(caseSt(x.hai.case_id).s === 'done' && !viecBo(gv, x.sid).length && !viecBo(x.pa[0].performer_user_id, x.sid).length && !viecBo(QL.userId, x.sid).length, `Head đóng mà việc còn: ${JSON.stringify(viecBo(gv, x.sid).map((i) => i.key))}`);
      cases.moLaiCase(QL, x.thuong); xoaNho();
      assert(caseSt(x.thuong).s !== 'done' && mts(x.sid).length === 1, 'Case thường');
    });
    thu('2027-01-13', () => {
      const x = dungSangFt(), pa = paCua(x.sid);
      conn.prepare('UPDATE mini_test SET len_ft = 0 WHERE student_id = ?').run(x.sid);
      doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25'); xoaNho();
      assert(caseSt(pa[0].case_id).s === 'done' && !mts(x.sid).length, 'bộ luật cũ khép ngay lúc sang FT');
      cases.moLaiCase(QL, pa[0].case_id); xoaNho();
      assert(caseSt(pa[0].case_id).s !== 'done' && !paCua(x.sid).length && !mts(x.sid).length, 'bộ luật cũ mở lại: PA giữ đã dừng, không Mini Test');
    });
  });

  check('FinalMt0-3e · điểm Final về chiều 18/01 khi HV đã sang FT từ sáng: bộ giống hệt bộ sinh trước lúc chuyển (PA, số buổi, GV cũ dạy + phụ trách, lộ trình cũ), khép T5 28/01, GVCN lớp FT không nhận việc', () => {
    const anh = (diemTruoc: boolean) => {
      let kq = '';
      thu('2027-01-13', () => {
        const x = dungLop(), [sid] = x.l.sids, diem = { ...deu('BE', 55), [MON('BE')[0]]: 65 };
        lenFt(sid); ra(x.l.classId, sid, 'fast_track', x.ft, '2027-01-18');
        if (diemTruoc) nhap(sid, diem);
        doiNgay('2027-01-18'); lenh.thiHanhLenhDenHan('2027-01-18');
        assert(get(`SELECT 1 x FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`, sid, x.ft), 'chưa sang FT');
        if (!diemTruoc) { assert(!paCua(sid).length, 'sinh khi chưa có điểm'); nhap(sid, diem); xoaNho(); }
        const pa = paCua(sid);
        assert(pa.length === MON('BE').length && mts(sid).length === 1 && mts(sid)[0].len_ft === 1, `${diemTruoc}: ${buoi(sid)}`);
        kq = JSON.stringify([pa.map((p) => [p.topic, p.so_buoi, p.started_date, p.description, GVS.indexOf(p.performer_user_id), GVS.indexOf(p.chu), p.case_status, giuCua(p.case_id)?.ngay,
          get('SELECT cy.status s, c.category k FROM sos_cases c JOIN learning_cycles cy ON cy.id = c.cycle_id WHERE c.id = ?', p.case_id)]), mts(sid).map((m) => [m.so_buoi, m.ngay_du_kien, m.han])]);
        assert(pa.every((p) => giuCua(p.case_id)?.ngay === '2027-01-28' && p.chu !== GVS[3]), `${diemTruoc}: ${kq}`);
        doiNgay('2027-01-27'); hcl.banGiaoCaseCho(); xoaNho();
        assert(pa.every((p) => cases.suaDuocCase(loadPrincipal(p.chu), cases.loadCase(p.case_id)) && cases.caseDetail(loadPrincipal(p.performer_user_id), p.case_id)), 'GV cũ mở, sửa T4');
        assert(!viecCua(GVS[3], sid).some((i) => i.group === 'mini_test' || i.group === 'ghi_ket_qua_pa'), 'GVCN lớp FT có việc bổ trợ');
        doiNgay('2027-01-28'); hcl.banGiaoCaseCho(); xoaNho();
        assert(!paCua(sid).length && !mts(sid).length, 'T5 chưa khép');
      });
      return kq;
    };
    const truoc = anh(true), sau = anh(false);
    assert(truoc === sau, `\n${truoc}\n${sau}`);
  });

  check('FinalMt0-2h · mỗi PA ghi kết quả riêng, giữ số buổi của chính nó (N345, Đợt 11 · Việc 7); sửa lần ghi không đụng PA khác', () => {
    thu('2027-01-13', () => {
      const x = dungLop('ELE'), [sid] = x.l.sids, mon = MON('ELE');
      ra(x.l.classId, sid, 'fast_track', x.ft, '2027-01-25');
      nhap(sid, { [mon[0]]: 60, [mon[1]]: 50, [mon[2]]: 62, [mon[3]]: 48 });
      const pa = paCua(sid), chinh = pa.find((p) => p.so_buoi === 2)!;
      cases.suaPa(QL, chinh.id, { soBuoi: 1 }); xoaNho();
      assert(paCua(sid).every((p) => p.so_buoi === (p.id === chinh.id ? 1 : pa.find((q) => q.id === p.id)!.so_buoi)), `Sửa PA đổi cả bộ: ${buoi(sid)}`);
      cases.suaPa(QL, chinh.id, { soBuoi: 2 }); xoaNho();
      doiNgay('2027-01-24');
      const ghi = () => pa.map((p) => get('SELECT id, so_buoi FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', p.id));
      ghiCuoi(chinh.performer_user_id, chinh, '2027-01-24');
      assert(ghi().every((f, i) => (pa[i] === chinh ? f?.so_buoi === 2 : !f)), `chỉ PA vừa ghi: ${JSON.stringify(ghi())}`);
      for (const p of pa) if (p !== chinh) ghiCuoi(p.performer_user_id, p, '2027-01-24', false);
      const truoc = JSON.stringify(ghi());
      assert(new Set(pa.map((p) => p.performer_user_id)).size > 1 && ghi().every((f, i) => f?.so_buoi === pa[i].so_buoi), `${truoc} · ${JSON.stringify(pa.map((p) => [p.so_buoi, p.performer_user_id]))}`);
      xoaNho(); cases.suaKetQua(QL, ghi()[pa.indexOf(chinh)].id, { outcome: 'improved', note: 'HV làm bài tốt hơn, còn sai câu dài', observedOn: '2027-01-24', soBuoi: 2, miniTest: { dung: 41, tong: 50, ngay: '2027-01-24' } }); xoaNho();
      const sau = ghi();
      assert(sau.every((f, i) => f?.so_buoi === pa[i].so_buoi && (pa[i] === chinh || f.id === JSON.parse(truoc)[i].id)), `sau sửa: ${JSON.stringify(sau)}`);
    });
  });

  check('FinalMt0-2k · ghi giữa tuần 1 buổi rồi sửa chữ, rồi lần cuối: chỉ PA đó có dòng, tổng đúng số buổi kế hoạch của nó', () => {
    thu('2027-01-13', () => {
      const x = dungLop('ELE'), [sid] = x.l.sids, mon = MON('ELE');
      ra(x.l.classId, sid, 'fast_track', x.ft, '2027-01-25');
      nhap(sid, { [mon[0]]: 60, [mon[1]]: 50, [mon[2]]: 62, [mon[3]]: 48 });
      const pa = paCua(sid), chinh = pa.find((p) => p.so_buoi === 2)!, u = chinh.performer_user_id;
      const day = () => pa.map((p) => get('SELECT group_concat(so_buoi) s FROM (SELECT so_buoi FROM case_followups WHERE intervention_id = ? ORDER BY id)', p.id).s).join(' | ');
      doiNgay('2027-01-20'); xoaNho();
      cases.updateResult(loadPrincipal(u), chinh.id, { outcome: 'improved', nextStep: 'continue', note: 'HV làm đúng hơn ở bài đọc', observedOn: '2027-01-20', soBuoi: 1 }); xoaNho();
      const chi = (s: string) => pa.map((p) => (p === chinh ? s : null)).join(' | ');
      assert(day() === chi('1'), `giữa tuần: ${day()}`);
      const f = get('SELECT id FROM case_followups WHERE intervention_id = ?', chinh.id).id;
      cases.suaKetQua(loadPrincipal(u), f, { outcome: 'improved', nextStep: 'continue', note: 'HV làm đúng hơn, còn chậm', observedOn: '2027-01-20', soBuoi: 1 }); xoaNho();
      assert(day() === chi('1'), `sửa chữ: ${day()}`);
      doiNgay('2027-01-24'); ghiCuoi(u, { ...chinh, so_buoi: 1 }, '2027-01-24');
      assert(day() === chi('1,1'), `lần cuối: ${day()}`);
    });
  });

  check('FinalMt0-2i · lớp hai GV: mỗi GV nhận một tin ghi đúng kỹ năng mình dạy, bấm mở đúng PA của mình, trước và sau khi HV sang FT', () => {
    thu('2027-01-13', () => {
      const x = dungLop(), [sid] = x.l.sids;
      ra(x.l.classId, sid, 'fast_track', x.ft, '2027-01-25'); nhap(sid, deu('BE', 55));
      const pa = paCua(sid), gv = [...new Set(pa.map((p) => p.performer_user_id as number))];
      assert(gv.length > 1, `chỉ ${gv.length} GV`);
      const xet = (luc: string) => { for (const u of gv) {
        xoaNho();
        const cua = pa.filter((p) => p.performer_user_id === u), tin = (thongBao.thongBaoCua(u) as any[]).filter((n) => n.kind === 'bo_tro_mien_phi' && n.student_id === sid);
        assert(tin.length === 1, `${luc} GV ${u}: ${tin.length} tin`);
        const duong = d.duongThongBao(tin[0]) ?? '';
        assert(cua.some((p) => duong === d.duongHoSoHocVien(sid, { caseId: p.case_id })), `${luc}: ${JSON.stringify([tin[0].entity_type, duong])}`);
        assert(tin[0].body.includes(` · ${d.chuMonTruot('BE', cua.map((p) => p.topic))} · `), `${luc}: ${tin[0].body}`);
        assert(cua.every((p) => cases.caseDetail(loadPrincipal(u), p.case_id)), `${luc}: không mở được Case`);
        assert(hoSo.studentProfile(loadPrincipal(u), sid), `${luc}: không mở được hồ sơ`);
      } };
      xet('trước');
      doiNgay('2027-01-25'); lenh.thiHanhLenhDenHan('2027-01-25'); xet('sau');
    });
  });

  check('FinalMt0-2l · lớp hai GV: việc Kết quả PA và "PA đang chạy" của mỗi GV đứng tên chính GV đó, đủ mọi PA mình dạy; PA giữ Mini Test là dòng Ghi Mini Test; Head thấy mỗi PA một dòng (Đợt 11 · Việc 7)', () => {
    thu('2027-01-13', () => {
      const x = dungLop(), [sid] = x.l.sids;
      ra(x.l.classId, sid, 'fast_track', x.ft, '2027-01-25'); nhap(sid, deu('BE', 55));
      const pa = paCua(sid), gv = [...new Set(pa.map((p) => p.performer_user_id as number))];
      assert(gv.length > 1 && gv.some((u) => pa.filter((p) => p.performer_user_id === u).length > 1), 'tiền đề: có GV dạy hai PA');
      const viec = (p: any, them: object = {}) => { xoaNho(); return (myWork(p, them).items as any[]).filter((i) => i.studentId === sid && ['ghi_ket_qua_pa', 'mini_test'].includes(i.group)); };
      for (const u of gv) {
        const cua = pa.filter((p) => p.performer_user_id === u).map((p) => p.id).sort(), p = loadPrincipal(u);
        xoaNho();
        const chay = (tongQuan.sapToiCuaGv(p).paDangChay as any[]).filter((r) => r.studentId === sid).map((r) => r.paId).sort();
        assert(chay.join() === cua.join(), `đang chạy GV ${u}: ${chay} / ${cua}`);
      }
      for (const ngay of ['2027-01-24', '2027-01-26']) {
        doiNgay(ngay);
        for (const u of gv) {
          const v = viec(loadPrincipal(u));
          const cua = pa.filter((p) => p.performer_user_id === u).map((p) => p.id).sort().join();
          assert(v.filter((i) => i.mine).map((i) => i.paId).sort().join() === cua && v.every((i) => (i.mine ? i.ownerId === u && !i.lamThay : i.ownerId !== u)), `${ngay} GV ${u}: ${JSON.stringify(v.map((i) => [i.group, i.mine, i.ownerId, i.lamThay, i.paId]))}`);
        }
        const h = viec(QL, { nguoi: 'tat-ca' });
        assert(h.length === pa.length && h.filter((i) => i.group === 'mini_test').length === 1, `${ngay} Head: ${JSON.stringify(h.map((i) => [i.group, i.paId]))}`);
      }
    });
  });

  // ------------------------------------------------------------------ Việc 4 · hạn chấm Final + việc chấm MT0
  const scoreDebt: any = await import('../worklist/scoreDebt.ts');
  const canCham: any = await import('../cham/canCham.ts');
  /** Lúc Head chốt (hoặc chọn lại) Lên FT của HV = dòng lịch sử MT0 tạo / mở lại. */
  const chotLuc = (sid: number, luc: string) => { conn.prepare(`UPDATE attempt_schedule_history SET created_at = ? WHERE attempt_id = ? AND action IN ('created', 'reopened')`).run(luc, mt0Cua(sid)[0].id); xoaNho(); };
  const no = (classId: number, nay: string, aid?: number) => { xoaNho(); return (scoreDebt.scoreDebtCells(QL, nay, null, [classId]) as any[]).filter((c) => !aid || c.attemptId === aid); };
  const hanFinal = (l: { classId: number; sids: number[] }, nay = '2027-01-20') => [...new Set(l.sids.flatMap((s) => no(l.classId, nay, finalCua(s)).map((c) => c.han)))].join();
  const hanLich = (classId: number, tuan: string, nay: string) => { xoaNho(); return canCham.lichTest(QL, ky(tuan), null, nay, { classId }).lop.filter((x: any) => x.kind === 'final').map((x: any) => x.han).join(); };

  check('FinalMt0-4a · hạn chấm Final: lớp có một HV lên FT → T2 18/01 cho cả lớp (Nợ điểm + Lịch Test); không ai → T4 20/01; Final trước mốc như cũ', () => {
    assert(d.hanTai('cham_final_len_ft').tuanLech === 1 && d.hanTai('cham_final_len_ft').thu === 2 && d.TEN_HAN.cham_final_len_ft === 'Chấm Final lớp có HV lên FT', 'hạn mặc định');
    thu('2027-01-20', () => {
      const a = taoLop('BE', '2027-01-11', 2), b = taoLop('BE', '2027-01-11', 2), c = taoLop('BE', '2026-12-28', 2);
      lenFt(a.sids[0]); chotLuc(a.sids[0], '2027-01-08T03:00:00.000Z');
      lenFt(c.sids[0]); chotLuc(c.sids[0], '2026-12-24T03:00:00.000Z');
      assert(hanFinal(a) === '2027-01-18', `có HV lên FT: ${hanFinal(a)}`);
      assert(hanFinal(b) === '2027-01-20', `không ai: ${hanFinal(b)}`);
      assert(hanFinal(c) === '2027-01-06', `Final 28/12: ${hanFinal(c)}`);
      assert(hanLich(a.classId, '2027-01-11', '2027-01-20') === '2027-01-18' && hanLich(b.classId, '2027-01-11', '2027-01-20') === '2027-01-20', `Lịch Test ${hanLich(a.classId, '2027-01-11', '2027-01-20')} ${hanLich(b.classId, '2027-01-11', '2027-01-20')}`);
      assert(no(a.classId, '2027-01-25', mt0Cua(a.sids[0])[0].id).every((x) => x.han === '2027-01-27'), 'MT0 vẫn T4 tuần sau');
      conn.prepare('UPDATE assessment_attempts SET deadline_override = ? WHERE id = ?').run('2027-01-22', finalCua(a.sids[1]));
      assert(no(a.classId, '2027-01-20', finalCua(a.sids[1])).every((x) => x.han === '2027-01-22'), 'hạn đặt tay phải thắng');
    });
  });

  check('FinalMt0-4b · chốt Lên FT sau khi thi Final: tới hết T2 18/01 → rút về T2; chốt T3 19/01 → vẫn T4 20/01; bỏ Lên FT → về T4', () => {
    thu('2027-01-20', () => {
      const l = taoLop('BE', '2027-01-11', 2), sid = l.sids[0];
      lenFt(sid); chotLuc(sid, '2027-01-18T10:00:00.000Z');
      assert(hanFinal(l) === '2027-01-18', `chốt T2: ${hanFinal(l)}`);
      chotLuc(sid, '2027-01-18T18:30:00.000Z');   // 01:30 T3 19/01 giờ VN
      assert(hanFinal(l) === '2027-01-20', `chốt T3: ${hanFinal(l)}`);
      chotLuc(sid, '2027-01-08T03:00:00.000Z');
      loTrinh.ghiLoTrinhTiep(QL, sid, { huong: 'hoc_lai', lyDo: 'Phép kiểm' });
      assert(hanFinal(l) === '2027-01-20', `bỏ Lên FT: ${hanFinal(l)}`);
    });
  });

  check('FinalMt0-4c · lớp kết thúc trong / trước tuần MT0 (15/01, 18/01): việc chấm MT0 còn ở GV lớp cũ, nhập được; MT0 đã huỷ không quay lại; lớp luật cũ cũng vậy (N476)', () => {
    for (const kt of ['2027-01-15', '2027-01-18']) thu('2027-01-20', () => {
      const l = taoLop('BE', '2027-01-11', 2), [a, b] = l.sids;
      MON('BE').forEach((m, i) => ganGv(l.classId, GVS[i % 3], m)); ganGv(l.classId, GVS[0], null);
      lenFt(a); lenFt(b);
      const mA = mt0Cua(a)[0].id, mB = mt0Cua(b)[0].id;
      loTrinh.ghiLoTrinhTiep(QL, b, { huong: 'hoc_lai', lyDo: 'Phép kiểm' });
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${kt}T09:00:00.000Z`, l.classId);
      const c = no(l.classId, '2027-01-20', mA);
      assert(c.length >= 4 && c.every((x) => x.chamCheo ? x.skill === 'speaking' : GVS.slice(0, 3).includes(x.userId)), `${kt}: ${JSON.stringify(c)}`);
      assert(!no(l.classId, '2027-01-20', mB).length, 'MT0 đã huỷ quay lại');
      const gv = c.find((x) => x.skill === 'listening').userId;
      xoaNho();
      const viec = (myWork(loadPrincipal(gv), {}).items as any[]).filter((i) => i.group === 'score' && (i.studentId === a || (i.emIds ?? []).includes(a)));
      assert(viec.length > 0, `${kt}: Công việc của GV không có bài MT0`);
      attempts.saveScore(loadPrincipal(gv), mA, 'listening', { band: 5 });
      assert(!no(l.classId, '2027-01-20', mA).some((x) => x.skill === 'listening'), 'nhập xong vẫn nợ');
    });
    thu('2026-12-30', () => {
      const l = taoLop('BE', '2026-12-28'), [a] = l.sids;
      lenFt(a);
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = '2026-12-28T09:00:00.000Z' WHERE id = ?`).run(l.classId);
      assert(no(l.classId, '2026-12-30', mt0Cua(a)[0].id).length > 0, 'lớp luật cũ kết thúc đúng tuần MT0: mất việc chấm');
    });
  });

  // ------------------------------------------------------------------ Việc 5 · tuần vào FT điền sẵn, chữ
  const luat: any = await import('../classes/luatLoTrinh.ts');
  check('FinalMt0-5a · tuần điền sẵn: cùng lớp BE Final 11/01 → dòng Lên FT 25/01, dòng Lên ELE 18/01; Final 28/12 → 04/01 cả hai; Pre FOU như cũ', () => {
    const tuan = (ma: string, huong: string, tuanFinal: string | null, dau = '2027-01-11') => {
      const tuanChon = [...Array(6)].map((_, i) => new Date(Date.parse(dau) + (i + 1) * 7 * 86_400_000).toISOString().slice(0, 10));
      return d.tuanVaoLopMacDinh({ ma, huong, tuanFinal, tuanChon });
    };
    assert(tuan('BE', 'fast_track', '2027-01-11') === '2027-01-25', tuan('BE', 'fast_track', '2027-01-11'));
    assert(tuan('BE', 'len_lop', '2027-01-11') === '2027-01-18' && tuan('BE', '', '2027-01-11') === '2027-01-18', 'lên ELE');
    assert(tuan('BE', 'fast_track', '2026-12-28', '2026-12-28') === '2027-01-04' && tuan('BE', 'len_lop', '2026-12-28', '2026-12-28') === '2027-01-04', 'Final 28/12');
    assert(tuan('PREFOU', 'fast_track', '2027-01-11') === '2027-01-18', 'Pre FOU');
    assert(tuan('ELE', 'fast_track', '2027-01-11', '2027-01-25') === '2027-02-01', 'chốt muộn: tuần gần nhất sau đó');
    assert(tuan('ELE', 'fast_track', '2027-03-15') === '2027-02-22', 'Final còn xa: tuần cuối danh sách');
    assert(tuan('BE', 'fast_track', null) === '2027-01-18', 'chưa có tuần Final');
  });

  check('FinalMt0-5b · xem trước Chuyển lớp lên FT: MT0 tự xếp tuần sau Final (18/01), chốt muộn → tuần này; lớp Final 28/12 giữ tuần Final', () => {
    const xem = (tuanFinal: string, nay: string) => thu(nay, () => {
      const l = taoLop('BE', tuanFinal), ft = lopDich('FT', true);
      return luat.xemChuyenLop(QL, l.sids[0], ft).mt0?.tuXep;
    });
    assert(xem('2027-01-11', '2027-01-13') === d.tuanLich('2027-01-18', '2027-01-13'), xem('2027-01-11', '2027-01-13'));
    assert(xem('2027-01-11', '2027-01-27') === d.tuanLich('2027-01-25', '2027-01-27'), xem('2027-01-11', '2027-01-27'));
    assert(xem('2026-12-28', '2026-12-30') === d.tuanLich('2026-12-28', '2026-12-30'), xem('2026-12-28', '2026-12-30'));
    /* N347: theo tuần vào FT đang chọn; giữa khoá trước cửa sổ Chốt lộ trình cũng có MT0. */
    const theo = (nay: string, vao: string, luong?: boolean) => thu(nay, () => {
      const l = taoLop('BE', '2027-01-11'), x = luat.xemChuyenLop(QL, l.sids[0], lopDich('FT', true), luong);
      return d.khiChuyenTheoTuan(x.khiChuyen, x.mt0, vao).find((c: string) => c.startsWith('MT0')) ?? null;
    });
    for (const [nay, vao, w] of [['2027-01-13', '2027-01-18', '2027-01-18'], ['2027-01-13', '2027-01-25', '2027-01-18'], ['2027-01-13', '2027-02-01', '2027-01-25'], ['2027-01-13', '2027-01-13', '2027-01-11'], ['2026-12-22', '2027-01-04', '2026-12-28']]) {
      assert(theo(nay, vao) === `MT0 làm đầu vào, tự xếp ${d.tuanLich(w, nay)}`, `${nay} vào ${vao}: ${theo(nay, vao)}`);
    }
    assert(theo('2027-01-06', '2027-01-18', false) === null, 'bỏ "Theo luồng"');
  });

  check('FinalMt0-5c · tóm tắt chân Cuối khoá đếm Case bổ trợ của HV BE lên FT (mỗi kỹ năng trượt một Case), luật cũ không đếm', () => {
    const mon = MON('BE').map((skill) => ({ skill, ratio: 0.55 }));
    const dem = (tuanFinalLop: string) => d.tacDongChot([{ huong: 'fast_track', toFt: true, kyVong: null, goiY: d.goiYCuoiKhoa({ ct: 'BE', tyLe: 0.55, monTruot: mon.map((m) => m.skill), mon, tuanFinalLop }) }]).caseBoTro;
    assert(dem('2027-01-11') === mon.length && dem('2026-12-28') === 0, `${dem('2027-01-11')} ${dem('2026-12-28')}`);
  });
  check('FinalMt0-5d · nhãn Kết quả của HV ELE 65 %: Final 11/01 → "lên + bổ trợ"; Final 28/12 → "lên" như cũ', () => {
    const nhan = (tuanFinalLop: string) => d.ketQuaGanNhat({ mode: 'ratio', attemptLabel: 'Final', attemptKind: 'final', sosLevel: 1, provisional: false, scored: 4, required: 4, failed: 1,
      overall: null, expectation: null, belowSkills: [], failedSkills: [{ skill: 'listening', score: 5, total: 10 }], chuongTrinh: 'ELE', tyLeTong: 0.65, attemptWeekStart: '2027-01-04', tuanFinalLop }).dong1;
    assert(/bổ trợ/.test(nhan('2027-01-11')) && !/bổ trợ/.test(nhan('2026-12-28')), `${nhan('2027-01-11')} | ${nhan('2026-12-28')}`);
  });

  check('FinalMt0-5e · hồ sơ HV: Head đã quyết Lên FT thì ghi "Lên FT", không ghi tên lớp kế', () => {
    const nhan = (huong: string) => d.chuHopKetLuan({ ct: 'BE', tyLe: 0.55, scored: 4, required: 4, mon: [], goiY: d.goiYCuoiKhoa({ ct: 'BE', tyLe: 0.55, monTruot: ['listening'], tuanFinalLop: '2027-01-11' }),
      quyetDinh: { huong, luc: '2027-01-14T08:00:00Z' }, ketLuanFt: null, homNay: '2027-01-14' }).nhan as string;
    assert(/^Head đã quyết: Lên FT \+ bổ trợ · /.test(nhan('fast_track')) && /^Head đã quyết: Lên ELE/.test(nhan('len_lop')), `${nhan('fast_track')} | ${nhan('len_lop')}`);
  });

  check('FinalMt0-4e · hộp Kết thúc lớp biết lớp thường giữ HV đã chốt, lớp FT kết thúc học mọi HV', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11', 2), ft = lopDich('FT', true);
      assert(xoaKt.xemXoaKetThuc(QL, l.classId).giuHvDaChot === true && xoaKt.xemXoaKetThuc(QL, ft).giuHvDaChot === false, 'cờ giữ HV');
    });
  });

  // ------------------------------------------------------------------ Việc 6 · MT0 ở Kế hoạch Test
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const khHt: any = await import('../keHoach/hoanTacLich.ts');
  const KN = ['listening', 'reading', 'writing', 'speaking'];
  const caTuan = (w: string) => Object.fromEntries(KN.map((k) => [k, ky(w)]));
  const cyc = (sid: number) => get(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY id DESC`, sid);
  const xepTay = (classId: number, sid: number, w: string, them: object = {}) => { xoaNho(); return kh.xepMoiThuong(QL, { classId, studentId: sid, kind: 'mt0', tuan: caTuan(w), ...them }); };
  const xepFt = (sid: number, w: string, them: object = {}) => { xoaNho(); return kh.xepMoi(QL, { studentId: sid, attemptNo: 0, tuan: caTuan(w), ...them }); };
  /** Lớp FT LT1 học từ `dau`, `n` HV vào thẳng (chưa có đầu vào); `mt1` = tuần MT1 xếp cho HV đầu. */
  const taoFt = (n: number, dau: string, mt1?: string) => {
    const classId = lopDich('FT', true, dau);
    const sids = Array.from({ length: n }, (_, i) => {
      const tag = `FT-${++seq}-${i}`, now = new Date().toISOString();
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
        .run(`PISA-${tag}`, `Học viên ${tag}`, `hoc vien ${tag.toLowerCase()}`, MB, now).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, dau, now);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, target_score, started_at, start_period_id, status, created_at) VALUES (?, 1, 'LT1', 6, ?, ?, 'active', ?)`).run(sid, dau, ky(dau), now);
      return sid;
    });
    if (mt1) kh.xepMoi(QL, { studentId: sids[0], attemptNo: 1, tuan: caTuan(mt1) });
    return { classId, sids };
  };
  const cham = (aid: number, band: number) => { for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) attempts.saveScore(P.admin, aid, k, { band }); };
  const lo = (classId: number, sids: number[], w: string, them: object) => { xoaNho(); return kh.xepHangLoat(QL, { classId, studentIds: sids, tuan: caTuan(w), ...them }); };

  check('FinalMt0-6a · xếp tay MT0 cho HV ELE chưa chọn Lên FT: một MT0 dấu tay, hướng của HV không đổi; chốt Lên FT dùng luôn MT0 đó; đổi về lên lớp thường thì MT0 còn nguyên', () => {
    thu('2027-01-06', () => {
      const l = taoLop('ELE', '2027-01-11'), [sid] = l.sids;
      const huong = () => JSON.stringify([get('SELECT huong FROM lo_trinh_tiep_theo WHERE student_id = ?', sid)?.huong ?? null, get('SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE student_id = ?', sid).n]);
      const truoc = huong();
      xepTay(l.classId, sid, '2027-01-18');
      const m = mt0Cua(sid);
      assert(m.length === 1 && m[0].attempt_no === 0 && m[0].plan_source === 'manual' && tuanCua(m[0].id) === '2027-01-18' && huong() === truoc, JSON.stringify(m));
      assert(get(`SELECT COUNT(*) n FROM attempt_skills WHERE attempt_id = ? AND plan_source = 'manual' AND required = 1`, m[0].id).n === 4, 'bốn môn dấu tay');
      lenFt(sid); xoaNho();
      assert(mt0Cua(sid).length === 1 && mt0Cua(sid)[0].id === m[0].id && tuanMt0(sid) === '2027-01-18', 'chọn Lên FT: dùng MT0 đó');
      loTrinh.ghiLoTrinhTiep(QL, sid, { huong: 'hoc_lai' }); xoaNho();
      assert(mt0Cua(sid)[0].status === 'planned' && tuanMt0(sid) === '2027-01-18', `đổi hướng: ${JSON.stringify(mt0Cua(sid))}`);
    });
  });

  check('FinalMt0-6j · MT0 xếp tay của HV chưa chọn hướng là MT0 thường ở lưới (không mờ "không dùng"); chọn học lại thì mới "không dùng"', () => {
    thu('2027-01-06', () => {
      const l = taoLop('ELE', '2027-01-11'), [sid] = l.sids;
      const o = () => { xoaNho(); return kh.luoiThuong(QL, l.classId).hang.find((h: any) => h.studentId === sid).mt0; };
      xepTay(l.classId, sid, '2027-01-18');
      assert(o()?.khongDung === false, `chưa chọn hướng: ${JSON.stringify(o())}`);
      loTrinh.ghiLoTrinhTiep(QL, sid, { huong: 'hoc_lai' });
      assert(o()?.khongDung === true, 'chọn học lại');
    });
  });

  check('FinalMt0-6b · MT0 máy tạo vẫn huỷ khi đổi hướng; xoá MT0 rồi xếp lại vẫn một dòng; hai người cùng bấm chỉ có một MT0', () => {
    thu('2027-01-06', () => {
      const l = taoLop('BE', '2027-01-11', 2), [a, b] = l.sids;
      lenFt(a); xoaNho();
      loTrinh.ghiLoTrinhTiep(QL, a, { huong: 'hoc_lai' });
      assert(mt0Cua(a)[0].status === 'cancelled', 'máy tạo thì máy huỷ');
      xepTay(l.classId, a, '2027-01-25');
      assert(mt0Cua(a).length === 1 && mt0Cua(a)[0].status === 'planned' && mt0Cua(a)[0].plan_source === 'manual' && tuanMt0(a) === '2027-01-25', JSON.stringify(mt0Cua(a)));
      xepTay(l.classId, b, '2027-01-18');
      const e = loi(() => xepTay(l.classId, b, '2027-01-18'));
      assert(e?.status === 400 && /đã có MT0/.test(e.message) && mt0Cua(b).length === 1, `bấm lần hai: ${e?.message}`);
      attempts.xoaLuot(QL, mt0Cua(b)[0].id); xoaNho();
      const daXoa = kh.luoiThuong(QL, l.classId).hang.find((h: any) => h.studentId === b).mt0;
      assert(daXoa?.attemptId === mt0Cua(b)[0].id && Object.values(daXoa.kn).every((o: any) => o.trangThai === 'khong-yeu-cau'), `ô đã xoá: ${JSON.stringify(daXoa)}`);
      attempts.duaLaiCaLuot(QL, mt0Cua(b)[0].id);
      assert(mt0Cua(b).length === 1 && tuanMt0(b) === '2027-01-18', 'khôi phục');
    });
  });

  check('FinalMt0-6c · HV FT vào thẳng: MT0 xếp tay thành đầu vào; HV đã có đầu vào thì giữ nguyên; điểm thấp 0 Case, 0 việc Phối hợp', () => {
    thu('2027-01-06', () => {
      const l = taoFt(2, '2027-01-04'), [a, b] = l.sids;
      conn.prepare(`UPDATE learning_cycles SET baseline_score = 4.5, baseline_source = 'manual' WHERE id = ?`).run(cyc(b).id);
      const demCase = () => get('SELECT (SELECT COUNT(*) FROM sos_cases) + (SELECT COUNT(*) FROM nghia_vu) n').n;
      xepFt(a, '2027-01-11'); xepFt(b, '2027-01-11');
      const m = mt0Cua(a)[0];
      assert(m.kind === 'mt0' && !m.lich_su && cyc(a).baseline_attempt_id === m.id && cyc(a).baseline_source === 'mt0', JSON.stringify(cyc(a)));
      assert(cyc(b).baseline_attempt_id === null && cyc(b).baseline_score === 4.5 && cyc(b).baseline_source === 'manual', 'đã có đầu vào: giữ');
      const truoc = demCase(); cham(m.id, 2);
      assert(demCase() === truoc, 'điểm thấp không sinh việc');
      xoaNho();
      const h = kh.luoiFT(QL, l.classId).hang.find((x: any) => x.studentId === a);
      assert(h.mt0.ovr === 2 && h.mt0.trangThaiDot === 'xong' && h.mt0.kyVong === null && h.soKeTiep === 1, JSON.stringify(h.mt0).slice(0, 300));
    });
  });

  check('FinalMt0-6m · xoá rồi khôi phục giữ đúng tuần, kể cả khi MT0 nằm sau MT1 (xoá MT0, xoá MT1, xoá một kỹ năng)', () => {
    thu('2027-01-06', () => {
      const l = taoFt(1, '2027-01-04', '2027-01-18'), [a] = l.sids;
      skillSch.clearScoringModeCache();   // id lớp dùng lại sau ROLLBACK của phép trước
      xepFt(a, '2027-01-25', { force: true });
      const mt0 = mt0Cua(a)[0].id, mt1 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock'`, a).id;
      for (const [id, tuan] of [[mt0, '2027-01-25'], [mt1, '2027-01-18']]) {
        const truoc = tuanCua(id), x = attempts.xoaLuot(QL, id); xoaNho();
        attempts.duaLaiCaLuot(QL, id, x.kyNang); xoaNho();
        assert(truoc === tuan && tuanCua(id) === tuan && !(conn.prepare('SELECT planned_period_id w FROM attempt_skills WHERE attempt_id = ?').all(id) as any[]).some((r) => r.w === null), `${id}: ${truoc} → ${tuanCua(id)}`);
      }
      skillSch.setSkillScope(QL, mt0, 'speaking', false, null); xoaNho();
      skillSch.setSkillScope(QL, mt0, 'speaking', true, null);
      assert(get(`SELECT planned_period_id w FROM attempt_skills WHERE attempt_id = ? AND skill = 'speaking'`, mt0).w === ky('2027-01-25'), 'một kỹ năng');
    });
  });

  check('FinalMt0-6d · MT0 phải trước MT1: chỉ hỏi lại, đồng ý thì xếp được, MT1 không đổi; "MT mới" không bao giờ ra MT0', () => {
    thu('2027-01-06', () => {
      const l = taoFt(2, '2027-01-04', '2027-01-18'), [a, b] = l.sids;
      const e = loi(() => xepFt(a, '2027-01-25'));
      assert(e?.status === 400 && /MT0 phải trước MT1/.test(e.message) && !mt0Cua(a).length, e?.message);
      xepFt(a, '2027-01-25', { force: true });
      const mt1 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock'`, a).id;
      assert(tuanMt0(a) === '2027-01-25' && tuanCua(mt1) === '2027-01-18', 'MT1 giữ');
      const r = lo(l.classId, [b], '2027-01-25', { attemptNo: 'moi' });
      assert(r.daLuu === 1 && !mt0Cua(b).length && get(`SELECT attempt_no n FROM assessment_attempts WHERE student_id = ?`, b).n === 1, JSON.stringify(r));
    });
  });

  check('FinalMt0-6e · xếp nhiều với đợt MT0 (FT và lớp thường): chưa có → tạo, có lịch → dời, đã có điểm → không xếp được; sau MT1 → cảnh báo', () => {
    thu('2027-01-06', () => {
      const bo = (r: any, sid: number) => r.dong.find((x: any) => x.studentId === sid);
      const f = taoFt(4, '2027-01-04', '2027-01-18'), [a, b, c, dd] = f.sids;
      xepFt(b, '2027-01-11'); xepFt(c, '2027-01-11'); cham(mt0Cua(c)[0].id, 5);
      const xem = lo(f.classId, [a, b, c, dd], '2027-01-25', { attemptNo: 0, xemTruoc: true });
      assert(bo(xem, dd).viec === 'tao' && bo(xem, b).viec === 'doi' && /MT0 đã có điểm/.test(JSON.stringify(bo(xem, c))) && /MT0 phải trước MT1/.test(JSON.stringify(bo(xem, a))), JSON.stringify(xem.dong).slice(0, 900));
      const chu = [dd, b].map((s) => d.nhanSeXep(bo(xem, s), null).chu);
      assert(chu.join(' | ').replace(/ 2027/g, '') === 'MT0 · W4 JAN | MT0 · W2 JAN → W4 JAN', `cột Sẽ xếp: tên đợt, dời thì ghi cả tuần cũ: ${chu.join(' | ')}`);
      const tuanC = tuanMt0(c);
      const luu = lo(f.classId, [b, c, dd], '2027-01-25', { attemptNo: 0 });
      assert(luu.daLuu === 2 && tuanMt0(b) === '2027-01-25' && tuanMt0(dd) === '2027-01-25' && tuanMt0(c) === tuanC, JSON.stringify([luu.daLuu, luu.dong.map((x: any) => [x.hanhDong, x.loi]), tuanMt0(b), mt0Cua(dd).length]));
      const t = taoLop('ELE', '2027-01-11', 2);
      xepTay(t.classId, t.sids[0], '2027-01-18');
      const lt = lo(t.classId, t.sids, '2027-01-25', { kind: 'mt0' });
      assert(lt.daLuu === 2 && t.sids.every((s) => mt0Cua(s).length === 1 && tuanMt0(s) === '2027-01-25'), JSON.stringify([lt.daLuu, lt.dong.map((x: any) => [x.hanhDong, x.loi, x.bai[0]?.cau])]));
    });
  });

  check('FinalMt0-6f · lưới: cột MT0 của lớp ELE luôn có kèm tuần đề xuất, lớp FT chỉ khi có HV có MT0; Pre FOU không có và không xếp được; không quyền → 403', () => {
    thu('2027-01-06', () => {
      const e = taoLop('ELE', '2027-01-11'), pre = taoLop('PREFOU', '2027-01-11'), f = taoFt(2, '2027-01-04');
      assert(kh.luoiThuong(QL, e.classId).cotMt0?.deXuat === '2027-01-18', JSON.stringify(kh.luoiThuong(QL, e.classId).cotMt0));
      assert(kh.luoiThuong(QL, pre.classId).cotMt0 === null && loi(() => xepTay(pre.classId, pre.sids[0], '2027-01-18'))?.status === 400, 'Pre FOU');
      assert(kh.luoiFT(QL, f.classId).cotMt0 === null, 'FT chưa ai có');
      xepFt(f.sids[0], '2027-01-11'); xoaNho();
      const g = kh.luoiFT(QL, f.classId);
      assert(g.cotMt0 && !g.cot.includes(0) && g.hang.find((h: any) => h.studentId === f.sids[1]).mt0 === null, 'FT có một HV');
      attempts.huyLuot(QL, mt0Cua(f.sids[0])[0].id, { lyDo: 'Phép kiểm' }); xoaNho();
      const h = kh.luoiFT(QL, f.classId);
      assert(h.cotMt0 && h.hang.find((x: any) => x.studentId === f.sids[0]).mt0?.huy === mt0Cua(f.sids[0])[0].id, 'đã huỷ vẫn thấy');
      const gv = loadPrincipal(GVS[0]);
      for (const fn of [() => kh.xepMoi(gv, { studentId: f.sids[1], attemptNo: 0, tuan: caTuan('2027-01-11') }), () => kh.xepMoiThuong(gv, { classId: e.classId, studentId: e.sids[0], kind: 'mt0', tuan: caTuan('2027-01-18') }),
        () => kh.xepHangLoat(gv, { classId: f.classId, attemptNo: 0, studentIds: [f.sids[1]], tuan: caTuan('2027-01-11') })]) assert(loi(fn)?.status === 403, `không quyền: ${loi(fn)?.message}`);
    });
  });

  check('FinalMt0-6g · Hoàn tác sau khi xếp MT0 cho HV FT: lượt mất, đầu vào về trống', () => {
    thu('2027-01-06', () => {
      const { sids: [a] } = taoFt(1, '2027-01-04');
      const r = khHt.emCoHoanTac(QL, true, { studentId: a }, () => kh.xepMoi(QL, { studentId: a, attemptNo: 0, tuan: caTuan('2027-01-11') }));
      assert(r.dao && cyc(a).baseline_attempt_id === mt0Cua(a)[0].id, 'tiền đề');
      khHt.hoanTacXep(QL, r.dao);
      assert(!mt0Cua(a).length && cyc(a).baseline_attempt_id === null && cyc(a).baseline_source === null, JSON.stringify(cyc(a)));
    });
  });

  check('FinalMt0-4d · MT0 xếp tay của HV chưa chọn Lên FT không rút hạn chấm Final; chọn Lên FT tới hết T2 18/01 thì rút, chọn T3 thì giữ T4; đổi sang học lại thì về T4', () => {
    thu('2027-01-20', () => {
      const l = taoLop('ELE', '2027-01-11', 2), sid = l.sids[0];
      const chonLuc = (luc: string) => { conn.prepare('UPDATE lo_trinh_tiep_theo SET updated_at = ? WHERE student_id = ?').run(luc, sid); xoaNho(); };
      xepTay(l.classId, sid, '2027-01-18');
      assert(hanFinal(l) === '2027-01-20', `chưa chọn hướng: ${hanFinal(l)}`);
      lenFt(sid); chonLuc('2027-01-18T10:00:00.000Z');
      assert(hanFinal(l) === '2027-01-18', `chọn T2: ${hanFinal(l)}`);
      chonLuc('2027-01-18T18:30:00.000Z');   // 01:30 T3 19/01 giờ VN
      assert(hanFinal(l) === '2027-01-20', `chọn T3: ${hanFinal(l)}`);
      loTrinh.ghiLoTrinhTiep(QL, sid, { huong: 'hoc_lai' });
      assert(hanFinal(l) === '2027-01-20' && mt0Cua(sid)[0].status === 'planned', `học lại: ${hanFinal(l)}`);
    });
  });

  check('FinalMt0-6k · xoá MT0 của HV FT: đầu vào về trống, khôi phục thì nối lại; đầu vào nhập tay không đổi; xoá MT0 ở lớp thường rồi lên FT thì không thành đầu vào, khôi phục mới thành', () => {
    thu('2027-01-06', () => {
      const { sids: [a, b] } = taoFt(2, '2027-01-04');
      conn.prepare(`UPDATE learning_cycles SET baseline_score = 4.5, baseline_source = 'manual' WHERE id = ?`).run(cyc(b).id);
      for (const s of [a, b]) xepFt(s, '2027-01-11');
      const dv = (s: number) => `${cyc(s).baseline_attempt_id === mt0Cua(s)[0].id ? 'mt0' : cyc(s).baseline_attempt_id}·${cyc(s).baseline_source}`;
      assert(dv(a) === 'mt0·mt0' && dv(b) === 'null·manual', `tiền đề ${dv(a)} ${dv(b)}`);
      for (const s of [a, b]) attempts.xoaLuot(QL, mt0Cua(s)[0].id);
      assert(dv(a) === 'null·null' && dv(b) === 'null·manual' && cyc(b).baseline_score === 4.5, `xoá: ${dv(a)} ${dv(b)}`);
      for (const s of [a, b]) attempts.duaLaiCaLuot(QL, mt0Cua(s)[0].id);
      assert(dv(a) === 'mt0·mt0' && dv(b) === 'null·manual', `khôi phục: ${dv(a)} ${dv(b)}`);
      const l = taoLop('BE', '2027-01-11'), [c] = l.sids, ft = lopDich('FT', true);
      xepTay(l.classId, c, '2027-01-18'); attempts.xoaLuot(QL, mt0Cua(c)[0].id); xoaNho();
      luat.apDungMotDong(QL, { sid: c, ngay: '2027-01-06', toClassId: ft }); xoaNho();
      assert(cyc(c).route && mt0Cua(c)[0].cycle_id === cyc(c).id && dv(c) === 'null·null', `lên FT: ${cyc(c).route} ${dv(c)}`);
      attempts.duaLaiCaLuot(QL, mt0Cua(c)[0].id);
      assert(dv(c) === 'mt0·mt0', `khôi phục ở FT: ${dv(c)}`);
    });
  });

  check('FinalMt0-6l · xếp nhiều MT0 lớp thường hỏi đúng như xếp một HV: HV thi bù Final muộn có "sớm nhất" riêng, quá xa thì hỏi "muộn nhất"; lớp luật cũ như cũ', () => {
    thu('2027-01-06', () => {
      const l = taoLop('ELE', '2027-01-11', 2), [a, b] = l.sids;
      attempts.setPlanningWeek(QL, finalCua(b), ky('2027-01-18'));
      const cau = (r: any, sid: number) => r.dong.find((x: any) => x.studentId === sid).bai[0]?.cau ?? null;
      const xem = (w: string) => { const r = lo(l.classId, [a, b], w, { kind: 'mt0', xemTruoc: true }); return [cau(r, a), cau(r, b)]; };
      const mot = (sid: number, w: string) => loi(() => xepTay(l.classId, sid, w))?.message ?? null;
      const giong = (c: string | null, m: string | null) => c ? !!m?.startsWith(c) : m === null;
      const x18 = xem('2027-01-18'), x08 = xem('2027-02-01');
      assert(x18[0] === null && /MT0 sớm nhất/.test(x18[1] ?? ''), `tuần 18/01: ${x18}`);
      assert(/MT0 muộn nhất/.test(x08[0] ?? '') && x08[1] === null, `tuần 01/02: ${x08}`);
      assert(giong(x18[1], mot(b, '2027-01-18')) && giong(x08[0], mot(a, '2027-02-08')), `xếp một HV: ${mot(b, '2027-01-18')} | ${mot(a, '2027-02-08')}`);
      const r = lo(l.classId, [a, b], '2027-01-18', { kind: 'mt0' });
      assert(r.daLuu === 1 && mt0Cua(a).length === 1 && !mt0Cua(b).length, JSON.stringify(r.dong.map((x: any) => [x.hanhDong, x.loi])));
      const cu = taoLop('ELE', '2026-12-28');
      const xemCu = (w: string) => cau(lo(cu.classId, cu.sids, w, { kind: 'mt0', xemTruoc: true }), cu.sids[0]);
      assert(xemCu('2026-12-28') === null && /MT0 sớm nhất/.test(xemCu('2026-12-21') ?? ''), `luật cũ: ${xemCu('2026-12-28')} | ${xemCu('2026-12-21')}`);
    });
  });

  check('FinalMt0-6h · khôi phục MT0 máy đã huỷ = MT0 của người: đổi hướng lần nữa máy không huỷ lại; tuần giữ', () => {
    thu('2027-01-06', () => {
      const { sids: [a] } = taoLop('BE', '2027-01-11');
      lenFt(a); xoaNho();
      loTrinh.ghiLoTrinhTiep(QL, a, { huong: 'hoc_lai' });
      assert(mt0Cua(a)[0].status === 'cancelled', 'tiền đề');
      attempts.reopenAttempt(QL, mt0Cua(a)[0].id); xoaNho();
      assert(mt0Cua(a)[0].status === 'planned' && tuanMt0(a) === '2027-01-18', JSON.stringify(mt0Cua(a)));
      loTrinh.ghiLoTrinhTiep(QL, a, { huong: 'hoc_lai' }); xoaNho();
      assert(mt0Cua(a)[0].status === 'planned', 'máy không huỷ lại');
    });
  });

  check('FinalMt0-6i · chuyển sang lớp cùng chương trình: MT0 xếp tay chưa điểm theo HV sang lớp mới, giữ tuần', () => {
    thu('2027-01-06', () => {
      const x = taoLop('BE', '2027-01-11'), y = taoLop('BE', '2027-01-18'), [a] = x.sids;
      xepTay(x.classId, a, '2027-01-25'); xoaNho();
      luat.apDungMotDong(QL, { sid: a, ngay: '2027-01-06', toClassId: y.classId }); xoaNho();
      const m = mt0Cua(a);
      assert(m.length === 1 && m[0].status === 'planned' && m[0].class_id === y.classId && tuanMt0(a) === '2027-01-25', JSON.stringify(m));
      assert(kh.luoiThuong(QL, y.classId).hang.find((h: any) => h.studentId === a).mt0?.attemptId === m[0].id, 'lưới lớp mới');
    });
  });

  // ------------------------------------------------------------------ Việc 7 · Head chọn tuần vào FT nào, MT0 theo tuần đó (N347, N350)
  /** Quyết định sang FT ở bối cảnh bất kỳ (`ra` = Cuối khoá). */
  const raFt = (nguon: number, sid: number, dich: number, tuan: string, boiCanh = 'cuoi-khoa', huong = 'fast_track') => {
    xoaNho();
    const kq = lenh.raLenh(QL, { lopNguonId: nguon, boiCanh, tuanChung: null, dongs: [{ studentId: sid, huong, toClassId: dich, tuan, lyDo: 'Phép kiểm', mucTieu: 6 }] });
    xoaNho();
    assert(!kq.failed.length, JSON.stringify(kq.failed));
    return kq;
  };
  const choCua = (sid: number) => get(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid);
  const lyDoCuoi = (sid: number) => get(`SELECT reason r FROM attempt_schedule_history WHERE attempt_id = ? ORDER BY id DESC LIMIT 1`, mt0Cua(sid)[0].id)?.r;

  check('FinalMt0-7a · luật thuần: sáu dòng bảng tuần vào FT → tuần MT0; luật cũ không đổi; khung tuần theo tuần vào', () => {
    const w = (tuanVao: string | null, tuanFinalCuoi = '2027-01-11', tuanFinalLop = '2027-01-11') => d.tuanMt0({ tuanFinalLop, tuanFinalCuoi, tuanVao });
    assert(w('2027-01-25') === '2027-01-18' && w('2027-01-18') === '2027-01-18' && w('2027-02-01') === '2027-01-25', `${w('2027-01-25')} ${w('2027-01-18')} ${w('2027-02-01')}`);
    assert(w('2027-01-04') === '2026-12-28' && w('2027-01-06') === '2026-12-28' && w('2027-01-13') === '2027-01-04', 'lên sớm, ngày giữa tuần');
    assert(w('2027-01-18', '2027-01-18') === '2027-01-25' && w('2027-01-25', '2027-01-18') === '2027-01-25', 'thi bù Speaking');
    assert(w(null) === '2027-01-18' && w('2027-01-25', '2026-12-28', '2026-12-28') === '2026-12-28', 'chưa có quyết định, luật cũ');
    const k = (vao: string | null, cuoi = '2027-01-11') => { const x = d.khungTuanMt0('2027-01-11', { dau: '2027-01-11', cuoi }, vao); return `${x.tuanSomNhat} ${x.tuanMuonNhat}`; };
    assert(k(null) === '2027-01-18 2027-01-25' && k('2027-02-01') === '2027-01-18 2027-02-08' && k('2027-01-04') === 'null 2027-01-11', `${k(null)} | ${k('2027-02-01')} | ${k('2027-01-04')}`);
    assert(k('2027-01-18', '2027-01-25') === '2027-02-01 2027-02-01', `muộn nhất không trước sớm nhất: ${k('2027-01-18', '2027-01-25')}`);
  });

  check('FinalMt0-7b · quyết định Lên FT vào 25/01, 18/01, 01/02 → MT0 18/01, 18/01, 25/01; vào sớm; "Ngay hôm nay"; thi bù Speaking', () => {
    thu('2027-01-05', () => {
      for (const [vao, mt0] of [['2027-01-25', '2027-01-18'], ['2027-01-18', '2027-01-18'], ['2027-02-01', '2027-01-25']]) {
        const l = taoLop('BE', '2027-01-11'), ft = lopDich('FT', true);
        raFt(l.classId, l.sids[0], ft, vao);
        assert(tuanMt0(l.sids[0]) === mt0, `${vao}: ${tuanMt0(l.sids[0])}`);
      }
      const l = taoLop('BE', '2027-01-11', 2), ft = lopDich('FT', true);
      for (const [i, vao] of ['2027-01-18', '2027-01-25'].entries()) {
        skillSch.setSkillWeek(QL, finalCua(l.sids[i]), 'speaking', ky('2027-01-18'));
        raFt(l.classId, l.sids[i], ft, vao);
        assert(tuanMt0(l.sids[i]) === '2027-01-25', `thi bù, vào ${vao}: ${tuanMt0(l.sids[i])}`);
      }
    });
    for (const [nay, vao, mt0] of [['2026-12-29', '2027-01-04', '2026-12-28'], ['2027-01-06', '2027-01-06', '2027-01-04'], ['2027-01-13', '2027-01-13', '2027-01-11']]) thu(nay, () => {
      const l = taoLop('BE', '2027-01-11'), ft = lopDich('FT', true, d.mondayOfDate(vao));
      raFt(l.classId, l.sids[0], ft, vao, nay === '2026-12-29' ? 'giua-khoa' : 'cuoi-khoa');
      assert(mt0Cua(l.sids[0]).length === 1 && tuanMt0(l.sids[0]) === mt0, `${nay} vào ${vao}: ${tuanMt0(l.sids[0])}`);
    });
  });

  check('FinalMt0-7c · Head đổi tuần vào 18/01 → 01/02 → 18/01: MT0 18/01 → 25/01 → 18/01; đổi Target không dời; dời tay hoặc đã thi thì giữ', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11', 2), [a, b] = l.sids, ft = lopDich('FT', true);
      raFt(l.classId, a, ft, '2027-01-18');
      const w = [tuanMt0(a)];
      for (const vao of ['2027-02-01', '2027-01-18']) { raFt(l.classId, a, ft, vao); w.push(tuanMt0(a)); assert(lyDoCuoi(a) === 'Theo tuần vào Fast Track', lyDoCuoi(a)); }
      assert(w.join() === '2027-01-18,2027-01-25,2027-01-18' && mt0Cua(a).length === 1, w.join());
      lenh.suaLenh(QL, choCua(a).id, { tuan: '2027-02-01' }); xoaNho();
      assert(tuanMt0(a) === '2027-01-25', `sửa quyết định: ${tuanMt0(a)}`);
      lenFt(b); assert(tuanMt0(b) === '2027-01-18', 'chưa có quyết định');
      raFt(l.classId, b, ft, '2027-02-01'); assert(tuanMt0(b) === '2027-01-25', `ra quyết định sau: ${tuanMt0(b)}`);
      attempts.setPlanningWeek(QL, mt0Cua(b)[0].id, ky('2027-02-01'));
      raFt(l.classId, b, ft, '2027-01-18'); assert(tuanMt0(b) === '2027-02-01', `dời tay: ${tuanMt0(b)}`);
      doiNgay('2027-01-26'); raFt(l.classId, a, ft, '2027-02-08'); assert(tuanMt0(a) === '2027-02-01', `tuần này đổi được: ${tuanMt0(a)}`);
      doiNgay('2027-02-08'); raFt(l.classId, a, ft, '2027-02-22'); assert(tuanMt0(a) === '2027-02-01', `tuần thi đã qua: ${tuanMt0(a)}`);
    });
  });

  check('FinalMt0-7d · lớp dời Final tới đúng hoặc qua tuần vào: MT0 về tuần sau Final mới, dời về thì về; sửa Target sau đó vẫn giữ; HV lên sớm không đổi', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11', 3), [a, b, c] = l.sids, ft = lopDich('FT', true);
      raFt(l.classId, a, ft, '2027-01-18'); raFt(l.classId, b, ft, '2027-01-25'); raFt(l.classId, c, ft, '2027-02-01');
      const w = () => { xoaNho(); return [a, b, c].map(tuanMt0).join(); };
      doiKhaiGiang(l, 7);
      assert(w() === '2027-01-25,2027-01-25,2027-01-25' && choCua(a).tuan_bat_dau === '2027-01-18', `+7: ${w()} ${choCua(a).tuan_bat_dau}`);
      lenh.suaLenh(QL, choCua(a).id, { mucTieu: 6.5 }); assert(tuanMt0(a) === '2027-01-25', `sửa Target: ${tuanMt0(a)}`);
      doiKhaiGiang(l, 14);
      assert(w() === '2027-02-01,2027-02-01,2027-02-01', `+14: ${w()}`);
      doiKhaiGiang(l, 0);
      assert(w() === '2027-01-18,2027-01-18,2027-01-25', `về: ${w()}`);
    });
    thu('2026-12-22', () => {
      const l = taoLop('BE', '2027-01-11'), ft = lopDich('FT', true, '2027-01-04');
      raFt(l.classId, l.sids[0], ft, '2027-01-04', 'giua-khoa');
      assert(tuanMt0(l.sids[0]) === '2026-12-28', `tiền đề: ${tuanMt0(l.sids[0])}`);
      doiKhaiGiang(l, 7); assert(tuanMt0(l.sids[0]) === '2026-12-28', `lên sớm: ${tuanMt0(l.sids[0])}`);
    });
  });

  check('FinalMt0-7e · giữa khoá lên FT sớm cũng có MT0: huỷ quyết định, đổi hướng, Hoàn tác thì huỷ, Khôi phục thì mở lại; lớp luật cũ và Pre FOU không có', () => {
    thu('2026-12-22', () => {
      const ft = lopDich('FT', true, '2026-12-28');
      for (const k of ['FOU', 'BE', 'ELE'] as const) {
        const l = taoLop(k, '2027-01-18'), [a] = l.sids;
        raFt(l.classId, a, ft, '2027-01-04', 'giua-khoa');
        assert(mt0Cua(a)[0]?.status === 'planned' && tuanMt0(a) === '2026-12-28', `${k}: ${JSON.stringify(mt0Cua(a).map((m) => m.status))}`);
        raFt(l.classId, a, ft, '2027-01-11', 'giua-khoa'); assert(tuanMt0(a) === '2027-01-04', `${k} đổi tuần: ${tuanMt0(a)}`);
        lenh.huyLenh(QL, choCua(a).id); xoaNho(); assert(mt0Cua(a)[0].status === 'cancelled', `${k} huỷ`);
        lenh.khoiPhucLenh(QL, [choCua(a).id]); xoaNho(); assert(mt0Cua(a)[0].status === 'planned' && tuanMt0(a) === '2027-01-04', `${k} khôi phục`);
        raFt(l.classId, a, lopDich(k, false, '2027-01-04'), '2027-01-04', 'giua-khoa', 'chuyen_lop'); assert(mt0Cua(a)[0].status === 'cancelled', `${k} đổi hướng`);
      }
      const sang = taoLop('BE', '2027-01-18'), [s] = sang.sids;
      raFt(sang.classId, s, ft, '2026-12-28', 'giua-khoa'); doiNgay('2026-12-28'); lenh.thiHanhLenhDenHan('2026-12-28'); xoaNho();
      const m = mt0Cua(s)[0];
      assert(m.status === 'planned' && tuanMt0(s) === '2026-12-21' && get('SELECT route r FROM learning_cycles WHERE id = ?', m.cycle_id).r, `sang FT: ${JSON.stringify(m)}`);
      doiNgay('2026-12-22');
      for (const [k, f] of [['BE', '2026-12-28'], ['PREFOU', '2027-01-18']] as const) {
        const l = taoLop(k, f); raFt(l.classId, l.sids[0], ft, '2027-01-04', 'giua-khoa');
        assert(!mt0Cua(l.sids[0]).length, `${k} ${f} có MT0`);
      }
    });
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11'), [a] = l.sids, ft = lopDich('FT', true);
      raFt(l.classId, a, ft, '2027-01-18', 'giua-khoa'); assert(!mt0Cua(a).length, 'trong cửa sổ, bỏ chọn "Theo luồng"');
      raFt(l.classId, a, ft, '2027-01-18'); raFt(l.classId, a, ft, '2027-02-01', 'giua-khoa');
      assert(mt0Cua(a)[0].status === 'planned' && tuanMt0(a) === '2027-01-25', `MT0 đang có dời theo: ${tuanMt0(a)}`);
    });
  });

  check('FinalMt0-7f · HV lên FT sớm không rút hạn chấm Final của lớp; thêm một HV lên FT sau Final thì rút về T2', () => {
    thu('2026-12-22', () => {
      const l = taoLop('BE', '2027-01-11', 2), [a, b] = l.sids, ft = lopDich('FT', true, '2027-01-04');
      raFt(l.classId, a, ft, '2027-01-04', 'giua-khoa'); xoaNho();
      const han = () => { xoaNho(); return [...new Set(no(l.classId, '2027-01-22', finalCua(b)).map((c) => c.han))].join(); };
      assert(han() === '2027-01-20', `chỉ có HV lên sớm: ${han()}`);
      lenFt(b); assert(han() === '2027-01-18', `có HV lên sau Final: ${han()}`);
    });
  });

  check('FinalMt0-7g · dời tay MT0 khi đã có quyết định: vào 01/02 thì muộn nhất 08/02; lên sớm không hỏi "sớm nhất"', () => {
    thu('2027-01-05', () => {
      const l = taoLop('BE', '2027-01-11'), [a] = l.sids, ft = lopDich('FT', true);
      raFt(l.classId, a, ft, '2027-02-01');
      const m = mt0Cua(a)[0].id, hoi = (w: string) => { xoaNho(); return skillSch.kiemTuanMt0Cho(m, w); };
      assert(hoi('2027-02-08') === null && /muộn nhất/.test(hoi('2027-02-15') ?? '') && /sớm nhất/.test(hoi('2027-01-11') ?? ''), `${hoi('2027-02-08')} | ${hoi('2027-02-15')} | ${hoi('2027-01-11')}`);
      const cau = (w: string) => { xoaNho(); return lo(l.classId, [a], w, { kind: 'mt0', xemTruoc: true }).dong[0].bai[0]?.cau ?? null; };
      assert(cau('2027-02-08') === null && /muộn nhất/.test(cau('2027-02-15') ?? ''), `xếp nhiều: ${cau('2027-02-08')} | ${cau('2027-02-15')}`);
    });
    thu('2026-12-22', () => {
      const l = taoLop('BE', '2027-01-11'), [a] = l.sids;
      raFt(l.classId, a, lopDich('FT', true, '2027-01-04'), '2027-01-04', 'giua-khoa');
      assert(skillSch.kiemTuanMt0Cho(mt0Cua(a)[0].id, '2026-12-21') === null, 'lên sớm');
    });
  });

  check('FinalMt0-7h · HV đã sang FT 18/01 rồi mới dời Speaking Final sang tuần 18/01: MT0 ở lộ trình FT về 25/01', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11'), [a] = l.sids, ft = lopDich('FT', true, '2027-01-18');
      raFt(l.classId, a, ft, '2027-01-18');
      doiNgay('2027-01-18'); lenh.thiHanhLenhDenHan('2027-01-18'); xoaNho();
      assert(get('SELECT route r FROM learning_cycles WHERE id = ?', mt0Cua(a)[0].cycle_id).r && tuanMt0(a) === '2027-01-18', 'tiền đề');
      skillSch.setSkillWeek(QL, finalCua(a), 'speaking', ky('2027-01-18'));
      assert(tuanMt0(a) === '2027-01-25', `MT0 ${tuanMt0(a)}`);
    });
  });

  // ------------------------------------------------------------------ Rà PR 3247
  const standing: any = await import('../students/standing.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
  const xuat: any = await import('../phanTich/xuatMt.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  /** Gợi ý của MỘT HV ở năm nơi: bảng Cuối khoá, lưới bài thi, Excel, hồ sơ, danh sách HV. */
  const gopGoiY = (classId: number, sid: number) => {
    xoaNho();
    const tu = '2026-12-07', den = '2027-02-01';
    const sheets = xuat.duLieuXuatMt(P.admin, { khung: 'thuong', chiNhanh: [], lop: [classId], thoiGian: { kieu: 'tuan', tu, den }, chiDuDiem: false, cot: 'gon' }).sheets;
    const coBt = (x: unknown) => { const c = JSON.stringify(x); assert(/lên|Lên/.test(c), `không có gợi ý: ${c.slice(0, 200)}`); return /\+ bổ trợ/.test(c); };
    return {
      cuoiKhoa: coBt(cuoiKhoa.cuoiKhoaTheoHocVien(classId).get(sid).goiY.nhanNgan),
      luoi: coBt(regular.regularSheet(P.admin, classId, 'final').rows.find((r: any) => r.studentId === sid).goiY.nhanNgan),
      excel: coBt(sheets.flatMap((x: any) => x.aoa).filter((r: any) => r.some((o: any) => /^Lên /.test(String(o))))),
      hoSo: coBt([...JSON.stringify(hanhTrinh.hanhTrinhHocVien(P.admin, sid, null)).matchAll(/"nhanNgan":"(→[^"]*)"/g)].map((m) => m[1])),
      danhSach: coBt(d.ketQuaGanNhat(standing.standingFor([sid]).get(sid)).dong1),
    };
  };

  check('FinalMt0-8a · gợi ý Cuối khoá theo tuần Final của LỚP, không theo tuần HV thi bù: năm nơi ghi giống nhau ở cả hai phía mốc', () => {
    /* [tuần Final của lớp, tuần HV thi, kỹ năng dời, có bổ trợ] */
    for (const [lopTuan, hvTuan, doi, bt] of [
      ['2026-12-28', '2027-01-04', ['speaking'], false], ['2026-12-28', '2027-01-04', KN, false], ['2027-01-04', '2026-12-28', KN, true], ['2027-01-04', '2027-01-11', ['speaking'], true],
    ] as [string, string, string[], boolean][]) {
      thu('2026-12-22', () => {
        const l = taoLop('ELE', lopTuan), [sid] = l.sids;
        for (const k of doi) skillSch.setSkillWeek(P.admin, finalCua(sid), k, ky(hvTuan), { force: true, reason: 'Phép kiểm' });
        doiNgay('2027-01-13');
        nhap(sid, { listening: 45, reading: 70, writing: 70, speaking: 70 });
        const g = gopGoiY(l.classId, sid);
        assert(Object.values(g).every((x) => x === bt), `lớp ${lopTuan}, HV ${hvTuan} (${doi.length} kỹ năng), cần ${bt}: ${JSON.stringify(g)}`);
      });
    }
  });

  check('FinalMt0-8b · khôi phục kỹ năng của MT1 vào tuần MT2 đã chiếm: về Chưa xếp, không để hai MT cùng tuần (N130), không báo lỗi', () => {
    /* MT2 trọn tuần 11/01, hoặc MT2 kéo Speaking sang 18/01 (tuần xong muộn hơn MT1 nên luật thứ tự không thấy). */
    const kq = ['2027-01-11', '2027-01-18'].map((noi) => thu('2027-01-06', () => {
      const l = taoFt(1, '2027-01-04'), [a] = l.sids;
      skillSch.clearScoringModeCache();
      kh.xepMoi(QL, { studentId: a, attemptNo: 1, tuan: { ...caTuan('2027-01-04'), writing: ky('2027-01-11') }, force: true });
      const mt1 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock'`, a).id;
      const w = () => get(`SELECT required r, planned_period_id t FROM attempt_skills WHERE attempt_id = ? AND skill = 'writing'`, mt1);
      skillSch.setSkillScope(QL, mt1, 'writing', false, null); xoaNho();
      skillSch.setSkillScope(QL, mt1, 'writing', true, null); xoaNho();
      assert(w().r === 1 && w().t === ky('2027-01-11'), 'tuần còn trống: giữ tuần cũ');
      skillSch.setSkillScope(QL, mt1, 'writing', false, null); xoaNho();
      kh.xepMoi(QL, { studentId: a, attemptNo: 2, tuan: { ...caTuan('2027-01-11'), speaking: ky(noi) }, force: true }); xoaNho();
      const e = loi(() => skillSch.setSkillScope(QL, mt1, 'writing', true, null));
      return e ? `lỗi: ${e.message}` : w().r === 1 && w().t === null ? 'chưa xếp' : `trùng tuần ${JSON.stringify(w())}`;
    }));
    assert(kq.every((x) => x === 'chưa xếp'), kq.join(' | '));
  });

  check('FinalMt0-8c · MT0 xếp mới vào tuần đã có MT khác: chặn kể cả khi "Vẫn xếp"; xếp nhiều thì dòng đó báo lỗi và không tạo MT0; tuần trống mà sau MT1 thì vẫn chỉ hỏi (N130, N340)', () => {
    thu('2027-01-06', () => {
      const l = taoFt(2, '2026-12-14', '2026-12-21'), [a, b] = l.sids;
      kh.xepMoi(QL, { studentId: a, attemptNo: 2, tuan: caTuan('2027-01-11'), force: true });
      for (const them of [{}, { force: true }, { force: true, tuan: { ...caTuan('2027-01-18'), speaking: ky('2027-01-11') } }]) {
        const e = loi(() => xepFt(a, '2027-01-11', them));
        assert(e?.status === 400 && /đã có MT2/.test(e.message) && !mt0Cua(a).length, `${JSON.stringify(Object.keys(them))}: ${e?.message}`);
      }
      const dong = (r: any, sid: number) => r.dong.find((x: any) => x.studentId === sid);
      const xem = lo(l.classId, [a, b], '2027-01-11', { attemptNo: 0, xemTruoc: true });
      assert(dong(xem, a).hanhDong === 'loi' && /đã có MT2/.test(dong(xem, a).loi) && dong(xem, b).hanhDong === 'tao', JSON.stringify(xem.dong).slice(0, 700));
      const luu = lo(l.classId, [a, b], '2027-01-11', { attemptNo: 0, force: true });
      assert(luu.daLuu === 1 && !mt0Cua(a).length && tuanMt0(b) === '2027-01-11', JSON.stringify(luu.dong).slice(0, 700));
      const e = loi(() => xepFt(a, '2027-01-18'));
      assert(e?.status === 400 && /MT0 phải trước MT1/.test(e.message), e?.message);
      xepFt(a, '2027-01-18', { force: true });
      assert(tuanMt0(a) === '2027-01-18', 'tuần trống: Vẫn xếp thì lưu');
    });
  });

  check('FinalMt0-8d · DỜI MT0 (xếp nhiều) vào tuần vừa sau MT1 vừa có MT khác: chặn, không chỉ hỏi; tuần trống sau MT1 thì vẫn chỉ hỏi', () => {
    thu('2027-01-06', () => {
      const l = taoFt(1, '2026-12-14', '2026-12-21'), [a] = l.sids;
      kh.xepMoi(QL, { studentId: a, attemptNo: 2, tuan: caTuan('2027-01-11'), force: true });
      xepFt(a, '2027-01-18', { force: true });
      const doi = (w: string, them: any) => lo(l.classId, [a], w, { attemptNo: 0, ...them }).dong.find((x: any) => x.studentId === a);
      const xem = doi('2027-01-11', { xemTruoc: true });
      doi('2027-01-11', { force: true });
      assert(tuanMt0(a) === '2027-01-18' && /MT2/.test(JSON.stringify(xem)), `trùng MT2: ${tuanMt0(a)} · ${JSON.stringify(xem).slice(0, 600)}`);
      doi('2027-01-25', { force: true });
      assert(tuanMt0(a) === '2027-01-25', `tuần trống: ${tuanMt0(a)}`);
    });
  });

  // ------------------------------------------------------------------ N355 · ba điểm sau bấm thử
  const transition: any = await import('../classes/transition.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  check('FinalMt0-9a · tuần MT0 sau khi chốt: Cuối khoá, xem trước Chuyển lớp, dải "Sắp chuyển" cùng ghi tuần của lượt MT0 thật (kể cả đã dời tay); chưa có MT0 thì như cũ', () => {
    thu('2027-01-13', () => {
      const l = taoLop('BE', '2027-01-11', 2), ft = lopDich('FT', true), [a, b] = l.sids;
      const doc = (sid: number) => {
        xoaNho();
        const x = luat.xemChuyenLop(QL, sid, ft);
        return [transition.transitionPlan(QL, l.classId).students.find((s: any) => s.id === sid)?.mt0?.tuan ?? null,
          d.khiChuyenTheoTuan(x.khiChuyen, x.mt0, '2027-01-25').find((c: string) => c.startsWith('MT0')), dai.daiHocVien(QL, sid)?.mt0Tuan ?? null];
      };
      const can = (sid: number, w: string) => {
        const r = doc(sid);
        assert(r[0] === w && r[1] === `MT0 làm đầu vào, đang ở ${d.tuanLich(w, '2027-01-13')}` && r[2] === w, `cần ${w}: ${JSON.stringify(r)}`);
      };
      ra(l.classId, a, 'fast_track', ft, '2027-01-25'); can(a, '2027-01-18');
      attempts.setPlanningWeek(QL, mt0Cua(a)[0].id, ky('2027-01-25'), 'Phép kiểm', { force: true }); can(a, '2027-01-25');
      const r = doc(b);
      assert(r[0] === null && r[1] === `MT0 làm đầu vào, tự xếp ${d.tuanLich('2027-01-18', '2027-01-13')}` && r[2] === null, `chưa chốt: ${JSON.stringify(r)}`);
    });
  });

  /** Case Progress máy tạo (PA quy chế, hạn xác nhận 08/01 đã qua) GV chưa xác nhận; `final` = điểm Final gắn thêm PA bổ trợ vào Case đó. */
  const caseChuaXn = (final: boolean) => {
    const { l, ft } = dungLop(), [sid] = l.sids, mon = MON('BE')[0];
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id, category = d.categoryOf(mon) ?? mon;
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, detected_at, origin_kind, title, dedup_key, han_xac_nhan) VALUES (?,?,?,?,?, 'open', ?, '2027-01-03', 'mock', 'Phép kiểm Progress', ?, '2027-01-08')`)
      .run(sid, cyc, category, mon, GVS[0], new Date().toISOString(), d.caseDedupKey({ category, studentId: sid, cycleId: cyc })).lastInsertRowid);
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, planned_date, created_at) VALUES (?, 'bo_tro', 'Bổ trợ', 'planned', 1, NULL, ?)`).run(cid, new Date().toISOString());
    lenFt(sid); ra(l.classId, sid, 'fast_track', ft, '2027-01-25');
    if (final) nhap(sid, deu('BE', 65));
    xoaNho();
    return { sid, cid, l, pa: paCua(sid).find((q) => q.case_id === cid) };
  };
  /** Case đó ở ba chỗ: panel, hồ sơ (thẻ Case + Hành trình), việc của người dạy. */
  const xemCase = (x: { sid: number; cid: number }, u = GVS[0]) => {
    xoaNho();
    const gv = loadPrincipal(u), pn = cases.caseDetail(gv, x.cid), the = cases.skillSupportBoard(gv, x.sid).rows.flatMap((r: any) => r.cases).find((c: any) => c.id === x.cid);
    const ht = hanhTrinh.hanhTrinhHocVien(gv, x.sid, null).hop.flatMap((h: any) => h.vanDe).find((v: any) => v.caseId === x.cid);
    return { pn, the, ht, gon: { k: pn.trangThaiV4.k, viec: pn.viecTiep?.chu, han: pn.viecTiep?.han, theK: the.trangThaiV4.k, theHan: the.viecTiep?.han, ht: JSON.stringify(ht.trangThai), cho: ht.cho },
      viec: viecCua(u, x.sid).filter((i) => i.caseId === x.cid).map((i) => [i.group, i.due, i.statusLabel]) };
  };

  check('FinalMt0-9d · N355 ③: bổ trợ sau Final gắn vào Case Progress chưa xác nhận: PA mang trạng thái và hạn của chính nó ở panel, hồ sơ, hành trình, Công việc; ghi được kết quả; GV vẫn xác nhận được Case', () => {
    thu('2027-01-13', () => {
      const x = caseChuaXn(true), pa = x.pa;
      assert(pa && pa.performer_user_id === GVS[0], `bổ trợ không gắn vào Case cũ: ${JSON.stringify(paCua(x.sid).map((q) => q.case_id))}`);
      const m = mts(x.sid)[0];
      const kiem = (l: string) => {
        const v = xemCase(x), g = v.gon, chu = JSON.stringify(g);
        assert(g.k === 'dang-lam' && g.theK === 'dang-lam' && !/xác nhận|Quá hạn/.test(chu) && g.cho === null, `${l}: ${chu}`);
        assert(v.pn.viecTiep.paId === pa.id && (g.han ?? '9') > '2027-01-13' && g.theHan === g.han, `${l}, hạn: ${chu}`);
        return v;
      };
      const v = kiem('vừa có điểm');
      assert(v.pn.sos.awaitingCause && v.pn.viewer.coTheXacNhanCase && v.viec.some((i: any) => i[0] === 'cause' && i[1] === '2027-01-08'), `GV mất việc Xác nhận Case: ${JSON.stringify(v.viec)}`);
      doiNgay(m.han); const w = kiem('tới hạn');
      assert(w.viec.some((i: any) => (i[0] === 'mini_test' || i[0] === 'ghi_ket_qua_pa') && i[1] === m.han) || viecBo(GVS[0], x.sid).some((i) => i.due === m.han), `việc của PA: ${JSON.stringify(viecBo(GVS[0], x.sid).map((i) => [i.group, i.due]))} ${m.han}`);
      const loiGhi = loi(() => ghiCuoi(GVS[0], pa, m.han)); xoaNho();
      assert(!loiGhi && mts(x.sid)[0].ty_le === 0.8, `ghi kết quả: ${loiGhi?.message}`);
    });
    thu('2027-01-13', () => {
      const x = caseChuaXn(true);
      sosAuto.xacNhanCase(loadPrincipal(GVS[0]), x.cid, { nhom: [d.issuesForTopic(MON('BE')[0], 'BE')[0].code], observation: 'HV hụt ý chính ở đoạn dài', moTa: 'HV hụt ý chính ở đoạn dài' }); xoaNho();
      const v = xemCase(x);
      assert(v.pn.sos.hasCause && !v.pn.sos.awaitingCause && paCua(x.sid).some((q) => q.id === x.pa.id), JSON.stringify(v.gon));
    });
  });

  check('FinalMt0-9e · giữ như cũ: Case Progress chưa xác nhận không có bổ trợ Final vẫn "Chờ xác nhận Case", vẫn mang hạn; PA thường đã chạy thì ghi được, thêm PA mới thì chưa (N364)', () => {
    thu('2027-01-13', () => {
      const x = caseChuaXn(false), v = xemCase(x), g = v.gon;
      assert(!x.pa && g.k === 'cho-nguyen-nhan' && g.theK === 'cho-nguyen-nhan' && g.viec === 'Xác nhận Case' && g.han === '2027-01-08' && g.theHan === g.han && g.cho === 'nguyen-nhan' && /xác nhận/.test(g.ht), JSON.stringify(g));
      assert(v.viec.length === 1 && v.viec[0][0] === 'cause', JSON.stringify(v.viec));
    });
    thu('2027-01-13', () => {
      const x = caseChuaXn(true);
      const thuong = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'self_study', 'Tự học theo bộ đề', 'started', ?, '2027-01-04', '2027-01-13', ?)`).run(x.cid, GVS[0], new Date().toISOString()).lastInsertRowid);
      xoaNho();
      const e = loi(() => cases.updateResult(loadPrincipal(GVS[0]), thuong, { outcome: 'improved', note: 'HV làm bài tốt hơn hẳn tuần trước', observedOn: '2027-01-13' }));
      assert(!e, `PA thường đã chạy: ${e?.message}`);
      const them = loi(() => cases.recordIntervention(loadPrincipal(GVS[0]), x.cid, { kind: 'self_study', description: 'Tự học theo bộ đề mới', performerSelf: true, status: 'started' }));
      assert(them?.status === 400 && /Viết Mô tả Case trước/.test(them.message), `thêm PA: ${them?.message}`);
    });
  });
}
