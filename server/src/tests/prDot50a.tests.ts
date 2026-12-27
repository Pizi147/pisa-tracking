/**
 * Đợt 50a (N505, N507): chương trình không có Test, môn tự đặt — phần máy chủ. Mỗi ca trong giao dịch cuộn lại.
 */
import { duongNguyen } from '../platform/duongNetlify.ts';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot50aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const classes: any = await import('../classes/classes.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const diemTheoLuot: any = await import('../cham/diemTheoLuot.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const profile: any = await import('../students/profile.ts');
  const regular: any = await import('../normal/regular.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { clearScoringModeCache }: any = await import('../fasttrack/skillSchedule.ts');
  const cauHinh: any = await import('../platform/cauHinh.ts');
  const standing: any = await import('../students/standing.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
  const { diemTuStanding }: any = await import('../worklist/diemDong.ts');
  const sysconfig: any = await import('../platform/sysconfig.ts');
  const intake: any = await import('../classes/intake.ts');
  const nhatKy: any = await import('../platform/nhatKyQuanTri.ts');
  const week: any = await import('../platform/week.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  console.log('\nĐỢT 50a — chương trình không có Test, môn tự đặt');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); clearScoringModeCache(); } };

  const loi = (fn: () => unknown): any => { try { fn(); } catch (e: any) { return e; } return null; };
  const bang = (a: unknown, b: unknown, m: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const T2 = week.mondayOf(TODAY) as string;
  /** Chương trình thử: không Test, môn Toán (tự đặt) + Listening, liên tục. */
  const TOAN = { code: 'TOAN', name: 'Toán tư duy', skills: ['Toán', 'listening'], weeks: null, lapMoiTuan: 0, status: 'active', taoMoi: true };
  const ct = (code: string) => sysconfig.listProgrammes(P.admin).find((r: any) => r.code === code);
  const taoCt = (x: Record<string, unknown> = {}) => { sysconfig.saveProgramme(P.admin, { ...TOAN, ...x }); xoaNho(); return ct((x.code as string) ?? 'TOAN'); };
  /** Lớp của chương trình `code`, khai giảng `tuan` tuần trước (mặc định 2). */
  const taoLop = (code = 'TOAN', so = '01', tuan = 2, slots: unknown[] = []) => {
    const r = intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: code, so, startPeriodId: week.ensurePeriod(addDays(T2, -7 * tuan)).id, slots });
    xoaNho(); return r as { id: number; code: string };
  };
  const themHv = (lop: number, ten: string): number => {
    const r = intake.commitIntake(P.admin, { classId: lop, taoViec: false, rows: [{ fullName: ten, startWeek: T2, email: emailThu(), dob: '2012-01-01' }] });
    assert(r.added === 1, `thêm ${ten}: ${JSON.stringify(r.failed)}`);
    xoaNho(); return r.studentIds[0];
  };

  /* ---------------------------------------------------------------- 50a-0 · mốc so
   * `PISA_MOC_50A0=<tệp>`: tệp chưa có → ghi bản chuẩn (chạy ở mã TRƯỚC khi sửa); có rồi → so từng byte. Không đặt biến: chỉ soi lớp cũ không
   * dính chữ của lớp không có Test. Trường mới `khongCoTest` được bỏ khi so. */
  check('50a-0 · lớp cũ (BE, PET, FOU, FT) đọc ra khác 0 byte so với trước Đợt 50a', () => {
    const doc = (): Record<string, unknown> => {
      const ra: Record<string, unknown> = {};
      for (const code of ['MB BE 08', 'MB PET 01', 'MB FOU 12', 'MB FT 101']) {
        const id = classId(code);
        ra[`${code} overview`] = classes.classOverview(P.admin, id);
        ra[`${code} roster`] = classes.classRoster(P.admin, id);
        ra[`${code} lưới`] = code === 'MB FT 101' ? keHoach.luoiFT(P.mbManager, id, TODAY) : keHoach.luoiThuong(P.mbManager, id, TODAY);
        const ds = diemTheoLuot.danhSachLuot(P.admin, id, TODAY);
        ra[`${code} lượt`] = ds;
        for (const l of ds.luot) ra[`${code} bảng ${l.ma}`] = diemTheoLuot.bangTheoLuot(P.admin, id, l.ma, TODAY);
        const sid = one(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1`, id)?.id;   // MB PET 01 của bộ thử chưa có HV
        if (sid) ra[`${code} hồ sơ`] = profile.studentProfile(P.admin, sid);
      }
      for (const [ten, p] of [['Head', P.mbManager], ['Admin', P.admin]] as const) ra[`/my-work ${ten}`] = mywork.myWork(p, { nguoi: 'tat-ca' });
      return ra;
    };
    xoaNho();
    const moi = Object.fromEntries(Object.entries(doc()).map(([k, v]) => [k, JSON.stringify(v, (kk, vv) => (kk === 'khongCoTest' ? undefined : vv))
      .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '<giờ>')]));
    for (const [k, v] of Object.entries(moi)) assert(!/chi-diem|Test mới/.test(v), `${k}: dính chữ của lớp không có Test`);
    const tep = process.env.PISA_MOC_50A0;
    if (!tep) return;
    if (!fs.existsSync(tep)) { fs.writeFileSync(tep, JSON.stringify(moi)); console.log(`    (đã ghi mốc 50a-0: ${Object.keys(moi).length} phần)`); return; }
    const cu = JSON.parse(fs.readFileSync(tep, 'utf8')) as Record<string, string>;
    const lech = [...new Set([...Object.keys(cu), ...Object.keys(moi)])].filter((k) => cu[k] !== moi[k]);
    assert(!lech.length, lech.map((k) => {
      const [a, b] = [cu[k] ?? '', moi[k] ?? '']; let i = 0; while (i < a.length && a[i] === b[i]) i++;
      return `${k}: …${a.slice(Math.max(0, i - 40), i + 60)} → …${b.slice(Math.max(0, i - 40), i + 60)}`;
    }).join('\n      '));
  });

  /* ---------------------------------------------------------------- 50a-1 · hàm chung */
  check('50a-1 · Đạt từ 0 = chỉ có điểm: không đạt / chưa đạt, không SOS; môn tự đặt đọc đúng tên; 0 môn = không chia môn', () => {
    bang(d.ratioResult(18, 25, 0), { outcome: 'chi-diem', ratio: 0.72 }, 'ngưỡng 0');
    bang(d.ratioResult(0, 25, 0), { outcome: 'chi-diem', ratio: 0 }, 'ngưỡng 0, 0 điểm');
    assert(d.ratioResult(18, 25, 0.7).outcome === 'pass' && d.ratioResult(null, 25, 0).outcome === 'missing', 'ngưỡng 70 % / thiếu điểm');
    assert(d.khongCoTest({ moc_lap: 0 }) && !d.khongCoTest({ moc_lap: null }) && !d.khongCoTest({ moc_lap: 6 }) && !d.khongCoTest(null), 'khongCoTest');
    assert(d.laLienTuc({ moc_lap: 0 }), 'không Test vẫn tắt Final / Target như lớp liên tục');
    assert(d.tenMon('TOAN', 'm:Toán') === 'Toán' && d.tenMonNgan('TOAN', 'm:Toán') === 'Toán' && d.laMonRieng('m:Toán') && !d.laMonRieng('listening'), 'tên môn');
    assert(d.khongChiaMon('PREFOU') && d.khongChiaMon('TOAN', ['tong_hop']) && !d.khongChiaMon('TOAN', ['m:Toán']) && !d.khongChiaMon('FOU') && !d.khongChiaMon(null), 'khongChiaMon');
    const r = regular.evaluateRegular(['m:Toán', 'listening'], [{ skill: 'm:Toán', raw_score: 5, raw_total: 25 }, { skill: 'listening', raw_score: 15, raw_total: 25 }], 'TOAN', 0);
    assert(r.complete && r.failedCount === null && r.sosLevel === null && r.tyLeTong === 0.4 && r.skills[0].label === 'Toán', JSON.stringify(r));
    const cu = regular.evaluateRegular(['listening'], [{ skill: 'listening', raw_score: 5, raw_total: 25 }], 'BE', 0.7);
    assert(cu.failedCount === 1 && cu.sosLevel === 1, 'lớp thường 70 % đổi');
  });

  /* ---------------------------------------------------------------- 50a-2 · Đạt từ 0 không rơi về 70 % */
  check('50a-2 · lớp Đạt từ 0, HV 5/25 → không SOS, Case, Phối hợp, không chữ "Chưa đạt"; ngưỡng lớp thường vẫn theo chương trình có Test', thu(() => {
    const BE = classId('BC ELE 01');
    const a = one(`SELECT a.id, a.student_id sid FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      WHERE a.class_id = ? AND a.kind = 'progress' AND a.status != 'cancelled' AND NOT EXISTS (SELECT 1 FROM sos_cases c WHERE c.student_id = a.student_id) ORDER BY a.id LIMIT 1`, BE);
    assert(a, 'bộ thử thiếu Progress của BC ELE 01 chưa có Case');
    conn.prepare('UPDATE classes SET nguong_dat = 0 WHERE id = ?').run(BE);
    xoaNho(); clearScoringModeCache();
    assert(regular.nguongDatLop(BE) === 0, `ngưỡng lớp ${regular.nguongDatLop(BE)}`);
    const dem = () => JSON.stringify(['sos_cases', 'case_signals', 'sos_coordination_actions'].map((b) => one(`SELECT COUNT(*) n FROM ${b}`).n));
    const truoc = dem();
    for (const k of ['listening', 'reading', 'writing', 'speaking']) regular.saveRegularScore(P.admin, a.id, k, { score: 5, total: 25 }, TODAY);
    xoaNho();
    assert(dem() === truoc, `sinh Case / tín hiệu / Phối hợp: ${truoc} → ${dem()}`);
    const r = regular.regularResultOf(a.id);
    assert(r.complete && r.sosLevel === null && r.tyLeTong === 0.2, JSON.stringify(r));
    assert(phoiHop.ketQuaLuotThuongLo([a.id]).get(a.id).dat === null, 'ketQuaLuotThuongLo vẫn kết luận');
    const st = standing.standingFor([a.sid]).get(a.sid);
    assert(st.attemptId === a.id && st.sosLevel === null && !st.failedSkills.length, JSON.stringify(st));
    assert(standing.standingLine(st).startsWith('Progress Test: 20%'), standing.standingLine(st));
    const kq = d.ketQuaGanNhat(st);
    assert(kq.chinh === '20%' && !kq.dat && kq.sos === null && kq.dong2 === null, JSON.stringify(kq));
    const dh = diemTuStanding(st);
    assert(dh.soVoi === null && dh.kn.every((k: any) => k.dat === null && k.v === 20), JSON.stringify(dh));
    const hs = profile.studentProfile(P.admin, a.sid);
    const chu = JSON.stringify(hs);
    assert(!/chưa đạt|môn đạt|Không đạt|chưa đủ điểm/i.test(chu.replace(/"(?:chuGoiY|goiY)":"[^"]*"/g, '')), chu.match(/.{80}(chưa đạt|môn đạt|Không đạt|chưa đủ điểm).{60}/i)?.[0] ?? '');
    assert(/Progress Test 20%/.test(JSON.stringify(hs.dauHoSo ?? hs)), 'câu tóm tắt thiếu %');
    const ht = hanhTrinh.hanhTrinhHocVien(P.admin, a.sid, null);
    const g = JSON.stringify(ht).match(/"attemptId":\d+[^{}]*?"soDat":null/);
    assert(g, 'hành trình còn số môn đạt');
    /* Vẫn còn chương trình 70 %: chương trình không Test (lap 0, đạt từ 0) không kéo ngưỡng nhỏ nhất về 0. */
    conn.prepare(`UPDATE programmes SET lap_moi_tuan = 0, nguong_dat = 0 WHERE code = 'PET'`).run();
    xoaNho(); clearScoringModeCache();
    const e = ((): any => { try { cauHinh.luuBand(P.admin, 'nguong-thuong', { giaTri: { ...cauHinh.xemBand(P.admin, 'nguong-thuong').v, len: 70 }, tuPhienBan: 0 }); return null; } catch (x) { return x; } })();
    assert(e?.status === 400 && /70 %/.test(e.message), `ngưỡng nhỏ nhất: ${e?.message}`);
    assert(regular.nguongDatLop(null, 'PET') === 0, 'lượt không lớp của chương trình không Test');
  }));

  /* ---------------------------------------------------------------- 50a-3 · tạo và sửa chương trình */
  check('50a-3 · tạo chương trình không Test (môn tự đặt, 0 môn, có / không số tuần), lớp chụp đúng; sai → 400 đúng ô; bật Test phải chọn Đạt từ', thu(() => {
    const c = taoCt();
    assert(c.lapMoiTuan === 0 && c.weeks === null && c.nguongDat === 0 && !c.checkpoints.length, JSON.stringify(c));
    bang(c.skills, ['m:Toán', 'listening'], 'môn');
    const lop = one('SELECT * FROM classes WHERE id = ?', taoLop().id);
    assert(lop.code === 'MB TOAN 01' && lop.moc_lap === 0 && lop.nguong_dat === 0 && lop.so_tuan === null && lop.tuan_cuoi_khoa === null, JSON.stringify(lop));
    bang(all('SELECT skill FROM class_skills WHERE class_id = ? ORDER BY id', lop.id).map((r) => r.skill), ['m:Toán', 'listening'], 'môn của lớp');
    /* 0 môn, 12 tuần. */
    const v = taoCt({ code: 'VAN9', name: 'Ôn vào 10', skills: [], weeks: 12 });
    assert(v.weeks === 12 && v.lapMoiTuan === 0 && !v.checkpoints.length, JSON.stringify(v));
    bang(v.skills, ['tong_hop'], '0 môn');
    const lv = one('SELECT * FROM classes WHERE id = ?', taoLop('VAN9').id);
    assert(lv.so_tuan === 12 && lv.moc_lap === 0 && lv.tuan_cuoi_khoa === null && lv.nguong_dat === 0, JSON.stringify(lv));
    for (const [mon, vi] of [[['Toán', 'toán'], 'trùng hoa thường'], [['Listening', 'listening'], 'trùng môn chuẩn'], [['a,b'], 'dấu phẩy'], [['a:b'], 'hai chấm'], [['x'.repeat(21)], 'quá dài'], [['  '], 'trống'], [['a\nb'], 'xuống dòng'], [[5], 'không phải chữ']] as const) {
      const e = loi(() => taoCt({ code: 'SAI', skills: mon }));
      assert(e?.status === 400 && e.details?.o === 'mon', `${vi}: ${e?.status} ${e?.message}`);
    }
    bang(taoCt({ code: 'T2', skills: [' reading ', 'WRITING', 'm:Lý', '  Hoá  '] }).skills, ['reading', 'writing', 'm:Lý', 'm:Hoá'], 'môn chuẩn + gọt khoảng trắng');
    /* Đợt 50b (N505): chương trình CÓ Test cũng nhận môn tự đặt. */
    assert(taoCt({ code: 'P8', lapMoiTuan: 6, nguongDat: 70 }).skills.some((k: string) => k.startsWith('m:')), 'chương trình có Test chưa nhận môn tự đặt');
    /* Chưa có lớp: bật Test phải gửi Đạt từ; tắt Test thì Đạt từ về 0 và bỏ mốc. */
    const sua = (x: Record<string, unknown>) => () => { sysconfig.saveProgramme(P.admin, { code: 'T2', name: 'Thử', status: 'active', ...x }); xoaNho(); };
    assert(loi(sua({ weeks: 10, finalWeek: 10, skills: ['reading'] }))?.details?.o === 'nguong', 'bật Test không Đạt từ');
    sua({ weeks: 10, finalWeek: 10, skills: ['reading'], nguongDat: 60, lapMoiTuan: null })();
    assert(ct('T2').nguongDat === 60 && ct('T2').lapMoiTuan === null && ct('T2').checkpoints.length === 1, JSON.stringify(ct('T2')));
    sua({ weeks: 10, lapMoiTuan: 0 })();
    assert(ct('T2').nguongDat === 0 && ct('T2').weeks === 10 && ct('T2').lapMoiTuan === 0 && !ct('T2').checkpoints.length, JSON.stringify(ct('T2')));
    sua({ name: 'Thử 2' })();
    assert(ct('T2').name === 'Thử 2' && ct('T2').lapMoiTuan === 0 && ct('T2').weeks === 10 && ct('T2').nguongDat === 0, `chỉ đổi tên: ${JSON.stringify(ct('T2'))}`);
    /* Đã có lớp: đổi tên, môn (áp mọi lớp, hỏi trước); số tuần, Mốc Test cho lớp mở sau (Đợt 50b-2), Đạt từ giữ. */
    const suaV = (x: Record<string, unknown>) => () => { voiXacNhan(() => sysconfig.saveProgramme(P.admin, { code: 'VAN9', name: 'Ôn 10', status: 'active', ...x })); xoaNho(); };
    suaV({ weeks: 14, nguongDat: 70 })();
    assert(ct('VAN9').weeks === 14 && one('SELECT so_tuan n FROM classes WHERE id = ?', lv.id).n === 12 && ct('VAN9').nguongDat === 0 && ct('VAN9').lapMoiTuan === 0 && !ct('VAN9').checkpoints.length && ct('VAN9').name === 'Ôn 10', JSON.stringify(ct('VAN9')));
    assert(loi(suaV({ weeks: null, lapMoiTuan: 6 }))?.details?.o === 'mon', 'bật Test khi có lớp cũng phải có môn');
    assert(loi(() => sysconfig.saveProgramme(P.admin, { code: 'VAN9', name: 'Ôn 10', skills: ['Văn'] }))?.status === 409, 'đổi môn có lớp phải hỏi');
    suaV({ skills: ['Văn'] })();
    bang(ct('VAN9').skills, ['m:Văn'], 'đổi môn');
    bang(all('SELECT skill FROM class_skills WHERE class_id = ?', lv.id).map((r) => r.skill), ['m:Văn'], 'môn áp lớp đang chạy');
    suaV({ skills: [] })();
    bang(ct('VAN9').skills, ['tong_hop'], 'về 0 môn');
    assert(loi(() => sysconfig.saveProgramme(P.mbManager, TOAN))?.status === 403, 'Head tạo được');
  }));

  /* ---------------------------------------------------------------- 50a-4 · lớp chạy đúng */
  const progress: any = await import('../classes/schedule.ts');
  const xoaKt: any = await import('../classes/xoaKetThucLop.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const loTrinhTiep: any = await import('../classes/loTrinhTiep.ts');
  const GV1 = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB BE 08' AND ta.is_core = 1 AND ta.status = 'active'`).id as number;
  const luotCua = (lop: number) => all('SELECT * FROM assessment_attempts WHERE class_id = ? ORDER BY id', lop);

  check('50a-4 · lớp 12 tuần khai giảng 15 tuần trước: vẫn chạy, không hết khoá, Final, Cuối khoá, Chốt lộ trình, Target; trống 14 ngày cũng không tự đóng', thu(() => {
    taoCt({ weeks: 12 });
    const lop = taoLop('TOAN', '01', 14).id;
    const hv = themHv(lop, 'Thử Toán A');
    const pr = progress.classProgress(lop);
    assert(pr.phase === 'running' && pr.needsPlacement === false && pr.finalWeek === null && pr.progressWeek === null && pr.mocLap === 0, JSON.stringify(pr));
    assert(!progress.mocKetKhoa(pr, TODAY).tuCuoiKhoa, 'tới Cuối khoá');
    assert(progress.classProgress(taoLop('TOAN', '02', 2).id).label === 'TOAN · tuần 3/12', progress.classProgress(taoLop('TOAN', '03', 2).id).label);
    assert(!luotCua(lop).length, 'tự sinh bài');
    assert(!lenh.lopChotLoTrinhMo(lop, TODAY), 'việc Chốt lộ trình');
    assert(loi(() => progress.setClassProgress(P.mbManager, lop, { finalWeek: 12 }))?.status === 400, 'đặt được tuần Final');
    assert(loi(() => loTrinhTiep.ghiLoTrinhTiep(P.mbManager, hv, { huong: 'len_lop' }))?.status === 400, 'ghi được Lộ trình tiếp theo');
    const cy = one(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, hv);
    assert(cy && cycles.loiDoiTarget(P.mbManager, cy, { kck: false })?.status === 400, 'đặt được Target');
    assert(!progress.missingForStudent(hv).some((m: any) => /target/i.test(m.key)), `đòi Target: ${JSON.stringify(progress.missingForStudent(hv))}`);
    const ov = classes.classOverview(P.mbManager, lop);
    assert(ov.lienTuc === true && !ov.cuoiKhoa && ov.summary.phase === 'running' && !ov.summary.needsPlacement, JSON.stringify(ov.summary));
    /* Trống 14 ngày: chỉ bấm tay (QL đã hẹn kết thúc thì vẫn đóng). */
    conn.prepare(`UPDATE enrollments SET status = 'finished', started_at = ?, ended_at = ? WHERE class_id = ?`).run(addDays(TODAY, -60), addDays(TODAY, -30), lop);
    xoaNho();
    const dong = xoaKt.dongLopTrong(TODAY);
    assert(!dong.includes(lop) && one('SELECT status FROM classes WHERE id = ?', lop).status === 'active', 'tự đóng');
  }));
  check('50a-4 · lớp 0 môn: chỉ GVCN là đủ, GVCN nhận ô Tổng hợp; lớp có môn riêng thiếu GV đúng tên', thu(() => {
    taoCt({ code: 'VAN9', skills: [], weeks: null });
    const lop = taoLop('VAN9', '01', 2, [{ userId: GV1, skill: null, isCore: true }]).id;
    bang(all(`SELECT skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY is_core DESC`, lop), [{ skill: null, is_core: 1 }, { skill: 'tong_hop', is_core: 0 }], 'phân công');
    const m = progress.missingForClasses([lop]).get(lop);
    assert(!m.items.length && !m.missingSkills.length, JSON.stringify(m));
    assert(progress.classProgress(lop).label === 'VAN9 · tuần 3', progress.classProgress(lop).label);
    bang(d.oPhanCong('VAN9', ['tong_hop']).map((o: any) => o.khoa), ['gvcn'], 'ô phân công');
    bang(d.oDongPc({ ct: 'VAN9', kyNang: ['tong_hop'] }), ['gvcn'], 'ô góc Phân công GV');
    bang(d.oPhanCong('BE', ['tong_hop', 'reading']).length, 3, 'BE');
    assert(d.kiemPhanCong('VAN9', ['tong_hop', 'tong_hop'], [{ userId: 1, skill: null, isCore: true }, { userId: 1, skill: 'tong_hop', isCore: false }]).length === 0, 'kiểm phân công');
    taoCt();
    const m2 = progress.missingForClasses([taoLop('TOAN').id]);
    bang([...m2.values()][0].missingSkills, ['m:Toán', 'listening'], 'thiếu môn');
  }));
  check('50a-4 · bật tự sinh Checkpoint rồi quét: lớp không Test 0 bài, xong ngay (không lặp vô hạn)', thu(() => {
    taoCt();
    const lop = taoLop().id;
    const cu = d.CONG_TAC_CP.tuSinh;
    d.CONG_TAC_CP.tuSinh = true;
    try {
      const luc = Date.now();
      themHv(lop, 'Thử Toán B');
      bang(regular.sinhCheckpointKeTiep([lop], TODAY), [], 'quét một lớp');
      regular.quetCheckpoint(lop, TODAY);
      assert(!luotCua(lop).length && Date.now() - luc < 1000, `${luotCua(lop).length} bài, ${Date.now() - luc} ms`);
    } finally { d.CONG_TAC_CP.tuSinh = cu; }
  }));

  /* ---------------------------------------------------------------- 50a-5 · bài "Test" Head thêm ở Kế hoạch Test */
  const luat: any = await import('../classes/luatLoTrinh.ts');
  const luot: any = await import('../fasttrack/attempts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const demCham: any = await import('../cham/demChamTest.ts');
  const chuoi = (x: unknown) => JSON.stringify(x);
  const TUAN = (n = 0) => week.ensurePeriod(addDays(T2, 7 * n)).id as number;
  const MON = ['m:Toán', 'listening'];
  const deu = (id: number, mon: readonly string[] = MON) => Object.fromEntries(mon.map((k) => [k, id]));
  /** Lớp TOAN đang chạy, có GV Toán + Listening, `n` HV. */
  const lopToan = (n = 2, so = '01') => {
    if (!ct('TOAN')) taoCt();
    const lop = taoLop('TOAN', so, 2, [{ userId: GV1, skill: null, isCore: true }, { userId: GV1, skill: 'm:Toán', isCore: false }, { userId: GV1, skill: 'listening', isCore: false }]).id;
    return { lop, hv: Array.from({ length: n }, (_, i) => themHv(lop, `Thử Toán ${so}-${i + 1}`)) };
  };
  const xep = (lop: number, sid: number, kind: string, tuan = 0, o: object = {}) => {
    const r = keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind, tuan: deu(TUAN(tuan)), ...o }); xoaNho(); return r.id as number;
  };
  const cham = (id: number, diem: Record<string, [number, number]>) => { for (const [k, [score, total]] of Object.entries(diem)) regular.saveRegularScore(P.mbManager, id, k, { score, total }, TODAY); xoaNho(); };
  const cot = (lop: number) => { xoaNho(); return keHoach.luoiThuong(P.mbManager, lop, TODAY).cot; };
  const maTuan = (n = 0) => d.tuanLich(addDays(T2, 7 * n), TODAY) as string;

  check('50a-5 · lưới: một cột "Test mới", xếp xong ra cột "Test · tuần" + cột mới; hàng loạt cùng cột mới; số lớp "chưa có bài" = 0', thu(() => {
    const { lop, hv } = lopToan(3);
    bang(cot(lop), [{ kind: 'cp101', nhan: 'Test mới', deXuat: null, nhanDeXuat: null }], 'lưới trống');
    const l0 = keHoach.luoiThuong(P.mbManager, lop, TODAY);
    assert(l0.cpTay === true && l0.hvChuaCoLich === 0 && l0.tuanHienTai === 'tuần 3' && l0.cotMt0 === null, chuoi({ ...l0, hang: 0 }));
    bang(l0.boMon, MON, 'bộ môn');
    const a = xep(lop, hv[0], 'cp101');
    bang(cot(lop).map((c: any) => [c.kind, c.nhan, c.deXuat]), [['cp101', `Test · ${maTuan()}`, T2], ['cp102', 'Test mới', null]], 'một bài');
    const dong = keHoach.danhSachLop(P.mbManager, { branchId: MB });
    const hang = (dong.lop ?? dong.rows ?? dong).find((x: any) => x.id === lop);
    assert(hang.hvChuaCoLich === 0 && hang.tomTat === 'đang tuần 3', chuoi(hang));
    const r = keHoach.xepHangLoat(P.mbManager, { classId: lop, kind: 'cp102', studentIds: [hv[0], hv[1]], tuan: deu(TUAN(0)) }, TODAY);
    assert(r.daLuu === 2, chuoi(r));
    bang(cot(lop).map((c: any) => c.nhan), [`Test · ${maTuan()}`, `Test · ${maTuan()}`, 'Test mới'], 'hai bài');
    /* Trùng ô, số ngoài khoảng, Progress / Final → 400, không chữ Checkpoint. */
    for (const [kind, sid] of [['cp101', hv[0]], ['cp1', hv[2]], ['progress', hv[2]], ['final', hv[2]]] as const) {
      const e = loi(() => xep(lop, sid, kind));
      assert(e?.status === 400 && !/Checkpoint/.test(e.message), `${kind}: ${e?.message}`);
    }
    assert(keHoach.xepHangLoat(P.mbManager, { classId: lop, kind: 'cp5', studentIds: [hv[2]], tuan: deu(TUAN(0)), xemTruoc: true }, TODAY).dong[0].hanhDong === 'loi', 'cp5 hàng loạt');
    assert(loi(() => keHoach.xepMoiThuong(P.mbManager, { classId: classId('MB PET 01'), studentId: hv[0], kind: 'cp101', tuan: {} }))?.status === 400, 'lớp có Test nhận số 101');
    /* Huỷ rồi xếp lại đúng ô: mở lại lượt đó. Mọi HV huỷ hết: số mới không dùng lại số cũ. */
    luot.huyLuot(P.mbManager, a, { lyDo: 'thử' }); xoaNho();
    bang(cot(lop).map((c: any) => c.kind), ['cp102', 'cp103'], 'sau huỷ');
    assert(xep(lop, hv[0], 'cp101', 1) === a, 'mở lại đúng lượt');
    bang(cot(lop).map((c: any) => [c.kind, c.deXuat]), [['cp102', T2], ['cp101', addDays(T2, 7)], ['cp103', null]], 'xếp theo tuần');
  }));
  check('50a-5 · HV đã có bài số 1, 2 (từ lớp FOU) xếp Test cùng tuần không vướng; số Progress / Final kế không nhảy quá 100', thu(() => {
    const { lop, hv } = lopToan(1);
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, hv[0]).id;
    for (const [no, kind] of [[1, 'progress'], [2, 'final']]) {
      const id = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,?,?,?,?, 'planned', '2026-01-01T00:00:00Z')`)
        .run(cy, hv[0], no, kind, classId('MB FOU 12'), TUAN(1)).lastInsertRowid);
      conn.prepare(`INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source, sit_status, created_at) VALUES (?, 'listening', 1, ?, 'auto', 'scheduled', '2026-01-01T00:00:00Z')`).run(id, TUAN(1));
    }
    const a = xep(lop, hv[0], 'cp101', 1);   // không `force`: có cảnh báo là ném
    const kn = (id: number) => all('SELECT skill, planned_period_id p FROM attempt_skills WHERE attempt_id = ? ORDER BY id', id);
    bang(kn(a), MON.map((skill) => ({ skill, p: TUAN(1) })), 'dòng lịch');
    keHoach.luuDot(P.mbManager, { attemptId: a, kyNang: [{ skill: 'm:Toán', periodId: TUAN(2) }] }); xoaNho();
    assert(kn(a)[0].p === TUAN(2) && kn(a)[1].p === TUAN(1), 'dời một môn');
    /* Lộ trình có bài 101 mà về lại chương trình có Test (đổi chương trình của lớp): bài kế theo số ≤ 100. */
    conn.prepare(`UPDATE assessment_attempts SET attempt_no = 60, kind = 'checkpoint' WHERE cycle_id = ? AND attempt_no = 2`).run(cy);
    const be = classId('MB BE 08');
    conn.prepare('UPDATE enrollments SET class_id = ? WHERE student_id = ?').run(be, hv[0]);
    xoaNho();
    regular.planRegularTests(P.mbManager, be, { studentIds: [hv[0]], kinds: ['final'] });
    assert(one(`SELECT attempt_no n FROM assessment_attempts WHERE cycle_id = ? AND kind = 'final'`, cy)?.n === 61, chuoi(all('SELECT kind, attempt_no FROM assessment_attempts WHERE cycle_id = ?', cy)));
  }));
  check('50a-5 · việc Chấm Test của GV môn, nhập điểm, mọi đường đọc lớp / HV: tên "Test", không "Checkpoint", "Đạt", SOS, Case; xong điểm thì hết việc', thu(() => {
    const { lop, hv } = lopToan(2);
    const [a, b] = hv.map((s) => xep(lop, s, 'cp101', -1, { force: true }));
    const moi = lopToan(1, '05'); xep(moi.lop, moi.hv[0], 'cp101');
    assert(!mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.some((x: any) => x.classId === moi.lop), 'bài test tuần này chưa là việc (39a ý 3, `vaoChamTest`)');
    const viec = (p: any) => { xoaNho(); return mywork.myWork(p, { nguoi: 'tat-ca' }).items.filter((x: any) => x.classId === lop); };
    const v0 = viec(P.mbManager);
    assert(v0.length === 1 && v0[0].luotNhan === 'Test' && v0[0].count === 2 && v0[0].ownerId === GV1 && !/Checkpoint|MT101|SOS/.test(chuoi(v0)), `việc: ${chuoi(v0).slice(0, 1200)}`);
    assert(/^(Listening, Toán|Toán, Listening)$/.test(v0[0].phu), `tên môn: ${v0[0].phu}`);
    const dem = (id: number) => { xoaNho(); return demCham.demChamTestCua(loadPrincipal(GV1), { classIds: [id], homNay: TODAY }).tong; };
    bang([dem(lop), dem(moi.lop)], [4, 0], 'số Chấm Test (HV × môn), bài tuần trước / tuần này');
    cham(a, { 'm:Toán': [18, 25], listening: [5, 25] });
    assert(viec(P.mbManager)[0]?.count === 1, 'còn HV thứ hai');
    bang(dem(lop), 2, 'số Chấm Test còn');
    cham(b, { 'm:Toán': [25, 25], listening: [20, 25] });
    assert(!viec(P.mbManager).length, 'hết điểm mà còn việc');
    assert(!all('SELECT 1 FROM sos_cases WHERE student_id IN (?, ?)', ...hv).length && !all('SELECT 1 FROM sos_coordination_actions WHERE student_id IN (?, ?)', ...hv).length, 'sinh Case / Phối hợp');
    const ds = diemTheoLuot.danhSachLuot(P.admin, lop, TODAY);
    bang(ds.luot.map((l: any) => [l.ma, l.nhan, l.duDiem]), [['cp:101', 'Test', 2]], 'Điểm theo lớp');
    const doc: Record<string, () => unknown> = {
      overview: () => classes.classOverview(P.admin, lop), roster: () => classes.classRoster(P.admin, lop), 'lưới': () => keHoach.luoiThuong(P.mbManager, lop, TODAY),
      'lượt': () => ds, 'bảng': () => diemTheoLuot.bangTheoLuot(P.admin, lop, 'cp:101', TODAY), 'hồ sơ': () => profile.studentProfile(P.admin, hv[0]),
      'hành trình': () => hanhTrinh.hanhTrinhHocVien(P.admin, hv[0]), 'một lượt': () => regular.regularAttemptDetail(P.admin, a),
    };
    for (const [ten, fn] of Object.entries(doc)) {
      xoaNho();
      const s = chuoi(fn());
      const m = /.{60}(\bCheckpoint|MT101|Chưa đạt|chưa đạt|"SOS|Progress Test|Tổng hợp).{40}/.exec(s ?? '');
      assert(!m, `${ten}: ${m?.[0]}`);
    }
  }));
  check('50a-5 · chuyển lớp: bài chưa điểm huỷ, bài có điểm giữ ở lớp cũ (cùng chương trình và khác chương trình)', thu(() => {
    const { lop, hv } = lopToan(2);
    const [a1, a2] = [xep(lop, hv[0], 'cp101'), xep(lop, hv[0], 'cp102', 2)];
    const b2 = xep(lop, hv[1], 'cp102', 2);
    cham(a1, { 'm:Toán': [18, 25] });
    const { lop: lop2 } = lopToan(0, '02');
    const chuyen = (sid: number, to: number) => { luat.apDungMotDong(P.admin, { sid, toClassId: to, boiCanh: 'giua-khoa', ngay: TODAY, lyDo: 'thử', nhieu: false }); xoaNho(); };
    chuyen(hv[0], classId('MB BE 08')); chuyen(hv[1], lop2);
    const tt = (id: number) => one('SELECT status s, class_id c, cancel_reason l FROM assessment_attempts WHERE id = ?', id);
    assert(tt(a1).s !== 'cancelled' && tt(a1).c === lop, chuoi(tt(a1)));
    bang(tt(a2), { s: 'cancelled', c: lop, l: 'Chuyển lớp' }, 'khác chương trình');
    bang(tt(b2), { s: 'cancelled', c: lop, l: 'Chuyển lớp' }, 'cùng chương trình');
    /* Lớp mới: số bài không đụng số HV đã dùng ở lớp cũ. */
    bang(cot(lop2).map((c: any) => c.kind), ['cp103'], 'cột mới lớp 02');
    assert(xep(lop2, hv[1], 'cp103') > 0, 'xếp ở lớp mới');
  }));

  /* ---------------------------------------------------------------- 50a-6 · môn tự đặt ở Vi phạm, Case, ô điểm (`baiId`), Tổng quan, Phân tích */
  const cases: any = await import('../cases/cases.ts');
  const viPham: any = await import('../yThuc/violations.ts');
  const tongQuanQl: any = await import('../worklist/tongQuanQl.ts');
  const { gvTre }: any = await import('../worklist/gvTre.ts');
  const ptGv: any = await import('../phanTich/giaoVien.ts');
  const { baoCao }: any = await import('../phanTich/baoCao.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const hoSoGv: any = await import('../giaoVien/hoSo.ts');
  const chiSo: any = await import('../worklist/metrics.ts');
  const { oCuaHangMuc }: any = await import('../cases/owner.ts');
  check('50a-6 · baiId: môn riêng đi và về đúng, môn cũ giữ số cũ, môn lạ vẫn ném; hạng mục Case của môn riêng = chính nó', () => {
    bang(d.tachBaiId(d.baiId(987, 'm:Toán')), { attemptId: 987, skill: 'm:Toán' }, 'm:Toán');
    bang([d.baiId(123, 'reading'), d.tachBaiId(1231)], [1231, { attemptId: 123, skill: 'reading' }], 'reading');
    assert(loi(() => d.baiId(1, 'ielts')), 'môn lạ không ném');
    const ds = ['m:Toán', 'm:Lý', 'm:Hoá', 'm:Tin học', 'm:toán'];
    const id = ds.map((k) => d.baiId(987, k));
    assert(new Set(id).size === ds.length && id.every((x) => Number.isSafeInteger(x)), `trùng / quá lớn: ${id}`);
    assert(id.map((x) => d.tachBaiId(x).skill).join() === ds.join(), 'về sai môn');
    bang([d.categoryOf('m:Toán'), d.caseCategoryLabel('m:Toán'), d.nhanhPhanLoai('m:Toán', 'TOAN')], ['m:Toán', 'Toán', 'tong_hop'], 'hạng mục');
    bang([oCuaHangMuc('m:Toán'), oCuaHangMuc('writing1'), oCuaHangMuc('ielts')], [['m:Toán'], ['writing1', 'writing'], []], 'ô phân công');
    bang(d.monViPham('TOAN', MON), MON, 'môn vi phạm'); bang(d.monViPham('TOAN', ['tong_hop']), [], '0 môn');
    bang([d.monViPham('FT', ['listening']).length, d.monViPham('PREFOU', ['tong_hop']), d.monViPham('BE')], [5, [], d.monViPham('BE', ['listening', 'reading', 'writing', 'speaking'])], 'lớp cũ');
  });
  check('50a-6 · môn Toán ở Vi phạm, Case (chủ = GV Toán của lớp); m:Lý vào lớp Toán → 400 ở Vi phạm, Case, xếp Test, nhập điểm', thu(() => {
    taoCt();
    const GV2 = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id JOIN classes c ON c.id = ta.class_id JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' AND ur.branch_id = c.branch_id
      WHERE c.branch_id = ? AND ta.status = 'active' AND ta.is_core = 0 AND u.status = 'active' AND ta.user_id != ? ORDER BY ta.id LIMIT 1`, MB, GV1).id as number;
    const lop = taoLop('TOAN', '01', 2, [{ userId: GV1, skill: null, isCore: true }, { userId: GV2, skill: 'm:Toán', isCore: false }, { userId: GV1, skill: 'listening', isCore: false }]).id;
    const hv = themHv(lop, 'Thử Toán 6');
    const ghi = (p: any, skills?: string[]) => { xoaNho(); return viPham.recordViolation(p, { studentId: hv, category: 'homework', skills, ten: 'Không làm bài tập về nhà', description: 'HV không làm bài tập về nhà buổi này.' }).violation; };
    const v = ghi(P.mbManager, ['listening', 'm:Toán']);
    bang(d.kyNangViPham(one('SELECT skill, ky_nang_ds FROM violations WHERE id = ?', v.id)).slice().sort(), ['listening', 'm:Toán'], 'vi phạm lưu');
    assert(!/m:Toán·|"m:Toán ·/.test(chuoi(v)), 'chữ môn');
    bang(d.kyNangViPham(one('SELECT skill, ky_nang_ds FROM violations WHERE id = ?', ghi(loadPrincipal(GV2)).id)), ['m:Toán'], 'GV Toán ghi: tự điền môn');
    assert(loi(() => ghi(P.mbManager, ['m:Lý']))?.status === 400, 'vi phạm môn Lý');
    xoaNho();
    bang(viPham.editViolation(P.mbManager, v.id, { skills: ['m:Toán'] }).skill, 'm:Toán', 'sửa vi phạm');
    assert(loi(() => viPham.editViolation(P.mbManager, v.id, { skills: ['m:Lý'] }))?.status === 400, 'sửa sang môn Lý');
    const bao = (topic: string) => { xoaNho(); return cases.reportIssue(P.mbManager, { studentId: hv, topic, title: 'Chưa nắm phân số', summary: 'HV làm sai cả bốn bài phân số trong buổi học.', primaryCode: d.issuesForTopic(topic, 'TOAN')[0]?.code ?? 'x', urgency: 'attention' }); };
    assert(d.issuesForTopic('m:Toán', 'TOAN').length > 0, 'môn riêng không có nhóm nguyên nhân');
    const c = bao('m:Toán');
    const dong = one('SELECT topic, category, owner_user_id FROM sos_cases WHERE student_id = ?', hv);
    bang(dong, { topic: 'm:Toán', category: 'm:Toán', owner_user_id: GV2 }, 'Case Toán');
    assert(!/"[^"]*Case m:|"m:Toán (·|không)/.test(chuoi(c)), 'chữ Case');
    assert(loi(() => bao('m:Lý'))?.status === 400, 'Case môn Lý');
    assert(loi(() => { xoaNho(); keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv, kind: 'cp101', tuan: { 'm:Lý': TUAN() } }); })?.status === 400, 'xếp Test môn Lý');
    const a = xep(lop, hv, 'cp101');
    assert(loi(() => { xoaNho(); regular.saveRegularScore(P.mbManager, a, 'm:Lý', { score: 5, total: 10 }, TODAY); })?.status === 400, 'nhập điểm môn Lý');
    xoaNho();   // đường dời bỏ qua môn không có trong lượt (như môn chuẩn): không ghi gì
    bang(keHoach.luuDot(P.mbManager, { attemptId: a, kyNang: [{ skill: 'm:Lý', periodId: TUAN(1) }] }).doi, [], 'dời môn Lý');
    bang(all('SELECT skill FROM attempt_skills WHERE attempt_id = ? ORDER BY skill', a).map((r) => r.skill), ['listening', 'm:Toán'], 'môn của lượt');
    xoaNho();
    const hs = chuoi([profile.studentProfile(P.admin, hv), hanhTrinh.hanhTrinhHocVien(P.admin, hv), cases.listCases(P.admin, { studentId: hv })]);
    assert(/Toán/.test(hs) && !/"(label|nhan|topicLabel|categoryLabel|short)":"m:/.test(hs), 'tên môn ở hồ sơ');
  }));
  check('50a-6 · bài Toán quá hạn chấm: Tổng quan QL, GV trễ, Phân tích GV, Báo cáo, Quá hạn chấm, hồ sơ GV mở được và đếm đúng', thu(() => {
    const { lop, hv } = lopToan(1);
    const a = xep(lop, hv[0], 'cp101', -3, { force: true });
    const o = { branchId: MB, ct: 'thuong' as const, program: 'thuong' as const };
    const ids = (chiSo.metricSet(P.mbManager, 'bai-qua-han-nhap-diem', { branchId: MB, program: 'thuong' }).ids as number[]).map((i) => d.tachBaiId(i)).filter((x) => x.attemptId === a).map((x) => x.skill).sort();
    bang(ids, [...MON].sort(), 'ô điểm quá hạn');
    const qh = canCham.oQuaHanCham(P.mbManager, { branchId: MB, khung: 'thuong' }, TODAY);
    assert((qh.ids as number[]).filter((i) => d.tachBaiId(i).attemptId === a).length === 2, 'Quá hạn chấm lọc khung');
    const rows = chuoi(canCham.dsQuaHanCham(P.mbManager, { branchId: MB, khung: 'thuong', classId: lop }, TODAY));
    assert(/Toán/.test(rows) && !/· m:|"m:Toán ·/.test(rows), rows.slice(0, 600));
    for (const [ten, fn] of Object.entries({
      'Tổng quan QL': () => tongQuanQl.tongQuanQl(P.mbManager, o), 'GV trễ': () => { const g = gvTre(P.mbManager, { ...o, gv: GV1 }); assert(/Toán/.test(chuoi(g)) && !/"m:Toán ·|· m:/.test(chuoi(g)), 'chữ môn'); },
      'Phân tích GV': () => ptGv.phanTichGiaoVien(P.mbManager, { cn: MB, ct: 'thuong', tu: addDays(T2, -56), den: TODAY }),
      'Báo cáo': () => baoCao(P.mbManager, { branchId: MB, ct: 'thuong', tu: addDays(T2, -56), den: TODAY }),
      'Hồ sơ GV': () => hoSoGv.hoSoGiaoVien(P.mbManager, GV1),
    } as Record<string, () => unknown>)) { xoaNho(); const e = loi(fn); assert(!e, `${ten}: ${e?.message}`); }
  }));

  /* ---------------------------------------------------------------- 50a-7 · Báo cáo PH hằng tháng, migrate */
  const bc: any = await import('../classes/baoCaoPh.ts');
  const theoDoi: any = await import('../classes/theoDoiBcPh.ts');
  const { migratePrDot50a }: any = await import('../migrate/prDot50a.ts');
  const homNay = TODAY as string, thangNay = homNay.slice(0, 7), n25 = homNay > `${thangNay}-25` ? homNay : `${thangNay}-25`;   // đợt tháng mở ngày 20
  const { setConfig }: any = await import('../demoConfig.ts');
  check('50a-7 · Báo cáo PH mỗi tháng: tắt → không tab / đợt / việc; bật hôm nay ở lớp khai giảng 3 tháng trước → đúng 1 đợt tháng này, 0 quá hạn; tắt giữ chữ, bật lại đọc được', thu(() => {
    const { lop, hv } = lopToan(1); conn.prepare('UPDATE classes SET start_period_id = ? WHERE id = ?').run(TUAN(-13), lop);
    const dot = () => { xoaNho(); return bc.dotCuaLop(bc.docLop(lop), homNay); };
    const bat = (v: boolean | undefined) => { sysconfig.saveProgramme(P.admin, { code: 'TOAN', name: 'Toán tư duy', baoCaoPh: v }); xoaNho(); return ct('TOAN').baoCaoPhTu; };
    const ngoai = () => { xoaNho(); return { chip: bc.chipBaoCaoPh(P.admin, lop), viec: mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.filter((x: any) => x.classId === lop && x.group === 'bao_cao_ph').length,
      theoDoi: theoDoi.dongTheoDoiBcPh([MB], homNay).filter((x: any) => chuoi(x).includes(`"${one('SELECT code FROM classes WHERE id = ?', lop).code}"`)).length }; };
    assert(ct('TOAN').baoCaoPhTu === null && dot() === null, 'mặc định phải tắt');
    bang(ngoai(), { chip: null, viec: 0, theoDoi: 0 }, 'tắt');
    assert(loi(() => bc.trangBaoCaoPh(P.mbManager, lop))?.status === 400, 'gọi thẳng khi tắt');
    assert(bat(true) === homNay, `ngày bật ${ct('TOAN').baoCaoPhTu}`);
    const d1 = dot();
    bang(d1.bo.map((x: any) => [x.khoa, x.ngan, x.nhom.length > 0]), [['chung', 'Chung', true], ['m:Toán', 'Toán', false], ['listening', 'L', false]], 'phần');
    bang([...d1.ds, d1.dau].filter(Boolean).map((x: any) => x.ma), [`thang:${thangNay}`], 'đợt');
    const n1 = ngoai();
    assert(n1.chip?.tab === 'Báo cáo tháng' && n1.chip.quaHan === 0, chuoi(n1));
    assert(d.kieuLopBc(bc.docLop(lop)) === 'thang' && /^Báo cáo tháng · Tháng/.test(d.tenBaoCaoPh(d.dotThang(2026, 12), 'thang', homNay)), 'tên báo cáo');
    const ma = `thang:${thangNay}`, d25 = bc.dotCuaLop(bc.docLop(lop), n25);
    bang(d25.ds.map((x: any) => x.ma), [ma], 'ngày 25');
    const nv = bc.nguoiVietDot(lop, d25.ds[0], n25);
    bang(['chung', 'm:Toán', 'listening'].map((k) => nv.nguoi(k, null).map((x: any) => x.id)), [[GV1], [GV1], [GV1]], 'người viết');
    setConfig('demo_date', n25); xoaNho();
    const v25 = mywork.myWork(loadPrincipal(GV1), {}).items.filter((x: any) => x.classId === lop && x.group === 'bao_cao_ph');
    assert(v25.length === 1 && /Báo cáo tháng · Tháng/.test(chuoi(v25)) && !/Checkpoint|quá hạn/.test(chuoi(v25)), `việc GV: ${chuoi(v25).slice(0, 500)}`);
    const tr = bc.trangBaoCaoPh(P.mbManager, lop);
    bang([tr.lop.bo.map((x: any) => x.khoa), tr.phan.map((x: any) => x.ngan)], [['chung', 'm:Toán', 'listening'], ['Chung', 'Toán', 'L']], 'web nhận bộ phần');
    bc.luuBaoCaoPh(loadPrincipal(GV1), lop, { dot: ma, phan: 'm:Toán', studentId: hv[0], muc: {}, chu: 'Con làm tốt phép chia.' });
    setConfig('demo_date', homNay); xoaNho();
    assert(bat(undefined) === homNay, 'sửa ô khác mất ngày bật');
    assert(bat(false) === null && dot() === null, 'tắt');
    bang(ngoai(), { chip: null, viec: 0, theoDoi: 0 }, 'tắt lại');
    assert(one('SELECT chu FROM bao_cao_ph WHERE student_id = ?', hv[0])?.chu === 'Con làm tốt phép chia.', 'mất chữ');
    bat(true); assert(dot().bo.length === 3, 'bật lại');
    setConfig('demo_date', n25); xoaNho();
    assert(/phép chia/.test(chuoi(bc.phanBaoCaoPh(P.mbManager, lop, ma, 'm:Toán'))), 'bật lại không đọc được chữ');
  }));

  const mon: any = await import('../fasttrack/monDangKy.ts');
  const xuat: any = await import('../classes/xuatBaoCaoPh.ts');
  check('53c-9 · N518: Báo cáo tháng chỉ đòi môn HV học: phần viết, việc và người viết, số còn thiếu, sổ, Xuất; đổi môn giữa tháng thì tính lại, chữ môn cũ còn; HV học đủ môn, lộ trình ở lớp khác không ảnh hưởng', thu(() => {
    taoCt({ baoCaoPh: true });
    const GV2 = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND u.status = 'active' AND ur.branch_id = ? AND u.id <> ? ORDER BY u.id LIMIT 1`, MB, GV1).id as number;
    const lop = taoLop('TOAN', '01', 2, [{ userId: GV1, skill: null, isCore: true }, { userId: GV1, skill: 'm:Toán', isCore: false }, { userId: GV2, skill: 'listening', isCore: false }]).id, [a, b] = [themHv(lop, 'Thử Toán A'), themHv(lop, 'Thử Toán B')];
    setConfig('demo_date', n25); xoaNho();
    const ma = `thang:${thangNay}`, cy = (sid: number) => one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const doi = (sid: number, ds: string[] | null) => { mon.apMonDangKy(P.mbManager, cy(sid), ds); xoaNho(); };
    const khong = () => { xoaNho(); return bc.trangBaoCaoPh(P.mbManager, lop).em.map((e: any) => Object.keys(e.khong).join()); };
    const viec = (gv: number) => { xoaNho(); return mywork.myWork(loadPrincipal(gv), {}).items.filter((x: any) => x.classId === lop && x.group === 'bao_cao_ph').length; };
    const so = () => { xoaNho(); return xuat.nghiaVuBcPh([MB], n25, '').filter((x: any) => x.lop === lop || x.classId === lop).map((x: any) => x.nguoi ?? x.userId).sort(); };
    const ghi = (sid: number, phan: string) => conn.prepare(`INSERT INTO bao_cao_ph (dot, student_id, class_id, phan, muc, chu, du, sua_luc) VALUES (?, ?, ?, ?, '{}', 'Chữ thử', 1, ?)`).run(ma, sid, lop, phan, `${n25}T01:00:00.000Z`);
    bang([khong(), viec(GV1), viec(GV2)], [['', ''], 1, 1], 'học đủ môn');
    const du0 = so();
    doi(a, ['m:Toán']);
    bang([khong(), viec(GV2)], [['listening', ''], 1], 'A chỉ học Toán, B đủ môn');
    doi(b, ['m:Toán']);
    bang([khong(), viec(GV1), viec(GV2)], [['listening', 'listening'], 1, 0], 'cả hai chỉ học Toán: GV Listening hết việc');
    assert(so().length < du0.length, `sổ: ${chuoi(du0)} → ${chuoi(so())}`);
    for (const s of [a, b]) for (const k of ['chung', 'm:Toán']) ghi(s, k);
    /* Chuông và dòng Theo dõi của Admin: cùng nguồn `dongTheoDoiBcPh`. */
    const theo = () => { xoaNho(); return theoDoi.dongTheoDoiBcPh([MB], n25).flatMap((x: any) => x.lop).find((l: any) => l.id === lop)?.du; };
    xoaNho(); bang([viec(GV1), bc.lopDuBaoCaoPh([lop], n25).has(lop), theo()], [0, true, true], 'viết xong Chung, Toán là đủ');
    const nd = chuoi(xuat.xuatLopBaoCaoPh(P.mbManager, lop, ma, a, 'pdf', false)); assert(/Chữ thử/.test(nd) && !/"khoa":"listening"/.test(nd), `Xuất: ${nd.slice(0, 400)}`);
    doi(a, ['listening']);
    bang([khong(), viec(GV2), bc.lopDuBaoCaoPh([lop], n25).has(lop), one(`SELECT chu FROM bao_cao_ph WHERE student_id = ? AND phan = 'm:Toán'`, a).chu], [['m:Toán', 'listening'], 1, false, 'Chữ thử'], 'đổi môn giữa tháng');
    bang(theo(), false, 'chuông theo dõi khi đổi môn');
    doi(a, null); bang(khong(), ['', 'listening'], 'A học đủ lại');
    /* Lộ trình của chương trình khác (đã xong, seq lớn hơn) không quyết môn ở lớp này. */
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, mon_dang_ky, created_at) VALUES (?, 9, 'LT1', 'FT', ?, 'completed', '["reading"]', ?)`).run(a, addDays(T2, -200), `${n25}T00:00:00Z`);
    bang(khong(), ['', 'listening'], 'lộ trình FT không lẫn vào');
  }));
  check('50a-7 · 0 môn → chỉ phần Chung của GVCN; chương trình có Test không bật được; lớp cũ giữ bộ phần và tên tab', thu(() => {
    taoCt({ code: 'KHAC', name: 'Khác', skills: [], baoCaoPh: true });
    const lop = taoLop('KHAC', '01', 2, [{ userId: GV1, skill: null, isCore: true }]).id;
    bang(bc.dotCuaLop(bc.docLop(lop), homNay).bo.map((x: any) => x.khoa), ['chung'], '0 môn');
    assert(loi(() => taoCt({ code: 'COT', name: 'Có Test', skills: ['listening'], weeks: 10, lapMoiTuan: null, progressWeek: 5, finalWeek: 10, nguongDat: 70, baoCaoPh: true }))?.status === 400, 'có Test');
    assert(d.boPhanBc('TOAN') === null && d.boPhanBc('PET') === d.boPhanBc('BE') && d.kieuLopBc({ programme_code: 'PET', moc_lap: 6 }) === 'checkpoint', 'lớp cũ');
  }));
  check('50a-7 · migrate: thiếu cột → thêm, không ghi dòng nào; lần hai không làm gì', thu(() => {
    const dem = () => ['programmes', 'classes', 'assessment_attempts'].map((b) => one(`SELECT COUNT(*) n FROM ${b}`).n);
    const cot = () => all(`SELECT name FROM pragma_table_info('programmes')`).some((r) => r.name === 'bao_cao_ph_tu');
    assert(cot(), 'schema.sql thiếu cột');
    const truoc = dem(); conn.exec('ALTER TABLE programmes DROP COLUMN bao_cao_ph_tu'); assert(!cot(), 'gỡ cột');
    const a: string[] = [], b: string[] = [];
    migratePrDot50a(conn, a); assert(cot() && a.length === 1, `lần một ${a}`);
    migratePrDot50a(conn, b); assert(!b.length, `lần hai ${b}`);
    bang(dem(), truoc, 'số dòng'); assert(!one('SELECT 1 x FROM programmes WHERE bao_cao_ph_tu IS NOT NULL'), 'ghi dòng');
  }));
  /* ---------------------------------------------------------------- 50a-8 · rà trước khi ghép */
  const thongTinLop: any = await import('../classes/thongTinLop.ts');
  const lichSu: any = await import('../platform/lichSu.ts');
  const moViec: any = await import('../worklist/moViec.ts');
  const giaoViec: any = await import('../worklist/giaoViec.ts');
  const doiCham: any = await import('../worklist/doiNguoiCham.ts');
  const khacGv = (id: number) => one(`SELECT DISTINCT ta.user_id AS id FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id JOIN classes c ON c.id = ta.class_id
    JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' AND ur.branch_id = c.branch_id
    WHERE c.branch_id = ? AND ta.status = 'active' AND u.status = 'active' AND ta.user_id != ? ORDER BY ta.user_id LIMIT 1`, MB, id).id as number;
  const doiMon: any = await import('../platform/doiMonCt.ts');
  const tongKet: any = await import('../loTrinh/tongKet.ts');
  const lopSang = (lop: number, code: string) => { voiXacNhan(() => thongTinLop.capNhatThongTinLop(P.mbManager, lop, { programmeCode: code })); xoaNho(); clearScoringModeCache(); };
  check('50a-8 · chữ môn tự đặt đi vào khoá có dấu ":": hồ sơ HV (tuần vắng cũ), Lịch sử phân công, mở việc và cờ Khẩn của Bàn giao môn, Nhật ký', thu(() => {
    const { lop, hv } = lopToan(1);
    const a = xep(lop, hv[0], 'cp101');
    conn.prepare(`INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, created_at) VALUES (?, 'skill_week_moved_absence', 'm:Toán', 'W1 SEP 2026', ?)`).run(a, `${TODAY}T00:00:00Z`);
    conn.prepare(`UPDATE attempt_skills SET absence_move_count = 1 WHERE attempt_id = ? AND skill = 'm:Toán'`).run(a);
    xoaNho();
    bang(profile.studentProfile(P.admin, hv[0]).attempts.find((x: any) => x.id === a).vangCu, { 'm:Toán': 'W1 SEP 2026' }, 'tuần vắng cũ');
    xoaNho();
    const ls = chuoi(lichSu.lichSu(P.admin, { loai: 'lop', id: lop }));
    assert(/"Toán"/.test(ls) && !/"ten":"m"/.test(ls), `Lịch sử phân công: ${/.{80}"ten":"m".{80}/.exec(ls)?.[0] ?? 'thiếu Toán'}`);
    conn.prepare(`INSERT INTO viec_ban_giao_mon (lop_id, mon, tao_luc) VALUES (?, 'm:Toán', ?)`).run(lop, `${TODAY}T00:00:00Z`);
    const it = { key: `ban_giao_mon:${lop}:m:Toán,listening`, group: 'ban_giao', khungViec: { loai: 'ban_giao_mon', id: null } } as any;
    xoaNho(); giaoViec.ganKhan([it]);
    assert(it.khungViec.id != null, 'cờ Khẩn không tìm thấy dòng Bàn giao môn Toán');
    xoaNho(); assert(moViec.moViecTheoKhoa(P.mbManager, `ban_giao_mon:${lop}:m:Toán`).khungViec.id === it.khungViec.id, 'mở việc Bàn giao môn Toán');
    assert(d.nhanDoiTuongNhatKy('TOAN · m:Toán') === 'TOAN · Toán', d.nhanDoiTuongNhatKy('TOAN · m:Toán'));
  }));
  check('50a-8 · đổi người chấm: môn tự đặt và ô Tổng hợp của lớp 0 môn đổi được như môn chuẩn', thu(() => {
    const GV2 = khacGv(GV1);
    for (const [code, mon, skills] of [['TOAN', 'm:Toán', ['Toán']], ['VAN9', 'tong_hop', []]] as const) {
      taoCt({ code, skills });
      const lop = taoLop(code, '01', 4, [{ userId: GV1, skill: null, isCore: true }, ...(code === 'TOAN' ? [{ userId: GV1, skill: mon, isCore: false }] : [])]).id;
      const hv = themHv(lop, `Thử ${code}`);
      keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv, kind: 'cp101', tuan: { [mon]: TUAN(-1) }, force: true });
      conn.prepare('UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?').run(addDays(T2, -28), lop);
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = ?`).run(T2, lop, mon);
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, ?, 0, ?, 'active', ?)`).run(GV2, lop, mon, T2, `${TODAY}T00:00:00Z`);
      xoaNho();
      const e = loi(() => doiCham.doiNguoiCham(P.mbManager, { classId: lop, kn: mon, tuan: addDays(T2, -7), theoDangDay: true, nguoiGiu: GV1 }));
      assert(!e, `${mon}: ${e?.message}`);
    }
  }));
  check('50a-8 · chương trình / lớp về 0 môn: GVCN tự nhận ô Tổng hợp như lúc tạo lớp, chấm được bài', thu(() => {
    const phanCong = (lop: number) => all(`SELECT user_id u, skill, is_core c FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY is_core DESC, skill`, lop);
    const { lop, hv } = lopToan(1);
    const kh = doiMon.keHoachDoiMon(conn, 'TOAN', ['tong_hop']);
    assert(kh.lopChonLaiGv === 0, `hộp hỏi báo chọn lại GV: ${chuoi(kh)}`);
    voiXacNhan(() => sysconfig.saveProgramme(P.admin, { code: 'TOAN', name: 'Toán tư duy', skills: [] })); xoaNho(); clearScoringModeCache();
    bang(phanCong(lop), [{ u: GV1, skill: null, c: 1 }, { u: GV1, skill: 'tong_hop', c: 0 }], 'chương trình bỏ hết môn');
    const a = keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: hv[0], kind: 'cp101', tuan: { tong_hop: TUAN() } }).id; xoaNho();
    regular.saveRegularScore(loadPrincipal(GV1), a, 'tong_hop', { score: 7, total: 10 }, TODAY);
    taoCt({ code: 'BE2', name: 'Có môn', skills: ['listening'] });
    const lop2 = taoLop('BE2', '07', 2, [{ userId: GV1, skill: null, isCore: true }, { userId: GV1, skill: 'listening', isCore: false }]).id;
    taoCt({ code: 'KHONG', name: 'Không môn', skills: [] });
    lopSang(lop2, 'KHONG');
    bang(phanCong(lop2), [{ u: GV1, skill: null, c: 1 }, { u: GV1, skill: 'tong_hop', c: 0 }], 'lớp sang chương trình 0 môn');
  }));
  check('50a-8 · lớp không Test đổi sang chương trình có Test: bài cũ (đã / chưa chấm) giữ môn cũ, chấm tiếp được; kết quả gần nhất là bài xếp sau', thu(() => {
    const { lop, hv } = lopToan(2);
    const [a, b] = [xep(lop, hv[0], 'cp101'), xep(lop, hv[1], 'cp101')];
    cham(a, { 'm:Toán': [5, 25] });
    lopSang(lop, 'BE');
    const tt = (id: number) => one('SELECT status s, bo_mon m FROM assessment_attempts WHERE id = ?', id);
    for (const id of [a, b]) bang([tt(id).s, JSON.parse(tt(id).m ?? 'null')], ['planned', MON], 'bài cũ');
    cham(a, { listening: [20, 25] }); cham(b, { 'm:Toán': [20, 25], listening: [20, 25] });
    let st = standing.standingFor([hv[0]]).get(hv[0]);
    assert(st.attemptId === a && st.scored === 2 && st.required === 2, chuoi(st).slice(0, 400));
    regular.planRegularTests(P.mbManager, lop, { studentIds: [hv[0]], kinds: ['progress'] }); xoaNho();
    const pg = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'progress'`, hv[0]).id;
    cham(pg, { listening: [20, 25], reading: [20, 25] });
    st = standing.standingFor([hv[0]]).get(hv[0]);
    assert(st.attemptId === pg, `kết quả gần nhất vẫn là ${st.attemptLabel}`);
    const hs = profile.studentProfile(P.admin, hv[0]);
    const gn = d.ketQuaTestGanNhat(hs.attempts);   // không truyền hôm nay: bài Progress nằm ở tuần sau
    assert(gn?.attemptId === pg, `hồ sơ HV: ${chuoi(gn)}`);
  }));
  check('50a-8 · lớp có Test đổi sang không Test: bài Progress đang chờ giữ đủ môn cũ, vẫn chấm được', thu(() => {
    taoCt();
    taoCt({ code: 'BE2', name: 'Có Test', skills: ['listening', 'reading'], weeks: 10, lapMoiTuan: null, progressWeek: 5, finalWeek: 10, nguongDat: 70 });
    const lop = taoLop('BE2', '08', 2, [{ userId: GV1, skill: null, isCore: true }, { userId: GV1, skill: 'listening', isCore: false }]).id;
    const hv = themHv(lop, 'Thử đổi 1');
    const pg = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'progress' AND status = 'planned'`, hv).id;
    lopSang(lop, 'TOAN');
    cham(pg, { listening: [20, 25], reading: [10, 25] });
    assert(regular.regularResultOf(pg).complete, chuoi(regular.regularResultOf(pg)));
  }));
  check('50a-8 · chuyển lớp: bài Test tuần trước chưa chấm (đã thi) ở lại lớp cũ cho GV chấm (N71), tuần này và sau mới huỷ', thu(() => {
    const { lop, hv } = lopToan(2);
    const [cu, moi] = [xep(lop, hv[0], 'cp101', -1, { force: true }), xep(lop, hv[0], 'cp102', 1)];
    const cu2 = xep(lop, hv[1], 'cp101', -1, { force: true });
    const { lop: lop2 } = lopToan(0, '02');
    for (const [sid, to] of [[hv[0], classId('MB BE 08')], [hv[1], lop2]]) { luat.apDungMotDong(P.admin, { sid, toClassId: to, boiCanh: 'giua-khoa', ngay: TODAY, lyDo: 'thử', nhieu: false }); xoaNho(); }
    bang([cu, moi, cu2].map((id) => one('SELECT status s, class_id c FROM assessment_attempts WHERE id = ?', id)), [{ s: 'planned', c: lop }, { s: 'cancelled', c: lop }, { s: 'planned', c: lop }], 'bài');
    const v = mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.filter((x: any) => x.classId === lop && x.group === 'score');
    assert(v.reduce((n: number, x: any) => n + x.count, 0) === 2, `việc chấm của lớp cũ: ${chuoi(v).slice(0, 400)}`);
  }));
  check('50a-8 · không chữ "Đạt" ở hành trình, không màu đạt ở Các lộ trình khi chương trình không xét đạt', thu(() => {
    const { lop, hv } = lopToan(1);
    cham(xep(lop, hv[0], 'cp101'), { 'm:Toán': [5, 25], listening: [5, 25] });
    const m = d.chuoiDiem([{ gt: 5, tong: 25, chuaDat: false, nguong: 0, attemptNo: 101, kind: 'checkpoint' }], 'ratio', false)[0];
    assert(m.title === 'Test · 20% (5/25)', m.title);
    assert(d.chuoiDiem([{ gt: 20, tong: 25, chuaDat: false, nguong: 0.7 }], 'ratio', false)[0].title === '80% (20/25) · Đạt', 'lớp 70 %');
    bang(tongKet.cacLoTrinh(P.admin, hv[0])[0].ketQua, { chinh: '20%', tone: 'muted' }, 'Các lộ trình');
  }));
  /* ---------------------------------------------------------------- 50a-9 · Quản trị, Tạo lớp (web) */
  const nguon = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  check('50a-9 · Mã gợi ý từ tên; gõ chữ ngắn L, R, L+S ở ô Môn ra môn chuẩn', () => {
    bang(['Ôn vào 10', 'Toán', 'Toán tư duy', 'Đọc hiểu', 'Listening', ' ', '10'].map(d.maGoiY), ['OV10', 'TOAN', 'TTD', 'DH', 'LIST', '', ''], 'mã');
    bang(['L', 'r', 'L+S', 'Listening', 'Toán', 'm:Toán', 'Lý', 'a,b'].map(d.khoaMonNhap), ['listening', 'reading', 'listening_speaking', 'listening', 'm:Toán', 'm:Toán', 'm:Lý', null], 'môn');
  });
  check('50a-9 · Báo cáo PH: Hoàn tác lần tắt gửi lại ngày bật cũ → giữ đúng ngày; đang bật thì ngày gửi lên không đổi được ngày; ngày mai, chữ lạ → 400', thu(() => {
    taoCt({ baoCaoPh: true });
    conn.prepare("UPDATE programmes SET bao_cao_ph_tu = '2026-01-05' WHERE code = 'TOAN'").run(); xoaNho();
    const luu = (v: unknown) => { sysconfig.saveProgramme(P.admin, { code: 'TOAN', name: 'Toán tư duy', skills: ['m:Toán', 'listening'], lapMoiTuan: 0, weeks: null, baoCaoPh: v } as any); xoaNho(); return ct('TOAN').baoCaoPhTu; };
    assert(luu('2026-03-01') === '2026-01-05', 'đang bật mà đổi ngày');
    assert(luu(false) === null, 'tắt'); assert(luu('2026-01-05') === '2026-01-05', 'hoàn tác mất ngày cũ');
    luu(false);
    for (const v of [addDays(homNay, 1), 'hôm nay', '2026-02-31', '']) assert(loi(() => luu(v))?.status === 400, `nhận ${v}`);
    assert(ct('TOAN').baoCaoPhTu === null, 'lỗi mà vẫn ghi');
  }));
  check('50a-9 · nhật ký: "Mốc Test: Không có Test", chương trình lặp ghi "Checkpoint mỗi n tuần"; không dòng "Đạt từ" trống → trống', thu(() => {
    const dong = () => nhatKy.nhatKyQuanTri(P.admin, {}).dong[0].truong as { ten: string; cu: string | null; moi: string | null }[];
    taoCt(); let g = dong();
    bang(g.find((x) => x.ten === 'Mốc Test')?.moi, 'Không có Test', 'mốc');
    assert(!g.some((x) => x.ten === 'Đạt từ'), 'có dòng Đạt từ trống');
    taoCt({ code: 'LAP', name: 'Lặp', skills: ['listening'], lapMoiTuan: 6, nguongDat: 70 }); g = dong();
    bang(g.find((x) => x.ten === 'Mốc Test')?.moi, 'Checkpoint mỗi 6 tuần', 'lặp');
    bang(g.find((x) => x.ten === 'Đạt từ')?.moi, '70 %', 'đạt từ');
    taoCt({ code: 'KM', name: 'Kèm', skills: [] }); bang(dong().find((x) => x.moi === 'Không chia môn')?.cu, null, '0 môn');
  }));
  check('50a-10 · bản Anh: tên bài "Test" không qua từ điển ("Test" ở đó là tên trang → "Tests")', () => {
    for (const f of ['web/src/modules/classes/DauTrangLop.tsx', 'web/src/modules/cham/DiemTheoLop.tsx', 'web/src/modules/test/lichTest/KhoiNo.tsx']) {
      const s = fs.readFileSync(path.join(REPO, f), 'utf8');
      assert(/dichTenBai\(l\.nhan\)/.test(s) && !/\bdich\((l|luot)\.nhan\)/.test(s), `${f} dịch tên bài bằng dich()`);
    }
  });
  check('50a-9 · màn Chương trình có chỗ cho chương trình không có Test', () => {
    const qt = nguon('web/src/modules/platform/CatalogAdmin.tsx');
    for (const [ten, re] of [['nút Không có Test', /v: 'khong', nhan: t\('Không có Test'\)/], ['ô tick', /Báo cáo PH hằng tháng/], ['mã gợi ý', /maGoiY\(/], ['gửi 0', /lapMoiTuan: 0/], ['nút Tạo lớp', /nhan: t\('Tạo lớp'\)/]] as const) assert(re.test(qt), `CatalogAdmin thiếu ${ten}`);
  });
  /* ---------------------------------------------------------------- 50a-10 · Hồ sơ Lớp, Hồ sơ HV (web) */
  const ghiVp = (sid: number, lop: number) => conn.prepare(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at)
    VALUES (?, (SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'), ?, 'homework', ?, ?, ?, '', ?)`).run(sid, sid, lop, TODAY, TODAY, GV1, `${TODAY}T00:00:00Z`);
  check('50a-10 · đầu Hồ sơ Lớp: `khongCoTest`, `coBai` (chưa xếp → sai, xếp → đúng, huỷ hết → sai); lớp có Test không có hai trường', thu(() => {
    const { lop, hv } = lopToan(1);
    const doc = () => { xoaNho(); const o = classes.classOverview(P.mbManager, lop); return [o.khongCoTest, o.coBai, o.lienTuc]; };
    bang(doc(), [true, false, true], 'chưa bài');
    const id = xep(lop, hv[0], 'cp101'); bang(doc(), [true, true, true], 'có bài');
    conn.prepare("UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?").run(id); bang(doc(), [true, false, true], 'huỷ hết');
    const pet = classes.classOverview(P.admin, classId('MB PET 01')); assert(!('khongCoTest' in pet) && !('coBai' in pet), 'lớp PET dính trường mới');
  }));
  check('50a-10 · bảng Học viên: môn đang học, ngày vào lớp, số vi phạm của chính lớp này; BPXL không thấy vi phạm; chỉ bài của lớp này', thu(() => {
    const { lop, hv } = lopToan(2), khac = lopToan(1, '02');
    ghiVp(hv[0], lop); ghiVp(hv[0], lop); ghiVp(hv[0], khac.lop);
    conn.prepare('UPDATE violations SET chi_nhac = 1 WHERE id = ?').run(ghiVp(hv[0], lop).lastInsertRowid);   // nhắc nhở (vi phạm đã rút) không phải vi phạm
    conn.prepare("UPDATE learning_cycles SET mon_dang_ky = ? WHERE student_id = ? AND status = 'active'").run('["m:Toán"]', hv[1]);
    const doc = (p: any) => { xoaNho(); return hv.map((id) => { const r = classes.classRoster(p, lop).find((x: any) => x.id === id); return [r.monHoc, r.vaoLop, r.viPham]; }); };
    bang(doc(P.mbManager), [[MON, T2, 2], [['m:Toán'], T2, 0]], 'bảng');
    const bpxl = loadPrincipal(one("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' LIMIT 1").id);
    xoaNho(); const dsBpxl = classes.classRoster(bpxl, lop);
    assert(dsBpxl.length === 2 && dsBpxl.every((r: any) => !('viPham' in r)), 'BPXL thấy vi phạm');
    conn.prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ?').run(khac.lop, xep(lop, hv[0], 'cp101')); xoaNho();
    bang(classes.classRoster(P.mbManager, lop).map((r: any) => r.timeline.length), [0, 0], 'bài của lớp khác');
    assert(classes.classRoster(P.admin, classId('MB FOU 12')).every((r: any) => !('viPham' in r) && !('monHoc' in r)), 'lớp FOU dính cột mới');
  }));
  check('50a-10 · hàng GV đầu lớp theo thứ tự môn Quản trị xếp, không theo chữ cái', thu(() => {
    const mon = ['m:Toán', 'm:Văn', 'm:Anh']; taoCt({ skills: mon });
    const lop = taoLop().id;
    bang(classes.classOverview(P.mbManager, lop).skills.map((x: any) => x.skill), mon, 'thứ tự');
  }));
  check('50a-10 · Lịch Test: hai bài "Test" quá hạn của một lớp không cộng chung số HV; nhật ký ghi ngày dd/mm/yy', () => {
    const dong = (attemptNo: number, weekStart: string, soHv: number, attemptIds: number[]) => ({ key: 'x', classId: 1, mode: 'ratio', kind: 'checkpoint', attemptNo, dotLabel: 'Test', periodId: 1, weekStart,
      kyNang: ['m:Toán'], kyNangLabel: 'Toán', conBai: soHv, soHv, attemptIds, han: '2026-07-12', quaHan: true, luiLich: null, cuaToi: false, duocCham: true, coDayLop: false, gvNo: ['A'], phan: null });
    bang(d.gopNoTheoLop([dong(102, '2026-08-31', 2, [3, 4]), dong(101, '2026-08-24', 1, [1])], 'GV chấm chéo')[0].luot.map((x: any) => [x.dot, x.soHv]), [['Test · W1 SEP', 2], ['Test · W4 AUG', 1]], 'đợt');
    bang(nhatKy.giaTriDoc('baoCaoPhTu', '2026-09-14', 'programmes'), '14/09/26', 'ngày');
  });
  check('50a-10 · Công việc: bài "Test" không ghi Checkpoint, môn tự đặt không hiện mã `m:`, không "Đạt từ 0 %", panel Theo dõi báo cáo nhận bộ phần của lớp', () => {
    const cv = (f: string) => nguon(`web/src/modules/congViec/${f}.tsx`), ds = cv('DanhSachViec');
    assert(!/return 'Checkpoint'/.test(ds) && !/MON_GON\[k\] \?\? k\)/.test(ds) && /\?\? tenMonNgan\(null, k\)/.test(ds), 'dòng việc');
    assert(/tenLoaiBai\(bai\.kind, bai\.attemptNo\)/.test(cv('LopCuaToi')), 'Lớp của tôi');
    assert(/passThreshold \|\| null/.test(cv('PanelViec')), 'Đạt từ 0 %');
    assert(/b\?\.lop\.bo \?\? boPhanBc/.test(cv('PanelTheoDoiBc')), 'Theo dõi báo cáo');
  });
  check('50a-10 · Hồ sơ HV: không hàng Overall; Case và Tiến độ luôn đủ mọi môn; Tạo lớp chỉ nói số tuần (bản vẽ v76)', () => {
    const hs = nguon('web/src/modules/students/StudentDetailPage.tsx');
    assert(/coOvr = ratio \? ds\.length > 1 && !cy\.khongCoTest/.test(nguon('web/src/modules/students/hoSo/oDiem.tsx')), 'còn Overall');
    assert(/const chon: ChonKn = khongTest \? OVERALL : chonDiem;/.test(hs) && /chon=\{chonDiem\}/.test(hs), 'Case bị lọc theo môn');
    assert(/lapMoiTuan === 0 \? prog\.weeks && t\('\{n\} tuần'/.test(nguon('web/src/modules/classes/ClassCreatePanel.tsx')), 'Tạo lớp');
  });
  check('50a-10 · tab Phân tích lớp ẩn ở lớp không có Test, link cũ về Học viên; lớp khác giữ nguyên', () => {
    bang(d.tabHienCuaLop(false, false, true, false), ['hoc-vien', 'y-thuc', 'tinh-hinh'], 'tab');
    assert(d.tabMacDinhLop('phan-tich', false, false, true, false) === 'hoc-vien' && d.tabMacDinhLop('phan-tich', false) === 'phan-tich', 'link');
  });
  check('50a-10 · Hồ sơ HV: `khongCoTest` + tên môn đang học (đủ môn cũng ghi tên); bài mang ngưỡng 0; HV lớp có Test không dính', thu(() => {
    const { lop, hv } = lopToan(2);
    conn.prepare("UPDATE learning_cycles SET mon_dang_ky = ? WHERE student_id = ? AND status = 'active'").run('["m:Toán"]', hv[1]);
    xep(lop, hv[0], 'cp101'); xoaNho();
    const a = profile.studentProfile(P.mbManager, hv[0]), b = profile.studentProfile(P.mbManager, hv[1]);
    bang([a.cycle.khongCoTest, a.cycle.monHoc, b.cycle.monHoc, a.attempts.map((x: any) => x.nguongDat)], [true, MON.map((k) => d.tenMonNgan(null, k)).join(' · '), 'Toán', [0]], 'hồ sơ');
    const fou = one("SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' LIMIT 1", classId('MB FOU 12')).id;
    assert(!('khongCoTest' in profile.studentProfile(P.admin, fou).cycle), 'HV FOU dính trường mới');
  }));
  check('50a-10 · ô kỹ năng ở Công việc có tên môn tự đặt, sau L R W S G; nhãn lượt "Test" kèm tuần, lượt khác giữ nguyên', () => {
    bang(d.kyHieuKyNang(null, 'm:Toán', 'speaking', 'm:Văn', 'listening'), ['L', 'S', 'Toán', 'Văn'], 'ô kỹ năng');
    bang([d.nhanLuotTuan({ nhan: 'Test', tuanStart: '2026-09-07' }), d.nhanLuotTuan({ nhan: 'Test', tuanStart: null }), d.nhanLuotTuan({ nhan: 'Checkpoint 2', tuanStart: '2026-09-07' })],
      ['Test · W2 SEP', 'Test', 'Checkpoint 2'], 'nhãn lượt');
  });
  check('50a-10 · web: mã môn ghép vào đường API / liên kết luôn qua `encodeURIComponent` (môn tự đặt có dấu `:` và chữ có dấu)', () => {
    const web = path.resolve('web/src');
    const tep = (fs.readdirSync(web, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const sot = tep.flatMap((f) => [...fs.readFileSync(path.join(web, f), 'utf8').matchAll(/(?:\/(?:skills|scores|tuan-thi)\/|[?&](?:mon|kn|phan)=)\$\{(?!encodeURIComponent\()[^}]*\}/g)].map((m) => `${f}: ${m[0]}`));
    assert(tep.length > 200 && !sot.length, sot.join(' | '));
  });
  check('50a-10 · Netlify: tên môn có "/" "%" giữ bản mã hoá ở đường API; đường khác nhau hay thiếu rawUrl thì giữ event.path', () => {
    const go = 'https://x.app/api/attempts/5/skills/m%3AV%C4%83n%2FS%E1%BB%AD/score?a=1', nguyen = '/api/attempts/5/skills/m%3AV%C4%83n%2FS%E1%BB%AD/score';
    assert(duongNguyen('/api/attempts/5/skills/m:Văn/Sử/score', go) === nguyen, 'giải mã rồi → lấy bản gốc');
    assert(duongNguyen(nguyen, go) === nguyen && duongNguyen('/api/a/50%', 'https://x.app/api/a/50%25') === '/api/a/50%25', 'chưa giải mã, dấu %');
    assert(duongNguyen('/.netlify/functions/api/x', go) === '/.netlify/functions/api/x' && duongNguyen('/api/x', undefined) === '/api/x', 'khác đường, thiếu');
  });
}
