/**
 * LOP-CU (chủ SP 11/11) — điểm của lượt thuộc LỚP CŨ / KHOÁ CŨ:
 *   A) lớp tự kết thúc khi em cuối chuyển đi: lượt đã tới tuần thi TRƯỚC khi lớp kết thúc mà còn ô trống vẫn là việc của GV lớp lúc thi
 *      (Công việc, Nợ điểm, Lịch Test, sổ nghĩa vụ) tới khi nhập xong. N476 (chủ SP 25/12): lượt dời / xếp SAU ngày kết thúc cũng vậy.
 *   B) em lên khoá lớp thường mới: Final / Progress khoá cũ đã tới tuần thi TRƯỚC khi khoá mới bắt đầu vẫn ở việc + lưới lớp cũ. N476 (chủ SP 25/12): lượt đó bị dời ra sau ngày ấy cũng vậy.
 *   C) Hành trình: GV / GVCN lớp em ĐANG học mở được hồ sơ lượt lớp cũ — CHỈ XEM (nhập / sửa vẫn theo lớp của lượt).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrLopCuTests(t: YThucTestKit) {
  const { check, assert, assertThrows, conn, P, TODAY, addDays } = t;
  console.log('\nLOP-CU · việc nhập điểm + xem lượt của lớp / khoá cũ');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const week: any = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const loTrinh: any = await import('../classes/loTrinhTiep.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const conOCho: any = await import('../fasttrack/conOCho.ts');
  const perms: any = await import('../permissions.ts');
  const myWork: any = await import('../worklist/mywork.ts');
  const scoreDebt: any = await import('../worklist/scoreDebt.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const so: any = await import('../phanTich/soNghiaVu.ts');
  const dtl: any = await import('../cham/diemTheoLuot.ts');
  const mig: any = await import('../migrate/prVeLopLucThi.ts');
  const { lopLucThi } = await import('../phanTich/luatBai.ts');
  const studentsSvc: any = await import('../students/students.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const { KHOA_CHAM_SPEAKING } = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const FT101 = t.classId('MB FT 101');
  const ctFt = get('SELECT programme_code FROM classes WHERE id = ?', FT101).programme_code as string;
  const thu2 = (n: number) => addDays(week.mondayOf(TODAY), -7 * (n - 1));
  const now = new Date().toISOString();
  const M = thu2(2);   // ngày lớp cũ kết thúc / khoá mới bắt đầu (thứ Hai tuần trước)

  const taoLop = (code: string, start: string) => intake.createClass(P.admin, { code, branchId: MB, kind: 'BE', isFastTrack: false, startDate: start, startPeriodId: week.ensurePeriod(start).id });
  const L1 = taoLop('MB LOPCU-1', thu2(10));   // A) sẽ kết thúc
  const L3 = taoLop('MB LOPCU-3', thu2(10));   // B) còn học (F ở lại)
  const L2 = taoLop('MB LOPCU-2', M);          // B) khoá mới của B, E
  const taoEm = (x: string, lop: number) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-LOPCU-${x}`, `Học viên LOPCU ${x}`, `hoc vien lopcu ${x.toLowerCase()}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lop, thu2(10), now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, 'BE', 6, ?, 'active', ?)`).run(sid, thu2(10), now);
    return sid;
  };
  const [A, D, K, N] = ['A', 'D', 'K', 'N'].map((x) => taoEm(x, L1.id));   // K, N: N476 (MT0 / Final dời sang sau ngày L1 kết thúc)
  const [B, E, F, G, H] = ['B', 'E', 'F', 'G', 'H'].map((x) => taoEm(x, L3.id));
  regular.planRegularTests(P.admin, L1.id);
  regular.planRegularTests(P.admin, L3.id);
  loTrinh.ghiLoTrinhTiep(QL, A, { huong: 'fast_track' });   // MT0 của A ở lớp L1
  loTrinh.ghiLoTrinhTiep(QL, G, { huong: 'fast_track' });   // MT0 của G ở lớp L3
  loTrinh.ghiLoTrinhTiep(QL, K, { huong: 'fast_track' });
  const luot = (sid: number, kind: string) => get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = ? AND status != 'cancelled'`, sid, kind).id as number;
  const [fA, fD, fB, fE, fF, m0A] = [luot(A, 'final'), luot(D, 'final'), luot(B, 'final'), luot(E, 'final'), luot(F, 'final'), luot(A, 'mt0')];
  const [fG, m0G, fH] = [luot(G, 'final'), luot(G, 'mt0'), luot(H, 'final')];
  const [m0K, fN] = [luot(K, 'mt0'), luot(N, 'final')];
  const datTuan = (aid: number, thu: string) => {
    const pid = week.ensurePeriod(thu).id;
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(pid, aid);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(pid, aid);
    conOCho.capNhatConOCho([aid]);
  };
  /* Thi TRƯỚC ngày M (2 tuần trước, đã quá hạn nhập) — còn nợ. D, E: thi SAU ngày M (tuần này) — D vẫn nợ (N476), E bị khoá mới thay. */
  for (const aid of [fA, fB, fF, m0A, m0K, fN]) datTuan(aid, thu2(3));
  for (const aid of [fD, fE]) datTuan(aid, thu2(1));
  /* N71 lên lớp (chủ SP 26/11, ELE 79 → FT): G lên FT ngày M, Final + MT0 của L3 thi SAU ngày đó (tuần này) — vẫn là bài lớp cũ. H: Final thi trước M. */
  for (const aid of [fG, m0G]) datTuan(aid, thu2(1));
  datTuan(fH, thu2(3));

  /* GV lớp lúc thi: một GV giữ mọi môn + chủ nhiệm L1, L3. GV lớp mới của B, E (L2): GV khác, không dạy L1 / L3 / FT 101. */
  const gv1Id = P.w1Teacher.userId as number;
  const gv2Id = get(`SELECT DISTINCT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
     WHERE c.branch_id = ? AND ta.status = 'active' AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) AND ta.user_id != ? ORDER BY ta.user_id LIMIT 1`,
  MB, FT101, gv1Id).id as number;
  const pc = (u: number, lop: number) => {
    for (const k of ['listening', 'reading', 'writing', 'speaking', null]) {
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?,'active',?)`).run(u, lop, k, k === null ? 1 : 0, thu2(12), now);
    }
  };
  pc(gv1Id, L1.id); pc(gv1Id, L3.id); pc(gv2Id, L2.id);

  /* Chuyển đi (ngày M): A, D sang FT 101 (lộ trình FT); B, E lên khoá lớp thường mới L2; F ở lại L3. L1 hết em → kết thúc ngày M. */
  const chuyen = (sid: number, toClass: number, route: string | null, ct: string) => {
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(M, sid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, toClass, M, now);
    conn.prepare(`UPDATE learning_cycles SET status = 'ended', ended_at = ? WHERE student_id = ? AND seq = 1`).run(M, sid);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 2, ?, ?, 6, ?, 'active', ?)`).run(sid, route, ct, M, now);
  };
  for (const sid of [A, D, K, N]) chuyen(sid, FT101, 'LT1', ctFt);
  chuyen(B, L2.id, null, 'BE'); chuyen(E, L2.id, null, 'BE');
  conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(M, L1.id);
  chuyen(G, FT101, 'LT1', ctFt);
  /* H chuyển L3 → L2 GIỮ khoá; code trước #2175 kéo cả Final (ô thi trước ngày chuyển) sang L2 — dữ liệu bản chính cũ. */
  conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(M, H);
  conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(H, L2.id, M, now);
  conn.prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ?').run(L2.id, fH);

  const gv1 = perms.loadPrincipal(gv1Id), gv2 = perms.loadPrincipal(gv2Id);
  const lr = perms.loadPrincipal(P.lrTeacher.userId), gvcnFt = perms.loadPrincipal(P.coreTeacher.userId);
  const no = (p: any, lop: number) => new Set(scoreDebt.scoreDebtCells(p, TODAY, null, [lop]).map((c: any) => c.attemptId));
  const noCuaGv = (lop: number) => new Set(scoreDebt.scoreDebtCells(QL, TODAY, null, [lop]).filter((c: any) => c.userId === gv1Id).map((c: any) => c.attemptId));
  /* Em có trong việc Nhập điểm (dòng một em: `studentId`; dòng nhiều em: `emIds`). */
  const viec = (p: any, kind?: string) => new Set((myWork.myWork(p, {}).items ?? []).filter((i: any) => i.group === 'score' && (!kind || i.kind === kind)).flatMap((i: any) => [i.studentId, ...(i.emIds ?? [])]));
  /* 39a-2: Writing thi tuần này thành việc Chấm Test từ thứ Hai tuần sau. */
  const viecTuanSau = (p: any, kind: string) => { const cu = getConfig('demo_date'); setConfig('demo_date', thu2(0)); xoaNho(); try { return viec(p, kind); } finally { setConfig('demo_date', cu); xoaNho(); } };
  const lichTest = (p: any, lop: number) => {
    const r = canCham.noQuaHan(p, { classIds: new Set([lop]), lopCuaToi: new Set([lop]) });
    return new Set([...r.dong.flatMap((d: any) => d.attemptIds), ...r.hanRieng.map((h: any) => h.attemptId)]);
  };

  /* GV không dạy A: một GV Speaking (chấm chéo S MT0) và một GV không Speaking (C2). */
  const khongDayA = `ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id IN (?, ?)) AND ur.user_id != ?`;
  const gvS = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' WHERE ur.status = 'active' AND ur.branch_id = ?
     AND EXISTS (SELECT 1 FROM user_skills us WHERE us.user_id = ur.user_id AND us.skill = 'speaking') AND ${khongDayA} ORDER BY ur.user_id LIMIT 1`, MB, L1.id, FT101, gv1Id)?.id;

  check('LOP-CU-A1 · lớp kết thúc (HV cuối chuyển đi): Final + MT0 thi trước ngày kết thúc còn trống vẫn là nợ / việc / Lịch Test của GV lớp lúc thi', () => {
    assert(get('SELECT status FROM classes WHERE id = ?', L1.id).status === 'finished', 'tiền đề: L1 đã kết thúc');
    const n = noCuaGv(L1.id);
    assert(n.has(fA) && n.has(m0A), `Nợ điểm L1 của GV: ${[...n]} (cần ${fA}, ${m0A})`);
    assert(viec(gv1, 'final').has(A), 'Công việc GV lớp lúc thi không có bài của A');
    assert(lichTest(gv1, L1.id).has(fA), `Lịch Test L1: ${[...lichTest(gv1, L1.id)]}`);
    /* Đường nhập: Lịch Test → Điểm theo lớp `thuong:final` của lớp đã kết thúc — GV đúng môn sửa được ô (RKC). */
    const r = dtl.bangTheoLuot(gv1, L1.id, 'thuong:final').thuong?.rows.find((x: any) => x.attemptId === fA);
    assert(r && r.skillSchedule.some((k: any) => k.canEdit), `Điểm theo lớp L1 (GV): ${JSON.stringify(r?.skillSchedule?.map((k: any) => [k.skill, k.canEdit]))}`);
    const dong = so.tinhBai(fA);
    assert(dong.length > 0 && dong.every((d: any) => d.khongTinh === null && d.nguoi === gv1Id && d.lop === L1.id), `sổ nghĩa vụ: ${JSON.stringify(dong)}`);
  });

  check('LOP-CU-A2 · lớp kết thúc: lượt xếp SAU ngày kết thúc (D) vẫn là việc của GV lớp cũ (N476); GV lớp mới (FT 101) không nhận việc của lớp cũ', () => {
    assert(noCuaGv(L1.id).has(fD), 'Final của D (thi sau khi lớp kết thúc) không là nợ của GV lớp cũ');
    assert(viec(gv1, 'final').has(D), 'Công việc GV lớp cũ không có Final của D');
    const dong = so.tinhBai(fD);
    assert(dong.length > 0 && dong.every((d: any) => d.khongTinh === null && d.nguoi === gv1Id && d.lop === L1.id), `sổ nghĩa vụ D: ${JSON.stringify(dong)}`);
    for (const x of [A, D]) assert(!viec(lr).has(x) && !viec(gvcnFt).has(x), 'GV lớp FT nhận việc lớp cũ');
  });

  /* N476 (chủ SP 25/12): dời bài lớp cũ sang sau ngày lớp kết thúc thì bài biến mất khỏi Công việc của mọi người. Mỗi phép kiểm chạy trong giao dịch rồi bỏ. */
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doi = (aid: number, mon: readonly string[], thuHai: string, force = false) => { for (const m of mon) skillSch.setSkillWeek(QL, aid, m, week.ensurePeriod(thuHai).id, { reason: 'Phép kiểm', today: TODAY, force }); xoaNho(); };
  const oCho = (aid: number) => get('SELECT o_cho_tu AS t FROM assessment_attempts WHERE id = ?', aid).t as string | null;
  /** Kỹ năng của lượt mà GV lớp cũ còn nợ (Writing gom về `writing`). */
  const monNo = (aid: number, ngay = TODAY) => new Set(scoreDebt.scoreDebtCells(QL, ngay, null, [L1.id]).filter((c: any) => c.attemptId === aid && c.userId === gv1Id).map((c: any) => c.skill.replace(/\d$/, '')));
  const hangS = () => attempts.baiChamSpeaking(perms.loadPrincipal(gvS), TODAY);
  const soViecS = () => (myWork.myWork(perms.loadPrincipal(gvS)).dong ?? []).find((x: any) => x.key === KHOA_CHAM_SPEAKING)?.soBai ?? 0;
  const nhapLR = () => { for (const m of ['listening', 'reading']) attempts.saveScore(gv1, m0K, m, { band: 5 }); xoaNho(); };

  check('N476-1 · lớp kết thúc, HV đã sang FT, MT0 còn S và W, dời CẢ HAI sang tuần sau ngày kết thúc: vẫn ở Chấm Speaking của GV S, nợ và Công việc của GV Writing lớp cũ', () => thu(() => {
    nhapLR();
    const truoc = soViecS();
    assert(hangS().rows.some((r: any) => r.attemptId === m0K && r.cho) && monNo(m0K).has('writing'), 'tiền đề: chưa dời thì còn việc');
    doi(m0K, ['speaking', 'writing'], thu2(1));
    assert(oCho(m0K) === thu2(1), `tiền đề: ô chờ sớm nhất sau ngày lớp kết thúc (${oCho(m0K)} / ${M})`);
    const loi: string[] = [];
    const dong = hangS().rows.find((r: any) => r.attemptId === m0K);
    if (!(dong?.cho && dong.cell.canEdit)) loi.push(`hàng Chấm Speaking: ${JSON.stringify(dong ?? null)}`);
    if (soViecS() !== truoc) loi.push(`Công việc GV Speaking: ${soViecS()} bài, cần ${truoc}`);
    if ([...monNo(m0K)].join() !== 'writing') loi.push(`nợ điểm GV lớp cũ: ${[...monNo(m0K)]}`);
    if (!viecTuanSau(gv1, 'mt0').has(K)) loi.push('Công việc GV Writing lớp cũ không có MT0');
    const s = so.tinhBai(m0K).filter((d: any) => !d.xongLuc);
    if (!s.length || s.some((d: any) => d.khongTinh !== null)) loi.push(`sổ nghĩa vụ: ${JSON.stringify(s)}`);
    if (viec(lr, 'mt0').has(K) || viec(gvcnFt, 'mt0').has(K)) loi.push('GV lớp FT nhận MT0 lớp cũ');
    assert(!loi.length, loi.join(' · '));
  }));

  check('N476-2 · đúng lịch chủ SP gửi (S tuần này, W tuần sau): S là việc ngay, W thành việc khi tới tuần', () => thu(() => {
    nhapLR();
    doi(m0K, ['speaking'], thu2(1)); doi(m0K, ['writing'], thu2(0));
    assert(hangS().rows.some((r: any) => r.attemptId === m0K && r.cho), 'S không ở hàng Chấm Speaking');
    assert(!monNo(m0K).has('writing') && monNo(m0K, thu2(0)).has('writing'), `W: hôm nay ${[...monNo(m0K)]}, tuần sau ${[...monNo(m0K, thu2(0))]}`);
  }));

  check('N476-3 · Final thi bù dời sang tuần bắt đầu ĐÚNG ngày lớp kết thúc, rồi tuần sau nữa: vẫn của GV lớp cũ, GV lớp FT không nhận', () => {
    for (const t2 of [M, thu2(1)]) thu(() => {
      doi(fN, regular.regularSheet(QL, L1.id, 'final').programme.skills, t2);
      assert(oCho(fN) === t2, `tiền đề: tuần ${t2}, ô chờ ${oCho(fN)}`);
      assert(noCuaGv(L1.id).has(fN) && viec(gv1, 'final').has(N), `${t2}: GV lớp cũ mất Final`);
      assert(!viec(lr, 'final').has(N) && !viec(gvcnFt, 'final').has(N), `${t2}: GV lớp FT nhận Final lớp cũ`);
    });
  });

  check('N476-4 · nhập điểm xong thì việc rời, xoá điểm thì về lại; HV Kết thúc học / Tạm dừng vẫn ẩn', () => {
    const con = () => { xoaNho(); return [hangS().rows.some((r: any) => r.attemptId === m0K && r.cho), monNo(m0K).has('writing'), viecTuanSau(gv1, 'mt0').has(K)].join(); };
    const chuanBi = () => { nhapLR(); doi(m0K, ['speaking', 'writing'], thu2(1)); assert(con() === 'true,true,true', `tiền đề: ${con()}`); };
    thu(() => {
      chuanBi();
      const w = attempts.attemptDetail(gv1, m0K).cells.filter((c: any) => c.skill.startsWith('writing')).map((c: any) => c.skill);
      const nhap = (band: number | null) => { attempts.saveScore(perms.loadPrincipal(gvS), m0K, 'speaking', { band }); for (const k of w) attempts.saveScore(gv1, m0K, k, { band }); };
      nhap(5);
      assert(con() === 'false,false,false' && oCho(m0K) === null, `nhập xong còn việc: ${con()}`);
      nhap(null);
      assert(con() === 'true,true,true', `xoá điểm, việc không về: ${con()}`);
    });
    for (const st of ['finished', 'inactive']) thu(() => {
      chuanBi();
      studentsSvc.setStudentStatus(P.admin, K, st, TODAY, 'Dừng');
      assert(con() === 'false,false,false', `HV ${st} còn việc: ${con()}`);
    });
  });

  check('N476-5 · MT của lớp Fast Track đã kết thúc như cũ: tuần test trước ngày kết thúc còn là việc, từ ngày kết thúc trở đi thì không', () => {
    const mt = get(`SELECT a.id, a.o_cho_tu AS t FROM assessment_attempts a WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.o_cho_tu <= ? ORDER BY a.id`, FT101, TODAY);
    const conNo = () => { xoaNho(); return scoreDebt.scoreDebtCells(QL, TODAY, null, [FT101]).some((c: any) => c.attemptId === mt.id); };
    assert(mt && conNo(), 'seed: cần MT của FT 101 còn nợ điểm');
    for (const [ngay, can] of [[addDays(mt.t, 1), true], [mt.t, false]] as const) thu(() => {
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(ngay, FT101);
      assert(conNo() === can, `kết thúc ${ngay}, tuần test ${mt.t}: ${can ? 'mất việc' : 'còn việc'}`);
    });
  });

  check('LOP-CU-B1 · HV lên khoá mới: Final khoá cũ thi trước khi khoá mới bắt đầu vẫn ở nợ / việc / Lịch Test / lưới lớp cũ', () => {
    const n = noCuaGv(L3.id);
    assert(n.has(fB) && n.has(fF), `Nợ điểm L3 của GV: ${[...n]} (cần ${fB}, ${fF})`);
    assert(viec(gv1, 'final').has(B), 'Công việc GV lớp cũ không có bài của B');
    assert(lichTest(gv1, L3.id).has(fB), `Lịch Test L3: ${[...lichTest(gv1, L3.id)]}`);
    const luoi = regular.regularSheet(QL, L3.id, 'final').rows.map((r: any) => r.attemptId);
    assert(luoi.includes(fB) && luoi.includes(fF), `lưới Final L3: ${luoi}`);
    assert(so.tinhBai(fB).every((d: any) => d.khongTinh === null && d.nguoi === gv1Id), `sổ nghĩa vụ B: ${JSON.stringify(so.tinhBai(fB))}`);
  });

  check('LOP-CU-B3 · "bài của khoá hiện tại" không lấy bài nợ khoá cũ: MT sắp tới ở hồ sơ, HV chưa có bài ở Kế hoạch Test', () => {
    const hv = studentsSvc.listStudents(QL, { classId: L2.id }).rows.find((x: any) => x.id === B);
    const cu = new Set(conn.prepare(`SELECT a.id FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.student_id = ? AND cy.seq = 1`).all(B).map((r: any) => r.id));
    assert(hv && !cu.has(hv.nextMock?.id), `MT sắp tới của B là bài khoá cũ: ${JSON.stringify(hv?.nextMock)}`);
    assert(regular.regularSheet(QL, L3.id, 'final').rows.some((r: any) => r.attemptId === fB), 'tiền đề: Final khoá cũ của B còn ở lưới L3');
  });

  check('LOP-CU-B2 · khoá cũ: lượt xếp SAU khi khoá mới bắt đầu (E) không kéo lại; GV khoá mới không nhận việc khoá cũ', () => {
    assert(!no(QL, L3.id).has(fE), 'Final của E thành nợ');
    assert(!regular.regularSheet(QL, L3.id, 'final').rows.some((r: any) => r.attemptId === fE), 'lưới L3 có Final của E');
    assert(!viec(gv2).has(B), 'GV khoá mới nhận việc khoá cũ');
  });

  /* N476 cho khoá lớp thường cũ (chủ SP 25/12 "Giữ như N476"): khoá mới bắt đầu ngày M; Final / Progress khoá cũ đã có tuần trước M rồi bị dời ra sau M. */
  const monLT = regular.regularSheet(QL, L3.id, 'final').programme.skills as string[];
  /** Còn là việc của GV lớp cũ ở: nợ điểm, Công việc, lưới lớp cũ, sổ nghĩa vụ. */
  const bonNoi = (sid: number, aid: number, kind: string) => {
    xoaNho();
    const s = so.tinhBai(aid).filter((d: any) => !d.xongLuc);
    return [noCuaGv(L3.id).has(aid), viec(gv1, kind).has(sid), regular.regularSheet(QL, L3.id, kind).rows.some((r: any) => r.attemptId === aid),
      s.length > 0 && s.every((d: any) => d.khongTinh === null && d.nguoi === gv1Id && d.lop === L3.id)].join();
  };

  const cachDoi: Record<string, (aid: number) => void> = {
    'Head dời tay': (aid) => doi(aid, monLT, thu2(1), true),
    'GV gõ "-"': (aid) => { datTuan(aid, M); for (const m of monLT) regular.saveRegularScore(gv1, aid, m, { noShow: true, lyDo: 'Phép kiểm' }, TODAY); },
  };
  for (const kind of ['final', 'progress']) for (const [cach, dat] of Object.entries(cachDoi)) {
    check(`N476-6 · HV đã lên khoá lớp thường mới, ${kind} khoá cũ dời sang sau ngày khoá mới bắt đầu (${cach}): vẫn là việc của GV lớp cũ tới khi có điểm`, () => thu(() => {
      const aid = luot(B, kind);
      dat(aid);
      const tuan = oCho(aid)!;
      assert(tuan > M, `tiền đề: ô chờ sớm nhất sau ngày khoá mới bắt đầu (${tuan} / ${M})`);
      assert(bonNoi(B, aid, kind) === 'true,true,true,true', `nợ, Công việc, lưới, sổ: ${bonNoi(B, aid, kind)}`);
      assert(!viec(gv2).has(B), 'GV khoá mới nhận việc khoá cũ');
      const hv = studentsSvc.listStudents(QL, { classId: L2.id }).rows.find((x: any) => x.id === B);
      assert(hv && hv.nextMock?.id !== aid, 'bài khoá cũ thành "MT sắp tới"');
      for (const m of monLT) regular.saveRegularScore(gv1, aid, m, { score: 8, total: 10 });
      xoaNho();
      assert(!noCuaGv(L3.id).has(aid) && !viec(gv1, kind).has(B), 'nhập đủ rồi còn việc');
    }));
  }

  check('N476-7 · bài khoá cũ CHƯA TỪNG có tuần trước ngày khoá mới bắt đầu (E): dời thêm cũng không kéo lại', () => thu(() => {
    doi(fE, monLT, thu2(0));
    const can = scoreDebt.scoreDebtCells(QL, thu2(0), null, [L3.id]).some((c: any) => c.attemptId === fE);
    assert(!can && !regular.regularSheet(QL, L3.id, 'final').rows.some((r: any) => r.attemptId === fE), 'Final của E bị kéo lại');
  }));

  check('LOP-CU-C1 · Hành trình: GV / GVCN lớp HV đang học mở hồ sơ lượt lớp cũ — chỉ xem', () => {
    for (const [ten, p] of [['GVBM FT 101', lr], ['GVCN FT 101', gvcnFt]] as const) {
      const d = regular.regularAttemptDetail(p, fA);
      assert(d.dong?.attemptId === fA, `${ten}: lượt Final lớp cũ`);
      const mon = d.dong.skillSchedule ?? [];
      assert(mon.length > 0 && mon.every((s: any) => !s.canEdit && !s.nhanXetDuoc && !s.goDau) && !d.canCancel && !d.canPlan, `${ten}: Final sửa được ${JSON.stringify(mon)}`);
      const m = attempts.attemptDetail(p, m0A);
      assert(m.id === m0A && m.cells.every((c: any) => !c.canEdit), `${ten}: MT0 sửa được ${JSON.stringify(m.cells.map((c: any) => [c.skill, c.canEdit]))}`);
    }
    const dB = regular.regularAttemptDetail(gv2, fB);
    assert(dB.dong?.attemptId === fB, 'GV khoá mới: Final khoá cũ của B');
  });

  check('LOP-CU-C2 · quyền: nhập / sửa vẫn theo lớp của lượt; GV không dạy HV hiện tại vẫn bị chặn', () => {
    assertThrows(() => regular.saveRegularScore(lr, fA, 'listening', { score: 5, total: 10 }), /quyền|phạm vi|không được|phân công/i, 'GV lớp FT nhập điểm Final lớp cũ');
    assertThrows(() => attempts.saveScore(lr, m0A, 'listening', { band: 5 }), /quyền|phạm vi|không được|phân công/i, 'GV lớp FT nhập điểm MT0 lớp cũ');
    assertThrows(() => regular.regularAttemptDetail(gv2, fA), /phạm vi|quyền/i, 'GV không dạy A xem Final của A');
    /* N71 (chủ SP 25/11): S của MT0 là chấm CHÉO — GV Speaking chi nhánh vẫn mở MT0 của lớp vừa kết thúc để chấm S (`lopConViec`); GV không Speaking vẫn chặn.
       Dựng cả hai người tất định (không dựa vào gv2 có kỹ năng S hay không). */
    const gvKhongS = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' WHERE ur.status = 'active' AND ur.branch_id = ?
       AND NOT EXISTS (SELECT 1 FROM user_skills us WHERE us.user_id = ur.user_id AND us.skill = 'speaking')
       AND NOT EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.user_id = ur.user_id AND ta.skill = 'speaking' AND ta.status = 'active') AND ${khongDayA}
       ORDER BY ur.user_id LIMIT 1`, MB, L1.id, FT101, gv1Id)?.id;
    assert(gvS && gvKhongS, `seed: cần một GV Speaking (${gvS}) và một GV không Speaking (${gvKhongS}) không dạy A`);
    const pS = perms.loadPrincipal(gvS), pKhong = perms.loadPrincipal(gvKhongS);
    assert(perms.laGvSpeaking(pS) && !perms.laGvSpeaking(pKhong), 'tiền đề vai Speaking');
    attempts.attemptDetail(pS, m0A);   // GV Speaking mở được MT0 lớp vừa kết thúc
    assertThrows(() => attempts.attemptDetail(pKhong, m0A), /phạm vi|quyền/i, 'GV không Speaking, không dạy A xem MT0 của A');
    assertThrows(() => regular.regularAttemptDetail(lr, fB), /phạm vi|quyền/i, 'GV FT 101 xem Final của B (không dạy B)');
    /* Quản lý chỉ xem qua grant chi nhánh của lớp lượt — không có lối "đang dạy em" (không phân công). */
    assert(!perms.xemLuotQuaLopDangHoc(QL, A), 'Quản lý được mở qua "đang dạy HV"');
  });

  check('LOP-CU-A3 · GV lớp lúc thi nhập xong (lớp đã kết thúc / khoá cũ) → hết nợ, hết việc', () => {
    const mon = regular.regularSheet(QL, L1.id, 'final').programme.skills as string[];
    for (const aid of [fA, fB]) for (const k of mon) regular.saveRegularScore(gv1, aid, k, { score: 8, total: 10 });
    assert(!noCuaGv(L1.id).has(fA) && !noCuaGv(L3.id).has(fB), 'còn nợ sau khi nhập đủ');
    const v = viec(gv1, 'final');
    assert(!v.has(A) && !v.has(B), 'còn việc sau khi nhập đủ');
    assert(so.tinhBai(fA).every((d: any) => d.xongLuc), `sổ chưa ghi xong: ${JSON.stringify(so.tinhBai(fA))}`);
  });

  check('N71-LEN-LOP-1 · HV lên FT trước tuần Final: Final + MT0 lớp cũ thi SAU ngày chuyển thuộc GV lớp cũ ở sổ nghĩa vụ (Phân tích GV) như Công việc', () => {
    assert(noCuaGv(L3.id).has(fG) && viec(gv1, 'final').has(G), 'tiền đề: Công việc / nợ điểm của GV lớp cũ có Final của G');
    for (const aid of [fG, m0G]) {
      const d = so.tinhBai(aid).filter((x: any) => !x.sCheo);
      assert(d.length > 0 && d.every((x: any) => x.lop === L3.id && x.nguoi === gv1Id && x.khongTinh === null), `sổ nghĩa vụ lượt ${aid}: ${JSON.stringify(d)}`);
    }
  });

  check('N71-LEN-LOP-2 · migrate VE-LOP-LUC-THI: lượt bị kéo sang lớp mới còn ô thi trước ngày vào lớp → về lớp lúc thi (nhật ký, chạy lại không đổi, khôi phục được)', () => {
    assert(!noCuaGv(L3.id).has(fH) && so.tinhBai(fH).every((x: any) => x.lop === L3.id), 'tiền đề: lượt H ở L2, sổ đã theo lớp lúc thi');
    const doi = mig.doiVeLopLucThi(conn);
    assert(doi.some((d: any) => d.id === fH && d.cu === L2.id && d.moi === L3.id), `đổi: ${JSON.stringify(doi)}`);
    assert(get('SELECT class_id FROM assessment_attempts WHERE id = ?', fH).class_id === L3.id && noCuaGv(L3.id).has(fH), 'Final của H chưa về việc GV lớp cũ');
    assert(!doi.some((d: any) => [fA, fB, fD, fE, fF, fG, m0A, m0G].includes(d.id)), 'đổi lượt đang đúng lớp');
    assert(!mig.doiVeLopLucThi(conn).length, 'chạy lại còn đổi');
    /* Em quay lại lớp cũ (L1 → L2 → L1, lượt mang L1): ô thi lúc ở L2 theo ghi danh — không ghi công cho L1; lượt thi ở L1 trước khi đi vẫn của L1. */
    const gd = [{ lop: 1, tu: '2026-01-05', den: '2026-03-02' }, { lop: 2, tu: '2026-03-02', den: '2026-05-04' }, { lop: 1, tu: '2026-05-04', den: null }];
    assert(lopLucThi(gd, '2026-03-16', 1) === 2 && lopLucThi(gd, '2026-02-09', 1) === 1 && lopLucThi(gd, '2026-05-11', 1) === 1 && lopLucThi(gd, '2026-03-16', 2) === 2,
      'lopLucThi khi HV quay lại lớp cũ');
    const tra = mig.khoiPhucVeLopLucThi(conn);
    assert(tra.includes(fH) && get('SELECT class_id FROM assessment_attempts WHERE id = ?', fH).class_id === L2.id && !mig.khoiPhucVeLopLucThi(conn).length, 'khôi phục');
  });
}
