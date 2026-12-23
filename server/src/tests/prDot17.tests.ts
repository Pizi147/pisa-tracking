/**
 * PHÉP KIỂM ĐỢT 17 (N381, chủ SP 23/12): thêm lộ trình LT3 (chạy như LT2) · HV học lộ trình Khác thì mọi chỗ chỉ ghi tên đã đặt · tên tối đa 15 ký tự.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot17Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const load = async (tep: string): Promise<any> => import(tep).catch((e) =>
    new Proxy({}, { get: (_x, k) => { if (k === 'then') return undefined; throw new Error(`Chưa có mô-đun ${tep} (${String(k)}) — ${e.message}`); } }));
  const mig: any = await load('../migrate/prDot17.ts');
  const { default: SqliteDb } = await import('libsql');
  const dom: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const profile: any = await import('../students/profile.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const dlt: any = await import('../fasttrack/doiLoTrinh.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const ttl: any = await import('../classes/thongTinLop.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const classes: any = await import('../classes/classes.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const xuat: any = await import('../phanTich/xuatMt.ts');
  const yt: any = await import('../yThuc/trangThai.ts');
  const ltDong: any = await import('../fasttrack/loTrinhDong.ts');
  const tuyen: any = await import('../worklist/tuyenLe.ts');
  const lss: any = await import('../students/lichSuSua.ts');
  const dx: any = await import('../duyet/deXuatSua.ts');
  const sys: any = await import('../platform/sysconfig.ts');
  console.log('\nĐỢT 17 · LT3 · lộ trình Khác chỉ hiện tên · tên tối đa 15 ký tự');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const QL = P.mbManager;
  let seq = 0;
  const lop = (route = 'LT1') => {
    seq += 1;
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `MB D17-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route, startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
  };
  /** HV đang học lớp FT: lộ trình `route` (tên `ten` khi Khác), Target 6.5, bắt đầu 10 tuần trước, MT1 có điểm L. */
  const em = (classId: number, route = 'LT1', ten: string | null = null) => {
    seq += 1;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D17-${seq}`, `Học viên D17 ${seq}`, `hoc vien d17 ${seq}`, MB, NOW).lastInsertRowid);
    const bd = addDays(T2, -70);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, route_ten, programme_code, target_score, exam_month, start_period_id, started_at, status, created_at) VALUES (?,1,?,?,'FT',6.5,'2026-08',?,?, 'active', ?)`)
      .run(sid, route, ten, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    const mt1 = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`)
      .run(cy, sid, classId, week.ensurePeriod(addDays(T2, -28)).id, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(mt1, NOW);
    xoaNho();
    return { sid, cy, mt1 };
  };
  const daThi = (cy: number) => conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`).run(addDays(TODAY, -3), cy);
  const cuoi = (sid: number) => get('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid);
  const soMt = (cy: number) => get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled'`, cy).n as number;
  const dongNhap = (n: number, o: object) => ({ fullName: `Dot17 HV ${n}`, target: 7, email: `dot17.hv${n}@example.com`, dob: '2010-01-01', ...o });

  // ---------------------------------------------------------------- Việc 1 · LT3
  check('D17-1a · migrate: LT3 đứng sau LT2, trước RF, lịch chép từ LT2; chạy hai lần như một; đã có LT3 thì để yên', () => {
    const d: any = new (SqliteDb as any)(':memory:');
    d.exec(`CREATE TABLE routes (code TEXT PRIMARY KEY, name TEXT, note TEXT, seq INTEGER, status TEXT, created_at TEXT, lich_mt TEXT);
      INSERT INTO routes VALUES ('LT1','Lộ trình 1',NULL,1,'active','x','[6,12,16]'),('LT2','Lộ trình 2',NULL,2,'active','x','[5,11,15]'),('RF','Refire',NULL,3,'active','x','[4,8]'),('KHAC','Khác',NULL,4,'inactive','x','[]')`);
    const doc = () => (d.prepare('SELECT code, seq, status, lich_mt FROM routes ORDER BY seq').all() as any[]).map((r) => [r.code, r.seq, r.status, r.lich_mt].join('|')).join(' ');
    const muon = 'LT1|1|active|[6,12,16] LT2|2|active|[5,11,15] LT3|3|active|[5,11,15] RF|4|active|[4,8] KHAC|5|inactive|[]';
    const a: string[] = []; mig.migratePrDot17(d, a);
    assert(doc() === muon && a.length === 1, `${doc()} · ${a.join()}`);
    const b: string[] = []; mig.migratePrDot17(d, b);
    assert(doc() === muon && b.length === 0, `lần 2: ${doc()} · ${b.join()}`);
    d.exec(`UPDATE routes SET status = 'inactive', lich_mt = '[7]' WHERE code = 'LT3'`);
    mig.migratePrDot17(d, b);
    assert(doc().includes('LT3|3|inactive|[7]') && b.length === 0, `đã có LT3: ${doc()}`);
    d.close();
  });

  check('D17-1b · danh mục: LT3 đang dùng, sau LT2 trước RF, cùng lịch LT2; tổng kết "Lên LT3"; gợi ý LT1 → LT2 → LT3 → LT3', () => {
    const ma = sys.activeRouteCodes();
    assert(ma.join() === 'LT1,LT2,LT3,RF', ma.join());
    assert(get(`SELECT lich_mt x FROM routes WHERE code = 'LT3'`).x === get(`SELECT lich_mt x FROM routes WHERE code = 'LT2'`).x, 'lịch LT3 = LT2');
    assert(dom.ROUTE_LO_TRINH_MOI.join() === 'LT1,LT2,LT3,RF,KHAC' && dom.ROUTE_NAME.LT3 === 'Lộ trình 3', dom.ROUTE_LO_TRINH_MOI.join());
    const g = ['LT1', 'LT2', 'LT3', 'RF', 'KHAC', null].map(dom.routeGoiYLoTrinhMoi).join();
    assert(g === 'LT2,LT3,LT3,RF,KHAC,LT1', g);
    assert(dom.huongTiep('lo_trinh_moi', 'LT3') === 'len_lt3' && dom.HUONG_TIEP_TK_NHAN.len_lt3 === 'Lên LT3', dom.huongTiep('lo_trinh_moi', 'LT3'));
  });

  check('D17-1c · tạo lớp LT3, sửa lớp sang LT3; thêm HV LT3 (gõ tay + dán Excel): 3 MT', () => thu(() => {
    const L3 = lop('LT3'); const L1 = lop('LT1');
    assert(get('SELECT route FROM classes WHERE id = ?', L3).route === 'LT3', 'lớp LT3');
    const k = intake.kiemDongTaoLop({ branchId: MB, chuongTrinh: 'FT', loTrinh: 'LT3', so: '917' }, 1);
    assert(!(k.loi ?? []).some((x: any) => x.truong === 'loTrinh'), JSON.stringify(k));
    assert(/LT1, LT2, LT3 hoặc RF/.test(loiCua(() => ttl.capNhatThongTinLop(P.admin, L1, { loTrinh: 'LT9' }))?.message ?? ''), 'câu lỗi có LT3');
    const dan = intake.parsePaste(['Họ tên\tEmail\tNgày sinh\tTarget\tLộ trình', 'Dot17 Dan\tdot17.dan@example.com\t01/01/2010\t7\tlt3'].join('\n'), { classId: L1 });
    assert(dan.rows[0]?.route && /lt3/i.test(dan.rows[0].route), `dán: ${JSON.stringify(dan.rows)}`);
    intake.commitIntake(P.admin, { classId: L1, rows: [dongNhap(1, { route: 'LT3' }), dan.rows[0]], idempotencyKey: 'dot17-lt3' });
    for (const ten of ['Dot17 HV 1', 'Dot17 Dan']) {
      const c = get('SELECT c.id, c.route FROM learning_cycles c JOIN students s ON s.id = c.student_id WHERE s.full_name = ?', ten);
      assert(c?.route === 'LT3' && soMt(c.id) === 3, `${ten}: ${JSON.stringify(c)}`);
    }
    const L0 = lop('LT1'); ttl.capNhatThongTinLop(P.admin, L0, { loTrinh: 'LT3' });
    assert(get('SELECT route FROM classes WHERE id = ?', L0).route === 'LT3', 'sửa lớp');
  }));

  check('D17-1d · Bước tiếp: học xong LT2 → gợi ý LT3; chọn LT3 → 3 MT, kỳ vọng MT1–MT3 bằng LT2', () => thu(() => {
    const L = lop('LT2'); const a = em(L, 'LT2'); daThi(a.cy);
    assert(bt.xemTruocLoTrinhMoi(QL, a.cy, {}).routeGoiY === 'LT3', 'gợi ý LT3');
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    const b = em(L, 'LT1'); daThi(b.cy); bt.chonBuocTiep(QL, b.cy, { chon: 'lo_trinh_moi', route: 'LT2' });
    const kv = (sid: number) => (conn.prepare(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no`).all(cuoi(sid).id) as any[])
      .map((x) => { xoaNho(); return attempts.attemptDetail(P.admin, x.id).result.expectation; }).join();
    assert(cuoi(a.sid).route === 'LT3' && soMt(cuoi(a.sid).id) === 3 && cuoi(b.sid).route === 'LT2', JSON.stringify(cuoi(a.sid)));
    assert(kv(a.sid) === kv(b.sid) && kv(a.sid).split(',').length === 3, `${kv(a.sid)} ≠ ${kv(b.sid)}`);
  }));

  check('D17-1e · Quay lại học lộ trình mới LT3; đổi nhãn lộ trình đang học và lộ trình cũ sang LT3; chuyển lớp giữ LT3', () => thu(() => {
    const L = lop(); const a = em(L);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -7), 'Đợt 17'); xoaNho();
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'lo_trinh_moi', date: TODAY, route: 'LT3' });
    assert(cuoi(a.sid).route === 'LT3' && cuoi(a.sid).seq === 2, JSON.stringify(cuoi(a.sid)));
    const b = em(L); dlt.doiLoTrinh(P.admin, b.cy, { route: 'LT3' });
    assert(get('SELECT route FROM learning_cycles WHERE id = ?', b.cy).route === 'LT3', 'đang học');
    dlt.doiLoTrinh(P.admin, a.cy, { route: 'LT3' });
    assert(get('SELECT route FROM learning_cycles WHERE id = ?', a.cy).route === 'LT3', 'lộ trình cũ');
    xoaNho();
    llt.apDungMotDong(P.admin, { sid: b.sid, toClassId: lop('RF'), ngay: TODAY, lyDo: 'Chuyển lớp', boiCanh: 'giua-khoa' });
    assert(cuoi(b.sid).id === b.cy && cuoi(b.sid).route === 'LT3', 'chuyển lớp giữ LT3');
  }));

  // ---------------------------------------------------------------- Việc 2 · chỉ hiện tên
  const TEN = 'Ôn Speaking';
  const chiTen = (x: unknown, noi: string) => assert(typeof x === 'string' && x.includes(TEN) && !/kh[aá]c/i.test(x), `${noi}: ${JSON.stringify(x)}`);
  const khac = (f: (a: { sid: number; cy: number; mt1: number; L: number }) => void) => () => thu(() => { const L = lop(); f({ ...em(L, 'KHAC', TEN), L }); });

  check('D17-2a · Lớp › Học viên + Hồ sơ lớp + panel một lượt MT: có tên lộ trình', khac((a) => {
    const g = JSON.stringify(hvl.danhSachHocVienLop(P.admin, { phamVi: 'tat-ca' }));
    assert(g.includes(`"khacLop":"${TEN}"`) && !g.includes('"khacLop":"KHAC"'), 'danh sách HV của lớp');
    const r = classes.classRoster(P.admin, a.L).find((x: any) => x.id === a.sid);
    chiTen(dom.tenRoute(r.cycle), 'hồ sơ lớp');
    chiTen(dom.tenRoute(attempts.attemptDetail(P.admin, a.mt1).cycle), 'panel MT');
  }));

  check('D17-2b · tệp Excel xuất MT: cột Lộ trình ghi tên', khac((a) => {
    const kq = xuat.duLieuXuatMt(P.admin, { khung: 'ft', chiNhanh: [], lop: [a.L], thoiGian: { kieu: 'tuan', tu: addDays(T2, -35), den: T2 }, chiDuDiem: false, cot: 'gon' });
    const s = JSON.stringify(kq.sheets);
    assert(s.includes(`"${TEN}"`) && !s.includes('"Khác"') && !s.includes('KHAC'), s.slice(0, 600));
  }));

  check('D17-2c · hồ sơ HV: dải hành trình, tên lộ trình; Học lại về lộ trình cũ', khac((a) => {
    const h = profile.studentProfile(P.admin, a.sid);
    assert(h.cycles[0].label === TEN && h.cycle.label === TEN, `${h.cycles[0].label} · ${h.cycle.label}`);
    chiTen(h.journeyStrip[0].label, 'dải hành trình');
    students.setStudentStatus(P.admin, a.sid, 'finished', TODAY, 'Đợt 17'); xoaNho();
    chiTen(students.lopChoHocLai(P.admin, a.sid).loTrinh.ten, 'Học lại');
  }));

  check('D17-2d · Ý thức: "lớp thường → tên"', khac((a) => {
    const nhan = () => { xoaNho(); return yt.trangThaiYThuc([a.sid]).get(a.sid).nhanChuoi; };
    assert(nhan() === TEN, nhan());
    conn.prepare('UPDATE learning_cycles SET seq = 2 WHERE id = ?').run(a.cy);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, ended_at, status, created_at) VALUES (?,1,NULL,'FOU',?,?,'completed',?)`).run(a.sid, addDays(T2, -140), addDays(T2, -71), NOW);
    assert(nhan() === `lớp thường → ${TEN}`, nhan());
  }));

  check('D17-2e · Chuyển lớp (khối "Khi chuyển, web sẽ") + Bước tiếp (đóng lộ trình): ghi tên', khac((a) => {
    const x = llt.xemChuyenLop(P.admin, a.sid, lop('LT1'));
    const s = JSON.stringify(x);
    assert(s.includes(`Giữ lộ trình FT ${TEN}`) && !s.includes('FT KHAC'), JSON.stringify(x.khiChuyen ?? x).slice(0, 900));
    const d = dx.kiemGiaTriDeXuat(conn, a.sid, 'lo-trinh', 'LT2');
    assert(d.cu === 'KHAC' && d.cuTen === TEN, `Đề xuất sửa: ${JSON.stringify(d)}`);
    daThi(a.cy); xoaNho();
    chiTen(dom.tenRoute(bt.trangThaiBuocTiep(P.admin, a.cy)), 'Bước tiếp');
  }));

  check('D17-2f · đổi lộ trình Khác → LT2: Hành trình, lý do ghi tên; mã lưu ở lượt đã có điểm vẫn là KHAC', khac((a) => {
    const kq = dlt.doiLoTrinh(P.admin, a.cy, { route: 'LT2' });
    const tieuDe = get(`SELECT title FROM journey_events WHERE student_id = ? AND event_type = 'cycle_start' ORDER BY id DESC LIMIT 1`, a.sid).title;
    chiTen(tieuDe, 'Hành trình'); chiTen(`${kq.cu}`, 'tóm tắt');
    assert(get('SELECT route_at_attempt r FROM assessment_attempts WHERE id = ?', a.mt1).r === 'KHAC', 'mã lưu giữ');
    chiTen(JSON.stringify(lss.lichSuSua(P.admin, a.sid, {}).dong), 'Lịch sử sửa');
    dlt.hoanTacDoiLoTrinh(P.admin, a.cy, kq.dao);
    assert(get('SELECT route_ten t FROM learning_cycles WHERE id = ?', a.cy).t === TEN, 'Hoàn tác trả tên');
  }));

  check('D17-2g · số thứ tự (N198): hai lộ trình Khác tên khác nhau không thêm số; trùng tên → "tên 2"; RF lần 2 vẫn "RF 2"', () => thu(() => {
    const L = lop(); const a = em(L, 'KHAC', TEN);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(addDays(TODAY, -7), a.cy);
    const them = (route: string, ten: string | null, n: number) => Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, route_ten, programme_code, started_at, status, created_at) VALUES (?,?,?,?,'FT',?,'completed',?)`)
      .run(a.sid, n, route, ten, TODAY, NOW).lastInsertRowid);
    const k2 = them('KHAC', 'Ôn Writing', 2), k3 = them('KHAC', TEN, 3); them('RF', null, 4); const r2 = them('RF', null, 5);
    const nhan = [a.cy, k2, k3, r2].map((id) => ltDong.nhanLoTrinhCua(id)).join(' | ');
    assert(nhan === `${TEN} | Ôn Writing | ${TEN} 2 | RF 2`, nhan);
    const d = tuyen.dongLoTrinh(conn, 'lo_trinh_moi', k2, { ngay: TODAY })[0];
    assert(d.includes('Ôn Writing') && !d.includes('Ôn Writing 2'), d);
  }));

  // ---------------------------------------------------------------- Việc 3 · tối đa 15 ký tự
  const T15 = 'x'.repeat(15), T16 = 'x'.repeat(16), T18 = 'Luyện Speaking 1–1';
  check('D17-3a · thêm HV: 15 ký tự (sau khi bỏ khoảng trắng hai đầu) lưu được, 16 → lỗi ở ô tên', () => thu(() => {
    const x = intake.previewIntake(P.admin, { classId: lop(), rows: [dongNhap(1, { route: 'KHAC', routeTen: ` ${T15} ` }), dongNhap(2, { route: 'KHAC', routeTen: T16 })] });
    const loiO = (i: number) => x.rows[i].issues.filter((e: any) => e.muc === 'loi').map((e: any) => `${e.field}:${e.message}`).join();
    assert(loiO(0) === '' && /^routeTen:.*15/.test(loiO(1)), `${loiO(0)} | ${loiO(1)}`);
  }));

  check('D17-3b · Bước tiếp + Quay lại học: 15 được, 16 → 400; tên cũ 18 ký tự giữ nguyên được, đổi sang tên 16 → 400; sửa ô khác không báo lỗi', () => thu(() => {
    const L = lop();
    const a = em(L); daThi(a.cy);
    const chon = (cy: number, routeTen: string) => loiCua(() => { xoaNho(); bt.chonBuocTiep(QL, cy, { chon: 'lo_trinh_moi', route: 'KHAC', routeTen }); });
    const e = chon(a.cy, T16); assert(e?.status === 400 && /15/.test(e.message), `Bước tiếp 16: ${e?.message}`);
    assert(chon(a.cy, ` ${T15} `) === null && cuoi(a.sid).route_ten === T15, 'Bước tiếp 15');
    const c = em(L, 'KHAC', T18); daThi(c.cy);
    assert(chon(c.cy, T16)?.status === 400, 'tên cũ → 16'); assert(chon(c.cy, T18) === null && cuoi(c.sid).route_ten === T18, 'giữ tên cũ 18');

    const quay = (sid: number, routeTen: string) => loiCua(() => { xoaNho(); thv.quayLaiHoc(P.admin, sid, { cach: 'lo_trinh_moi', date: TODAY, route: 'KHAC', routeTen }); });
    const b = em(L); students.setStudentStatus(P.admin, b.sid, 'inactive', addDays(TODAY, -7), 'Đợt 17');
    const q = quay(b.sid, T16); assert(q?.status === 400 && /15/.test(q.message), `Quay lại 16: ${q?.message}`);
    assert(quay(b.sid, T15) === null && cuoi(b.sid).route_ten === T15, 'Quay lại 15');
    const d = em(L, 'KHAC', T18); xoaNho();
    students.updateStudent(P.admin, d.sid, { phone: '0912345678' });
    assert(cuoi(d.sid).route_ten === T18, 'sửa ô khác');
    students.setStudentStatus(P.admin, d.sid, 'inactive', addDays(TODAY, -7), 'Đợt 17');
    assert(quay(d.sid, T16)?.status === 400, 'Quay lại: tên cũ → 16'); assert(quay(d.sid, T18) === null && cuoi(d.sid).route_ten === T18, 'Quay lại: giữ tên cũ 18');
  }));

  check('D17-3c · tên dài đã nằm trong lịch hẹn trước Đợt 17: sửa hẹn, Hoàn tác về hẹn cũ, hẹn tới tuần vẫn chạy', () => thu(() => {
    const L = lop(), tuan = addDays(T2, 7);
    const a = em(L); daThi(a.cy);
    const chon = (o: object) => { xoaNho(); return bt.chonBuocTiep(QL, a.cy, o); };
    const ten = () => JSON.parse(get('SELECT buoc_tiep_json AS j FROM learning_cycles WHERE id = ?', a.cy).j).loTrinhMoi?.routeTen;
    chon({ chon: 'lo_trinh_moi', route: 'KHAC', routeTen: T15, batDau: tuan });
    conn.prepare('UPDATE learning_cycles SET buoc_tiep_json = replace(buoc_tiep_json, ?, ?) WHERE id = ?').run(T15, T18, a.cy);
    chon({ chon: 'lo_trinh_moi', route: 'KHAC', routeTen: T18, batDau: tuan, ghiChu: 'Đợt 17' });
    assert(ten() === T18, `sửa hẹn: ${ten()}`);
    chon({ chon: 'lo_trinh_moi', route: 'KHAC', routeTen: 'Ngắn', batDau: tuan });
    xoaNho(); bt.boChonBuocTiep(QL, a.cy, true);
    assert(ten() === T18, `Hoàn tác: ${ten()}`);

    const b = em(L); students.setStudentStatus(P.admin, b.sid, 'inactive', addDays(TODAY, -7), 'Đợt 17');
    xoaNho(); thv.quayLaiHoc(P.admin, b.sid, { cach: 'lo_trinh_moi', tuan, route: 'KHAC', routeTen: T15 });
    conn.prepare('UPDATE students SET hen_quay_lai = replace(hen_quay_lai, ?, ?) WHERE id = ?').run(T15, T18, b.sid);
    const nay = dcfg.getConfig('demo_date');
    try { dcfg.setConfig('demo_date', tuan); xoaNho(); thv.chayHenQuayLai(tuan); } finally { dcfg.setConfig('demo_date', nay); xoaNho(); }
    assert(cuoi(b.sid).route_ten === T18, `hẹn tới tuần: ${JSON.stringify(cuoi(b.sid))}`);
  }));
}
