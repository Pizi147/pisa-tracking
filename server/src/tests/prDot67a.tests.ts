/**
 * PHÉP KIỂM Đợt 67a (N562, N564): "số của HV" (`attempt_no`) tách khỏi "lượt của lớp" (`luot_lop`). HV đã thi Checkpoint 3 ở lớp cũ → lượt kế ở lớp mới là
 * Checkpoint 4 và luôn xếp được; màn theo lớp gom theo lượt của lớp, hồ sơ theo số của HV. Không đánh lại số lượt đã có.
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot67aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 67a · Số Checkpoint của HV tách khỏi lượt của lớp (N564)');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const hoanTacLich: any = await import('../keHoach/hoanTacLich.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const theoLuot: any = await import('../cham/diemTheoLuot.ts');
  const phanTich: any = await import('../classes/phanTichLop.ts');
  const classes: any = await import('../classes/classes.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const thieu: any = await import('../cham/thieuDiem.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const standing: any = await import('../students/standing.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const daXong: any = await import('../phanTich/viecDaXong.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string;
  const GV = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB PET 01' AND ta.is_core = 1 AND ta.status = 'active'`).id as number;
  const tuan = (n: number) => addDays(T2, 7 * n) as string, ky = (n: number) => week.ensurePeriod(tuan(n)).id as number;
  const MON = ['listening', 'speaking', 'reading', 'writing'], deu = (n: number) => Object.fromEntries(MON.map((k) => [k, ky(n)]));
  let so = 0;
  const lopKet = (bat = false) => lam(() => {
    const id = intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: 'KET', so: String(170 + ++so), startPeriodId: ky(-20),
      slots: [{ skill: null, userId: GV, isCore: true }, ...MON.map((skill) => ({ skill, userId: GV, isCore: false }))] }).id as number;
    if (bat) chay('UPDATE classes SET cp_tu_dong = 1 WHERE id = ?', id);
    return id;
  });
  const them = (lop: number, n = 1, tu = -20) => lam(() => intake.commitIntake(P.admin, { classId: lop, taoViec: false,
    rows: Array.from({ length: n }, () => ({ fullName: `Thử D67A HV${++so}`, startWeek: tuan(tu), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
  const xep = (lop: number, sid: number, n: number, w: number) => lam(() => keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: `cp${n}`, tuan: deu(w), force: true })).id as number;
  const cham = (id: number, diem = 25) => lam(() => { for (const k of MON) regular.saveRegularScore(P.admin, id, k, { score: diem, total: 30 }, TODAY); });
  /** Các lượt đã thi 1…n của HV ở một lớp, lượt cuối ở tuần `cuoi`. */
  const daThi = (lop: number, sid: number, n: number, cuoi = -1) => { for (let i = 1; i <= n; i += 1) cham(xep(lop, sid, i, cuoi - 2 * (n - i))); };
  const chuyen = (sid: number, tu: number, den: number) => lam(() => htcn.chuyenNgayCoHoanTac(P.mbManager, sid, [tu, den], () => lenh.raLenh(P.mbManager,
    { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: den, tuan: T2 }] }), () => true));
  /** Dữ liệu cũ: HV sang lớp mới mà lượt vẫn ở lớp cũ. */
  const sang = (sid: number, lop: number) => { chay('UPDATE enrollments SET class_id = ? WHERE student_id = ?', lop, sid); xoaNho(); };
  const quet = (lop: number, w = 0) => { xoaNho(); regular.quetCheckpoint(lop, addDays(TODAY, 7 * w)); xoaNho(); };
  /** Checkpoint còn hiệu lực của HV ở một lớp: [số của HV, lượt của lớp, cách tuần này mấy tuần]. */
  const cps = (sid: number, lop: number) => all(`SELECT a.*, p.week_start AS w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.student_id = ? AND a.class_id = ? AND a.kind = 'checkpoint' AND a.status != 'cancelled' ORDER BY a.attempt_no`, sid, lop)
    .map((r) => [r.attempt_no, r.luot_lop ?? r.attempt_no, r.w ? Math.round((Date.parse(r.w) - Date.parse(T2)) / 604800000) : null]);
  const cot = (lop: number) => lam(() => keHoach.luoiThuong(P.mbManager, lop)).cot.map((c: any) => c.kind);
  const chup = () => JSON.stringify([all('SELECT * FROM assessment_attempts ORDER BY id'), all('SELECT * FROM attempt_skills ORDER BY id')].map((ds) => ds.map(({ updated_at: _, o_cho_tu: __, ...r }) => r)));

  // ---------------------------------------------------------------- chuyển lớp
  check('67a-1 · đã thi Checkpoint 3 ở lớp cũ, lớp mới sắp tới lượt 1: chuyển lớp là có Checkpoint 4 ở lượt 1; lịch lớp mới không nhảy số; Hoàn tác trả đúng như trước', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a] = them(cu), [b] = them(moi);
    daThi(cu, a, 3); xep(moi, b, 1, 2);
    const truoc = chup(), kq = chuyen(a, cu, moi);
    bang(cps(a, cu).map((x) => x[0]), [1, 2, 3], 'lượt đã thi giữ số, ở lại lớp cũ');
    bang(cps(a, moi), [[4, 1, 2]], 'lượt ở lớp mới');
    bang(cot(moi), ['cp1', 'cp2'], 'cột lớp mới');
    lam(() => htcn.hoanTacChuyenNgay(P.mbManager, a, kq.dao));
    assert(chup() === truoc, 'Hoàn tác chưa về như trước');
  }));

  check('67a-2 · đã thi Checkpoint 1, lớp mới sắp tới lượt 1: chuyển lớp, xếp cả lớp, xếp một HV đều ra Checkpoint 2; hết câu "Đã thi…"; Hoàn tác được', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a, c, e] = them(cu, 3), [b] = them(moi);
    for (const s of [a, c, e]) daThi(cu, s, 1);
    xep(moi, b, 1, 2);
    chuyen(a, cu, moi); bang(cps(a, moi), [[2, 1, 2]], 'chuyển lớp');
    for (const s of [c, e]) sang(s, moi);
    const truoc = chup(), r = lam(() => keHoach.xepCaLopDeXuat(P.mbManager, moi));
    bang([r.daLuu, r.dong.filter((x: any) => x.loi)], [2, []], 'xếp cả lớp');
    for (const s of [c, e]) { bang(cps(s, moi), [[2, 1, 2]], 'xếp cả lớp'); bang(cps(s, cu), [[1, 1, -1]], 'lượt cũ'); }
    bang(cot(moi), ['cp1', 'cp2'], 'cột');
    lam(() => hoanTacLich.hoanTacXep(P.mbManager, r.dao)); assert(chup() === truoc, 'Hoàn tác');
    xep(moi, c, 1, 2); bang(cps(c, moi), [[2, 1, 2]], 'xếp một HV');
  }));

  check('67a-3 · Checkpoint 2 chưa thi sang lớp sắp tới lượt 5: giữ số 2, theo tuần lượt 5; lớp mới chưa có lượt sắp tới thì huỷ, Head xếp sau mở lại đúng số 2', thu(() => {
    const cu = lopKet(), moi = lopKet(), khac = lopKet(), [a, c] = them(cu, 2), [b] = them(moi), [k] = them(khac);
    for (const s of [a, c]) { daThi(cu, s, 1); xep(cu, s, 2, 1); }
    xep(moi, b, 5, 3); xep(khac, k, 1, -4);
    const id = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2', a).id, idC = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2', c).id;
    chuyen(a, cu, moi);
    bang(cps(a, moi), [[2, 5, 3]], 'giữ số'); bang(one('SELECT class_id c FROM assessment_attempts WHERE id = ?', id).c, moi, 'cùng một lượt');
    bang(cot(moi), ['cp5', 'cp6'], 'cột');
    chuyen(c, cu, khac); bang(cps(c, khac), [], 'chưa có lượt sắp tới');
    xep(khac, c, 2, 2); bang(cps(c, khac), [[2, 2, 2]], 'mở lại'); bang(one('SELECT status s FROM assessment_attempts WHERE id = ?', idC).s, 'planned', 'đúng lượt cũ');
  }));

  check('67a-4 · HV mới, HV chưa đổi lớp: số của HV = lượt của lớp, cột luot_lop để trống', thu(() => {
    const lop = lopKet(), [b] = them(lop); xep(lop, b, 3, 2);
    const [m] = them(lop); bang(cps(m, lop), [[3, 3, 2]], 'HV vào sau');
    bang(all(`SELECT DISTINCT luot_lop AS l FROM assessment_attempts WHERE class_id = ?`, lop), [{ l: null }], 'luot_lop');
    const [x] = them(lop); chay(`DELETE FROM attempt_skills WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)`, x);
    xep(lop, b, 1, -3); bang(cps(b, lop), [[1, 1, -3], [3, 3, 2]], 'xếp bù lượt cũ giữ số');
  }));

  check('67a-5 · chuyển A → B → A: mỗi lần theo lịch của lớp đang vào, số của HV không đổi, không hai lượt cùng tuần', thu(() => {
    const A = lopKet(), B = lopKet(), [a, a2] = them(A, 2), [b] = them(B);
    daThi(A, a, 1); xep(A, a, 2, 1); xep(A, a2, 2, 1); xep(B, b, 1, 3); xep(B, b, 2, 9);
    chuyen(a, A, B); bang(cps(a, B), [[2, 1, 3], [3, 2, 9]], 'ở lớp B');
    chuyen(a, B, A); bang(cps(a, A), [[1, 1, -1], [2, 2, 1]], 'về lớp A');
    bang(cot(A), ['cp1', 'cp2', 'cp3'], 'cột A');
  }));

  // ---------------------------------------------------------------- tự xếp
  check('67a-6 · lớp bật tự xếp: HV đã thi 3 nhận lượt 1 (Checkpoint 4), qua tuần nhận lượt kế (Checkpoint 5), quét lại không thêm; HV khác vẫn 1, 2', thu(() => {
    const cu = lopKet(), moi = lopKet(true), [a] = them(cu), [b] = them(moi);
    daThi(cu, a, 3); xep(moi, b, 1, 2); chuyen(a, cu, moi); quet(moi);
    bang([cps(a, moi), cps(b, moi)], [[[4, 1, 2]], [[1, 1, 2]]], 'lượt đang chờ');
    quet(moi, 3); quet(moi, 3);
    bang([cps(a, moi), cps(b, moi)], [[[4, 1, 2], [5, 2, 8]], [[1, 1, 2], [2, 2, 8]]], 'lượt kế');
    bang(cot(moi), ['cp1', 'cp2', 'cp3'], 'cột');
  }));

  check('67a-7 · tự xếp: lượt huỷ do chuyển lớp thì mở lại, giữ số; Head bỏ lượt ở lớp này thì không xếp lại; đã đủ điểm lượt này thì có ngay lượt sau', thu(() => {
    const cu = lopKet(), moi = lopKet(true), [a, c] = them(cu, 2), [b] = them(moi);
    for (const s of [a, c]) { daThi(cu, s, 1); xep(cu, s, 2, 1); }
    xep(moi, b, 1, -1);
    chay(`UPDATE classes SET cp_tu_dong = 0 WHERE id = ?`, moi); xoaNho();
    for (const s of [a, c]) { chuyen(s, cu, moi); bang(cps(s, moi), [], 'lớp chưa có lượt sắp tới'); }
    chay(`UPDATE classes SET cp_tu_dong = 1 WHERE id = ?`, moi); quet(moi);
    bang([cps(b, moi), cps(a, moi)], [[[1, 1, -1], [2, 2, 5]], [[2, 2, 5]]], 'mở lại');
    bang(one('SELECT tuan_goc_id = planned_period_id AS dung FROM assessment_attempts WHERE student_id = ? AND class_id = ? AND attempt_no = 2', a, moi).dung, 1, 'mở lại: tuần gốc là tuần mới');
    chay(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = 'Head bỏ', cancelled_at = '2026-11-06' WHERE student_id = ? AND class_id = ? AND attempt_no = 2`, a, moi);
    quet(moi); bang(cps(a, moi), [], 'Head đã bỏ');
    const idC = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2', c).id; cham(idC); quet(moi);
    assert(cps(c, moi).length === 2 && cps(c, moi)[1][0] === 3 && cps(c, moi)[1][1] === 3, `lượt sau: ${JSON.stringify(cps(c, moi))}`);
  }));

  // ---------------------------------------------------------------- các màn
  check('67a-8 · màn theo lớp (Kế hoạch Test, Điểm theo lớp, Thiếu điểm, Phân tích, Bảng HV, Công việc): một lượt một cột, HV lệch số kèm tên bài của HV; hồ sơ theo số của HV', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a] = them(cu), [b] = them(moi);
    daThi(cu, a, 3, -3); xep(moi, b, 1, 0); chuyen(a, cu, moi);
    const idA = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ?', a, moi).id as number;
    const luoi = lam(() => keHoach.luoiThuong(P.mbManager, moi)), o = (s: number) => luoi.hang.find((h: any) => h.studentId === s).dot.cp1;
    bang([luoi.cot.map((c: any) => c.kind), o(a).attemptId, o(a).nhanHv, o(b).nhanHv ?? null], [['cp1', 'cp2'], idA, 'Checkpoint 4', null], 'Kế hoạch Test');
    const ds = lam(() => theoLuot.danhSachLuot(P.mbManager, moi, TODAY)).luot;
    bang(ds.map((l: any) => [l.ma, l.nhan, l.coLich]), [['cp:1', 'Checkpoint 1', 2]], 'Điểm theo lớp: các lượt');
    const rows = lam(() => theoLuot.bangTheoLuot(P.mbManager, moi, 'cp:1', TODAY)).thuong.rows;
    bang(rows.map((r: any) => [r.studentId, r.kind, r.kindLabel, r.nhanHv ?? null]).sort(), [[a, 'checkpoint:1', 'Checkpoint 1', 'Checkpoint 4'], [b, 'checkpoint:1', 'Checkpoint 1', null]].sort(), 'Điểm theo lớp: bảng');
    bang(lam(() => regular.regularAttemptDetail(P.mbManager, idA)).dong.kindLabel, 'Checkpoint 4', 'trang lượt của HV');
    const viec = (lam(() => myWork(loadPrincipal(GV))).items as any[]).filter((i) => i.group === 'score' && i.classId === moi);
    assert(viec.length > 0 && viec.every((i) => /cp(:|%3A)1$/.test(i.luot ?? i.href ?? '') || /Checkpoint 1/.test(JSON.stringify(i))) && !/Checkpoint 4/.test(JSON.stringify(viec)), `Công việc: ${JSON.stringify(viec).slice(0, 600)}`);
    bang(new Set(viec.map((i) => i.key)).size, viec.length, 'Công việc: không trùng dòng');
    const td = lam(() => thieu.thieuDiem(P.mbManager, { classId: moi }, TODAY)).ds;
    bang(td.map((x: any) => [x.bai, x.kn, x.tong]), [['checkpoint:1', 'speaking', 2]], 'Thiếu điểm');
    const lt = JSON.stringify(lam(() => canCham.lichTest(P.mbManager, ky(0), null, TODAY, {})));
    assert(lt.includes(`"key":"${moi}:checkpoint:1"`) && !lt.includes(`"key":"${moi}:checkpoint:4"`), 'Lịch Test: một hàng lớp');
    cham(idA, 10); cham(one('SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ?', b, moi).id);
    const pt = lam(() => phanTich.phanTichLop(P.mbManager, moi));
    bang(pt.cot.map((c: any) => c.key), ['checkpoint:1'], 'Phân tích: cột');
    bang(pt.o['listening|checkpoint:1'], { dat: 1, tong: 2 }, 'Phân tích: cả hai HV một ô');
    const tl = lam(() => classes.classRoster(P.mbManager, moi)).find((s: any) => s.id === a).timeline.filter((x: any) => x.kind === 'checkpoint');
    bang(tl.map((x: any) => [x.attemptNo, x.luotLop]), [[1, null], [2, null], [3, null], [4, 1]], 'Bảng HV');
    bang(lam(() => standing.standingFor([a])).get(a).attemptLabel, 'Checkpoint 4', 'kết quả gần nhất của HV');
  }));

  check('67a-9 · khôi phục lượt đã huỷ: lượt lớp đó đã có bài khác thì chặn, trùng số nhưng khác lượt thì không', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a] = them(cu), [b] = them(moi);
    daThi(cu, a, 1); xep(moi, b, 1, 2); chuyen(a, cu, moi);
    const id = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ?', a, moi).id as number;
    lam(() => attempts.huyLuot(P.mbManager, id, { lyDo: 'thử' }));
    bang(lam(() => regular.regularAttemptDetail(P.mbManager, id)).khoiPhuc.chan, null, 'khôi phục được');
    lam(() => attempts.reopenAttempt(P.mbManager, id)); bang(cps(a, moi), [[2, 1, 2]], 'khôi phục');
  }));

  check('67a-11 · Công việc của đúng một HV ghi số của HV, link vẫn mở lượt của lớp; lượt mới có điểm một môn sang lớp mới: giữ tuần, giữ điểm, không làm lịch lớp nhảy số', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a, c] = them(cu, 2), [b] = them(moi);
    daThi(cu, a, 3, -3); const idB = xep(moi, b, 1, 0); chuyen(a, cu, moi); cham(idB);
    const viec = (lam(() => myWork(loadPrincipal(GV))).items as any[]).filter((i) => i.group === 'score' && i.classId === moi);
    bang(viec.map((i) => [i.studentId, i.attemptNo, i.luot, /Checkpoint 4/.test(i.contextLabel)]), [[a, 4, 'cp:1', true]], 'Công việc một HV');
    daThi(cu, c, 2, -3); const id = xep(cu, c, 3, 0);
    lam(() => regular.saveRegularScore(P.admin, id, 'listening', { score: 20, total: 30 }, TODAY));
    chuyen(c, cu, moi);
    bang(cps(c, moi), [[3, 1, 0]], 'lượt có điểm một môn'); bang(cot(moi), ['cp1', 'cp2'], 'cột');
    bang(one('SELECT COUNT(*) n FROM assessment_scores WHERE attempt_id = ? AND raw_score = 20', id).n, 1, 'điểm còn');
  }));

  // ---------------------------------------------------------------- rà của PTA
  const lt = (sid: number) => one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
  check('67a-12 · N71: bài đã thi ở lớp cũ còn chờ chấm ở lại cho GV lớp cũ; Head xếp một HV, xếp cả lớp ở lớp mới không kéo bài đó đi, HV nhận số kế', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a, c] = them(cu, 2), [b] = them(moi);
    const ia = xep(cu, a, 1, -1), ic = xep(cu, c, 1, -1); xep(moi, b, 1, -4);
    for (const s of [a, c]) { chuyen(s, cu, moi); bang([cps(s, cu), cps(s, moi)], [[[1, 1, -1]], []], 'sau khi chuyển'); }
    const truoc = chup();
    xep(moi, a, 2, 2);
    bang([cps(a, cu), cps(a, moi)], [[[1, 1, -1]], [[2, 2, 2]]], 'xếp một HV');
    const r = lam(() => keHoach.xepCaLopDeXuat(P.mbManager, moi));
    bang([cps(c, cu), cps(c, moi)], [[[1, 1, -1]], [[2, 2, 2]]], 'xếp cả lớp');
    lam(() => hoanTacLich.hoanTacXep(P.mbManager, r.dao)); bang(cps(c, moi), [], 'Hoàn tác'); assert(chup() !== truoc, 'dựng');
    cham(ia); cham(ic); bang([cps(a, cu), cps(c, cu)], [[[1, 1, -1]], [[1, 1, -1]]], 'chấm xong vẫn ở lớp cũ');
  }));

  check('67a-13 · Đã xong ở Công việc: một dòng "Checkpoint 1" của lớp, link mở đúng lượt của lớp; đúng một HV thì ghi số của HV', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a, c] = them(cu, 2), [b] = them(moi), mot = lopKet(), [k] = them(mot);
    for (const s of [a, c]) daThi(cu, s, 3, -3);
    xep(moi, b, 1, 0); xep(mot, k, 1, 0); chuyen(a, cu, moi); chuyen(c, cu, mot);
    for (const l of [moi, mot]) for (const r of all(`SELECT id FROM assessment_attempts WHERE class_id = ?`, l)) if (!(l === mot && one('SELECT student_id s FROM assessment_attempts WHERE id = ?', r.id).s === k)) cham(r.id);
    chay(`DELETE FROM nghia_vu WHERE khoa LIKE 'bai:' || (SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ?) || ':%'`, k, mot);
    const xong = (l: number) => (lam(() => daXong.viecXongCua(loadPrincipal(GV), { tu: addDays(TODAY, -1), den: TODAY })) as any[]).filter((v) => v.group === 'score' && v.classId === l);
    const x = xong(moi), y = xong(mot);
    bang([...new Set(x.map((v) => v.luot))], ['cp:1'], 'link cả lớp');
    assert(x.length > 0 && !/Checkpoint 4/.test(JSON.stringify(x.map((v) => v.contextLabel))), `chữ cả lớp: ${JSON.stringify(x.map((v) => v.contextLabel))}`);
    bang([[...new Set(y.map((v) => v.luot))], y.length > 0 && y.every((v) => /Checkpoint 4/.test(v.contextLabel))], [['cp:1'], true], 'một HV');
  }));

  check('67a-14 · bài thi rải hai tuần, chuyển lớp ở giữa: chấm xong ô cũ thì bài về lớp mới và gắn lượt gần tuần nhất, không trùng lượt HV đang giữ, không đổi tuần', thu(() => {
    const cu = lopKet(), moi = lopKet(), khac = lopKet(), [a, c] = them(cu, 2), [b] = them(moi), [k] = them(khac);
    const rai = (s: number, n: number) => lam(() => keHoach.xepMoiThuong(P.mbManager, { classId: cu, studentId: s, kind: `cp${n}`, tuan: { ...deu(1), listening: ky(-1) }, force: true })).id as number;
    const xongCu = (id: number) => lam(() => regular.saveRegularScore(P.admin, id, 'listening', { score: 20, total: 30 }, TODAY));
    daThi(cu, a, 2, -4); const ia = rai(a, 3), ic = rai(c, 1);
    xep(moi, b, 1, 1); xep(khac, k, 1, 3); xep(khac, k, 2, 9);
    chuyen(a, cu, moi); chuyen(c, cu, khac);
    bang([cps(a, moi), cps(c, khac)], [[], [[2, 1, 3], [3, 2, 9]]], 'còn ô chờ ở lớp cũ');
    const lich = () => all('SELECT attempt_id, skill, planned_period_id FROM attempt_skills WHERE attempt_id IN (?, ?) ORDER BY 1, 2', ia, ic), truoc = JSON.stringify(lich());
    xongCu(ia); xongCu(ic);
    bang(cps(a, moi).map((x) => x.slice(0, 2)), [[3, 1]], 'gắn lượt 1'); bang(cot(moi), ['cp1', 'cp2'], 'cột');
    bang(cps(c, khac).map(([n, l, w]) => (n === 1 ? [n, l] : [n, l, w])), [[1, 3], [2, 1, 3], [3, 2, 9]], 'lớp không còn lượt sau: bài chưa thi còn nguyên, bài có điểm lấy lượt kế');
    bang(JSON.stringify(lich()), truoc, 'tuần bài có điểm giữ nguyên');
  }));

  check('71e-24 · bài có điểm về lớp mới: lớp còn lượt sau thì bài chưa thi dời sang; bài tuần này không dời; gõ "-" không đẩy bài nào; không bao giờ huỷ bài chưa thi', thu(() => {
    const cu = lopKet(), khac = lopKet(), nay = lopKet(), mot = lopKet(), [a, c, d, e] = them(cu, 4), [k] = them(khac), [n] = them(nay), [m] = them(mot);
    const rai = (s: number) => lam(() => keHoach.xepMoiThuong(P.mbManager, { classId: cu, studentId: s, kind: 'cp1', tuan: { ...deu(1), listening: ky(-1) }, force: true })).id as number;
    const ghi = (id: number, o: object) => lam(() => regular.saveRegularScore(P.admin, id, 'listening', o, TODAY)), DIEM = { score: 20, total: 30 };
    const ia = rai(a), ic = rai(c), id = rai(d), ie = rai(e);
    xep(khac, k, 1, 3); xep(khac, k, 2, 9); xep(nay, n, 1, 0); xep(mot, m, 1, 9);
    chuyen(a, cu, khac); chuyen(c, cu, khac); chuyen(d, cu, nay); chuyen(e, cu, mot);
    xep(khac, k, 3, 15); xep(nay, n, 2, 9);
    const bai = (s: number, lop: number) => cps(s, lop).map(([so, l, w]) => (so === 1 ? [so, l] : [so, l, w]));
    ghi(ia, DIEM); bang(bai(a, khac), [[1, 1], [2, 2, 9], [3, 3, 15]], 'còn lượt sau: dời');
    ghi(ic, { noShow: true }); bang(bai(c, khac).slice(1), [[2, 1, 3], [3, 2, 9]], 'gõ "-": bài chưa thi giữ nguyên');
    ghi(id, DIEM); bang(bai(d, nay).slice(1), [[2, 1, 0]], 'bài tuần này giữ nguyên');
    ghi(ie, DIEM); bang(bai(e, mot), [[1, 2], [2, 1, 9]], 'lớp chỉ một lượt: không huỷ');
    bang(one(`SELECT COUNT(*) n FROM assessment_attempts WHERE student_id IN (?, ?, ?, ?) AND status = 'cancelled'`, a, c, d, e).n, 0, 'không bài nào bị huỷ');
  }));

  check('71e-22 · bài có điểm về lớp mới: lượt đang giữ đã có điểm thì không đẩy, lấy lượt kế; lớp chỉ có HV này thì bài chưa thi còn nguyên', thu(() => {
    const cu = lopKet(), moi = lopKet(), le = lopKet(), [a, c] = them(cu, 2), [b] = them(moi);
    const rai = (s: number) => lam(() => keHoach.xepMoiThuong(P.mbManager, { classId: cu, studentId: s, kind: 'cp1', tuan: { ...deu(1), listening: ky(-1) }, force: true })).id as number;
    const xongCu = (id: number) => lam(() => regular.saveRegularScore(P.admin, id, 'listening', { score: 20, total: 30 }, TODAY));
    const ia = rai(a), ic = rai(c); xep(moi, b, 1, 2); xep(moi, b, 2, 9); chuyen(a, cu, moi); chuyen(c, cu, le);
    bang(cps(a, moi), [[2, 1, 2], [3, 2, 9]], 'giữ hai lượt');
    const i2 = one('SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 2', a).id; lam(() => regular.saveRegularScore(P.admin, i2, 'listening', { score: 20, total: 30 }, TODAY));
    xongCu(ia); bang(cps(a, moi).map((x) => x.slice(0, 2)), [[1, 3], [2, 1], [3, 2]], 'lượt 1 đã có điểm, lớp hết lượt sau: không đẩy');
    const c2 = xep(le, c, 1, 3); xongCu(ic); bang([one('SELECT status FROM assessment_attempts WHERE id = ?', c2).status, cps(c, le).length], ['planned', 2], 'lớp một HV: không huỷ bài chưa thi');
  }));

  check('71e-23 · lớp Tự xếp chỉ có bài HV mang sang thì vẫn chờ Head xếp lượt đầu; Head xếp rồi, hay dời bài đó theo lớp, thì tự xếp như thường', thu(() => {
    const cu = lopKet(), moi = lopKet(true), [c, d] = them(cu, 2), [b] = them(moi);
    daThi(cu, c, 2, -3); const id = xep(cu, c, 3, 0); xep(cu, d, 1, 1);
    lam(() => regular.saveRegularScore(P.admin, id, 'listening', { score: 20, total: 30 }, TODAY));
    chuyen(c, cu, moi); quet(moi); quet(moi, 3);
    bang([cps(c, moi).length, cps(b, moi)], [1, []], 'chưa có lượt của lớp');
    chuyen(d, cu, moi); const d1 = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint'`, d).id;
    chay(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = ?, class_id = ? WHERE id = ?`, regular.LY_DO_HUY_CHUYEN_LOP, moi, d1); xoaNho();
    xep(moi, d, 1, 2); quet(moi);
    bang(cps(b, moi).length, 1, 'Head đã xếp lượt đầu (mở lại bài cũ của HV): HV khác có bài');
  }));

  check('67a-15 · ở B bị huỷ Checkpoint 2, sang A thi Checkpoint 3, về B xếp lại lượt 2: số đi tới (4), không mở lại số 2; chưa thi gì thêm thì vẫn mở lại số 2', thu(() => {
    const A = lopKet(), B = lopKet(), [a, c] = them(B, 2);
    for (const s of [a, c]) { cham(xep(B, s, 1, -4)); const id = xep(B, s, 2, 1); lam(() => attempts.huyLuot(P.mbManager, id, { lyDo: 'thử' })); }
    chuyen(a, B, A); cham(xep(A, a, 3, 0)); chuyen(a, A, B);
    xep(B, a, 2, 2); bang(cps(a, B), [[1, 1, -4], [4, 2, 2]], 'số không đi lùi');
    xep(B, c, 2, 2); bang(cps(c, B), [[1, 1, -4], [2, 2, 2]], 'mở lại');
  }));

  check('67a-16 · dời tuần cả lớp ở Kế hoạch Test: HV lệch số dời cùng lớp, giữ số, không tạo bài mới; Hoàn tác', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a] = them(cu), [b] = them(moi);
    daThi(cu, a, 3); xep(moi, b, 1, 2); chuyen(a, cu, moi);
    const truoc = chup(), r = lam(() => keHoach.xepHangLoat(P.mbManager, { classId: moi, kind: 'cp1', studentIds: [a, b], tuan: deu(4), force: true }));
    bang(r.dong.map((x: any) => x.hanhDong), ['doi', 'doi'], 'kết quả');
    bang([cps(a, moi), cps(b, moi)], [[[4, 1, 4]], [[1, 1, 4]]], 'tuần mới');
    lam(() => hoanTacLich.hoanTacXep(P.mbManager, r.dao)); assert(chup() === truoc, 'Hoàn tác');
  }));

  check('67a-17 · câu cảnh báo tính theo đúng số HV sẽ mang (`soSapXep`), kể cả khi lượt chưa thi ở lớp cũ nhận lượt khác của lớp', thu(() => {
    const cu = lopKet(), moi = lopKet(), [a, c] = them(cu, 2), [b] = them(moi);
    for (const s of [a, c]) { xep(cu, s, 1, 3); sang(s, moi); }
    xep(moi, b, 1, 1);
    for (const [s, n, w, so_] of [[a, 2, 4, 2], [c, 1, 1, 1]] as const) {
      const truoc = regular.soSapXep(regular.luotCuaLoTrinh(lt(s)), moi, n, tuan(w)), id = xep(moi, s, n, w);
      bang([truoc, one('SELECT attempt_no n FROM assessment_attempts WHERE id = ?', id).n], [so_, so_], `lượt ${n}`);
    }
  }));

  check('67a-18 · HV vừa chuyển tới, chưa có lượt ở lớp này: Bảng HV, Phân tích không mọc cột của lớp cũ; lớp chưa có lượt nào thì vẫn hiện bài cũ', thu(() => {
    const cu = lopKet(), moi = lopKet(), rong = lopKet(), [a, c] = them(cu, 2), [b] = them(moi);
    for (const s of [a, c]) daThi(cu, s, 3, -2);
    cham(xep(moi, b, 1, -4)); chuyen(a, cu, moi); chuyen(c, cu, rong);
    const tl = (l: number, s: number) => lam(() => classes.classRoster(P.mbManager, l)).find((x: any) => x.id === s).timeline.filter((x: any) => x.kind === 'checkpoint').map((x: any) => x.luotLop);
    bang(tl(moi, a), [1, null, null], 'Bảng HV'); bang(tl(rong, c), [1, 2, 3], 'lớp chưa có lượt nào');
    bang(lam(() => phanTich.phanTichLop(P.mbManager, moi)).cot.map((x: any) => x.key), ['checkpoint:1'], 'Phân tích');
  }));

  // ---------------------------------------------------------------- migrate
  check('67a-10 · nâng cấp: thêm cột luot_lop, để trống mọi lượt cũ, chạy lặp vô hại', () => {
    const { migratePrDot67a } = mig;
    const c = new Sqlite(':memory:');
    c.exec(`CREATE TABLE assessment_attempts (id INTEGER PRIMARY KEY, attempt_no INTEGER, kind TEXT); INSERT INTO assessment_attempts VALUES (1, 3, 'checkpoint')`);
    const ghi: string[] = []; migratePrDot67a(c, ghi); migratePrDot67a(c, ghi);
    bang([ghi.length, c.prepare('SELECT * FROM assessment_attempts').all()], [1, [{ id: 1, attempt_no: 3, kind: 'checkpoint', luot_lop: null }]], 'migrate');
    bang([d.luotLop({ attempt_no: 3, luot_lop: null }), d.luotLop({ attempt_no: 4, luot_lop: 1 })], [3, 1], 'luotLop');
  });
}
const Sqlite: any = (await import('libsql')).default;
const mig: any = await import('../migrate/prDot67a.ts' as string).catch(() => ({}));
