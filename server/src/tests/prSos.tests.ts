/** PHÉP KIỂM PR-SOS — SOS v4: PA quy chế chờ xác nhận, Xác nhận Case → Xác nhận PA, Không cần theo dõi qua Quản lý. Harness do `run.ts` truyền vào. */
import fs from 'node:fs';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';
import { duXacNhan } from './luotThu.ts';
import { emailThu } from '../seed/emailThu.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrSosTests(t: YThucTestKit) {
  const { check, assert, conn } = t;
  const d = await import('../../../shared/domain/index.ts');
  const libsqlMod: any = await import('libsql');
  console.log('\nPR-SOS · SOS v4');

  // ------------------------------------------------------------------ Task 1 · luật thuần
  check('SOS (1) · hanXacNhan: N480 ① Chủ nhật tuần mở tuyến, tối thiểu 4 ngày, mọi mức SOS', () => {
    assert(d.hanXacNhan('2026-09-14', { sosLevel: 1 }) === '2026-09-20' && d.hanXacNhan('2026-09-14', { sosLevel: 3 }) === '2026-09-20', d.hanXacNhan('2026-09-14'));
  });
  check('SOS (1) · laLanGhiCuoi: 5 ca (T22, K5-25, M-17)', () => {
    const ca: [boolean, string | null, string | null, string, boolean][] = [
      [false, '2026-09-27', '2026-09-28', '2026-09-28', false],   // PA thường
      [true, '2026-09-27', '2026-09-28', '2026-09-22', true],     // tuần đang ghi chứa mốc CN 27/09
      [true, '2026-10-04', '2026-09-28', '2026-09-22', false],    // mốc tuần sau
      [true, '2026-09-27', '2026-09-21', '2026-09-29', true],     // ghi sau mốc
      [true, null, '2026-09-28', '2026-09-22', false],            // chưa có mốc
    ];
    for (const [preset, followupDue, actionDue, ngay, mong] of ca) {
      assert(d.laLanGhiCuoi({ preset, followupDue, actionDue }, ngay) === mong, `${preset} ${followupDue} ${actionDue} ${ngay}`);
    }
  });
  check('SOS (1) · quyetDinhChoPa: PA quy chế không Thay / Kết thúc; lần cuối không có quyết định (T63)', () => {
    const q = d.quyetDinhChoPa({ preset: true }, false);
    assert(!q.includes('replace') && !q.includes('end') && q.includes('keep') && q.includes('ask_manager'), q.join());
    assert(d.quyetDinhChoPa({ preset: false }, false).join() === 'keep,replace,ask_manager,xin_ket_thuc', 'PA thường đủ 4 (Đợt 39b)');
    assert(d.quyetDinhChoPa({ preset: true }, true).length === 0, 'lần cuối rỗng');
  });
  check('SOS (1) · trangThaiCaseV4: đủ 7 dòng bảng + quá hạn, một nhãn', () => {
    const goc = { status: 'open' as const, fromSos: true, hasCause: false, dismissed: false, systemClosed: false, choDuyetKhongTheoDoi: false, coPaChoXacNhan: true, hanXacNhan: '2026-09-16' };
    const k = (x: object, hom = '2026-09-15') => d.trangThaiCaseV4({ ...goc, ...x }, hom);
    assert(k({ systemClosed: true, dismissed: true, lyDoHeThong: 'Lượt Test đã huỷ' }).k === 'he-thong-dong' && k({ systemClosed: true, lyDoHeThong: 'Lượt Test đã huỷ' }).chu === 'Hệ thống đóng · Lượt Test đã huỷ', 'hệ thống đóng');
    assert(k({ dismissed: true, status: 'done' }).chu === 'Đã huỷ · không cần theo dõi' && k({ dismissed: true }).t === 'da-huy', 'huỷ');
    assert(k({ status: 'done', hasCause: true }).k === 'xong', 'xong');
    const cd = k({ choDuyetKhongTheoDoi: true });
    assert(cd.k === 'cho-duyet-khong-theo-doi' && cd.t === 'cho-duyet' && cd.chu === 'Chờ Head duyệt · không theo dõi', 'chờ duyệt');
    const cn = k({});
    /* OV-12c: Case không phải MT (Progress) chờ "Xác nhận Case"; Case MT cũ (bài chưa nhận xét) "Chờ ghi nhận xét". */
    assert(cn.k === 'cho-nguyen-nhan' && cn.t === 'can-lam' && cn.han === '2026-09-16' && cn.chu === 'Chờ xác nhận Case', JSON.stringify(cn));
    const nx = k({ laMt: true });
    assert(nx.k === 'cho-nhan-xet' && nx.t === 'can-lam' && nx.han === '2026-09-16' && nx.chu === 'Chờ mô tả Case', JSON.stringify(nx));
    assert(k({}, '2026-09-17').t === 'qua-han' && k({}, '2026-09-16').t === 'can-lam', 'quá hạn khi hôm nay > hạn');
    assert(k({ hasCause: true }).k === 'cho-xac-nhan-pa' && k({ hasCause: true }).chu === 'Chờ xác nhận PA', 'chờ xác nhận PA');
    assert(k({ hasCause: true, coPaChoXacNhan: false, status: 'in_progress' }).k === 'dang-lam', 'đang làm');
    assert(k({ fromSos: false, hasCause: false, coPaChoXacNhan: false }).k === 'dang-lam', 'Case tay');
  });
  check('SOS (1) · viecTiepCuaCase: thứ tự nguyên nhân → chờ duyệt → Xác nhận PA → Ghi kết quả cuối → Ghi kết quả PA → Hoàn thành → Thêm PA', () => {
    const c = { status: 'open' as const, fromSos: true, hasCause: false, dismissed: false, systemClosed: false, choDuyetKhongTheoDoi: false, coPaChoXacNhan: true, hanXacNhan: '2026-09-16' };
    const pa = (x: object) => ({ id: 1, ten: 'Tutor', batBuoc: true, choXacNhan: false, xong: false, actionDue: '2026-09-28', followupDue: '2026-10-18', ...x });
    const hom = '2026-09-22';
    assert(d.viecTiepCuaCase(c, [pa({ choXacNhan: true })], hom)?.chu === 'Xác nhận Case', 'nguyên nhân (Progress: Xác nhận Case)');
    assert(d.viecTiepCuaCase({ ...c, laMt: true }, [pa({ choXacNhan: true })], hom)?.chu === 'Mô tả Case', 'Case MT chưa mô tả: Mô tả Case');
    assert(d.viecTiepCuaCase({ ...c, choDuyetKhongTheoDoi: true }, [], hom)?.han === null, 'chờ duyệt không hạn');
    const xn = d.viecTiepCuaCase({ ...c, hasCause: true }, [pa({ choXacNhan: true })], hom);
    assert(xn?.chu === 'Xác nhận PA Tutor' && xn.han === '2026-09-16' && xn.loaiHan === 'xac-minh-sos' && xn.paId === 1, JSON.stringify(xn));
    const chay = { ...c, hasCause: true, coPaChoXacNhan: false, status: 'in_progress' as const };
    assert(d.viecTiepCuaCase(chay, [pa({ followupDue: '2026-09-27' })], hom)?.chu === 'Kết quả cuối Tutor', 'lần cuối');
    const g = d.viecTiepCuaCase(chay, [pa({ id: 2, ten: 'A', batBuoc: false, followupDue: null, actionDue: '2026-09-21' }), pa({})], hom);
    assert(g?.chu === 'Kết quả PA A' && g.loaiHan === 'cap-nhat-pa' && g.han === '2026-09-21', JSON.stringify(g));
    assert(d.viecTiepCuaCase(chay, [pa({ xong: true })], hom)?.chu === 'Chốt Case', 'hoàn thành');
    assert(d.viecTiepCuaCase({ ...chay, fromSos: false }, [], hom)?.loaiHan === 'lap-pa', 'Thêm PA');
    assert(d.viecTiepCuaCase({ ...chay, status: 'done' }, [], hom) === null, 'xong → không việc');
    const cu = JSON.stringify([d.viecTiepCuaCase(c, [], hom), xn, g]);
    assert(!/Xác minh SOS|gợi ý|Chờ Head/.test(cu), cu);
  });
  check('SOS (1) · chanHoanThanh: PA bắt buộc chưa khép → ẩn nút + câu; PA thường → lý do', () => {
    const r = d.chanHoanThanh([{ batBuoc: true, xong: false, choDuyet: false, followupDue: null, mocChu: 'đến MT2 · W2 OCT' }]);
    assert(r.an && r.dong === 'Hoàn thành được sau khi PA theo quy chế kết thúc (đến MT2 · W2 OCT)', JSON.stringify(r));
    const t2 = d.chanHoanThanh([{ batBuoc: false, xong: false, choDuyet: true, followupDue: null, mocChu: '' }, { batBuoc: true, xong: true, choDuyet: false, followupDue: null, mocChu: '' }]);
    assert(!t2.an && t2.dong === null && t2.ly_do.join().includes('chờ Head duyệt'), JSON.stringify(t2));
    assert(d.chanHoanThanh([]).ly_do.length === 1, 'chưa PA');
  });
  check('SOS (1) · mocQuyChe tính từ ngày xác nhận (dùng lại sosPlanEndDate: +30 ngày → Chủ nhật đầu tiên sau)', () => {
    /* 17/09 + 30 = 17/10 (thứ Bảy) → Chủ nhật đầu tiên sau = 18/10. */
    assert(d.mocQuyChe('one_month', { ngayXacNhan: '2026-09-17' }) === '2026-10-18', String(d.mocQuyChe('one_month', { ngayXacNhan: '2026-09-17' })));
    assert(d.mocQuyChe('until_next_mt', { ngayXacNhan: '2026-09-17' }) === null && d.mocQuyChe('until_exam', { ngayXacNhan: '2026-09-17', examDate: '2027-01-10' }) === '2027-01-10', 'chưa lịch → null');
  });
  check('SOS (1) · MT5+ = Tutor · đến lúc thi (Câu 1 = A); tên Case SOS ghép chip', () => {
    assert(d.academicSupportFor(5, 2)?.description === 'Kèm 1-1 · đến lúc thi', 'MT5');
    assert(d.tenCaseSos({ mt: 1, giua: 'Reading không đạt', sos: 3 }) === '[MT1] Reading không đạt [SOS 3]', 'tên');
  });

  // ------------------------------------------------------------------ Task 2 · migrate
  const { migratePrSos } = await import('../migrate/prSos.ts');
  const migN1: any = await import('../migrate/prN1.ts');
  check('SOS (2) · migratePrSos trên libsql: thêm hai cột, chạy lần 2 không báo gì; schema.sql có cả hai cột', () => {
    const { default: SqliteDb } = libsqlMod;
    const mem = new SqliteDb(':memory:');
    mem.exec('CREATE TABLE sos_cases (id INTEGER PRIMARY KEY); CREATE TABLE case_interventions (id INTEGER PRIMARY KEY)');
    const a1: string[] = []; migratePrSos(mem, a1);
    const a2: string[] = []; migratePrSos(mem, a2);
    const cot = (b: string) => (mem.prepare('SELECT name FROM pragma_table_info(?)').all(b) as any[]).map((c) => c.name);
    assert(a1.length === 2 && a2.length === 0, `${a1.join()} | ${a2.join()}`);
    assert(cot('sos_cases').includes('han_xac_nhan') && cot('case_interventions').includes('moc_quy_che'), 'thiếu cột');
    mem.close();
    const cotThat = (b: string) => (conn.prepare('SELECT name FROM pragma_table_info(?)').all(b) as any[]).map((c: any) => c.name);
    assert(cotThat('sos_cases').includes('han_xac_nhan') && cotThat('case_interventions').includes('moc_quy_che'), 'DB mới (schema.sql) thiếu cột');
  });
  check('SOS (2) · migratePrN1 không còn đổi PA chờ xác nhận (R6, M1)', () => {
    const c = conn.prepare(`SELECT id FROM sos_cases WHERE status != 'done' LIMIT 1`).get() as any;
    const id = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, cycle_no, needs_approval, created_at)
      VALUES (?, 'tutor', 'Tutor · đến MT2', 'planned', 1, 1, 0, ?)`).run(c.id, new Date().toISOString()).lastInsertRowid);
    migN1.migratePrN1(conn, []);
    const iv = conn.prepare('SELECT status, confirmed_at FROM case_interventions WHERE id = ?').get(id) as any;
    conn.prepare('DELETE FROM case_interventions WHERE id = ?').run(id);
    assert(iv.status === 'planned' && iv.confirmed_at === null, JSON.stringify(iv));
  });

  // ------------------------------------------------------------------ dữ liệu thử dùng chung (dựng qua hàm dịch vụ, như sosV3.tests.ts)
  const { P, TODAY, addDays, assertThrows } = t;
  const attemptsSvc: any = await import('../fasttrack/attempts.ts');
  const weekSvc: any = await import('../platform/week.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const intake: any = await import('../classes/intake.ts');
  const cases: any = await import('../cases/cases.ts');
  const sosState: any = await import('../cases/sosState.ts');
  const hanhTrinhSvc: any = await import('../students/hanhTrinh.ts');
  const myworkSvc: any = await import('../worklist/mywork.ts');
  const { loadPrincipal: loadP } = await import('../permissions.ts');
  const { boLichTuTao, luotThu, nhanXetCaseThu } = await import('./luotThu.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const CLASS = t.classId('MB FT 101');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const makeStudent = (name: string): { id: number; cycleId: number; name: string } => {
    intake.commitIntake(P.admin, { classId: CLASS, rows: [{ fullName: `SOS4 ${name}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `sos4-${name}` });
    const st = get('SELECT id FROM students WHERE full_name = ?', `SOS4 ${name}`);
    const cy = get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id);
    boLichTuTao(conn, cy.id);
    return { id: st.id, cycleId: cy.id, name: `SOS4 ${name}` };
  };
  const PAST_WEEK = weekSvc.mondayOf(addDays(TODAY, -14));
  const mkAttempt = (st: { id: number; cycleId: number }, no: number): any => luotThu(conn, attemptsSvc.createAttempt, P.admin, { chot: true,
    studentId: st.id, cycleId: st.cycleId, classId: CLASS, no, periodId: weekSvc.ensurePeriod(PAST_WEEK).id });
  const enter = (a: any, skill: string, band: number) => attemptsSvc.saveScore(P.admin, a.id, skill, {
    ...(skill === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(band) }
      : skill === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(band) }
      : { criteria: tieuChiThu(band) }),
    lyDo: 'Phép kiểm: sửa điểm nguồn',
  });
  const caseOf = (sid: number, category: string) => get('SELECT * FROM sos_cases WHERE student_id = ? AND category = ? ORDER BY id DESC LIMIT 1', sid, category);
  const plansOf = (caseId: number) => all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', caseId);
  /** GVBM đang dạy đúng kỹ năng; chưa phân công ai thì GVCN (đúng luật `suggestCaseOwner`). */
  const gvKyNang = (skill: string): number => (get("SELECT user_id n FROM teacher_assignments WHERE class_id = ? AND skill = ? AND status = 'active' LIMIT 1", CLASS, skill)
    ?? get("SELECT user_id n FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' LIMIT 1", CLASS)).n;
  const gvcn = () => get("SELECT user_id n FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' LIMIT 1", CLASS).n as number;
  /** MT1 SOS3: L, R, S 5.0 — ba Case, PA `Tutor · đến MT2`. */
  const mt1Sos3 = (name: string) => { const st = makeStudent(name); const a = mkAttempt(st, 1); for (const k of ['listening', 'reading', 'speaking']) enter(a, k, 5); return { st, a }; };
  /* OV-12c: Case MT lấy nguyên nhân từ nhận xét + nhóm của bài — "Xác nhận Case" của phép kiểm cũ nay ghi nhận xét vào ô (đường người dùng). */
  const nhanXet = (who: any, caseId: number, o: { primaryCode?: string | null; moTa?: string | null; [k: string]: unknown }) => nhanXetCaseThu(conn, attemptsSvc.saveScore, who, caseId, o);
  /** Ghi nguyên nhân bằng SQL (Task 3 chưa có Xác nhận Case). */
  const ghiNguyenNhan = (caseId: number) => conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, created_at) VALUES (?, 'primary', ?, ?)`)
    .run(caseId, d.issuesForTopic('listening', null)[0].code, new Date().toISOString());

  // ------------------------------------------------------------------ Task 3 · Case tự tạo v4
  check('SOS (3) · MT1 SOS3: Case + PA quy chế CHỜ XÁC NHẬN (planned, không hạn, không mốc, moc_quy_che), hạn xác nhận theo mức lúc Case ra đời; không có việc Ghi kết quả', () => {
    const { st } = mt1Sos3('T3a');
    const c = caseOf(st.id, 'listening');
    const iv = plansOf(c.id)[0];
    assert(plansOf(c.id).length === 1 && iv.preset === 1 && iv.kind === 'tutor' && iv.description === 'Kèm 1-1 · đến MT2' && iv.status === 'planned'
      && iv.confirmed_at === null && iv.confirmed_by === null && iv.action_due === null && iv.followup_due === null && iv.started_date === null
      && iv.moc_quy_che === 'until_next_mt', JSON.stringify(iv));
    /* Listening nhập trước (SOS 1 lúc Case ra đời) → 5 ngày; Speaking nhập sau cùng (SOS 3) → 3 ngày (PR-HAN). */
    assert(c.status === 'open' && c.han_xac_nhan === d.hanXacNhan(TODAY, { sosLevel: 1 }) && caseOf(st.id, 'speaking').han_xac_nhan === d.hanXacNhan(TODAY, { sosLevel: 3 }), JSON.stringify(c));
    const s = sosState.sosCaseState(c.id);
    /* OV-12c: bài chưa nhận xét (dữ liệu trước luật) → Case MT cũ "Chờ ghi nhận xét" (không còn "chờ nguyên nhân" của MT). */
    assert(s.dueOn === c.han_xac_nhan && s.choNhanXet && !s.awaitingCause && s.coPaChoXacNhan && s.choDuyetKhongTheoDoi === null, JSON.stringify(s));
    const keys = (myworkSvc.myWork(P.admin, { nguoi: 'tat-ca' }).items as any[]).map((i: any) => i.key as string);
    assert(!keys.includes(`action:${iv.id}`) && !keys.includes(`review:${iv.id}`), 'PA chờ xác nhận sinh việc Ghi kết quả');
  });
  /* OV-12c (chủ SP 14/10): BỎ chuông "Xác nhận nguyên nhân" cho Case MT — việc Xác nhận PA ở Công việc; GVCN vẫn nhận "SOS n · {tên}". */
  check('SOS (3) · Thông báo (OV-12c): Case MT KHÔNG có chuông "Xác nhận nguyên nhân"; GVCN "SOS 3 · {tên}"; GV W1 không nhận tin SOS, chỉ tin việc Case của mình', () => {
    const { st, a } = mt1Sos3('T3b');
    const c = caseOf(st.id, 'listening');
    /* Mức SOS trong tên là mức LÚC Case ra đời (nhập L trước → SOS 1); Speaking nhập sau cùng → SOS 3. */
    const nL = all(`SELECT * FROM notifications WHERE entity_type = 'sos_case' AND entity_id = ?`, c.id);
    /* PR-VAI-a (K1-42, Q20): tiêu đề = việc + em + lớp; thân "Case mới sau MT1: [MT1] Listening không đạt [SOS n] · hạn dd/mm". */
    assert(nL.length === 0, JSON.stringify(nL));
    const nS = all(`SELECT * FROM notifications WHERE entity_type = 'sos_case' AND entity_id = ?`, caseOf(st.id, 'speaking').id);
    assert(nS.length === 0, JSON.stringify(nS));
    /* GVCN nhận một thông báo mỗi lần mức SOS của lượt lên (khoá theo mức, có sẵn) — chỉ GVCN. */
    const nA = all(`SELECT * FROM notifications WHERE entity_type = 'assessment_attempt' AND entity_id = ? AND dedup_key NOT GLOB 'case-mt:*' ORDER BY id`, a.id);   // Đợt 92: tin việc Case cũng gắn lượt
    assert(nA.length >= 1 && nA.every((n: any) => n.user_id === gvcn()) && nA[nA.length - 1].title === `SOS 3 · ${st.name}`, JSON.stringify(nA));
    const w1 = P.w1Teacher.userId;
    const cuaW1 = all(`SELECT n.id FROM notifications n WHERE n.user_id = ? AND n.dedup_key NOT GLOB 'case-mt:*' AND ((n.entity_type = 'assessment_attempt' AND n.entity_id = ?)
      OR (n.entity_type = 'sos_case' AND n.entity_id IN (SELECT id FROM sos_cases WHERE student_id = ?)))`, w1, a.id, st.id);
    assert(w1 !== gvcn() && cuaW1.length === 0, `GV W1 nhận ${cuaW1.length}`);
  });
  check('SOS (3) · MT2 trượt lại, Case ĐÃ có nguyên nhân → mốc repeat + một PA quy chế mới chờ xác nhận theo hàng MT2 + hạn xác nhận đặt lại; PA cũ chạy nguyên tới lúc GV chọn (N331)', () => {
    const { st } = mt1Sos3('T3c');
    const c = caseOf(st.id, 'listening');
    ghiNguyenNhan(c.id);
    conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ? WHERE case_id = ?`)
      .run(TODAY, new Date().toISOString(), gvKyNang('listening'), c.id);
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(addDays(TODAY, -10), c.id);
    const cu = plansOf(c.id)[0];
    /* Mốc MT2 dự kiến muộn hơn ngày MT2 thật; hạn ghi kỳ này (T2) như lúc Xác nhận PA. */
    conn.prepare('UPDATE case_interventions SET followup_due = ?, action_due = ? WHERE id = ?').run(addDays(TODAY, 20), addDays(TODAY, 7), cu.id);
    const a2 = mkAttempt(st, 2);
    for (const k of ['listening', 'reading', 'speaking']) enter(a2, k, 5);
    const ivs = plansOf(c.id);
    assert(ivs.length === 2 && ivs[0].id === cu.id && ivs[0].status === 'started' && ivs[0].moc_quy_che === cu.moc_quy_che, JSON.stringify(ivs));
    assert(ivs[0].followup_due === addDays(TODAY, 20) && ivs[0].action_due === addDays(TODAY, 7), `PA cũ phải giữ nguyên mốc + hạn: ${JSON.stringify(ivs[0])}`);
    assert(ivs[1].status === 'planned' && ivs[1].confirmed_at === null && ivs[1].description === 'Kèm 1-1 · đến MT3' && ivs[1].moc_quy_che === 'until_next_mt', JSON.stringify(ivs[1]));
    assert(get('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', c.id).h === d.hanXacNhan(TODAY, { sosLevel: 1 }), 'hạn chưa đặt lại (L nhập trước: SOS 1 lúc đặt → 5 ngày)');
    assert(all(`SELECT kind FROM case_milestones WHERE case_id = ? AND attempt_id = ?`, c.id, a2.id).some((m: any) => m.kind === 'repeat'), 'thiếu mốc repeat');
    /* Lưu lại điểm (chạy lặp) không thêm PA thứ ba. */
    enter(a2, 'listening', 5);
    assert(plansOf(c.id).length === 2, 'chạy lặp nhân đôi PA');
  });
  check('PA-TRUNG (07/11) · MT4 trượt lại, PA quy chế "Tutor · đến lúc thi" (MT3) ĐANG CHẠY → vẫn một PA quy chế chờ để GV Chọn PA (N331 thay luật 07/11), hạn tính lại; PA đang chạy nguyên', () => {
    const st = makeStudent('PT1');
    const a3 = mkAttempt(st, 3);
    for (const k of ['listening', 'reading', 'speaking']) enter(a3, k, 5);
    const c = caseOf(st.id, 'listening');
    ghiNguyenNhan(c.id);
    conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ? WHERE case_id = ?`)
      .run(TODAY, new Date().toISOString(), gvKyNang('listening'), c.id);
    const han = addDays(TODAY, -10);
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(han, c.id);
    assert(plansOf(c.id).length === 1 && plansOf(c.id)[0].moc_quy_che === 'until_exam', JSON.stringify(plansOf(c.id)));
    const a4 = mkAttempt(st, 4);
    for (const k of ['listening', 'reading', 'speaking']) enter(a4, k, 5);
    assert(all(`SELECT kind FROM case_milestones WHERE case_id = ? AND attempt_id = ?`, c.id, a4.id).some((m: any) => m.kind === 'repeat'), 'thiếu mốc repeat');
    const ivs = plansOf(c.id);
    assert(ivs.length === 2 && ivs[0].status === 'started' && ivs[1].status === 'planned' && ivs[1].moc_quy_che === 'until_exam' && ivs[1].moc_tu_luot === a4.id, JSON.stringify(ivs));
    assert(get('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', c.id).h > han, 'hạn chưa tính lại');
  });
  {
    const k316: any = await import('../migrate/prK316.ts');
    const { chenPa } = await import('../cases/taoPa.ts');
    check('K3-16 · migrate prK316: PA cũ "đến MTn" đang chạy cạnh PA quy chế mới → Kết quả cuối + nhật ký; "đến lúc thi" / Case một PA không đụng; khoá; khôi phục trả mốc cũ', () => {
      const lam = (ten: string, moc: string) => {
        const { st } = mt1Sos3(ten);
        const c = caseOf(st.id, 'listening');
        conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ?, moc_quy_che = ?, followup_due = ?, action_due = ? WHERE case_id = ?`)
          .run(TODAY, new Date().toISOString(), gvKyNang('listening'), moc, addDays(TODAY, 30), addDays(TODAY, 7), c.id);
        return { c, cu: plansOf(c.id)[0] };
      };
      const a = lam('K316a', 'until_next_mt');
      const moi = chenPa(conn, [{ caseId: a.c.id, kind: 'tutor', description: 'Tutor · đến MT3', performerUserId: a.cu.performer_user_id, status: 'planned', preset: true, mocQuyChe: 'until_next_mt' }])[0];
      const b = lam('K316b', 'until_exam');
      chenPa(conn, [{ caseId: b.c.id, kind: 'tutor', description: 'Tutor · đến MT3', performerUserId: b.cu.performer_user_id, status: 'planned', preset: true, mocQuyChe: 'until_next_mt' }]);
      const motPa = lam('K316c', 'until_next_mt');
      const ds = k316.paCuK316(conn).map((r: any) => r.id);
      assert(ds.includes(a.cu.id) && !ds.includes(moi) && !ds.includes(b.cu.id) && !ds.includes(motPa.cu.id), JSON.stringify(ds));
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(k316.KHOA_PR_K316);
      const ap: string[] = [];
      k316.migratePrK316(conn, ap);
      const sau = get('SELECT followup_due f, action_due ad, moc_quy_che m, status s FROM case_interventions WHERE id = ?', a.cu.id);
      assert(sau.f <= TODAY && sau.m === 'until_next_mt' && sau.s === 'started' && d.laLanGhiCuoi({ preset: true, followupDue: sau.f, actionDue: sau.ad }, TODAY), JSON.stringify(sau));
      assert(ap.some((x) => x.startsWith('K3-16')) && !!get(`SELECT 1 FROM sos_case_history WHERE case_id = ? AND field = 'pa_het_moc_k316'`, a.c.id), JSON.stringify(ap));
      assert(get('SELECT followup_due f FROM case_interventions WHERE id = ?', b.cu.id).f === addDays(TODAY, 30), '"đến lúc thi" bị đổi');
      const ap2: string[] = [];
      k316.migratePrK316(conn, ap2);
      assert(ap2.length === 0, 'khoá: lần hai vẫn chạy');
      assert(k316.khoiPhucK316(conn).includes(a.cu.id) && get('SELECT followup_due f FROM case_interventions WHERE id = ?', a.cu.id).f === addDays(TODAY, 30), 'khôi phục không trả mốc cũ');
    });
  }
  {
    const mig: any = await import('../migrate/prPaTrung0711.ts');
    const kp: any = await import('../platform/khoiPhucRac.ts');
    const { chenPa } = await import('../cases/taoPa.ts');
    check('PA-TRUNG · migrate prPaTrung0711: PA "đến lúc thi" chờ xác nhận trùng PA cùng loại đang chạy → Thùng rác + lịch sử; PA đang chạy / "đến MTn" giữ; khoá → lần hai không làm gì; Khôi phục trả lại', () => {
      const { st } = mt1Sos3('PT2');
      const c = caseOf(st.id, 'listening');
      conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ?, moc_quy_che = 'until_exam' WHERE case_id = ?`)
        .run(TODAY, new Date().toISOString(), gvKyNang('listening'), c.id);
      const chay = plansOf(c.id)[0];
      const moi = (span: string) => chenPa(conn, [{ caseId: c.id, kind: 'tutor', description: 'Tutor · đến lúc thi', performerUserId: chay.performer_user_id, status: 'planned', preset: true, mocQuyChe: span }])[0];
      const trung = moi('until_exam');
      const khac = moi('until_next_mt');   // "đến MTn": PA cũ hết ở mốc của nó — không phải trùng
      assert(mig.paTrung(conn).some((r: any) => r.id === trung) && !mig.paTrung(conn).some((r: any) => r.id === khac), 'tập dọn sai');
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_PR_PA_TRUNG_0711);
      const ap: string[] = [];
      mig.migratePrPaTrung0711(conn, ap);
      const con = plansOf(c.id).map((r: any) => r.id);
      assert(!con.includes(trung) && con.includes(chay.id) && con.includes(khac) && ap.some((x) => x.startsWith('PA-TRUNG')), JSON.stringify({ con, ap }));
      const rac = get(`SELECT id FROM thung_rac WHERE loai = 'pa' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, trung);
      assert(!!rac && !!get(`SELECT 1 FROM sos_case_history WHERE case_id = ? AND field = 'don_pa_trung'`, c.id), 'thiếu thùng rác / lịch sử');
      const ap2: string[] = [];
      conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_exam' WHERE id = ?`).run(khac);
      mig.migratePrPaTrung0711(conn, ap2);
      assert(ap2.length === 0 && plansOf(c.id).some((r: any) => r.id === khac), 'khoá: lần hai vẫn dọn');
      kp.khoiPhucRac(P.admin, rac.id);
      assert(plansOf(c.id).some((r: any) => r.id === trung), 'Khôi phục không trả PA');
    });
    /** Case có hai PA quy chế "đến lúc thi" đều đã xác nhận: PA cũ bắt đầu 20 ngày trước + `nCu` kết quả, PA sau 5 ngày trước + `nSau` kết quả. */
    const haiPaXacNhan = (ten: string, nCu: number, nSau: number) => {
      const { st } = mt1Sos3(ten);
      const c = caseOf(st.id, 'listening');
      const xn = new Date().toISOString(), gv = gvKyNang('listening');
      conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ?, moc_quy_che = 'until_exam' WHERE case_id = ?`)
        .run(addDays(TODAY, -20), xn, gv, c.id);
      const cu = plansOf(c.id)[0].id as number;
      const sau = chenPa(conn, [{ caseId: c.id, kind: 'tutor', description: 'Tutor · đến lúc thi', performerUserId: gv, status: 'planned', preset: true, mocQuyChe: 'until_exam' }])[0];
      conn.prepare(`UPDATE case_interventions SET status = 'started', started_date = ?, confirmed_at = ?, confirmed_by = ? WHERE id = ?`).run(addDays(TODAY, -5), xn, gv, sau);
      const kq = (pa: number) => Number(conn.prepare(`INSERT INTO case_followups (case_id, intervention_id, observed_on, outcome, note, created_at) VALUES (?,?,?, 'improved', 'Tiến bộ', ?)`)
        .run(c.id, pa, TODAY, xn).lastInsertRowid);
      for (let k = 0; k < nCu; k++) kq(cu);
      const kqSau = Array.from({ length: nSau }, () => kq(sau));
      return { c, cu, sau, kqSau, dsDon: () => mig.paTrung(conn).filter((r: any) => r.case_id === c.id).map((r: any) => r.id) };
    };
    check('PA-TRUNG · migrate: hai PA "đến lúc thi" ĐỀU đã xác nhận, cùng số kết quả → giữ PA bắt đầu sớm hơn', () => {
      const x = haiPaXacNhan('PT3', 0, 0);
      assert(JSON.stringify(x.dsDon()) === JSON.stringify([x.sau]), `tập dọn ${JSON.stringify(x.dsDon())} (giữ ${x.cu})`);
    });
    check('PA-TRUNG · migrate: PA sau CÓ kết quả, PA cũ chưa (Case 28) → giữ PA sau, PA cũ vào Thùng rác — không mất kết quả GV đã ghi', () => {
      const x = haiPaXacNhan('PT4', 0, 1);
      assert(JSON.stringify(x.dsDon()) === JSON.stringify([x.cu]), `tập dọn ${JSON.stringify(x.dsDon())} (giữ ${x.sau})`);
      mig.donPaTrung(conn);
      assert(JSON.stringify(plansOf(x.c.id).map((r: any) => r.id)) === JSON.stringify([x.sau]) && !!get('SELECT 1 FROM case_followups WHERE id = ?', x.kqSau[0]), 'kết quả đã ghi bị mất');
    });
    check('PA-TRUNG · migrate: PA cũ nhiều kết quả hơn → giữ PA cũ; PA sau + kết quả của nó vào Thùng rác; Khôi phục trả đủ PA + kết quả', () => {
      const x = haiPaXacNhan('PT5', 2, 1);
      assert(JSON.stringify(x.dsDon()) === JSON.stringify([x.sau]), `tập dọn ${JSON.stringify(x.dsDon())} (giữ ${x.cu})`);
      mig.donPaTrung(conn);
      assert(JSON.stringify(plansOf(x.c.id).map((r: any) => r.id)) === JSON.stringify([x.cu]) && !get('SELECT 1 FROM case_followups WHERE id = ?', x.kqSau[0]), 'PA sau / kết quả còn');
      const rac = get(`SELECT id FROM thung_rac WHERE loai = 'pa' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, x.sau);
      kp.khoiPhucRac(P.admin, rac.id);
      assert(plansOf(x.c.id).length === 2 && get('SELECT intervention_id i FROM case_followups WHERE id = ?', x.kqSau[0])?.i === x.sau, 'Khôi phục không trả đủ PA + kết quả');
    });
  }
  check('SOS (3) · + Case cùng kỹ năng đang chờ xác nhận nguyên nhân → 400, không gộp (K3-23)', () => {
    const { st } = mt1Sos3('T3d');
    const c = caseOf(st.id, 'listening');
    assertThrows(() => cases.reportIssue(P.mbManager, { studentId: st.id, cycleId: st.cycleId, topic: 'listening', primaryCode: d.issuesForTopic('listening', null)[0].code,
      title: 'Báo thêm', summary: 'HV nghe chưa bắt được ý chính ở phần 3, cần xem lại.', mergeIntoExisting: true }),
      /Listening đang có Case chờ mô tả \(MT1 · SOS 3\) — mở Case để ghi mô tả\./, 'gộp vào Case chờ nguyên nhân (OV-12c: MT cũ chờ ghi nhận xét)');
    assert(get('SELECT COUNT(*) n FROM case_issues WHERE case_id = ?', c.id).n === 0, 'đã gộp nguyên nhân');
  });

  // ------------------------------------------------------------------ Task 4 · Xác nhận Case + Xác nhận PA
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const L_CODE = d.issuesForTopic('listening', null)[0].code;
  const XN = { primaryCode: L_CODE, urgency: 'attention', moTa: 'HV nghe sót số và tên riêng ở Part 1–2.' };
  const MO_TA = 'Tutor Listening hai buổi mỗi tuần, cô Hà chữa bài nghe.';
  check('SOS (4) · (OV-12c) Case MT: Xác nhận Case → 400; nguyên nhân = nhận xét + nhóm ghi ở bài (chip 1 = chính, quan sát = nhận xét) → Chờ xác nhận PA; tên Case giữ; Case vẫn open', () => {
    const { st } = mt1Sos3('T4a');
    const c = caseOf(st.id, 'listening');
    const gv = P.admin;
    assertThrows(() => sosAuto.xacNhanCase(gv, c.id, { ...XN, tenGiua: 'Listening Part 1–2 không đạt' }), /nhận xét của bài/, 'Case MT không còn Xác nhận Case');
    const L2 = d.issuesForTopic('listening', null)[1].code;
    nhanXet(gv, c.id, { primaryCode: L_CODE, moTa: XN.moTa });
    attemptsSvc.saveScore(gv, c.attempt_id, 'listening', { nhomNguyenNhan: [L_CODE, L2] });
    const sau = get('SELECT * FROM sos_cases WHERE id = ?', c.id);
    assert(sau.status === 'open', JSON.stringify(sau));
    const iss = all(`SELECT role, taxonomy_code t, observation o FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END`, c.id);
    assert(iss.length === 2 && iss[0].t === L_CODE && iss[0].o === XN.moTa && iss[1].role === 'secondary' && iss[1].t === L2, JSON.stringify(iss));
    assert((cases.caseDetail(gv, c.id) as any).trangThaiV4.k === 'cho-xac-nhan-pa', 'Chờ xác nhận PA');
    assert(cases.caseTitleOf(sau) === '[MT1] Listening không đạt [SOS 3]', cases.caseTitleOf(sau));
  });
  check('SOS (4) · Xác nhận PA: chưa nguyên nhân → 400; mô tả < 15 → 400; đủ → started hôm nay, hạn T2, mốc từ ngày xác nhận, người đổi được, Case in_progress; lần hai → 400; GV W1 → 403', () => {
    const { st } = mt1Sos3('T4b');
    const c = caseOf(st.id, 'reading');
    const iv = plansOf(c.id)[0];
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: MO_TA })), /Viết Mô tả Case trước/, 'chưa nguyên nhân (OV-12c: bài chưa nhận xét)');
    nhanXet(P.admin, c.id, { ...XN, primaryCode: d.issuesForTopic('reading', null)[0].code });
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: 'ngắn' })), /ít nhất 8/, 'mô tả ngắn');   // #4 ngưỡng chung
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.w1Teacher, iv.id, duXacNhan(conn, iv.id, { description: MO_TA })), /phân công/, 'GV W1');
    sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: MO_TA, performerUserId: P.coreTeacher.userId }));
    const sau = get('SELECT * FROM case_interventions WHERE id = ?', iv.id);
    assert(sau.status === 'started' && sau.started_date === TODAY && sau.cycle_started_on === TODAY && sau.cycle_no === 1
      && sau.action_due === d.hanKyGhiKetQua(TODAY) && sau.followup_due === null /* until_next_mt, chưa có lịch MT2 */
      && sau.confirmed_by === P.admin.userId && sau.performer_user_id === P.coreTeacher.userId && sau.description === MO_TA, JSON.stringify(sau));
    assert(get('SELECT status FROM sos_cases WHERE id = ?', c.id).status === 'in_progress', 'Case in_progress');
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: MO_TA })), /đã được xác nhận rồi/, 'lần hai');
    const pa = (cases.caseDetail(P.admin, c.id) as any).interventions.find((x: any) => x.id === iv.id);
    assert(pa.batBuoc && pa.mocChu === 'đến MT2 · chưa có lịch' && pa.lanCuoi === false && !pa.awaitingConfirmation, JSON.stringify(pa));
  });

  // ------------------------------------------------------------------ Task 5 · Không cần theo dõi = thẻ Chờ duyệt; Báo QL đọc han_xac_nhan
  const yc: any = await import('../duyet/yeuCau.ts');
  const effectiveness: any = await import('../cases/effectiveness.ts');
  const theKtd = (caseId: number) => get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, caseId);
  const coViec = (who: any, key: string, nguoi?: string) => (myworkSvc.myWork(who, nguoi ? { nguoi } : {}).items as any[]).some((i: any) => i.key === key);
  /** MT2: W1 đạt, W2 + Speaking dưới → Case W2 của GVBM W2 (đúng kỹ năng — C02). */
  const mt2W2 = (name: string) => { const st = makeStudent(name); const a = mkAttempt(st, 2); enter(a, 'writing1', 7); enter(a, 'writing2', 5.5); enter(a, 'speaking', 5); return { st, a }; };
  const cvL = (st: any) => caseOf(st.id, 'writing2');
  check('SOS (5) · GVBM gửi → thẻ khong_theo_doi Học thuật, hạn 5 ngày; Case chưa đóng, trạng thái "Chờ Quản lý duyệt · không theo dõi"; việc cause biến; gửi lần hai / Case có nguyên nhân → 400', () => {
    const { st } = mt2W2('T5a');
    const c = cvL(st);
    const owner = P.w2Teacher;
    assert(coViec(owner, `ghi_nhan_xet:${c.id}`), 'trước khi gửi phải có việc Ghi nhận xét (OV-12c: Case MT cũ)');
    sosAuto.guiKhongTheoDoi(owner, c.id, { reasonCode: 'single_incident' });
    const the = theKtd(c.id);
    assert(the && the.trang_thai === 'cho' && the.phan_loai === 'hoc-thuat' && the.han_duyet === d.hanTheoNgay(TODAY, 5) && the.nguoi_xin === owner.userId, JSON.stringify(the));
    const dto = cases.caseDetail(owner, c.id) as any;
    assert(dto.status !== 'done' && dto.sos.choDuyetKhongTheoDoi && dto.yeuCauCase?.id === the.id, 'Case chưa đóng + thẻ trong caseDetail');
    const s = d.trangThaiCaseV4({ status: dto.status, fromSos: true, hasCause: false, dismissed: false, systemClosed: false,
      choDuyetKhongTheoDoi: !!dto.sos.choDuyetKhongTheoDoi, coPaChoXacNhan: dto.sos.coPaChoXacNhan, hanXacNhan: dto.sos.dueOn }, TODAY);
    assert(s.k === 'cho-duyet-khong-theo-doi', s.k);
    assert(!coViec(owner, `ghi_nhan_xet:${c.id}`), 'việc Ghi nhận xét còn sau khi gửi');
    assertThrows(() => sosAuto.guiKhongTheoDoi(owner, c.id, { reasonCode: 'single_incident' }), /đang chờ Head duyệt/, 'gửi lần hai');
    nhanXet(owner, c.id, { ...XN, primaryCode: d.issuesForTopic('writing2', null)[0].code });
    assertThrows(() => sosAuto.xacNhanPaQuyChe(owner, plansOf(c.id)[0].id, duXacNhan(conn, plansOf(c.id)[0].id, { description: MO_TA })), /chờ Head duyệt/, 'xác nhận PA khi đang chờ thẻ');
    /* OV-12c: Case MT có nguyên nhân (nhận xét) mà PA chưa chạy → vẫn gửi "Không cần theo dõi" được; PA đã chạy → kết thúc bằng Chốt Case. */
    const c2 = caseOf(st.id, 'speaking');
    nhanXet(P.admin, c2.id, { ...XN, primaryCode: d.issuesForTopic('speaking', null)[0].code });
    sosAuto.guiKhongTheoDoi(P.admin, c2.id, { reasonCode: 'single_incident' });
    assert(theKtd(c2.id)?.trang_thai === 'cho', 'Không cần theo dõi ở bước chờ xác nhận PA');
  });
  check('SOS (5) · Quản lý Duyệt → Case done + dismiss_reason, PA chờ xác nhận cancelled khong_theo_doi, không vào hiệu quả; 3 mốc lịch sử', () => {
    const { st } = mt2W2('T5b');
    const c = cvL(st);
    sosAuto.guiKhongTheoDoi(P.w2Teacher, c.id, { reasonCode: 'other', reasonText: 'HV ốm cả tuần thi' });
    yc.duyetYeuCau(P.mbManager, theKtd(c.id).id);
    const sau = get('SELECT * FROM sos_cases WHERE id = ?', c.id);
    assert(sau.status === 'done' && sau.dismiss_reason_code === 'other' && sau.dismiss_reason_text === 'HV ốm cả tuần thi' && sau.closed_by === P.mbManager.userId, JSON.stringify(sau));
    const iv = plansOf(c.id)[0];
    assert(iv.status === 'cancelled' && iv.closed_reason === 'khong_theo_doi', JSON.stringify(iv));
    assert(!effectiveness.planOutcomes({ studentIds: [st.id] }).some((r: any) => r.id === iv.id), 'vào hiệu quả');
    const moc = all('SELECT kind FROM case_milestones WHERE case_id = ? ORDER BY id', c.id).map((m: any) => m.kind);
    assert(['xin_khong_theo_doi', 'ql_duyet_khong_theo_doi', 'closed'].every((k) => moc.includes(k)), moc.join());
    assert(theKtd(c.id).trang_thai === 'duyet', 'thẻ chưa chốt');
  });
  check('SOS (5) · Quản lý Từ chối (lý do bắt buộc) → Case mở, hạn mới 3 ngày, mốc + lý do, người xin nhận "Quản lý từ chối"', () => {
    const { st } = mt2W2('T5c');
    const c = cvL(st);
    const owner = P.w2Teacher;
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(addDays(TODAY, -5), c.id);
    sosAuto.guiKhongTheoDoi(owner, c.id, { reasonCode: 'single_incident' });
    const the = theKtd(c.id);
    assertThrows(() => yc.tuChoiYeuCau(P.mbManager, the.id, ''), /lý do/, 'thiếu lý do');
    yc.tuChoiYeuCau(P.mbManager, the.id, 'HV trượt hai kỹ năng, cần theo dõi');
    const sau = get('SELECT * FROM sos_cases WHERE id = ?', c.id);
    assert(sau.status === 'open' && sau.han_xac_nhan === d.hanXacNhan(TODAY), JSON.stringify(sau));
    assert(get(`SELECT note FROM case_milestones WHERE case_id = ? AND kind = 'ql_tu_choi_khong_theo_doi'`, c.id)?.note === 'HV trượt hai kỹ năng, cần theo dõi', 'mốc từ chối');
    assert(all(`SELECT title FROM notifications WHERE user_id = ? AND entity_type = 'yeu_cau_duyet' AND entity_id = ?`, owner.userId, the.id)
      .some((n: any) => /Bị từ chối: HV trượt/.test(n.title)), 'GVBM không nhận thông báo từ chối');
    assert(sosState.sosCaseState(c.id).choNhanXet, 'về chờ (OV-12c: Case MT cũ chờ ghi nhận xét)');
  });
  check('SOS (5) · Case đóng vì lý do khác (sửa điểm thành đạt) → thẻ tự đóng (S4-7); Báo QL: quá hạn → thẻ; đang chờ thẻ không theo dõi → không thẻ; có nguyên nhân → tự đóng', () => {
    const { st, a } = mt1Sos3('T5d');
    const cS = caseOf(st.id, 'speaking');
    sosAuto.guiKhongTheoDoi(P.admin, cS.id, { reasonCode: 'single_incident' });
    enter(a, 'speaking', 7);                                   // sửa điểm Speaking thành đạt → Case tự huỷ
    yc.quetYeuCau(TODAY);
    assert(theKtd(cS.id).trang_thai === 'tu_dong', `thẻ: ${theKtd(cS.id).trang_thai} · case ${get('SELECT status FROM sos_cases WHERE id = ?', cS.id).status}`);
    const cL = caseOf(st.id, 'listening'), cR = caseOf(st.id, 'reading');
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id IN (?, ?)').run(addDays(TODAY, -1), cL.id, cR.id);
    sosAuto.guiKhongTheoDoi(P.admin, cR.id, { reasonCode: 'single_incident' });
    yc.quetYeuCau(TODAY);
    const baoLen = (id: number) => get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bao_len_nguyen_nhan' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, id);
    /* OV-12c: Case MT không còn thẻ "Báo lên nguyên nhân" (Progress vẫn có — phép kiểm S1→LT2a). */
    assert(!baoLen(cL.id), 'Case MT quá hạn vẫn bị Báo lên nguyên nhân');
    assert(!baoLen(cR.id), 'Case đang chờ thẻ không theo dõi vẫn bị Báo QL');
  });

  // ------------------------------------------------------------------ Task 6 · PA bắt buộc: Ghi kết quả cuối, khoá Thay/Kết thúc, mốc, Hoàn thành
  const W2_CODE = d.issuesForTopic('writing2', null)[0].code;
  /** Case W2 + PA quy chế `Tự học · 1 tháng` ĐÃ xác nhận (đang chạy). */
  const w2DangChay = (name: string) => {
    const { st, a } = mt2W2(name);
    const c = cvL(st);
    const iv = plansOf(c.id)[0];
    nhanXet(P.w2Teacher, c.id, { primaryCode: W2_CODE, urgency: 'attention', moTa: 'HV viết lạc đề ở Task 2, lập luận yếu.' });
    sosAuto.xacNhanPaQuyChe(P.w2Teacher, iv.id, duXacNhan(conn, iv.id, { description: 'Tự học Writing Task 2, viết hai bài mỗi tuần.' }));
    return { st, a, c, iv: get('SELECT * FROM case_interventions WHERE id = ?', iv.id) };
  };
  const KQ = { outcome: 'partial', note: 'HV viết đủ ý hơn, còn lỗi mạch lạc.' };
  check('SOS (6) · PA quy chế chưa tới mốc: Thay / Kết thúc → 400; Điều chỉnh chỉ nhận người + mô tả (gửi ngày bị bỏ qua, mốc giữ)', () => {
    const { iv } = w2DangChay('T6a');
    for (const decision of ['replace', 'end']) {
      assertThrows(() => cases.updateResult(P.w2Teacher, iv.id, { ...KQ, decision, decisionNote: 'Thử đổi phương án khác', newPlan: { kind: 'tutor', description: 'Tutor Writing' } }),
        decision === 'end' ? /cần Head duyệt/ : /PA theo quy chế — không thay ở đây/, decision);   // Đợt 39b: Kết thúc PA cần Head duyệt
    }
    assertThrows(() => cases.updateResult(P.w2Teacher, iv.id, { ...KQ, mode: 'end', nextStep: 'complete' }), /cần Head duyệt/, 'mode end kiểu cũ');
    cases.updateResult(P.w2Teacher, iv.id, { ...KQ, decision: 'adjust', decisionNote: 'Tăng số bài viết mỗi tuần',
      adjust: { description: 'Tự học Writing Task 2, ba bài mỗi tuần', followupDue: addDays(TODAY, 60) } });
    const sau = get('SELECT * FROM case_interventions WHERE id = ?', iv.id);
    assert(sau.description === 'Tự học Writing Task 2, ba bài mỗi tuần' && sau.followup_due === iv.followup_due && sau.status === 'started', JSON.stringify(sau));
  });
  check('N273 c18 · GV phụ trách PA quy chế (không là GVCN): thấy "Kết thúc sớm…", gửi Head duyệt (Đợt 39b) + Mở lại được khi Head đã khép; GV ngoài Case 403', () => {
    const { iv, c } = w2DangChay('T6k');
    assert(P.w2Teacher.userId !== gvcn(), 'tiền đề: GV Writing không là GVCN');
    const dto = (cases.caseDetail(P.w2Teacher, c.id) as any).interventions.find((x: any) => x.id === iv.id);
    assert(dto.ketThucSom === true, `cờ ketThucSom cho GV phụ trách: ${dto.ketThucSom}`);
    let e: any = null; try { cases.ketThucPaQuyChe(P.w1Teacher, iv.id, { lyDo: 'HV đổi lịch, ngừng PA này.' }); } catch (x) { e = x; }
    assert(e?.status === 403, `GV ngoài PA → 403: ${e?.status} ${e?.message}`);
    cases.ketThucPaQuyChe(P.w2Teacher, iv.id, { lyDo: 'HV đổi lịch, ngừng PA này.' });
    assert(get('SELECT status FROM case_interventions WHERE id = ?', iv.id).status === 'started'
      && get(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai = 'ket_thuc_pa' AND trang_thai = 'cho' AND doi_tuong_id = ?`, iv.id).n === 1, 'GV gửi: PA còn chạy, một thẻ chờ');
    cases.ketThucPaQuyChe(P.mbManager, iv.id, { lyDo: 'HV đổi lịch, ngừng PA này.' });
    const sau = get('SELECT status, closed_reason FROM case_interventions WHERE id = ?', iv.id);
    assert(sau.status === 'completed' && sau.closed_reason === 'ket_thuc_som', JSON.stringify(sau));
    voiXacNhan(() => cases.hoanTacKetThucPa(P.w2Teacher, iv.id));
    assert(get('SELECT status FROM case_interventions WHERE id = ?', iv.id).status === 'started', 'Mở lại PA');
  });
  check('SOS (6) · Lần cuối (chạm mốc) → PA completed het_moc, không cần quyết định; "Chưa đủ dữ liệu" cần lý do ≥ 8', () => {
    const { iv, c } = w2DangChay('T6b');
    conn.prepare('UPDATE case_interventions SET followup_due = ? WHERE id = ?').run(addDays(iv.action_due, -1), iv.id);   // tuần đang ghi chứa mốc
    assert((cases.caseDetail(P.w2Teacher, c.id) as any).interventions.find((x: any) => x.id === iv.id).lanCuoi === true, 'DTO lanCuoi');
    assertThrows(() => cases.updateResult(P.w2Teacher, iv.id, { outcome: 'insufficient', note: 'HV nghỉ ốm cả tuần cuối.' }), /Lý do/, 'insufficient thiếu lý do');
    cases.updateResult(P.w2Teacher, iv.id, { outcome: 'insufficient', note: 'HV nghỉ ốm cả tuần cuối.', decisionNote: 'HV ốm, không đủ bài để đánh giá' });
    const sau = get('SELECT * FROM case_interventions WHERE id = ?', iv.id);
    assert(sau.status === 'completed' && sau.closed_reason === 'het_moc' && sau.completed_date === TODAY, JSON.stringify(sau));
  });
  check('SOS (6) · PA thường: followup_due luôn NULL (thêm, duyệt, ghi kết quả); Hoàn thành bị chặn khi PA quy chế chưa khép', () => {
    const { c } = w2DangChay('T6c');
    const dto = cases.recordIntervention(P.w2Teacher, c.id, { kind: 'tutor', description: 'Tutor Writing Task 2 hai buổi', status: 'started', performerSelf: true, followupDue: addDays(TODAY, 30) }) as any;
    const tay = dto.interventions.find((x: any) => !x.preset);
    assert(tay.followupDue === null, `PA thường có ngày: ${tay.followupDue}`);
    cases.updateResult(P.w2Teacher, tay.id, { ...KQ, decision: 'keep', soBuoi: 0 });
    assert(get('SELECT followup_due f FROM case_interventions WHERE id = ?', tay.id).f === null, 'Giữ nguyên đặt ngày mặc định');
    const ht = (cases.caseDetail(P.mbManager, c.id) as any).hoanThanh;
    assert(ht.an && /^Hoàn thành được sau khi PA theo quy chế kết thúc \(1 tháng · đến /.test(ht.dong), JSON.stringify(ht));
    assertThrows(() => cases.closeCaseOutcome(P.mbManager, c.id, { outcome: 'improved', note: 'HV tiến bộ rõ ở Task 2.' }), /có PA theo quy chế — kết thúc sớm/, 'Hoàn thành sớm: RKC-2a hỏi, không chặn');
    assertThrows(() => cases.closeCaseOutcome(P.mbManager, c.id, { note: 'HV tiến bộ rõ ở Task 2.' }), /Mức độ thành công/, 'thiếu kết quả (K3-19)');
  });
  check('SOS (6) · until_exam chưa có ngày thi → PA chạy, OV-13a (B): mốc = MT cuối của lộ trình ("đến MT{n} · W…"), không việc Nhập ngày thi; có ngày thi rồi mở Case → mốc theo ngày thi', () => {
    const st = makeStudent('T6d'); const a = mkAttempt(st, 3); enter(a, 'writing1', 7); enter(a, 'writing2', 5.5);
    const c = cvL(st);
    const iv = plansOf(c.id)[0];
    assert(iv.moc_quy_che === 'until_exam', iv.moc_quy_che);
    conn.prepare('UPDATE learning_cycles SET exam_period_id = NULL, exam_month = NULL, exam_date = NULL WHERE id = ?').run(st.cycleId);
    nhanXet(P.w2Teacher, c.id, { primaryCode: W2_CODE, urgency: 'attention', moTa: 'HV viết lạc đề ở Task 2, lập luận yếu.' });
    sosAuto.xacNhanPaQuyChe(P.w2Teacher, iv.id, duXacNhan(conn, iv.id, { description: 'Tutor Writing Task 2 tới lúc thi, hai buổi mỗi tuần.' }));
    const mtCuoi = sosAuto.mtCuoiCuaLoTrinh([st.cycleId]).get(st.cycleId);
    assert(mtCuoi, 'lộ trình thử phải có MT cuối đã xếp tuần');
    const pa = (cases.caseDetail(P.w2Teacher, c.id) as any).interventions.find((x: any) => x.id === iv.id);
    const moc = sosAuto.mocTheoMtCuoi(mtCuoi.chuNhat, TODAY);   // rà #406: không sớm hơn xác nhận + 4 tuần
    assert(pa.status === 'started' && pa.followupDue === moc
      && (moc === mtCuoi.chuNhat ? pa.mocChu === `đến MT${mtCuoi.so} · ${d.tuanLich(mtCuoi.chuNhat, TODAY)}` : /^đến lúc thi · /.test(pa.mocChu)), JSON.stringify(pa));
    assert(!(myworkSvc.myWork(P.mbManager, {}).items as any[]).some((x: any) => x.key === `moc:${iv.id}`), 'không còn việc Nhập ngày thi');
    const tuanThi = weekSvc.mondayOf(addDays(TODAY, 70));
    conn.prepare('UPDATE learning_cycles SET exam_period_id = ? WHERE id = ?').run(weekSvc.ensurePeriod(tuanThi).id, st.cycleId);
    sosAuto.dienMocQuyChe({ caseIds: [c.id] });   // logic-cham-case PR3: đường ghi ngày thi (`updateCycle` → `henDienMoc`) điền mốc — mở Case không ghi nữa
    assert(get('SELECT followup_due f FROM case_interventions WHERE id = ?', iv.id).f === addDays(tuanThi, 6), 'mốc chưa tự điền');
    assert(!(myworkSvc.myWork(P.mbManager, {}).items as any[]).some((x: any) => x.key === `moc:${iv.id}`), 'việc Nhập ngày thi còn');
  });
  /* N219 A2 (N217): bỏ K3-44 — chuyển lớp FT → FT không đổi người làm PA quy chế ngay (PA đi theo chủ lúc bàn giao Case, N140). Phép kiểm hành vi: prN219A2 "Đường 3". */
  check('SOS (6) · Chuyển lớp FT → FT KHÔNG đổi người làm PA quy chế (N219 A2 bỏ K3-44 `banGiaoPaQuyChe`)', () => {
    assert(!('banGiaoPaQuyChe' in sosAuto), 'còn hàm banGiaoPaQuyChe');
    assert(!/banGiaoPaQuyChe/.test(fs.readFileSync(path.join(REPO, 'server/src/classes/luatLoTrinh.ts'), 'utf8')), 'Chuyển lớp còn gọi bàn giao PA quy chế');
  });

  // ------------------------------------------------------------------ Task 7 · Việc cần làm, Tạm dừng, số liệu
  const studentsSvc: any = await import('../students/students.ts');
  const profileSvc: any = await import('../students/profile.ts');
  const viecCua = (who: any) => myworkSvc.myWork(who, {}).items as any[];
  check('SOS (7) · Việc GVBM: "Xác nhận nguyên nhân Writing Task 2 · {HV}" → sau Xác nhận Case: "Xác nhận PA · … · {HV}" cùng hạn, nhóm Case học thuật; PA chờ xác nhận không sinh Ghi kết quả', () => {
    const { st } = mt2W2('T7a');
    const c = cvL(st);
    const iv = plansOf(c.id)[0];
    /* OV-12c: Case MT cũ (bài chưa nhận xét) → "Ghi nhận xét Writing Task 2 · MT2 · {HV}"; ghi xong → "Xác nhận PA". */
    const cause = viecCua(P.w2Teacher).find((i) => i.key === `ghi_nhan_xet:${c.id}`);
    assert(cause && cause.tieuDe === `Mô tả Case · Writing Task 2 · MT2 · ${st.name}` && cause.due === c.han_xac_nhan && cause.actionLabel === 'Mô tả Case', JSON.stringify(cause));
    /* PR-VAI-b (Q5): `headline.next` → `dauHoSo.viec.cuaBan` — GVBM W2 thấy "Ghi nhận xét W2" là việc của mình. */
    assert(/^Mô tả Case W/.test(profileSvc.studentProfile(P.w2Teacher, st.id).dauHoSo.viec.cuaBan[0]?.chu ?? ''), 'đầu hồ sơ chưa dùng việc tiếp v4');
    nhanXet(P.w2Teacher, c.id, { primaryCode: W2_CODE, urgency: 'attention', moTa: 'HV viết lạc đề ở Task 2, lập luận yếu.' });
    const ds = viecCua(P.w2Teacher);
    const xn = ds.find((i) => i.key === `xnpa:${iv.id}`);
    assert(xn && xn.group === 'xac_nhan_pa' && xn.tieuDe === `Xác nhận PA · Writing Task 2 · ${st.name}` && xn.due === c.han_xac_nhan, JSON.stringify(xn));
    assert(!ds.some((i) => i.key === `ghi_nhan_xet:${c.id}` || i.key === `action:${iv.id}`), 'còn dòng Ghi nhận xét hoặc Ghi kết quả cho PA chờ xác nhận');
    assert(d.nhomViecCua('xac_nhan_pa') === 'case-hoc-thuat' && d.LOAI_HAN_CUA_VIEC.xac_nhan_pa === 'xac-minh-sos', 'nhóm / loại hạn');
  });
  /* Lưu trữ (chủ SP 26/11, thay K3-41 cho việc đã đóng): Tạm dừng đóng Case / PA; Quay lại học KHÔNG mở lại. */
  check('SOS (7) · HV Tạm dừng: Case / PA đóng (N539 ①; không dòng việc, không Báo QL); Quay lại học không mở lại', () => {
    const { st } = mt2W2('T7b');
    const c = cvL(st); const cS = caseOf(st.id, 'speaking');
    const { iv } = (() => {
      nhanXet(P.admin, cS.id, { primaryCode: d.issuesForTopic('speaking', null)[0].code, urgency: 'attention', moTa: 'HV nói ngắn, thiếu ý mở rộng.' });
      sosAuto.xacNhanPaQuyChe(P.admin, plansOf(cS.id)[0].id, duXacNhan(conn, plansOf(cS.id)[0].id, { description: 'Tự học Speaking, ghi âm mỗi tuần một bài.' }));
      return { iv: plansOf(cS.id)[0] };
    })();
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(addDays(TODAY, -3), c.id);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(addDays(TODAY, -3), iv.id);
    studentsSvc.setStudentStatus(P.admin, st.id, 'inactive', TODAY, 'Nghỉ ốm dài ngày');
    const khoa = (myworkSvc.myWork(P.admin, { nguoi: 'tat-ca' }).items as any[]).map((i: any) => i.key as string);
    assert(!khoa.includes(`ghi_nhan_xet:${c.id}`) && !khoa.includes(`action:${iv.id}`), 'HV Tạm dừng còn dòng việc Case');
    yc.quetYeuCau(TODAY);
    assert(!get(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'bao_len_nguyen_nhan' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id), 'HV Tạm dừng bị Báo QL');
    const dong = () => get('SELECT status, system_close_reason AS r FROM sos_cases WHERE id = ?', c.id).r === 'luu_tru' && !['planned', 'started'].includes(get('SELECT status FROM case_interventions WHERE id = ?', iv.id).status);
    assert(dong(), 'Tạm dừng chưa đóng Case / PA');
    studentsSvc.setStudentStatus(P.admin, st.id, 'active', TODAY, 'Quay lại học');
    const khoa2 = (myworkSvc.myWork(P.admin, { nguoi: 'tat-ca' }).items as any[]).map((i: any) => i.key as string);
    assert(dong() && !khoa2.includes(`ghi_nhan_xet:${c.id}`) && !khoa2.includes(`action:${iv.id}`), 'Quay lại học mở lại Case / PA');
  });
  check('SOS (7) · Hiệu quả PA: PA huỷ không theo dõi, PA chờ xác nhận, PA hệ thống đóng không vào N; cột Xử lý Tổng hợp theo trạng thái v4 (K1-20, K1-23, K5-55)', () => {
    const { st } = mt2W2('T7c');
    const c = cvL(st);
    sosAuto.guiKhongTheoDoi(P.w2Teacher, c.id, { reasonCode: 'single_incident' });
    yc.duyetYeuCau(P.mbManager, theKtd(c.id).id);
    const ids = new Set((effectiveness.planOutcomes({ studentIds: [st.id] }) as any[]).map((r: any) => r.id));
    for (const iv of all('SELECT id FROM case_interventions WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?)', st.id)) {
      assert(!ids.has(iv.id), `PA ${iv.id} vào hiệu quả`);
    }
    /* OV-12d (chủ SP 14/10): ba cột — mọi trạng thái chờ người chốt vào Chờ duyệt; xong / huỷ chỉ trong tổng HV - Case. */
    assert(d.cotXuLy('cho-nguyen-nhan', false) === 'choDuyet' && d.cotXuLy('cho-xac-nhan-pa', false) === 'choDuyet' && d.cotXuLy('huy-khong-theo-doi', false) === 'xongHuy'
      && d.cotXuLy('cho-duyet-khong-theo-doi', false) === 'choDuyet' && d.cotXuLy('cho-nhan-xet', false) === 'choDuyet', 'cotXuLy');
    const cot = d.cotTongHopFor('ft').filter((x: any) => x.nhom === 'xu-ly').map((x: any) => x.nhan('ft'));
    assert(cot.join('|') === 'HV - Case|Chưa chốt PA|Đang xử lý', cot.join('|'));
  });

  // ------------------------------------------------------------------ Task 8 · HangCase / HangPA (quét nguồn + luật)
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const hamCua = (src: string, ten: string) => /* thân một hàm cấp cao nhất: từ `function ten` tới hàm kế tiếp */
    (new RegExp(`function ${ten}\\b[\\s\\S]*?(?=\\r?\\n(?:export )?function |$)`).exec(src) ?? [''])[0];
  check('SOS (8) · Hành trình: trangThaiHop nhãn §7.3 (K3-29); viecTiepPhuongAn có Chờ xác nhận / Ghi kết quả cuối', () => {
    const h = d.trangThaiHop({ caseMo: [{ mo: '2026-08-01', soPa: 1, choNguyenNhan: true }], coTungCase: true, diemCuoiChuaDat: null, xongGanNhat: null }, '2026-09-22');
    assert(h?.chu === 'Chưa xong · chờ xác nhận Case', JSON.stringify(h));
    const hn = d.trangThaiHop({ caseMo: [{ mo: '2026-08-01', soPa: 1, choNhanXet: true }], coTungCase: true, diemCuoiChuaDat: null, xongGanNhat: null }, '2026-09-22');
    assert(hn?.chu === 'Chưa xong · chờ mô tả Case', JSON.stringify(hn));
    const pa = { status: 'planned', lastOutcome: null, preset: true, confirmedAt: null, pendingApproval: false, approvalDue: null, actionDue: null, actionOverdue: false, completedOn: null };
    assert(d.viecTiepPhuongAn({ ...pa, choXacNhan: true }).loai === 'cho-xac-nhan', 'chờ xác nhận');
    assert(d.viecTiepPhuongAn({ ...pa, status: 'started', lanCuoi: true, actionDue: '2026-09-28' }).text === 'Kết quả cuối', 'ghi cuối');
  });
  check('SOS (8) · Hành trình: PA quy chế chờ xác nhận (chưa ngày bắt đầu) không thành khối PA có `tu` null (bấm thử: tab trắng); tên Case dạng T21', () => {
    const { st } = mt1Sos3('T8hj');
    const r = hanhTrinhSvc.hanhTrinhHocVien(P.admin, st.id, null) as any;
    const pas = (r.hop as any[]).flatMap((h: any) => (h.vanDe ?? []).flatMap((v: any) => v.pa ?? []));
    const hopL = (r.hop as any[]).find((h: any) => h.kyNang === 'listening');
    assert(hopL?.caseMo?.length === 1 && pas.every((p: any) => typeof p.tu === 'string'), JSON.stringify(pas));
    assert(hopL.vanDe[0]?.ten === '[MT1] Listening không đạt [SOS 3]', `tên Case ở hành trình (T21): ${hopL.vanDe[0]?.ten}`);
  });

  // ------------------------------------------------------------------ Task 9 · Ngăn Case (quét nguồn)
  check('SOS (9) · CaseSosControls: XacNhanCasePanel / XacNhanPaPanel / KhongTheoDoiForm; không PresetPlanActions, /confirm, /replace, Dự kiến kết thúc, Bằng chứng', () => {
    const f = doc('web/src/modules/yThuc/CaseSosControls.tsx');
    for (const ten of ['XacNhanCasePanel', 'XacNhanPaPanel', 'KhongTheoDoiForm']) assert(new RegExp(`export function ${ten}\\b`).test(f), ten);
    assert(!/PresetPlanActions|CauseDeterminationPanel|\/confirm|\/replace|Dự kiến kết thúc|Bằng chứng/.test(f), 'còn thứ cũ');
    assert(/\/xac-nhan`/.test(f) && /\/xac-nhan-pa`/.test(f) && /useLoiForm\(/.test(f) && /<OKhac/.test(f) && /<FormPa/.test(f), 'thiếu đường / thành phần');   // PR-PA: gợi ý mô tả PA ở FormPa
  });
  check('SOS (9) · MILESTONE_TITLE có nhãn cho MỌI kind mốc máy chủ ghi (K3-21); NganCase nút chính theo việc tiếp, ẩn Hoàn thành khi PA quy chế chưa khép', () => {
    const cp = doc('web/src/modules/cases/CasePanel.tsx');
    const bang = /const MILESTONE_TITLE[\s\S]*?\n};/.exec(cp)?.[0] ?? '';
    const kinds = new Set<string>();
    for (const f of fs.readdirSync(path.join(REPO, 'server/src/cases')).filter((x) => x.endsWith('.ts'))) {
      for (const m of doc(`server/src/cases/${f}`).matchAll(/kind: '([a-z_]+)'/g)) kinds.add(m[1]);
      for (const m of doc(`server/src/cases/${f}`).matchAll(/ghiMoc\(caseId, '([a-z_]+)'/g)) kinds.add(m[1]);
    }
    const mocs = [...kinds].filter((k) => (d.MILESTONE_KINDS as readonly string[]).includes(k) && k !== 'opened');
    const thieu = mocs.filter((k) => !new RegExp(`\\b${k}:`).test(bang));
    assert(mocs.includes('xac_nhan_case') && thieu.length === 0, `thiếu nhãn: ${thieu.join()}`);
    /* CASE-PA-UI (v16): việc tiếp / chặn Hoàn thành (lý do cạnh nút) / Xác nhận Case / thẻ Không cần theo dõi ở thân Case `ThanCase`. */
    const nc = doc('web/src/modules/students/NganCase.tsx') + cp;
    assert(/viecTiep/.test(nc) && /ht\?\.an/.test(nc) && /XacNhanCasePanel/.test(nc) && /TheYeuCau gon yc=\{data\.yeuCauCase\}/.test(nc), 'NganCase chưa theo việc tiếp v4');
    assert(!/<Level/.test(nc), 'Ngăn Case còn nhãn SOS ở ngữ cảnh (SOS đã ở tên)');
  });

  // ------------------------------------------------------------------ Task 10 · form PA
  check('SOS (10) · 4 form không còn "Dự kiến kết thúc" / followupDue; gợi ý mô tả + kết quả PA; Điều chỉnh không có ChonTuan; Hoàn thành không chọn sẵn', () => {
    const f4 = ['web/src/modules/cases/ThaoTacCase.tsx', 'web/src/modules/cases/CapNhatTuan.tsx', 'web/src/modules/cases/QuickReport.tsx', 'web/src/modules/yThuc/CaseSosControls.tsx', 'web/src/modules/cases/FormPa.tsx'];
    for (const f of f4) assert(!/Dự kiến kết thúc|followupDue/.test(doc(f)), `${f} còn dự kiến kết thúc`);
    const cnt = doc('web/src/modules/cases/CapNhatTuan.tsx');
    /* PR-PA (§8): Thêm PA / Thay PA dùng một form PA — gợi ý mô tả ở FormPa. */
    /* Đợt 39b (N494): FormPa có nhãn điền sẵn thay chữ gợi ý mờ; ô một dòng của Nhập bù giữ gợi ý. */
    assert(/<FormPa/.test(doc(f4[0])) && /<FormPa/.test(cnt) && /<OMau mau=\{MAU_NOI_DUNG_PA\}/.test(doc(f4[4])) && /GOI_Y_MO_TA_PA/.test(doc(f4[2])), 'thiếu gợi ý mô tả PA');
    assert(/<OMau mau=\{MAU_KET_QUA_PA\}/.test(cnt) && /quyetDinhChoPa/.test(cnt) && /'(Ghi )?[Kk]ết quả cuối'/.test(cnt) && !/ChonTuan/.test(cnt), 'Ghi kết quả chưa theo v4');
    assert(!/useState<string>\('improved'\)/.test(doc(f4[0])), 'Hoàn thành còn chọn sẵn');
    assert(/Ghi một PA đã làm trước đây/.test(doc(f4[0])) && /PA theo quy chế vẫn chạy — PA này là hỗ trợ thêm\./.test(doc(f4[0])), 'Thêm PA thiếu chữ K3-18');
    const qr = doc(f4[2]);
    assert(/Mở form Xác nhận Case/.test(qr) && /Việc tiếp:/.test(qr) && /Kết quả PA/.test(qr) && /ketQua/.test(qr), 'QuickReport thiếu K3-23 / K3-24 / YC-12.5.3');
  });
  check('SOS (10) · Nhập bù: PA thiếu Kết quả PA → 400 "Dòng PA 2: chọn Kết quả PA."; đủ → PA completed + một dòng theo dõi (bảng kỹ năng hiện kết quả)', () => {
    const st = makeStudent('T10a');
    const base = {
      studentId: st.id, cycleId: st.cycleId, topic: 'reading', primaryCode: d.issuesForTopic('reading', null)[0].code,
      title: 'Nhập bù Reading', summary: 'HV sai nhiều dạng True/False/Not Given.', fromDate: '2026-07-01', toDate: '2026-07-20',
      outcome: 'improved', note: 'HV đã tiến bộ rõ sau ba tuần.',
    };
    const pa = (ketQua: string | undefined) => ({ description: 'Luyện dạng T/F/NG', performerSelf: true, fromDate: '2026-07-01', toDate: '2026-07-10', ketQua });
    assertThrows(() => cases.backfillCase(P.admin, { ...base, actions: [pa('partial'), pa(undefined)] }), /Dòng PA 2: chọn Kết quả PA\./, 'thiếu kết quả PA');
    const c = cases.backfillCase(P.admin, { ...base, actions: [pa('partial')] }) as any;
    const iv = plansOf(c.id)[0];
    const fu = all('SELECT * FROM case_followups WHERE intervention_id = ?', iv.id);
    assert(iv.status === 'completed' && fu.length === 1 && fu[0].outcome === 'partial' && fu[0].observed_on === '2026-07-10' && fu[0].next_step === 'complete' && fu[0].note === 'Nhập bù', JSON.stringify(fu));
    const bang = cases.skillSupportBoard(P.admin, st.id) as any;
    const plan = bang.rows.flatMap((r: any) => r.cases).flatMap((x: any) => x.plans).find((p: any) => p.id === iv.id);
    assert(plan?.lastOutcome === 'partial', `bảng kỹ năng: ${JSON.stringify(plan?.lastOutcome)}`);
    assert(cases.caseTopicsOf(P.admin, st.id).choNguyenNhan && typeof cases.caseTopicsOf(P.admin, st.id).choNguyenNhan === 'object', 'case-topics thiếu choNguyenNhan');
  });

  // ------------------------------------------------------------------ Task 11 · demo D7, D8 (soi bộ demo đã dựng)
  check('SOS (11) · D7: Case SOS ở MB FT 101 đủ trạng thái v4; D8: PA hạn hết T3 ngày mai, PA quá hạn ~1 tuần (hạn Thứ Ba, OV-12a), PA ở tuần mốc; không còn Case đóng kiểu cũ', () => {
    const caseCua = (email: string, kn: string) => get(`SELECT sc.* FROM sos_cases sc JOIN students s ON s.id = sc.student_id
      WHERE s.email = ? AND sc.category = ? ORDER BY sc.id DESC LIMIT 1`, email, kn);
    const k = (email: string, kn: string) => (cases.caseDetail(P.admin, caseCua(email, kn).id) as any).trangThaiV4.k as string;
    const ds = all(`SELECT sc.id FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.origin_kind = 'mock'
      AND s.email IN ('hv.1@demo.test', 'hv.2@demo.test', 'hv.3@demo.test', 'hv.4@demo.test', 'hv.5@demo.test', 'hv.6@demo.test')`)
      .map((r: any) => (cases.caseDetail(P.admin, r.id) as any).trangThaiV4.k as string);
    /* OV-12c: Case MT demo có nguyên nhân từ nhận xét → không còn "chờ nguyên nhân"; HV 1 W2 (bài chưa nhận xét) = Case MT cũ "Chờ ghi nhận xét". */
    for (const tt of ['cho-nhan-xet', 'cho-duyet-khong-theo-doi', 'huy-khong-theo-doi', 'dang-lam', 'cho-xac-nhan-pa']) assert(ds.includes(tt), `thiếu ${tt}: ${ds.join()}`);
    assert(!ds.includes('cho-nguyen-nhan') && k('hv.1@demo.test', 'writing2') === 'cho-nhan-xet', `Case MT còn chờ nguyên nhân: ${ds.join()}`);
    assert(k('hv.2@demo.test', 'reading') === 'cho-duyet-khong-theo-doi' && k('hv.2@demo.test', 'speaking') === 'huy-khong-theo-doi', 'HV 2 R/S');
    assert(k('hv.3@demo.test', 'speaking') === 'cho-xac-nhan-pa' && k('hv.1@demo.test', 'speaking') === 'dang-lam', 'HV 3 / HV 1 Speaking');
    const hv4 = caseCua('hv.4@demo.test', 'listening');
    assert(k('hv.4@demo.test', 'listening') === 'cho-xac-nhan-pa' && hv4.han_xac_nhan === d.hanXacNhan(TODAY, { sosLevel: hv4.sos_level })
      && get(`SELECT 1 x FROM case_milestones WHERE case_id = ? AND kind = 'ql_tu_choi_khong_theo_doi'`, hv4.id), 'HV 4: Quản lý từ chối, hạn mới');
    const paCua = (email: string, kn: string) => get(`SELECT * FROM case_interventions WHERE case_id = ? AND preset = 1 AND status = 'started'`, caseCua(email, kn).id);
    assert(paCua('hv.1@demo.test', 'speaking').action_due === addDays(TODAY, 1), 'D8: hạn hết T3 ngày mai');
    assert(paCua('hv.5@demo.test', 'reading').action_due === addDays(TODAY, -6), 'D8: quá hạn ~1 tuần');   // OV-12a: hạn PA rơi Thứ Ba
    const hv6 = paCua('hv.6@demo.test', 'listening');
    assert(d.laLanGhiCuoi({ preset: true, followupDue: hv6.followup_due, actionDue: hv6.action_due }, TODAY), `D8: tuần mốc ${JSON.stringify(hv6)}`);
    assert(!get(`SELECT 1 x FROM case_interventions WHERE closed_reason = 'dismissed'`), 'còn PA huỷ kiểu cũ "GVBM tự đóng"');
  });
}
