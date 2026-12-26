/**
 * Đợt 50a (N505, N507): chương trình không có Test, môn tự đặt — phần máy chủ. Mỗi ca trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot50aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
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
  console.log('\nĐỢT 50a — chương trình không có Test, môn tự đặt');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); clearScoringModeCache(); } };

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
    const bang = (a: unknown, b: unknown, m: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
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
}
