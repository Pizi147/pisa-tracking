/**
 * Đợt 36a — Việc 1: lớp thường ghi được Số lượng MT (`learning_cycles.so_mt`), lên FT lấy đúng số đó.
 * Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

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
  const soMock = (sid: number) => get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND ${d.LUOT_MT_DA_CO_SQL('assessment_attempts')}`, lt(sid).id).n as number;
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
}
