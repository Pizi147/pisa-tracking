/**
 * Đợt 50b (N505, N507, N510): chương trình có Test được đặt môn và bài tên tuỳ ý. Mỗi ca trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import { dichMau } from '../../../shared/i18n/index.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot50bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const { clearScoringModeCache }: any = await import('../fasttrack/skillSchedule.ts');
  const classes: any = await import('../classes/classes.ts');
  const progress: any = await import('../classes/schedule.ts');
  const kyNangLop: any = await import('../classes/kyNangLop.ts');
  const tongKet: any = await import('../loTrinh/tongKet.ts');
  const bcPh: any = await import('../classes/baoCaoPh.ts');
  const hocVienLop: any = await import('../classes/hocVienLop.ts');
  const hocVienSos: any = await import('../classes/hocVienSos.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const diemTheoLuot: any = await import('../cham/diemTheoLuot.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const tongQuanV5: any = await import('../worklist/tongQuanV5.ts');
  const profile: any = await import('../students/profile.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
  const standing: any = await import('../students/standing.ts');
  const regular: any = await import('../normal/regular.ts');
  const ptGv: any = await import('../phanTich/giaoVien.ts');
  const tongHop: any = await import('../phanTich/tongHop.ts');
  const { baoCao }: any = await import('../phanTich/baoCao.ts');
  const xuatMt: any = await import('../phanTich/xuatMt.ts');
  const hoSoGv: any = await import('../giaoVien/hoSo.ts');
  const sysconfig: any = await import('../platform/sysconfig.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { migratePrDot50b } = await import('../migrate/prDot50b.ts');
  console.log('\nĐỢT 50b — môn và bài tự đặt cho chương trình có Test');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); clearScoringModeCache(); } };
  const chuoi = (x: unknown) => JSON.stringify(x);
  const bang = (a: unknown, b: unknown, m: string) => assert(chuoi(a) === chuoi(b), `${m}: ${chuoi(a)} ≠ ${chuoi(b)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const T2 = week.mondayOf(TODAY) as string;
  const TUAN = (n = 0) => week.ensurePeriod(addDays(T2, 7 * n)).id as number;
  const GV1 = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id JOIN classes c ON c.id = ta.class_id JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' AND ur.branch_id = c.branch_id
    WHERE c.branch_id = ? AND ta.status = 'active' AND ta.is_core = 1 AND u.status = 'active' ORDER BY ta.id LIMIT 1`, MB).id as number;
  /** Lớp của chương trình `code`, tuần này là tuần học `tuan`; GV1 làm GVCN và dạy mọi môn. */
  const taoLop = (code: string, so: string, tuan: number, mon: readonly string[]) => {
    const r = intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: code, so, startPeriodId: TUAN(1 - tuan),
      slots: [{ userId: GV1, skill: null, isCore: true }, ...mon.map((skill) => ({ userId: GV1, skill, isCore: false }))] });
    xoaNho(); return r.id as number;
  };
  const themHv = (lop: number, ten: string): number => {
    const r = intake.commitIntake(P.admin, { classId: lop, taoViec: false, rows: [{ fullName: ten, startWeek: T2, email: emailThu(), dob: '2012-01-01' }] });
    assert(r.added === 1, `thêm ${ten}: ${chuoi(r.failed)}`);
    xoaNho(); return r.studentIds[0];
  };
  const cham = (id: number, diem: Record<string, [number, number]>) => { for (const [k, [score, total]] of Object.entries(diem)) regular.saveRegularScore(P.admin, id, k, { score, total }, TODAY); xoaNho(); };

  /** Mọi đường đọc của MỘT lớp thường / FT (kể cả hồ sơ một HV): tên đường → kết quả. */
  const docLop = (id: number): Record<string, unknown> => {
    const ft = !!one('SELECT is_fast_track f FROM classes WHERE id = ?', id).f;
    const ra: Record<string, unknown> = {}, doc = (ten: string, fn: () => unknown) => { xoaNho(); try { ra[ten] = fn(); } catch (e: any) { if (!e?.status) throw e; ra[ten] = `${e.status} ${e.message}`; } };
    doc('hồ sơ lớp', () => classes.classOverview(P.admin, id));
    doc('bảng HV', () => classes.classRoster(P.admin, id));
    doc('tiến độ', () => progress.classProgress(id));
    doc('kế hoạch Test', () => (ft ? keHoach.luoiFT : keHoach.luoiThuong)(P.mbManager, id, TODAY));
    doc('phân tích lớp', () => kyNangLop.tabPhanTichLop(P.mbManager, id));
    doc('tổng kết lớp', () => tongKet.tongKetLop(P.mbManager, id));
    doc('báo cáo PH', () => bcPh.trangBaoCaoPh(P.mbManager, id));
    doc('lượt', () => diemTheoLuot.danhSachLuot(P.admin, id, TODAY));
    for (const l of (ra['lượt'] as any).luot ?? []) doc(`bảng ${l.ma}`, () => diemTheoLuot.bangTheoLuot(P.admin, id, l.ma, TODAY));
    if (!ft) {
      doc('lưới điểm', () => regular.regularSheet(P.admin, id));
      for (const a of all(`SELECT MIN(id) id, kind, attempt_no FROM assessment_attempts WHERE class_id = ? AND kind IN ('progress', 'final', 'checkpoint') GROUP BY kind, CASE kind WHEN 'checkpoint' THEN attempt_no END`, id)) doc(`một lượt ${a.kind} ${a.attempt_no}`, () => regular.regularAttemptDetail(P.admin, a.id));
    }
    const em = all(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 2`, id).map((r) => r.id);
    for (const [i, sid] of em.entries()) {
      doc(`hồ sơ HV ${i}`, () => profile.studentProfile(P.admin, sid));
      doc(`hành trình ${i}`, () => hanhTrinh.hanhTrinhHocVien(P.admin, sid, null));
      doc(`các lộ trình ${i}`, () => tongKet.cacLoTrinh(P.admin, sid));
      doc(`kết quả gần nhất ${i}`, () => { const s = standing.standingFor([sid]).get(sid); return [s, standing.standingLine(s)]; });
    }
    return ra;
  };
  /** Đường đọc chung của chi nhánh MB. */
  const docChung = (): Record<string, unknown> => {
    const loc = { branchId: MB, ct: 'thuong', tu: addDays(T2, -84), den: TODAY }, ra: Record<string, unknown> = {};
    for (const [ten, fn] of Object.entries({
      'chương trình': () => sysconfig.listProgrammes(P.admin),
      'lớp ở Kế hoạch Test': () => keHoach.danhSachLop(P.mbManager, { branchId: MB }),
      'Học viên & Lớp': () => hocVienLop.danhSachHocVienLop(P.mbManager, {}),
      'đang SOS': () => hocVienSos.dangSos(P.mbManager, {}),
      'Lịch Test': () => canCham.lichTest(P.mbManager, TUAN(), MB, TODAY, { phamVi: 'tat-ca' }),
      'quá hạn chấm': () => canCham.dsQuaHanCham(P.mbManager, { branchId: MB, khung: 'thuong' }, TODAY),
      'Phân tích GV': () => ptGv.phanTichGiaoVien(P.mbManager, { cn: MB, ct: 'thuong', tu: addDays(T2, -84), den: TODAY }),
      'Hồ sơ GV': () => hoSoGv.hoSoGiaoVien(P.mbManager, GV1),
      'Báo cáo': () => baoCao(P.mbManager, loc),
      'Tổng hợp': () => tongHop.tongHop(P.mbManager, { ...loc, soTuan: 12, theo: 'lop' }),
      'Tổng quan': () => tongQuanV5.tongQuanV5(P.mbManager, { branchId: MB, ct: 'thuong' }),
      'Xuất Test': () => xuatMt.duLieuXuatMt(P.mbManager, { khung: 'thuong', chiNhanh: [MB], lop: [], thoiGian: { kieu: 'tuan', tu: addDays(T2, -84), den: addDays(T2, 84) }, chiDuDiem: false, cot: 'day-du' }),
      '/my-work Head': () => mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }),
      '/my-work Admin': () => mywork.myWork(P.admin, { nguoi: 'tat-ca' }),
    } as Record<string, () => unknown>)) { xoaNho(); ra[ten] = fn(); }
    return ra;
  };

  /* ---------------------------------------------------------------- 50b-0 · mốc so
   * `PISA_MOC_50B0=<tệp>`: tệp chưa có → ghi bản chuẩn (chạy ở mã TRƯỚC khi sửa); có rồi → so từng byte. Không đặt biến: chỉ kiểm mọi đường đọc được. */
  check('50b-0 · FT, FOU, BE, ELE, KET, PET, Pre FOU và lớp không có Test đọc ra khác 0 byte so với trước Đợt 50b', thu(() => {
    const BON = ['listening', 'speaking', 'reading', 'writing'], lopMoi: Record<string, number> = {};
    /* KET và lớp không có Test chưa có trong bộ mẫu: dựng lớp có một bài đã chấm, một bài chờ. */
    sysconfig.saveProgramme(P.admin, { code: 'TOAN', name: 'Toán tư duy', skills: ['Toán', 'listening'], weeks: null, lapMoiTuan: 0, status: 'active', taoMoi: true }); xoaNho();
    for (const [ct, mon, bai] of [['KET', BON, ['cp1', 'cp2']], ['TOAN', ['m:Toán', 'listening'], ['cp101', 'cp102']]] as const) {
      const lop = lopMoi[ct] = taoLop(ct, '95', 6, mon), hv = themHv(lop, `Thử ${ct}`);
      const id = bai.map((kind, i) => keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv, kind, tuan: Object.fromEntries(mon.map((k) => [k, TUAN(i)])), force: true }).id as number);
      cham(id[0], Object.fromEntries(mon.map((k, i) => [k, [i ? 20 : 5, 25]])));
    }
    const moi: Record<string, string> = {};
    const boGio = (v: string) => v.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z|\d\d\/\d\d\/\d{4} \d\d:\d\d/g, '<giờ>').replace(/hv\.\d+@demo/g, 'hv@demo');
    const ghi = (dau: string, ds: Record<string, unknown>) => { for (const [k, v] of Object.entries(ds)) moi[`${dau} ${k}`] = boGio(JSON.stringify(v) ?? 'undefined'); };
    for (const [ten, id] of [...['MB FT 101', 'MB FOU 12', 'MB FOU 14', 'MB BE 08', 'MB BE 09', 'BC ELE 01', 'MB ELE 02', 'MB PET 01', 'MB Pre FOU 03'].map((c) => [c, classId(c)] as const), ...Object.entries(lopMoi)]) ghi(ten, docLop(id));
    ghi('chung', docChung());
    const hong = Object.entries(moi).filter(([, v]) => /^"40[03] /.test(v)).map(([k, v]) => `${k}: ${v}`);
    assert(Object.keys(moi).length > 150, `chỉ ${Object.keys(moi).length} đường: ${hong}`);
    const tep = process.env.PISA_MOC_50B0;
    if (!tep) return;
    if (!fs.existsSync(tep)) { fs.writeFileSync(tep, JSON.stringify(moi)); console.log(`    (đã ghi mốc 50b-0: ${Object.keys(moi).length} đường, ${hong.length} đường từ chối: ${hong.join(' | ')})`); return; }
    const cu = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(tep, 'utf8')) as Record<string, string>).map(([k, v]) => [k, boGio(v)]));
    const lech = [...new Set([...Object.keys(cu), ...Object.keys(moi)])].filter((k) => cu[k] !== moi[k]);
    assert(!lech.length, `${lech.length} đường lệch\n      ` + lech.slice(0, 12).map((k) => {
      const [a, b] = [cu[k] ?? '', moi[k] ?? '']; let i = 0; while (i < a.length && a[i] === b[i]) i++;
      return `${k}: …${a.slice(Math.max(0, i - 60), i + 80)} → …${b.slice(Math.max(0, i - 60), i + 80)}`;
    }).join('\n      '));
  }));
  check('50b-0 · gửi lại nguyên một dòng FOU, BE, PET, Pre FOU, FT từ bảng Chương trình → 0 dòng đổi ở lớp, lượt, lịch, mốc chương trình', thu(() => {
    const chup = () => chuoi(['classes', 'assessment_attempts', 'attempt_skills', 'programmes', 'programme_skills', 'programme_checkpoints'].map((b) => all(`SELECT * FROM ${b}`).map(chuoi).sort()));
    const truoc = chup();
    for (const r of sysconfig.listProgrammes(P.admin)) {
      const moc = (k: string) => r.checkpoints.find((c: any) => c.kind === k)?.studyWeek ?? null;
      sysconfig.saveProgramme(P.admin, { code: r.code, name: r.name, weeks: r.weeks, progressWeek: moc('progress'), finalWeek: moc('final'), nguongDat: r.nguongDat, status: r.status, skills: r.skills, lapMoiTuan: r.lapMoiTuan });
      xoaNho(); assert(chup() === truoc, `${r.code}: có dòng đổi`);
    }
  }));

  /* ---------------------------------------------------------------- 50b-1 · đọc tên và thứ tự */
  const DAT = { bai: [{ k: 'progress', ten: 'Giữa kỳ' }, { k: 'checkpoint', so: 1010, ten: 'Unit 3', tuan: 6 }, { k: 'checkpoint', so: 1020, ten: 'Unit 4', tuan: 7, bo: 1 }, { k: 'final', ten: 'Cuối kỳ' }] };
  check('50b-1 · tên bài: trống / JSON hỏng → tên như nay; có tên riêng → đúng tên; chuỗi lặp "Unit Test 2"', () => {
    const trong = [null, undefined, '', '{', '[]', '5', '{"bai":5}'].map((v) => d.docBaiTest(v));
    for (const bt of trong) {
      bang(bt, { bai: [], lap: null }, 'đọc hỏng');
      bang(['progress', 'final', 'mt0'].map((k) => d.tenBaiTheo(bt, k, 1)), ['Progress Test', 'Final Test', 'MT0'], 'tên cũ');
      bang([2, 101, 1010].map((n) => d.tenBaiTheo(bt, 'checkpoint', n)), ['Checkpoint 2', 'Test', 'Test'], 'checkpoint cũ');
    }
    const bt = d.docBaiTest(JSON.stringify(DAT));
    bang([['progress', 1], ['checkpoint', 1010], ['checkpoint', 1020], ['final', 2]].map(([k, n]) => d.tenBaiTheo(bt, k, n)), ['Giữa kỳ', 'Unit 3', 'Unit 4', 'Cuối kỳ'], 'tên riêng (kể cả bài đã bỏ)');
    assert(d.tenBaiRieng(bt, 'mock', 1) === null && d.tenBaiRieng(bt, 'checkpoint', 2) === null, 'không có tên riêng');
    const lap = d.docBaiTest('{"lap":"Unit Test"}');
    bang([d.tenBaiTheo(lap, 'checkpoint', 2), d.tenBaiTheo(lap, 'checkpoint', 101), d.tenBaiTheo(lap, 'final', 1)], ['Unit Test 2', 'Test', 'Final Test'], 'lặp');
  });
  check('50b-1 · thứ tự lượt: bài đặt đứng giữa Progress và Final (510 đứng trước Progress); PET và lớp không có Test vẫn như cũ', () => {
    const xep = (ds: [string, number][]) => ds.map(([kind, attempt_no], i) => ({ kind, attempt_no, id: 100 - i })).sort(d.soThuTuLuot).map((x) => `${x.kind}${x.attempt_no}`);
    bang(xep([['checkpoint', 1020], ['final', 2], ['checkpoint', 1010], ['progress', 1]]), ['progress1', 'checkpoint1010', 'checkpoint1020', 'final2'], 'có Progress');
    bang(xep([['final', 1], ['progress', 2], ['checkpoint', 1010], ['checkpoint', 510]]), ['checkpoint510', 'progress2', 'checkpoint1010', 'final1'], 'bài trước Progress');
    bang(xep([['checkpoint', 2], ['checkpoint', 1]]), ['checkpoint1', 'checkpoint2'], 'PET');
    bang(xep([['checkpoint', 102], ['checkpoint', 101]]), ['checkpoint101', 'checkpoint102'], 'không có Test');
    bang([['progress', 1], ['checkpoint', 1010], ['final', 2]].map(([kind, attempt_no]) => ({ kind, attempt_no })).sort(d.moiNhatTruoc).map((x: any) => x.kind), ['final', 'checkpoint', 'progress'], 'mới nhất trước');
  });
  check('50b-1 · lớp có tên bài riêng: mọi đường đọc ra tên đó, không còn "Progress Test" / "Final Test" / "Checkpoint 1"', thu(() => {
    const quet = (dau: string, ds: Record<string, unknown>, cam: RegExp) => Object.entries(ds).flatMap(([k, v]) => {
      const m = cam.exec(JSON.stringify(v) ?? ''); return m ? [`${dau} ${k}: …${m.input.slice(Math.max(0, m.index - 70), m.index + 40)}`] : [];
    });
    /* Tên Case lưu lúc tạo và `luot.dot` của Case (`cases/**`, phiên khác đang sửa) còn tên cũ: [XM]. "Báo cáo Checkpoint" là tên loại báo cáo, "Head xếp Checkpoint" là lý do trong nhật ký. */
    const bo = (ds: Record<string, unknown>) => Object.fromEntries(Object.entries(ds).map(([k, v]) => [k, JSON.parse((JSON.stringify(v) ?? 'null').replace(/\[(Progress|Final) Test\]/g, '[Case]').replace(/("luot":\{"id":\d+,"kind":"\w+","classId":\d+,"dot":)"[^"]*"/g, '$1"…"').replace(/Báo cáo Checkpoint|Head xếp Checkpoint/g, '…'))]));
    const BON = ['listening', 'speaking', 'reading', 'writing'];
    const fou = taoLop('FOU', '95', 4, BON); conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(JSON.stringify({ bai: [DAT.bai[0], DAT.bai[3]] }), fou); xoaNho();
    const hv = themHv(fou, 'Thử Tên');
    const luot = Object.fromEntries(all('SELECT id, kind FROM assessment_attempts WHERE student_id = ?', hv).map((r) => [r.kind, r.id]));
    bang(Object.keys(luot).sort(), ['final', 'progress'], 'hai lượt');
    const doc1 = bo(docLop(fou)); let sot = quet('FOU chờ', doc1, /Progress Test|Final Test|"(Progress|Final)"/);
    cham(luot.progress, { listening: [5, 25], speaking: [20, 25], reading: [20, 25], writing: [20, 25] });
    const doc2 = bo(docLop(fou)); sot = [...sot, ...quet('FOU giữa', doc2, /Progress Test|Final Test|"(Progress|Final)"/)];
    cham(luot.final, { listening: [20, 25], speaking: [20, 25], reading: [20, 25], writing: [20, 25] });
    const doc3 = bo(docLop(fou)); sot = [...sot, ...quet('FOU cuối', doc3, /Progress Test|Final Test|"(Progress|Final)"/)];
    const pet = taoLop('PET', '95', 6, BON); conn.prepare(`UPDATE classes SET bai_test = '{"lap":"Unit Test"}' WHERE id = ?`).run(pet); xoaNho();
    const hv2 = themHv(pet, 'Thử Lặp');
    const id = keHoach.xepMoiThuong(P.mbManager, { classId: pet, studentId: hv2, kind: 'cp1', tuan: Object.fromEntries(regular.programmeOfClass(pet).skills.map((k: string) => [k, TUAN()])), force: true }).id;
    cham(id, Object.fromEntries(regular.programmeOfClass(pet).skills.map((k: string) => [k, [5, 25]])));
    const doc4 = bo(docLop(pet)); sot = [...sot, ...quet('PET', doc4, /Checkpoint \d/)];
    assert(!sot.length, `${sot.length} chỗ còn tên cũ\n      ${sot.join('\n      ')}`);
    for (const k of ['kế hoạch Test', 'lưới điểm', 'phân tích lớp', 'lượt', 'bảng HV', 'hồ sơ HV 0', 'hành trình 0']) assert(/Giữa kỳ/.test(chuoi(doc3[k])), `${k} thiếu tên riêng`);
    assert(/Unit Test 1/.test(chuoi(doc4['kế hoạch Test'])) && /Unit Test 1/.test(chuoi(doc4['hồ sơ HV 0'])), 'PET thiếu "Unit Test 1"');
  }));

  /* ---------------------------------------------------------------- 50b-2 · tạo chương trình có bài tự đặt */
  const luat: any = await import('../classes/luatLoTrinh.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  const banChup: any = await import('../loTrinh/banChup.ts');
  const thongTinLop: any = await import('../classes/thongTinLop.ts');
  const { nhatKyQuanTri }: any = await import('../platform/nhatKyQuanTri.ts');
  const BAI2 = [{ ten: 'Unit 1', tuan: 4 }, { ten: 'Unit 2', tuan: 8 }, { ten: 'Cuối kỳ', tuan: 12 }];
  const MON2 = ['m:Toán', 'm:Lý'];
  const luuCt = (them: Record<string, unknown> = {}) => { const r = sysconfig.saveProgramme(P.admin, { code: 'TOAN2', name: 'Toán nâng cao', skills: ['Toán', 'Lý'], weeks: 12, bai: BAI2, nguongDat: 70, status: 'active', ...them }); xoaNho(); return r; };
  const loiCua = (fn: () => unknown): string => { try { fn(); } catch (e: any) { if (e?.status !== 400) throw e; return `${e.details?.o ?? ''}|${e.message}`; } return 'không lỗi'; };
  const luotCua = (hv: number) => all(`SELECT a.id, a.kind, a.attempt_no so, a.status, a.class_id lop, rp.week_start tuan FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.student_id = ? ORDER BY rp.week_start, a.id`, hv);
  const gon = (hv: number) => luotCua(hv).filter((a) => a.status !== 'cancelled').map((a) => `${a.kind === 'checkpoint' ? a.so : a.kind}@${a.tuan}`);
  const W = (n: number) => addDays(T2, 7 * n);
  const deu = (n: number) => Object.fromEntries(MON2.map((k) => [k, TUAN(n)]));

  check('50b-2 · TOAN2 12 tuần, ba bài, môn Toán và Lý: HV mới có 3 bài đúng tuần, 6 dòng lịch; vào tuần 6 có 2 bài; Kế hoạch Test 3 cột đúng tên', thu(() => {
    luuCt({ taoMoi: true });
    const ct = sysconfig.listProgrammes(P.admin).find((r: any) => r.code === 'TOAN2');
    bang(ct.bai, [{ k: 'checkpoint', so: 1010, ten: 'Unit 1', tuan: 4 }, { k: 'checkpoint', so: 1020, ten: 'Unit 2', tuan: 8 }, { k: 'final', ten: 'Cuối kỳ', tuan: 12 }], 'bài ở bảng Chương trình');
    bang([ct.skills, ct.weeks, ct.checkpoints], [MON2, 12, [{ kind: 'final', studyWeek: 12 }]], 'môn, số tuần, mốc cuối');
    const lop = taoLop('TOAN2', '95', 1, MON2), hv = themHv(lop, 'Thử Đầu khoá');
    bang(gon(hv), [`1010@${W(3)}`, `1020@${W(7)}`, `final@${W(11)}`], 'ba bài');
    assert(one('SELECT COUNT(*) n FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.student_id = ?', hv).n === 6, '6 dòng lịch');
    const lop6 = taoLop('TOAN2', '96', 6, MON2), hv6 = themHv(lop6, 'Thử Vào muộn');
    bang(gon(hv6), [`1020@${W(2)}`, `final@${W(6)}`], 'vào tuần 6: hai bài');
    for (const [l, h, dau] of [[lop, hv, 0], [lop6, hv6, -5]] as const) {
      const kh = keHoach.luoiThuong(P.mbManager, l, TODAY);
      bang(kh.cot.map((c: any) => [c.kind, c.nhan, c.deXuat]), [['cp1010', 'Unit 1', W(dau + 3)], ['cp1020', 'Unit 2', W(dau + 7)], ['final', 'Cuối kỳ', W(dau + 11)]], `cột Kế hoạch Test lớp ${l}`);
      bang([kh.boMon, kh.cpTay, kh.hvChuaCoLich, !!kh.hang[0].dot.cp1010.attemptId], [MON2, false, 0, h === hv], 'lưới');
      const pt = kyNangLop.tabPhanTichLop(P.mbManager, l), hs = classes.classOverview(P.admin, l);
      assert(/"checkpoint:1010","nhan":"Unit 1"\},\{"key":"checkpoint:1020","nhan":"Unit 2"\},\{"key":"final","nhan":"Cuối kỳ"/.test(chuoi(pt)), `cột Phân tích lớp ${chuoi(pt).slice(0, 400)}`);
      bang([hs.programme.checkpoints, hs.programme.tenBai], [['checkpoint:1010', 'checkpoint:1020', 'final'], { 'checkpoint:1010': 'Unit 1', 'checkpoint:1020': 'Unit 2', final: 'Cuối kỳ' }], 'cột bảng điểm lớp');
    }
    /* Head xếp bài đã qua cho HV vào muộn; số không có ở lớp thì chặn, lớp FOU không nhận bài đặt. */
    const id = keHoach.xepMoiThuong(P.mbManager, { classId: lop6, studentId: hv6, kind: 'cp1010', tuan: deu(0), force: true }).id;
    xoaNho(); assert(luotCua(hv6).some((a) => a.id === id && a.so === 1010 && a.tuan === T2), 'xếp tay Unit 1');
    assert(/không có bài Test đó/.test(loiCua(() => keHoach.xepMoiThuong(P.mbManager, { classId: lop6, studentId: hv6, kind: 'cp1030', tuan: deu(0), force: true }))), 'cp1030');
    const xem = (kind: string, tuan: Record<string, number>) => keHoach.xepHangLoat(P.mbManager, { classId: lop6, kind, studentIds: [hv6], tuan, xemTruoc: true }, TODAY).dong[0].hanhDong;
    bang([xem('cp1020', deu(3)), xem('cp1030', deu(3))], ['doi', 'loi'], 'hàng loạt');
    bang(diemTheoLuot.danhSachLuot(P.admin, lop6, TODAY).luot.map((l: any) => l.nhan), ['Unit 1', 'Unit 2', 'Cuối kỳ'], 'dải lượt đúng thứ tự');
    /* "Tạo bài còn thiếu" cả lớp tạo đủ mọi bài, chạy lại không trùng. */
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE student_id = ?`).run(hv); xoaNho();
    regular.planRegularTests(P.mbManager, lop); xoaNho(); bang(gon(hv).slice(0, 6).filter((_, i) => i % 2), [`1010@${W(3)}`, `1020@${W(7)}`, `final@${W(11)}`], 'tạo lại');
    regular.planRegularTests(P.mbManager, lop); xoaNho(); assert(luotCua(hv).length === 6, 'chạy lại không trùng');
  }));

  check('50b-2 · "Cuối kỳ" 5/10 chưa đạt, có ở Cuối khoá; "Unit 2" có điểm sau vẫn không che "Cuối kỳ" là bài mới nhất', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 12, MON2), hv = themHv(lop, 'Thử Cuối');
    bang(gon(hv), [`final@${T2}`], 'chỉ còn bài cuối');
    const unit = keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv, kind: 'cp1020', tuan: deu(-1), force: true }).id; xoaNho();
    const fin = luotCua(hv).find((a) => a.kind === 'final').id;
    cham(fin, { 'm:Toán': [5, 10], 'm:Lý': [5, 10] }); cham(unit, { 'm:Toán': [10, 10], 'm:Lý': [10, 10] });
    const ck = cuoiKhoa.cuoiKhoaTheoHocVien(lop, [hv]).get(hv);
    bang([ck.tyLe, ck.du, ck.monTruot], [0.5, true, MON2], 'Cuối khoá');
    const st = standing.standingFor([hv]).get(hv);
    bang([st.attemptLabel, st.attemptKind], ['Cuối kỳ', 'final'], 'kết quả mới nhất');
    const hs = chuoi(docLop(lop)); assert(!/"Test"|Final Test|Progress Test/.test(hs), `còn tên cũ: …${hs.slice(Math.max(0, hs.search(/"Test"|Final Test|Progress Test/) - 120), hs.search(/"Test"|Final Test|Progress Test/) + 60)}`);
  }));

  check('50b-2 · thứ tự lượt: bảng lớp nói bài sắp tới là Unit 1, hồ sơ HV mới nhất trước, hành trình và tổng kết lộ trình có bài cuối đứng cuối', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 1, MON2), hv = themHv(lop, 'Thử Thứ tự');
    const h = classes.classRoster(P.admin, lop).find((r: any) => r.id === hv);
    bang([h.next.kindLabel, h.timeline.map((x: any) => x.kindLabel)], ['Unit 1', ['Unit 1', 'Unit 2', 'Cuối kỳ']], 'bảng lớp');
    bang(profile.studentProfile(P.admin, hv).attempts.map((a: any) => a.tenBai), ['Cuối kỳ', 'Unit 2', 'Unit 1'], 'hồ sơ HV');
    const thuTu = (x: unknown) => (chuoi(x).match(/Unit 1|Unit 2|Cuối kỳ/g) ?? []).filter((v, i, m) => v !== m[i - 1]);
    for (const a of luotCua(hv)) cham(a.id, { 'm:Toán': [8, 10], 'm:Lý': [8, 10] });
    bang(classes.classRoster(P.admin, lop).find((r: any) => r.id === hv).latest.kindLabel, 'Cuối kỳ', 'mới nhất ở bảng lớp');
    const cy = one('SELECT id FROM learning_cycles WHERE student_id = ?', hv).id;
    banChup.ghiBanChup(conn, [cy], { lyDo: 'xong_khoa', ngay: TODAY }); conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(cy); xoaNho();
    bang(tongKet.tongKetLoTrinh(P.admin, cy).luot.map((l: any) => l.nhan), ['Unit 1', 'Unit 2', 'Cuối kỳ'], 'tổng kết lộ trình');
    bang(thuTu(hanhTrinh.hanhTrinhHocVien(P.admin, hv, null)).slice(0, 3), ['Unit 1', 'Unit 2', 'Cuối kỳ'], 'hành trình');
  }));

  check('50b-2 · kiểm bài: tên trống / trùng / quá dài, tuần ngoài khoá / trùng, quá 12 bài, không bài nào → 400 ở ô Mốc Test, không ghi gì', thu(() => {
    const dem = () => one('SELECT COUNT(*) n FROM programmes').n; const truoc = dem();
    const thuBai = (bai: unknown) => loiCua(() => luuCt({ taoMoi: true, bai }));
    for (const [ten, bai] of Object.entries({
      'tên trống': [{ ten: ' ', tuan: 4 }, BAI2[2]], 'tên trùng': [{ ten: 'cuối KỲ', tuan: 4 }, BAI2[2]], 'tên dài': [{ ten: 'x'.repeat(41), tuan: 4 }],
      'tuần 0': [{ ten: 'A', tuan: 0 }], 'tuần 13': [{ ten: 'A', tuan: 13 }], 'tuần lẻ': [{ ten: 'A', tuan: 4.5 }], 'trùng tuần': [{ ten: 'A', tuan: 4 }, { ten: 'B', tuan: 4 }],
      'không bài': [], 'không phải mảng': 'x', 'phần tử hỏng': [null], '13 bài': Array.from({ length: 13 }, (_, i) => ({ ten: `B${i}`, tuan: i + 1 })),
    })) assert(thuBai(bai).startsWith('moc|'), `${ten}: ${thuBai(bai)}`);
    assert(dem() === truoc, 'có ghi');
    assert(loiCua(() => luuCt({ taoMoi: true, skills: [] })).startsWith('mon|'), 'có Test phải có môn');
    luuCt({ taoMoi: true, bai: [...BAI2].reverse() });
    bang(sysconfig.listProgrammes(P.admin).find((r: any) => r.code === 'TOAN2').bai.map((b: any) => b.ten), ['Unit 1', 'Unit 2', 'Cuối kỳ'], 'xếp theo tuần, bài muộn nhất là bài cuối');
  }));

  check('50b-2 · sửa: chưa có lớp thì đổi bài được; đã có lớp thì bài đổi cho lớp mở sau, sửa ô khác giữ nguyên tên bài; lớp giữ bản chụp; nhật ký ghi tên bài', thu(() => {
    luuCt({ taoMoi: true });
    luuCt({ bai: [{ ten: 'Mở đầu', tuan: 2 }, ...BAI2] });
    const bai = () => sysconfig.listProgrammes(P.admin).find((r: any) => r.code === 'TOAN2').bai.map((b: any) => `${b.so ?? b.k} ${b.ten} ${b.tuan}`);
    bang(bai(), ['1010 Mở đầu 2', '1020 Unit 1 4', '1030 Unit 2 8', 'final Cuối kỳ 12'], 'chưa có lớp');
    luuCt({ bai: undefined, name: 'Toán A' }); bang(bai().length, 4, 'không gửi bài: giữ');
    const lop = taoLop('TOAN2', '95', 1, MON2), chup = () => one('SELECT bai_test b FROM classes WHERE id = ?', lop).b, truoc = chup();
    luuCt({ bai: BAI2 }); assert(bai().length === 3 && chup() === truoc, 'đã có lớp: đổi bài cho lớp mở sau'); luuCt({ bai: [{ ten: 'Mở đầu', tuan: 2 }, ...BAI2] });
    luuCt({ bai: undefined, name: 'Toán B', finalWeek: 12, nguongDat: 75 }); assert(bai().length === 4 && chup() === truoc, 'sửa ô khác');
    assert(/"ten":"Bài Test","cu":"Unit 1 tuần 4, Unit 2 tuần 8, Cuối kỳ tuần 12","moi":"Mở đầu tuần 2, Unit 1 tuần 4/.test(chuoi(nhatKyQuanTri(P.admin, { muc: 'chuong-trinh' }))), 'nhật ký thiếu tên bài');
    /* Lặp n tuần có tên: chụp vào lớp. */
    sysconfig.saveProgramme(P.admin, { code: 'LAP', name: 'Lặp', skills: ['Toán'], weeks: null, lapMoiTuan: 4, tenLap: 'Unit Test', nguongDat: 70, status: 'active', taoMoi: true }); xoaNho();
    const lap = taoLop('LAP', '99', 4, ['m:Toán']); bang(regular.tenBaiLop(lap, 'checkpoint', 1), 'Unit Test 1', 'tên chuỗi lặp');
    /* Đổi chương trình của lớp: bản chụp theo chương trình mới, kể cả về trống. */
    thongTinLop.capNhatThongTinLop(P.admin, lap, { programmeCode: 'TOAN2', so: '98' }); xoaNho(); bang([regular.tenBaiLop(lap, 'checkpoint', 1), regular.tenBaiLop(lap, 'checkpoint', 1020)], [null, 'Unit 1'], 'sang TOAN2');
    thongTinLop.capNhatThongTinLop(P.admin, lap, { programmeCode: 'BE' }); xoaNho(); assert(one('SELECT bai_test b FROM classes WHERE id = ?', lap).b === null, 'về BE: trống');
  }));

  check('50b-2 · dời khai giảng: bài đặt chưa điểm dời theo, bài đã có điểm giữ tuần', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 4, MON2), hv = themHv(lop, 'Thử Dời');
    bang(gon(hv), [`1010@${T2}`, `1020@${W(4)}`, `final@${W(8)}`], 'trước');
    cham(luotCua(hv)[0].id, { 'm:Toán': [8, 10], 'm:Lý': [8, 10] });
    progress.setClassProgress(P.mbManager, lop, { startPeriodId: TUAN(-2) }); xoaNho();
    bang(gon(hv), [`1010@${T2}`, `1020@${W(5)}`, `final@${W(9)}`], 'sau');
    assert(all('SELECT reason r FROM attempt_schedule_history h JOIN assessment_attempts a ON a.id = h.attempt_id WHERE a.student_id = ?', hv).some((r) => /Đổi mốc Unit 2 của lớp/.test(r.r)), 'lịch sử lịch thiếu tên bài');
    assert(/phải ở sau/.test(loiCua(() => progress.setClassProgress(P.mbManager, lop, { finalWeek: 7 }))), 'bài cuối không đứng trước Unit 2');
  }));

  check('50b-2 · chuyển lớp: cùng chương trình → bài chưa điểm theo tuần lớp mới, bài lớp mới đã qua thì huỷ, bài còn thiếu thì có; khác chương trình → bài đặt chưa điểm huỷ, bài có điểm ở lại', thu(() => {
    luuCt({ taoMoi: true });
    const a = taoLop('TOAN2', '95', 1, MON2), b = taoLop('TOAN2', '96', 6, MON2), c = taoLop('TOAN2', '97', 5, MON2);
    const chuyen = (sid: number, to: number) => { luat.apDungMotDong(P.admin, { sid, toClassId: to, boiCanh: 'giua-khoa', ngay: TODAY, lyDo: 'thử', nhieu: false }); xoaNho(); };
    const x = themHv(a, 'Thử Sang'); chuyen(x, b);
    bang([gon(x), luotCua(x).filter((r) => r.status !== 'cancelled').every((r) => r.lop === b)], [[`1020@${W(2)}`, `final@${W(6)}`], true], 'sang lớp tuần 6');
    assert(luotCua(x).find((r) => r.so === 1010).status === 'cancelled', 'Unit 1 huỷ');
    const y = themHv(b, 'Thử Lùi'); bang(gon(y).length, 2, 'lớp b hai bài'); chuyen(y, a);
    bang(gon(y), [`1010@${W(3)}`, `1020@${W(7)}`, `final@${W(11)}`], 'sang lớp mới mở: có thêm Unit 1');
    const z = themHv(c, 'Thử Khác'); const unit = keHoach.xepMoiThuong(P.mbManager, { classId: c, studentId: z, kind: 'cp1010', tuan: deu(-1), force: true }).id; xoaNho();
    cham(unit, { 'm:Toán': [8, 10], 'm:Lý': [8, 10] });
    chuyen(z, classId('MB BE 08'));
    const cu = luotCua(z).filter((r) => r.kind === 'checkpoint');
    bang(cu.map((r) => [r.so, r.status === 'cancelled', r.lop]).sort(), [[1010, false, c], [1020, true, c]], 'sang BE');
    assert(!luotCua(z).some((r) => r.kind === 'checkpoint' && r.lop !== c), 'lớp BE không có bài đặt');
  }));

  /* ---------------------------------------------------------------- 50b-3 · môn riêng ở lớp có Test */
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const cases: any = await import('../cases/cases.ts');
  const { xuatDanhSach }: any = await import('../classes/xuatDanhSach.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  /** Chữ hiện ra còn khoá môn `m:…`: khoá trần chỉ được nằm ở trường KHOÁ, khoá ghép chỉ ở dạng `987:m:Toán`. */
  const LA_KHOA = /^(skill|skills|mon|key|khoa|k|kn|kyNang|topic|category|boMon|editableSkills|myPending|kns|kyNangTuan|yeuNhat|kyNangChuaDat|monTruot)$/;   // khoá cho web tra tên bằng `tenMonNgan`
  const loKhoa = (dau: string, v: unknown, duong: string[] = []): string[] => {
    if (Array.isArray(v)) return v.flatMap((x) => loKhoa(dau, x, duong));
    if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => loKhoa(dau, x, [...duong, k]));
    if (typeof v !== 'string' || !/\bm:/.test(v)) return [];
    const ten = duong.at(-2) === 'gvMon' ? 'kn' : duong.at(-1) ?? '';   // `gvMon`: { tên GV: [môn] }
    return LA_KHOA.test(ten) && /^m:\S+$/.test(v) || ten === 'key' && /^[\w:]+:m:\S+$/.test(v) ? [] : [`${dau} ${duong.join('.')} = ${v.slice(0, 140)}`];
  };
  check('50b-3 · HV trượt Toán: SOS 1, tên "Toán" ở mọi đường, không chữ "m:"; sửa điểm, vắng, xuất, Phối hợp, Case chạy như môn chuẩn', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 5, MON2), hv = themHv(lop, 'Thử Trượt'), hv2 = themHv(lop, 'Thử Vắng');
    const [a, a2] = [hv, hv2].map((studentId) => { const r = keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId, kind: 'cp1010', tuan: deu(-1), force: true }); xoaNho(); return r.id as number; });   // bài tuần trước: đã là việc Chấm Test
    conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(W(-4), lop); conn.prepare('UPDATE enrollments SET started_at = ? WHERE class_id = ?').run(W(-4), lop); xoaNho();
    const gv = loadPrincipal(GV1);
    const het = () => ({ ...docLop(lop), ...docChung(), 'phối hợp HV': phoiHop.coordinationOfStudent(P.admin, hv), 'phối hợp lớp': phoiHop.coordinationOfClass(P.admin, lop, { includeDone: true }), 'GV /my-work': mywork.myWork(gv, {}),
      'xuất danh sách': xuatDanhSach(P.admin, { ids: [hv, hv2], mau: d.MAU_XUAT_DS[0], cot: null, boLoc: '', pham: 'loc', xemTruoc: true }) });
    const cho: any = het(), sot = Object.entries(cho).flatMap(([k, v]) => loKhoa(`chờ · ${k}`, v));
    assert(/Toán/.test(chuoi(cho['GV /my-work'])), 'GV: việc Chấm Test thiếu tên Toán');
    /* Nhập: GV của môn, rồi sửa lên đạt, rồi sửa xuống. */
    const nhap = (ai: any, id: number, k: string, score: number) => { const r = regular.saveRegularScore(ai, id, k, { score, total: 10 }, TODAY); xoaNho(); return r; };
    nhap(gv, a, 'm:Lý', 8); nhap(gv, a, 'm:Toán', 8);
    const cl = () => { const x = standing.standingFor([hv]).get(hv); return [x.sosLevel, x.failedSkills.map((b: any) => b.skill)]; };
    bang(cl(), [0, []], 'đạt cả hai môn');
    nhap(gv, a, 'm:Toán', 5); bang(cl(), [1, ['m:Toán']], 'sửa xuống: trượt Toán');
    /* Vắng: chỉ Toán dời sang tuần sau. */
    const r = regular.reportRegularNoShow(P.admin, a2, 'm:Toán', true, TODAY, 'HV ốm'); xoaNho();
    bang([r.moved, all('SELECT k.skill, rp.week_start t FROM attempt_skills k JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id = ? ORDER BY k.skill', a2).map((x) => [x.skill, x.t])], [true, [['m:Lý', W(-1)], ['m:Toán', T2]]], 'vắng');
    const sau: any = het(); sot.push(...Object.entries(sau).flatMap(([k, v]) => loKhoa(`trượt · ${k}`, v)));
    assert(!sot.length, `${sot.length} chỗ còn khoá môn\n      ${sot.slice(0, 60).join('\n      ')}`);
    for (const k of ['bảng cp:1010', 'phân tích lớp', 'hồ sơ HV 0', 'hành trình 0', 'đang SOS', 'Học viên & Lớp', 'Xuất Test']) assert(/Toán/.test(chuoi(sau[k])), `${k}: không có Toán`);
    bang(all('SELECT id FROM sos_cases WHERE student_id = ?', hv), [], 'bài đặt không tự mở Case, như Checkpoint ([XM])');
    /* Phân tích GV, hồ sơ GV: kết quả môn riêng tính như môn chuẩn. */
    const ky = { tu: W(-1), den: T2 }, dong = ptGv.phanTichGiaoVien(P.mbManager, { cn: MB, ct: 'thuong', ...ky }).hang.find((h: any) => h.id === GV1);
    bang([dong.ketQua['m:Toán'], dong.ketQua['m:Lý']].map((o: any) => [o?.k, o?.dung, o?.tong, o?.lop]), [['so', 0, 1, [lop]], ['so', 1, 1, [lop]]], 'Phân tích GV');
    xoaNho(); const cs = ptGv.chiSoHoSoGv(P.mbManager, GV1, ky);
    bang(cs.ketQuaTheoKyNang.filter((x: any) => d.laMonRieng(x.skill)).map((x: any) => [x.nhan, x.o.dung, x.o.tong]).sort(), [['Lý', 1, 1], ['Toán', 0, 1]], 'hồ sơ GV theo kỹ năng');
    bang(cs.hocThuatTheoLop.find((x: any) => x.classId === lop).kyNang, ['Toán', 'Lý'], 'hồ sơ GV theo lớp');
    for (const cot of ['ket-qua:thuong:m:Toán', `ket-qua:thuong:m:Toán:${lop}`]) { xoaNho(); const o = ptGv.oChiSoHoSoGv(P.mbManager, GV1, { ...ky, cot }); bang([o.n, loKhoa(cot, o)], [1, []], cot); }
    xoaNho(); bang(ptGv.oChiSoGv(P.mbManager, { cn: MB, ct: 'thuong', ...ky, gv: GV1, cot: 'ket-qua:m:Toán' }).n, 1, 'panel Phân tích GV');
    const hang = sau['Xuất Test'].sheets.flatMap((x: any) => x.aoa).find((r: any[]) => r[0] === 'Thử Trượt' && r[4] === 'Unit 1');
    bang([hang.slice(6, 9), hang.at(-1)], [[50, 80, 65], one('SELECT full_name t FROM users WHERE id = ?', GV1).t], 'Xuất Test: điểm, người nhập');
    /* Chương trình có Progress: trượt Toán → việc Trao đổi với PH ghi đúng tên môn. (Bài đặt không sinh việc này, như Checkpoint: [XM].) */
    sysconfig.saveProgramme(P.admin, { code: 'TOAN3', name: 'Toán có Progress', skills: ['Toán', 'Lý'], weeks: 12, progressWeek: 6, finalWeek: 12, nguongDat: 70, status: 'active', taoMoi: true }); xoaNho();
    const lop3 = taoLop('TOAN3', '95', 6, MON2), hv3 = themHv(lop3, 'Thử Phối hợp');
    cham(luotCua(hv3).find((v) => v.kind === 'progress').id, { 'm:Toán': [5, 10], 'm:Lý': [8, 10] });
    const ph = { ...docLop(lop3), ...docChung(), 'phối hợp HV': phoiHop.coordinationOfStudent(P.admin, hv3), 'phối hợp lớp': phoiHop.coordinationOfClass(P.admin, lop3, { includeDone: true }) } as any;
    bang(Object.entries(ph).flatMap(([k, v]) => loKhoa(k, v)), [], 'chữ môn ở lớp có Progress');
    for (const k of ['phối hợp HV', 'phối hợp lớp']) assert(ph[k].rows.length === 1 && /Toán/.test(chuoi(ph[k])), `${k}: ${chuoi(ph[k]).slice(0, 300)}`);
    /* Case: tự mở chỉ có ở FOU, BE, ELE (luật cũ); mở tay môn Toán được, chủ là GV Toán của lớp. */
    cases.reportIssue(P.mbManager, { studentId: hv, topic: 'm:Toán', title: 'Chưa nắm phân số', summary: 'HV làm sai cả bốn bài phân số trong buổi học.', primaryCode: d.issuesForTopic('m:Toán', 'TOAN2')[0].code, urgency: 'attention' }); xoaNho();
    bang(one('SELECT category c, owner_user_id o FROM sos_cases WHERE student_id = ?', hv), { c: 'm:Toán', o: GV1 }, 'Case mở tay');
    bang(Object.entries({ ...docLop(lop), 'danh sách Case': cases.listCases(P.admin, { studentId: hv }) }).flatMap(([k, v]) => loKhoa(k, v)), [], 'chữ môn khi có Case');
    /* Báo trùng tuần đọc tên môn. */
    const b = luotCua(hv).find((v) => v.so === 1020).id;
    let canhBao = ''; try { keHoach.luuDot(P.mbManager, { attemptId: b, kyNang: [{ skill: 'm:Lý', periodId: TUAN(-1) }] }); } catch (e: any) { canhBao = chuoi([e.message, e.details]); }
    assert(/Trùng tuần/.test(canhBao) && /Toán/.test(canhBao) && !/m:/.test(canhBao), canhBao || 'không báo');
  }));

  /* ---------------------------------------------------------------- 50b-4 · "Áp cho" và Hoàn tác (Đợt 50b-2) */
  const apCt: any = await import('../platform/apChuongTrinh.ts');
  const loiMa = (fn: () => unknown): string => { try { fn(); } catch (e: any) { if (!e?.status) throw e; return `${e.status} ${e.message}`; } return 'không lỗi'; };
  const BANG_DEM = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).map((r) => r.name as string).filter((b) => !['audit_logs', 'ghi_dao', 'report_periods', 'moc_he_thong'].includes(b));
  /** Nguyên dòng mọi bảng (trừ nhật ký, bản đảo, bảng tuần): Hoàn tác phải trả đúng từng dòng. */
  const chupHet = () => new Map(BANG_DEM.map((b) => [b, all(`SELECT * FROM "${b}"${b === 'nghia_vu' ? ` WHERE khong_tinh IS NOT 'da-xoa'` : ''}`).map((r) => chuoi(b === 'nghia_vu' ? { ...r, cap_nhat: 0 } : r)).sort()]));   // sổ: giờ tính lại thì đổi, bài đã xoá còn dòng "đã xoá" như mọi Hoàn tác
  const lechDoc = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => { let i = 0; while (a[k][i] === b[k]?.[i]) i++; return `${k}: …${a[k].slice(Math.max(0, i - 80), i + 60)} → …${b[k]?.slice(Math.max(0, i - 20), i + 60)}`; });
  const khacHet = (a: Map<string, string[]>, b: Map<string, string[]>) => [...a].filter(([k, v]) => chuoi(v) !== chuoi(b.get(k))).map(([k, v]) => { const x = new Set(b.get(k)), y = new Set(v); return `${k}: −${v.filter((r) => !x.has(r)).slice(0, 2)} +${b.get(k)!.filter((r) => !y.has(r)).slice(0, 2)}`; });
  const ctNay = (code: string) => sysconfig.listProgrammes(P.admin).find((r: any) => r.code === code);
  const luuTu = (code: string, them: Record<string, unknown>) => { const r = ctNay(code); const moc = (k: string) => r.checkpoints.find((c: any) => c.kind === k)?.studyWeek ?? null;
    const kq = sysconfig.saveProgramme(P.admin, { code, name: r.name, weeks: r.weeks, progressWeek: moc('progress'), finalWeek: moc('final'), nguongDat: r.nguongDat, status: r.status, skills: r.skills, lapMoiTuan: r.lapMoiTuan, ...them }); xoaNho(); clearScoringModeCache(); return kq; };
  const lopNay = (id: number) => one('SELECT so_tuan, tuan_giua_khoa g, tuan_cuoi_khoa c, nguong_dat ng, moc_lap lap, bai_test b FROM classes WHERE id = ?', id);
  const baiNay = (code = 'TOAN2') => ctNay(code).bai.map((b: any) => `${b.so ?? b.k} ${b.ten} ${b.tuan}`);
  const theoTuan = (hv: number) => luotCua(hv).map((a) => `${a.kind === 'checkpoint' ? a.so : a.kind}${a.status === 'cancelled' ? '✕' : ''}@${(Date.parse(a.tuan) - Date.parse(T2)) / 604_800_000}`).sort();

  check('50b-4 · "Lớp mở sau": FOU, BE đổi số tuần, tuần Test, Đạt từ → mọi đường đọc của lớp cũ khác 0 byte (kể cả lớp chưa có bản chụp)', thu(() => {
    conn.prepare('UPDATE classes SET so_tuan = NULL, tuan_giua_khoa = NULL, tuan_cuoi_khoa = NULL WHERE id = ?').run(classId('MB FOU 14')); xoaNho();
    const LOP = ['MB FOU 12', 'MB FOU 14', 'MB BE 08'].map((c) => classId(c) as number), doc = () => { const ra: Record<string, string> = {}; for (const l of LOP) for (const [k, v] of Object.entries(docLop(l))) ra[`${l} ${k}`] = chuoi(v).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '').replace(/"tong":(null|8),"tu"/g, ''); return ra; };   // hành trình đọc thẳng `so_tuan`: lớp chưa có bản chụp trước đây để trống tổng số tuần
    const truoc = doc(), t = chupHet();
    luuTu('FOU', { weeks: 14, progressWeek: 6, finalWeek: 13, nguongDat: 85 });
    const r = luuTu('BE', { weeks: 14, bai: [{ ten: 'Mở đầu', tuan: 2 }, { k: 'progress', ten: 'Giữa kỳ', tuan: 7 }, { k: 'final', ten: 'Cuối kỳ', tuan: 14 }], apCho: 'sau' });
    bang([r.ok, typeof r.dao, r.lop], [true, 'number', undefined], 'trả về');
    bang(baiNay('BE'), ['510 Mở đầu 2', 'progress Giữa kỳ 7', 'final Cuối kỳ 14'], 'bài đứng trước Progress lấy số 510');
    bang(lechDoc(truoc, doc()), [], 'đường đọc đổi');
    bang([...chupHet()].filter(([k, v]) => chuoi(v) !== chuoi(t.get(k))).map(([k]) => k), ['classes', 'programme_checkpoints', 'programmes'], 'bảng có dòng đổi (classes: chụp lớp chưa có)');
    bang(lopNay(classId('MB FOU 12')).so_tuan !== 14, true, 'lớp cũ giữ số tuần');
    const moiMo = taoLop('BE', '95', 1, ctNay('BE').skills), hv = themHv(moiMo, 'Thử Lớp mới');
    bang([lopNay(moiMo).so_tuan, gon(hv)], [14, [`510@${W(1)}`, `progress@${W(6)}`, `final@${W(13)}`]], 'lớp mở sau theo bản mới');
  }));

  check('50b-4 · "Cả lớp đang chạy": dời, thêm, bỏ, đổi tên bài, Đạt từ; bài đã qua tuần, bài có điểm, bài Head sửa tay giữ nguyên; Hoàn tác về đúng từng dòng', thu(() => {
    luuCt({ taoMoi: true });
    const moi = taoLop('TOAN2', '91', 1, MON2), giua = taoLop('TOAN2', '92', 6, MON2), diem = taoLop('TOAN2', '93', 7, MON2), xong = taoLop('TOAN2', '94', 1, MON2);
    const a = themHv(moi, 'Thử Một'), tay = themHv(moi, 'Thử Tay'), b = themHv(giua, 'Thử Hai'), c = themHv(diem, 'Thử Ba'), e = themHv(xong, 'Thử Bốn');
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(xong);
    const id = (hv: number, so: number | null) => luotCua(hv).find((x) => (so ? x.so === so && x.kind === 'checkpoint' : x.kind === 'final')).id;
    /* Lớp 92: Unit 1 đã qua tuần, chưa ai chấm. Lớp 93: Unit 2 có điểm. Lớp 91: Unit 2 của một HV Head đã xếp tay. */
    const choCham = keHoach.xepMoiThuong(P.mbManager, { classId: giua, studentId: b, kind: 'cp1010', tuan: deu(-2), force: true }).id; xoaNho();
    cham(id(c, 1020), { 'm:Toán': [8, 10], 'm:Lý': [8, 10] });
    keHoach.luuDot(P.mbManager, { attemptId: id(tay, 1020), kyNang: MON2.map((skill) => ({ skill, periodId: TUAN(8) })) }); xoaNho();
    const t0 = chupHet(), eTruoc = theoTuan(e);
    const BAI = [{ k: 'checkpoint', so: 1010, ten: 'Unit 1 mới', tuan: 5 }, { ten: 'Unit 1b', tuan: 6 }, { ten: 'Ôn', tuan: 9 }, { k: 'final', ten: 'Cuối kỳ', tuan: 13 }];
    const r = luuCt({ weeks: 13, bai: BAI, nguongDat: 60, apCho: 'chay', o: 'moc' });
    bang([r.lop, typeof r.dao], [3, 'number'], 'ba lớp đang chạy');
    bang(baiNay(), ['1010 Unit 1 mới 5', '1015 Unit 1b 6', '1025 Ôn 9', 'final Cuối kỳ 13'].map((x, i) => (i === 1 || i === 2 ? x.replace(/^\d+/, String(ctNay('TOAN2').bai[i].so)) : x)), 'bài của chương trình');
    const [s1, s2] = [ctNay('TOAN2').bai[1].so, ctNay('TOAN2').bai[2].so]; assert(s1 > 1010 && s2 > s1 && ![s1, s2].includes(1020), `số bài mới ${s1}, ${s2}`);
    bang(theoTuan(a), [`1010@4`, `1020✕@7`, `${s1}@5`, `${s2}@8`, 'final@12'].sort(), 'lớp tuần 1: dời, thêm, huỷ');
    bang(theoTuan(tay), [`1010@4`, `1020✕@8`, `${s1}@5`, `${s2}@8`, 'final@12'].sort(), 'HV có bài Head xếp tay: bài bị bỏ thì huỷ');
    bang(theoTuan(b), [`1010@-2`, `1020✕@2`, `${s1}@0`, `${s2}@3`, 'final@7'].sort(), 'lớp tuần 6: Unit 1 đã qua giữ tuần');
    bang(theoTuan(c), [`1020@0`, `${s2}@2`, 'final@6'].sort(), 'lớp tuần 7: Unit 2 có điểm giữ, Unit 1b đã qua thì không thêm');
    bang(theoTuan(e), eTruoc, 'lớp đã kết thúc không đổi'); assert(lopNay(xong).so_tuan === 12, 'lớp đã kết thúc giữ bản chụp');
    bang([moi, giua, diem].map((l) => [lopNay(l).so_tuan, lopNay(l).c, lopNay(l).ng]), [[13, 13, 0.6], [13, 13, 0.6], [13, 13, 0.6]], 'bản chụp lớp');
    bang([regular.tenBaiLop(giua, 'checkpoint', 1010), regular.tenBaiLop(moi, 'checkpoint', 1020), regular.tenBaiLop(diem, 'checkpoint', 1020)], ['Unit 1 mới', 'Unit 2', 'Unit 2'], 'tên bài ở lớp');
    assert(keHoach.luoiThuong(P.mbManager, moi, TODAY).cot.map((x: any) => x.nhan).join() === 'Unit 1 mới,Unit 1b,Ôn,Cuối kỳ', 'cột Kế hoạch Test');
    /* Lưu lại lần hai: không dòng nào đổi, không có gì để Hoàn tác. */
    const t1 = chupHet(), l2 = luuCt({ weeks: 13, bai: ctNay('TOAN2').bai, nguongDat: 60, apCho: 'chay', o: 'moc' });
    bang(khacHet(t1, chupHet()), [], 'lưu lại'); bang([l2.dao, l2.lop], [undefined, 3], 'lưu lại: trả về');
    assert(/"ten":"Áp cho","cu":[^}]*"moi":"Cả 3 lớp đang chạy"/.test(chuoi(nhatKyQuanTri(P.admin, { muc: 'chuong-trinh' }))), 'nhật ký thiếu Áp cho');
    bang(apCt.hoanTacChuongTrinh(P.admin, r.dao), { ok: true, code: 'TOAN2' }, 'hoàn tác'); xoaNho(); clearScoringModeCache();
    bang(khacHet(t0, chupHet()), [], 'sau Hoàn tác');
    assert(/^409/.test(loiMa(() => apCt.hoanTacChuongTrinh(P.admin, r.dao))), 'hoàn tác lần hai');
    void choCham;
  }));

  check('50b-4 · mỗi hộp chỉ áp ô của nó: Đạt từ không kéo theo tuần Test; lần sau chọn "đang chạy" thì lớp cũ nhận bản đã lưu trước đó', thu(() => {
    luuCt({ taoMoi: true }); const [, U2B, CKB] = ctNay('TOAN2').bai, lop = taoLop('TOAN2', '91', 1, MON2), hv = themHv(lop, 'Thử Ô'), dau = theoTuan(hv);
    luuCt({ bai: [{ ten: 'Unit 1', tuan: 3 }, ...BAI2.slice(1)] }); bang(theoTuan(hv), dau, 'lớp mở sau: lịch giữ');
    luuCt({ bai: undefined, finalWeek: 12, nguongDat: 80, apCho: 'chay' }); bang([lopNay(lop).ng, theoTuan(hv)], [0.8, dau], 'chỉ Đạt từ');
    /* Bài một môn đã thi, chờ chấm: không dời, không huỷ. Điểm 18/25 (72 %) từ đạt thành chưa đạt, không thêm Case. */
    const sat = themHv(lop, 'Thử Đã thi'), idSat = luotCua(sat)[0].id; conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat' WHERE attempt_id = ? AND skill = 'm:Toán'`).run(idSat);
    luuCt({ bai: ctNay('TOAN2').bai, nguongDat: 80, apCho: 'chay', o: 'moc' }); bang([theoTuan(hv)[0], theoTuan(sat)[0]], ['1010@2', '1010@3'], 'nay mới dời; bài đã thi giữ tuần');
    luuCt({ bai: [U2B, CKB], nguongDat: 70, apCho: 'chay' }); bang([theoTuan(hv)[0], theoTuan(sat)[0]], ['1010✕@2', '1010@3'], 'bỏ bài: chưa thi thì huỷ, đã thi thì còn');
    assert(chuoi(diemTheoLuot.danhSachLuot(P.admin, lop, TODAY)).includes('Unit 1'), 'bài đã bỏ mà có người thi vẫn đọc được tên');
    const h3 = themHv(taoLop('TOAN2', '92', 8, MON2), 'Thử Đạt'), dem = () => one('SELECT (SELECT COUNT(*) FROM sos_cases) + (SELECT COUNT(*) FROM sos_coordination_actions) n').n; cham(luotCua(h3)[0].id, { 'm:Toán': [18, 25], 'm:Lý': [18, 25] });
    const truot = () => standing.standingFor([h3]).get(h3).failedSkills.length, d0 = dem(); assert(truot() === 0, '72 % đạt từ 70');
    luuCt({ bai: undefined, finalWeek: 12, nguongDat: 75, apCho: 'chay' }); bang([truot(), dem()], [2, d0], '72 % chưa đạt từ 75, Case giữ');
  }));

  check('50b-4 · FOU áp cho lớp đang chạy: Progress dời cùng đợt Báo cáo PH; tuần Head đặt riêng thắng; Case, Phối hợp không đổi; Hoàn tác đúng từng dòng', thu(() => {
    const mon = ctNay('FOU').skills, a = taoLop('FOU', '93', 1, mon), rieng = taoLop('FOU', '94', 1, mon), x = themHv(a, 'Thử Fou'), y = themHv(rieng, 'Thử Riêng');
    const g = lopNay(a).g, ck = lopNay(a).c;
    progress.setClassProgress(P.mbManager, rieng, { progressWeek: g + 1 }); xoaNho();
    conn.prepare(`INSERT INTO bao_cao_ph_han (class_id, ma, han, luc) VALUES (?, ?, ?, ?)`).run(a, `progress:${W(g - 1)}`, W(g), TODAY);
    const dem = () => ['sos_cases', 'sos_coordination_actions', 'case_interventions', 'tasks'].map((b) => one(`SELECT COUNT(*) n FROM ${b}`).n), d0 = dem(), t0 = chupHet();
    const r = luuTu('FOU', { progressWeek: g - 1, apCho: 'chay' });
    bang([gon(x), gon(y)], [[`progress@${W(g - 2)}`, `final@${W(ck - 1)}`], [`progress@${W(g)}`, `final@${W(ck - 1)}`]], 'lịch hai lớp');
    bang(all('SELECT ma, han FROM bao_cao_ph_han WHERE class_id = ?', a), [{ ma: `progress:${W(g - 2)}`, han: W(g - 1) }], 'hạn Báo cáo PH dời theo');
    bang(dem(), d0, 'số Case, Phối hợp, PA, việc');
    apCt.hoanTacChuongTrinh(P.admin, r.dao); xoaNho(); clearScoringModeCache(); bang(khacHet(t0, chupHet()), [], 'sau Hoàn tác');
  }));

  check('50b-5 · Hoàn tác bị chặn: đã nhập điểm bài vừa dời (điểm còn), HV mới vào lớp, người khác, quá 15 phút, không phải Quản trị', thu(() => {
    luuCt({ taoMoi: true }); const lop = taoLop('TOAN2', '91', 1, MON2), hv = themHv(lop, 'Thử Chặn');
    const doi = (tuan: number) => luuCt({ bai: [{ ten: 'Unit 1', tuan }, ...BAI2.slice(1)], apCho: 'chay' });
    const r = doi(3), hoan = (p: any = P.admin) => loiMa(() => apCt.hoanTacChuongTrinh(p, r.dao));
    assert(/^403/.test(hoan(P.mbManager)), 'Head'); conn.prepare('UPDATE ghi_dao SET nguoi = ? WHERE id = ?').run(P.mbManager.userId, r.dao); assert(/^403 Chỉ người vừa lưu/.test(hoan()), 'người khác');
    conn.prepare('UPDATE ghi_dao SET nguoi = ?, luc = ? WHERE id = ?').run(P.admin.userId, new Date(Date.now() - 16 * 60_000).toISOString(), r.dao); assert(/^409 Đã quá 15 phút/.test(hoan()), hoan());
    conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), r.dao);
    conn.exec('SAVEPOINT hv'); themHv(lop, 'Thử Vào sau'); assert(/^409 Không hoàn tác được/.test(hoan()), `HV mới: ${hoan()}`); conn.exec('ROLLBACK TO hv'); xoaNho();
    cham(luotCua(hv)[0].id, { 'm:Toán': [8, 10] });
    const t = chupHet(); assert(/^409 Không hoàn tác được/.test(hoan()), `có điểm: ${hoan()}`); bang(khacHet(t, chupHet()), [], 'không đảo một phần');
    bang(loiMa(() => apCt.hoanTacChuongTrinh(P.admin, 999999)), '404 Không còn bản ghi để hoàn tác.', 'không có bản ghi');
  }));

  check('50b-4 · chặn khi sửa: bỏ / đảo bài cuối, đảo thứ tự bài cũ, FOU thiếu Progress, đổi kiểu Mốc Test hay Môn kèm "đang chạy" → 400, không ghi gì', thu(() => {
    luuCt({ taoMoi: true }); themHv(taoLop('TOAN2', '91', 1, MON2), 'Thử Chặn hai'); const t = chupHet();
    const [U1, U2, CK] = ctNay('TOAN2').bai;
    for (const [ten, them, cau] of [
      ['bỏ bài cuối', { bai: [U1, U2] }, 'moc|Cần giữ bài cuối Cuối kỳ.'], ['bài cuối đứng trước', { bai: [U1, { ...CK, tuan: 7 }, U2] }, 'moc|Cuối kỳ phải ở sau mọi bài khác.'],
      ['đảo hai bài', { bai: [{ ...U1, tuan: 9 }, U2, CK] }, 'moc|Unit 1 phải ở trước Unit 2.'], ['kiểu mốc', { bai: undefined, weeks: null, lapMoiTuan: 4, apCho: 'chay' }, 'moc|Đổi kiểu Mốc Test chỉ áp cho lớp mở sau.'],
      ['môn', { skills: ['Toán'], apCho: 'chay' }, 'mon|Đổi Môn áp cho mọi lớp, lưu riêng với ô khác.'], ['apCho lạ', { apCho: 'x' }, '|Yêu cầu không hợp lệ'], ['số tuần ngắn hơn bài', { weeks: 10 }, 'moc|Tuần của bài Test phải nằm trong 1–10.'],
    ] as const) bang(loiCua(() => luuCt(them)), cau, ten);
    bang(loiCua(() => luuTu('FOU', { bai: [{ k: 'final', ten: 'Final Test', tuan: ctNay('FOU').weeks }] })).startsWith('moc|Chương trình này cần bài'), true, 'FOU thiếu Progress');
    bang(loiCua(() => luuTu('FOU', { weeks: null, lapMoiTuan: 4 })), 'moc|Chương trình có sẵn giữ kiểu Mốc Test.', 'FOU đổi kiểu');
    bang(khacHet(t, chupHet()), [], 'có ghi');
  }));

  check('50b-4 · đổi kiểu Mốc Test khi đã có lớp chỉ áp lớp mở sau: lớp cũ giữ bài, lớp mới lặp n tuần; Hoàn tác được; lặp n tuần đổi n và tên áp được cho lớp đang chạy', thu(() => {
    luuCt({ taoMoi: true }); const cu = taoLop('TOAN2', '91', 4, MON2), hv = themHv(cu, 'Thử Kiểu');
    const doc = () => Object.fromEntries(Object.entries(docLop(cu)).map(([k, v]) => [k, chuoi(v).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '')])), truoc = doc(), t0 = chupHet();
    const r = luuCt({ bai: undefined, weeks: null, lapMoiTuan: 4, tenLap: 'Unit Test' }); bang([lechDoc(truoc, doc()), gon(hv).length], [[], 3], 'lớp cũ');
    conn.exec('SAVEPOINT kieu'); apCt.hoanTacChuongTrinh(P.admin, r.dao); xoaNho(); bang(khacHet(t0, chupHet()), [], 'sau Hoàn tác'); conn.exec('ROLLBACK TO kieu'); xoaNho(); clearScoringModeCache();
    const lap = taoLop('TOAN2', '92', 1, MON2); bang([lopNay(lap).lap, regular.tenBaiLop(lap, 'checkpoint', 2)], [4, 'Unit Test 2'], 'lớp mở sau');
    luuTu('TOAN2', { weeks: null, lapMoiTuan: 5, tenLap: 'Quiz', apCho: 'chay' }); bang([lopNay(lap).lap, regular.tenBaiLop(lap, 'checkpoint', 2), lopNay(cu).lap, lechDoc(truoc, doc())], [5, 'Quiz 2', null, []], 'đổi n, tên');
    luuTu('TOAN2', { weeks: 10, lapMoiTuan: null, bai: [{ ten: 'Mới', tuan: 5 }, { ten: 'Cuối', tuan: 10 }] }); assert(ctNay('TOAN2').bai[0].so > 1020, `số bài không trùng bài của lớp cũ: ${chuoi(ctNay('TOAN2').bai)}`);
  }));
  check('50b-4 · lớp không có Test: Số tuần đổi được, áp cho lớp đang chạy và Hoàn tác', thu(() => {
    sysconfig.saveProgramme(P.admin, { code: 'TOAN', name: 'Toán tư duy', skills: ['Toán'], weeks: 10, lapMoiTuan: 0, status: 'active', taoMoi: true }); xoaNho();
    const lop = taoLop('TOAN', '91', 2, ['m:Toán']); luuTu('TOAN', { weeks: 12 }); assert(lopNay(lop).so_tuan === 10, 'lớp mở sau');
    const t0 = chupHet(), r = luuTu('TOAN', { weeks: 14, apCho: 'chay' }); bang([lopNay(lop).so_tuan, r.lop], [14, 1], 'đang chạy');
    apCt.hoanTacChuongTrinh(P.admin, r.dao); xoaNho(); bang(khacHet(t0, chupHet()), [], 'sau Hoàn tác');
  }));

  check('50b-PTA · hai người cùng mở bảng Chương trình: màn cũ lưu sau thì 409, bài người kia vừa thêm còn nguyên ở lớp', thu(() => {
    luuCt({ taoMoi: true }); const lop = taoLop('TOAN2', '91', 1, MON2), hv = themHv(lop, 'Thử Hai người'), cu = ctNay('TOAN2');
    assert(typeof cu.dau === 'string' && cu.dau.length > 8, 'bảng Chương trình không có dấu bản');
    const r = luuCt({ bai: [...cu.bai.slice(0, 2), { ten: 'Ôn', tuan: 10 }, cu.bai[2]], apCho: 'chay', dau: cu.dau }), t0 = chupHet(), co = theoTuan(hv);
    assert(co.length === 4 && r.dau === ctNay('TOAN2').dau && r.dau !== cu.dau, `dấu sau khi lưu: ${r.dau}`);
    for (const them of [{ apCho: 'chay', o: 'nguong', nguongDat: 80 }, { nguongDat: 80 }, { status: 'inactive' }]) bang(loiMa(() => luuCt({ bai: cu.bai, dau: cu.dau, ...them })), '409 Chương trình vừa được người khác sửa, tải lại rồi sửa tiếp.', chuoi(them));
    bang([khacHet(t0, chupHet()), theoTuan(hv)], [[], co], 'không ghi gì');
    luuCt({ bai: ctNay('TOAN2').bai, nguongDat: 80, apCho: 'chay', o: 'nguong', dau: r.dau }); bang([theoTuan(hv), lopNay(lop).ng], [co, 0.8], 'dấu đúng: chỉ Đạt từ đổi');
  }));
  check('50b-PTA · một lớp không có hai bài cùng tuần, không đảo thứ tự: bài phải giữ tuần cũ thì bài sau không dời lên trước nó, bài mới chen vào thì lớp đó không nhận', thu(() => {
    const lop0 = { id: 1, tuan0: W(-3), final_week_override: null, so_tuan: 16, tuan_giua_khoa: null, tuan_cuoi_khoa: 16, progress_week_override: null, moc_lap: null, nguong_dat: 0.7 } as any;
    const U = (so: number, tuan: number) => ({ k: 'checkpoint', so, ten: `U${so}`, tuan }), CK = (tuan: number) => ({ k: 'final', ten: 'CK', tuan });
    const tinh = (cu: any[], moi: any[], them: any = {}, coDiem: string[] = []) => { const cuoi = cu.at(-1).tuan, r = apCt.tinhLop({ ...lop0, tuan_cuoi_khoa: cuoi, bai_test: d.ghiBaiTest(cu), ...them }, { weeks: 16, lap: null, nguong: 0.7, bai: moi, tenLap: null }, new Set(['moc']), T2, new Set(coDiem));
      return [d.docBaiTest(r.sau.bai_test).bai.filter((b: any) => !b.bo && b.k === 'checkpoint').map((b: any) => `${b.so}@${b.tuan}`), r.sau.tuan_cuoi_khoa, r.doi.map((x: any) => x.b.so ?? x.b.k), r.them]; };
    /* Lớp ở tuần học 4. */
    bang(tinh([U(1010, 8), U(1020, 12), CK(16)], [U(1010, 3), U(1020, 8), CK(16)]), [['1010@8', '1020@12'], 16, [], []], 'U1 8→3 đã qua, U2 12→8 trùng tuần 8');
    bang(tinh([U(1010, 8), U(1020, 12), CK(16)], [U(1010, 3), U(1020, 7), CK(16)]), [['1010@8', '1020@12'], 16, [], []], 'U2 không vượt lên trước U1');
    bang(tinh([U(1010, 8), CK(16)], [U(1010, 3), U(1020, 8), U(1030, 10), CK(16)]), [['1010@8', '1030@10'], 16, [], ['checkpoint:1030']], 'bài mới trùng tuần bài giữ');
    bang(tinh([U(1010, 6), U(1020, 9), CK(16)], [U(1010, 8), U(1020, 12), CK(16)], { final_week_override: 11 }), [['1010@8', '1020@9'], 16, [1010], []], 'Head đặt Final tuần 11');
    bang(tinh([U(1010, 6), U(1020, 9), CK(16)], [U(1010, 10), U(1020, 12), CK(16)], { final_week_override: 11 }), [['1010@6', '1020@9'], 16, [], []], 'U2 giữ thì U1 không vượt qua');
    bang(tinh([{ k: 'progress', ten: 'GK', tuan: 5 }, U(1010, 8), CK(16)], [{ k: 'progress', ten: 'GK', tuan: 5 }, U(1010, 7), CK(16)], { tuan_giua_khoa: 5, progress_week_override: 7 }), [['1010@8'], 16, [], []], 'Head đặt Progress tuần 7');
    bang(tinh([U(1010, 6), CK(16)], [U(1010, 7), CK(12)]), [['1010@7'], 12, [1010, 'final'], []], 'không vướng thì dời đủ');
  }));
  check('50b-PTA · chỉ sửa Đạt từ thì số tuần của lớp đứng yên, kể cả lớp chưa có bản chụp; Fast Track không nhận "đang chạy"', thu(() => {
    const lop = classId('MB FOU 14') as number, r = ctNay('FOU'), g = r.checkpoints.find((c: any) => c.kind === 'progress').studyWeek, f = r.checkpoints.find((c: any) => c.kind === 'final').studyWeek;
    conn.prepare('UPDATE classes SET so_tuan = NULL, tuan_giua_khoa = NULL, tuan_cuoi_khoa = NULL WHERE id = ?').run(lop); xoaNho();
    luuTu('FOU', { nguongDat: 80, apCho: 'chay', o: 'nguong' });
    const l = lopNay(lop); bang([l.so_tuan, l.g, l.c, l.ng], [r.weeks, g, f, 0.8], 'lớp chưa có bản chụp');
    conn.prepare('UPDATE classes SET so_tuan = 20 WHERE id = ?').run(lop); xoaNho(); luuTu('FOU', { nguongDat: 75, apCho: 'chay', o: 'nguong' }); bang(lopNay(lop).so_tuan, 20, 'số tuần của lớp');
    const t = chupHet(), ft = ctNay('FT'); assert(/^400/.test(loiMa(() => sysconfig.saveProgramme(P.admin, { code: 'FT', name: ft.name, skills: ft.skills, status: ft.status, apCho: 'chay', o: 'so-tuan' }))), 'FT đang chạy'); bang(khacHet(t, chupHet()), [], 'FT có ghi');
  }));
  check('50b-PTA · Hoàn tác thêm bài: sổ nghĩa vụ không để lại dòng của bài đã xoá (số bài dùng lại, bài sau sẽ nhận nhầm hạn gốc)', thu(() => {
    luuCt({ taoMoi: true }); themHv(taoLop('TOAN2', '91', 1, MON2), 'Thử Sổ');
    const dem = () => one(`SELECT COUNT(*) n, SUM(khong_tinh IS 'da-xoa') xoa FROM nghia_vu WHERE loai = 'bai'`), t = dem();
    const r = luuCt({ bai: [...ctNay('TOAN2').bai.slice(0, 2), { ten: 'Ôn', tuan: 10 }, ctNay('TOAN2').bai[2]], apCho: 'chay' }); assert(dem().n > t.n, 'bài thêm có dòng sổ');
    apCt.hoanTacChuongTrinh(P.admin, r.dao); xoaNho(); bang(dem(), t, 'sổ sau Hoàn tác');
  }));

  const { moKhungGhiGop } = await import('./khungGhiGop.ts');
  const { TRAN_SUA_CT } = await import('./tocDoDuong.ts');
  const { createSession } = await import('../auth.ts');
  await checkAsync(`50b-4 · giao dịch gộp trên Turso: lưu và Hoàn tác ra đúng như từng câu, mất kết nối giữa chừng thì không bảng nào đổi; ≤ ${TRAN_SUA_CT.luotChay} và ${TRAN_SUA_CT.luotHoanTac} lượt mạng`, async () => {
    const r0 = ctNay('BE'), ai = createSession(P.admin.userId), k = await moKhungGhiGop(t, 'dot50b');
    const put = (tuan: number) => ({ ai, method: 'PUT', url: '/admin/programmes', body: { code: 'BE', name: r0.name, status: r0.status, skills: r0.skills, weeks: 12, nguongDat: 80, lapMoiTuan: null, apCho: 'chay',
      bai: [{ k: 'progress', ten: 'Giữa kỳ', tuan }, { ten: 'Unit 1', tuan: 3 }, { ten: 'Unit 3', tuan: 9 }, { k: 'final', ten: 'Cuối kỳ', tuan: 12 }] } });
    const hoan = (dao: number) => ({ ai, method: 'POST', url: '/admin/programmes/hoan-tac', body: { dao } });
    try {
      const luot: number[] = [];
      const { sai, ma } = await k.chayDoi(async (lam) => {
        const [a] = await lam(put(6)); const dao = JSON.parse(a.than).dao; if (process.env.PISA_VET) console.log(k.vet(a));
        const [b] = await lam(hoan(dao)); luot.push(a.luot, b.luot); if (process.env.PISA_VET) console.log(k.vet(b));
      });
      bang([sai, ma], [[], { 200: 2 }], 'so với từng câu'); console.log(`      (lưu ${luot[0]} lượt mạng, Hoàn tác ${luot[1]})`);
      const x = await k.matLuong(put(7)); bang(x.sai, [], 'mất kết nối khi lưu');
      const dao = (k.moi.tep.prepare('SELECT MAX(id) n FROM ghi_dao').get() as any).n, y = await k.matLuong(hoan(dao)); bang(y.sai, [], 'mất kết nối khi Hoàn tác');
      assert(x.hong > 3 && y.hong > 3, `số lần hỏng thật ${x.hong}, ${y.hong}`);
      assert(luot[0] <= TRAN_SUA_CT.luotChay && luot[1] <= TRAN_SUA_CT.luotHoanTac, `quá trần: ${luot}`);
    } finally { k.dong(); xoaNho(); clearScoringModeCache(); }
  });

  check('50b-R · đổi chương trình của lớp FOU ↔ TOAN2: bài đã có điểm giữ môn cũ, kết quả không đổi, không sinh nợ chấm', thu(() => {
    luuCt({ taoMoi: true });
    const FOU = all(`SELECT skill FROM programme_skills WHERE programme_code = 'FOU' ORDER BY seq`).map((r) => r.skill as string), xem = (hv: number) => { xoaNho(); clearScoringModeCache(); const s = standing.standingFor([hv]).get(hv); return [s.sosLevel, s.provisional, s.failedSkills.map((x: any) => x.skill), s.skills]; };
    const doi = (lop: number, programmeCode: string, so: string) => { voiXacNhan(() => thongTinLop.capNhatThongTinLop(P.admin, lop, { programmeCode, so })); xoaNho(); clearScoringModeCache(); };
    const f = taoLop('FOU', '94', 2, FOU), h1 = themHv(f, 'Thử Đổi một');
    cham(luotCua(h1)[0].id, Object.fromEntries(FOU.map((k, i) => [k, i ? [9, 10] : [5, 10]])) as any);
    const t1 = xem(h1); doi(f, 'TOAN2', '94'); bang(xem(h1), t1, 'FOU → TOAN2');
    const t = taoLop('TOAN2', '95', 4, MON2), h2 = themHv(t, 'Thử Đổi hai');
    cham(luotCua(h2)[0].id, { 'm:Toán': [5, 10], 'm:Lý': [9, 10] });
    const t2 = xem(h2); doi(t, 'FOU', '95'); bang(xem(h2), t2, 'TOAN2 → FOU');
  }));

  /* ---------------------------------------------------------------- 50b-8 · Công việc, Tổng quan, hồ sơ GV, Case, Duyệt đọc tên riêng của bài */
  const tongQuan: any = await import('../worklist/tongQuan.ts');
  const { tongQuanMt }: any = await import('../worklist/tongQuanMt.ts');
  const { gvTre }: any = await import('../worklist/gvTre.ts');
  const { viecTheoEmCuaLop, viecTiepTheoCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const viecDaXong: any = await import('../phanTich/viecDaXong.ts');
  const { rowsFor }: any = await import('../worklist/metrics.ts');
  const { hopChoDuyet }: any = await import('../duyet/yeuCau.ts');
  /** Chỉ các dòng nói về lớp / HV của ca kiểm (`dau`) trong một kết quả. */
  const cuaLop = (v: any, dau: RegExp): any => (Array.isArray(v) ? v.filter((x) => dau.test(chuoi(x) ?? '')).map((x) => cuaLop(x, dau)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) || x && typeof x === 'object' ? cuaLop(x, dau) : x])) : v);
  const TEN_CU = /Progress Test|Final Test|"(Progress|Final|Test)[" ]|Checkpoint \d/;
  /* Bỏ: gợi ý chung của nhóm việc (`groups`), "Báo cáo Progress / Final" là tên loại Báo cáo PH ([XM]). */
  const conTenCu = (dau: string, ds: Record<string, unknown>, loc: RegExp) => Object.entries(ds).flatMap(([k, v]) => { const s = (chuoi(cuaLop(v && 'groups' in (v as any) ? { ...(v as any), groups: null } : v, loc)) ?? '').replace(/Báo cáo (Progress|Final)( Test)?|"viec":"(Báo cáo PH|Theo dõi báo cáo)","dau":"(Progress|Final)"|"nhanDot":"(Progress|Final) · /g, '…'), m = TEN_CU.exec(s); return m ? [`${dau} · ${k}: …${s.slice(Math.max(0, m.index - 110), m.index + 60)}`] : []; });
  const docViec = (lop: number, hv: number): Record<string, unknown> => {
    const gv = loadPrincipal(GV1), vp = loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.role_id = (SELECT id FROM roles WHERE key = 'office_admin') AND ur.branch_id = ? AND ur.status = 'active' AND u.status = 'active' LIMIT 1`, MB).id), ra: Record<string, unknown> = {}, bai = all(`SELECT id FROM assessment_attempts WHERE class_id = ? AND status != 'cancelled'`, lop).map((r) => r.id), cs = all('SELECT id FROM sos_cases WHERE student_id = ?', hv).map((r) => r.id);
    const pa = all('SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.student_id = ?', hv).map((r) => r.id);
    for (const [k, fn] of Object.entries({
      'GV Công việc': () => mywork.myWork(gv, {}), 'Head Công việc': () => mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }), 'Admin Công việc': () => mywork.myWork(vp, { nguoi: 'tat-ca' }),
      'tên việc': () => ({ items: [...mywork.myWork(gv, {}).items, ...mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items].map((i: any) => ({ ...i, ten: d.tenViecDu(i) })) }),
      'việc theo HV': () => viecTheoEmCuaLop(P.mbManager, lop), 'việc tiếp': () => viecTiepTheoCuaLop(P.mbManager, lop),
      'đã xong': () => viecDaXong.daXongCua(gv, {}), 'vừa xong': () => viecDaXong.vuaXongCuaToi(gv),
      'lớp tôi dạy': () => tongQuan.lopToiDay(gv, { ct: 'thuong' }), 'Test sắp tới': () => tongQuan.testSapToiCuaGv(gv).filter((x: any) => x.classId === lop).map((x: any) => ({ ...x, lop })), 'PA đang chạy': () => tongQuan.sapToiCuaGv(gv),
      'Mock Test': () => tongQuanMt(vp, {}), 'GV trễ (Admin)': () => gvTre(vp, {}), 'GV trễ (Head)': () => gvTre(P.mbManager, { gv: GV1, ct: 'thuong' }),
      'dòng bài': () => rowsFor('dot-test', bai, undefined, P.mbManager), 'dòng ô điểm': () => rowsFor('bai', bai.flatMap((id) => all('SELECT skill FROM attempt_skills WHERE attempt_id = ?', id).map((s) => d.baiId(id, s.skill))), undefined, P.mbManager),
      'dòng Case': () => rowsFor('case', cs, undefined, P.mbManager), 'dòng PA': () => rowsFor('phuong-an', pa, undefined, P.mbManager),
      'Case': () => cases.listCases(P.admin, { studentId: hv }), 'một Case': () => cs.map((id: number) => cases.caseDetail(P.admin, id)), 'chờ duyệt': () => hopChoDuyet(P.mbManager, {}),
      'hồ sơ GV': () => hoSoGv.hoSoGiaoVien(P.mbManager, GV1), 'hồ sơ GV · việc': () => hoSoGv.oHoSoGv(P.mbManager, GV1, { cot: 'viec' }), 'hồ sơ GV · chưa nhập': () => hoSoGv.oHoSoGv(P.mbManager, GV1, { cot: 'chua-nhap' }),
      'Tổng quan': () => tongQuanV5.tongQuanV5(P.mbManager, { branchId: MB, ct: 'thuong' }), 'Hồ sơ HV': () => profile.studentProfile(P.admin, hv),
    } as Record<string, () => unknown>)) { xoaNho(); ra[k] = fn(); }
    return ra;
  };
  const LOP95 = /9[56]"|Thử /;
  check('50b-8 · TOAN2: bài kế tiếp ở "Lớp của tôi" đúng bài, đúng tuần; việc Chấm Test, quá hạn, hồ sơ GV ghi "Unit 1"', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 3, MON2), hv = themHv(lop, 'Thử Việc'), gv = loadPrincipal(GV1);
    conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(W(-4), lop); conn.prepare('UPDATE enrollments SET started_at = ? WHERE class_id = ?').run(W(-4), lop); xoaNho();
    const ke = () => { xoaNho(); return tongQuan.testSapToiCuaGv(gv).find((x: any) => x.classId === lop).testKeTiep; };
    bang(ke(), `Unit 1 · ${d.tuanLich(W(1), TODAY)}`, 'bài kế là Unit 1, không phải bài cuối');
    const l96 = taoLop('TOAN2', '96', 6, MON2);
    keHoach.xepMoiThuong(P.mbManager, { classId: l96, studentId: themHv(l96, 'Thử Trễ'), kind: 'cp1010', tuan: deu(-3), force: true }); xoaNho();   // Unit 1 thi ba tuần trước, chưa ai chấm
    conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(W(-6), l96); conn.prepare('UPDATE enrollments SET started_at = ? WHERE class_id = ?').run(W(-6), l96); xoaNho();
    const doc: any = docViec(lop, hv);
    bang(conTenCu('TOAN2', doc, LOP95), [], 'còn tên cũ');
    const viec = doc['tên việc'].items.filter((i: any) => i.group === 'score' && /9[56]$/.test(i.classCode));
    assert(viec.length && viec.every((i: any) => i.ten.dau === 'Unit 1'), `tên việc Chấm Test: ${chuoi(viec.map((i: any) => i.ten))}`);
    for (const k of ['GV Công việc', 'GV trễ (Head)', 'dòng bài', 'dòng ô điểm']) assert(/Unit 1/.test(chuoi(cuaLop(doc[k], LOP95))), `${k}: không có Unit 1`);
  }));
  const thieuDiem: any = await import('../cham/thieuDiem.ts');
  check('50b-PTA · Thiếu điểm (trang Test, Hồ sơ Lớp) ghi "Unit 1"; HV trượt bài giữa, bài cuối: việc nào sinh ra, có qua bước chọn SOS không', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '96', 6, MON2), hv = themHv(lop, 'Thử Thiếu'), gv = loadPrincipal(GV1);
    conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(W(-6), lop); conn.prepare('UPDATE enrollments SET started_at = ? WHERE class_id = ?').run(W(-6), lop); xoaNho();
    const u1 = keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv, kind: 'cp1010', tuan: deu(-3), force: true }).id; xoaNho();
    const ds: any[] = (thieuDiem.thieuDiem(P.mbManager, { classId: lop }).ds as any[]).filter((x) => x.classId === lop);
    assert(ds.length && ds.every((x) => x.dot === 'Unit 1' && x.hv.every((h: any) => !h.dot || h.dot === 'Unit 1')), `thiếu điểm: ${chuoi(ds)}`);
    cham(u1, { 'm:Toán': [2, 10], 'm:Lý': [9, 10] }); cham(luotCua(hv).find((a) => a.kind === 'final').id, { 'm:Toán': [2, 10], 'm:Lý': [3, 10] });
    const kq = all('SELECT x.kind, x.status, a.kind bai FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.student_id = ? ORDER BY x.id', hv), cs = all('SELECT chon_sos, sos_level FROM sos_cases WHERE student_id = ?', hv);
    console.log('      (sinh ra:', chuoi(kq), chuoi(cs), chuoi(all('SELECT nhan FROM viec_bao_ph WHERE student_id = ?', hv)), ')');
    assert(!kq.some((x) => x.kind === 'chon_buoc_sos') && cs.every((x) => x.chon_sos == null), 'lớp thường không có bước chọn SOS');
    bang(conTenCu('trượt bài cuối', docViec(lop, hv), LOP95), [], 'còn tên cũ');
    const BON = ['listening', 'speaking', 'reading', 'writing'], be = taoLop('BE', '95', 9, BON); conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(chuoi({ bai: [{ k: 'progress', ten: 'Giữa kỳ' }, { k: 'final', ten: 'Cuối kỳ' }] }), be); xoaNho();
    const h2 = themHv(be, 'Thử Cuối'); cham(luotCua(h2).find((a) => a.kind === 'final').id, { listening: [5, 25], speaking: [5, 25], reading: [5, 25], writing: [20, 25] });
    const k2 = all('SELECT x.kind, x.status FROM sos_coordination_actions x WHERE x.student_id = ? ORDER BY x.id', h2); console.log('      (BE sinh ra:', chuoi(k2), chuoi(all('SELECT chon_sos FROM sos_cases WHERE student_id = ?', h2)), chuoi(all('SELECT nhan, trang_thai FROM viec_bao_ph WHERE student_id = ?', h2)), ')');
    assert(!k2.some((x) => x.kind === 'chon_buoc_sos'), 'BE có bước chọn'); bang(conTenCu('BE', docViec(be, h2), LOP95), [], 'BE còn tên cũ');
  }));
  const lenh: any = await import('../classes/lenhChuyen.ts');
  check('50b-PTA · Bổ trợ miễn phí sau bài cuối "Cuối kỳ": chuông, tên Case, Hành trình ghi "Cuối kỳ", có bản tiếng Anh', thu(() => {
    const BON = ['listening', 'speaking', 'reading', 'writing'], lop = taoLop('FOU', '95', 8, BON), dich = taoLop('BE', '96', 1, BON);
    conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(chuoi({ bai: [{ k: 'progress', ten: 'Giữa kỳ' }, { k: 'final', ten: 'Cuối kỳ' }] }), lop); conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(W(-9), lop); xoaNho();
    const hv = themHv(lop, 'Thử Bổ trợ'), n0 = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n;
    lenh.raLenh(P.mbManager, { lopNguonId: lop, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: hv, huong: 'len_lop', toClassId: dich, tuan: W(1) }] }); xoaNho();
    cham(luotCua(hv).find((a) => a.kind === 'final').id, { listening: [18, 25], reading: [18, 25], writing: [10, 25], speaking: [9, 25] });
    const chu = [...all(`SELECT title || ' | ' || COALESCE(body, '') x FROM notifications WHERE id > ? AND kind = 'bo_tro_mien_phi'`, n0), ...all('SELECT title x FROM sos_cases WHERE student_id = ?', hv), ...all(`SELECT detail x FROM journey_events WHERE student_id = ? AND title LIKE '%bổ trợ miễn phí%'`, hv), ...all(`SELECT title x FROM journey_events WHERE student_id = ? AND title LIKE '%bổ trợ miễn phí%'`, hv)].map((r) => r.x).filter(Boolean);
    assert(chu.length >= 4, `quá ít chữ để soi: ${chuoi(chu)}`);
    bang(chu.filter((x) => /Final Test/.test(x) || !x.includes('Cuối kỳ')), [], 'chữ chưa đọc tên bài');
    for (const x of ['Cuối kỳ 55% — bổ trợ miễn phí 4 buổi · Mini Test hạn 1/2/26', 'Cuối kỳ 55% — bạn ghi kết quả từng kỳ và Mini Test (hạn 1/2/26).', 'Cuối kỳ 55% — Mini Test hạn 1/2/26.', 'Cuối kỳ 55% — bổ trợ miễn phí']) assert(!/bổ trợ|bạn ghi|hạn/.test(dichMau('en', x) ?? x), `chưa có tiếng Anh: ${x} → ${dichMau('en', x)}`);
  }));
  check('50b-8 · FOU đặt tên "Giữa kỳ": Case, PA, việc, dòng họp, Duyệt, hồ sơ HV đều ghi "Giữa kỳ"', thu(() => {
    const BON = ['listening', 'speaking', 'reading', 'writing'], lop = taoLop('FOU', '95', 4, BON);
    conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(chuoi({ bai: [{ k: 'progress', ten: 'Giữa kỳ' }, { k: 'final', ten: 'Cuối kỳ' }] }), lop); xoaNho();
    const hv = themHv(lop, 'Thử Case');
    cham(luotCua(hv).find((v) => v.kind === 'progress').id, { listening: [5, 25], speaking: [5, 25], reading: [5, 25], writing: [20, 25] });
    assert(all('SELECT id FROM sos_cases WHERE student_id = ?', hv).length === 3, 'ba Case');
    const doc: any = docViec(lop, hv);
    bang(conTenCu('FOU', doc, LOP95), [], 'còn tên cũ');
    const viec = doc['tên việc'].items.filter((i: any) => i.studentName === 'Thử Case' && i.caseId);
    assert(viec.length && viec.every((i: any) => i.ten.dau === 'Giữa kỳ'), `tên việc Case: ${chuoi(viec.map((i: any) => i.ten))}`);
  }));
  check('50b-8 · chip lớp ở Hồ sơ Lớp, Danh sách học sinh: "Unit 1 tuần này", không "Progress Test tuần này"', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 4, MON2); themHv(lop, 'Thử Chip');
    const s: any = classes.classOverview(P.mbManager, lop).summary, { rows } = classes.listClassSummaries(P.mbManager, { classId: lop }) as any;
    for (const x of [s, rows[0]]) assert(d.badgeLop({ ...x, vai: 'ql', missingSkills: [], thieuLop: [] }).hien.some((b: any) => b.nhan === 'Unit 1 tuần này'), `chip: ${chuoi(d.badgeLop({ ...x, vai: 'ql', missingSkills: [], thieuLop: [] }))}`);
    for (const f of ['classes/DauTrangLop.tsx', 'students/StudentsPage.tsx']) { const m = fs.readFileSync(`web/src/modules/${f}`, 'utf8'), i = m.indexOf('badgeLop({'); assert(/phaseLabel:/.test(m.slice(i, i + 900)), `${f} chưa truyền phaseLabel`); }
    bang([dichMau('en', 'Unit 1 tuần này'), dichMau('en', 'Tuần sau có Unit 1')], ['Unit 1 this week', 'Unit 1 next week'], 'tiếng Anh');
  }));
  check('50b-8 · đổi chương trình lớp TOAN2 → FOU → TOAN2: bài cũ vẫn đúng tên, bài chưa điểm còn cột ở Kế hoạch Test; đổi về thì như trước', thu(() => {
    luuCt({ taoMoi: true });
    const doi = (programmeCode: string) => { voiXacNhan(() => thongTinLop.capNhatThongTinLop(P.admin, lop, { programmeCode, so: '95' })); xoaNho(); clearScoringModeCache(); };
    const lop = taoLop('TOAN2', '95', 4, MON2), hv = themHv(lop, 'Thử Đổi ba'), [u1] = luotCua(hv), cot = () => { xoaNho(); return keHoach.luoiThuong(P.mbManager, lop, TODAY).cot.map((c: any) => [c.nhan, ...(c.bo ? ['bỏ'] : [])]); };
    cham(u1.id, { 'm:Toán': [5, 10], 'm:Lý': [9, 10] });
    const truoc = one('SELECT bai_test b FROM classes WHERE id = ?', lop).b, cot0 = cot();
    doi('FOU');
    bang(cot(), [['Progress Test'], ['Final Test'], ['Unit 1', 'bỏ'], ['Unit 2', 'bỏ']], 'cột sau khi sang FOU');
    const luoi = keHoach.luoiThuong(P.mbManager, lop, TODAY).hang[0].dot; assert(luoi.cp1020.attemptId && luoi.cp1020.kn['m:Toán'], `Unit 2 còn lịch từng môn: ${chuoi(luoi.cp1020)}`);
    bang(regular.tenBaiLop(lop, 'checkpoint', 1010), 'Unit 1', 'tên bài cũ');
    assert(/Unit 1/.test(chuoi(profile.studentProfile(P.admin, hv))), 'hồ sơ HV còn Unit 1');
    doi('TOAN2'); bang([d.docBaiTest(one('SELECT bai_test b FROM classes WHERE id = ?', lop).b).bai.filter((b: any) => !b.bo), cot()], [d.docBaiTest(truoc).bai, cot0], 'đổi về');
    const fou = taoLop('FOU', '96', 2, ['listening', 'speaking', 'reading', 'writing']); voiXacNhan(() => thongTinLop.capNhatThongTinLop(P.admin, fou, { programmeCode: 'BE', so: '96' }));
    bang(one('SELECT bai_test b FROM classes WHERE id = ?', fou).b, null, 'FOU → BE không ghi gì thêm');
  }));

  const { lichSu }: any = await import('../platform/lichSu.ts');
  check('50b-R · Lịch sử lớp ghi đúng tên bài vừa dời; bản chụp có phần tử hỏng không làm sập màn', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 4, MON2); themHv(lop, 'Thử Lịch sử');
    progress.setClassProgress(P.mbManager, lop, { startPeriodId: TUAN(-2) }); xoaNho();
    const ls = chuoi(lichSu(P.admin, { loai: 'lop', id: lop }));
    for (const ten of ['Unit 1', 'Unit 2', 'Cuối kỳ']) assert(ls.includes(`"Bài ${ten} chưa làm"`), `thiếu ${ten}: ${(ls.match(/"Bài [^"]*chưa làm"/g) ?? []).join()}`);
    assert(!/Bài (Progress|Final) Test chưa làm/.test(ls), 'còn tên cũ');
    bang(d.docBaiTest('{"bai":[null,3,{"k":"final","ten":"Cuối kỳ"}]}').bai, [{ k: 'final', ten: 'Cuối kỳ' }], 'phần tử hỏng');
  }));

  check('50b-R · phiếu Bàn giao: cột Kết quả ghi tên bài cuối của lớp', thu(() => {
    luuCt({ taoMoi: true });
    const lop = taoLop('TOAN2', '95', 12, MON2), hv = themHv(lop, 'Thử Bàn giao');
    cham(luotCua(hv)[0].id, { 'm:Toán': [8, 10], 'm:Lý': [8, 10] });
    const giu = new Map(); cuoiKhoa.chuCuoiKhoaLo(lop, [hv], giu);
    bang(giu.get(hv)?.luot, 'Cuối kỳ', 'tên bài');
  }));

  check('50b-7 · migrate: thiếu cột → thêm hai cột trống, không ghi dòng nào; lần hai không làm gì', thu(() => {
    const bangDem = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).map((r) => r.name as string);
    const dem = () => bangDem.map((b) => one(`SELECT COUNT(*) n FROM "${b}"`).n);
    const cot = () => ['programmes', 'classes'].map((b) => all(`SELECT name FROM pragma_table_info('${b}')`).some((r) => r.name === 'bai_test'));
    bang(cot(), [true, true], 'schema.sql');
    const truoc = dem(); for (const b of ['programmes', 'classes']) conn.exec(`ALTER TABLE ${b} DROP COLUMN bai_test`);
    const a: string[] = [], b: string[] = [];
    migratePrDot50b(conn, a); bang(cot(), [true, true], 'lần một'); assert(a.length === 1, `lần một báo ${a}`);
    migratePrDot50b(conn, b); assert(!b.length, `lần hai ${b}`);
    bang(dem(), truoc, 'số dòng mọi bảng');
    assert(!one('SELECT 1 x FROM programmes WHERE bai_test IS NOT NULL') && !one('SELECT 1 x FROM classes WHERE bai_test IS NOT NULL'), 'có ghi dòng');
  }));
}
