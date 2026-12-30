/**
 * PHÉP KIỂM Đợt 65c (N557, chủ SP 30/12): Checkpoint do Head tự xếp; công tắc "Tự xếp Checkpoint" theo lớp, bật thì lượt kế = Checkpoint gần nhất của lớp
 * + `moc_lap` tuần, một lượt một lần. Bài tự đặt (số trên 500) và lớp không có Test không đụng.
 */
export async function runPrDot65cTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const hoanTacLich: any = await import('../keHoach/hoanTacLich.ts');
  const week: any = await import('../platform/week.ts');
  const tongQuan: any = await import('../worklist/tongQuan.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const classes: any = await import('../classes/classes.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { readFileSync } = await import('node:fs');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 65c · Checkpoint do Head xếp, công tắc theo lớp (N557)');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const loi = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB PET 01' AND ta.is_core = 1 AND ta.status = 'active'`).id as number;
  const T2 = week.mondayOf(TODAY) as string;
  const tuan = (n: number) => addDays(T2, 7 * n) as string;
  const kyId = (n: number) => week.ensurePeriod(tuan(n)).id as number;
  const MON = ['listening', 'speaking', 'reading', 'writing'];
  const deu = (n: number) => Object.fromEntries(MON.map((k) => [k, kyId(n)]));
  let soLop = 60;
  /** Lớp KET khai giảng `truoc` tuần trước; `bat` = công tắc. */
  const lopKet = (truoc = 9, bat = false, ct = 'KET') => {
    const lop = intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: ct, so: String(soLop += 1), startPeriodId: kyId(-truoc),
      slots: [{ skill: null, userId: GV, isCore: true }, ...MON.map((skill) => ({ skill, userId: GV, isCore: false }))] }).id as number;
    if (bat) conn.prepare('UPDATE classes SET cp_tu_dong = 1 WHERE id = ?').run(lop);
    xoaNho();
    return lop;
  };
  let soHv = 0;
  const them = (lop: number, n = 1, tu = -9) => {
    const r = intake.commitIntake(P.admin, { classId: lop, taoViec: false, rows: Array.from({ length: n }, () => ({ fullName: `Thử CP ${soHv += 1}`, startWeek: tuan(tu), email: emailThu(), dob: '2012-01-01' })) });
    assert(r.added === n, `thêm HV: ${JSON.stringify(r.failed)}`);
    xoaNho();
    return r.studentIds as number[];
  };
  /** Checkpoint còn hiệu lực của HV: [số, cách tuần này mấy tuần]. */
  const cps = (sid: number) => all(`SELECT a.attempt_no AS so, p.week_start AS w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.student_id = ? AND a.kind = 'checkpoint' AND a.status != 'cancelled' ORDER BY a.attempt_no`, sid)
    .map((r) => [r.so, r.w ? Math.round((Date.parse(r.w) - Date.parse(T2)) / 604800000) : null]);
  const xep = (lop: number, sids: number[], n: number, w: number) => {
    for (const studentId of sids) keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId, kind: `cp${n}`, tuan: deu(w), force: true });
    xoaNho();
  };
  const quet = (lop: number, w = 0) => { xoaNho(); regular.quetCheckpoint(lop, addDays(TODAY, 7 * w)); xoaNho(); };
  const luoi = (lop: number) => { xoaNho(); return keHoach.luoiThuong(P.mbManager, lop); };
  const cot = (lop: number) => luoi(lop).cot.map((c: any) => [c.kind, c.deXuat && Math.round((Date.parse(c.deXuat) - Date.parse(T2)) / 604800000)]);
  const dem = () => JSON.stringify(all(`SELECT id, status, planned_period_id, attempt_no, class_id FROM assessment_attempts ORDER BY id`));
  const audit = (lop: number, action: string) => all(`SELECT after_json FROM audit_logs WHERE entity_type = 'class' AND entity_id = ? AND action = ? ORDER BY id`, lop, action);

  // -------------------------------------------------------------- hàm chung (mục 2, 4)
  check('65c-2 · hàm chung: Checkpoint gần nhất + chu kỳ; tuần đã qua → tuần này; lớp chưa có → tuần học thứ chu kỳ; không khai giảng → tuần này; số đếm 1, 2, 3', () => {
    const f = (luot: any[], khaiGiang: string | null = tuan(-3)) => { const k = d.checkpointKe({ mocLap: 6, khaiGiang, luot, homNay: TODAY }); return [k.no, k.tuan]; };
    bang(f([]), [1, tuan(2)], 'chưa có lượt nào');
    bang(f([], tuan(-20)), [1, T2], 'tuần học thứ 6 đã qua');
    bang(f([], null), [1, T2], 'không khai giảng');
    bang(f([{ no: 1, tuan: tuan(-2) }]), [2, tuan(4)], 'gần nhất + 6');
    bang(f([{ no: 1, tuan: tuan(-20) }]), [2, T2], 'tính ra đã qua');
    bang(f([{ no: 1, tuan: tuan(-20) }, { no: 2, tuan: tuan(-1) }], null), [3, tuan(5)], 'lượt gần nhất, không cần khai giảng');
    bang(f([{ no: 1, tuan: tuan(-1) }, { no: 2, tuan: null }]), [3, tuan(5)], 'lượt trống tuần vẫn giữ số');
  });

  // -------------------------------------------------------------- mục 1
  check('65c-1 · công tắc theo lớp: mặc định tắt; Head bật, tắt có nhật ký; GV 403; lớp không Test, lớp Progress / Final, FT 400; hàng lớp có cờ', thu(() => {
    const lop = lopKet();
    them(lop, 1);
    const hang = (id: number) => { xoaNho(); return keHoach.danhSachLop(P.mbManager, {}).lop.find((l: any) => l.id === id); };
    assert(hang(lop).cpTuDong === false, `mặc định phải tắt: ${hang(lop).cpTuDong}`);
    keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: true });
    assert(hang(lop).cpTuDong === true, 'bật xong hàng lớp phải bật');
    keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: false });
    assert(hang(lop).cpTuDong === false, 'tắt lại');
    bang(audit(lop, 'ke_hoach.cp_tu_dong').map((r) => JSON.parse(r.after_json).bat), [true, false], 'nhật ký');
    assert(d.nhanHanhDongNhatKy('ke_hoach.cp_tu_dong') !== 'Thao tác hệ thống', 'nhật ký chưa có tên việc');
    assert(loi(() => keHoach.datCpTuDong(loadPrincipal(GV), { classId: lop, bat: true }))?.status === 403, 'GV bật được');
    const dau = (loai: string, ct?: string) => keHoach.danhSachLop(P.mbManager, {}).lop.find((l: any) => l.loai === loai && (!ct || l.chuongTrinh === ct)).id as number;
    for (const id of [dau('thuong', 'BE'), dau('ft')]) { assert(loi(() => keHoach.datCpTuDong(P.mbManager, { classId: id, bat: true }))?.status === 400, `lớp ${id} bật được`); assert(hang(id).cpTuDong == null, `lớp ${id} có cờ`); }
    conn.prepare('UPDATE classes SET moc_lap = 0 WHERE id = ?').run(lop); xoaNho();
    assert(loi(() => keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: true }))?.status === 400 && hang(lop).cpTuDong == null, 'lớp không có Test bật được');
  }));

  check('65c-1 · bật khi lượt gần nhất đã qua: xếp luôn lượt kế; Hoàn tác gỡ đúng lượt đó và tắt lại', thu(() => {
    const lop = lopKet();
    const hv = them(lop, 2);
    xep(lop, hv, 1, -2);
    const truoc = dem();
    const r = keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: true });
    xoaNho();
    for (const s of hv) bang(cps(s), [[1, -2], [2, 4]], 'lượt kế');
    assert(r.dao > 0, 'không có bản ghi hoàn tác');
    keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: false, dao: r.dao });
    assert(dem() === truoc && one('SELECT cp_tu_dong AS c FROM classes WHERE id = ?', lop).c === 0, 'Hoàn tác chưa về như trước');
  }));

  // -------------------------------------------------------------- mục 2, 3
  check('65c-2 · bật, lớp chưa có Checkpoint nào: chờ Head; Head xếp lượt đầu (kể cả khi bật), qua tuần → một lượt kế cách 6 tuần, quét lại không thêm', thu(() => {
    const lop = lopKet(9, true);
    const hv = them(lop, 2);
    quet(lop);
    for (const s of hv) bang(cps(s), [], 'chưa có lượt đầu');
    xep(lop, hv, 1, 1);
    quet(lop);
    for (const s of hv) bang(cps(s), [[1, 1]], 'lượt đang chờ thi');
    quet(lop, 2); quet(lop, 2);
    for (const s of hv) bang(cps(s), [[1, 1], [2, 7]], 'gần nhất + 6, không theo khai giảng');
    regular.sinhCheckpointKeTiep(null, addDays(TODAY, 14)); xoaNho();
    bang(cps(hv[0]), [[1, 1], [2, 7]], 'quét thứ Hai');
    /* Head vẫn xếp tay được lượt sau khi đang bật. */
    xep(lop, [hv[0]], 3, 13);
    bang(cps(hv[0]), [[1, 1], [2, 7], [3, 13]], 'Head xếp tay khi bật');
  }));

  check('65c-2 · bật: Head dời lượt gần nhất thì lượt kế theo tuần mới; lượt đang trống tuần thì chưa xếp; tuần tính ra đã qua → tuần này', thu(() => {
    const lop = lopKet(30, true);
    const [a] = them(lop, 1);
    xep(lop, [a], 1, 1);
    const id = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint'`, a).id as number;
    keHoach.luuDot(P.mbManager, { attemptId: id, kyNang: MON.map((k) => ({ skill: k, periodId: kyId(3) })), force: true });
    quet(lop, 2);
    bang(cps(a), [[1, 3]], 'đã dời, chưa tới');
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(id);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(id);
    quet(lop, 5);
    bang(cps(a), [[1, null]], 'đang trống tuần');
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(kyId(-20), id);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(kyId(-20), id);
    quet(lop);
    bang(cps(a), [[1, -20], [2, 0]], 'tính ra đã qua');
  }));

  check('65c-2 · bật: HV đủ điểm thì có ngay lượt kế, HV còn chờ thì chưa; hai HV cùng một số, cùng tuần', thu(() => {
    const lop = lopKet(9, true);
    const [a, b] = them(lop, 2);
    xep(lop, [a, b], 1, 0);
    const id = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint'`, a).id as number;
    for (const k of MON) regular.saveRegularScore(P.admin, id, k, { score: 25, total: 30 }, TODAY);
    xoaNho();
    bang([cps(a), cps(b)], [[[1, 0], [2, 6]], [[1, 0]]], 'HV đủ điểm trước');
    quet(lop, 1);
    bang([cps(a), cps(b)], [[[1, 0], [2, 6]], [[1, 0], [2, 6]]], 'HV sau theo đúng lượt của lớp');
  }));

  check('65c-3 · tắt: quét, nhập đủ điểm, thứ Hai không sinh gì; lượt đã xếp giữ nguyên', thu(() => {
    const lop = lopKet();
    const [a] = them(lop, 1);
    xep(lop, [a], 1, 0);
    const id = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint'`, a).id as number;
    for (const k of MON) regular.saveRegularScore(P.admin, id, k, { score: 25, total: 30 }, TODAY);
    const truoc = dem();
    quet(lop, 3); regular.sinhCheckpointKeTiep([lop], addDays(TODAY, 70)); regular.sinhCheckpointKeTiep(null, addDays(TODAY, 70));
    bang(cps(a), [[1, 0]], 'không sinh');
    assert(dem() === truoc, 'có lượt đổi');
    /* Bật rồi tắt: lượt đã sinh ở lại. */
    keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: true }); xoaNho();
    bang(cps(a), [[1, 0], [2, 6]], 'bật');
    keHoach.datCpTuDong(P.mbManager, { classId: lop, bat: false }); xoaNho();
    bang(cps(a), [[1, 0], [2, 6]], 'tắt giữ lượt đã xếp');
  }));

  check('65c-2 · bật: Head bỏ cả lượt kế thì hệ thống không xếp lại; lượt ẩn từ 06/11 thì mở lại đúng lượt, tuần mới', thu(() => {
    const lop = lopKet(9, true);
    const [a] = them(lop, 1);
    xep(lop, [a], 1, -1);
    quet(lop);
    bang(cps(a), [[1, -1], [2, 5]], 'lượt kế');
    const id = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2`, a).id as number;
    const huy = (lyDo: string) => conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = ?, cancelled_at = '2026-11-06' WHERE id = ?`).run(lyDo, id);
    huy('Head bỏ'); quet(lop);
    bang(cps(a), [[1, -1]], 'Head đã bỏ');
    huy(regular.LY_DO_TAT_CP);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(kyId(-8), id);
    quet(lop);
    bang(cps(a), [[1, -1], [2, 5]], 'lượt ẩn mở lại');
    bang(all(`SELECT DISTINCT planned_period_id AS p FROM attempt_skills WHERE attempt_id = ?`, id), [{ p: kyId(5) }], 'tuần từng môn');
  }));

  // -------------------------------------------------------------- mục 4, 5
  check('65c-4 · Kế hoạch Test: lớp chưa có lượt → Checkpoint 1 ở tuần học 6; có rồi → Checkpoint kế cách 6 tuần, số nối tiếp; cột đã có đề xuất đúng tuần của lượt; bật vẫn xếp tay được', thu(() => {
    const lop = lopKet(3);
    const hv = them(lop, 2, -3);
    bang(cot(lop), [['cp1', 2]], 'chưa có lượt');
    assert(luoi(lop).cpTay === true, 'cpTay');
    xep(lop, [hv[0]], 1, 1);
    bang(cot(lop), [['cp1', 1], ['cp2', 7]], 'đã có lượt 1');
    conn.prepare('UPDATE classes SET cp_tu_dong = 1, start_period_id = NULL WHERE id = ?').run(lop);
    bang(cot(lop), [['cp1', 1], ['cp2', 7]], 'bật, không khai giảng');
    assert(luoi(lop).cpTay === true, 'bật: vẫn xếp tay');
    const moi = lopKet(); them(moi, 1);
    conn.prepare('UPDATE classes SET start_period_id = NULL WHERE id = ?').run(moi);
    bang(cot(moi), [['cp1', 0]], 'không khai giảng, chưa có lượt');
  }));

  check('65c-5 · "Xếp cả lớp theo đề xuất" ở lớp liên tục (kể cả không khai giảng): cả lớp vào lượt đề xuất, HV đã có lượt thì không dời; Hoàn tác được; GV 403', thu(() => {
    const lop = lopKet();
    const hv = them(lop, 3);
    conn.prepare('UPDATE classes SET start_period_id = NULL WHERE id = ?').run(lop); xoaNho();
    assert(loi(() => keHoach.xepCaLopDeXuat(loadPrincipal(GV), lop))?.status === 403, 'GV xếp được');
    const truoc = dem();
    const r = keHoach.xepCaLopDeXuat(P.mbManager, lop); xoaNho();
    assert(r.daLuu === 3 && r.dao > 0, JSON.stringify(r));
    for (const s of hv) bang(cps(s), [[1, 0]], 'xếp cả lớp');
    hoanTacLich.hoanTacXep(P.mbManager, r.dao); xoaNho();
    assert(dem() === truoc, 'Hoàn tác');
    /* Lớp đang có lượt chờ thi, thiếu một HV: chỉ xếp HV đó vào đúng lượt đang có. */
    xep(lop, [hv[0]], 1, 2);
    const r2 = keHoach.xepCaLopDeXuat(P.mbManager, lop); xoaNho();
    assert(r2.daLuu === 2, JSON.stringify(r2));
    for (const s of hv) bang(cps(s), [[1, 2]], 'vào lượt đang chờ');
  }));

  // -------------------------------------------------------------- mục 6
  check('65c-6 · HV vào sau, công tắc tắt: có luôn lượt từ tuần này trở đi của lớp (đúng số, đúng tuần), không có lượt đã qua; lớp chưa có lượt sắp tới → không có gì', thu(() => {
    const lop = lopKet();
    const cu = them(lop, 2);
    xep(lop, cu, 1, -3);
    bang(cps(them(lop, 1)[0]), [], 'chỉ có lượt đã qua');
    xep(lop, cu, 2, 3);
    bang(cps(them(lop, 1)[0]), [[2, 3]], 'có luôn lượt sắp tới');
    bang(cps(them(lop, 1, 5)[0]), [], 'HV bắt đầu sau lượt đó');
    bang(cps(cu[0]), [[1, -3], [2, 3]], 'HV cũ giữ nguyên');
  }));

  check('65c-6 · HV chuyển sang lớp liên tục khác giữa lộ trình: lượt chưa thi theo tuần của lớp mới, giữ số của HV (N564)', thu(() => {
    const x = lopKet(), y = lopKet();
    const [a] = them(x, 1), hvY = them(y, 1);
    xep(x, [a], 1, 2);
    xep(y, hvY, 1, -4); xep(y, hvY, 2, 1);
    const truoc = dem();
    const kq = htcn.chuyenNgayCoHoanTac(P.mbManager, a, [x, y], () => lenh.raLenh(P.mbManager, { lopNguonId: x, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: a, huong: 'chuyen_lop', toClassId: y, tuan: T2 }] }), () => true); xoaNho();
    assert(one(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, a).c === y, 'chưa sang lớp mới');
    bang(cps(a), [[1, 1]], 'tuần theo lượt 2 của lớp mới, số vẫn là Checkpoint 1');
    bang(one(`SELECT luot_lop AS l FROM assessment_attempts WHERE student_id = ? AND class_id = ?`, a, y).l, 2, 'lượt của lớp mới');
    bang(cot(y).map((c: any) => c[0]), ['cp1', 'cp2', 'cp3'], 'số Checkpoint của lớp mới không nhảy');
    htcn.hoanTacChuyenNgay(P.mbManager, a, kq.dao); xoaNho();
    bang(cps(a), [[1, 2]], 'Hoàn tác chuyển lớp trả đúng lượt cũ');
    assert(dem() === truoc, 'Hoàn tác chuyển lớp: lượt chưa về như trước');
  }));

  // -------------------------------------------------------------- mục 7
  check('65c-7 · lên bản kế: không huỷ lượt công tắc sinh, không hiện lại lượt ẩn từ 06/11; mã nguồn hết `CONG_TAC_CP`', thu(() => {
    const lop = lopKet(9, true);
    const [a, b] = them(lop, 2);
    xep(lop, [a, b], 1, -1); quet(lop);
    bang(cps(a), [[1, -1], [2, 5]], 'công tắc sinh');
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = 'Tạm tắt Checkpoint tự sinh (chủ SP 06/11)' WHERE student_id = ? AND attempt_no = 2`).run(b);
    const truoc = dem();
    assert(!('CONG_TAC_CP' in d), 'còn hằng CONG_TAC_CP');
    assert(!/prTatCp/i.test(readFileSync('server/src/migrate.ts', 'utf8')), 'migrate còn gọi prTatCp');
    assert(dem() === truoc, 'lượt đổi');
  }));

  // -------------------------------------------------------------- mục 8
  check('65c-8 · "Test sắp tới" ở Lớp của tôi có Checkpoint; lớp liên tục không bị "thiếu mốc tiếp theo"; Lịch Test nêu lớp chưa xếp', thu(() => {
    const lop = lopKet();
    const [a] = them(lop, 1);
    const gv = () => { xoaNho(); return loadPrincipal(GV); };
    const ke = () => tongQuan.testSapToiCuaGv(gv()).find((r: any) => r.classId === lop);
    const lich = (p: any) => { xoaNho(); return canCham.lichTest(p, kyId(0), null, TODAY, {}).chuaXepCp.filter((l: any) => l.classId === lop); };
    const thieu = () => { xoaNho(); return classes.classRoster(P.mbManager, lop).find((s: any) => s.id === a).missing.map((m: any) => m.key); };
    assert(ke().testKeTiep === null, 'chưa xếp');
    assert(!thieu().includes('next_milestone'), `thiếu mốc: ${thieu()}`);
    assert(lich(P.mbManager).length === 1 && lich(P.mbManager)[0].xepDuoc === true, `Head: ${JSON.stringify(lich(P.mbManager))}`);
    assert(lich(gv()).length === 1 && lich(gv())[0].xepDuoc === false, `GV: ${JSON.stringify(lich(gv()))}`);
    xep(lop, [a], 1, 0);
    assert(ke().testKeTiep === `Checkpoint 1 · ${d.tuanLich(T2, TODAY)}` && ke().testTuanNay === true, JSON.stringify(ke()));
    assert(tongQuan.lopToiDay(gv(), { ct: 'thuong' }).rows.find((r: any) => r.classId === lop).testKeTiep === ke().testKeTiep, 'Tổng quan GV khác Lớp của tôi');
    assert(!lich(P.mbManager).length, 'đã xếp mà vẫn nêu');
  }));

  check('65c · bài tự đặt của chương trình (số trên 500) và lớp không Test: quét, bật không đụng', thu(() => {
    const lop = lopKet(9, true);
    const [a] = them(lop, 1);
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, a).id as number;
    conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?, ?, 1010, 'checkpoint', ?, ?, 'planned', '2026-01-01')`).run(cy, a, lop, kyId(-1));
    quet(lop);
    bang(cps(a), [[1010, -1]], 'không coi là Checkpoint gần nhất');
    conn.prepare('UPDATE classes SET moc_lap = 0 WHERE id = ?').run(lop);
    quet(lop, 3);
    bang(cps(a), [[1010, -1]], 'lớp không Test');
  }));
}
