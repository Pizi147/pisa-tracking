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
  const TVV = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND u.status = 'active' AND ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY u.id LIMIT 1`, lop)?.id
    ?? one('SELECT consultant_user_id AS id FROM students WHERE consultant_user_id IS NOT NULL LIMIT 1').id;
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
  const GVCN = P.coreTeacher, HEAD = P.mbManager;
  const luotCua = (id: number) => one('SELECT * FROM assessment_attempts WHERE id = ?', id);
  const dung = (aid: number, sau = false, hv = sid) => {
    skillSchedule.ensureSkillRows(aid);
    const a = luotCua(aid), ky = KY[sau ? 1 : 0];
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'sos_coordination_actions']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, aid);
    if (!sau) {
      chay(`UPDATE sos_cases SET status = 'done', dedup_key = NULL, chon_sos = NULL WHERE student_id = ?`, hv);
      chay('DELETE FROM case_signals WHERE student_id = ?', hv);
    }
    if (!sau) chay(`DELETE FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND hoc_vien_id = ?`, hv);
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

  // ---------------------------------------------------------------- Việc 4 · mở tuyến, Hoàn tác
  const yc: any = await import('../duyet/yeuCau.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const { duXacNhan }: any = await import('./luotThu.ts');
  const LY = 'HV vừa ốm dậy';
  const chonId = (aid = MT1) => dongChon(aid).id as number;
  const goi = <T,>(fn: () => T): T => { xoaNho(); try { const x = fn(); chayHenNgay(); return x; } finally { xoaNho(); } };
  /** Thân `mo-tuyen` như web gửi: đọc `xemChon`, bỏ các bước `boB`, các kỹ năng `boK`. */
  const than = (boB: string[] = [], boK: string[] = [], aid = MT1) => {
    const x = goi(() => cb.xemChon(GVCN, chonId(aid)));
    return { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: boB.map((kind) => ({ kind, lyDo: LY })), kyNang: x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId),
      boKyNang: boK.map((k) => ({ caseId: x.kyNang.find((y: any) => y.skill === TAT[k]).caseId, lyDo: LY })) };
  };
  const mo = (p: any, body: any, aid = MT1) => goi(() => cb.moTuyen(p, chonId(aid), body));
  const the = () => all(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND trang_thai = 'cho' AND doi_tuong_id = ?`, chonId());
  const buocMo = (aid = MT1) => dongLuot(aid).filter((x) => x.kind !== 'chon_buoc_sos' && x.preset === 1);
  const cs = (id: number) => one('SELECT * FROM sos_cases WHERE id = ?', id);
  /** Case đã chạy thật: hết chờ, một PA quy chế, hạn từ hôm nay. */
  const chayThat = (id: number, ten: string) => { const c = cs(id); bang([c.tam, c.chon_sos, c.status !== 'done', c.han_xac_nhan, paCho(id).length], [0, null, true, HAN(), 1], ten); };
  const BO_BANG = new Set(['audit_logs', 'ghi_dao', 'sqlite_sequence', 'sqlite_stat1', 'sqlite_stat4']);
  const BANG = all(`SELECT name FROM sqlite_master WHERE type = 'table'`).map((r) => r.name as string).filter((n) => !BO_BANG.has(n));
  const anhDb = (bo: string[] = []) => { chayHenNgay(); return new Map(BANG.filter((b) => !bo.includes(b)).map((b) => [b, all(`SELECT * FROM "${b}"`).map((r) => JSON.stringify(r)).sort()])); };
  const khac = (x: Map<string, string[]>, y: Map<string, string[]>) => [...x].flatMap(([b, r]) => { const a = new Set(r), c = new Set(y.get(b)); return [...r.filter((v) => !c.has(v)).map((v) => `${b} − ${v}`), ...y.get(b)!.filter((v) => !a.has(v)).map((v) => `${b} + ${v}`)]; });
  const nhuCu = (x: Map<string, string[]>, y: Map<string, string[]>, ten: string) => { const k = khac(x, y); assert(!k.length, `${ten}:\n        ${k.slice(0, 8).map((v) => v.slice(0, 420)).join('\n        ')}`); };
  const BANG_TIN = ['notifications', 'hang_doi_day'];   // Huỷ quyết định giữ tin đã đọc, gửi tin mới: so bảng nguồn

  check('41b-4a · bỏ S, bước tích hết: L chạy ngay, S vào một thẻ chỉ có kỹ năng, bước nào cũng chạy, dòng chọn còn chờ', thu(() => {
    m1Chot();
    const L = caseCua('L'), S = caseCua('S');
    const x = goi(() => cb.xemChon(GVCN, chonId()));
    assert(x.duocChon && x.kyNang.length === 2 && x.kyNang.every((k: any) => k.coO) && x.han, `GET: ${JSON.stringify(x)}`);
    const kq = mo(GVCN, than([], ['S']));
    assert(kq.choDuyet === true, 'phải chờ duyệt');
    chayThat(L.id, 'Case L');
    bang([cs(S.id).tam, cs(S.id).chon_sos, cs(S.id).dismiss_reason_text, paCua(S.id).length], [1, 'xin_bo', LY, 0], 'Case S');
    const t = the(); bang(t.length, 1, 'số thẻ');
    const dl = JSON.parse(t[0].du_lieu);
    bang([dl.buoc.length, dl.kyNang.map((k: any) => k.caseId), t[0].ly_do], [0, [S.id], `${dl.kyNang[0].ten}: ${LY}`], 'thẻ');
    assert(buocMo().length > 0 && buocMo().every((b) => b.status === 'pending'), 'bước phải chạy hết');
    bang(dongChon().status, 'pending', 'dòng chọn');
  }));
  check('41b-4b · bỏ một bước và S: một thẻ; bỏ hết bước mà còn kỹ năng, bỏ hết kỹ năng mà còn bước đều mở được', thu(() => {
    m1Chot();
    const KS = than().buoc as string[];
    mo(GVCN, than([KS[0]], ['S']));
    const t = the(); bang(t.length, 1, 'số thẻ');
    const dl = JSON.parse(t[0].du_lieu); bang([dl.buoc.length, dl.kyNang.length, t[0].ly_do.split('\n').length], [1, 1, 2], 'nội dung thẻ');
    dung(MT1); m1();
    const L = caseCua('L').id;
    mo(GVCN, than(KS, []));
    chayThat(L, 'Case L khi bỏ hết bước');
    dung(MT1); m1();
    mo(GVCN, than([], ['L', 'S']));
    assert(moCua().every((c) => c.chon_sos === 'xin_bo') && buocMo().every((b) => b.status === 'pending'), 'bỏ hết kỹ năng');
  }));
  check('41b-4c · Head bỏ S: Case S đóng ngay, không thẻ, dòng chọn xong', thu(() => {
    m1Chot();
    const S = caseCua('S');
    bang(mo(HEAD, than([], ['S'])).choDuyet, false, 'chờ duyệt');
    bang([cs(S.id).status, cs(S.id).chon_sos, cs(S.id).tam, the().length, dongChon().status], ['done', 'bo', 1, 0, 'done'], 'sau khi Head bỏ');
  }));
  check('41b-4d · hai người cùng bản: người sau 409, Case, PA, bước, thẻ như sau lần một; 41b-4e · điểm đổi sau khi xem: 409, không sinh gì', thu(() => {
    m1Chot();
    const b = than([], ['S']);
    mo(GVCN, b);
    const sau = anhDb();
    for (const p of [HEAD, GVCN]) bang(loiCua(() => mo(p, b))?.status, 409, 'lần hai');
    nhuCu(sau, anhDb(), 'lần hai có ghi');
    dung(MT1); m1();
    const cu = than();
    diem(MT1, 'S', 5.5); diem(MT1, 'S', 7);
    const truoc = anhDb();
    const e = loiCua(() => mo(GVCN, { ...cu, updatedAt: dongChon()?.updated_at ?? null }));
    assert(e?.status === 409, `điểm đổi: ${e?.status} ${e?.message}`);
    assert(loiCua(() => mo(GVCN, { updatedAt: dongChon()?.updated_at ?? null, bo: [] }))?.status === 409, 'thiếu danh sách kỹ năng');
    nhuCu(truoc, anhDb(), 'bị 409 mà vẫn ghi');
  }));
  check('41b-4f · quyền: GV bộ môn, TVV, GVCN lớp khác 403; đổi GVCN giữa chừng: người mới mở được, người cũ 403; lý do ngắn, Case lạ, gửi hai lần, kỹ năng không ô tích: 400', thu(() => {
    m1Chot();
    const b = than([], ['S']);
    const gvBm = moCua().map((c) => c.owner_user_id).find((u) => u !== GVCN.userId);
    assert(gvBm, 'seed: cần GV bộ môn');
    const lopKhac = one(`SELECT ta.user_id AS u FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' WHERE c.branch_id = (SELECT branch_id FROM classes WHERE id = ?1) AND c.status = 'active'
        AND c.is_fast_track = 1 AND c.id != ?1 AND NOT EXISTS (SELECT 1 FROM teacher_assignments t2 WHERE t2.class_id = ?1 AND t2.user_id = ta.user_id AND t2.status = 'active') ORDER BY c.id LIMIT 1`, lop).u;
    for (const u of [gvBm, TVV, lopKhac]) bang(loiCua(() => mo(loadPrincipal(u), b))?.status, 403, `người ${u}`);
    for (const boKyNang of [[{ caseId: b.kyNang[1], lyDo: 'ab' }], [{ caseId: b.kyNang[1] }], [{ caseId: 999999, lyDo: LY }], [{ caseId: b.kyNang[1], lyDo: LY }, { caseId: b.kyNang[1], lyDo: LY }], 'x', [null]]) {
      bang(loiCua(() => mo(GVCN, { ...b, boKyNang }))?.status, 400, JSON.stringify(boKyNang));
    }
    const cot = all('PRAGMA table_info(teacher_assignments)').map((c) => c.name).filter((c) => !['id', 'user_id', 'status', 'effective_from', 'effective_to'].includes(c)).join(', ');
    chay("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND is_core = 1 AND status = 'active'", addDays(TODAY, -1), lop);
    chay(`INSERT INTO teacher_assignments (user_id, status, effective_from, effective_to, ${cot}) SELECT ?, 'active', ?, NULL, ${cot} FROM teacher_assignments WHERE class_id = ? AND is_core = 1 ORDER BY id DESC LIMIT 1`, lopKhac, TODAY, lop); xoaNho();
    bang(loiCua(() => mo(loadPrincipal(GVCN.userId), b))?.status, 403, 'GVCN cũ');
    mo(loadPrincipal(lopKhac), b);
    bang(the().length, 1, 'GVCN mới mở được');
  }));
  check('41b-4g · Hoàn tác trong 60 giây: mọi bảng về đúng như trước (cả GVCN chờ duyệt lẫn Head bỏ thẳng), mở lại lần hai được; GV đã xác nhận PA hoặc gõ Mô tả: 409', thu(() => {
    m1Chot();
    chay(`DELETE FROM notifications WHERE dedup_key LIKE 'case-mt:%'`);
    for (const [ten, p, b] of [['GVCN mở hết', GVCN, [[], []]], ['GVCN bỏ S', GVCN, [[], ['S']]], ['Head bỏ L, S', HEAD, [[], ['L', 'S']]]] as [string, any, [string[], string[]]][]) {
      const truoc = anhDb();
      mo(p, than(...b));
      assert(khac(truoc, anhDb()).length > 0, `${ten}: không đổi gì`);
      goi(() => cb.hoanTacMoTuyen(p, chonId()));
      nhuCu(truoc, anhDb(), ten);
    }
    let L = caseCua('L').id;
    for (const [ten, lam] of [['gõ Mô tả', () => cases.suaCase(HEAD, L, { observation: 'Nghe sót số, hay nhầm tên đường ở phần 1.', nhom: nhom('listening') })],
      ['xác nhận PA', () => { const iv = paCho(L)[0]; sosAuto.xacNhanPaQuyChe(HEAD, iv.id, duXacNhan(conn, iv.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần.' })); }]] as [string, () => void][]) {
      mo(GVCN, than());
      const e0 = loiCua(() => goi(lam)); assert(!e0, `${ten}: ${e0?.message}`);
      const sau = anhDb();
      bang(loiCua(() => goi(() => cb.hoanTacMoTuyen(GVCN, chonId())))?.status, 409, ten);
      nhuCu(sau, anhDb(), `${ten}: bị chặn mà vẫn ghi`);
      dung(MT1); m1(); L = caseCua('L').id;
    }
  }));

  /** Số GV có tin Case chưa đọc của lượt có HV này. */
  const tinCase = () => all(`SELECT user_id FROM notifications WHERE dedup_key LIKE 'case-mt:%' AND read_at IS NULL AND EXISTS (SELECT 1 FROM json_each(hv) j WHERE j.value = ?)`, sid).length;
  // ---------------------------------------------------------------- Việc 5 · thẻ duyệt, Khôi phục
  const choDuyet = () => { m1Chot(); const KS = than().buoc as string[]; mo(GVCN, than([KS[0]], ['S'])); return { t: the()[0], S: caseCua('S').id, buoc: buocMo().find((b) => b.status === 'removed').id }; };
  check('41b-5a · thẻ có một bước và S: Duyệt thì cả hai "Đã bỏ"; Từ chối, Rút thì bước chạy, Case S thật, hạn từ hôm đó', thu(() => {
    const doc = (s: number, b: number) => [cs(s).status, cs(s).chon_sos, one('SELECT status FROM sos_coordination_actions WHERE id = ?', b).status, dongChon().status, the().length];
    { const { t, S, buoc } = choDuyet(); goi(() => yc.duyetYeuCau(HEAD, t.id)); bang(doc(S, buoc), ['done', 'bo', 'removed', 'done', 0], 'Duyệt'); bang(paCua(S).filter((x) => x.status !== 'cancelled').length, 0, 'Duyệt: PA'); }
    for (const [ten, lam] of [['Từ chối', (id: number) => yc.tuChoiYeuCau(HEAD, id, 'Vẫn cần làm đủ')], ['Rút', (id: number) => yc.rutYeuCau(GVCN, id)]] as [string, (id: number) => void][]) {
      const { t, S, buoc } = choDuyet(); goi(() => lam(t.id));
      chayThat(S, ten); bang(doc(S, buoc).slice(1), [null, 'pending', 'done', 0], ten);
    }
  }));
  check('41b-5b · Huỷ quyết định sau Duyệt, sau Từ chối, Hoàn tác Rút: dữ liệu về đúng lúc thẻ chờ; GV đã làm Case S thì Huỷ Từ chối bị chặn', thu(() => {
    const bo = [...BANG_TIN];
    for (const [ten, lam, dao] of [['Duyệt', (id: number) => yc.duyetYeuCau(HEAD, id), (id: number) => yc.huyQuyetDinh(HEAD, id)], ['Từ chối', (id: number) => yc.tuChoiYeuCau(HEAD, id, 'Vẫn cần làm đủ'), (id: number) => yc.huyQuyetDinh(HEAD, id)],
      ['Rút', (id: number) => yc.rutYeuCau(GVCN, id), (id: number) => yc.boRutYeuCau(GVCN, id)]] as [string, (id: number) => any, (id: number) => void][]) {
      const { t } = choDuyet(), truoc = anhDb(bo);
      const kq = goi(() => lam(t.id)); assert(kq.coTheHuy ?? kq.coTheHoanTac, `${ten}: không có Hoàn tác`);
      goi(() => dao(t.id));
      const sau = anhDb(bo); chay('UPDATE yeu_cau_duyet SET loi_tu_duyet = NULL WHERE id = ?', t.id);
      nhuCu(truoc, ten === 'Rút' ? sau : anhDb(bo), ten);
      bang(tinCase(), Number(caseCua('L').owner_user_id !== GVCN.userId), `${ten}: tin Case còn đúng HV của L`);
    }
    const { t, S } = choDuyet();
    goi(() => yc.tuChoiYeuCau(HEAD, t.id, 'Vẫn cần làm đủ'));
    goi(() => cases.suaCase(HEAD, S, { observation: 'Nói ngập ngừng, thiếu từ nối ở phần 2.', nhom: nhom('speaking') }));
    const e = loiCua(() => goi(() => yc.huyQuyetDinh(HEAD, t.id)));
    assert(e?.status === 409, `Huỷ Từ chối khi GV đã làm: ${e?.status} ${e?.message}`);
  }));
  check('41b-5c · Khôi phục S khi thẻ còn bước: S chạy, thẻ còn bước; Khôi phục nốt bước: thẻ đóng, dòng chọn xong; S đã duyệt bỏ vẫn Khôi phục được; GV bộ môn 403', thu(() => {
    const { t, S, buoc } = choDuyet();
    const gvS = loadPrincipal(cs(S).owner_user_id);
    if (gvS.userId !== GVCN.userId) bang(loiCua(() => goi(() => cb.moLaiKyNang(gvS, chonId(), S)))?.status, 403, 'GV bộ môn');
    goi(() => cb.moLaiKyNang(GVCN, chonId(), S));
    chayThat(S, 'Khôi phục S');
    const dl = JSON.parse(the()[0].du_lieu); bang([the()[0].id, dl.kyNang.length, dl.buoc.length], [t.id, 0, 1], 'thẻ còn bước');
    bang(loiCua(() => goi(() => cb.moLaiKyNang(GVCN, chonId(), S)))?.status, 409, 'Khôi phục lần hai');
    goi(() => cb.moLaiBuoc(GVCN, buoc));
    bang([the().length, dongChon().status], [0, 'done'], 'hết nội dung');
    const x = choDuyet(); goi(() => yc.duyetYeuCau(HEAD, x.t.id));
    goi(() => cb.moLaiKyNang(GVCN, chonId(), x.S)); chayThat(x.S, 'Khôi phục sau Duyệt');
    const y = choDuyet(); goi(() => yc.duyetYeuCau(HEAD, y.t.id));
    if (cs(y.S).owner_user_id !== GVCN.userId) bang(loiCua(() => goi(() => cases.moLaiCase(loadPrincipal(cs(y.S).owner_user_id), y.S)))?.status, 403, 'GV mở lại Case đã bỏ');
    goi(() => cases.moLaiCase(GVCN, y.S)); chayThat(y.S, 'Mở lại Case');
  }));
  check('41b-5d · thẻ chỉ có kỹ năng không bị tự đóng ở lần dọn thẻ; điểm S lên đạt: thẻ rời S; quá hạn: máy duyệt; thẻ N434 cũ vẫn duyệt được', thu(() => {
    m1Chot(); mo(GVCN, than([], ['S']));
    goi(() => yc.quetYeuCau(TODAY));
    bang(the().length, 1, 'thẻ chỉ có kỹ năng');
    const cu = JSON.parse(the()[0].du_lieu); delete cu.kyNang; chay('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?', JSON.stringify(cu), the()[0].id);
    goi(() => yc.duyetYeuCau(HEAD, the()[0].id)); bang(cs(caseCua('S').id).chon_sos, 'bo', 'thẻ thiếu kyNang');
    const { t, S } = choDuyet();
    diem(MT1, 'S', 7); chayHenNgay(); xoaNho();
    goi(() => yc.quetYeuCau(TODAY));
    const con = one('SELECT * FROM yeu_cau_duyet WHERE id = ?', t.id);
    assert(!cs(S) || cs(S).status === 'done', 'Case S phải rút');
    if (con.trang_thai === 'cho') bang(JSON.parse(con.du_lieu).kyNang, [], 'thẻ rời S');
  }));

  // ---------------------------------------------------------------- Việc 6 · máy mở khi quá hạn
  const { CHI_NHANH_EM }: any = await import('../yThuc/baoPhTvv.ts');
  const cnHv = () => one(`SELECT ${CHI_NHANH_EM} AS cn FROM students s WHERE s.id = ?`, sid).cn;
  const quaHan = (aid = MT1) => chay('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?', `${addDays(TODAY, -5)}T03:00:00.000Z`, chonId(aid));
  const may = () => goi(() => cb.moBuocQuaHan(cnHv(), TODAY));
  check('41b-6a · quá hạn: máy mở một lần, lần hai 0; hai Case thật, mỗi Case một PA quy chế, hạn từ hôm nay; 41b-6b · GVCN mở trước hoặc đang có thẻ: máy không đụng', thu(() => {
    chay(`UPDATE sos_coordination_actions SET status = 'done' WHERE kind = 'chon_buoc_sos' AND status = 'pending'`);
    m1Chot(); quaHan();
    const ids = moCua().map((c) => c.id);
    bang([may(), may()], [1, 0], 'số lượt máy mở');
    for (const id of ids) chayThat(id, `Case ${id}`);
    bang([dongChon().status, moCua().length], ['done', 2], 'sau khi máy mở');
    dung(MT1); m1(); quaHan();
    mo(GVCN, than([], ['S'])); quaHan();
    const truoc = anhDb();
    bang(may(), 0, 'đang có thẻ');
    nhuCu(truoc, anhDb(), 'máy đụng lượt đã mở');
  }));
  check('41b-6c · một lượt lỗi giữa chừng: lượt đó không đổi gì, lượt khác vẫn mở; lưới an toàn: Case chờ mà dòng chọn đã đóng thì được dọn', thu(() => {
    chay(`UPDATE sos_coordination_actions SET status = 'done' WHERE kind = 'chon_buoc_sos' AND status = 'pending'`);
    m1Chot(); quaHan();
    dung(HV2.luot[0], false, HV2.sid); m1({}, HV2.luot[0]); quaHan(HV2.luot[0]);
    const L = caseCua('L').id;
    chay(`CREATE TRIGGER loi41b BEFORE UPDATE OF tam ON sos_cases WHEN OLD.id = ${L} BEGIN SELECT RAISE(ABORT, 'lỗi giả'); END`);
    const cu = console.error; console.error = () => {};
    try { bang(may(), 1, 'số lượt mở'); } finally { console.error = cu; chay('DROP TRIGGER loi41b'); }
    bang([dongLuot().length, dongChon().status, moCua().map((c) => c.chon_sos), moCua(HV2.sid).map((c) => c.chon_sos)], [1, 'pending', ['cho', 'cho'], [null, null]], 'hai lượt');
    chay(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_qua_han_30' WHERE id = ?`, chonId());
    may(); bang(moCua().length, 0, 'Case treo phải được dọn');
  }));

  // ---------------------------------------------------------------- Việc 7 · MT mới, sửa điểm, huỷ lượt, Tạm dừng
  const students: any = await import('../students/students.ts');
  const trongRac = (id: number) => !!one(`SELECT 1 FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ? AND khoi_phuc_luc IS NULL`, id) && !cs(id);
  const m2 = (o: Partial<Record<'L' | 'R' | 'W1' | 'W2' | 'S', number>>) => { dung(MT2, true); m1(o, MT2); };
  check('41b-7a · MT1 chờ chọn, MT2 L 3, S 7: một Case L (id cũ) chờ chọn ở MT2, Mô tả còn; Case S vào Thùng rác; lượt cũ "Thay bởi MT2"', thu(() => {
    m1Chot();
    const L = caseCua('L').id, S = caseCua('S').id;
    chay('DELETE FROM case_issues WHERE case_id = ?', S);
    goi(() => cases.suaCase(HEAD, L, { observation: 'Nghe sót số, hay nhầm tên đường ở phần 1.', nhom: nhom('listening') }));
    m2({ L: 3, S: 7 });
    bang(moCua().map((c) => [c.id, c.attempt_id, c.chon_sos, c.tam]), [[L, MT2, 'cho', 1]], 'Case đang mở');
    assert(trongRac(S), 'Case S trống phải vào Thùng rác');
    bang([dongChon().status, dongChon().remove_reason_text, dongChon(MT2).status], ['removed', 'Thay bởi MT' + luotCua(MT2).attempt_no, 'pending'], 'dòng chọn');
    assert(all(`SELECT 1 FROM case_issues WHERE case_id = ?`, L).length > 0, 'Mô tả của L mất');
    bang(goi(() => cb.xemChon(GVCN, chonId(MT2))).kyNang.map((k: any) => [k.caseId, k.coO]), [[L, true]], 'chọn ở MT2');
  }));
  check('41b-7b · Case L đang chạy PA, MT2 lại SOS: không Case mới, PA cũ chạy tiếp, không ô tích; mở tuyến thì đúng một PA chờ, hạn từ hôm nay', thu(() => {
    m1Chot(); mo(GVCN, than());
    const L = caseCua('L').id, iv = paCho(L)[0];
    goi(() => sosAuto.xacNhanPaQuyChe(HEAD, iv.id, duXacNhan(conn, iv.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần.' })));
    m2({ L: 3, S: 5 });
    const mocMo = () => moCua().map((c) => [c.topic, c.attempt_id, c.chon_sos]);
    bang(mocMo(), [['listening', MT2, 'cho'], ['speaking', MT2, 'cho']], 'Case ở MT2');
    bang([one('SELECT status FROM case_interventions WHERE id = ?', iv.id).status, paCho(L).length], ['started', 0], 'PA của L trước khi mở');
    const x = goi(() => cb.xemChon(GVCN, chonId(MT2)));
    bang(x.kyNang.map((k: any) => [k.skill, k.coO, k.coPa]), [['listening', false, true], ['speaking', false, false]], 'ô tích; PA của S chưa ai chọn thì không ghi "PA đang chạy"');
    bang(loiCua(() => mo(GVCN, than([], ['L'], MT2), MT2))?.status, 400, 'bỏ kỹ năng đang chạy PA');
    mo(GVCN, than([], [], MT2), MT2);
    bang([paCho(L).length, cs(L).chon_sos, cs(L).han_xac_nhan], [1, null, HAN(MUC(MT2))], 'sau khi mở MT2');
  }));
  check('41b-7f · MT1 mới có điểm L, MT2 chốt và mở tuyến trước, rồi MT1 mới đủ điểm: Case L đang theo MT2 giữ nguyên, không về chờ chọn', thu(() => {
    dung(MT1); diem(MT1, 'L', 3); dung(MT2, true);
    for (const [k, b] of Object.entries({ L: 3, R: 7, W1: 7, W2: 7, S: 7 })) diem(MT2, k, b);
    mo(GVCN, than([], [], MT2), MT2);
    const xem = () => moCua().map((c) => [c.topic, c.attempt_id, c.chon_sos]), truoc = xem();
    bang(truoc, [['listening', MT2, null]], 'Case ở MT2');
    m1({ S: 7 });
    assert(!!dongChon(MT1), 'MT1 vào muộn không có dòng chọn');
    bang(xem(), truoc, 'Case sau khi MT1 chốt muộn');
  }));
  check('41b-7c · MT2 hết SOS khi thẻ MT1 còn chờ: thẻ đóng, không Case treo; MT2 còn SOS ở S: S về chờ chọn ở MT2', thu(() => {
    const a = choDuyet();
    m2({ L: 7, S: 7 });
    goi(() => yc.quetYeuCau(TODAY));
    bang([one('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', a.t.id).trang_thai, moCua().filter((c) => c.chon_sos).length], ['tu_dong', 0], 'MT2 hết SOS');
    chay('DELETE FROM audit_logs WHERE action LIKE ? AND entity_id = ?', 'sos_coordination.%thay_mt', MT2);
    const b = choDuyet();
    m2({ L: 7, S: 3 });
    goi(() => yc.quetYeuCau(TODAY));
    bang([one('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', b.t.id).trang_thai, cs(b.S).chon_sos, cs(b.S).attempt_id, cs(b.S).tam], ['tu_dong', 'cho', MT2, 1], 'MT2 còn SOS ở S');
  }));
  const ngayGia = async () => (await import('../demoConfig.ts')) as any;
  void ngayGia;
  check('41b-7d · Tạm dừng lúc chờ chọn rồi quay lại: hai Case về, việc chọn mở lại, hạn từ hôm quay lại; Tạm dừng lúc chờ Head: quay lại thì S chạy; Hoàn tác Tạm dừng về như cũ', thu(() => {
    const nghi = (tt: string) => goi(() => students.setStudentStatus(HEAD, sid, tt, TODAY, 'thử'));
    m1Chot(); quaHan();
    nghi('inactive');
    bang([moCua().length, dongChon().status, may()], [0, 'removed', 0], 'lúc nghỉ');
    nghi('active');
    bang([moCua().map((c) => c.chon_sos), dongChon().status, goi(() => cb.xemChon(GVCN, chonId())).han], [['cho', 'cho'], 'pending', d.hanPhoiHop('chon_buoc_sos', `${TODAY}T03:00:00.000Z`, null)], 'quay lại');
    mo(GVCN, than()); for (const c of moCua()) chayThat(c.id, `mở sau khi quay lại ${c.topic}`);
    for (const quet of [false, true]) {
      const x = choDuyet();
      nghi('inactive'); if (quet) goi(() => yc.quetYeuCau(TODAY));
      nghi('active'); goi(() => yc.quetYeuCau(TODAY));
      const S = caseCua('S');
      assert(S, 'Case S mất'); chayThat(S.id, `S sau khi quay lại (quét ${quet})`);
      bang([one('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', x.t.id).trang_thai, dongChon().status], ['tu_dong', 'done'], 'thẻ');
    }
    m1Chot();
    const truoc = moCua().map((c) => [c.id, c.chon_sos, c.tam]);
    nghi('inactive'); goi(() => students.hoanTacTamDung(HEAD, sid));
    bang([moCua().map((c) => [c.id, c.chon_sos, c.tam]), dongChon().status], [truoc, 'pending'], 'Hoàn tác Tạm dừng');
    const y = choDuyet();
    nghi('inactive'); goi(() => students.hoanTacTamDung(HEAD, sid));
    bang([cs(y.S)?.chon_sos, the().length, dongChon().status], ['xin_bo', 1, 'pending'], 'Hoàn tác Tạm dừng lúc chờ Head');
  }));
  check('41b-7e · sửa điểm hết SOS, huỷ lượt rồi khôi phục lượt: không Case treo, khôi phục về đúng số Case và trạng thái', thu(() => {
    m1Chot();
    diem(MT1, 'L', 7); diem(MT1, 'S', 7); chayHenNgay();
    bang([moCua().length, dongChon().status], [0, 'removed'], 'hết SOS');
    diem(MT1, 'L', 3); diem(MT1, 'S', 5); chayHenNgay();
    bang([moCua().map((c) => c.chon_sos), dongChon().status], [['cho', 'cho'], 'pending'], 'SOS trở lại');
    const doc = () => moCua().map((c) => [c.id, c.topic, c.chon_sos, c.tam]);
    const huy = () => goi(() => attempts.huyLuot(HEAD, MT1, { lyDo: 'thử' })), ve = () => goi(() => attempts.reopenAttempt(HEAD, MT1));
    const a = doc(); huy(); bang(moCua().length, 0, 'huỷ lượt'); ve(); bang([doc(), dongChon().status], [a, 'pending'], 'khôi phục lượt đang chờ chọn');
    choDuyet(); const b = doc();
    huy(); ve(); goi(() => yc.quetYeuCau(TODAY)); bang([doc(), the().length], [b, 1], 'khôi phục lượt đang chờ Head');
    huy(); goi(() => yc.quetYeuCau(TODAY)); ve();
    const S = caseCua('S'); chayThat(S.id, 'thẻ đã tự đóng lúc huỷ thì S chạy');
  }));

  // ---------------------------------------------------------------- Việc 8 · tuyến theo vai, tin TVV
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const KH = () => ({ loai: 'phoi_hop', khoa: String(MT1) });
  const xemT = (p: any) => goi(() => tuyen.tuyenTheoKhoa(p, KH()));
  const vai = (key: string, chung = false) => loadPrincipal(one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.status = 'active' AND u.status = 'active'
      AND (? = 1 OR ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?) OR ur.branch_id IS NULL) ORDER BY u.id LIMIT 1`, key, chung ? 1 : 0, lop).id);
  check('41b-8a · tuyến theo vai: GVCN, GV, TVV, CX, Head thấy kỹ năng đã bỏ kèm lý do, chỉ GVCN và Head có Khôi phục; BPXL: phản hồi không có tên kỹ năng, lý do, kyNangBo; bước đầu đếm cả kỹ năng', thu(() => {
    m1Chot();
    const S = caseCua('S').id, gvL = caseCua('L').owner_user_id, KS = than().buoc as string[];
    const dauCua = (t: any) => t.buoc.find((b: any) => b.khoa === `x${chonId()}`);
    for (const p of [loadPrincipal(TVV), vai('cx')]) { const x = xemT(p); assert(x, `${p.fullName} ${p.roleKeys} không mở được tuyến`); const b = dauCua(x); bang([b.chiTiet, b.trangThai, !!b.han], ['GV đang chọn', 'dang', true], 'chưa mở'); }
    mo(GVCN, than([], ['S']));
    const hop = goi(() => ph.addCoordination(GVCN, MT1, { kind: d.COORDINATION_KINDS.find(d.laMeetingCx) })).id;
    const bpxl = loadPrincipal(one(`SELECT COALESCE(phu_trach_id, nguoi_luat) AS u FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, hop).u);
    assert(bpxl.roleKeys.includes('scheduler'), `người xếp lịch: ${bpxl.roleKeys}`);
    const t = the()[0];
    for (const [ten, p, kp] of [['GVCN', GVCN, true], ['Head', HEAD, true], ['GV', loadPrincipal(gvL), gvL === GVCN.userId], ['TVV', loadPrincipal(TVV), false], ['CX', vai('cx'), null]] as [string, any, boolean | null][]) {
      const x = xemT(p), k = x.kyNangBo?.[0];
      bang([x.kyNangBo?.length, k?.caseId, k?.ten, k?.trangThai, k?.lyDo, k?.han, k?.yc], [1, S, 'Speaking', 'cho', LY, t.han_duyet, t.id], ten);
      if (kp !== null) bang(k.khoiPhuc, kp, `${ten}: Khôi phục`);
      bang(dauCua(x).chiTiet, `${KS.length + 1}/${KS.length + 2}`, `${ten}: bước đầu`);
      assert(x.cha?.kyNangBo === undefined, 'kyNangBo chỉ ở tuyến');
    }
    const kin = () => { const x = xemT(bpxl); if (!x) return; const j = JSON.stringify(x); assert(!/Speaking|Listening|kyNangBo/.test(j) && !j.includes(LY), `BPXL thấy: ${j.slice(0, 900)}`); return true; };
    assert(kin(), 'seed: BPXL phải mở được tuyến');
    goi(() => yc.duyetYeuCau(HEAD, t.id));
    const k = xemT(GVCN).kyNangBo[0]; bang([k.trangThai, k.han, k.yc, k.khoiPhuc], ['bo', null, null, true], 'đã duyệt'); kin();
    goi(() => cb.moLaiKyNang(GVCN, chonId(), S)); bang(xemT(GVCN).kyNangBo, undefined, 'sau Khôi phục');
  }));
  check('41b-8b · tin TVV: xác nhận PA L → chưa có tin; xác nhận nốt S → đúng một tin ghi PA từng kỹ năng; Hoàn tác thì gỡ; xác nhận lại vẫn một; còn thẻ chờ thì chưa báo; HV chưa có TVV: không lỗi', thu(() => {
    const tinT = () => all(`SELECT * FROM notifications WHERE dedup_key = ?`, `sos:${MT1}:chon_xong_pa`);
    const xn = (k: string) => goi(() => { const iv = paCho(caseCua(k).id)[0];
      if (!one('SELECT 1 FROM case_issues WHERE case_id = ?', iv.case_id)) cases.suaCase(HEAD, iv.case_id, { observation: 'Hay sót ý ở phần 2, cần luyện thêm.', nhom: nhom(iv.category ?? caseCua(k).topic) }); tx(() => sosAuto.xacNhanPaQuyChe(HEAD, iv.id, duXacNhan(conn, iv.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần.' }))); chayHenNgay(); return iv.id as number; });
    m1Chot(); mo(GVCN, than());
    xn('L'); bang(tinT().length, 0, 'còn S');
    const iv = xn('S');
    const x = tinT(); bang([x.length, x[0]?.user_id, x[0]?.title.startsWith('GV đã chọn xong PA · '), x[0]?.loai_tin ?? 'biet', x[0]?.body.split('\n').map((v: string) => v.split(':')[0])], [1, TVV, true, 'biet', ['Listening', 'Speaking']], 'tin');
    goi(() => sosAuto.hoanTacXacNhanPa(HEAD, iv)); bang(tinT().length, 0, 'Hoàn tác');
    xn('S'); bang(tinT().length, 1, 'xác nhận lại');
    dung(MT1); m1(); chay('DELETE FROM notifications WHERE dedup_key = ?', `sos:${MT1}:chon_xong_pa`);
    mo(GVCN, than([], ['S'])); xn('L'); bang(tinT().length, 0, 'thẻ còn chờ Head');
    const t = the()[0].id;
    goi(() => yc.duyetYeuCau(HEAD, t)); bang(tinT().length, 1, 'Head duyệt bỏ S');
    goi(() => yc.huyQuyetDinh(HEAD, t)); bang(tinT().length, 0, 'Huỷ quyết định');
    dung(MT1); m1(); chay('UPDATE students SET consultant_user_id = NULL WHERE id = ?', sid);
    mo(GVCN, than()); xn('L'); xn('S'); bang(tinT().length, 0, 'chưa có TVV');
  }));
  /* Sau khi PTA rà (27/12). */
  const { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const ok = <T,>(fn: () => T): T => goi(() => voiXacNhan(fn));
  check('41b-9a · GV đã thêm PA đúng loại quy chế cho mọi kỹ năng lúc chờ chọn: mở tuyến xong là TVV có tin ngay (không còn lần xác nhận nào để báo); Hoàn tác mở tuyến thì gỡ', thu(() => {
    m1Chot();
    const tinT = () => all('SELECT * FROM notifications WHERE dedup_key = ? AND user_id = ?', `sos:${MT1}:chon_xong_pa`, TVV).length;
    for (const k of ['L', 'S']) { const c = caseCua(k);
      if (!one('SELECT 1 FROM case_issues WHERE case_id = ?', c.id)) cases.suaCase(HEAD, c.id, { observation: 'Hay sót ý ở phần 2, cần luyện thêm.', nhom: nhom(c.topic) });
      ok(() => cases.recordIntervention(HEAD, c.id, { kind: sosAuto.presetFor(luotCua(MT1), MUC()).kind, description: 'Kèm thêm mỗi tuần một buổi.', status: 'started', startedDate: TODAY, performerSelf: true })); }
    bang(tinT(), 0, 'chưa mở tuyến');
    mo(GVCN, than()); bang([paCho(caseCua('L').id).length, tinT()], [0, 1], 'mở tuyến');
    goi(() => cb.hoanTacMoTuyen(GVCN, chonId())); bang(tinT(), 0, 'Hoàn tác');
  }));
  check('41b-9b · Case mở từ MT trước đang chờ chọn mà bị đóng rồi mở lại (Head kết thúc Case, "Không cần theo dõi" rồi Huỷ quyết định): vẫn được hỏi PA, không kẹt "chờ chọn"', thu(() => {
    m1Chot(); mo(GVCN, than()); const L = caseCua('L').id, iv = paCho(L)[0];
    goi(() => sosAuto.xacNhanPaQuyChe(HEAD, iv.id, duXacNhan(conn, iv.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần.' })));
    m2({ L: 3, S: 5 }); bang(cs(L).chon_sos, 'cho', 'L chờ chọn ở MT2');
    const lai = (ten: string, fn: () => void) => { try { tx(() => { fn(); chayHenNgay(); bang([cs(L).status !== 'done', cs(L).chon_sos, paCho(L).length], [true, null, 1], ten); bang(sai41b(), [], ten); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
    const moMt2 = () => mo(GVCN, than([], [], MT2), MT2), dong = () => ok(() => cases.closeCaseOutcome(HEAD, L, { outcome: 'improved', note: 'HV đã theo kịp, kết thúc Case.', decision: 'end' }));
    const ktd = () => { ok(() => sosAuto.guiKhongTheoDoi(HEAD, L, { reasonCode: 'other', reasonText: 'HV đã theo kịp lớp' })); const id = one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND trang_thai = 'cho' AND doi_tuong_id = ?`, L).id; ok(() => yc.duyetYeuCau(HEAD, id)); return id; };
    lai('kết thúc, mở lại, rồi mở tuyến', () => { dong(); ok(() => cases.moLaiCase(HEAD, L)); bang(cs(L).chon_sos, 'cho', 'mở lại khi tuyến chưa mở'); moMt2(); });
    lai('kết thúc, mở tuyến, rồi mở lại', () => { dong(); moMt2(); ok(() => cases.moLaiCase(HEAD, L)); });
    lai('Không cần theo dõi, mở tuyến, Huỷ quyết định', () => { const id = ktd(); moMt2(); ok(() => yc.huyQuyetDinh(HEAD, id)); });
    lai('như trên, tuyến còn thẻ chờ Head', () => { const id = ktd(); mo(GVCN, than([goi(() => cb.xemChon(GVCN, chonId(MT2))).buoc[0].kind], [], MT2), MT2); ok(() => yc.huyQuyetDinh(HEAD, id)); });
  }));
  check('41b-9c · Case tạm chờ chọn đã có mốc của MT sau (MT cũ đủ điểm muộn): huỷ lượt rồi khôi phục lượt vẫn về chờ chọn', thu(() => {
    m1Chot(); const S = caseCua('S').id;
    chay(`INSERT INTO case_milestones (case_id, kind, occurred_on, attempt_id, attempt_no, created_at) VALUES (?, 'passed', ?, ?, 2, ?)`, S, TODAY, MT2, new Date().toISOString());
    ok(() => attempts.huyLuot(HEAD, MT1, { lyDo: 'thử' })); ok(() => attempts.reopenAttempt(HEAD, MT1));
    bang([cs(S)?.status !== 'done', cs(S)?.chon_sos, cs(S)?.tam], [true, 'cho', 1], 'Case S');
  }));
}
