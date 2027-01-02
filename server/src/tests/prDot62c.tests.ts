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
    assert(/export const soDauVao = \(r: Hang\) => dauVaoXem\(r\.dauVao\);/.test(lop) && /<span className="dong2 dong2-mt0"[^>]*>\{\[r\.dauVao\?\.mt0 && 'MT0', du\]/.test(lop), 'Hồ sơ lớp');
    assert(/ls\.length < 3 && !ls\.some\(\(h\) => h\.kind === 'mt0'\) \? r\.dauVao/.test(lop), 'Hồ sơ lớp: một dòng');
    assert(/h\.dauVaoMt0 \|\| h\.dauVaoDu \? <>\{chuSo\(h\.dauVao\)\}<span className="dong2 dong2-mt0"/.test(ds), 'Danh sách HV');
    assert(/\.\.\.cycle\.baseline, \.\.\.cycle\.baseline\.nhap/.test(form), 'Sửa thông tin: ô là số nhập tay');
  });
  check('D62c-2b · chỉ có MT0 (không số nhập tay): mọi nơi lấy MT0, kể cả khi chưa nối vào lộ trình', thu(() => {
    const h = hvFt(), mt0 = h.luot(0);
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) nhap(mt0, k, { band: 5.5 });
    chay('UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_source = NULL WHERE id = ?', h.cy);
    const x = dauVaoMoiNoi(h);
    bang([x.so, x.mt0], [moi(5.5, 6), moi(true, 4)], 'MT0 chưa nối');
  }));

  check('D62c-2d · MT0 chưa đủ kỹ năng (kể cả vì kỹ năng đã huỷ): có số nhập tay thì giữ nguyên bộ số nhập tay, không trộn; không có thì hiện phần MT0', thu(() => {
    const h = hvFt();
    lam(() => st.updateStudent(HEAD, h.sid, { dauVao: { listening: 4, reading: 4, writing1: 4, writing2: 4, speaking: 4 } }));
    const mt0 = h.luot(0);
    for (const k of ['listening', 'reading', 'writing1', 'writing2']) nhap(mt0, k, { band: 6 });
    const nhapTay = (ten: string) => {
      const x = dauVaoMoiNoi(h), b = x.hs.dauVao;
      bang([x.so, x.mt0, x.w1, [b.listening, b.reading, b.writing, b.speaking]], [moi(4, 6), moi(false, 4), moi(4, 3), moi(4, 4)], ten);
    };
    nhapTay('thiếu Speaking');
    chay(`UPDATE attempt_skills SET sit_status = 'cancelled' WHERE attempt_id = ? AND skill = 'speaking'`, mt0);
    nhapTay('Speaking đã huỷ');
    chay(`UPDATE learning_cycles SET baseline_score = NULL, baseline_listening = NULL, baseline_reading = NULL, baseline_writing = NULL, baseline_writing1 = NULL, baseline_writing2 = NULL, baseline_speaking = NULL WHERE id = ?`, h.cy);
    const y = lam(() => hvl.danhSachHocVienLop(HEAD, {})).hocVien.find((z: any) => z.id === h.sid);
    bang([y.dauVao, y.dauVaoMt0, y.dauVaoDu], [6, true, '3/4'], 'không có số nhập tay: phần MT0 đang có');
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

  // ---------------------------------------------------------------- ý 4 · ⑦ Hoàn tác mọi lần lưu điểm MT
  const ht: any = await import('../fasttrack/hoanTacDiem.ts');
  const cases: any = await import('../cases/cases.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const chonBuoc: any = await import('../yThuc/chonBuocSos.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const tv: any = await import('../keHoach/tinVang.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { chayHenNgay }: any = await import('../db.ts');
  const CAC_BANG = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao')`).map((r) => r.name as string);
  /** Mọi dòng của mọi bảng (trừ chính bản ghi đảo). Nhật ký chỉ thêm, không rút; riêng dấu "đã đóng việc MT cũ" máy có đọc lại nên so theo dòng cuối của mỗi lượt. */
  const moiBang = () => { lam(() => chayHenNgay()); return new Map([...CAC_BANG.map((b): [string, string[]] => [b, all(`SELECT * FROM "${b}"`).map((r) => JSON.stringify(r))]),
    ['đã đóng việc MT cũ', all(`SELECT entity_id e, action a, MAX(id) FROM audit_logs WHERE entity_type = 'assessment_attempt' AND action IN ('sos_coordination.thay_mt', 'sos_coordination.go_thay_mt') GROUP BY entity_id`).filter((r) => r.a.endsWith('.thay_mt')).map((r) => String(r.e))]]); };
  /** Hai lần lưu giống nhau chỉ khác giờ ghi và số thứ tự Thùng rác (tăng dần, không dùng lại). */
  const boGio = (m: Map<string, string[]>) => new Map([...m].map(([t, ds]) => [t, ds.map((x) => x.replaceAll(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, 'GIỜ').replace(t === 'thung_rac' ? /^\{"id":\d+,/ : /^$/, ''))]));
  const lech = (a: Map<string, string[]>, b: Map<string, string[]>) => [...a.keys()].flatMap((t) => {
    const x = a.get(t)!, y = b.get(t)!, sx = new Set(x), sy = new Set(y);
    return x.length === y.length && x.every((r) => sy.has(r)) ? [] : [`${t}: mất ${x.filter((r) => !sy.has(r)).slice(0, 2).join(' ')} · thừa ${y.filter((r) => !sx.has(r)).slice(0, 2).join(' ')}`];
  });
  const hoanTac = (dao: unknown, p = HEAD) => lam(() => { const r = ht.hoanTacSuaDiem(p, dao); chayHenNgay(); return r; });
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const THAP: [string, object][] = [['listening', { rawScore: 8, nhanXet: 'nghe yếu' }], ['reading', { rawScore: 9, nhanXet: 'đọc chậm' }], ['writing1', { criteria: [3, 3, 3, 3], nhanXet: 'thiếu ý' }],
    ['writing2', { criteria: [3, 4, 3, 3], nhanXet: 'sai ngữ pháp' }], ['speaking', { band: 3.5, nhanXet: 'nói ngắn' }]];
  const caseMo = (aid: number) => all(`SELECT id, topic FROM sos_cases WHERE attempt_id = ? AND status != 'done' ORDER BY id`, aid);
  /** Lưu → Hoàn tác (mọi bảng y như trước) → lưu lại (y như lưu một lần, trừ giờ). Trả các chỗ lệch. */
  const vong = (luu: () => any, ten: string): string[] => {
    const truoc = moiBang(), r = luu(), sau = moiBang();
    if (!r.dao) return [`${ten}: không có Hoàn tác`];
    hoanTac(r.dao);
    const lui = moiBang();
    luu();
    return [...lech(truoc, lui).map((x) => `${ten} · Hoàn tác · ${x}`), ...lech(boGio(sau), boGio(moiBang())).map((x) => `${ten} · lưu lại · ${x}`)];
  };
  check('D62c-4a · nhập từng môn (môn cuối chốt SOS, sinh Case, PA, việc, tin) rồi Hoàn tác: MỌI bảng y như trước, lưu lại thì y như lưu một lần; đè điểm cũ cũng vậy', thu(() => {
    const h = hvFt(), mt = h.luot(1), sai: string[] = [];
    for (const [k, patch] of THAP) sai.push(...vong(() => nhap(mt, k, patch), `nhập ${k}`));
    assert(caseMo(mt).length > 0 && one('SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?', mt), 'ca vô nghĩa: chưa ra SOS');
    thu(() => { sai.push(...vong(() => nhap(mt, 'listening', { rawScore: 38, nhanXet: 'nhầm bài', lyDo: 'sửa' }), 'sửa lên đạt')); })();
    sai.push(...vong(() => nhap(mt, 'writing1', { criteria: [4, 3, 3, 3], nhanXet: 'chữ khác' }), 'sửa tiêu chí'));
    bang(sai, [], 'lệch');
  }));
  check('D62c-4b · đã có người thêm PA vào Case lần lưu sinh ra: Hoàn tác trả điểm, GIỮ Case đó và nêu tên; Case chưa ai đụng thì rút', thu(() => {
    const h = hvFt(), mt = h.luot(1);
    for (const [k, patch] of THAP) if (k !== 'writing1') nhap(mt, k, patch);
    const daoW = nhap(mt, 'writing1', { ...THAP[2][1], nhomNguyenNhan: [d.issuesForTopic('writing1').find((i: any) => !d.laKhac(i.code)).code] }).dao, cS = caseMo(mt).find((c) => c.topic === 'writing1');
    assert(cS, 'ca vô nghĩa: không có Case Writing 1');
    lam(() => cases.recordIntervention(P.admin, cS.id, { kind: 'other_proposal', ghiRoKhac: 'Viết lại bài', description: 'Viết lại bài theo góp ý' }));
    const kq = hoanTac(daoW);
    bang([kq.score ?? null, oCua(mt, 'writing1').band], [null, null], 'ô Writing 1 trống lại');
    assert(kq.giuCase?.length === 1 && /Writing/.test(kq.giuCase[0]), `nêu tên Case giữ lại: ${JSON.stringify(kq.giuCase)}`);
    assert(one('SELECT status FROM sos_cases WHERE id = ?', cS.id).status !== 'done' && one(`SELECT 1 FROM case_interventions WHERE case_id = ? AND description LIKE '%Viết lại bài theo góp ý%' AND status != 'cancelled'`, cS.id), 'Case và PA còn');
    nhap(mt, 'listening', { rawScore: 9 });
    assert(one('SELECT status FROM sos_cases WHERE id = ?', cS.id).status !== 'done', 'lưu ô khác sau đó không rút Case đã giữ');
  }));
  check('D62c-4e · web: mọi lần lưu điểm MT một thông báo có Hoàn tác, chung một khoá; Case giữ lại được nêu tên; hộp còn mở thì về đúng số trên máy chủ sau Hoàn tác', () => {
    const se = web('modules/fasttrack/ScoreEntry.tsx'), tb = web('modules/cham/thongBaoVang.ts'), hop = web('modules/fasttrack/HopNhapDiemHop.tsx');
    assert(/if \(r\?\.dao && !r\.tuDong\) \{[\s\S]{0,800}nutHoanTacDiem\(toast, 'luu-diem', r\.dao, sauHoanTac\)/.test(se) && !/thongBaoSuaDiem/.test(se), 'một thông báo, một khoá');
    assert(/r\?\.giuCase\?\.length/.test(tb) && /r\.giuCase\.join/.test(tb), 'nêu tên Case giữ lại');
    assert(/dispatchEvent\(new CustomEvent\(SK_HOAN_TAC_DIEM, \{ detail: `\$\{attemptId\}:\$\{skill\}` \}\)\)/.test(se) && /addEventListener\(SK_HOAN_TAC_DIEM, nghe\)/.test(hop) && /setT\(may\.t\); setVals\(may\.vals\); setBandText\(may\.band\)/.test(hop), 'hộp còn mở về đúng số máy chủ');
  });
  check('D62c-4d · tin gộp "Case SOS · n HV" chung nhiều HV: HV khác vào sau không chặn Hoàn tác, tin còn đúng HV kia', thu(() => {
    const ds = [hvFt(), hvFt()], mt = ds.map((h) => h.luot(1)), r: any[] = [];
    for (const m of mt) for (const [k, patch] of THAP) r[mt.indexOf(m)] = nhap(m, k, patch, P.admin);
    const khoa = one(`SELECT 'case-mt:' || class_id || ':' || attempt_no AS k FROM assessment_attempts WHERE id = ?`, mt[0]).k;
    const coHv = (sid: number) => all('SELECT hv FROM notifications WHERE dedup_key = ?', khoa).filter((n) => (JSON.parse(n.hv) as number[]).includes(sid)).length;
    const [a, b] = ds.map((h) => coHv(h.sid));
    assert(a > 0 && a === b, `ca vô nghĩa: ${a} | ${b}`);
    const kq = hoanTac(r[0].dao, P.admin);
    bang([kq.giuCase ?? null, coHv(ds[0].sid), coHv(ds[1].sid), oCua(mt[0], 'speaking').band, oCua(mt[1], 'speaking').band], [null, 0, b, null, 3.5], 'chỉ HV vừa hoàn tác rời tin');
  }));
  check('D62c-4c · Hoàn tác khi đã nhập tiếp môn khác: chỉ trả ô đó, môn kia giữ, Case của ô đó rút; người khác 403; ô đã sửa tiếp 409; hai lần 409', thu(() => {
    const h = hvFt(), mt = h.luot(1);
    const l = nhap(mt, 'listening', { rawScore: 8 });
    for (const [k, patch] of THAP.slice(1)) nhap(mt, k, patch);
    bang(loiCua(() => hoanTac(l.dao, P.admin))?.status, 403, 'người khác');
    const kq = hoanTac(l.dao);
    bang([oCua(mt, 'listening').rawScore, oCua(mt, 'reading').rawScore, kq.giuCase ?? null], [null, 9, null], 'chỉ ô Listening');
    assert(!caseMo(mt).some((c) => c.topic === 'listening') && caseMo(mt).some((c) => c.topic === 'reading'), `Case: ${JSON.stringify(caseMo(mt))}`);
    bang(loiCua(() => hoanTac(l.dao))?.status, 409, 'hai lần');
    const a = nhap(mt, 'reading', { rawScore: 12 });
    nhap(mt, 'reading', { rawScore: 13 });
    bang([loiCua(() => hoanTac(a.dao))?.status, oCua(mt, 'reading').rawScore], [409, 13], 'ô đã sửa tiếp');
  }));

  // ---------------------------------------------------------------- sửa sau rà: năm điều của ý 4
  /** Gắn vào Case một dòng ở mỗi bảng mà xoá Case đụng tới. */
  const ganDu = (cs: number, sid: number) => {
    const luc = '2026-12-01T03:00:00.000Z', u = HEAD.userId, vh = one('SELECT MIN(id) id FROM tasks').id as number;
    const them = (b: string, o: Record<string, unknown>) => chay(`INSERT INTO ${b} (${Object.keys(o).join()}) VALUES (${Object.keys(o).map(() => '?').join()})`, ...Object.values(o));
    them('case_interventions', { ...one('SELECT * FROM case_interventions LIMIT 1'), id: one('SELECT MAX(id) + 1 id FROM case_interventions').id, case_id: cs, status: 'cancelled', superseded_by: null });
    const pa = one('SELECT MAX(id) id FROM case_interventions').id as number;
    for (const [loai, id] of [['sos_case', cs], ['case_intervention', pa]] as const) them('attachments', { owner_type: loai, owner_id: id, kind: 'file', url: `thu/${loai}.png`, display_name: 'bài làm.png', uploaded_by: u, created_at: luc });
    them('case_followups', { case_id: cs, intervention_id: pa, observed_on: TODAY, note: 'thử', created_at: luc });
    them('case_intervention_revisions', { case_id: cs, intervention_id: pa, source: 'sua_pa', reason: 'thử', effective_on: TODAY, created_at: luc });
    them('case_sources', { case_id: cs, source_type: 'assessment', source_id: 1, created_at: luc });
    them('task_case_links', { task_id: vh, case_id: cs, created_at: luc });
    them('task_students', { task_id: vh, student_id: sid, case_id: cs, intervention_id: pa, created_at: luc });
    chay('UPDATE tasks SET source_sos_case_id = ? WHERE id = ?', cs, vh);
    return pa;
  };
  check('D62c-5a · Case tạm có ảnh, tệp mà lần lưu đưa vào Thùng rác (môn cuối, Overall đạt; sửa điểm lên đạt): Hoàn tác trả Case kèm đủ tệp và mọi dòng gắn vào Case', thu(() => {
    const h = hvFt(), mt = h.luot(1), sai: string[] = [];
    nhap(mt, 'listening', { rawScore: 10 });
    const cs = one('SELECT id FROM sos_cases WHERE attempt_id = ? AND tam = 1', mt)?.id as number;
    assert(cs, 'ca vô nghĩa: không có Case tạm');
    ganDu(cs, h.sid);
    const dat = nhap(mt, 'listening', { rawScore: 38, lyDo: 'nhầm bài' });
    assert(!one('SELECT 1 FROM sos_cases WHERE id = ?', cs), 'ca vô nghĩa: sửa lên đạt mà Case còn');
    hoanTac(dat.dao);
    assert(all(`SELECT 1 FROM attachments WHERE owner_type = 'sos_case' AND owner_id = ?`, cs).length === 1, 'mất tệp của Case');
    sai.push(...vong(() => nhap(mt, 'listening', { rawScore: 38, lyDo: 'nhầm bài' }), 'sửa lên đạt'));
    bang(sai, [], 'lệch');
    const k = hvFt(), m2 = k.luot(1);
    nhap(m2, 'listening', { rawScore: 15 });
    const c2 = one('SELECT id FROM sos_cases WHERE attempt_id = ? AND tam = 1', m2)?.id as number;
    chay('DELETE FROM task_case_links'); chay('DELETE FROM task_students WHERE student_id = ?', h.sid);
    ganDu(c2, k.sid);
    for (const x of ['reading', 'writing1', 'writing2']) nhap(m2, x, { band: 9 });
    const v = vong(() => nhap(m2, 'speaking', { band: 9 }), 'môn cuối, Overall đạt');
    assert(!one('SELECT 1 FROM sos_cases WHERE id = ?', c2), `ca vô nghĩa: Overall đạt mà Case còn ${JSON.stringify(one('SELECT * FROM sos_cases WHERE id = ?', c2))}`);
    bang(v, [], 'lệch');
  }));
  check('D62c-5b · bảng nào xoá Case đụng tới thì bản chụp Hoàn tác điểm phải có: thêm bảng mới vào câu xoá mà quên chụp là đỏ', () => {
    const ma = fs.readFileSync(path.join(REPO, 'server/src/cases/cases.ts'), 'utf8'), khoi = /const CAU_XOA_CASE: readonly string\[\] = \[([\s\S]*?)\n\];/.exec(ma)![1];
    const dung = new Set([...khoi.matchAll(/`\s*(?:DELETE FROM|UPDATE) (\w+)/g)].map((m) => m[1]));
    assert(dung.size >= 16 && dung.has('attachments'), `đọc sai câu xoá: ${[...dung]}`);
    const chup = new Set(ht.BANG_LUU_DIEM().map(([b]: [string]) => b));
    bang([...dung, 'yeu_cau_duyet'].filter((b) => !chup.has(b)), [], 'bảng thiếu trong bản chụp');
  });
  /** HV còn việc SOS của MT1 (Writing 1 đạt), MT2 nhập đủ trừ môn cuối là Writing 1 dưới kỳ vọng. */
  const haiMt = () => {
    const h = hvFt(), m1 = h.luot(1), m2 = h.luot(2, addDays(T2, 7));
    for (const [k, patch] of THAP) nhap(m1, k, k === 'writing1' ? { criteria: [7, 7, 7, 7] } : patch);
    for (const [k, patch] of THAP) if (k !== 'writing1') nhap(m2, k, patch);
    return { h, m1, m2, cuoi: () => nhap(m2, 'writing1', { ...THAP[2][1], nhomNguyenNhan: [d.issuesForTopic('writing1').find((i: any) => !d.laKhac(i.code)).code] }) };
  };
  const viecCua = (aid: number) => all(`SELECT id, kind, status, remove_reason_code ly FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id`, aid);
  const dongThay = (aid: number) => viecCua(aid).filter((x) => x.ly === 'system_thay_mt').length;
  check('D62c-5c · HV còn việc SOS của MT1: nhập môn cuối MT2 thì việc MT1 "Thay bởi MT2"; Hoàn tác trả lại; nhập lại, MT2 chốt lại thì việc MT1 lại khép như lưu một lần', thu(() => {
    const x = haiMt(), cho = viecCua(x.m1).filter((v) => v.status === 'pending').length;
    assert(cho > 0, 'ca vô nghĩa: MT1 không có việc chờ');
    const v = vong(x.cuoi, 'môn cuối MT2');
    bang([v, dongThay(x.m1), one('SELECT ly_do l FROM viec_sos_cha WHERE attempt_id = ?', x.m1)?.l], [[], cho, 'thay:2'], 'sau lưu lại');
  }));
  check('D62c-5d · lần lưu làm lượt hết chốt (nhập một bài Writing vào phần đã huỷ) khi có bước đang xin Head bỏ: bước rút, thẻ tự đóng, tin gỡ; Hoàn tác trả bước, thẻ và mọi tin như trước', thu(() => {
    const h = hvFt(), mt = h.luot(1), gv = loadPrincipal(one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1", FT).u);
    phoiHop.TU_CHON.bat = false;
    try {
      for (const [k, patch] of THAP) if (!k.startsWith('writing')) nhap(mt, k, patch);
      lam(() => absence.huyDiemKn(P.admin, mt, 'writing', true, 'HV không thi'));
      const chon = viecCua(mt).find((v) => v.kind === 'chon_buoc_sos')!, v = lam(() => chonBuoc.xemChon(gv, chon.id));
      const bo = v.buoc.find((b: any) => b.kind === 'talk_student') ?? v.buoc[0];
      lam(() => chonBuoc.moTuyen(gv, chon.id, { updatedAt: v.updatedAt, buoc: v.buoc.map((b: any) => b.kind), bo: [{ kind: bo.kind, lyDo: 'Thử bỏ bước' }], kyNang: v.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId), boKyNang: [] }));
      /* Mỗi loại tin mà lượt về tạm gỡ: một dòng chưa đọc, một dòng đã đọc. */
      const [b, m, c] = [one('SELECT b.id FROM viec_bao_ph b WHERE b.student_id = ?', h.sid), one('SELECT id FROM meeting_phan WHERE student_id = ?', h.sid), caseMo(mt)[0]];
      const khoa = [...viecCua(mt).map((x) => `gv:phoi_hop:${x.id}:giao:thu`), ...(b ? [`gv:bao_ph:${b.id}:giao:thu`, `bao-ph-moi:${b.id}:thu`] : []), ...(m ? [`gv:meeting:${m.id}:giao:thu`, `hop-moi:${m.id}:thu`] : []), `case_open:${c.id}`, `sos-case:${c.id}`, `gv:sos:${mt}:thu`, `sos:${mt}:thu`];
      const tin = conn.prepare(`INSERT OR IGNORE INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, read_at, created_at) VALUES (?, 'giao_viec', 'thử', ?, ?, ?, ?, '2026-12-01T03:00:00.000Z')`);
      for (const k of khoa) for (const [u, doc] of [[gv.userId, null], [HEAD.userId, '2026-12-02T03:00:00.000Z']]) tin.run(u, /case/.test(k) ? 'sos_case' : 'student', /case/.test(k) ? c.id : h.sid, k, doc);
      const the = () => one(`SELECT trang_thai t FROM yeu_cau_duyet WHERE doi_tuong_loai = 'sos_coordination_action' AND doi_tuong_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?) ORDER BY id DESC LIMIT 1`, mt)?.t;
      bang([the(), viecCua(mt).some((x) => x.ly === 'cho_duyet_bo')], ['cho', true], 'dựng: thẻ xin bỏ bước đang chờ');
      const soTin = () => khoa.filter((k) => one('SELECT 1 FROM notifications WHERE dedup_key = ? AND read_at IS NULL', k)).length, co = soTin();
      const luu = () => nhap(mt, 'writing1', { criteria: [6, 6, 6, 6], tuanThi: T2 });
      thu(() => { luu(); bang([the(), soTin() < co, viecCua(mt).some((x) => x.ly === 'system_ve_tam')], ['tu_dong', true, true], 'dựng: về tạm'); })();
      bang(vong(luu, 'về tạm'), [], 'lệch');
    } finally { phoiHop.TU_CHON.bat = true; }
  }));
  check('D62c-5e · đã có người thêm PA vào Case MT2 vừa sinh, và việc MT1 đã "Thay bởi MT2": Hoàn tác giữ Case đó, việc MT1 mở lại như trước (kể cả việc của TVV, họp, việc chính); bước MT1 mà người khác đã tự khôi phục thì để nguyên; nhập lại thì khép lại', thu(() => {
    const x = haiMt();
    const cua = () => JSON.stringify([viecCua(x.m1), all('SELECT * FROM viec_sos_cha WHERE attempt_id = ?', x.m1), all(`SELECT b.* FROM viec_bao_ph b JOIN sos_coordination_actions s ON s.id = b.phoi_hop_id WHERE s.attempt_id = ? ORDER BY b.id`, x.m1),
      all('SELECT p.* FROM meeting_phan p JOIN sos_coordination_actions s ON s.id = p.phoi_hop_id WHERE s.attempt_id = ? ORDER BY p.id', x.m1), all(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? ORDER BY id`, x.m1)]);
    const truoc = cua(), r = x.cuoi(), cho = dongThay(x.m1);
    assert(cho > 1, `ca vô nghĩa: ${cho} việc MT1 bị thay`);
    const moi = caseMo(x.m2).find((c) => c.topic === 'writing1')?.id;
    assert(moi, 'ca vô nghĩa: MT2 không sinh Case Writing 1');
    lam(() => cases.recordIntervention(P.admin, moi, { kind: 'other_proposal', ghiRoKhac: 'Viết lại bài', description: 'Luyện viết thêm' }));
    thu(() => {
      const kq = hoanTac(r.dao);
      bang([oCua(x.m2, 'writing1').band, cua() === truoc], [null, true], `việc MT1 sau Hoàn tác: ${cua()} ≠ ${truoc}`);
      assert(one(`SELECT 1 FROM case_interventions WHERE case_id = ? AND description LIKE '%Luyện viết thêm%' AND status != 'cancelled'`, moi), `PA người khác thêm còn: ${JSON.stringify(kq)}`);
      x.cuoi();
      bang(dongThay(x.m1), cho, 'chốt lại');
    })();
    /* Người khác tự khôi phục một bước rồi làm xong: Hoàn tác không đè lên. */
    const b = viecCua(x.m1).find((v) => v.ly === 'system_thay_mt')!;
    chay(`UPDATE sos_coordination_actions SET status = 'done', remove_reason_code = NULL, note = 'đã làm' WHERE id = ?`, b.id);
    hoanTac(r.dao);
    bang([viecCua(x.m1).find((v) => v.id === b.id)!.status, dongThay(x.m1)], ['done', 0], 'bước người khác đã làm giữ, bước còn lại mở');
  }));
  check('D62c-6 · hộp nhập điểm mở ở phía phải màn thì thông báo Hoàn tác sang góc trái dưới, không che nút của hộp (đọc mã web)', () => {
    assert(web('modules/fasttrack/HopNhapDiemHop.tsx').includes("toggleAttribute('data-lan-toast'"), 'hộp không đánh dấu');
    assert(/body:has\(\[data-lan-toast\]\) \.vung-toast \{[^}]*right: auto; left: 1rem/.test(web('index.css')), 'index.css không dời thông báo');
  });
  check('D62c-7 · lưu đổi giữa 4 tiêu chí và chỉ Band thì ô không bị dựng lại, hộp nhập ở lại: thẻ tiêu chí luôn bọc ô, có tiêu chí hay không (đọc mã web)', () => {
    const lop = web('modules/classes/BangHoSoLop.tsx'), mt = web('modules/classes/BangMockTest.tsx');
    const the = lop.slice(lop.indexOf('export function TheTieuChi'), lop.indexOf('function DongTieuChi'));
    assert(!/return <>\{children\}<\/>/.test(the) && /re && dong\.length > 0/.test(the), 'TheTieuChi đổi khung khi hết tiêu chí');
    assert(/onMouseEnter=\{vao\}/.test(the) && /onFocus=\{vao\}/.test(the) && /neo\.current\?\.contains\(e\.target/.test(the), 'thẻ tiêu chí đè lên hộp đang mở');
    assert(!/\? <TheTieuChi[^\n]*: (nut|so \?\?)/.test(mt + lop), 'nơi gọi bọc thẻ tuỳ có tiêu chí');
    bang((mt.match(/<NutDiemMt /g) ?? []).length, 1, 'mọi ô nhập của bảng Mock Test đi chung một khung');
  });
  check('D62c-8 · chấm bù ở ô "chưa chấm" xong ô đổi thành điểm, hộp nhập vẫn ở lại: hộp do cả khối giữ, không do ô (đọc mã web)', () => {
    const nut = web('modules/fasttrack/NutDiemMt.tsx'), bu = nut.slice(nut.indexOf('export const OChuaChamMt') >= 0 ? nut.indexOf('export const OChuaChamMt') : nut.indexOf('export function OChuaChamMt'));
    assert(/export function KhungGiuHop/.test(nut) && /useContext\(GiuHop\)/.test(bu), 'ô "chưa chấm" tự giữ hộp');
    for (const [tep, khoi] of [['modules/classes/BangMockTest.tsx', '<section className="card bang-mt'], ['modules/students/StudentDetailPage.tsx', '<DiemKyNang '], ['modules/students/hoSo/KhungThiThat.tsx', '<div className={`hs-ht hs-tk-bang']]) {
      const ma = web(tep), o = ma.indexOf(khoi);
      assert(o > 0 && /<KhungGiuHop[^>]*>\s*$/.test(ma.slice(0, o)), `${tep}: ${khoi} chưa nằm trong KhungGiuHop`);
    }
    assert(/!anchor\.isConnected/.test(web('modules/fasttrack/HopNhapDiemHop.tsx')), 'ô mở hộp mất thì hộp nhảy về góc màn');
  });
  check('D62c-5f · nhập điểm vào ô từng ghi vắng thì tin "n HV vắng" của BPXL bớt HV đó; Hoàn tác trả lại, kể cả khi HV khác vừa vắng thêm ở giữa', thu(() => {
    const T1 = addDays(T2, -7), khoa = `vang_lop:${FT}:${T1}`;
    const vang = (h: any) => { const m = h.luot(1, addDays(T2, 7)); chay(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_at, no_show_settled_at, entered_at, entered_by) VALUES (?, 'listening', ?, '2026-12-01T03:00:00.000Z', '2026-12-01T03:00:00.000Z', '2026-12-01T03:00:00.000Z', ?)`, m, pid(T1), HEAD.userId); lam(() => tv.baoVangMoi(FT, T1, m, 'listening', TODAY)); return m; };
    const hvTin = () => { const r = one('SELECT hv FROM notifications WHERE dedup_key = ?', khoa); return r ? (JSON.parse(r.hv) as number[]).sort((x, y) => x - y) : []; };
    const a = hvFt(), m = vang(a), co = hvTin();
    assert(co.includes(a.sid), `ca vô nghĩa: tin vắng ${co}`);
    const luu = () => nhap(m, 'listening', { rawScore: 20 });
    thu(() => { luu(); assert(!hvTin().includes(a.sid), 'ca vô nghĩa: nhập điểm mà tin vẫn kể HV'); })();
    bang(vong(luu, 'ô từng vắng'), [], 'lệch');
    chay('DELETE FROM assessment_scores WHERE attempt_id = ?', m); const n = hvFt(), m1 = vang(n), r = nhap(m1, 'listening', { rawScore: 20 }), b = hvFt();
    vang(b);
    hoanTac(r.dao);
    bang([hvTin().includes(n.sid), hvTin().includes(b.sid)], [true, true], 'hai HV cùng còn trong tin');
  }));
}
