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

  // ------------------------------------------------------------------ Việc 2 · bổ trợ Final trong tuần sau Final
  const lenh: any = await import('../classes/lenhChuyen.ts');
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
      assert(pa[0].description === `Bổ trợ miễn phí · 1 buổi · trong tuần W3 JAN. Tuần này HV có ${pa.length} buổi bổ trợ và MT0.`, pa[0].description);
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
      assert(paCua(a).every((x) => /Tuần này HV có 6 buổi/.test(x.description)), paCua(a)[0].description);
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
}
