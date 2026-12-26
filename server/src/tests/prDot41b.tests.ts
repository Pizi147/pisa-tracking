/**
 * PHÉP KIỂM ĐỢT 41b (N479, `docs/superpowers/specs/2026-12-26-sau-v75/41b-chon-buoc-sos.md`): GVCN chọn kỹ năng nào làm Case và bước phối hợp nào làm, một lần.
 * Bộ kiểm chạy với `TU_CHON.bat = true`; ở đây tắt tại chỗ. Mỗi phép một giao dịch rồi cuộn lại (`thu`), cuối phép kiểm bất biến `sai41b`.
 */
export async function runPrDot41bTests(t: any) {
  const { check, assert, conn, P, classId, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { themCotDot41b: themCot } = await import('../migrate/dot41b.ts');
  console.log('\nĐợt 41b · GVCN chọn kỹ năng và bước SOS một lần');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const kn: any = await import('../cases/chonKyNang.ts');
  const cases: any = await import('../cases/cases.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx }: any = await import('../db.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  const TRA_LAI = new Error('trả lại');
  /** Mỗi ca một giao dịch rồi cuộn lại; cuối ca kiểm bất biến. */
  const thu = (fn: () => void) => () => {
    ph.TU_CHON.bat = false; xoaNho();
    try { tx(() => { fn(); chayHenNgay(); bang(sai41b(), [], 'sai41b'); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); }
  };
  /** Case chưa đóng có `chon_sos` mà lượt của nó không còn dòng chọn `pending`. */
  const sai41b = () => all(`SELECT sc.id, sc.topic, sc.chon_sos FROM sos_cases sc WHERE sc.status != 'done' AND sc.chon_sos IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = sc.attempt_id AND c.kind = 'chon_buoc_sos' AND c.status = 'pending')`);

  // ---------------------------------------------------------------- dựng: một HV sạch, hai lượt MT, kỳ vọng 6.5
  const lop = classId('MB FT 101');
  const TUAN = ['2026-11-02', '2026-11-09'], NGAY = ['2026-11-04', '2026-11-11'];
  const KY = TUAN.map((w) => week.ensurePeriod(w).id as number); week.ensurePeriod('2026-11-16');
  const taoHv = (ten: string) => {
    const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `41b-${ten}` }).studentIds[0] as number;
    return { sid, luot: all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).slice(-2).map((r) => r.id as number) };
  };
  const { sid, luot: [MT1, MT2] } = taoHv('Chọn kỹ năng HV');
  const TVV = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND u.status = 'active' ORDER BY u.id LIMIT 1`)?.id
    ?? one('SELECT consultant_user_id AS id FROM students WHERE consultant_user_id IS NOT NULL LIMIT 1').id;
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
  const GVCN = P.coreTeacher, HEAD = P.mbManager;
  const luotCua = (id: number) => one('SELECT * FROM assessment_attempts WHERE id = ?', id);
  const dung = (aid: number, sau = false, hv = sid) => {
    skillSchedule.ensureSkillRows(aid);
    const a = luotCua(aid), ky = KY[sau ? 1 : 0];
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'sos_coordination_actions']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, aid);
    if (!sau) {
      chay(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ?`, hv);
      chay('DELETE FROM case_signals WHERE student_id = ?', hv);
    }
    chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?', a.cycle_id);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`, ky, aid);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`,
      ky, 6.5 + d.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a)), aid);
    xoaNho();
  };
  const TAT: Record<string, string> = { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' };
  const nhom = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code);
  const diem = (aid: number, k: string, band: number, nx: string | null = 'làm chậm, sai dạng bài quen thuộc.') => {
    const s = TAT[k], lr = k === 'L' || k === 'R';
    attempts.saveScore(HEAD, aid, s, { ...(lr ? { band } : { criteria: tieuChiThu(band) }), ...(nx ? { nhanXet: `Nhận xét ${s}: ${nx}` } : {}), ...(band < 6.5 && nx ? { nhomNguyenNhan: nhom(s) } : {}) },
      NGAY[aid === luotCua(aid).id && KY[1] === luotCua(aid).planned_period_id ? 1 : 0]);
    xoaNho();
  };
  /** Bộ mẫu M1: L 3, S 5, R 7, W 7 → L và S dưới kỳ vọng. */
  const m1 = (o: Partial<Record<'L' | 'R' | 'W1' | 'W2' | 'S', number>> = {}, aid = MT1) => { for (const [k, b] of Object.entries({ L: 3, R: 7, W1: 7, W2: 7, S: 5, ...o })) diem(aid, k, b as number); };
  const m1Chot = () => { dung(MT1); m1(); };
  const caseCua = (k: string, hv = sid) => all('SELECT * FROM sos_cases WHERE student_id = ? AND topic = ? ORDER BY id DESC', hv, TAT[k]).filter((c) => c.dedup_key !== null || c.chon_sos !== null)[0] ?? null;
  const moCua = (hv = sid) => all(`SELECT * FROM sos_cases WHERE student_id = ? AND status != 'done' ORDER BY id`, hv);
  const paCua = (id: number) => all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', id);
  const paCho = (id: number) => paCua(id).filter((x) => x.status === 'planned' && x.preset === 1 && !x.confirmed_at);
  const dongLuot = (aid = MT1) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', aid);
  const dongChon = (aid = MT1) => dongLuot(aid).find((x) => x.kind === 'chon_buoc_sos');
  const tin = () => one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number;
  const tinSau = (n: number, u?: number) => all('SELECT * FROM notifications WHERE id > ?', n).filter((x) => u === undefined || x.user_id === u);
  const viecCase = (uid: number, caseId: number) => { xoaNho(); return ((myWork(loadPrincipal(uid), {}) as any).items ?? []).filter((i: any) => i.caseId === caseId); };
  const MUC = (aid = MT1) => { xoaNho(); return attempts.resultOf(luotCua(aid)).sosLevel as number; };
  const HAN = (muc = MUC()) => d.hanXacNhan(TODAY, { sosLevel: muc, urgency: null });

  check('41b-1 · migrate thêm đúng một cột, chạy hai lần an toàn; nhãn trạng thái Case chờ GVCN chọn', () => {
    const cot = all('PRAGMA table_info(sos_cases)').map((c) => c.name as string);
    assert(cot.includes('chon_sos'), 'schema.sql thiếu cột chon_sos');
    const giu = cot.filter((c) => c !== 'chon_sos');
    conn.exec('BEGIN IMMEDIATE');
    try {
      const chep = () => JSON.stringify(all(`SELECT ${giu.map((c) => `"${c}"`).join(', ')} FROM sos_cases ORDER BY id`));
      const truoc = chep();
      conn.exec('ALTER TABLE sos_cases DROP COLUMN chon_sos');
      const a1: string[] = [], a2: string[] = [];
      themCot(conn, a1); themCot(conn, a2);
      assert(a1.length === 1 && a2.length === 0, `applied: ${a1.length} rồi ${a2.length}`);
      assert(chep() === truoc, 'cột khác của sos_cases đổi');
      assert(all('SELECT 1 FROM sos_cases WHERE chon_sos IS NOT NULL').length === 0, 'cột mới phải NULL');
    } finally { conn.exec('ROLLBACK'); }
    const goc = { status: 'open', fromSos: true, hasCause: false, laMt: true, dismissed: false, systemClosed: false, choDuyetKhongTheoDoi: false, coPaChoXacNhan: true, hanXacNhan: '2026-01-01' };
    const chu = (o: object) => d.trangThaiCaseV4({ ...goc, ...o }, '2026-02-01').chu;
    assert(chu({ tam: true, chonSos: 'cho' }) === 'Chờ GVCN chọn', chu({ tam: true, chonSos: 'cho' }));
    assert(chu({ tam: true, chonSos: 'xin_bo' }) === 'Chờ Head duyệt bỏ', chu({ tam: true, chonSos: 'xin_bo' }));
    assert(chu({ tam: true, chonSos: null }) === 'Chờ chốt SOS', chu({ tam: true, chonSos: null }));
    assert(chu({ status: 'done', tam: true, dismissed: true, chonSos: 'bo' }) === 'Đã bỏ', 'Case đã bỏ');
    assert(chu({ chonSos: 'cho' }) === chu({}), 'Case thật đang mở giữ nhãn cũ');
    assert(d.viecTiepCuaCase({ ...goc, tam: true, chonSos: 'cho' }, [], '2026-02-01') === null, 'chờ chọn thì chưa có việc tiếp');
  });

  // ---------------------------------------------------------------- Việc 2 · chốt SOS giữ Case chờ GVCN chọn
  check('41b-2a · M1 chốt: một dòng chọn, hai Case tạm "cho", chưa hạn, chưa PA, GV bộ môn chưa có việc, chưa có tin', thu(() => {
    const n = tin();
    m1Chot();
    bang(dongLuot().map((x) => [x.kind, x.status]), [['chon_buoc_sos', 'pending']], 'dòng của lượt');
    const mo = moCua();
    bang(mo.map((c) => [c.topic, c.tam, c.chon_sos, c.han_xac_nhan]).sort(), [['listening', 1, 'cho', null], ['speaking', 1, 'cho', null]], 'Case');
    for (const c of mo) {
      assert(paCua(c.id).length === 0, `${c.topic}: đã có PA`);
      assert(c.owner_user_id, `${c.topic}: Case phải có GV giữ`);
      assert(viecCase(c.owner_user_id, c.id).length === 0, `${c.topic}: GV đã có việc`);
      if (c.owner_user_id !== GVCN.userId) bang(tinSau(n, c.owner_user_id).map((x) => x.title).filter((x) => !x.startsWith('Nhận xét Speaking chấm chéo')), [], `${c.topic}: tin của GV`);
    }
    assert(MUC() > 0, 'HV vẫn có mức SOS');
    bang(kn.kyNangCuaLuot(MT1).map((k: any) => [k.skill, k.band, k.thieu > 0, k.trangThai, k.coO, k.coPa]), [['listening', 3, true, 'cho', true, false], ['speaking', 5, true, 'cho', true, false]], 'kyNangCuaLuot');
  }));
  check('41b-2b · lưu lại điểm không đẻ thêm Case; KCK, mốc không có bước: Case sinh thẳng; lượt chưa đủ điểm: chưa có dòng chọn', thu(() => {
    m1Chot();
    const id = moCua().map((c) => c.id);
    diem(MT1, 'L', 3, 'viết lại nhận xét, vẫn yếu phần map.');
    bang(moCua().map((c) => [c.id, c.chon_sos]), id.map((x) => [x, 'cho']), 'lưu lại điểm L');
    dung(MT1); chay('DELETE FROM sos_cases WHERE student_id = ? AND 0', sid);
    diem(MT1, 'L', 3); diem(MT1, 'S', 5);
    assert(!dongChon(), 'chưa đủ điểm mà đã có dòng chọn');
    assert(moCua().every((c) => c.tam === 1 && c.chon_sos === null), `Case tạm lúc chưa chốt: ${JSON.stringify(moCua().map((c) => c.chon_sos))}`);
    /* Mốc cấu hình rỗng: không có dòng chọn (`TU_CHON.bat` cùng đường: không dòng chọn thì sinh thẳng). */
    ph.TU_CHON.bat = true;
    try { for (const k of ['R', 'W1', 'W2']) diem(MT1, k, 7); } finally { ph.TU_CHON.bat = false; }
    assert(!dongChon() && moCua().length === 2 && moCua().every((c) => c.tam === 0 && c.chon_sos === null && c.han_xac_nhan), 'không có việc chọn thì Case phải sinh thẳng');
    chay('UPDATE learning_cycles SET khong_cam_ket = 1 WHERE id = ?', luotCua(MT1).cycle_id);
    dung(MT1); chay('UPDATE assessment_attempts SET kck_at_attempt = 1 WHERE id = ?', MT1); xoaNho();
    m1();
    assert(!dongChon() && moCua().length === 2 && moCua().every((c) => c.kck === 1 && c.tam === 0 && c.chon_sos === null), `KCK: ${JSON.stringify([dongLuot().length, moCua().map((c) => [c.kck, c.tam, c.chon_sos])])}`);
  }));
  check('41b-2c · tuyến đã mở, W1 sửa từ 7 xuống 5: Case W1 sinh thẳng có PA quy chế, hạn từ hôm nay', thu(() => {
    m1Chot();
    chay(`UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?`, dongChon().id);
    kn.moKyNang(GVCN.userId, luotCua(MT1), MUC(), moCua().map((c) => c.id));
    chay(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'talk_family', 1, 'pending', ?)`, MT1, sid, `${TODAY}T01:00:00.000Z`); xoaNho();
    diem(MT1, 'W1', 5);
    const c = caseCua('W1');
    assert(c && c.tam === 0 && c.chon_sos === null && c.han_xac_nhan === HAN() && paCho(c.id).length === 1, `Case W1: ${JSON.stringify(c && [c.tam, c.chon_sos, c.han_xac_nhan, paCho(c.id).length])}`);
  }));

  // ---------------------------------------------------------------- Việc 3 · lõi chạy, bỏ, khôi phục
  /** Khép dòng chọn như mở tuyến (chỉ cho các phép của Việc 3 gọi thẳng lõi). */
  const khep = (aid = MT1) => chay(`UPDATE sos_coordination_actions SET status = 'done' WHERE attempt_id = ? AND kind = 'chon_buoc_sos'`, aid);
  const HV2 = taoHv('Chọn kỹ năng HV hai');
  check('41b-3a · moKyNang gọi hai lần: lần hai rỗng, một PA quy chế, một tin cho mỗi GV; HV khác cùng lớp cùng MT cộng vào đúng tin đó', thu(() => {
    m1Chot();
    chay(`DELETE FROM notifications WHERE dedup_key LIKE 'case-mt:%'`);
    const ids = moCua().map((c) => c.id), a = luotCua(MT1), n = tin();
    bang(kn.moKyNang(null, a, MUC(), ids), ids, 'lần một');
    bang(kn.moKyNang(null, a, MUC(), ids), [], 'lần hai');
    khep();
    const gv = new Set<number>();
    for (const c of moCua()) {
      assert(c.tam === 0 && c.chon_sos === null && c.han_xac_nhan === HAN(), `${c.topic}: ${JSON.stringify([c.tam, c.chon_sos, c.han_xac_nhan, HAN()])}`);
      bang(paCho(c.id).length, 1, `${c.topic} PA chờ`);
      if (c.owner_user_id !== GVCN.userId) gv.add(c.owner_user_id);
    }
    assert(gv.size > 0, 'seed: cần GV bộ môn khác GVCN');
    for (const u of gv) bang(tinSau(n, u).map((x) => x.dedup_key), [`case-mt:${a.class_id}:${a.attempt_no}`], `tin của GV ${u}`);
    dung(HV2.luot[0], false, HV2.sid); m1({}, HV2.luot[0]);
    const n2 = tin();
    kn.moKyNang(null, luotCua(HV2.luot[0]), MUC(HV2.luot[0]), moCua(HV2.sid).map((c) => c.id)); khep(HV2.luot[0]);
    for (const u of gv) {
      assert(tinSau(n2, u).length === 0, 'HV thứ hai không được thêm tin mới');
      bang(JSON.parse(one('SELECT hv FROM notifications WHERE user_id = ? AND dedup_key = ?', u, `case-mt:${a.class_id}:${a.attempt_no}`).hv).sort(), [sid, HV2.sid].sort(), 'HV trong tin');
    }
  }));
  check('41b-3b · bỏ L rồi lưu lại điểm: không đẻ Case mới; MT sau L lại dưới kỳ vọng: một Case mới, không trùng khoá; Mở lại Case đã bỏ về Case SOS', thu(() => {
    m1Chot();
    const L = caseCua('L'), S = caseCua('S');
    kn.dongKyNangBo(GVCN.userId, [{ caseId: L.id, skill: 'listening', ten: 'L', lyDo: 'HV vừa ốm dậy' }]);
    const bo = one('SELECT * FROM sos_cases WHERE id = ?', L.id);
    bang([bo.status, bo.chon_sos, bo.tam, bo.dismiss_reason_text, bo.dedup_key], ['done', 'bo', 1, 'HV vừa ốm dậy', null], 'Case L đã bỏ');
    diem(MT1, 'L', 3, 'viết lại nhận xét, vẫn yếu phần map.');
    bang(moCua().map((c) => c.id), [S.id], 'lưu lại điểm sau khi bỏ L');
    bang(kn.kyNangCuaLuot(MT1).map((k: any) => [k.skill, k.trangThai, k.lyDo]), [['listening', 'bo', 'HV vừa ốm dậy'], ['speaking', 'cho', null]], 'kyNangCuaLuot sau khi bỏ');
    cases.moLaiCase(HEAD, L.id);
    const lai = one('SELECT * FROM sos_cases WHERE id = ?', L.id);
    assert(lai.status !== 'done' && lai.tam === 0 && lai.chon_sos === null && lai.sos_level === MUC() && lai.han_xac_nhan === HAN() && paCho(L.id).length === 1 && !lai.dismiss_reason_code,
      `Mở lại: ${JSON.stringify([lai.status, lai.tam, lai.chon_sos, lai.sos_level, lai.han_xac_nhan])}`);
    chay(`UPDATE sos_cases SET chon_sos = 'cho', tam = 1 WHERE id = ?`, L.id); chay('DELETE FROM case_interventions WHERE case_id = ?', L.id);
    kn.dongKyNangBo(GVCN.userId, [{ caseId: L.id, skill: 'listening', ten: 'L', lyDo: 'Bỏ lần hai' }]);
    kn.moKyNang(GVCN.userId, luotCua(MT1), MUC(), [S.id]); khep();
    dung(MT2, true); m1({ L: 3, S: 7 }, MT2);
    const moi = moCua().filter((c) => c.topic === 'listening');
    assert(moi.length === 1 && moi[0].id !== L.id && moi[0].attempt_id === MT2 && moi[0].chon_sos === 'cho', `MT sau: ${JSON.stringify(moi.map((c) => [c.id, c.attempt_id, c.chon_sos]))}`);
    const e = loiCua(() => cases.moLaiCase(HEAD, L.id));
    assert(e?.status === 400 || e?.status === 409, `Mở lại khi đã có Case mới: ${e?.status} ${e?.message}`);
  }));
}
