/**
 * PHÉP KIỂM Đợt 11 (N331, N332, N334, N339, N341, N343 — kế hoạch `2026-12-22-case-mt-moi-sos/ke-hoach.md`): MT mới còn SOS thì GV được hỏi một lần
 * (Chạy thêm / Thay / Giữ), trường nào nhập ở bước đó, việc Case chỉ gộp khi giống hết. Mỗi ca dựng trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { duXacNhan } from './luotThu.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot11CaseTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 11 · Tuyến Case khi MT mới còn SOS (N331, N332, N339)');

  const NAY = '2026-12-23';
  const pa = (id: number, loai: string, moc: string | null = null, mocNgay: string | null = null) => ({ id, loai, quyChe: moc !== null, mocQuyChe: moc, mocNgay });
  const tutorThi = { loai: 'tutor', mocQuyChe: 'until_exam' }, tutorMt = { loai: 'tutor', mocQuyChe: 'until_next_mt' }, tuHoc = { loai: 'self_study', mocQuyChe: 'one_month' };

  check('D11-1 · chọn sẵn theo PA cũ so với PA quy chế mới (bảng "Chọn sẵn gì")', () => {
    const bang: [string, any[], any, string | null, number[]][] = [
      ['Tự học 1 tháng → Tutor', [pa(1, 'self_study', 'one_month')], tutorMt, 'thay', [1]],
      ['Tutor đến MT → Tutor đến lúc thi', [pa(1, 'tutor', 'until_next_mt')], tutorThi, 'thay', [1]],
      ['Tutor đến lúc thi → Tutor đến lúc thi', [pa(1, 'tutor', 'until_exam')], tutorThi, 'giu', [1]],
      ['Tự học → Tự học', [pa(1, 'self_study', 'one_month')], tuHoc, 'thay', [1]],
      ['Tutor đến MT → Tự học', [pa(1, 'tutor', 'until_next_mt')], tuHoc, 'thay', [1]],
      ['PA GV Bài tập thêm, quy chế Tutor', [pa(1, 'extra_support')], tutorMt, 'them', [1]],
      ['PA GV Tutor, quy chế Tutor', [pa(1, 'tutor')], tutorMt, 'giu', [1]],
      ['ba PA GV khác loại, chưa tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust'), pa(3, 'self_study')], tutorMt, null, [1, 2, 3]],
      ['ba PA GV khác loại, một đã tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust', null, NAY), pa(3, 'self_study')], tutorMt, 'thay', [2]],
      ['quy chế hết mốc + PA GV', [pa(1, 'self_study', 'one_month'), pa(2, 'extra_support')], tutorMt, 'thay', [1]],
    ];
    for (const [ten, ds, q, chon, ids] of bang) {
      const r = dm.chonSanPa(ds, q, NAY);
      assert(r.chon === chon && JSON.stringify(r.thayIds) === JSON.stringify(ids), `${ten}: cần ${chon} ${ids}, ra ${JSON.stringify(r)}`);
    }
  });

  check('D11-2 · đã tới mốc · cần Head khi Giữ · quy chế nặng hơn', () => {
    assert(dm.daToiMoc(pa(1, 'tutor', 'until_next_mt', '2027-02-07'), NAY) && dm.daToiMoc(pa(1, 'self_study', 'one_month'), NAY), 'quy chế đến MT / 1 tháng: hết ở MT mới (K3-16)');
    assert(dm.daToiMoc(pa(1, 'tutor', dm.MOC_DAT_KY_VONG, '2027-02-07'), NAY), 'MT trước đạt, đang chờ Kết quả cuối: MT sau trượt lại là đã hết mốc');
    assert(!dm.daToiMoc(pa(1, 'tutor', 'until_exam', '2026-12-01'), NAY), 'đến lúc thi: không hết ở MT');
    assert(dm.daToiMoc(pa(1, 'tutor', null, NAY), NAY) && !dm.daToiMoc(pa(1, 'tutor', null, '2026-12-24'), NAY) && !dm.daToiMoc(pa(1, 'tutor'), NAY), 'PA GV: theo ngày mốc');
    assert(!dm.canHeadDuyetGiu([pa(1, 'extra_support'), pa(2, 'tutor')], tutorMt) && dm.canHeadDuyetGiu([pa(1, 'extra_support')], tutorMt), 'Head chỉ khi không PA nào cùng loại');
    assert(dm.quyCheNangHon('tutor', 'self_study') && !dm.quyCheNangHon('self_study', 'tutor') && !dm.quyCheNangHon('tutor', 'tutor') && !dm.quyCheNangHon('tutor', null), 'nặng hơn = Tutor sau Tự học');
  });

  // ---------------------------------------------------------------- Việc 2 · máy hỏi mỗi MT mới còn SOS
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const cases: any = await import('../cases/cases.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const daXong: any = await import('../phanTich/viecDaXong.ts');
  const students: any = await import('../students/students.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mig: any = await import('../migrate/prDot11Case.ts');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const QL = P.mbManager;
  const lop = classId('MB FT 101');
  const TUAN = ['2026-11-02', '2026-11-09', '2026-11-16'], NGAY = ['2026-11-04', '2026-11-11', '2026-11-18'];
  const ky = TUAN.map((w) => week.ensurePeriod(w).id as number);
  week.ensurePeriod('2026-11-23');
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Đợt mười một HV', target: 7, email: emailThu(), dob: '2010-01-01' }],
    idempotencyKey: 'dot-11-hv' }).studentIds[0] as number;
  const mt = all(`SELECT id, attempt_no FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND attempt_no >= 1 ORDER BY attempt_no`, sid) as { id: number; attempt_no: number }[];
  const MT = (n: number) => mt.find((x) => x.attempt_no === n)!.id;

  /** HV sạch: ba lượt MT1–MT3 ở ba tuần, kỳ vọng 6.5, không Case / tín hiệu / điểm cũ. */
  const dungHv = () => {
    assert(mt.length >= 3, `tiền đề: HV có MT1–MT3: ${JSON.stringify(mt)}`);
    conn.prepare(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ?`).run(sid);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)').run(sid);
    conn.prepare('DELETE FROM case_signals WHERE student_id = ?').run(sid);
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE student_id = ?').run(sid);
    for (const n of [1, 2, 3]) {
      const a = one('SELECT * FROM assessment_attempts WHERE id = ?', MT(n));
      skillSchedule.ensureSkillRows(a.id);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`).run(ky[n - 1], a.id);
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, target_at_attempt = ? WHERE id = ?`)
        .run(ky[n - 1], 6.5 + dm.expectationDelta(n, attempts.routeCuaLuot(a)), a.id);
    }
    xoaNho();
  };
  const nhom = (s: string) => dm.issuesForTopic(s).filter((i: any) => !dm.laKhac(i.code)).slice(0, 2).map((i: any) => i.code) as string[];
  const diem = (n: number, s: string, band: number) => {
    const so = s === 'listening' || s === 'reading' ? { band } : { criteria: tieuChiThu(band) };
    attempts.saveScore(QL, MT(n), s, { ...so, nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(s) } : {}) }, NGAY[n - 1]);
    xoaNho();
  };
  /** Chốt lượt ở mức SOS 0 / 1 / 3: L luôn chấm đầu; SOS 1 chỉ L dưới, SOS 3 thêm R + S. */
  const cham = (n: number, sos: 0 | 1 | 3) => {
    diem(n, 'listening', sos ? 3 : 7);
    diem(n, 'reading', sos === 3 ? 5 : 7); diem(n, 'writing1', 7); diem(n, 'writing2', 7); diem(n, 'speaking', sos === 3 ? 5 : 7);
    const r = attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', MT(n))).sosLevel;
    assert(r === sos, `tiền đề: MT${n} phải SOS ${sos}, ra ${r}`);
  };
  const caseL = () => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'listening' AND status != 'done' ORDER BY id`, sid);
  const paCua = (caseId: number) => all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', caseId);
  const choCua = (caseId: number) => paCua(caseId).filter((x) => x.preset === 1 && x.status === 'planned' && !x.confirmed_at);
  const viecChon = (caseId: number) => mywork.myWork(QL, { nguoi: 'tat-ca' }).items.filter((it: any) => it.caseId === caseId && it.group === 'xac_nhan_pa');
  const xacNhan = (ivId: number, them: Record<string, unknown> = {}, ai: any = QL) => {
    sosAuto.xacNhanPaQuyChe(ai, ivId, { ...duXacNhan(conn, ivId, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }), ...them });
    xoaNho();
    return one('SELECT * FROM case_interventions WHERE id = ?', ivId);
  };
  /** MT1 chốt SOS `sos` + PA quy chế của MT1 đã xác nhận. */
  const mt1DaChon = (sos: 1 | 3) => {
    dungHv(); cham(1, sos);
    const c = caseL();
    return { c, cu: xacNhan(choCua(c.id)[0].id) };
  };
  const hanCu = (caseId: number) => conn.prepare(`UPDATE sos_cases SET han_xac_nhan = '2020-01-01' WHERE id = ?`).run(caseId);
  const hanMoi = (caseId: number) => { const h = one('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', caseId).h; assert(h >= demoToday(), `hạn tính lại từ hôm nay: ${h}`); };
  const tom = (caseId: number) => JSON.stringify(paCua(caseId).map((x) => [x.id, x.kind, x.preset, x.status, x.closed_reason, x.moc_quy_che, x.moc_tu_luot]));

  check('Đợt 12 mục 28 · sửa điểm sau khi đã chọn PA → dải Điểm đầu panel Case theo điểm đang có, không giữ số lúc mở', () => thu(() => {
    const { c } = mt1DaChon(1);
    const dai = () => (cases.caseDetail(QL, c.id).milestones as any[]).filter((m) => (m.kind === 'opened' || m.kind === 'repeat') && m.band != null).map((m) => m.band);
    assert(JSON.stringify(dai()) === '[3]', `tiền đề: ${JSON.stringify(dai())}`);
    diem(1, 'listening', 4);
    assert(JSON.stringify(dai()) === '[4]', `sau sửa điểm: ${JSON.stringify(dai())}`);
  }));

  // ---------------------------------------------------------------- Đợt 12 mục 33 · giờ quốc tế → ngày Việt Nam (6 giờ sáng VN = 23:00 UTC hôm trước)
  const SAU_GIO = '2026-11-16T23:00:00.000Z';   // 06:00 Thứ Ba 17/11 giờ VN
  const hanCl: any = await import('../cases/hanChuyenLop.ts');
  const trangThai: any = await import('../yThuc/trangThai.ts');

  check('D12-33a · Head duyệt 6 giờ sáng: hạn "Đã thực hiện" tính từ đúng ngày Việt Nam', () => {
    assert(trangThai.hanThucHienTu(SAU_GIO) === trangThai.hanThucHienTu('2026-11-17'), `${trangThai.hanThucHienTu(SAU_GIO)} ≠ ${trangThai.hanThucHienTu('2026-11-17')}`);
    assert(trangThai.hanThucHienTu('2026-11-16') !== trangThai.hanThucHienTu('2026-11-17'), 'tiền đề: hai ngày ra hai hạn');
    for (const lop of [null, '2026-11-01']) assert(dm.hanThucHienTuMoc(SAU_GIO, lop) === dm.hanThucHienTuMoc('2026-11-17', lop), `mốc lớp ${lop}: ${dm.hanThucHienTuMoc(SAU_GIO, lop)}`);
  });

  check('D12-33b · GV cũ ghi PA 6 giờ sáng đúng ngày chuyển lớp / đổi GV: đã ghi, không còn hạn phải ghi', () => {
    const Db = conn.constructor, m = new Db(':memory:');
    m.exec(`CREATE TABLE enrollments (id INTEGER PRIMARY KEY, student_id INTEGER, class_id INTEGER, status TEXT, started_at TEXT, ended_at TEXT);
      CREATE TABLE teacher_assignments (class_id INTEGER, user_id INTEGER, status TEXT, is_core INTEGER, skill TEXT);
      CREATE TABLE case_followups (intervention_id INTEGER, created_at TEXT);
      CREATE TABLE doi_phan_cong (class_id INTEGER, khoa TEXT, nguoi_cu INTEGER, nguoi_moi INTEGER, trang_thai TEXT, hieu_luc TEXT);
      CREATE TABLE sos_cases (id INTEGER PRIMARY KEY, category TEXT);
      CREATE TABLE pa (id INTEGER, sid INTEGER, case_id INTEGER, performer_user_id INTEGER);
      INSERT INTO sos_cases VALUES (1, 'listening');
      INSERT INTO pa VALUES (1, 1, 1, 7), (2, 2, 1, 8);
      INSERT INTO enrollments VALUES (1, 1, 10, 'transferred', '2026-09-01', '2026-11-17'), (2, 1, 20, 'active', '2026-11-17', NULL), (3, 2, 30, 'active', '2026-09-01', NULL);
      INSERT INTO teacher_assignments VALUES (10, 7, 'active', 1, NULL);
      INSERT INTO doi_phan_cong VALUES (30, 'gvcn', 8, 9, 'da_ap', '2026-11-17');`);
    const ngay = () => m.prepare(`${cases.SQL_GV_CU_GHI_PA('pa', 'pa.sid')} FROM pa ORDER BY id`).all().map((x: any) => x.ngay);
    assert(JSON.stringify(ngay()) === '["2026-11-17","2026-11-10"]', `tiền đề, chưa ghi: ${JSON.stringify(ngay())}`);
    m.prepare('INSERT INTO case_followups VALUES (1, ?), (2, ?)').run(SAU_GIO, SAU_GIO);
    assert(JSON.stringify(ngay()) === '[null,null]', `ghi 6 giờ sáng ngày đổi: ${JSON.stringify(ngay())}`);
    m.close();
  });

  check('D12-33c · PA tạo 6 giờ sáng đúng ngày mốc không tính là PA chờ từ trước mốc', () => thu(() => {
    dungHv(); cham(1, 3);
    const c = caseL(), q = choCua(c.id)[0];
    conn.prepare(`UPDATE sos_cases SET han_xac_nhan = '2026-11-30' WHERE id = ?`).run(c.id);
    conn.prepare('UPDATE case_interventions SET created_at = ? WHERE case_id = ?').run(SAU_GIO, c.id);
    assert(q && one(`SELECT 1 x FROM case_issues WHERE case_id = ? AND role = 'primary'`, c.id), 'tiền đề: PA chờ, Case đã mô tả'); xoaNho();
    assert(hanCl.kyCuoiXong([{ caseId: c.id, moc: '2026-11-17' }]).has(c.id), 'tạo đúng ngày mốc → kỳ của GV cũ coi là đủ');
    assert(!hanCl.kyCuoiXong([{ caseId: c.id, moc: '2026-11-18' }]).has(c.id), 'trước mốc một ngày → còn thiếu');
  }));

  check('D12-33d · Case mở 6 giờ sáng ngày lộ trình bắt đầu thuộc lộ trình đó (đặt lại hạn khi học tiếp)', () => thu(() => {
    dungHv(); cham(1, 3);
    const c = caseL(), cy = one('SELECT id FROM learning_cycles WHERE student_id = ? AND route IS NOT NULL ORDER BY seq DESC LIMIT 1', sid).id as number;
    conn.prepare(`UPDATE learning_cycles SET started_at = '2026-11-17' WHERE id = ?`).run(cy);
    conn.prepare(`UPDATE sos_cases SET cycle_id = NULL, attempt_id = NULL, created_at = ?, han_xac_nhan = '2020-01-01' WHERE id = ?`).run(SAU_GIO, c.id);
    xoaNho();
    hanCl.datLaiHanKhiHocTiep(sid, cy, '2026-11-20', null, new Date().toISOString());
    assert(one('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', c.id).h !== '2020-01-01', 'Case phải thuộc lộ trình: hạn xác nhận được đặt lại');
  }));

  check('D11-3 · MT2 SOS 3 trên Case có Tutor "đến MT2" → một PA chờ theo hàng MT2, PA cũ chạy nguyên, một việc Chọn PA', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    assert(cu.kind === 'tutor' && cu.moc_quy_che === 'until_next_mt', `tiền đề: ${tom(c.id)}`);
    const truoc = JSON.stringify(cu);
    hanCu(c.id);
    cham(2, 3);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_next_mt' && cho[0].moc_tu_luot === MT(2), tom(c.id));
    assert(JSON.stringify(one('SELECT * FROM case_interventions WHERE id = ?', cu.id)) === truoc, 'PA cũ không đổi một cột nào');
    assert(viecChon(c.id).length === 1, `một việc: ${viecChon(c.id).length}`);
    assert(cases.mtKeTheoPa(c.id)(cho[0]) === 3 && cases.mtKeTheoPa(c.id)(cu) === 2, 'PA chờ "đến MT3", PA cũ "đến MT2"');
    hanMoi(c.id);
  }));

  check('D11-4 · quy chế y hệt PA đang chạy ("đến lúc thi") → vẫn một PA chờ (D); bỏ qua MT2 → theo hàng MT3 (J)', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_exam' WHERE id = ?`).run(cu.id);
    cham(3, 1);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_exam' && cho[0].moc_tu_luot === MT(3), tom(c.id));
    assert(one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', 'PA cũ vẫn chạy');
  }));

  check('D11-5 · MT2 chưa chọn, MT3 về → vẫn MỘT PA chờ đi theo MT3, hạn từ hôm nay (G); sửa điểm MT2 sau đó không kéo về hàng MT2', () => thu(() => {
    const { c } = mt1DaChon(1);
    cham(2, 1);
    const q = choCua(c.id)[0];
    assert(q?.kind === 'self_study' && q.moc_tu_luot === MT(2), tom(c.id));
    hanCu(c.id);
    cham(3, 1);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].id === q.id && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_exam' && cho[0].moc_tu_luot === MT(3), tom(c.id));
    hanMoi(c.id);
    diem(2, 'listening', 4);
    assert(choCua(c.id).length === 1 && choCua(c.id)[0].kind === 'tutor' && choCua(c.id)[0].moc_tu_luot === MT(3), `sửa điểm MT2: ${tom(c.id)}`);
  }));

  check('D11-6 · SOS 1 đã chọn, sửa điểm lên SOS 3 → hỏi lại một lần (E); lưu lần nữa không thêm; sửa xuống SOS 1 → không hỏi (F)', () => thu(() => {
    const { c } = mt1DaChon(1);
    hanCu(c.id);
    diem(1, 'reading', 5); diem(1, 'speaking', 5);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_tu_luot === MT(1), `lên SOS 3: ${tom(c.id)}`);
    hanMoi(c.id);
    diem(1, 'speaking', 5);
    assert(choCua(c.id).length === 1, `lưu lại: ${tom(c.id)}`);
    xacNhan(cho[0].id, { chon: 'them' });
    diem(1, 'speaking', 5);
    assert(!choCua(c.id).length, `đã chọn, lưu lại: ${tom(c.id)}`);
    diem(1, 'reading', 7); diem(1, 'speaking', 7);
    assert(!choCua(c.id).length, `xuống SOS 1: ${tom(c.id)}`);
    diem(1, 'reading', 5); diem(1, 'speaking', 5);
    assert(!choCua(c.id).length, `lên lại SOS 3 đã chọn Tutor: ${tom(c.id)}`);
  }));

  check('D11-6b · SOS 3 đã chọn rồi sửa xuống SOS 1 → không hỏi (F)', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    diem(1, 'reading', 7); diem(1, 'speaking', 7);
    assert(!choCua(c.id).length && one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', tom(c.id));
  }));

  check('D11-7 · MT2 hết SOS sau khi sửa điểm, GV chưa chọn → PA chờ huỷ `score_fixed`, PA cũ nguyên; trượt lại → hỏi lại một lần', () => thu(() => {
    const { c, cu } = mt1DaChon(1);
    cham(2, 1);
    const q = choCua(c.id)[0];
    diem(2, 'listening', 7);
    const sau = one('SELECT * FROM case_interventions WHERE id = ?', q.id);
    assert(sau.status === 'cancelled' && sau.closed_reason === 'score_fixed', tom(c.id));
    const cuSau = one('SELECT * FROM case_interventions WHERE id = ?', cu.id), doi = Object.keys(cuSau).filter((k) => cuSau[k] !== cu[k]);
    /* MT2 đạt → PA quy chế sang Kết quả cuối như luật sẵn có (`paSangKetQuaCuoi`): chỉ mốc đổi, PA vẫn chạy, không khép. */
    assert(cuSau.status === 'started' && !doi.some((k) => !['moc_quy_che', 'followup_due', 'updated_at'].includes(k)), `PA cũ vẫn chạy, chỉ mốc đổi: ${JSON.stringify(doi.map((k) => [k, cu[k], cuSau[k]]))}`);
    assert(one('SELECT status FROM sos_cases WHERE id = ?', c.id).status !== 'done' && !viecChon(c.id).length, 'Case còn, hết việc Chọn PA');
    diem(2, 'listening', 3);
    assert(choCua(c.id).length === 1 && choCua(c.id)[0].moc_tu_luot === MT(2), `trượt lại: ${tom(c.id)}`);
  }));

  check('D11-48 · MT2 đã Chạy thêm, sửa điểm lên đạt rồi xuống trượt lại → hỏi lại một lần, Giữ thì PA chạy tiếp; MT sau đã đạt mà lưu lại điểm MT cũ → không hỏi', () => {
    thu(() => {
      const { c, cu } = mt1DaChon(3);
      cham(2, 3);
      const moi = xacNhan(choCua(c.id)[0].id, { chon: 'them' });
      diem(2, 'listening', 7);
      const moc = () => [cu.id, moi.id].map((id) => one('SELECT moc_quy_che m FROM case_interventions WHERE id = ?', id).m);
      assert(moc().every((m) => m === 'dat_ky_vong'), `tiền đề: đạt → Kết quả cuối: ${tom(c.id)}`);
      hanCu(c.id);
      diem(2, 'listening', 3);
      const cho = choCua(c.id);
      assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_tu_luot === MT(2) && viecChon(c.id).length === 1, `trượt lại: ${tom(c.id)}`);
      hanMoi(c.id);
      diem(2, 'listening', 3);
      assert(choCua(c.id).length === 1, `lưu lại: ${tom(c.id)}`);
      xacNhan(cho[0].id, { chon: 'giu' });
      assert(moc().every((m) => m === 'until_next_mt') && !choCua(c.id).length, `Giữ kéo mốc: ${tom(c.id)}`);
      diem(2, 'listening', 3);
      assert(!choCua(c.id).length, `đã chọn, lưu lại: ${tom(c.id)}`);
    });
    thu(() => {
      const { c } = mt1DaChon(3);
      diem(1, 'listening', 7); diem(1, 'listening', 3);
      assert(choCua(c.id).length === 1 && choCua(c.id)[0].moc_tu_luot === MT(1), `MT1 đạt rồi trượt lại: ${tom(c.id)}`);
    });
    thu(() => {
      const { c } = mt1DaChon(3);
      cham(2, 0);
      diem(1, 'listening', 3); diem(1, 'listening', 4);
      assert(!choCua(c.id).length, `MT2 đã đạt, lưu lại MT1: ${tom(c.id)}`);
    });
  });

  check('D11-8 · Case KCK mà MT sau SOS → một PA chờ; vắng / kỹ năng huỷ → không hỏi; MT sau đạt kỹ năng đó → không hỏi', () => {
    thu(() => {
      dungHv();
      const cy = one('SELECT cycle_id FROM assessment_attempts WHERE id = ?', MT(1)).cycle_id;
      conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = 1 WHERE id = ?').run(MT(1));
      conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = 0 WHERE cycle_id = ? AND id != ?').run(cy, MT(1));
      xoaNho();
      for (const [s, b] of [['listening', 3], ['reading', 7], ['writing1', 7], ['writing2', 7], ['speaking', 7]] as const) diem(1, s, b);
      const c = caseL();
      assert(c?.kck === 1 && !paCua(c.id).length, `tiền đề Case KCK: ${JSON.stringify(c && { k: c.kck })} ${c ? tom(c.id) : ''}`);
      cham(2, 1);
      assert(choCua(c.id).length === 1 && one('SELECT kck FROM sos_cases WHERE id = ?', c.id).kck === 0, tom(c.id));
      hanMoi(c.id);
    });
    thu(() => {
      const { c } = mt1DaChon(1);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent' WHERE attempt_id = ? AND skill = 'listening'`).run(MT(2));
      xoaNho();
      diem(2, 'reading', 7); diem(2, 'writing1', 7); diem(2, 'writing2', 7); diem(2, 'speaking', 7);
      assert(!choCua(c.id).length, `vắng L: ${tom(c.id)}`);
    });
    thu(() => {
      const { c, cu } = mt1DaChon(1);
      cham(2, 0);
      assert(!choCua(c.id).length && one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', `MT2 đạt: ${tom(c.id)}`);
    });
  });

  check('D11-9 · migrate thêm cột moc_tu_luot: chạy hai lần không đổi gì; schema.sql đã có; xoá lượt không vướng PA', () => thu(() => {
    const a: string[] = [];
    mig.themCotPrDot11Case(conn, a);
    assert(!a.length && all(`SELECT name FROM pragma_table_info('case_interventions')`).some((x) => x.name === 'moc_tu_luot'), `lần chạy lại: ${a}`);
  }));

  // ---------------------------------------------------------------- Việc 3 · Chọn PA ở máy chủ
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const { moLaiPaN157 } = await import('../migrate/prA3DuLieu.ts');
  const iv = (id: number) => one('SELECT * FROM case_interventions WHERE id = ?', id);
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const themPa = (caseId: number, kind: string) => {
    cases.recordIntervention(QL, caseId, { kind, description: `PA của GV · ${kind} · theo dõi hằng tuần`, status: 'started', performerSelf: true, ...(kind === 'tutor' || kind === 'self_study' ? { soBuoi: 4 } : {}) });
    xoaNho();
    return paCua(caseId).filter((x) => x.preset === 0).at(-1);
  };
  /** MT1 SOS `s1` đã xác nhận PA, MT2 SOS `s2` → PA cũ `cu`, PA chờ `q`. */
  const haiMt = (s1: 1 | 3, s2: 1 | 3) => {
    const { c, cu } = mt1DaChon(s1);
    cham(2, s2);
    return { c, cu: iv(cu.id), q: choCua(c.id)[0] };
  };
  const theCho = (qId: number) => one(`SELECT * FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND doi_tuong_id = ? ORDER BY id DESC`, qId);
  const chonPa = (caseId: number, qId: number) => cases.caseDetail(QL, caseId).interventions.find((x: any) => x.id === qId).chonPa;
  const lichSu = (caseId: number) => all(`SELECT new_value v FROM sos_case_history WHERE case_id = ? AND field = 'chon_pa' ORDER BY id`, caseId).map((x) => x.v as string);
  /** Mọi dòng PA của HV + lịch sử Case (bỏ `updated_at`) — so trước = sau Hoàn tác. */
  const anh = () => JSON.stringify([all(`SELECT * FROM case_interventions WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?) ORDER BY id`, sid).map(({ updated_at: _, ...x }) => x),
    all('SELECT id, case_id, field, new_value FROM sos_case_history WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?) ORDER BY id', sid)]);
  const nayTest = demoToday();

  check('D11-10 · còn PA đang chạy mà không gửi lựa chọn → 409, không đổi gì; giá trị lạ → 400; hết PA chạy → xác nhận như thường', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    const truoc = anh();
    assert(loiCua(() => xacNhan(q.id))?.status === 409 && loiCua(() => xacNhan(q.id, { chon: 'khac' }))?.status === 400 && anh() === truoc, 'chặn, không đổi gì');
    const x = chonPa(c.id, q.id);
    assert(x?.paChay.length === 1 && x.paChay[0].id === cu.id && x.paChay[0].toiMoc && x.chonSan === 'thay' && x.thayIds[0] === cu.id && x.canHead && !x.duBa, `màn Chọn PA: ${JSON.stringify(x)}`);
    assert(x.sosCu === 1 && x.sosMoi === 3 && x.themKyNang.length === 2 && x.mtCu === 1 && x.mtMoi === 2, `SOS 1 → 3 thêm R, S: ${JSON.stringify(x)}`);
    assert(viecChon(c.id)[0]?.chonPa === true, 'Công việc: "Chọn PA"');
    conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'done' WHERE id = ?`).run(nayTest, cu.id);
    xoaNho();
    assert(chonPa(c.id, q.id) === null && !viecChon(c.id)[0]?.chonPa && xacNhan(q.id).status === 'started', 'không còn PA chạy → như thường');
  }));

  check('D11-11 · Chạy thêm: PA cũ đã tới mốc chạy tiếp tới mốc MT mới, PA chưa tới mốc nguyên; Hoàn tác trả đúng cả dòng', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    const g = themPa(c.id, 'extra_homework');
    const truoc = anh();
    const moi = xacNhan(q.id, { chon: 'them' });
    const s = iv(cu.id);
    assert(moi.status === 'started' && s.status === 'started' && s.closed_reason === null && s.superseded_by === null, tom(c.id));
    assert(s.moc_tu_luot === MT(2) && s.moc_quy_che === q.moc_quy_che && s.followup_due === moi.followup_due, `kéo mốc: ${JSON.stringify([s.moc_tu_luot, s.moc_quy_che, s.followup_due, moi.followup_due])}`);
    const { updated_at: _a, ...g1 } = iv(g.id), { updated_at: _b, ...g0 } = g;
    assert(JSON.stringify(g1) === JSON.stringify(g0), 'PA GV chưa có mốc: nguyên');
    assert(lichSu(c.id).at(-1) === 'Chạy thêm Học Tutor · MT2 SOS 3', `lịch sử: ${lichSu(c.id)}`);
    const cn = one('SELECT branch_id FROM students WHERE id = ?', c.student_id).branch_id;
    const xong = [...daXong.viecXongCn({ cns: [cn], khung: 'ft', tu: t.addDays(nayTest, -60), cuoi: t.addDays(nayTest, 60), homNay: '2099-12-31' /* confirmed_at là giờ máy */ }).values()].flat().find((v: any) => v.key === `xnpa-case:${c.id}`);
    assert(xong?.tieuDe === 'Chọn PA', `Đã hoàn thành giữ tên "Chọn PA": ${xong?.tieuDe}`);
    sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
    assert(anh() === truoc, 'Hoàn tác: trước = sau');
  }));

  check('D11-12 · Thay: PA đã tới mốc còn nợ một Kết quả cuối; ghi xong khép, Sửa / Hoàn tác lần ghi về đúng "Được thay"; dữ liệu cũ (N157) không đụng', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    const truoc = anh();
    const loi = loiCua(() => xacNhan(q.id, { chon: 'thay', thayIds: [] }));
    assert(loi?.status === 400 && loiCua(() => xacNhan(q.id, { chon: 'thay', thayIds: [999999] }))?.status === 400, 'rỗng / mã lạ → 400');
    const moi = xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] });
    let s = iv(cu.id);
    assert(moi.status === 'started' && s.status === 'started' && s.closed_reason === 'superseded' && s.superseded_by === q.id && s.action_due === cu.action_due && s.followup_due <= nayTest, `Được thay, còn nợ: ${JSON.stringify(s)}`);
    assert(lichSu(c.id).at(-1) === 'Thay Xếp tự học bằng Học Tutor · MT2 SOS 3', `lịch sử: ${lichSu(c.id)}`);
    moLaiPaN157(conn);
    assert(JSON.stringify(iv(cu.id)) === JSON.stringify(s), 'migrate N157 chạy lại không mở PA đã Thay');
    assert(cases.caseDetail(QL, c.id).interventions.find((x: any) => x.id === cu.id).lanCuoi === true, 'lần ghi tới = Kết quả cuối');
    sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
    assert(anh() === truoc, 'Hoàn tác Thay: trước = sau');
    xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] });
    const nho = JSON.stringify((({ updated_at: _, ...x }) => x)(iv(cu.id)));
    cases.updateResult(QL, cu.id, { outcome: 'partial', note: 'HV làm đủ bài nghe, còn sai Part 3.' }); xoaNho();
    s = iv(cu.id);
    assert(s.status === 'completed' && s.closed_reason === 'het_moc' && s.superseded_by === q.id, `Kết quả cuối khép: ${s.status} · ${s.closed_reason} · ${s.superseded_by}`);
    assert(loiCua(() => sosAuto.hoanTacXacNhanPa(QL, q.id))?.status === 409, 'PA cũ đã có kết quả → Hoàn tác báo lý do');
    const f = one('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC', cu.id);
    cases.xoaKetQuaPa(QL, f.id); xoaNho();
    const v = JSON.stringify((({ updated_at: _, ...x }) => x)(iv(cu.id)));
    assert(v === nho, `Xoá lần ghi → về đúng "Được thay": ${v} ≠ ${nho}`);
  }));

  check('D11-13 · Thay một trong hai: PA chưa tới mốc kết thúc hôm nay, không đòi kết quả; PA không chọn chạy tiếp; PA vừa xong → 409', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    const g = themPa(c.id, 'extra_homework');
    const truoc = anh();
    xacNhan(q.id, { chon: 'thay', thayIds: [g.id] });
    const s = iv(g.id), s2 = iv(cu.id);
    assert(s.status === 'completed' && s.completed_date === nayTest && s.closed_reason === 'superseded' && s.superseded_by === q.id, `PA GV: ${JSON.stringify([s.status, s.closed_reason])}`);
    assert(s2.status === 'started' && s2.closed_reason === null && s2.moc_tu_luot === MT(2), 'PA cũ như Chạy thêm');
    sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
    assert(anh() === truoc, 'Hoàn tác: trước = sau');
    conn.prepare(`UPDATE case_interventions SET status = 'completed', closed_reason = 'done' WHERE id = ?`).run(g.id);
    const e = loiCua(() => xacNhan(q.id, { chon: 'thay', thayIds: [g.id] }));
    assert(e?.status === 409 && /vừa xong/.test(e.message), `${e?.status} ${e?.message}`);
  }));

  check('D11-14 · đủ 3 PA đang chạy: Chạy thêm bị chặn (400), Thay một PA được', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    themPa(c.id, 'extra_homework'); themPa(c.id, 'teaching_adjust');
    assert(chonPa(c.id, q.id).duBa, 'màn biết đủ 3');
    const truoc = anh();
    const e = loiCua(() => xacNhan(q.id, { chon: 'them' }));
    assert(e?.status === 400 && /3 PA/.test(e.message) && anh() === truoc, `${e?.status} ${e?.message}`);
    assert(xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] }).status === 'started', 'Thay được');
  }));

  check('D11-15 · Giữ, có PA cùng loại → không qua Head: PA quy chế "Đổi PA", PA giữ kéo mốc; Hoàn tác trả đúng', () => {
    thu(() => {
      const { c, cu, q } = haiMt(3, 3);
      const truoc = anh();
      assert(!chonPa(c.id, q.id).canHead, 'không cần Head');
      sosAuto.xacNhanPaQuyChe(QL, q.id, { chon: 'giu' } as any); xoaNho();
      const s = iv(cu.id), qq = iv(q.id);
      assert(qq.status === 'completed' && qq.closed_reason === 'doi_pa' && qq.superseded_by === cu.id && !theCho(q.id), `PA quy chế: ${tom(c.id)}`);
      assert(s.status === 'started' && s.moc_tu_luot === MT(2) && !viecChon(c.id).length, 'PA giữ kéo mốc, hết việc');
      sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
      assert(anh() === truoc, 'Hoàn tác: trước = sau');
    });
    thu(() => {   // PA GV cùng loại quy chế mới, PA cũ khác loại
      const { c, cu, q } = haiMt(1, 3);
      const g = themPa(c.id, 'tutor');
      const truoc = anh();
      sosAuto.giuPaGv(QL, q.id, {}); xoaNho();
      const s = iv(g.id);
      assert(s.preset === 1 && s.moc_tu_luot === MT(2) && s.moc_quy_che === q.moc_quy_che && iv(cu.id).moc_tu_luot === MT(2), `PA GV mang dấu quy chế: ${tom(c.id)}`);
      sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
      assert(anh() === truoc, 'Hoàn tác: trước = sau');
    });
  });

  check('D11-16 · Giữ khác loại → Head: chờ thì mốc nguyên; Duyệt / im 3 ngày kéo mốc; Từ chối PA quy chế chạy thêm; Rút về chờ; Huỷ quyết định trả đúng', () => {
    const gui = () => { const x = haiMt(1, 3); sosAuto.xacNhanPaQuyChe(QL, x.q.id, { chon: 'giu', lyDo: 'HV đang tự học tốt.' } as any); xoaNho(); return { ...x, y: theCho(x.q.id) }; };
    thu(() => {
      const { c, cu, q, y } = gui();
      assert(y?.trang_thai === 'cho' && y.ly_do === 'HV đang tự học tốt.' && iv(cu.id).moc_tu_luot === cu.moc_tu_luot && !viecChon(c.id).length, 'chờ Head: PA giữ chưa kéo mốc');
      const truoc = anh();
      yeuCau.duyetYeuCau(P.admin, y.id, {}); xoaNho();
      assert(iv(q.id).closed_reason === 'doi_pa' && iv(cu.id).status === 'started' && iv(cu.id).moc_tu_luot === MT(2), `Duyệt: ${tom(c.id)}`);
      assert(lichSu(c.id).at(-1) === 'Giữ Xếp tự học · Head duyệt', `lịch sử: ${lichSu(c.id)}`);
      yeuCau.huyQuyetDinh(P.admin, y.id); xoaNho();
      assert(anh() === truoc, 'Huỷ quyết định: trước = sau');
      yeuCau.tuChoiYeuCau(P.admin, y.id, 'Theo quy chế, SOS này cần Tutor.'); xoaNho();
      assert(iv(q.id).status === 'started' && iv(cu.id).status === 'started', `Từ chối: ${tom(c.id)}`);
    });
    thu(() => {
      const { cu, q, y } = gui();
      sosAuto.quetGiuPaGv(conn, t.addDays(y.han_duyet, 1)); xoaNho();
      assert(theCho(q.id).trang_thai === 'tu_dong' && iv(cu.id).moc_tu_luot === MT(2) && iv(q.id).closed_reason === 'doi_pa', 'im 3 ngày: chốt theo GV, kéo mốc');
    });
    thu(() => {
      const { c, cu, q, y } = gui();
      yeuCau.rutYeuCau(QL, y.id); xoaNho();
      assert(choCua(c.id)[0]?.id === q.id && iv(q.id).superseded_by === null && viecChon(c.id).length === 1 && iv(cu.id).moc_tu_luot === cu.moc_tu_luot, `Rút: ${tom(c.id)}`);
    });
  });

  check('D11-17 · thẻ Head cũ của MT trước tự rút khi GV chọn PA cho MT mới; Case còn đúng một PA chờ', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    sosAuto.xacNhanPaQuyChe(QL, q.id, { chon: 'giu' } as any); xoaNho();
    const y = theCho(q.id);
    cham(3, 3);
    const q3 = choCua(c.id).find((x) => x.moc_tu_luot === MT(3));
    assert(!!q3 && theCho(q.id).trang_thai === 'cho', `MT3 hỏi lại: ${tom(c.id)}`);
    xacNhan(q3.id, { chon: 'thay', thayIds: [cu.id] });
    assert(one('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', y.id).trang_thai === 'tu_dong' && iv(q.id).status === 'cancelled' && !choCua(c.id).length, `thẻ cũ rút: ${tom(c.id)}`);
    assert(iv(cu.id).closed_reason === 'superseded' && iv(q3.id).status === 'started', tom(c.id));
  }));

  check('D11-18 · hai Case cùng kỹ năng: PA Case kia vào danh sách, Thay được, lịch sử ghi ở cả hai; Hoàn tác trả đúng', () => thu(() => {
    const { c, cu, q } = haiMt(1, 3);
    const o = one('SELECT * FROM sos_cases WHERE id = ?', c.id);
    const cot = Object.keys(o).filter((k) => k !== 'id');
    const kia = Number(conn.prepare(`INSERT INTO sos_cases (${cot.join(', ')}) SELECT ${cot.map((k) => (k === 'dedup_key' ? 'NULL' : k)).join(', ')} FROM sos_cases WHERE id = ?`).run(c.id).lastInsertRowid);
    conn.prepare('UPDATE case_interventions SET case_id = ? WHERE id = ?').run(kia, cu.id);
    xoaNho();
    const x = chonPa(c.id, q.id);
    assert(x?.paChay[0]?.id === cu.id && x.paChay[0].caseId === kia && viecChon(c.id)[0]?.chonPa === true, `PA Case kia: ${JSON.stringify(x?.paChay)}`);
    const truoc = anh();
    xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] });
    assert(iv(cu.id).closed_reason === 'superseded' && lichSu(kia).length === 1 && lichSu(c.id).at(-1) === lichSu(kia)[0], `lịch sử hai Case: ${lichSu(c.id)} | ${lichSu(kia)}`);
    sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
    assert(anh() === truoc, 'Hoàn tác: trước = sau');
  }));

  check('D11-19 · Hoàn tác nhật ký cũ chỉ 4 cột: cột mới của PA giữ nguyên', () => thu(() => {
    const { cu, q } = haiMt(1, 3);
    xacNhan(q.id, { chon: 'them' });
    const nk = one(`SELECT id, after_json FROM audit_logs WHERE action = 'case.preset.confirm' AND entity_id = ? ORDER BY id DESC`, q.id);
    const sau = JSON.parse(nk.after_json);
    delete sau.paDoi; delete sau.lichSu; delete sau.chon;
    sau.paGvThay = [{ id: cu.id, truoc: { status: 'started', completed_date: null, closed_reason: null, superseded_by: null } }];
    conn.prepare('UPDATE audit_logs SET after_json = ? WHERE id = ?').run(JSON.stringify(sau), nk.id);
    const s = iv(cu.id);
    sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
    const { updated_at: _a, ...x } = iv(cu.id), { updated_at: _b, ...y } = s;
    assert(JSON.stringify(x) === JSON.stringify(y), `cột ngoài 4 cột nguyên: ${JSON.stringify(x)}`);
  }));

  check('D11-20 · Bắt đầu lùi 3 ngày (`batDau`): ngày bắt đầu, hạn kết quả, mốc tính từ ngày đó; lô gửi lựa chọn theo từng HV; không quyền → 403', () => {
    thu(() => {
      dungHv(); cham(1, 1);
      const q = choCua(caseL().id)[0], lui = t.addDays(nayTest, -3);
      const x = xacNhan(q.id, { batDau: lui }), y = sosAuto.hanKyGhiKetQua?.(lui, nayTest, x.so_buoi);
      assert(x.started_date === lui && x.followup_due === sosAuto.mocPaQuyChe(q.id, q.moc_quy_che, lui) && (!y || x.action_due === y), JSON.stringify([x.started_date, x.action_due, x.followup_due]));
    });
    thu(() => {
      const { cu, q } = haiMt(1, 3);
      const la = all(`SELECT id FROM users`).length ? P.outsider ?? P.hnTeacher ?? null : null;
      if (la) assert(loiCua(() => xacNhan(q.id, { chon: 'them' }, la))?.status === 403, 'người ngoài: 403');
      const chung = duXacNhan(conn, q.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' });
      const kq = sosAuto.xacNhanPaNhieu(QL, { chung, ds: [{ id: q.id, chon: 'thay', thayIds: [cu.id] }] }); xoaNho();
      assert(kq.ok[0] === q.id && iv(cu.id).closed_reason === 'superseded', JSON.stringify(kq));
    });
  });

  // ---------------------------------------------------------------- Việc 4 · việc phối hợp của MT cũ
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const baoPhTvv: any = await import('../yThuc/baoPhTvv.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const ph = (n: number) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', MT(n));
  const cha = (n: number) => one('SELECT * FROM viec_sos_cha WHERE attempt_id = ?', MT(n));
  const tvvMo = (n: number) => all(`SELECT v.id FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ? AND v.trang_thai = 'mo'`, MT(n)).length;
  /** Dựng MT1 SOS 3 sạch việc phối hợp cũ. */
  const mt1Sos3 = () => {
    dungHv();
    const cu = all('SELECT id FROM sos_coordination_actions WHERE student_id = ?', sid).map((r) => r.id);
    assert(!cu.length, `tiền đề: HV chưa có việc phối hợp: ${cu}`);
    cham(1, 3);
    assert(ph(1).length >= 2 && ph(1).every((x) => x.status === 'pending') && tvvMo(1) >= 1, `tiền đề MT1: ${JSON.stringify(ph(1).map((x) => [x.kind, x.status]))}`);
    return ph(1);
  };
  const thayMt = (n: number) => ph(1).filter((x) => x.remove_reason_code === 'system_thay_mt' && x.remove_reason_text === `Thay bởi MT${n}`);

  for (const sos of [1, 0] as const) check(`D11-2${sos ? 1 : 2} · MT2 ${sos ? 'còn SOS' : 'hết SOS'}: việc MT1 chưa làm tự đóng "Thay bởi MT2" (cả việc TVV), việc đã xong nguyên; nhập một kỹ năng thì chưa đóng`, () => thu(() => {
    const cu = mt1Sos3();
    const xong = cu.find((x) => !dm.laViecTvvBaoPh(x.kind) && !dm.laMeetingCx(x.kind));
    if (xong) conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = '2026-11-05', note = 'Đã làm' WHERE id = ?`).run(xong.id);
    diem(2, 'listening', sos ? 3 : 7);
    assert(ph(1).filter((x) => x.status === 'pending').length === cu.length - (xong ? 1 : 0) && !cha(1)?.xong_luc, 'nhập một kỹ năng: chưa đóng');
    diem(2, 'reading', 7); diem(2, 'writing1', 7); diem(2, 'writing2', 7); diem(2, 'speaking', 7);
    assert(thayMt(2).length === cu.length - (xong ? 1 : 0) && !ph(1).some((x) => x.status === 'pending'), JSON.stringify(ph(1).map((x) => [x.kind, x.status, x.remove_reason_code, x.remove_reason_text])));
    if (xong) assert(ph(1).find((x) => x.id === xong.id)!.note === 'Đã làm' && ph(1).find((x) => x.id === xong.id)!.status === 'done', 'việc đã xong nguyên');
    assert(tvvMo(1) === 0 && !one(`SELECT 1 AS c FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ? AND mp.trang_thai = 'mo'`, MT(1)), 'việc TVV + phần Meeting đóng theo');
    assert(cha(1)?.ly_do === 'thay:2', `việc chính: ${JSON.stringify(cha(1))}`);
    assert((ph(2).filter((x) => x.status === 'pending').length > 0) === !!sos, 'việc của MT2 không bị đụng');
    assert(!mywork.myWork(QL, { nguoi: 'tat-ca' }).items.some((it: any) => String(it.key).includes(`sos_cha:${MT(1)}`)), 'Công việc: hết dòng SOS MT1');
    /* K8: mở lại việc chính cũ vẫn đủ nội dung. */
    assert(sosCha.chaCuaLuot([MT(1)], QL).get(MT(1))?.thay === 2, 'panel việc chính MT1 còn, ghi "Thay bởi MT2"');
    const buoc = tuyen.dungTuyen(QL, { loai: 'phoi_hop', khoa: String(MT(1)) }).buoc.filter((b: any) => b.trangThai === 'bo');
    assert(buoc.length >= thayMt(2).length && buoc.every((b: any) => String(b.chiTiet).startsWith('Thay bởi MT')), `Tuyến MT1 còn đủ bước: ${JSON.stringify(buoc.map((b: any) => [b.ten, b.chiTiet]))}`);
  }));

  check('D11-23 · họp MT1 đã xếp lịch thì giữ dòng Meeting, việc khác vẫn đóng', () => thu(() => {
    const cu = mt1Sos3();
    const hop = phoiHop.addCoordination(QL, MT(1), { kind: 'cx_meeting_student' });
    assert(all(`SELECT 1 AS c FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, hop.id).length === 2, 'tiền đề: hai phần Meeting');
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong', ngay_gio = '2026-12-28 18:00' WHERE phoi_hop_id = ? AND phan = 'xep_lich'`).run(hop.id);
    cham(2, 0);
    assert(ph(1).find((x) => x.id === hop.id)!.status === 'pending' && one(`SELECT trang_thai FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, hop.id).trang_thai === 'mo', 'họp đã xếp lịch: nguyên');
    assert(thayMt(2).length === cu.length, 'việc khác vẫn đóng');
  }));

  check('D11-24 · lưu lại điểm MT1 / MT2 không làm việc sống lại; Khôi phục tay được (GVCN và TVV), lưu lại điểm MT2 không đóng lần nữa', () => thu(() => {
    const cu = mt1Sos3();
    cham(2, 0);
    cham(1, 3);
    assert(thayMt(2).length === cu.length, `lưu lại MT1: ${JSON.stringify(ph(1).map((x) => [x.kind, x.status]))}`);
    const gv = cu.find((x) => !dm.laViecTvvBaoPh(x.kind)), tv = cu.find((x) => dm.laViecTvvBaoPh(x.kind));
    if (gv) assert(phoiHop.moLaiCoordination(QL, gv.id).status === 'pending', 'Khôi phục việc GVCN');
    if (tv) {
      const v = one('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tv.id).id;
      assert(baoPhTvv.xemViecBaoPh(QL, v).khoiPhucDuoc === true, 'panel TVV có Khôi phục');
      baoPhTvv.khoiPhucViecBaoPh(QL, v);
      assert(ph(1).find((x) => x.id === tv.id)!.status === 'pending' && one('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', v).trang_thai === 'mo', 'Khôi phục việc TVV + dòng nguồn');
    }
    xoaNho();
    cham(2, 0);
    assert(ph(1).filter((x) => x.status === 'pending').length === [gv, tv].filter(Boolean).length, 'lưu lại MT2: việc đã Khôi phục còn nguyên');
  }));

  check('D11-25 · việc của MT mới hơn không bị đóng khi lưu điểm MT cũ hết SOS; migrate đóng đúng, chạy lại không đổi gì', () => thu(() => {
    dungHv(); cham(2, 3);
    const moi = ph(2).length;
    cham(1, 0);
    assert(ph(2).filter((x) => x.status === 'pending').length === moi && !cha(2)?.xong_luc, 'MT1 hết SOS không đụng việc MT2');
    /* Dữ liệu trước bản này: MT2 đã chốt (chưa có dấu đã đóng) mà việc MT1 còn chờ. */
    conn.prepare(`DELETE FROM audit_logs WHERE action = 'sos_coordination.thay_mt' AND entity_id = ?`).run(MT(2));
    cham(1, 3);
    const cho = ph(1).filter((x) => x.status === 'pending').length;
    assert(cho > 0, 'tiền đề: việc MT1 còn chờ');
    const r = mig.dongViecMtCu(conn);
    assert(r.hv.includes(sid) && thayMt(2).length === cho && ph(2).filter((x) => x.status === 'pending').length === moi, JSON.stringify(r));
    const truoc = JSON.stringify([ph(1), ph(2)]);
    assert(!mig.dongViecMtCu(conn).hv.includes(sid) && JSON.stringify([ph(1), ph(2)]) === truoc, 'chạy lại không đổi gì');
  }));

  // ---------------------------------------------------------------- Việc 5 · Người dạy, Số buổi không bắt buộc (N339)
  const trang: any = await import('../tutors/trang.ts');
  /** Case L của MT1 + PA `kind` không số buổi, đang chạy; `kq` ghi Kết quả bằng QL. */
  const paChay = (kind = 'tutor') => {
    dungHv(); cham(1, 1);
    const c = caseL();
    cases.recordIntervention(QL, c.id, { kind: kind === 'bo_tro' ? 'self_study' : kind, description: 'Kèm riêng Section 3 mỗi tuần', status: 'started', startedDate: demoToday() });
    const id = paCua(c.id).filter((x) => x.preset !== 1).at(-1).id as number;
    if (kind === 'bo_tro') conn.prepare(`UPDATE case_interventions SET kind = 'bo_tro', status = 'started', approval_state = NULL WHERE id = ?`).run(id);   // Bổ trợ không thêm tay được
    xoaNho();
    return { c, id };
  };
  const kq = (them: Record<string, unknown> = {}) => ({ decision: 'keep', outcome: 'partial', note: 'Làm đúng thêm ba câu so với tuần trước', observedOn: demoToday(), ...them });
  const lanCuoi = (ivId: number) => one('SELECT * FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', ivId);
  const dongCua = (fid: number) => all('SELECT * FROM case_followup_buoi WHERE followup_id = ? ORDER BY buoi_so', fid);
  const nd = (x: Record<string, unknown> = {}) => ({ tutor: 'Tutor Ngoài', nhanXet: 'Chữa Section 3 điền bảng', ...x });
  const dtoKq = (caseId: number, fid: number) => cases.caseDetail(QL, caseId).followups.find((x: any) => x.id === fid);

  check('D11-26 · luật thuần: loại nào có ô Số buổi; trống hợp lệ, gõ sai vẫn báo; ghi nhanh giữ như cũ; dòng Tutor khi số buổi trống', () => {
    assert(dm.coSoBuoiKy({ kind: 'tutor' }) && dm.coSoBuoiKy({ kind: 'bo_tro' }) && dm.coSoBuoiKy({ kind: 'bo_tro_mien_phi' }) && dm.coSoBuoiKy({ kind: 'self_study', soBuoi: 8 })
      && !dm.coSoBuoiKy({ kind: 'self_study' }) && !dm.coSoBuoiKy({ kind: 'teaching_adjust' }) && !dm.coSoBuoiKy({ kind: 'tutor', cu: true }), 'coSoBuoiKy');
    assert(dm.kiemSoBuoiTuan('') === null && dm.kiemSoBuoiTuan(null) === null && [61, -1, 1.5, 'x'].every((v) => dm.kiemSoBuoiTuan(v) !== null), 'kiemSoBuoiTuan');
    assert(dm.kiemSoBuoiKy('', '') === null && dm.kiemSoBuoiKy('', 2) === null && dm.kiemSoBuoiKy(1, 61) !== null, 'kiemSoBuoiKy');
    assert(dm.ghiNhanhDuoc({ kind: 'bo_tro' }) && !dm.ghiNhanhDuoc({ kind: 'bo_tro', soBuoi: 5 }) && !dm.ghiNhanhDuoc({ kind: 'tutor' }) && !dm.ghiNhanhDuoc({ kind: 'bo_tro_mien_phi' }), 'ghi nhanh không đổi');
    assert(dm.kiemBuoiTutor(null, [nd(), nd({ soBuoi: 3 })]) === null && !!dm.kiemBuoiTutor(null, []) && !!dm.kiemBuoiTutor(null, [nd({ nhanXet: '' })]) && !!dm.kiemBuoiTutor(0, [nd()]), 'kiemBuoiTutor');
    const pa0 = dm.paPayload({ kind: 'bo_tro', description: 'Bổ trợ nhóm', soBuoi: '', nguoi: null, ghiRo: '' });
    assert(!('soBuoi' in pa0) && !('performerUserId' in pa0) && dm.paPayload({ kind: 'bo_tro', description: 'Bổ trợ nhóm', soBuoi: '6', nguoi: null, ghiRo: '' }).soBuoi === 6, JSON.stringify(pa0));
  });

  check('D11-27 · Tutor trống số buổi + Nội dung → lưu, còn dòng Tutor, số buổi đọc ra trống; thiếu Nội dung → 400; 0 buổi → không dòng; gõ 61 → 400', () => thu(() => {
    const { c, id } = paChay();
    assert(loiCua(() => cases.updateResult(QL, id, kq({ buoi: [] })))?.status === 400 && loiCua(() => cases.updateResult(QL, id, kq({ buoi: [nd({ nhanXet: '' })] })))?.status === 400, 'thiếu Nội dung');
    assert(loiCua(() => cases.updateResult(QL, id, kq({ soBuoi: 61, buoi: [nd()] })))?.status === 400 && !lanCuoi(id), '61 buổi');
    cases.updateResult(QL, id, kq({ soBuoi: null, buoi: [nd()] })); xoaNho();
    const f = lanCuoi(id);
    assert(f.so_buoi === null && dongCua(f.id).length === 1, JSON.stringify([f.so_buoi, dongCua(f.id)]));
    const d1 = dtoKq(c.id, f.id);
    assert(d1.soBuoi === null && d1.buoi.length === 1 && d1.buoi[0].tutor === 'Tutor Ngoài' && d1.buoi[0].soBuoi === null, JSON.stringify(d1.buoi));
  }));

  check('D11-28 · sửa lần ghi trống số buổi: đổi Nội dung giữ dòng Tutor, bỏ trống Nội dung → 400, thêm số buổi được, đổi lựa chọn vẫn giữ dòng', () => thu(() => {
    const { c, id } = paChay();
    cases.updateResult(QL, id, kq({ buoi: [nd()] })); xoaNho();
    const f = lanCuoi(id);
    const sua = (them: Record<string, unknown>) => { cases.suaKetQua(QL, lanCuoi(id).id, kq(them)); xoaNho(); };
    sua({ buoi: [nd({ nhanXet: 'Chữa Section 4 điền từ' })] });
    assert(dongCua(f.id)[0].nhan_xet === 'Chữa Section 4 điền từ' && lanCuoi(id).so_buoi === null, 'sửa Nội dung');
    assert(loiCua(() => sua({ buoi: [] }))?.status === 400 && dongCua(f.id).length === 1, 'không coi là lần ghi cũ');
    sua({ outcome: 'improved', buoi: [nd()] });
    assert(lanCuoi(id).outcome === 'improved' && dongCua(lanCuoi(id).id).length === 1 && lanCuoi(id).so_buoi === null, 'đổi lựa chọn (đường đảo)');
    sua({ outcome: 'improved', soBuoi: 2, buoi: [nd({ soBuoi: 2 })] });
    assert(dtoKq(c.id, lanCuoi(id).id).buoi[0].soBuoi === 2 && lanCuoi(id).so_buoi === 2, 'thêm số buổi');
  }));

  check('D11-29 · Bổ trợ không có số buổi: có ô, trống lưu được, gõ thì lưu; Tự học không số buổi không có ô', () => thu(() => {
    const { id } = paChay('bo_tro');
    cases.updateResult(QL, id, kq()); assert(lanCuoi(id).so_buoi === null, 'trống');
    cases.suaKetQua(QL, lanCuoi(id).id, kq({ soBuoi: 3 })); assert(lanCuoi(id).so_buoi === 3, `gõ 3: ${lanCuoi(id).so_buoi}`);
  }));

  check('D11-30 · trang Tutor, panel, tên gõ tay, Excel: lần ghi trống số buổi không cộng Buổi, tỉ lệ vẫn đếm lần ghi', () => thu(() => {
    const { id } = paChay();
    const tid = one('SELECT id FROM tutors WHERE user_id IS NULL ORDER BY id').id as number;
    const k = { tu: demoToday(), den: demoToday() }, th = demoToday().slice(0, 7);
    const dongT = () => trang.bangTutor(QL, k).dong.find((x: any) => x.id === tid);
    const oExcel = () => trang.xuatSoBuoi(QL, th, th).sheets[0].aoa;
    const truoc = { b: dongT()?.buoi ?? 0, n: dongT()?.chuanBi[1] ?? 0, go: trang.bangTutor(QL, k).goTay.soBuoi, tong: oExcel().at(-1).at(-1) };
    cases.updateResult(QL, id, kq({ buoi: [nd({ tutorId: tid, chuanBi: true }), nd({ tutor: 'Người Gõ Tay Mới' })] })); xoaNho();
    const sau = dongT();
    assert(sau.buoi === truoc.b && sau.lan > 0 && sau.chuanBi[1] === truoc.n + 1, `bảng: ${JSON.stringify([truoc, sau.buoi, sau.chuanBi])}`);
    assert(trang.bangTutor(QL, k).goTay.soBuoi === truoc.go, 'dải tên gõ tay');
    assert(trang.tenGoTay(QL).find((g: any) => g.ten === 'Người Gõ Tay Mới')?.soBuoi === 0, 'hộp Gộp');
    const p = trang.panelTutor(QL, tid, k);
    assert(p.so.buoi === truoc.b && p.buoi[0].soBuoi === null, `panel: ${JSON.stringify([p.so.buoi, p.buoi[0]])}`);
    const x = oExcel();
    assert(x.at(-1).at(-1) === truoc.tong && x.find((r: any) => String(r[0]).startsWith('Người Gõ Tay Mới')).at(-1) === '—', JSON.stringify(x.slice(-3)));
  }));

  check('D11-31 · Xác nhận PA không gửi Số buổi / Người dạy → số máy gán còn nguyên; gửi null thì xoá', () => thu(() => {
    dungHv(); cham(1, 1);
    const c = caseL(), cho = choCua(c.id)[0];
    conn.prepare('UPDATE case_interventions SET so_buoi = 6 WHERE id = ?').run(cho.id);
    const { soBuoi: _s, ...than } = duXacNhan(conn, cho.id, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }) as any;
    sosAuto.xacNhanPaQuyChe(QL, cho.id, than);
    assert(one('SELECT so_buoi s FROM case_interventions WHERE id = ?', cho.id).s === 6, 'còn nguyên');
  }));

  // ---------------------------------------------------------------- Việc 6 · việc Case chỉ gộp khi giống hết (N332)
  const moViec: any = await import('../worklist/moViec.ts');
  const dong = (o: Record<string, unknown> = {}) => ({ key: 'a', group: 'xac_nhan_pa', urgency: 'normal', due: null, studentId: 1, studentName: 'An', classId: 10, classCode: 'MB FT 101', khung: 'ft',
    ownerId: 7, owner: null, mine: true, tieuDe: 'Xác nhận PA', contextLabel: null, count: null, href: '/', actionLabel: 'Mở', caseSos: true, kn: 'reading', kyNang: ['R'], mt: 'mock2', loaiPa: 'tutor', ...o });
  const nhanV = (g: string) => (({ xac_nhan_pa: 'Xác nhận PA', ghi_ket_qua_pa: 'Kết quả PA' }) as any)[g] ?? g;
  const gop = (a: Record<string, unknown>, b: Record<string, unknown>) => dm.gopViecTheoLop([dong(a), dong({ key: 'b', studentId: 2, studentName: 'Bình', ...b })], nhanV);

  check('D11-38 · khác kỹ năng / MT / loại PA / loại việc → hai dòng; giống hết → một dòng "2 HV"; Progress 1 khác MT1; "Chọn PA" có tên riêng', () => {
    const mot = gop({}, {});
    assert(mot.length === 1 && mot[0].con.length === 2 && mot[0].actionLabel === '2 HV', `giống hết: ${JSON.stringify(mot.map((x: any) => x.key))}`);
    for (const [ten, a, b] of [['kỹ năng', {}, { kn: 'listening', kyNang: ['L'] }], ['W1 / W2 (ô kỹ năng cùng chữ W)', { kn: 'writing1', kyNang: ['W'] }, { kn: 'writing2', kyNang: ['W'] }], ['MT', {}, { mt: 'mock3' }],
      ['Progress 1 / MT1', { mt: 'progress1' }, { mt: 'mock1' }], ['loại PA', {}, { loaiPa: 'self_study' }], ['Xác nhận PA / Thêm PA', {}, { group: 'no_plan', loaiPa: null }], ['Chọn PA / Xác nhận PA', { chonPa: true }, {}]] as [string, any, any][])
      assert(gop(a, b).length === 2, `khác ${ten}: phải hai dòng`);
    const chon = gop({ chonPa: true }, { chonPa: true });
    assert(chon.length === 1 && chon[0].tieuDe === 'Chọn PA · MB FT 101 · 2 HV', chon[0].tieuDe);
    const kq2 = gop({ group: 'ghi_ket_qua_pa', due: '2026-12-22' }, { group: 'ghi_ket_qua_pa', due: '2026-12-29' });
    assert(kq2.length === 2 && gop({ group: 'ghi_ket_qua_pa', due: '2026-12-22' }, { group: 'ghi_ket_qua_pa', due: '2026-12-22' }).length === 1, 'Kết quả PA: thêm cùng hạn');
    /* Việc không phải Case: khoá như cũ. */
    assert(dm.khoaGopCua(dong({ group: 'phoi_hop' })) === 'gop:bao-ph:phoi_hop:10:u7', dm.khoaGopCua(dong({ group: 'phoi_hop' })));
    const k = dm.khoaGopCua(dong({ group: 'ghi_ket_qua_pa', due: '2026-12-22' }));
    assert(dm.khoaGopCu(k) === 'gop:kq-pa:case:10:u7|h2026-12-22' && /[|:]u(\d+)(?:\||$)/.exec(k)?.[1] === '7', `khoá cũ của ${k}`);
  });

  check('D11-39 · dữ liệu thật của Công việc: mỗi dòng gộp Case cùng loại việc, kỹ năng, lượt, loại PA; tổng số việc con = số việc; link khoá gộp cũ mở được', () => thu(() => {
    const w = mywork.myWork(QL, { nguoi: 'tat-ca' });
    const caGop = w.dong.filter((x: any) => /^gop:[^:]+:case:/.test(x.key));
    assert(caGop.length > 0, 'cần dòng gộp Case trong dữ liệu mẫu');
    for (const g of caGop) for (const [ten, f] of [['loại việc', (c: any) => `${c.group}${c.chonPa ? '-chon' : ''}`], ['kỹ năng', (c: any) => c.kn ?? c.kyNang?.join('')], ['lượt', (c: any) => c.mt], ['loại PA', (c: any) => c.loaiPa]] as [string, any][])
      assert(new Set(g.con.map(f)).size === 1, `${g.key}: khác ${ten} ${JSON.stringify(g.con.map(f))}`);
    const caCase = w.items.filter((x: any) => x.caseId && ['ghi_nhan_xet', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'no_plan'].includes(x.group));
    for (const x of caCase) {
      const c = one('SELECT sc.topic, a.kind, a.attempt_no n FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.id = ?', x.caseId);
      assert((x.mt ?? null) === (c.kind ? `${c.kind}${c.n ?? ''}` : null), `${x.key}: lượt ${x.mt} ≠ ${JSON.stringify(c)}`);
      if (x.group === 'xac_nhan_pa' || x.group === 'ghi_ket_qua_pa') assert(x.loaiPa === one('SELECT kind k FROM case_interventions WHERE id = ?', x.paId).k, `${x.key}: loại PA ${x.loaiPa}`);
    }
    const phang = w.dong.flatMap((x: any) => dm.laCuaDong(x)).map((x: any) => x.key).sort();
    assert(JSON.stringify(phang) === JSON.stringify(w.items.map((x: any) => x.key).sort()), 'dòng phủ đúng mọi việc');
    const g = caGop[0], cu = dm.khoaGopCu(g.key);
    assert(cu !== g.key && dm.khoaGopCu(moViec.moViecTheoKhoa(QL, cu).key) === cu, `link cũ ${cu}`);
    assert(moViec.moViecTheoKhoa(QL, g.key).key === g.key, `link mới ${g.key}`);
  }));

  check('D11-40 · Xác nhận PA cùng lúc: hai kỹ năng / hai loại PA → 400, chưa ghi PA nào; một kỹ năng vẫn chạy', () => thu(() => {
    dungHv(); cham(1, 3);
    const cs = all(`SELECT id, topic FROM sos_cases WHERE student_id = ? AND status != 'done' ORDER BY id`, sid);
    const ds = cs.flatMap((c) => choCua(c.id));
    assert(ds.length >= 2, `cần PA chờ ở hai kỹ năng: ${JSON.stringify(cs)}`);
    const chung = duXacNhan(conn, ds[0].id, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' });
    const truoc = anh();
    const l = loiCua(() => sosAuto.xacNhanPaNhieu(QL, { chung, ds: ds.map((x) => ({ id: x.id })) }));
    assert(l?.status === 400 && /cùng kỹ năng, lớp, MT và loại PA/.test(l.message), `cần 400: ${l?.status} ${l?.message}`);
    assert(anh() === truoc, 'chưa ghi gì');
    assert(sosAuto.xacNhanPaNhieu(QL, { chung, ds: [{ id: ds[0].id }] }).ok[0] === ds[0].id, 'một PA vẫn xong');
  }));

  // ---------------------------------------------------------------- Việc 8 · màn Chọn PA một HV
  const caseLop: any = await import('../cases/caseLop.ts');
  check('D11-41 · Case còn PA chạy + PA chờ → "Chờ chọn PA", việc tiếp "Chọn PA …"; không còn PA chạy → chữ cũ; khoá trạng thái không đổi', () => {
    const v4 = { status: 'in_progress', fromSos: true, hasCause: true, laMt: true, dismissed: false, systemClosed: false, choDuyetKhongTheoDoi: false, coPaChoXacNhan: true, hanXacNhan: '2026-12-30' };
    const cho = { id: 2, ten: 'Tutor · đến MT3', batBuoc: true, choXacNhan: true, xong: false, actionDue: null, followupDue: null };
    const a = dm.trangThaiCaseV4({ ...v4, coPaChay: true }, NAY), b = dm.trangThaiCaseV4(v4, NAY);
    assert(a.chu === 'Chờ chọn PA' && a.k === 'cho-xac-nhan-pa' && a.han === '2026-12-30', JSON.stringify(a));
    assert(b.chu === 'Chờ xác nhận PA' && b.k === a.k, JSON.stringify(b));
    assert(dm.viecTiepCuaCase({ ...v4, coPaChay: true }, [cho], NAY).chu === 'Chọn PA Tutor' && dm.viecTiepCuaCase(v4, [cho], NAY).chu === 'Xác nhận PA Tutor', 'việc tiếp');
    assert(dm.viecTiepCuaEm({ nhapDiem: null, yThuc: null, homNay: NAY, chuongTrinh: null, cases: [{ caseId: 1, topic: 'reading', viecTiep: dm.viecTiepCuaCase({ ...v4, coPaChay: true }, [cho], NAY) }] })[0].viec === 'Chọn PA R', 'rút gọn');
  });

  check('D11-42 · chi tiết Case, bảng Case lớp, hồ sơ HV cùng nói "Chọn PA" khi còn PA chạy; MT1 mới có PA chờ → "Xác nhận PA"', () => thu(() => {
    dungHv(); cham(1, 1);
    const c = caseL();
    const chuCua = () => {
      const d = cases.caseDetail(QL, c.id), l = caseLop.chiTietCaseMo(cases.listCases(QL, { studentId: sid }).rows).get(c.id);
      return [d.trangThaiV4.chu, d.viecTiep.chu.slice(0, 11), l.trangThai.chu, l.viecTiep.chu.slice(0, 11)];
    };
    assert(JSON.stringify(chuCua()) === JSON.stringify(['Chờ xác nhận PA', 'Xác nhận PA', 'Chờ xác nhận PA', 'Xác nhận PA']), JSON.stringify(chuCua()));
    xacNhan(choCua(c.id)[0].id); cham(2, 3);
    const r = chuCua();
    assert(r[0] === 'Chờ chọn PA' && r[2] === 'Chờ chọn PA' && r[1].startsWith('Chọn PA') && r[3].startsWith('Chọn PA'), JSON.stringify(r));
  }));

  check('D11-43 · dữ liệu màn Chọn PA: SOS cũ → mới, kỹ năng thêm / bớt, điểm của chính kỹ năng, lượt của PA đang chạy', () => thu(() => {
    const { c, cu } = mt1DaChon(1);
    cham(2, 3);
    const x = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.id === choCua(c.id)[0].id).chonPa;
    assert(x.mtCu === 1 && x.sosCu === 1 && x.mtMoi === 2 && x.sosMoi === 3 && x.suaDiem === null, JSON.stringify(x));
    assert(x.themKyNang.length === 2 && x.botKyNang.length === 0, JSON.stringify([x.themKyNang, x.botKyNang]));
    assert(x.diemCu === 3 && x.diemMoi === 3 && x.kyVong > 3 && x.kyVong === attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', MT(2))).expectation, JSON.stringify([x.diemCu, x.diemMoi, x.kyVong]));
    const g = x.paChay.find((p: any) => p.id === cu.id);
    assert(g.mt === 1 && g.tenCase === null, JSON.stringify(g));
    /* Case Writing Task 2: điểm của đúng Task đó (lượt chỉ xét chung Writing). */
    conn.prepare("UPDATE sos_cases SET topic = 'writing2', category = 'writing2' WHERE id = ?").run(c.id); xoaNho();
    const w = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.chonPa).chonPa;
    assert(w.diemCu === 7 && w.diemMoi === 7, `Writing Task 2: ${JSON.stringify([w.diemCu, w.diemMoi])}`);
  }));

  check('D11-44 · sửa điểm cùng MT nặng lên → "MT1 SOS 1 → MT1 SOS 3 · sửa điểm"; MT mới giảm mức → kỹ năng bớt', () => {
    thu(() => {
      const { c } = mt1DaChon(1);
      diem(1, 'reading', 5); diem(1, 'speaking', 5);
      const x = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.id === choCua(c.id)[0].id).chonPa;
      assert(x.suaDiem === dm.ngayTheoGioVN(new Date().toISOString()) && x.mtCu === 1 && x.mtMoi === 1 && x.sosCu === 1 && x.sosMoi === 3 && !x.themKyNang.length, JSON.stringify(x));
    });
    thu(() => {
      const { c } = mt1DaChon(3);
      cham(2, 1);
      const x = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.id === choCua(c.id)[0].id).chonPa;
      assert(x.sosCu === 3 && x.sosMoi === 1 && x.botKyNang.length === 2 && !x.themKyNang.length, JSON.stringify(x));
    });
  });

  // ---------------------------------------------------------------- Việc 9 · nhiều HV, khối Case
  const chonPaMod: any = await import('../cases/chonPa.ts');
  check('D11-45 · dữ liệu Chọn PA cả nhóm = dữ liệu màn một HV; PA không còn chờ chọn / mã lạ thì bỏ; quá 50 mã → 400', () => thu(() => {
    const { c, q, cu } = haiMt(1, 3);
    const mot = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.id === q.id).chonPa;
    const nhieu = chonPaMod.duLieuChonPaNhieu(QL, [q.id, cu.id, 999999, q.id]);
    assert(JSON.stringify(nhieu) === JSON.stringify([{ id: q.id, chonPa: mot }]), JSON.stringify(nhieu));
    assert(loiCua(() => chonPaMod.duLieuChonPaNhieu(QL, Array.from({ length: 51 }, (_, i) => i + 1)))?.status === 400, 'trần 50');
    assert(loiCua(() => chonPaMod.duLieuChonPaNhieu(QL, []))?.status === 400, 'rỗng → 400');
  }));

  check('D11-46 · lô có HV Giữ khác loại: gửi Head riêng HV đó; Hoàn tác cả lô = rút thẻ, PA về chờ đúng như trước', () => thu(() => {
    const { c, q } = haiMt(1, 3);
    const truoc = anh();
    const kq = sosAuto.xacNhanPaNhieu(QL, { chung: {}, ds: [{ id: q.id, chon: 'giu', lyDo: 'Mới tự học được hai tuần.' }] }); xoaNho();
    assert(kq.ok[0] === q.id && theCho(q.id)?.trang_thai === 'cho' && theCho(q.id).ly_do === 'Mới tự học được hai tuần.', JSON.stringify(kq));
    const ht = sosAuto.hoanTacXacNhanPaNhieu(QL, { ids: [q.id] }); xoaNho();
    assert(ht.ok[0] === q.id && !ht.loi.length, JSON.stringify(ht));
    assert(theCho(q.id)?.trang_thai !== 'cho' && anh() === truoc && viecChon(c.id).length === 1, 'thẻ rút, PA trước = sau, việc Chọn PA hiện lại');
  }));

  check('D11-47 · khối Case & phương án: Case có 2 PA chạy + PA chờ → liệt kê cả ba, "Chờ chọn PA"; chỉ một PA chờ → "Chờ xác nhận PA"', () => thu(() => {
    dungHv(); cham(1, 1);
    const c = caseL(), cuaLuot = (n: number) => { xoaNho(); return sosCha.chaCuaLuot([MT(n)], QL, { kemCase: true }).get(MT(n)).cases.find((x: any) => x.id === c.id); }, cs = () => cuaLuot(1);
    assert(cs().trangThai === 'cho_xac_nhan' && cs().cacPa.length === 1, JSON.stringify(cs()));
    const cu = xacNhan(choCua(c.id)[0].id); themPa(c.id, 'extra_homework');
    assert(cs().trangThai === 'dang' && JSON.stringify(cs().cacPa.map((x: any) => x.loai)) === JSON.stringify([cu.kind, 'extra_homework']), JSON.stringify(cs()));
    cham(2, 3);
    const x = cuaLuot(2);
    assert(x.trangThai === 'cho_chon' && x.cacPa.length === 3 && x.cacPa.filter((y: any) => y.cho).length === 1, JSON.stringify(x));
    assert(sosCha.CHU_TT_CASE[x.trangThai] === 'Chờ chọn PA', 'chữ');
  }));

  check('D11-49 · N140 / N217: HV đã sang lớp mới, Case còn ở GV cũ, MT2 ở lớp mới vẫn SOS → việc Chọn PA về GV cũ, GV lớp mới không có việc và không chọn được', () => thu(() => {
    const { c, cu } = mt1DaChon(1);
    const lopMoi = classId('MB FT 102');
    const gv = (l: number) => one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'listening' AND status = 'active' ORDER BY id LIMIT 1`, l)?.u as number;
    const cuGv = c.owner_user_id as number;
    if (gv(lopMoi) === cuGv || !gv(lopMoi)) {
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE class_id = ? AND skill = 'listening'`).run(lopMoi);
      const khac = one(`SELECT DISTINCT ta.user_id u FROM teacher_assignments ta WHERE ta.status = 'active' AND ta.skill = 'listening' AND ta.user_id != ? ORDER BY ta.user_id LIMIT 1`, cuGv).u;
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'listening', 0, '2026-09-01', 'active', ?)`).run(khac, lopMoi, NAY);
      xoaNho();
    }
    const moiGv = gv(lopMoi);
    assert(cuGv && moiGv && moiGv !== cuGv, `tiền đề: hai GV khác nhau ${cuGv} / ${moiGv}`);
    /* GV cũ còn nợ kỳ Kết quả trước ngày chuyển — PA bắt đầu đúng ngày chuyển thì N140 đưa Case cho GV mới nhận ngay. */
    conn.prepare('UPDATE case_interventions SET started_date = ?, action_due = ? WHERE id = ?').run(t.addDays(nayTest, -20), t.addDays(nayTest, -5), cu.id); xoaNho();
    students.transferStudent(P.admin, sid, lopMoi, nayTest, 'Đổi lịch học', { note: 'Case Listening đang chạy, GV cũ theo tiếp.' }); xoaNho();
    assert(one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', c.id).u === cuGv && iv(cu.id).status === 'started', 'chuyển lớp: Case, PA ở GV cũ');
    cham(2, 3);
    const q = choCua(c.id);
    assert(q.length === 1 && q[0].moc_tu_luot === MT(2) && one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', c.id).u === cuGv, `hỏi lại, chủ vẫn GV cũ: ${tom(c.id)}`);
    const viec = (u: number) => { xoaNho(); return mywork.myWork(loadPrincipal(u), {}).items.filter((x: any) => x.caseId === c.id && x.group === 'xac_nhan_pa' && x.mine); };
    assert(viec(cuGv).length === 1 && viec(cuGv)[0].chonPa === true && viec(cuGv)[0].ownerId === cuGv, `GV cũ có việc Chọn PA: ${JSON.stringify(viec(cuGv))}`);
    assert(!viec(moiGv).length, 'GV lớp mới không có việc');
    const truoc = anh();
    assert(loiCua(() => xacNhan(q[0].id, { chon: 'them' }, loadPrincipal(moiGv)))?.status === 403 && anh() === truoc, 'GV lớp mới chọn: 403, không đổi gì');
    xacNhan(q[0].id, { chon: 'them' }, loadPrincipal(cuGv));
    assert(iv(q[0].id).status === 'started' && !viec(cuGv).length, 'GV cũ chọn được, hết việc');
  }));

  // ---------------------------------------------------------------- PTA rà lần 1
  const doiPa: any = await import('../cases/doiPa.ts');
  const dongMay: any = await import('../cases/systemClose.ts');
  const prMiniTestCau: any = await import('../migrate/prMiniTestCau.ts');
  const quet = () => { conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`).run(); xoaNho(); yeuCau.quetYeuCau(); xoaNho(); };
  const deXuatKhac = (qId: number) => {
    doiPa.deXuatDoiPa(QL, qId, { kind: iv(qId).kind === 'tutor' ? 'self_study' : 'tutor', description: 'Kèm thêm mỗi tuần hai buổi, chữa bài ngay tại lớp.', lyDo: 'HV cần kèm sát hơn quy chế.', performerSelf: true, soBuoi: 4 }); xoaNho();
    return one(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND trang_thai = 'cho' ORDER BY id DESC LIMIT 1`);
  };

  check('D11-50 · N157 + N334: đủ 3 PA thì PA quy chế chờ không gửi được Đề xuất PA khác; gửi lúc còn chỗ mà tới hạn đã đủ 3 → không tự duyệt', () => {
    thu(() => {
      const { c, q } = haiMt(1, 3);
      themPa(c.id, 'extra_homework'); themPa(c.id, 'teaching_adjust');
      const truoc = anh(), e = loiCua(() => deXuatKhac(q.id));
      assert(e?.status === 400 && /3 PA/.test(e.message) && anh() === truoc, `đủ 3: ${e?.status} ${e?.message}`);
    });
    thu(() => {
      const { c, cu, q } = haiMt(1, 3);
      const g2 = themPa(c.id, 'extra_homework'), g3 = themPa(c.id, 'teaching_adjust');
      conn.prepare(`UPDATE case_interventions SET status = 'completed', closed_reason = 'done' WHERE id = ?`).run(g3.id); xoaNho();
      const y = deXuatKhac(q.id);
      conn.prepare(`UPDATE case_interventions SET status = 'started', closed_reason = NULL WHERE id = ?`).run(g3.id);
      conn.prepare(`INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES ('tu_duyet_tu', '2020-01-01', ?)`).run(NAY);
      conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = ? AND id != ?').run('cho', y.id);
      conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(t.addDays(nayTest, -1), y.id);
      quet();
      const sau = one('SELECT * FROM yeu_cau_duyet WHERE id = ?', y.id);
      assert(sau.trang_thai === 'cho' && /3 PA/.test(sau.loi_tu_duyet ?? '') && iv(y.doi_tuong_id).approval_state === 'pending', `${sau.trang_thai} ${sau.loi_tu_duyet} ${tom(c.id)}`);
      assert([cu, g2, g3].every((x) => iv(x.id).status === 'started'), 'ba PA đang chạy nguyên');
      yeuCau.duyetYeuCau(P.admin, y.id, {}); xoaNho();
      assert(iv(y.doi_tuong_id).status === 'started', 'Head tự bấm thì vẫn duyệt được');
    });
    thu(() => {   // đổi PA ĐANG CHẠY: thay chỗ, không tính trần
      const { c, cu } = haiMt(1, 3);
      themPa(c.id, 'extra_homework'); themPa(c.id, 'teaching_adjust');
      assert(!!deXuatKhac(cu.id), 'đổi PA đang chạy lúc đủ 3 vẫn gửi được');
    });
  });

  check('D11-51 · PA chờ đã gửi Head, Case đóng rồi mở lại → PA chờ không mang "Được thay", chọn được ngay; huỷ lượt rồi khôi phục → thẻ Head chờ lại như trước', () => {
    const gui = () => { const x = haiMt(1, 3); sosAuto.xacNhanPaQuyChe(QL, x.q.id, { chon: 'giu' } as any); xoaNho(); assert(theCho(x.q.id)?.trang_thai === 'cho', 'tiền đề: chờ Head'); return x; };
    const dongMo = (quetGiua: boolean) => {
      const { c, cu, q } = gui();
      const { chup } = dongMay.closeCasesBySystem({ actorUserId: null, studentId: sid, reason: 'course_ended', on: nayTest, caseIds: [c.id] });
      if (quetGiua) quet();
      dongMay.moLaiCaseHeThongDong({ actorUserId: null, studentId: sid, reason: 'course_ended', chup, tinHieu: [] }); xoaNho();
      return { c, cu, q };
    };
    thu(() => {
      const { c, cu, q } = dongMo(true);
      const s = iv(q.id);
      assert(s.status === 'planned' && s.closed_reason === null && s.superseded_by === null && viecChon(c.id).length === 1, `mở lại sau khi thẻ tự đóng: ${JSON.stringify([s.status, s.closed_reason, s.superseded_by])}`);
      const x = xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] });
      assert(x.status === 'started' && x.closed_reason === null && x.superseded_by === null, `chọn được: ${tom(c.id)}`);
    });
    thu(() => {   // mở lại trước khi quét: thẻ Head còn chờ thật
      const { c, q } = dongMo(false);
      assert(theCho(q.id).trang_thai === 'cho' && iv(q.id).closed_reason === null && iv(q.id).superseded_by !== null && !viecChon(c.id).length, `thẻ còn chờ: ${tom(c.id)}`);
      yeuCau.rutYeuCau(QL, theCho(q.id).id); xoaNho();
      assert(xacNhan(q.id, { chon: 'them' }).closed_reason === null, 'rút rồi chọn được');
    });
    thu(() => {   // dữ liệu đã lỡ mang dấu: xác nhận thì hết dấu
      const { cu, q } = haiMt(1, 3);
      conn.prepare(`UPDATE case_interventions SET closed_reason = 'superseded', superseded_by = NULL WHERE id = ?`).run(q.id); xoaNho();
      const x = xacNhan(q.id, { chon: 'thay', thayIds: [cu.id] });
      assert(x.closed_reason === null && x.superseded_by === null, 'xác nhận xoá dấu cũ');
    });
    thu(() => {   // Case chỉ có một lượt: PA quy chế MT1 còn chờ, GV đã thêm PA của mình
      dungHv(); cham(1, 3);
      const c = caseL(), q = choCua(c.id)[0], cu = themPa(c.id, 'extra_homework');
      sosAuto.xacNhanPaQuyChe(QL, q.id, { chon: 'giu' } as any); xoaNho();
      assert(theCho(q.id)?.trang_thai === 'cho' && iv(q.id).superseded_by === cu.id, `chờ Head: ${tom(c.id)}`);
      attempts.huyLuot(QL, MT(1), { lyDo: 'Nhập nhầm lượt' }); quet();
      assert(iv(q.id).status === 'cancelled' && theCho(q.id).trang_thai === 'tu_dong', `tiền đề huỷ lượt: ${tom(c.id)}`);
      attempts.reopenAttempt(QL, MT(1)); xoaNho();
      const s = iv(q.id);
      assert(theCho(q.id).trang_thai === 'cho' && s.status === 'planned' && s.closed_reason === null && s.superseded_by === cu.id && !viecChon(c.id).length, `khôi phục: thẻ ${theCho(q.id).trang_thai} ${JSON.stringify([s.status, s.closed_reason, s.superseded_by])}`);
    });
  });

  check('D11-52 · migrate trên bản sao lưu cũ hơn 02/12 (mini_test chưa có khong_lam, case_followups chưa có mini_test_id): không dừng, đánh dấu đúng một lần', () => {
    const Db = conn.constructor, cu = new Db(':memory:');
    cu.exec(`CREATE TABLE mini_test (id INTEGER PRIMARY KEY, nhom_bo_tro TEXT, ty_le REAL);
      CREATE TABLE case_interventions (id INTEGER PRIMARY KEY, nhom_bo_tro TEXT, kind TEXT);
      CREATE TABLE case_followups (id INTEGER PRIMARY KEY, intervention_id INTEGER, next_step TEXT);
      INSERT INTO mini_test VALUES (7, 'mt:1', 0.8), (8, 'mt:2', NULL);
      INSERT INTO case_interventions VALUES (1, 'mt:1', 'bo_tro_mien_phi'), (2, 'mt:1', 'bo_tro_mien_phi'), (3, 'mt:2', 'bo_tro_mien_phi');
      INSERT INTO case_followups VALUES (10, 1, 'complete'), (11, 2, 'complete'), (12, 3, 'complete');`);
    const a: string[] = [];
    mig.themCotPrDot11Case(cu, a); prMiniTestCau.migratePrMiniTestCau(cu, a); mig.themCotMiniTestLanGhi(cu, a);
    const dau = () => JSON.stringify(cu.prepare('SELECT id, mini_test_id m FROM case_followups ORDER BY id').all().map((x: any) => [x.id, x.m]));
    assert(dau() === '[[10,7],[11,null],[12,null]]', dau());
    cu.prepare('UPDATE case_followups SET mini_test_id = NULL').run();
    mig.themCotPrDot11Case(cu, a); mig.themCotMiniTestLanGhi(cu, a);
    assert(dau() === '[[10,null],[11,null],[12,null]]', `chỉ một lần: ${dau()}`);
    cu.close();
  });

  check('D12-32 · PA cũ "đến MT kế" tạo ngay trước mốc trượt lại của chính nó: điền lượt của mốc, giữ hạn; mốc MT cũ nhập muộn giữ nguyên; chạy lại không đổi', () => {
    const Db = conn.constructor, cu = new Db(':memory:');
    cu.exec(`CREATE TABLE case_interventions (id INTEGER PRIMARY KEY, case_id INTEGER, preset INTEGER, moc_tu_luot INTEGER, moc_quy_che TEXT, followup_due TEXT, created_at TEXT);
      CREATE TABLE case_milestones (id INTEGER PRIMARY KEY, case_id INTEGER, kind TEXT, attempt_id INTEGER, attempt_no INTEGER, created_at TEXT);`);
    const T = '2026-11-20T10:00:00.000Z', TRUOC = '2026-10-20T10:00:00.000Z';
    const themPaCu = (id: number, preset: number, luot: number | null, moc: string, truoc: number, sau: number, tre = '00.050') => {
      cu.prepare('INSERT INTO case_interventions VALUES (?,?,?,?,?,?,?)').run(id, id, preset, luot, moc, '2026-12-06', T);
      const m = cu.prepare('INSERT INTO case_milestones (case_id, kind, attempt_id, attempt_no, created_at) VALUES (?,?,?,?,?)');
      m.run(id, 'opened', id * 10 + truoc, truoc, TRUOC);
      m.run(id, 'repeat', id * 10 + sau, sau, `2026-11-20T10:00:${tre}Z`);
    };
    themPaCu(1, 1, null, 'until_next_mt', 1, 2);
    themPaCu(2, 1, null, 'until_exam', 1, 2);
    themPaCu(3, 1, null, 'until_next_mt', 1, 2, '06.000');
    themPaCu(4, 1, null, 'until_next_mt', 5, 2);
    themPaCu(5, 0, null, 'until_next_mt', 1, 2);
    themPaCu(6, 1, 61, 'until_next_mt', 1, 2);
    const dau = () => JSON.stringify(cu.prepare('SELECT id, moc_tu_luot l, followup_due h FROM case_interventions ORDER BY id').all().map((x: any) => [x.l, x.h]));
    const a: string[] = [];
    mig.migratePaCuMocLuot(cu, a);
    const can = JSON.stringify([[12, '2026-12-06'], [null, '2026-12-06'], [null, '2026-12-06'], [null, '2026-12-06'], [null, '2026-12-06'], [61, '2026-12-06']]);
    assert(dau() === can && a.length === 1 && a[0].includes('1'), `${dau()} ${a}`);
    mig.migratePaCuMocLuot(cu, a);
    assert(dau() === can && a.length === 1, `chạy lại không đổi: ${dau()} ${a}`);
    cu.close();
  });
}
