/** PHÉP KIỂM ĐỢT 62, phần 62c · Điểm (N539 ⑦ ㉓ ㉔, `docs/superpowers/specs/2026-12-29-dot-62/ke-hoach.md`). Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot62cTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 62c · Điểm: MT0 nhập như MT, cột Đầu vào, MT thiếu kỹ năng, Hoàn tác lưu điểm');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const week: any = await import('../platform/week.ts');
  const bqd: any = await import('../platform/bangQuyDoi.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx }: any = await import('../db.ts');
  const cls: any = await import('../classes/classes.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const profile: any = await import('../students/profile.ts');
  const st: any = await import('../students/students.ts');
  const xuat: any = await import('../classes/xuatDanhSach.ts');
  const banChup: any = await import('../loTrinh/banChup.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8').replace(/\r\n/g, '\n');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const HEAD = P.mbManager, FT = classId('MB FT 101'), T2 = week.mondayOf(TODAY) as string;
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  let so = 0;
  /** HV mới ở lớp FT mẫu, chưa có lịch MT nào; `luot(no)` xếp một lượt tuần này (0 = MT0). */
  const hvFt = (target = 6.5) => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: `Thu D62c ${so}`, target, dob: '2010-01-01', email: `dot62c.${so}@thu.vn` }], idempotencyKey: `dot62c-${so}` }).studentIds[0] as number;
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    for (const a of all('SELECT id FROM assessment_attempts WHERE cycle_id = ?', cy)) {
      for (const b of ['attempt_skills', 'attempt_schedule_history', 'assessment_scores']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, a.id);
      chay('DELETE FROM assessment_attempts WHERE id = ?', a.id);
    }
    xoaNho();
    const luot = (no: number, w = T2) => lam(() => att.createAttempt(HEAD, { studentId: sid, cycleId: cy, attemptNo: no, periodId: pid(w) })).id as number;
    return { sid, cy, luot };
  };
  const nhap = (aid: number, skill: string, patch: object, p = HEAD) => lam(() => att.saveScore(p, aid, skill, { ...(skill === 'speaking' && !('gvCham' in patch) ? { gvCham: { performerName: 'GV ngoài' } } : {}), ...patch }, TODAY));
  const oCua = (aid: number, skill: string) => lam(() => att.attemptDetail(HEAD, aid)).cells.find((c: any) => c.skill === skill);

  // ---------------------------------------------------------------- ý 1 · ㉓ MT0 nhập như mọi MT
  check('D62c-1a · MT0: L, R nhập số câu ra đúng band của bảng đang dùng; W1, W2, S bốn tiêu chí ra đúng band như MT', thu(() => {
    const h = hvFt(), mt0 = h.luot(0), b = bqd.bangHienHanh();
    for (const [k, cau] of [['listening', 27], ['reading', 21]] as const) {
      nhap(mt0, k, { rawScore: cau });
      const o = oCua(mt0, k);
      bang([o.rawScore, o.band], [cau, d.bandTuSoCau(b, k, cau)], `MT0 ${k}`);
    }
    for (const k of ['writing1', 'writing2', 'speaking']) { nhap(mt0, k, { criteria: [5, 5, 6, 5] }); bang([oCua(mt0, k).band, oCua(mt0, k).criteria], [5, [5, 5, 6, 5]], `MT0 ${k}`); }
    nhap(mt0, 'speaking', { band: 5.5 });
    bang(oCua(mt0, 'speaking').band, 5.5, 'gõ thẳng Band vẫn được');
    const ct = lam(() => att.attemptDetail(HEAD, mt0));
    assert(ct.result.expectation === null && !one('SELECT 1 FROM case_signals WHERE attempt_id = ?', mt0) && !one('SELECT 1 FROM sos_cases WHERE attempt_id = ?', mt0), 'MT0 không kỳ vọng, không Case');
  }));
  check('D62c-1b · hộp nhập: MT0 không còn nhánh một ô Band; L / R của MT0 cũ chỉ có band vẫn hiện band; vẫn không kỳ vọng, không nhắc nhận xét', () => {
    const s = web('modules/fasttrack/HopNhapDiemHop.tsx');
    assert(/const motO = laLR\(cell\.skill\);/.test(s) && !/theoBand/.test(s), 'một ô chỉ theo kỹ năng, không theo MT0');
    assert(/cell\.rawScore !== null \? String\(cell\.rawScore\) : cell\.band !== null \? fmtBand\(cell\.band\)/.test(s), 'ô chỉ có band thì mở ra hiện band');
    assert(/const kv = laMt0 \? null/.test(s) && /nenCoNhanXet && !laMt0/.test(s) && /coNhom && !laMt0/.test(s), 'T5: không kỳ vọng, không nhắc nhận xét, không nhóm nguyên nhân');
    bang([d.rawPatchFrom('5.5', {}), d.rawPatchFrom('27', {})], [{ band: 5.5 }, { rawScore: 27 }], 'band cũ gửi lại vẫn là band, số nguyên là số câu');
  });

  // ---------------------------------------------------------------- ý 2 · ㉓ cột Đầu vào một nguồn
  /** Overall Đầu vào ở mọi nơi: Hồ sơ lớp, Danh sách HV, Hồ sơ HV, Xuất, bản chụp lộ trình. */
  const dauVaoMoiNoi = (h: { sid: number; cy: number }) => {
    const r = lam(() => cls.classRoster(HEAD, FT)).find((x: any) => x.id === h.sid).dauVao;
    const ds = lam(() => hvl.danhSachHocVienLop(HEAD, {})).hocVien.find((x: any) => x.id === h.sid);
    const hs = lam(() => profile.studentProfile(HEAD, h.sid)).cycle.baseline;
    const aoa = lam(() => xuat.xuatDanhSach(HEAD, { ids: [h.sid], mau: 'ket-qua-thi', cot: null, boLoc: '', pham: 'loc', xemTruoc: true })).sheets[0].aoa;
    const iHang = aoa.findIndex((x: any[]) => x.includes('Đầu vào OVR'));
    conn.exec('SAVEPOINT bc');   // ghi bản chụp huỷ MT chưa thi: chỉ xem số rồi trả lại
    lam(() => banChup.ghiBanChup(conn, [h.cy], { lyDo: 'chuyen_lop', ngay: TODAY }));
    const bc = one('SELECT * FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY id DESC LIMIT 1', h.cy);
    conn.exec('ROLLBACK TO bc'); conn.exec('RELEASE bc'); xoaNho();
    return { so: [r?.overall ?? null, ds.dauVao, hs?.dauVao?.overall ?? null, hs?.score ?? null, aoa[iHang + 1][aoa[iHang].indexOf('Đầu vào OVR')], bc.dau_vao],
      mt0: [!!r?.mt0, !!ds.dauVaoMt0, !!hs?.dauVao?.mt0, bc.dau_vao_nguon === 'mt0'], w1: [r?.writing1, hs?.dauVao?.writing1, bc.dau_vao_w1], hs };
  };
  const moi = <T>(x: T, n: number) => Array(n).fill(x) as T[];
  check('D62c-2a · có cả số nhập tay và MT0 có điểm: mọi nơi lấy MT0 kèm nhãn; số nhập tay vẫn giữ, vẫn sửa được', thu(() => {
    const h = hvFt();
    lam(() => st.updateStudent(HEAD, h.sid, { dauVao: { listening: 4, reading: 4, writing1: 4, writing2: 4, speaking: 4 }, dauVaoGrammar: '35/50' }));
    let x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0], [moi(4, 6), moi(false, 4)], 'chưa có MT0: số nhập tay');
    const mt0 = h.luot(0);
    x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0], [moi(4, 6), moi(false, 4)], 'MT0 chưa có điểm: vẫn số nhập tay, không mất cột');
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) nhap(mt0, k, { band: 6 });
    x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0, x.w1], [moi(6, 6), moi(true, 4), moi(6, 3)], 'MT0 đủ điểm: mọi nơi lấy MT0');
    bang([x.hs.attemptId, x.hs.dauVao.grammar, x.hs.nhap.score, x.hs.nhap.bands.writing1], [mt0, '35/50', 4, 4], 'hồ sơ: nối đúng lượt MT0, ô sửa vẫn là số nhập tay');
    lam(() => st.updateStudent(HEAD, h.sid, { dauVao: { listening: 5, reading: 5, writing1: 5, writing2: 5, speaking: 5 } }));
    x = dauVaoMoiNoi(h);
    bang([x.so, x.hs.nhap.score], [moi(6, 6), 5], 'sửa số nhập tay: lưu được, chỗ hiện vẫn MT0');
    chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`, mt0);
    x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0], [moi(5, 6), moi(false, 4)], 'MT0 huỷ: về số nhập tay');
  }));
  check('D62c-2c · web: cột Đầu vào chỉ đọc số máy chủ chọn, kèm "MT0"; có dòng MT0 thì không vẽ dòng Đầu vào thứ hai; ô sửa là số nhập tay', () => {
    const lop = web('modules/classes/BangHoSoLop.tsx'), ds = web('modules/students/DanhSachHvLop.tsx'), form = web('modules/students/StudentManagePanel.tsx');
    assert(/export const soDauVao = \(r: Hang\): number \| null => r\.dauVao\?\.overall \?\? null;/.test(lop) && /r\.dauVao\?\.mt0 && <span className="dong2"[^>]*>MT0/.test(lop), 'Hồ sơ lớp');
    assert(/ls\.length < 3 && !ls\.some\(\(h\) => h\.kind === 'mt0'\) \? r\.dauVao/.test(lop), 'Hồ sơ lớp: một dòng');
    assert(/h\.dauVaoMt0 \? <>\{chuSo\(h\.dauVao\)\}<span className="dong2"/.test(ds), 'Danh sách HV');
    assert(/\.\.\.cycle\.baseline, \.\.\.cycle\.baseline\.nhap/.test(form), 'Sửa thông tin: ô là số nhập tay');
  });
  check('D62c-2b · chỉ có MT0 (không số nhập tay): mọi nơi lấy MT0, kể cả khi chưa nối vào lộ trình', thu(() => {
    const h = hvFt(), mt0 = h.luot(0);
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) nhap(mt0, k, { band: 5.5 });
    chay('UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_source = NULL WHERE id = ?', h.cy);
    const x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0], [moi(5.5, 6), moi(true, 4)], 'MT0 chưa nối');
  }));

  // ---------------------------------------------------------------- ý 3 · ㉔ MT thiếu kỹ năng
  check('D62c-3a · số tạm: trung bình kỹ năng đã có kèm n/4; W cần đủ hai bài; đủ bốn hoặc chưa có gì thì không có số tạm', () => {
    bang([d.overallTam({ listening: 3, reading: 3, writing1: 3, writing2: 3 }), d.overallTam({ listening: 3, reading: 3.5, writing: null, speaking: null }), d.overallTam({ listening: 5, writing1: 6 })],
      [{ v: 3, du: '3/4' }, { v: 3.5, du: '2/4' }, { v: 5, du: '1/4' }], 'số tạm');
    bang([d.overallTam({ listening: 3, reading: 3, writing: 3, speaking: 3 }), d.overallTam({}), d.overallTam(null)], [null, null, null], 'không có số tạm');
  });
  check('D62c-3b · phép tính giữ nguyên: MT thiếu kỹ năng vẫn chưa có Overall, chưa kết luận; MT0 thiếu kỹ năng ở cột Đầu vào kèm "2/4"', thu(() => {
    const h = hvFt(), mt = h.luot(1);
    for (const k of ['listening', 'reading']) nhap(mt, k, { band: 6.5 });
    const kq = lam(() => att.attemptDetail(HEAD, mt)).result;
    bang([kq.overall, kq.complete, d.overallTam(kq.bands)], [null, false, { v: 6.5, du: '2/4' }], 'lượt thiếu kỹ năng');
    const m = hvFt(), mt0 = m.luot(0);
    for (const k of ['listening', 'reading']) nhap(mt0, k, { band: 4 });
    const x = lam(() => hvl.danhSachHocVienLop(HEAD, {})).hocVien.find((y: any) => y.id === m.sid);
    bang([x.dauVao, x.dauVaoMt0, x.dauVaoDu], [4, true, '2/4'], 'Danh sách HV');
  }));
  check('D62c-3c · web: phiếu MT, Hồ sơ lớp, Mock Test, Lớp đã học, Hồ sơ HV, Lịch Test cùng một hàm số tạm', () => {
    for (const f of ['fasttrack/PhieuMt.tsx', 'fasttrack/ODiemLon.tsx', 'classes/BangHoSoLop.tsx', 'classes/BangMockTest.tsx', 'students/NganTongKet.tsx', 'students/hoSo/DuongToiTarget.tsx', 'cham/LuoiFT.tsx'])
      assert(web(`modules/${f}`).includes('overallTam('), f);
  });
}
