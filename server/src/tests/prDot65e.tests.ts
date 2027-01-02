/**
 * Đợt 65e (N558): "Về lộ trình cũ" — hoàn tác quyết định Lộ trình mới đã chạy, không hạn thời gian.
 * Lộ trình mới còn trắng: gỡ hẳn, trả như trước. Đã có điểm, Case, vi phạm: giữ thành lộ trình đã đóng, không dòng nào mất.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot65eTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho, soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const ve: any = await import('../loTrinh/veLoTrinhCu.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const { cacLoTrinh }: any = await import('../loTrinh/tongKet.ts');
  const { nhanLoTrinhCua }: any = await import('../fasttrack/loTrinhDong.ts');
  const { LUOT_LO_TRINH_CUOI_SQL }: any = await import('../students/tamDung.ts');
  const { ghiSoHocVien }: any = await import('../phanTich/soNghiaVu.ts');
  const { donGhiDao }: any = await import('../platform/ghiDao.ts');
  const hv: any = await import('../students/trangThaiHv.ts'), hoSo: any = await import('../students/profile.ts'), cauTin: any = await import('../../../shared/domain/cauTin.ts'), i18n: any = await import('../../../shared/i18n/index.ts');
  await import('../../../shared/i18n/en.ts');
  console.log('\nĐỢT 65e — Về lộ trình cũ');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const QL = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d65e.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d65e', fullName: `Thử D65E ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const thu = (f: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); f(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (f: () => unknown): any => { conn.exec('SAVEPOINT l'); try { f(); conn.exec('RELEASE l'); return null; } catch (e) { conn.exec('ROLLBACK TO l'); conn.exec('RELEASE l'); return e; } finally { xoaNho(); } };
  const pcong = (X: number, k: string, u: number) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, X, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, new Date().toISOString());
  const lop = (o: Record<string, number> = {}, route = 'LT1') => {
    const start = addDays(T2, -70);
    const id = intake.createClass(P.admin, { code: `MB D65E-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route, startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) pcong(id, k, u);
    return id;
  };
  /** HV học LT1 mười tuần, MT1 có điểm, MT2 chưa tới tuần, có một Case đang làm (PA đã bắt đầu), một việc Phối hợp chờ, đã có kết quả thi thật. */
  const em = (L: number, tvv: number | null = null, chu: number | null = null) => {
    const bd = addDays(T2, -70), n = ++so;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-D65E-${n}`, `Học viên D65E ${n}`, `hoc vien d65e ${n}`, MB, NOW, tvv).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, L, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at, thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_ngay, outcome, outcome_score)
      VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?, 7, 7, 6.5, 6.5, ?, 'reached', 7)`).run(sid, week.ensurePeriod(bd).id, bd, NOW, addDays(TODAY, -3)).lastInsertRowid);
    const mt = (soMt: number, tuan: string, tt: string) => Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,?,'mock',?,?,?,?)`)
      .run(cy, sid, soMt, L, week.ensurePeriod(tuan).id, tt, NOW).lastInsertRowid);
    const mt1 = mt(1, addDays(T2, -28), 'completed'), mt2 = mt(2, addDays(T2, 14), 'planned');
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(mt1, NOW);
    const ph = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,'gvcn_meeting',1,'pending',?)`).run(mt1, sid, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, performed_on, created_at) VALUES (?,?,'talk_student',1,'done',?,?)`).run(mt1, sid, NOW, NOW);   // một việc con đã xong: hết việc chờ là việc chính SOS tự khép
    const kase = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, owner_user_id, status, created_at, updated_at, dedup_key) VALUES (?,?,'speaking','speaking','Case S',?,'in_progress',?,?,?)`)
      .run(sid, cy, chu, NOW, NOW, `a:${sid}:${cy}:speaking`).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, confirmed_at, created_at, updated_at) VALUES (?, 'tutor', 'started', ?, ?, ?)`).run(kase, NOW, NOW, NOW).lastInsertRowid);
    ghiSoHocVien([sid]);   // sổ nghĩa vụ như dữ liệu thật
    return { sid, cy, mt1, mt2, ph, kase, pa };
  };
  const khop = (co: unknown, muon: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(muon), `${ten}: ${JSON.stringify(co)}, muốn ${JSON.stringify(muon)}`);
  const cua = (id: number) => one('SELECT * FROM learning_cycles WHERE id = ?', id);
  const cuoi = (sid: number) => one('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid);
  const lopNay = (sid: number) => all(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).map((r) => r.class_id).join();
  /** Bất biến: đúng một lộ trình đang học, là lộ trình `cy`, và nó là lộ trình mới nhất ở mọi nơi đọc. */
  const dungOLoTrinhCu = (x: { sid: number; cy: number }, L: number) => {
    xoaNho();
    const dang = all(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).map((r) => r.id);
    assert(dang.join() === String(x.cy), `đúng một lộ trình đang học: ${dang} (cần ${x.cy})`);
    const c = cua(x.cy);
    assert(c.ended_at === null && c.buoc_tiep === null && c.buoc_tiep_json === null && c.buoc_tiep_hen === null, `lộ trình cũ chờ chọn: ${JSON.stringify(c)}`);
    assert(cuoi(x.sid).id === x.cy && bt.choBuocTiep(x.sid).map((r: any) => r.id).join() === String(x.cy), 'mọi nơi đọc lộ trình mới nhất ra lộ trình cũ');
    assert(lopNay(x.sid) === String(L), `lớp: ${lopNay(x.sid)} (cần ${L})`);
    assert(cacLoTrinh(QL, x.sid)[0].id === x.cy, 'danh sách lộ trình: lộ trình đang học đứng đầu');
  };
  const moLaiDu = (x: any, chu?: number | null) => {
    const c = one('SELECT status, system_close_reason, closed_at, owner_user_id FROM sos_cases WHERE id = ?', x.kase), pa = one('SELECT status, closed_reason FROM case_interventions WHERE id = ?', x.pa);
    assert(c.status === 'in_progress' && !c.system_close_reason && !c.closed_at && pa.status === 'started', `Case, PA mở lại: ${JSON.stringify([c, pa])}`);
    if (chu !== undefined) assert(c.owner_user_id === chu, `người giữ Case: ${c.owner_user_id} (cần ${chu})`);
    assert(one('SELECT status FROM sos_coordination_actions WHERE id = ?', x.ph).status === 'pending', 'việc Phối hợp mở lại');
    assert(one('SELECT status FROM assessment_attempts WHERE id = ?', x.mt2).status === 'planned', 'MT chưa thi về kế hoạch');
    assert(!one('SELECT 1 AS x FROM viec_sos_cha WHERE attempt_id = ? AND xong_luc IS NOT NULL', x.mt1), 'việc chính SOS không bị khép khi việc con đã mở lại');
  };
  const BO = new Set(['audit_logs', 'ghi_dao', 'notifications', 'demo_config']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((r) => JSON.stringify(r))]));
  const lech = (a: Map<string, string[]>, b: Map<string, string[]>, bo: string[] = []) => bang.filter((x) => !bo.includes(x) && a.get(x)!.join('\n') !== b.get(x)!.join('\n'))
    .map((x) => { const s = new Set(b.get(x)), r = new Set(a.get(x)); return `${x}: ${JSON.stringify([a.get(x)!.filter((d) => !s.has(d)).slice(0, 2), b.get(x)!.filter((d) => !r.has(d)).slice(0, 2)])}`; }).join('\n');
  /** Ghi điểm MT1, một Case và một vi phạm vào lộ trình đang học. */
  const coDuLieu = (sid: number) => {
    const m = cuoi(sid), mt = one(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' ORDER BY attempt_no LIMIT 1`, m.id).id as number;
    conn.prepare(`UPDATE assessment_attempts SET status = 'completed' WHERE id = ?`).run(mt);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'reading', 5.5, ?)`).run(mt, NOW);
    const k = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, created_at, updated_at) VALUES (?,?,'reading','reading','Case R','open',?,?)`).run(sid, m.id, NOW, NOW).lastInsertRowid);
    const v = Number(conn.prepare(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at) VALUES (?,?,?,'homework',?,?,?,'',?)`)
      .run(sid, m.id, Number(lopNay(sid)), TODAY, TODAY, QL.userId, NOW).lastInsertRowid);
    xoaNho();
    return { moi: m.id as number, mt, k, v };
  };
  const conDu = (d: { moi: number; mt: number; k: number; v: number }) => {
    assert(one('SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = ?', d.mt, 'reading')?.band === 5.5 && one('SELECT cycle_id FROM assessment_attempts WHERE id = ?', d.mt).cycle_id === d.moi, 'điểm ở lộ trình mới còn');
    assert(one('SELECT cycle_id FROM sos_cases WHERE id = ?', d.k)?.cycle_id === d.moi && one('SELECT cycle_id FROM violations WHERE id = ?', d.v)?.cycle_id === d.moi, 'Case, vi phạm ở lộ trình mới còn');
    const c = cua(d.moi), b = one('SELECT * FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1', d.moi);
    assert(c.status === 'completed' && c.ended_at === TODAY && b?.ly_do === 've_lo_trinh_cu', `lộ trình mới thành lộ trình đã đóng: ${JSON.stringify([c.status, c.ended_at, b?.ly_do])}`);
  };
  const chonNgay = (x: any, L2: number | null, them: object = {}) => { const kq = bt.chonBuocTiepCoHoanTac(QL, x.cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: 'ngay', ...(L2 ? { lopMoiId: L2 } : {}), ...them }); xoaNho(); return kq; };
  const veCu = (p: any, cy: number, v: object = {}) => { xoaNho(); const kq = ve.veLoTrinhCu(p, cy, v); xoaNho(); return kq; };

  check('65E-1 · lớp khác, chọn ngay, quá 15 phút, lộ trình mới còn trắng: có nút, về lại y như trước (so mọi bảng); Bước tiếp chờ chọn, chọn hướng khác được ngay', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L), truoc = chup();
    const kq = chonNgay(x, L2);
    assert(kq.dao && cuoi(x.sid).id !== x.cy, 'đã sang lộ trình mới');
    conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(new Date(Date.now() - 3 * 3_600_000).toISOString(), kq.dao); xoaNho();
    assert(bt.trangThaiBuocTiep(QL, x.cy).veCu === true, 'còn nút sau 15 phút');
    const xem = ve.xemVeLoTrinhCu(QL, x.cy);
    assert(xem.lop.id === L && !xem.chonLop && xem.giu === false && xem.loTrinh === 'LT1', JSON.stringify(xem));
    const r = veCu(QL, x.cy);
    dungOLoTrinhCu(x, L); moLaiDu(x);
    const l = lech(truoc, chup());
    assert(!l && r.chon === null && r.veCu === false, `còn lệch: ${l}`);
    bt.chonBuocTiep(QL, x.cy, { chon: 'ket_thuc' });
    assert(one('SELECT status FROM students WHERE id = ?', x.sid).status === 'finished', 'chọn Kết thúc học ngay sau đó');
  }));

  check('65E-2 · lớp khác, hẹn đã tới tuần: máy chạy hẹn có chụp, về lại đúng HV, lớp, lộ trình, MT, Case, PA, Phối hợp', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L), hen = addDays(T2, 7);
    /* Máy chạy cả hệ thống tới tuần sau → chỉ so dòng của HV này. */
    const luot = `(SELECT id FROM assessment_attempts WHERE student_id = ${x.sid})`, ks = `(SELECT id FROM sos_cases WHERE student_id = ${x.sid})`;
    const cua1: Record<string, string> = { students: `id = ${x.sid}`, attempt_skills: `attempt_id IN ${luot}`, assessment_scores: `attempt_id IN ${luot}`, case_interventions: `case_id IN ${ks}` };
    for (const b of ['learning_cycles', 'enrollments', 'assessment_attempts', 'sos_cases', 'sos_coordination_actions', 'violations', 'ban_chup_lo_trinh', 'ban_chup_luot']) cua1[b] = b === 'ban_chup_luot' ? `ban_chup_id IN (SELECT id FROM ban_chup_lo_trinh WHERE student_id = ${x.sid})` : `student_id = ${x.sid}`;
    const chupEm = () => new Map(bang.map((b) => [b, cua1[b] ? all(`SELECT rowid AS __r, * FROM "${b}" WHERE ${cua1[b]} ORDER BY rowid`).map((r) => JSON.stringify(r)) : []]));
    const truoc = chupEm();
    const k = bt.chonBuocTiepCoHoanTac(QL, x.cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: hen, lopMoiId: L2 });
    assert(!k.dao && k.hen === hen, 'hẹn: chưa chụp gì');
    const cu = dcfg.getConfig('demo_date');
    try {
      dcfg.setConfig('demo_date', hen); xoaNho();
      lenh.thiHanhLenhDenHan(hen); bt.batDauHenDenHan(hen); xoaNho();
      assert(cuoi(x.sid).id !== x.cy && lopNay(x.sid) === String(L2) && cua(x.cy).buoc_tiep_hen === null, 'hẹn đã chạy');
      assert(one(`SELECT id FROM ghi_dao WHERE loai = 'buoc_tiep.doi_lop' AND doi_tuong_id = ? AND dao_luc IS NULL`, x.cy), 'có bản ghi để đảo');
      assert(bt.trangThaiBuocTiep(QL, x.cy).veCu === true, 'có nút');
      veCu(QL, x.cy);
      dungOLoTrinhCu(x, L); moLaiDu(x);
      const l = lech(truoc, chupEm());
      assert(!l, `còn lệch: ${l}`);
      assert(!one(`SELECT 1 x FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid), 'không còn quyết định chờ chạy lại');
      lenh.thiHanhLenhDenHan(hen); bt.batDauHenDenHan(hen); dungOLoTrinhCu(x, L);
    } finally { dcfg.setConfig('demo_date', cu); }
  }));

  check('65E-3 · giữ lớp: lộ trình mới trắng thì gỡ hẳn; đã có điểm thì giữ, HV vẫn ở lớp đó', thu(() => {
    const L = lop(), x = em(L), y = em(L);
    chonNgay(x, null); const m = cuoi(x.sid).id;
    assert(bt.trangThaiBuocTiep(QL, x.cy).veCu === true && ve.xemVeLoTrinhCu(QL, x.cy).giu === false, 'có nút');
    veCu(QL, x.cy); dungOLoTrinhCu(x, L); moLaiDu(x);
    assert(!cua(m), 'lộ trình trắng đã gỡ');
    chonNgay(y, null); const d = coDuLieu(y.sid);
    assert(ve.xemVeLoTrinhCu(QL, y.cy).giu === true, 'báo giữ lại');
    veCu(QL, y.cy); dungOLoTrinhCu(y, L); moLaiDu(y); conDu(d);
    assert(all('SELECT id FROM enrollments WHERE student_id = ? AND class_id = ?', y.sid, L).length === 1, 'giữ lớp: không thêm ghi danh');
  }));

  check('65E-4 · lớp khác, lộ trình mới đã có điểm, Case, vi phạm: không mất dòng nào, lộ trình đó đóng "Đã về lộ trình cũ" và còn xem được', thu(() => {
    const A = nguoi(), L = lop({ gvcn: A, speaking: A }), L2 = lop({}, 'LT2'), x = em(L, null, A);
    chonNgay(x, L2); const d = coDuLieu(x.sid);
    const dem = () => ['assessment_scores', 'sos_cases', 'case_interventions', 'violations', 'sos_coordination_actions', 'assessment_attempts', 'learning_cycles'].map((b) => one(`SELECT COUNT(*) n FROM ${b}`).n).join();
    const truoc = dem(), kq = veCu(QL, x.cy);
    assert(dem() === truoc, `số dòng: ${truoc} → ${dem()}`);
    dungOLoTrinhCu(x, L); moLaiDu(x, A); conDu(d);
    assert(Array.isArray(kq.khongMoLai) && !kq.khongMoLai.length, 'mọi Case mở lại được');
    const ds = cacLoTrinh(QL, x.sid);
    assert(ds.length === 2 && ds[1].id === d.moi && ds[1].lyDo === 've_lo_trinh_cu' && ds[1].huong === 'Đã về lộ trình cũ' && ds[1].ketQua === null, JSON.stringify(ds.map((r: any) => [r.id, r.lyDo, r.huong])));
    assert(nhanLoTrinhCua(d.moi) === 'LT2' && nhanLoTrinhCua(x.cy) === 'LT1', 'tên lộ trình giữ');
    const e = one(`SELECT * FROM enrollments WHERE student_id = ? AND class_id = ?`, x.sid, L2);
    assert(e.status === 'transferred' && e.ended_at === TODAY && all('SELECT id FROM enrollments WHERE student_id = ?', x.sid).length === 2, 'ghi danh lớp mới đóng, lớp cũ mở lại');
  }));

  check('65E-5 · quyết định cũ (không danh sách Case đã đóng, bản ghi đảo đã dọn sau 30 ngày): dò theo lý do và ngày đóng, mở lại đủ; Case đóng từ trước giữ đóng', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L);
    const cu = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, closed_at, system_close_reason, created_at, updated_at) VALUES (?,?,'reading','reading','Case cũ','done',?,'ket_thuc_lo_trinh',?,?)`).run(x.sid, x.cy, addDays(TODAY, -40), NOW, NOW).lastInsertRowid);
    chonNgay(x, L2);
    conn.prepare('UPDATE ghi_dao SET luc = ?').run(new Date(Date.now() - 31 * 86_400_000).toISOString());
    donGhiDao();
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_remove(buoc_tiep_json, '$.dongCaseLt', '$.dongPhoiHop') WHERE id = ?`).run(x.cy);
    const d = coDuLieu(x.sid);
    assert(!one(`SELECT 1 x FROM ghi_dao WHERE loai = 'buoc_tiep.doi_lop' AND doi_tuong_id = ?`, x.cy) && bt.trangThaiBuocTiep(QL, x.cy).veCu, 'bản ghi đã dọn, vẫn có nút');
    veCu(QL, x.cy); dungOLoTrinhCu(x, L); moLaiDu(x); conDu(d);
    assert(one('SELECT dedup_key k FROM sos_cases WHERE id = ?', x.kase).k === `a:${x.sid}:${x.cy}:speaking`, 'khoá chống trùng trở lại');
    assert(one('SELECT status FROM sos_cases WHERE id = ?', cu).status === 'done', 'Case đóng từ trước giữ đóng');
  }));

  check('65E-6 · danh sách Case, Phối hợp đã đóng lưu ngay lúc chuyển; Case không mở lại được thì nói tên', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L);
    chonNgay(x, L2);
    const g = JSON.parse(cua(x.cy).buoc_tiep_json);
    assert(g.dongCaseLt?.chup.map((c: any) => c.id).join() === String(x.kase) && g.dongPhoiHop?.join() === String(x.ph) && g.lenhId, `đã lưu: ${JSON.stringify(g)}`);
    coDuLieu(x.sid);
    conn.prepare(`UPDATE sos_cases SET system_close_reason = NULL, outcome = 'resolved' WHERE id = ?`).run(x.kase);
    const kq = veCu(QL, x.cy);
    assert(kq.khongMoLai.length === 1 && /Speaking/.test(kq.khongMoLai[0]), JSON.stringify(kq.khongMoLai));
    assert(one('SELECT status FROM sos_cases WHERE id = ?', x.kase).status === 'done', 'người đã đóng tay thì giữ');
  }));

  check('65E-7 · lớp cũ đã kết thúc: phải chọn lớp; MT chưa thi theo lớp đã chọn, Case về GV đang dạy lớp đó', thu(() => {
    const A = nguoi(), B = nguoi(), L = lop({ gvcn: A, speaking: A }), L2 = lop({}, 'LT2'), L3 = lop({ gvcn: B, speaking: B }), x = em(L, null, A);
    chonNgay(x, L2); const d = coDuLieu(x.sid);
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, L); xoaNho();
    const xem = ve.xemVeLoTrinhCu(QL, x.cy);
    assert(xem.chonLop === true && xem.lop.id === L, JSON.stringify(xem));
    const e = loi(() => ve.veLoTrinhCu(QL, x.cy, {}));
    assert(e?.status === 400 && /đã kết thúc/.test(e.message), `chưa chọn lớp: ${e?.status} ${e?.message}`);
    const thuong = one(`SELECT id FROM classes WHERE is_fast_track = 0 AND status = 'active' LIMIT 1`).id;
    assert(loi(() => ve.veLoTrinhCu(QL, x.cy, { lopId: thuong }))?.status === 400 && loi(() => ve.veLoTrinhCu(QL, x.cy, { lopId: L }))?.status === 400, 'lớp không hợp lệ');
    veCu(QL, x.cy, { lopId: L3 });
    dungOLoTrinhCu(x, L3); moLaiDu(x, B); conDu(d);
    assert(one('SELECT class_id c FROM assessment_attempts WHERE id = ?', x.mt2).c === L3 && one('SELECT class_id c FROM assessment_attempts WHERE id = ?', x.mt1).c === L, 'MT chưa thi theo lớp mới chọn, MT đã có điểm ở lại');
  }));

  check('65E-8 · lớp cũ đã đổi GV: Case về GV hiện nay, cả khi lộ trình mới còn trắng', thu(() => {
    for (const trang of [true, false]) {
      const A = nguoi(), B = nguoi(), L = lop({ gvcn: A, speaking: A }), L2 = lop({}, 'LT2'), x = em(L, null, A);
      chonNgay(x, L2);
      if (!trang) coDuLieu(x.sid);
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ?`).run(TODAY, L);
      pcong(L, 'gvcn', B); pcong(L, 'speaking', B); xoaNho();
      veCu(QL, x.cy); dungOLoTrinhCu(x, L); moLaiDu(x, B);
    }
  }));

  check('65E-9 · về rồi lại sang lộ trình mới lần hai, về lần hai: không bao giờ hai lộ trình đang học, nhãn đếm đúng, dữ liệu cả hai lần còn', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L);
    chonNgay(x, L2); const d1 = coDuLieu(x.sid); veCu(QL, x.cy); dungOLoTrinhCu(x, L);
    chonNgay(x, L2);
    const m2 = cuoi(x.sid);
    assert(m2.id !== d1.moi && all(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).length === 1 && nhanLoTrinhCua(m2.id) === 'LT2 2', `lần hai: ${nhanLoTrinhCua(m2.id)}`);
    const d2 = coDuLieu(x.sid); veCu(QL, x.cy); dungOLoTrinhCu(x, L); moLaiDu(x); conDu(d1); conDu(d2);
    assert(new Set(all('SELECT seq FROM learning_cycles WHERE student_id = ?', x.sid).map((r) => r.seq)).size === 3, 'số thứ tự không trùng');
    assert(cacLoTrinh(QL, x.sid).map((r: any) => r.id).join() === [x.cy, d2.moi, d1.moi].join(), 'mới đóng đứng trước');
  }));

  check('65E-10 · MT của lộ trình mới đã test, chờ điểm: ở lại lộ trình đó và vẫn là việc nhập điểm', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L);
    chonNgay(x, L2); const d = coDuLieu(x.sid);
    const a = one(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND id != ? AND kind = 'mock' ORDER BY attempt_no LIMIT 1`, d.moi, d.mt).id;
    conn.prepare('UPDATE learning_cycles SET started_at = ? WHERE id = ?').run(addDays(T2, -21), d.moi);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, o_cho_tu = ? WHERE id = ?').run(week.ensurePeriod(addDays(T2, -7)).id, addDays(T2, -7), a);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(week.ensurePeriod(addDays(T2, -7)).id, a);
    veCu(QL, x.cy); dungOLoTrinhCu(x, L);
    assert(one('SELECT status FROM assessment_attempts WHERE id = ?', a).status === 'planned' && one(`SELECT 1 AS co FROM assessment_attempts a WHERE a.id = ? AND ${LUOT_LO_TRINH_CUOI_SQL('a')}`, a)?.co === 1, 'lượt đã test vẫn là việc');
  }));

  check('65E-11 · quyền và điều kiện: người không chọn được Bước tiếp 403; TVV của chi nhánh làm được; chưa chạy, đã chọn bước tiếp ở lộ trình mới, HV đã nghỉ → 409', thu(() => {
    const G = nguoi(), T = nguoi('consultant'), L = lop(), L2 = lop({}, 'LT2'), x = em(L, T);
    assert(loi(() => ve.veLoTrinhCu(QL, x.cy, {}))?.status === 409, 'chưa chọn gì');
    chonNgay(x, L2);
    assert(loi(() => ve.veLoTrinhCu(loadPrincipal(G), x.cy, {}))?.status === 403 && loi(() => ve.xemVeLoTrinhCu(loadPrincipal(G), x.cy))?.status === 403, 'GV ngoài 403');
    const nghi = loi(() => { conn.prepare(`UPDATE students SET status = 'inactive', archived_at = ? WHERE id = ?`).run(TODAY, x.sid); xoaNho(); assert(!bt.trangThaiBuocTiep(QL, x.cy).veCu, 'HV nghỉ: không nút'); ve.veLoTrinhCu(QL, x.cy, {}); });
    assert(nghi?.status === 409, `HV đã nghỉ: ${nghi?.message}`);
    const chon = loi(() => { conn.prepare(`UPDATE learning_cycles SET buoc_tiep = 'hoc_tiep' WHERE id = ?`).run(cuoi(x.sid).id); xoaNho(); assert(!bt.trangThaiBuocTiep(QL, x.cy).veCu, 'lộ trình mới đã chọn bước tiếp: không nút'); ve.veLoTrinhCu(QL, x.cy, {}); });
    assert(chon?.status === 409, `lộ trình mới đã chọn: ${chon?.message}`);
    veCu(loadPrincipal(T), x.cy); dungOLoTrinhCu(x, L);
    const y = em(L); bt.chonBuocTiep(QL, y.cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: addDays(T2, 7), lopMoiId: L2 }); xoaNho();
    assert(!bt.trangThaiBuocTiep(QL, y.cy).veCu && loi(() => ve.veLoTrinhCu(QL, y.cy, {}))?.status === 409, 'hẹn chưa tới: Huỷ hẹn như cũ');
  }));

  check('65E-12 · việc của quyết định cũ dừng, không sinh việc mới; GVCN, GVBM hai lớp, TVV, người xếp lịch mỗi người đúng một tin', thu(() => {
    for (const trang of [true, false]) {
      const A = nguoi(), A2 = nguoi(), B = nguoi(), B2 = nguoi(), T = nguoi('consultant'), X = nguoi('scheduler');
      const L = lop({ gvcn: A, speaking: A, reading: A2 }), L2 = lop({ gvcn: B, reading: B, listening: B2 }, 'LT2'), x = em(L, T, A);
      chonNgay(x, L2, { taoViec: true });
      if (!trang) coDuLieu(x.sid);
      conn.prepare('UPDATE notifications SET read_at = ? WHERE id % 2 = 0').run(NOW);
      const khoaTin = (r: any) => `${r.id}|${r.title}|${r.created_at}`, tinCu = new Set(all('SELECT id, title, created_at FROM notifications').map(khoaTin)), mocViec = one('SELECT MAX(id) n FROM tasks').n as number;
      const ds = one(`SELECT id, han_gvcn FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, x.sid);
      veCu(QL, x.cy);
      const mo = all(`SELECT t.title FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.progress NOT IN ('done', 'stopped')`, x.sid);
      const sau = one('SELECT trang_thai, han_gvcn FROM lenh_chuyen_lop WHERE id = ?', ds.id);
      assert(!mo.length && (!sau || sau.han_gvcn === null) && !one(`SELECT 1 x FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, x.sid), `việc còn mở: ${JSON.stringify([mo, sau])}`);
      assert((one('SELECT MAX(id) n FROM tasks').n ?? 0) <= mocViec, 'không việc mới');
      /* id của tin đã gỡ được dùng lại → so cả chữ và giờ. */
      const moi = (u: number) => all('SELECT id, title, created_at FROM notifications WHERE user_id = ?', u).filter((r) => !tinCu.has(khoaTin(r))).map((r) => r.title);
      for (const [ten, u] of Object.entries({ A, A2, B, B2, T, X })) assert(moi(u).length === 1 && /về lại lớp cũ/.test(moi(u)[0]), `${trang ? 'trắng' : 'có dữ liệu'} · ${ten}: ${JSON.stringify(moi(u))}`);
    }
  }));

  check('65E-13 · Hoàn tác lần về: mọi bảng y như trước khi về, cả khi lộ trình mới trắng hay đã có dữ liệu; GV 403; đã đổi tiếp thì 409', thu(() => {
    for (const trang of [true, false]) {
      const A = nguoi(), B = nguoi(), T = nguoi('consultant'), L = lop({ gvcn: A, speaking: A }), L2 = lop({ gvcn: B, speaking: B }, 'LT2'), x = em(L, T, A);
      chonNgay(x, L2, { taoViec: true });
      if (!trang) coDuLieu(x.sid);
      const truoc = chup(), r = veCu(QL, x.cy);
      assert(r.dao && bt.trangThaiBuocTiep(QL, x.cy).daoVeCu === String(r.dao), 'có mã Hoàn tác, còn sau khi tải lại');
      assert(loi(() => ve.hoanTacVeLoTrinhCu(loadPrincipal(nguoi()), x.cy, r.dao))?.status === 403, 'GV ngoài: 403');
      assert(loi(() => { conn.prepare('UPDATE learning_cycles SET target_score = 9 WHERE id = ?').run(x.cy); ve.hoanTacVeLoTrinhCu(QL, x.cy, r.dao); })?.status === 409, 'đổi tiếp → 409');
      const s = ve.hoanTacVeLoTrinhCu(QL, x.cy, r.dao); xoaNho();
      const l = lech(truoc, chup());
      assert(!l && s.chon === 'lo_trinh_moi' && s.veCu === true, `${trang ? 'trắng' : 'có dữ liệu'} còn lệch:\n${l}`);
      veCu(QL, x.cy); dungOLoTrinhCu(x, L); moLaiDu(x, A);
    }
  }));

  check('65E-14 · quyết định chuyển lớp khác đang chờ từ lớp mới thì huỷ theo', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), L3 = lop({}, 'LT2'), x = em(L);
    chonNgay(x, L2); coDuLieu(x.sid);
    const r = lenh.raLenh(QL, { lopNguonId: L2, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: x.sid, huong: 'chuyen_lop', toClassId: L3, tuan: addDays(T2, 7), lyDo: null, mucTieu: null }] });
    assert(!r.failed.length, JSON.stringify(r.failed)); xoaNho();
    veCu(QL, x.cy); dungOLoTrinhCu(x, L);
    assert(!one(`SELECT 1 x FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid), 'không còn quyết định chờ');
  }));

  check('65E-15 · tốc độ: số câu của hộp hỏi, lần về, lần Hoàn tác cố định, có trần; đọc Bước tiếp thêm vài câu', thu(() => {
    const dem = (f: () => unknown, kieu = 'GET') => { xoaNho(); const s0 = soCauSql(); chayTrongRequest(kieu, f); return soCauSql() - s0; };
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L), y = em(L);
    const cho = dem(() => bt.trangThaiBuocTiep(QL, x.cy));
    chonNgay(x, L2); chonNgay(y, L2); coDuLieu(y.sid);
    conn.prepare('UPDATE ghi_dao SET luc = ?').run(new Date(Date.now() - 3 * 3_600_000).toISOString());   // quá 15 phút: đường Hoàn tác cũ không còn đọc
    const so = { doc: dem(() => bt.trangThaiBuocTiep(QL, x.cy)), xem: dem(() => ve.xemVeLoTrinhCu(QL, x.cy)), trang: dem(() => ve.veLoTrinhCu(QL, x.cy, {}), 'POST') };
    let dao = 0;
    const giu = dem(() => { dao = ve.veLoTrinhCu(QL, y.cy, {}).dao; }, 'POST'), hoan = dem(() => ve.hoanTacVeLoTrinhCu(QL, y.cy, dao), 'POST');
    console.log(`      (đo: ${JSON.stringify({ cho, ...so, giu, hoan })})`);
    assert(so.doc <= cho + 4 && so.xem <= 48 && so.trang <= 389 && giu <= 423 && hoan <= 123, JSON.stringify({ cho, ...so, giu, hoan }));
  }));

  check('65E-16 · bấm thử 30/12: lộ trình đã rời để về lộ trình cũ mà có kết quả thi thật thì không hỏi Bước tiếp; hồ sơ sau Kết thúc học mở về lớp đã về; GV lớp mới đã ghi bài thì hộp nói giữ lộ trình mới', thu(() => {
    const L = lop(), L2 = lop({}, 'LT2'), x = em(L); chonNgay(x, L2);
    const moi = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).id;
    khop(ve.xemVeLoTrinhCu(QL, x.cy).giu, false, 'còn trắng');
    conn.prepare(`INSERT INTO bai_tren_lop (student_id, class_id, skill, ten_bai, diem, tuan, ghi_luc) VALUES (?,?,'reading','Bài 1',8,?,?)`).run(x.sid, L2, T2, NOW); xoaNho();
    khop(ve.xemVeLoTrinhCu(QL, x.cy).giu, true, 'có bài trên lớp');
    conn.prepare('UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ? WHERE id = ?').run(TODAY, moi); xoaNho();
    ve.veLoTrinhCu(QL, x.cy, {}); xoaNho();
    khop([cua(moi).status, bt.trangThaiBuocTiep(QL, moi), !!bt.trangThaiBuocTiep(QL, x.cy)], ['completed', null, true], 'Bước tiếp chỉ ở lộ trình đang học');
    hv.doiTrangThai(QL, x.sid, { status: 'finished', date: TODAY, reason: 'Thử', huyLenh: true }); xoaNho();
    khop(hoSo.studentProfile(QL, x.sid).viewer.lopVe?.id, L, 'nút quay lại');
  }));
  check('65E-17 · chuông "HV về lại lớp cũ / lộ trình cũ": tên HV đứng đầu, đủ bản tiếng Anh', () => {
    const dong = (title: string) => { const n = { id: 1, loai: 'khac', cua_ban: 0, gop: null, title, body: 'LT1 · chờ chọn bước tiếp', ten_hv: 'Nguyễn A', entity_type: 'student', lop: null, hv: null, ten_boi: null, created_at: NOW, read_at: null, dedup_key: 'x', kind: 'hv_moi' };
      const c = cauTin.cauDong(cauTin.dongTinChuong([n])[0], TODAY, '10:00'); return [c.dau.map((d: any) => d.chu).join(''), c.duoi.map((d: any) => d.chu).join(' | ')]; };
    khop([dong('HV về lại lớp cũ · Nguyễn A · MB FT 1'), dong('HV về lại lộ trình cũ · Nguyễn A · MB FT 1')], [['Nguyễn A về lại lớp cũ', 'MB FT 1 | LT1 · chờ chọn bước tiếp'], ['Nguyễn A về lại lộ trình cũ', 'MB FT 1 | LT1 · chờ chọn bước tiếp']], 'câu');
    const con = ['**Nguyễn A** về lại lớp cũ', '**Nguyễn A** về lại lộ trình cũ', 'chờ chọn bước tiếp', 'Từ MB FT 1 (Monbay)', 'Lộ trình mới sau thi', 'Quay lại học — lớp cũ đã kết thúc'].map((s) => i18n.dichMau('en', s)).filter((s) => /[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i.test(s.replace('Nguyễn A', '')));
    khop(con, [], 'bản Anh');
  });
}
