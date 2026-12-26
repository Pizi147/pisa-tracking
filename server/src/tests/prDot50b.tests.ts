/**
 * Đợt 50b (N505, N507, N510): chương trình có Test được đặt môn và bài tên tuỳ ý. Mỗi ca trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot50bTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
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
