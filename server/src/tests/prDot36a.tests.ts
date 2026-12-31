/**
 * Đợt 36a — Việc 1: lớp thường ghi được Số lượng MT (`learning_cycles.so_mt`), lên FT lấy đúng số đó.
 * Việc 2: HV FT thiếu MT (không cần có PA) → Head có việc "Xếp lịch MTn" (`thieu-mt:{lộ trình}`, `worklist/thieuMt.ts`).
 * Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';
import { boLichTuTao } from './luotThu.ts';

export async function runPrDot36aTests({ check, assert, conn, P }: { check: (t: string, fn: () => void) => void; assert: (ok: unknown, msg: string) => void; conn: any; P: any }) {
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const luat: any = await import('../classes/luatLoTrinh.ts');
  const sch: any = await import('../classes/schedule.ts');
  const { chotCaLop, hoanTacChuyenNgay }: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  console.log('\nĐợt 36a · Số lượng MT lớp thường · HV thiếu MT');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const NGAY_GOC = getConfig('demo_date');
  const datNgay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); datNgay(NGAY_GOC); }
  };
  const QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NAY = '2026-09-24', TUAN_NAY = '2026-09-21';
  let seq = 0;
  const lop = (kind: string, bat: string, route: string | null = null) => (intake.createClass(P.admin, {
    code: `MB D36A ${++seq}`, branchId: MB, kind, isFastTrack: !!route, route, startDate: bat, startPeriodId: week.ensurePeriod(bat).id,
  }) as any).id as number;
  const dong = (them: object = {}) => ({ fullName: `Hoc vien D36A ${++seq}`, dob: '2010-01-01', email: emailThu(), target: '6', startWeek: TUAN_NAY, ...them });
  const them = (lopId: number, rows: object[]) => { const r = intake.commitIntake(P.admin, { classId: lopId, rows }); xoaNho(); assert(r.added === rows.length, `thêm HV: ${JSON.stringify(r.failed)}`); return r.studentIds as number[]; };
  /** Lộ trình đang chạy của HV. */
  const lt = (sid: number) => get(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
  const soMockCy = (cy: number) => get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND ${d.LUOT_MT_DA_CO_SQL('assessment_attempts')}`, cy).n as number;
  const soMock = (sid: number) => soMockCy(lt(sid).id);
  const baiKhac = (sid: number) => JSON.stringify(all(`SELECT id, kind, status, planned_period_id FROM assessment_attempts WHERE cycle_id = ? AND kind != 'mock' ORDER BY id`, lt(sid).id));
  const sang = (sid: number, toClassId: number, o: object = {}) => { luat.apDungMotDong(QL, { sid, toClassId, ngay: NAY, lyDo: 'D36A', boiCanh: 'giua-khoa', ...o }); xoaNho(); };

  // ---------------------------------------------------------------- Việc 1: lớp thường ghi Số lượng MT
  check('D36a-1 · Thêm HV lớp thường: gõ và dán Excel đều ghi Số lượng MT, không mọc MT; trống = NULL, không lưu ý, không vào Thiếu thông tin', () => thu(() => {
    datNgay(NAY);
    const be = lop('BE', '2026-08-03');
    assert(d.cotLuoiNhap(true).some((c: any) => c.key === 'soMt'), 'lưới lớp thường có cột Số lượng MT');
    const dan = intake.parsePaste(`Họ và tên\tEmail\tSố lượng MT\nHoc vien D36A dan\t${emailThu()}\t5`, { classId: be });
    assert(dan.rows[0].soMt === '5' && !dan.cotBoQua.length, `dán: ${JSON.stringify(dan)}`);
    const pv = intake.previewIntake(P.admin, { classId: be, rows: [dong({ soMt: '5' }), dong({ soMt: '' }), dong()] });
    assert(pv.rows.every((r: any) => !r.issues.some((i: any) => i.field === 'soMt')), `không lưu ý: ${JSON.stringify(pv.rows.map((r: any) => r.issues))}`);
    const [go, tuDan, trong, khongGui] = them(be, [dong({ soMt: '5' }), { ...dong(), ...dan.rows[0], startWeek: TUAN_NAY }, dong({ soMt: '' }), dong()]);
    assert(lt(go).so_mt === 5 && lt(tuDan).so_mt === 5, `ghi 5: ${lt(go).so_mt}, ${lt(tuDan).so_mt}`);
    assert(lt(trong).so_mt === null && lt(khongGui).so_mt === null, `trống phải NULL: ${lt(trong).so_mt}, ${lt(khongGui).so_mt}`);
    assert([go, tuDan, trong].every((x) => soMock(x) === 0), 'lớp thường không mọc MT');
    const thieu = sch.missingForStudent({ isFastTrack: false, cycle: { ...lt(trong), so_mt: 0 }, student: {} } as any) as any[];
    assert(!thieu.some((m) => m.key === 'so_mt'), 'lớp thường không bao giờ thiếu Số lượng MT');
  }));

  check('D36a-2 · Số sai (0, 21, chữ) ở lớp thường → lỗi dòng như lớp FT; FT trống vẫn = 0 (thiếu thông tin) như trước', () => thu(() => {
    datNgay(NAY);
    const be = lop('BE', '2026-08-03'), ft = lop('FT', '2026-08-03', 'LT1');
    const loi = (lopId: number) => intake.previewIntake(P.admin, { classId: lopId, rows: ['0', '21', 'abc'].map((soMt) => dong({ soMt })) })
      .rows.map((r: any) => r.issues.filter((i: any) => i.field === 'soMt').map((i: any) => `${i.muc}:${i.message}`).join());
    assert(loi(be).every((x: string) => x.startsWith('loi:')) && JSON.stringify(loi(be)) === JSON.stringify(loi(ft)), `thường ${JSON.stringify(loi(be))} · FT ${JSON.stringify(loi(ft))}`);
    const [a] = them(ft, [dong({ soMt: '' })]);
    assert(lt(a).so_mt === 0, 'FT trống = 0');
  }));

  check('D36a-3 · Sửa thông tin HV lớp thường: 5 → 4 lưu được, 0 lượt MT, bài Progress / Final không đổi; 21 → 400', () => thu(() => {
    datNgay(NAY);
    const [a] = them(lop('BE', '2026-08-03'), [dong({ soMt: '5' })]);
    const truoc = baiKhac(a);
    cycles.updateCycle(P.admin, lt(a).id, { soMt: '4' }); xoaNho();
    assert(lt(a).so_mt === 4 && soMock(a) === 0 && truoc !== '[]' && baiKhac(a) === truoc, `sau sửa: ${lt(a).so_mt}, ${soMock(a)} MT`);
    let st = 0; try { cycles.updateCycle(P.admin, lt(a).id, { soMt: '21' }); } catch (e: any) { st = e?.status; }
    assert(st === 400 && lt(a).so_mt === 4, `21 phải 400: ${st}`);
  }));

  check('D36a-4 · Chuyển một HV thường → FT: lộ trình mới giữ số và đủ MT; thường → thường giữ; FT → thường bỏ; FT → FT như trước', () => thu(() => {
    datNgay(NAY);
    const be = lop('BE', '2026-08-03'), ele = lop('ELE', '2026-09-07'), ft = lop('FT', '2026-08-03', 'LT1'), ft2 = lop('FT', '2026-08-03', 'LT1');
    const [a, b, c] = them(be, [dong({ soMt: '5' }), dong(), dong({ soMt: '5' })]);
    sang(a, ft, { mucTieu: 6 }); sang(b, ft, { mucTieu: 6 });
    assert(lt(a).route === 'LT1' && lt(a).so_mt === 5 && soMock(a) === 5, `5 → FT: ${lt(a).so_mt}, ${soMock(a)} MT`);
    assert(lt(b).so_mt === null && soMock(b) === sch.lichMtCua({ lich_mt: null, route: 'LT1' }, 'LT1').length, `trống → FT: ${lt(b).so_mt}, ${soMock(b)} MT`);
    sang(c, ele);
    assert(lt(c).route === null && lt(c).programme_code === 'ELE' && lt(c).so_mt === 5 && soMock(c) === 0, `thường → thường: ${lt(c).so_mt}`);
    sang(a, ft2);
    assert(lt(a).so_mt === 5, `FT → FT: ${lt(a).so_mt}`);
    sang(a, ele);
    assert(lt(a).route === null && lt(a).so_mt === null, `FT → thường: ${lt(a).so_mt}`);
  }));

  check('D36a-5 · Chốt cả lớp ở Cuối khoá: 5 / trống / 2 → FT 5 / NULL / 2, MT mọc đúng từng HV; lên lớp thường giữ; Hoàn tác về đúng số cũ', () => thu(() => {
    datNgay('2026-09-21');
    const be = lop('BE', '2026-07-20'), ft = lop('FT', '2026-08-03', 'LT1'), ele = lop('ELE', '2026-09-21');
    datNgay(NAY);
    const ds = them(be, [dong({ soMt: '5' }), dong(), dong({ soMt: '2' }), dong({ soMt: '7' })]);
    const cu = ds.map((x) => lt(x).id as number);
    const r = chotCaLop(QL, be, { tuanChung: null, dongs: [
      ...ds.slice(0, 3).map((studentId) => ({ studentId, huong: 'fast_track', toClassId: ft, tuan: NAY, mucTieu: 6, lyDo: 'D36A' })),
      { studentId: ds[3], huong: 'len_lop', toClassId: ele, tuan: NAY, lyDo: 'D36A' }] });
    xoaNho();
    assert(!r.failed?.length && r.dao, `chốt: ${JSON.stringify(r)}`);
    assert(JSON.stringify(ds.map((x) => lt(x).so_mt)) === '[5,null,2,7]', `so_mt: ${JSON.stringify(ds.map((x) => lt(x).so_mt))}`);
    assert(JSON.stringify(ds.map(soMock)) === '[5,3,2,0]', `số MT: ${JSON.stringify(ds.map(soMock))}`);
    hoanTacChuyenNgay(QL, be, [r.dao], 'classes'); xoaNho();
    assert(JSON.stringify(ds.map((x) => [lt(x).id, lt(x).so_mt])) === JSON.stringify([[cu[0], 5], [cu[1], null], [cu[2], 2], [cu[3], 7]]), 'Hoàn tác về lộ trình và số cũ');
  }));

  // ---------------------------------------------------------------- Việc 2: HV FT thiếu MT → việc "Xếp lịch MTn" của Head
  const mywork: any = await import('../worklist/mywork.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const { addDays }: any = await import('../util.ts');
  const CP = get(`SELECT id FROM branches WHERE code = 'CP'`).id as number;

  const lopFt = (cn = MB) => (cn === MB ? lop('FT', '2026-08-03', 'LT1') : (intake.createClass(P.admin, {
    code: `CP D36A ${++seq}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-08-03', startPeriodId: week.ensurePeriod('2026-08-03').id }) as any).id as number);
  /** HV của lớp FT chỉ có các MT `nos` (MTn ở tuần này + n) — lịch máy tự tạo bỏ. */
  const hvMt = (lopId: number, nos: number[] = [1, 2], o: object = {}) => {
    const [sid] = them(lopId, [dong({ soMt: '3', ...o })]);
    const cy = lt(sid).id as number;
    boLichTuTao(conn, cy);
    const luot = (no: number) => attempts.createAttempt(P.admin, { studentId: sid, cycleId: cy, attemptNo: no, periodId: week.ensurePeriod(addDays(TUAN_NAY, 7 * no)).id }).id as number;
    const ids = nos.map(luot); xoaNho();
    return { sid, cy, luot, ids, key: `thieu-mt:${cy}`, ten: get('SELECT full_name t FROM students WHERE id = ?', sid).t as string };
  };
  const bang = (p: any = QL, nguoi = 'tat-ca') => { xoaNho(); return mywork.myWork(p, { nguoi }) as { items: any[]; dong: any[]; summary: any; daBoQua: any[] }; };
  /** Mọi việc xếp / sửa lịch MT của một lộ trình. */
  const xep = (cy: number, p: any = QL) => bang(p).items.filter((x) => x.cycleId === cy && /^(thieu-mt|moc|mt-thi):/.test(x.key));
  const sua = (cy: number, bo: string, ...a: unknown[]) => { conn.prepare(`UPDATE learning_cycles SET ${bo} WHERE id = ?`).run(...a, cy); xoaNho(); };

  check('D36a-6 · HV FT cần 3, có 2 MT, không PA → Head có đúng một việc "Xếp lịch MT3", không hạn, không Bỏ qua; GV, TVV, Head chi nhánh khác không thấy; mở bằng khoá được', () => thu(() => {
    datNgay(NAY);
    const a = hvMt(lopFt());
    const [it, ...du] = xep(a.cy);
    assert(it?.key === a.key && !du.length, `đúng một việc: ${JSON.stringify([it, ...du])}`);
    assert(it.tieuDe === `Xếp lịch MT3 · ${a.ten}` && it.phu === 'Xếp lịch MT3' && it.reason === 'Còn thiếu 1 trong 3 MT' && it.statusLabel === 'Chưa có lịch' && it.actionLabel === 'Xếp lịch', `chữ: ${JSON.stringify(it)}`);
    assert(it.group === 'missing_data' && it.due === null && it.urgency === 'normal' && !it.boQuaDuoc && it.mine && it.ownerId === QL.userId && it.studentId === a.sid, `dáng: ${JSON.stringify(it)}`);
    assert(d.mucCuaViec(it) === 'lich-mt' && it.href.includes(`/hoc-vien/${a.sid}`) && it.href.includes('lo-trinh'), `mục, đường: ${d.mucCuaViec(it)} ${it.href}`);
    assert(bang(QL, 'toi').items.some((x) => x.key === a.key), '"Của tôi" của Head cũng có');
    const tvv = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' LIMIT 1`);
    for (const [vai, p] of [['Head CP', P.cpManager], ['GVCN', P.coreTeacher], ['GV bộ môn', P.subjectTeacher], ...(tvv ? [['TVV', loadPrincipal(tvv.id)]] : [])] as [string, any][])
      assert(!xep(a.cy, p).length, `${vai} không được thấy`);
    assert(tvv, 'bộ thử thiếu TVV');
    assert(moViecTheoKhoa(QL, a.key).key === a.key, 'Head mở việc bằng khoá');
    let st = 0; try { moViecTheoKhoa(P.cpManager, a.key); } catch (e: any) { st = e?.status; }
    assert(st === 403 || st === 404, `Head CP mở bằng khoá: ${st}`);
    a.luot(3);
    assert(!xep(a.cy).length, 'xếp MT3 xong là hết việc');
  }));

  check('D36a-7 · Lộ trình có việc moc: (PA đến MT kế) → vẫn đúng một việc; Head đã Bỏ qua thì không hiện lại dưới khoá mới; PA xong mà vẫn thiếu → việc mới', () => thu(() => {
    const L = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
    const iv = get(`SELECT iv.id, a.cycle_id cy, a.attempt_no n FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
      JOIN learning_cycles lc ON lc.id = a.cycle_id AND lc.status = 'active' WHERE iv.preset = 1 AND iv.status = 'started' AND sc.status != 'done' AND a.class_id = ? ORDER BY iv.id LIMIT 1`, L);
    assert(iv, 'bộ thử thiếu PA quy chế đang chạy ở MB FT 101');
    conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_next_mt', followup_due = NULL WHERE id = ?`).run(iv.id);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE cycle_id = ? AND attempt_no > ?`).run(iv.cy, iv.n);
    sua(iv.cy, 'so_mt = ?', soMockCy(iv.cy) + 1);
    assert(xep(iv.cy).map((x) => x.key).join() === `moc:${iv.id}`, `một việc: ${xep(iv.cy).map((x) => x.key)}`);
    mywork.boQuaViec(QL, `moc:${iv.id}`, true);
    assert(!xep(iv.cy).length, `Bỏ qua rồi: ${xep(iv.cy).map((x) => x.key)}`);
    conn.prepare(`UPDATE case_interventions SET status = 'done' WHERE id = ?`).run(iv.id);
    conn.prepare(`UPDATE case_interventions SET followup_due = '2026-12-31' WHERE moc_quy_che IS NOT NULL AND followup_due IS NULL AND id != ? AND case_id IN (SELECT id FROM sos_cases WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE cycle_id = ?))`).run(iv.id, iv.cy);
    assert(xep(iv.cy).map((x) => x.key).join() === `thieu-mt:${iv.cy}`, `PA xong, vẫn thiếu: ${xep(iv.cy).map((x) => x.key)}`);
  }));

  check('D36a-8 · HV đang có việc mt-thi: (kể cả đã Bỏ qua) → chỉ việc đó', () => thu(() => {
    datNgay(NAY);
    const a = hvMt(lopFt());
    sua(a.cy, `exam_date = '2026-09-30'`);   // MT2 ở tuần 05/10
    assert(xep(a.cy).map((x) => x.key).join() === `mt-thi:${a.cy}`, `một việc: ${xep(a.cy).map((x) => x.key)}`);
    mywork.boQuaViec(QL, `mt-thi:${a.cy}`, true);
    assert(!xep(a.cy).length, `Bỏ qua rồi: ${xep(a.cy).map((x) => x.key)}`);
  }));

  check('D36a-9 · Head xoá MT3, huỷ MT3, MT3 vắng / huỷ hết → không việc; giảm Số lượng MT còn 2 → hết việc', () => thu(() => {
    datNgay(NAY);
    const L = lopFt();
    const ba = (sau: (id: number) => void) => { const a = hvMt(L, [1, 2, 3]); assert(!xep(a.cy).length, 'đủ 3 MT: không việc'); sau(a.ids[2]); return xep(a.cy).length; };
    assert(ba((id) => attempts.xoaLuot(QL, id)) === 0, 'xoá MT3');
    assert(ba((id) => attempts.huyLuot(QL, id, { lyDo: 'D36A' })) === 0, 'huỷ MT3');
    assert(ba((id) => conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1 WHERE attempt_id = ?`).run(id)) === 0, 'MT3 vắng hết');
    const a = hvMt(L);
    assert(xep(a.cy).length === 1, 'thiếu thì có việc');
    cycles.updateCycle(QL, a.cy, { soMt: '2' });
    assert(!xep(a.cy).length, 'giảm còn 2: hết việc');
  }));

  check('D36a-10 · Tạm dừng, Lưu trữ, đã có KQ thi thật, ngày thi đã qua, lớp thường có ghi số → không việc', () => thu(() => {
    datNgay(NAY);
    const L = lopFt();
    for (const [ten, lam] of [
      ['Tạm dừng', (a: any) => conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(a.sid)],
      ['Lưu trữ', (a: any) => conn.prepare(`UPDATE students SET archived_at = '2026-09-20T00:00:00Z' WHERE id = ?`).run(a.sid)],
      ['KQ thi thật', (a: any) => sua(a.cy, 'thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6')],
      ['ngày dự kiến đã qua', (a: any) => sua(a.cy, `exam_date = '2026-09-23'`)],
      ['ngày thi thật đã qua', (a: any) => sua(a.cy, `exam_date = '2026-12-01', thi_that_ngay = '2026-09-23'`)],
    ] as [string, (a: any) => void][]) {
      const a = hvMt(L, [1]);
      conn.prepare(`UPDATE assessment_attempts SET planned_period_id = ? WHERE cycle_id = ?`).run(week.ensurePeriod('2026-09-07').id, a.cy);   // MT1 trước mọi ngày thi trên
      assert(xep(a.cy).map((x) => x.key).join() === a.key, `${ten}: trước đó phải có việc`);
      lam(a);
      assert(!xep(a.cy).length, `${ten}: ${xep(a.cy).map((x) => x.key)}`);
    }
    const [be] = them(lop('BE', '2026-08-03'), [dong({ soMt: '5' })]);
    assert(!xep(lt(be).id).length, 'lớp thường');
  }));

  check('D36a-11 · Kế hoạch Test "Chưa đủ MT" và Công việc cùng ra một số HV, kể cả HV không cam kết điểm', () => thu(() => {
    datNgay(NAY);
    const L = lopFt();
    hvMt(L); hvMt(L, [1]); hvMt(L, [1, 2, 3]);
    sua(hvMt(L).cy, 'khong_cam_ket = 1');
    xoaNho();
    const chip = kh.danhSachLop(QL).lop.find((l: any) => l.id === L).chuaCoLichTiep;
    const viec = bang().items.filter((x) => x.classId === L && x.key.startsWith('thieu-mt:')).length;
    assert(chip === 3 && viec === 3, `Kế hoạch Test ${chip} · Công việc ${viec}`);
    /* HV ghi danh thêm một lớp: lớp thường → vẫn là việc của lớp FT; lớp FT khác → một việc, theo lớp mới nhất. */
    const a = hvMt(lopFt()), them1 = (c: number) => conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', '2026-09-01', '2026-09-01')`).run(a.sid, c);
    const cu = xep(a.cy)[0]?.classId;
    them1(lop('BE', '2026-08-03'));
    assert(xep(a.cy).map((x) => x.classId).join() === String(cu), `thêm lớp thường: ${JSON.stringify(xep(a.cy).map((x) => [x.key, x.classId]))}`);
    const moi = lopFt(); them1(moi);
    assert(xep(a.cy).map((x) => x.classId).join() === String(moi), `thêm lớp FT: ${JSON.stringify(xep(a.cy).map((x) => [x.key, x.classId]))}`);
  }));

  check('D36a-12 · Không còn tuần trước ngày thi → vẫn có việc, lý do như việc moc:', () => thu(() => {
    datNgay(NAY);
    const a = hvMt(lopFt());
    sua(a.cy, `exam_date = '2026-10-14'`);   // MT2 tuần 05/10, tuần kế là tuần thi
    assert(xep(a.cy)[0]?.reason === 'MT3 không còn tuần trước ngày thi 14/10/26 — xếp tay sớm hơn hoặc giảm Số lượng MT', `lý do: ${JSON.stringify(xep(a.cy))}`);
    sua(a.cy, `exam_date = '2026-10-21'`);
    assert(xep(a.cy)[0]?.reason === 'Còn thiếu 1 trong 3 MT', `còn tuần: ${xep(a.cy)[0]?.reason}`);
  }));

  check('D36a-13 · 4 HV cùng lớp → một dòng "4 HV"; hai chi nhánh → Head nào thấy HV chi nhánh đó, QT thấy cả hai đứng tên Head; số badge = số việc của Head', () => thu(() => {
    datNgay(NAY);
    const L = lopFt(), LC = lopFt(CP);
    const mb = Array.from({ length: 4 }, () => hvMt(L)), cp = hvMt(LC);
    const w = bang(QL, 'toi');
    const cuaL = w.dong.filter((x) => x.classId === L && x.key.startsWith('thieu-mt:'));
    assert(cuaL.length === 4 && w.summary.total === w.dong.length, `badge ${w.summary.total} = ${w.dong.length} dòng, có ${cuaL.length} việc thiếu MT`);
    const hien = d.gopDeHien(cuaL, (g: string) => g, NAY) as any[];
    assert(hien.length === 1 && hien[0].actionLabel === '4 HV' && hien[0].con.length === 4, `một dòng 4 HV: ${JSON.stringify(hien.map((x) => [x.key, x.actionLabel]))}`);
    assert(!xep(cp.cy).length && xep(cp.cy, P.cpManager).length === 1 && mb.every((a) => !xep(a.cy, P.cpManager).length), 'mỗi Head một chi nhánh');
    const qt = bang(P.admin).items;
    const [m, c] = [qt.find((x) => x.key === mb[0].key), qt.find((x) => x.key === cp.key)];
    assert(m && c && !m.mine && m.ownerId === headCua(MB) && c.ownerId === headCua(CP) && m.ownerId !== c.ownerId, `QT: ${JSON.stringify([m, c])}`);
    xoaNho();
    const locCn = (mywork.myWork(P.admin, { nguoi: 'tat-ca', branchId: CP }).items as any[]).filter((x) => x.key.startsWith('thieu-mt:'));
    assert(locCn.some((x) => x.key === cp.key) && !locCn.some((x) => x.key === mb[0].key), 'lọc chi nhánh');
  }));

  check('D36a-14 · Đọc HV thiếu MT = đúng 1 câu cho mọi HV, có HV thiếu hay không thì cả lượt vẫn chừng ấy câu; vai không duyệt Case không đọc', () => thu(() => {
    datNgay(NAY);
    const L = lopFt();
    hvMt(L); hvMt(L); hvMt(L, [1]);
    let cau = 0, tong = 0, rong = false;
    const goc = conn.prepare, coRieng = Object.hasOwn(conn, 'prepare');
    conn.prepare = function (this: unknown, sql: string, ...r: unknown[]) { 
      const q = goc.call(this, sql, ...r), cuaMinh = sql.includes('/* thieu-mt */');
      tong += 1; if (cuaMinh) cau += 1;
      return cuaMinh && rong ? { all: () => [] } : q;
    };
    try {
      for (const [vai, p, can] of [['Head', QL, 1], ['GVCN', P.coreTeacher, 0]] as [string, any, number][]) {
        const chay = (khongHv: boolean) => { rong = khongHv; cau = 0; tong = 0; xoaNho(); chayTrongRequest('GET', () => mywork.myWork(p, { nguoi: 'tat-ca' })); return tong; };
        chay(true);   // nạp bộ nhớ tiến trình
        const khong = chay(true), co = chay(false);
        assert(cau === can, `${vai}: ${cau} câu, cần ${can}`);
        assert(co === khong, `${vai}: có HV thiếu MT ${co} câu, không có ${khong} câu`);
      }
    } finally { if (coRieng) conn.prepare = goc; else delete conn.prepare; }
  }));
}
