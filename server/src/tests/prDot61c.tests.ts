/** PHÉP KIỂM ĐỢT 61, lô 2 và 3 (29/12): Case, PA; chuyển lớp, đổi GV, bàn giao. Mỗi ca cuộn lại. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot61cTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  console.log('\nĐợt 61 · lỗi bấm thử theo vai, lô 2 và 3');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const bg: any = await import('../classes/banGiaoGv.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const maLoi = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };

  // ---------------------------------------------------------------- bộ mẫu lớp + GV (như prBanGiaoGv)
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let seq = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d61c.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d61c', fullName: `Dot Sau Mot C${seq}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const lopMoi = (code: string) => intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: addDays(T2, -28), startPeriodId: week.ensurePeriod(addDays(T2, -28)).id }).id as number;
  const gan = (l: number, u: number, skill: string | null) => chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);
  const hocVien = (l: number) => {
    const n = ++seq;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D61C${n}`, `Hoc vien D${n}`, `hoc vien d${n}`, MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, TODAY, NOW);
    return sid;
  };
  const [gA, gB, gC, gD] = [nguoi(), nguoi(), nguoi(), nguoi()];
  const X = lopMoi('MB D61C-X'), Y = lopMoi('MB D61C-Y');
  for (const l of [X, Y]) { gan(l, gA, null); gan(l, gA, 'listening'); gan(l, gC, 'reading'); gan(l, gD, 'writing1'); gan(l, gD, 'writing2'); gan(l, gA, 'speaking'); }
  const emX = [hocVien(X), hocVien(X)], emY = [hocVien(Y)];
  xoaNho();
  const luu = (l: number, o: Record<string, number>, hieuLuc?: any, tich = true) => {
    xoaNho();
    const s = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }))
      .filter((x) => !((x.isCore ? 'gvcn' : x.skill) in o)).concat(Object.entries(o).map(([k, u]) => ({ userId: u, skill: k === 'gvcn' ? null : k, isCore: k === 'gvcn' })));
    return pc.luuPhanCong(HEAD, { lop: [{ classId: l, slots: s, ...(tich ? { banGiao: Object.fromEntries(Object.keys(o).map((k) => [k, true])) } : {}) }], ...(hieuLuc ? { hieuLuc } : {}) });
  };
  const phieuMo = (l: number, cu = gA) => all(`SELECT * FROM ban_giao_gv WHERE class_id = ? AND nguoi_cu = ? AND trang_thai = 'mo' ORDER BY id`, l, cu).at(-1);
  const viet = (id: number, sid: number, mon: string, noiDung: string, u = gA) => bg.ghiGopYGv(loadPrincipal(u), id, { studentId: sid, mon, noiDung });
  const chu = (id: number) => all('SELECT student_id AS s, mon, noi_dung AS n, nguoi_ghi AS u FROM ban_giao_gv_em WHERE ban_giao_id = ? ORDER BY student_id, mon', id).map((r) => [r.s, r.mon, r.n, r.u]);
  /** Đồng hồ nhích, để chữ và lần lưu không cùng mili giây. */
  const cho = () => { const t0 = Date.now(); while (Date.now() - t0 < 3) { /* chờ */ } };

  // ---------------------------------------------------------------- ý 22 · đổi GV về rồi đổi lại: phiếu mới mang chữ đã viết sang
  check('D61-22a · GV cũ viết góp ý, Head đổi về rồi đổi lại: phiếu mới có đủ chữ, nhận xét chung; đếm đủ; xác nhận được', thu(() => {
    luu(X, { listening: gB }); const cu = phieuMo(X);
    for (const s of emX) viet(cu.id, s, 'listening', `Nghe tốt ${s}`);
    bg.ghiNhanXetChungGv(loadPrincipal(gA), cu.id, 'Lớp hay đi muộn'); cho();
    luu(X, { listening: gA }); bang(phieuMo(X), undefined, 'đổi về: phiếu huỷ'); cho();
    luu(X, { listening: gB }); const moi = phieuMo(X);
    assert(moi.id !== cu.id, 'phiếu mới'); bang(chu(moi.id), chu(cu.id), 'chữ'); bang(moi.nhan_xet_chung, 'Lớp hay đi muộn', 'nhận xét chung');
    const v = bg.viecBanGiaoGv(gA).find((x: any) => x.id === moi.id); bang([v.du, v.tong], [2, 2], 'đếm');
    bg.xacNhanBanGiaoGv(loadPrincipal(gA), moi.id);
  }));
  check('D61-22b · đổi sang GV thứ ba, hoặc đổi lại từ tuần sau: vẫn mang; hai phiếu cũ thì lấy chữ mới nhất', thu(() => {
    luu(X, { listening: gB }); viet(phieuMo(X).id, emX[0], 'listening', 'Bản một'); cho(); luu(X, { listening: gA }); cho();
    luu(X, { listening: gC }); const hai = phieuMo(X); bang(chu(hai.id), [[emX[0], 'listening', 'Bản một', gA]], 'GV thứ ba');
    viet(hai.id, emX[0], 'listening', 'Bản hai'); cho(); luu(X, { listening: gA }); cho();
    luu(X, { listening: gB }, { loai: 'tuan', tuanId: week.ensurePeriod(addDays(T2, 14)).id });
    bang(chu(phieuMo(X).id), [[emX[0], 'listening', 'Bản hai', gA]], 'từ tuần sau');
  }));
  check('D61-22c · lớp khác, GV cũ khác, môn khác: không mang', thu(() => {
    luu(X, { listening: gB }); viet(phieuMo(X).id, emX[0], 'listening', 'Chỉ của lớp X môn L'); cho(); luu(X, { listening: gA }); cho();
    luu(Y, { listening: gB }); bang(chu(phieuMo(Y).id), [], 'lớp khác');
    luu(X, { speaking: gB }); bang(chu(phieuMo(X).id), [], 'môn khác');
    luu(X, { reading: gB }); bang(chu(phieuMo(X, gC).id), [], 'GV khác');
  }));
  check('D61-22d · cột quay lại phiếu còn mở: giữ chữ sẵn có, chỉ nhận chữ mới hơn', thu(() => {
    const W = 'writing1';   // gD giữ W1, W2: W2 giữ phiếu còn mở
    luu(X, { [W]: gB, writing2: gB }); const p1 = phieuMo(X, gD);
    viet(p1.id, emX[0], W, 'Cũ', gD); viet(p1.id, emX[1], W, 'Em hai', gD); cho();
    luu(X, { [W]: gD }); cho();
    const lai = luu(X, { [W]: gB }); bang(phieuMo(X, gD).id, p1.id, 'cùng phiếu'); cho();
    bang(chu(p1.id), [[emX[0], W, 'Cũ', gD], [emX[1], W, 'Em hai', gD]], 'chữ sẵn có');
    pc.hoanTacLuu(HEAD, { lo: lai.lo }); bang(chu(p1.id).length, 2, 'Hoàn tác: chữ còn'); cho();
    luu(X, { [W]: gB }, { loai: 'tuan', tuanId: week.ensurePeriod(addDays(T2, 14)).id }); const p2 = phieuMo(X, gD);
    assert(p2.id !== p1.id, 'phiếu tuần sau'); viet(p2.id, emX[0], W, 'Mới hơn', gD); cho();
    pc.huyCho(HEAD, all('SELECT doi_id AS i FROM ban_giao_gv_mon WHERE ban_giao_id = ?', p2.id).map((r) => r.i)); cho();
    const nay = luu(X, { [W]: gB }); bang(chu(p1.id), [[emX[0], W, 'Mới hơn', gD], [emX[1], W, 'Em hai', gD]], 'nhận chữ mới hơn'); cho();
    pc.hoanTacLuu(HEAD, { lo: nay.lo }); bang(chu(p1.id)[0][2], 'Cũ', 'Hoàn tác trả chữ của phiếu');
  }));
  check('D61-22e · Hoàn tác lần đổi lại: chữ mang sang không chặn, phiếu cũ còn chữ; đã viết thêm thì chặn và không mất chữ; đổi về rồi Hoàn tác thì phiếu cũ mở lại', thu(() => {
    luu(X, { listening: gB }); const p1 = phieuMo(X); viet(p1.id, emX[0], 'listening', 'Giữ'); cho();
    const ve = luu(X, { listening: gA }); cho();
    pc.hoanTacLuu(HEAD, { lo: ve.lo }); bang([phieuMo(X).id, chu(p1.id).length], [p1.id, 1], 'Hoàn tác đổi về'); cho();
    luu(X, { listening: gA }); cho();
    const lai = luu(X, { listening: gB }); const p2 = phieuMo(X); cho();
    pc.hoanTacLuu(HEAD, { lo: lai.lo }); bang([phieuMo(X), chu(p1.id).length, chu(p2.id).length], [undefined, 1, 0], 'Hoàn tác đổi lại'); cho();
    const nua = luu(X, { listening: gB }); const p3 = phieuMo(X); cho(); viet(p3.id, emX[0], 'listening', 'Viết thêm');
    const e = maLoi(() => pc.hoanTacLuu(HEAD, { lo: nua.lo }));
    bang([e?.status, chu(p3.id)[0][2]], [409, 'Viết thêm'], 'viết thêm thì chặn');
    assert(/góp ý/.test(e.message) && /giữ/.test(e.message), `câu báo: ${e.message}`);
  }));
  check('D61-22f · phiếu cũ đã xác nhận, đổi về rồi đổi lại: phiếu mới có chữ, phiếu cũ nguyên vẹn', thu(() => {
    luu(X, { listening: gB }); const p1 = phieuMo(X); for (const s of emX) viet(p1.id, s, 'listening', 'Đã xong'); bg.xacNhanBanGiaoGv(loadPrincipal(gA), p1.id); cho();
    luu(X, { listening: gA }, undefined, false); cho(); luu(X, { listening: gB }); const p2 = phieuMo(X);
    bang([chu(p2.id).length, chu(p1.id).length, one('SELECT trang_thai AS t FROM ban_giao_gv WHERE id = ?', p1.id).t], [2, 2, 'xong'], 'hai phiếu');
  }));

  // ---------------------------------------------------------------- bộ mẫu Case + PA
  const cases: any = await import('../cases/cases.ts');
  const { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const kq = (o: any): any => { xoaNho(); return o; };
  const LOP = lopMoi('MB D61C-Z'), gvC = nguoi(), KL = 'HV nghe số đúng nhiều hơn';
  gan(LOP, gvC, 'listening'); gan(LOP, gA, null); xoaNho();
  const GV = loadPrincipal(gvC);
  let soCase = 0;
  const caseMoi = (p: any = GV) => {
    const sid = hocVien(LOP); xoaNho();
    const id = kq(cases.reportIssue(p, { studentId: sid, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: 'Thử D61c', summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `d61c-${++soCase}` })).id as number;
    return { sid, id };
  };
  const themPa = (caseId: number, x: object = {}, p: any = GV) => {
    cases.recordIntervention(p, caseId, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: TODAY, ...x }); xoaNho();
    return one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', caseId).id as number;
  };
  /** PA quy chế đang chạy, mốc hôm qua: lần ghi tới là kết quả cuối. */
  const paCuoi = (caseId: number) => { const id = themPa(caseId); chay(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, followup_due = ?, action_due = ?, moc_quy_che = 'one_month' WHERE id = ?`, `${TODAY}T01:00:00.000Z`, addDays(TODAY, -1), addDays(TODAY, -1), id); xoaNho(); return id; };
  const ghiCuoi = (paId: number, x: object = {}, p: any = GV) => { kq(voiXacNhan(() => cases.updateResult(p, paId, { outcome: 'partial', note: KL, cuoi: { ket: 'ket_thuc' }, ...x }, { boQuaKy: true }))); return one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', paId).id as number; };
  const THEO_DOI = { outcome: 'improved', cuoi: { ket: 'theo_doi', moTa: 'Nghe được số, còn sót tên riêng ở Section 2.', paMoi: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } } };

  // ---------------------------------------------------------------- ý 13 · nút lưu của Sửa kết quả nói đúng việc sẽ xảy ra
  check('D61-13 · Sửa Tiếp tục theo dõi sang Chốt Case: PA do chính lần đó mở không tính là "còn PA chạy"; còn PA khác thì có', thu(() => {
    const m = caseMoi(), f = ghiCuoi(paCuoi(m.id), THEO_DOI);
    bang(one(`SELECT COUNT(*) n FROM case_interventions WHERE case_id = ? AND status = 'started'`, m.id).n, 1, 'tiền đề: PA mới chạy');
    bang(cases.moSuaKetQua(GV, f).conPaChay, false, 'chỉ còn PA lần ghi mở');
    kq(cases.suaKetQua(GV, f, { outcome: 'partial', note: KL, cuoi: { ket: 'ket_thuc' } }));
    bang([one('SELECT status s FROM sos_cases WHERE id = ?', m.id).s, one(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_id = ?`, m.id).n], ['done', 0], 'máy chủ chốt thẳng');
    const c = caseMoi(), k = paCuoi(c.id); themPa(c.id); bang(cases.moSuaKetQua(GV, ghiCuoi(k, THEO_DOI)).conPaChay, true, 'còn PA khác');
    assert(/<GhiKetQuaPanel \{\.\.\.rest\}[^>]*conPaChay=\{data\.conPaChay\}/.test(web('modules/cases/CapNhatTuan.tsx')), 'panel Sửa đọc theo máy chủ');
  }));

  // ---------------------------------------------------------------- ý 15, 17 · trạng thái PA nói đúng
  check('D61-15 · PA bị Head từ chối ghi "Bị từ chối", không ghi "Xong"', thu(() => {
    const c = caseMoi(), pa = themPa(c.id); chay(`UPDATE case_interventions SET status = 'planned', needs_approval = 1, approval_state = 'pending' WHERE id = ?`, pa);
    kq(cases.respondToPlan(HEAD, pa, { decision: 'declined', note: 'Chưa cần' }));
    const iv = cases.caseDetail(GV, c.id).interventions.find((x: any) => x.id === pa);
    bang([iv.status, iv.approvalState], ['cancelled', 'declined'], 'dữ liệu gửi web');
    assert(/iv\.approvalState === 'declined' \? vien\(t\('Bị từ chối'\)/.test(web('modules/cases/CasePanel.tsx')), 'thẻ PA đọc "declined"');
  }));
  check('D61-17 · PA chờ Head duyệt không đếm "đang chạy" (chỗ tối đa vẫn giữ); PA được thay ghi "Được thay" ở mọi nơi', thu(() => {
    const c = caseMoi(); themPa(c.id); const cho2 = themPa(c.id); chay(`UPDATE case_interventions SET status = 'planned', approval_state = 'pending' WHERE id = ?`, cho2); xoaNho();
    let ct = cases.caseDetail(GV, c.id); bang([ct.paChay.n, ct.themPaChan], [1, null], 'một chạy, một chờ duyệt');
    themPa(c.id); ct = cases.caseDetail(GV, c.id); bang([ct.paChay.n, /3 PA/.test(ct.themPaChan ?? '')], [2, true], 'chờ duyệt vẫn giữ một chỗ');
    const pa = (id: number, o: object) => ({ id, status: 'started', name: `PA ${id}`, performer: null, actionDue: null, actionOverdue: false, ...o });
    const tom = (plans: any[]) => { const x = d.tomPa([{ short: 'L', cases: [{ id: 9, plans }] }]); return [x.so, x.chu, x.dong.map((y: any) => y.tt)]; };
    bang(tom([pa(1, {}), pa(2, { closedReason: 'superseded' })]), [1, 'Đang chạy', ['Đang chạy', 'Được thay']], 'đầu hồ sơ');
    bang(tom([pa(2, { closedReason: 'superseded' })]), [1, 'Được thay', ['Được thay']], 'chỉ còn PA được thay');
    assert(/'superseded'\s*\? vien\(t\('Được thay'\)/.test(web('modules/cases/CasePanel.tsx')), 'thẻ PA');
    assert(!/t\('đang chạy'\)/.test(web('modules/classes/BangHoSoLop.tsx')), 'hồ sơ lớp dùng chung bộ chữ');
    assert(/p\.choDuyet \? t\('chờ Head duyệt'\) : p\.duocThay \? t\('được thay'\)/.test(web('modules/students/MoRongSos.tsx')), 'danh sách SOS');
  }));

  // ---------------------------------------------------------------- ý 14 · xếp bù: tuần của MT ở chữ mốc PA theo lịch MT, Tuyến tải lại
  const sosAuto: any = await import('../cases/sosAuto.ts');
  check('D61-14 · xếp bù dời hạn và mốc PA, chữ "đến MT2 · W…" vẫn là tuần thi của MT2; Head dời MT2 thì chữ đi theo; Hoàn tác về như cũ', thu(() => {
    const { sid, id } = caseMoi(), pa = themPa(id), tuan = (k: number) => week.ensurePeriod(addDays(T2, 7 * k)), chuTuan = (k: number) => d.tuanLich(addDays(T2, 7 * k + 6), TODAY);
    const cy = Number(chay(`INSERT INTO learning_cycles (student_id, seq, status, started_at, created_at) VALUES (?, 9, 'active', ?, ?)`, sid, TODAY, NOW).lastInsertRowid);
    const luot = (no: number, k: number) => Number(chay(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, attempt_no, kind, status, planned_period_id, created_at) VALUES (?, ?, ?, ?, 'mock', 'planned', ?, ?)`, sid, cy, LOP, no, tuan(k).id, NOW).lastInsertRowid);
    const mt1 = luot(1, -1), mt2 = luot(2, 5);
    chay('UPDATE sos_cases SET cycle_id = ?, attempt_id = ? WHERE id = ?', cy, mt1, id);
    chay(`INSERT INTO case_milestones (case_id, kind, attempt_id, attempt_no, occurred_on, created_at) VALUES (?, 'opened', ?, 1, ?, '2020-01-01')`, id, mt1, TODAY);
    chay(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, moc_quy_che = 'until_next_mt', followup_due = NULL WHERE id = ?`, `${TODAY}T01:00:00.000Z`, pa); xoaNho();
    sosAuto.dienMocQuyChe({ caseIds: [id] }); xoaNho();
    const xem = () => { xoaNho(); return cases.caseDetail(GV, id).interventions.find((x: any) => x.id === pa).mocChu; }, moc = () => one('SELECT followup_due f FROM case_interventions WHERE id = ?', pa).f;
    bang([xem(), moc()], [`đến MT2 · ${chuTuan(5)}`, addDays(T2, 41)], 'trước');
    kq(cases.xepBuPa(GV, pa)); bang([xem(), moc()], [`đến MT2 · ${chuTuan(5)}`, addDays(T2, 48)], 'xếp bù: hạn dời, MT2 không dời');
    assert(cases.chanHoanThanhCua(id).dong.includes(`đến MT2 · ${chuTuan(5)}`), 'dòng Chốt Case');
    kq(cases.xepBuPa(GV, pa, { lui: true })); bang([xem(), moc()], [`đến MT2 · ${chuTuan(5)}`, addDays(T2, 41)], 'Hoàn tác');
    chay('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?', tuan(7).id, mt2); bang(xem(), `đến MT2 · ${chuTuan(7)}`, 'MT2 dời');
  }));
  check('D61-14 · mọi thao tác đổi hạn PA ở panel Case đều tải lại Tuyến', () => {
    const w = web('modules/cases/CasePanel.tsx').replace(/\r/g, '');
    const doan = (tu: string, den: string) => { const i = w.indexOf(tu); assert(i >= 0, `không thấy ${tu}`); return w.slice(i, w.indexOf(den, i)); };
    assert(/invalidate\('\/tuyen\/phoi_hop'\)/.test(doan('const nhan = (d: CaseDetail, pa = false)', '\n  };')), 'sửa trường PA');
    assert(/invalidate\('\/cases'\)/.test(doan('const lamMoiViec = ', '\n')) && /lamMoiViec\(\)/.test(doan('const moLaiPa = async', '\n  };')), 'mở lại PA');
    assert((doan('onXepBu={', '\n').match(/lamMoiViec\(\)/g) ?? []).length >= 2, 'xếp bù và Hoàn tác');
  });

  // ---------------------------------------------------------------- ý 16 · đề xuất thêm PA không trông như đổi PA
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  check('D61-16 · GV xin thêm PA khi Case còn PA chạy: khung ghi PA cũ "Vẫn chạy", danh sách không vẽ mũi tên; chưa có PA nào thì ghi Hiện tại như trước', thu(() => {
    const dto = (id: number) => { xoaNho(); return yeuCau.hopChoDuyet(HEAD, {}).the.find((x: any) => x.loai === 'de_xuat_pa' && x.id === id); };
    const xin = (caseId: number) => { kq(cases.recordIntervention(GV, caseId, { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true })); return one(`SELECT MAX(id) id FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa'`).id as number; };
    const c = caseMoi(); themPa(c.id); const y = dto(xin(c.id));
    bang([y.truong.nhanHt, d.tomTatYeuCau(y).cu], ['Vẫn chạy', null], 'còn PA chạy');
    const r = dto(xin(caseMoi().id)); bang([r.truong.nhanHt ?? null, r.truong.ht], [null, ['Chưa có PA']], 'chưa có PA');
    assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', 'Vẫn chạy')), 'thiếu bản Anh');
  }));

  // ---------------------------------------------------------------- ý 18 · panel Xác nhận Case nhiều HV
  check('D61-18 · panel nhiều HV: tên việc và lượt Test cùng chữ với danh sách; chữ mẫu không đè dòng dưới', () => {
    const viec = (group: string) => ({ group, tieuDe: 'x', luot: 'progress1', contextLabel: 'Progress · W3 DEC' });
    bang([d.tenViecCaseTheoNhom('cause'), d.tenViecCaseTheoNhom('ghi_nhan_xet'), d.luotViec(viec('cause'))], ['Xác nhận Case', 'Mô tả Case', 'Progress'], 'tên việc theo nhóm');
    bang(d.tenViecDu({ group: 'cause', tieuDe: 'x', luot: 'progress1', con: [viec('cause'), viec('cause')] }).dau, 'Progress', 'dòng nhóm lấy lượt của các HV');
    const lo = web('modules/congViec/CaseLo.tsx'); assert(/tenViecDu\(it\)\.dau/.test(lo) && /tenViecCaseTheoNhom/.test(lo), 'panel nhiều HV');
    assert(/!data\.sos\?\.laMt \|\| data\.choXacNhanS/.test(web('modules/students/NganCase.tsx')), 'panel một HV');
    assert(/v \? 'overflow-hidden text-ellipsis whitespace-pre'/.test(web('ui/OMau.tsx')), 'dòng ví dụ không xuống dòng');
  });

  // ---------------------------------------------------------------- ý 20 · hộp hỏi mở lại Case nói đúng việc
  check('D61-20 · Case đã chốt: xoá kết quả hỏi "Mở lại và xoá", hoàn tác hỏi "Mở lại và hoàn tác", sửa hỏi "Mở lại và lưu"', thu(() => {
    const c = caseMoi(), k = paCuoi(c.id); themPa(c.id); const f = ghiCuoi(k);
    const the = one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id); kq(yeuCau.duyetYeuCau(HEAD, the.id));
    assert(one('SELECT status s FROM sos_cases WHERE id = ?', c.id).s === 'done', 'tiền đề: Case đã chốt');
    const nut = (fn: () => unknown) => { xoaNho(); return maLoi(fn)?.details?.nut; };
    bang([nut(() => cases.xoaKetQuaPa(HEAD, f)), nut(() => cases.hoanTacKetQua(GV, f)), nut(() => cases.suaKetQua(GV, f, { outcome: 'improved', note: KL, cuoi: { ket: 'ket_thuc' } }))],
      ['Mở lại và xoá', 'Mở lại và hoàn tác', 'Mở lại và lưu'], 'nút');
    for (const x of ['Mở lại và xoá', 'Mở lại và hoàn tác']) assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', x)), `thiếu bản Anh: ${x}`);
  }));

  // ---------------------------------------------------------------- ý 21 · Nhật ký, dải chỉ xem, Rút lại
  check('D61-21 · Nhật ký Case nói đúng thứ nó ghi; GVCN kết thúc được PA thì không thấy dải "Chỉ … làm được"; Rút lại có Hoàn tác', thu(() => {
    const w = web('modules/cases/CasePanel.tsx'), td = web('modules/congViec/theoDoiViec.tsx');
    assert(/rong=\{gom \? undefined : t\('Chưa đổi người, hạn, theo dõi\. Kết quả PA ở mục Lịch sử\.'\)\}/.test(td) && /t\('Người giao · Theo dõi'\)/.test(td), 'chữ Nhật ký');
    assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', 'Chưa đổi người, hạn, theo dõi. Kết quả PA ở mục Lịch sử.')) && !/[à-ỹđ]/i.test(i18n.dichMau('en', 'Người giao · Theo dõi')), 'thiếu bản Anh');
    assert(/x\.gvCuCuoi \|\| x\.ghiDuoc \|\| nutDongPa\(x, [^)]*\)\.ketThuc\)/.test(w), 'dải chỉ xem');
    assert(/rut\/hoan-tac/.test(w) && (w.match(/rutYeuCau\(/g) ?? []).length >= 3, 'Rút lại, Rút đổi PA dùng chung đường có Hoàn tác');
    /* Máy chủ: đề nghị xoá Case, rút, hoàn tác rút → thẻ chờ lại như cũ. */
    const c = caseMoi(), k = paCuoi(c.id); themPa(c.id); ghiCuoi(k);
    const the = one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_id = ?`, c.id);
    const r = kq(yeuCau.rutYeuCau(GV, the.id)); assert(r.coTheHoanTac, 'rút xong phải hoàn tác được'); kq(yeuCau.boRutYeuCau(GV, the.id)); bang(one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', the.id).t, 'cho', 'thẻ chờ lại');
  }));
  // ---------------------------------------------------------------- ý 24 · ô đã tự lưu thì không hỏi bỏ chữ
  check('D61-24 · phiếu bàn giao tự lưu: hộp hỏi chờ lần lưu, lưu xong thì đi tiếp; đang lưu hoặc lỗi thì vẫn hỏi', () => {
    const k = web('ui/KhungPanel.tsx');
    assert(/useEffect\(\(\) => \{ if \(hoi && !daSua\) diTiep\(\); \}\)/.test(k), 'chữ vừa lưu xong mà hộp còn mở');
    const di = k.slice(k.indexOf('const diTiep = '), k.indexOf('const boChu = ')); assert(di.length > 20 && !/xoa\(\)/.test(di), 'đi tiếp không xoá nháp');
    assert(/useBaoDangSua\(chuaLuu\)/.test(web('modules/classes/banGiaoChung.tsx')), 'đang lưu vẫn là chưa lưu');
    bang(['BanGiaoGvPanel', 'BanGiaoPanel'].map((f) => (web(`modules/classes/${f}.tsx`).match(/tuLuu: true/g) ?? []).length), [1, 2], 'phiếu tự lưu');
  });
  // ---------------------------------------------------------------- ý 25, 27, 29 · phiếu bàn giao chuyển lớp
  const lenh: any = await import('../classes/lenhChuyen.ts'), bgl: any = await import('../classes/banGiao.ts'), gvs: any = await import('../worklist/giaoViec.ts');
  /** Lớp nguồn: GVCN `cn`, `mon` dạy L và S. Lớp đích A, B có GV riêng. Học viên thứ nhất sang A, thứ hai sang B. */
  const chuyen = (o: { boS?: boolean } = {}) => {
    const n = ++seq, N = lopMoi(`MB D61C-N${n}`), A = lopMoi(`MB D61C-A${n}`), B = lopMoi(`MB D61C-B${n}`);
    const [cn, mon, gvA, ngoai] = [nguoi(), nguoi(), nguoi(), nguoi()];
    gan(N, cn, null); gan(N, mon, 'listening'); gan(N, mon, 'speaking'); gan(A, gvA, null); gan(A, gvA, 'listening');
    if (o.boS) gan(B, mon, 'speaking');   // S ở lớp B vẫn đúng GV cũ: không cần bàn giao
    const tuan = d.tuanChonDuoc(TODAY)[1], hv = [hocVien(N), hocVien(N)];
    for (const s of hv) chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, 'LT1', 'FT', ?, 'active', ?)`, s, addDays(TODAY, -28), NOW);
    const ra = (s: number, l: number) => { const r = lenh.raLenh(HEAD, { lopNguonId: N, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: s, huong: 'chuyen_lop', toClassId: l, tuan, banGiao: true }] }); assert(r.ok.length === 1, JSON.stringify(r.failed)); return one('SELECT MAX(id) id FROM lenh_chuyen_lop WHERE student_id = ?', s).id as number; };
    return { N, A, B, cn, mon, gvA, ngoai, hv, lenh: [ra(hv[0], A), ra(hv[1], B)] };
  };
  check('D61-25 · phiếu bàn giao: mỗi Case chưa có tên riêng ghi kỹ năng', thu(() => {
    const x = chuyen(); chay(`UPDATE sos_cases SET title = NULL WHERE 1 = 1`);
    for (const [k, tu] of [['listening', 'mock'], ['reading', 'mock'], ['writing1', 'teacher_report']]) chay(`INSERT INTO sos_cases (student_id, topic, category, dedup_key, status, detected_at, owner_user_id, created_at, origin_kind) VALUES (?,?,?,?, 'todo', ?, ?, ?, ?)`, x.hv[0], k, k, `d61c:${x.hv[0]}:${k}`, TODAY, x.mon, NOW, tu);
    xoaNho(); const ten = bgl.phieuBanGiao(loadPrincipal(x.cn), { lopNguonId: x.N }).ds.find((e: any) => e.studentId === x.hv[0]).tuDien.caseMo.map((c: any) => c.ten);
    bang(ten, ['Listening không đạt', 'Reading không đạt', 'Case Writing Task 1'], 'tên Case');
    for (const c of ten) assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', c)), `thiếu bản Anh: ${c}`);
  }));
  check('D61-27 · quyết định vừa huỷ: GV lớp đến và GV lớp cũ mở phiếu thấy "đã huỷ"; người ngoài vẫn 403', thu(() => {
    const x = chuyen(), mo = (u: number, f: any) => { xoaNho(); const e = maLoi(() => bgl.phieuBanGiao(loadPrincipal(u), f)); return e && [e.status, e.message]; };
    const sap = { lopNguonId: x.N, dich: x.A, sap: true }, HUY = [410, 'Quyết định chuyển lớp đã huỷ.'];
    bang([mo(x.gvA, sap), mo(x.ngoai, sap)?.[0]], [null, 403], 'trước khi huỷ');
    lenh.huyLenh(HEAD, x.lenh[0]);
    bang([mo(x.gvA, sap), mo(x.gvA, { ...sap, chon: x.lenh[0] }), mo(x.gvA, { lenhId: x.lenh[0] }), mo(x.cn, { lenhId: x.lenh[0] })], [HUY, HUY, HUY, HUY], 'đã huỷ');
    bang([mo(x.ngoai, sap)?.[0], mo(x.ngoai, { lenhId: x.lenh[0] })?.[0], mo(x.gvA, { lenhId: x.lenh[1] })?.[0], mo(x.gvA, { lopNguonId: x.N, dich: x.B, sap: true })?.[0]], [403, 403, 403, 403], 'người ngoài');
    /* Phiếu đổi GV đã huỷ: GV cũ thấy đã huỷ, người ngoài 403. */
    luu(X, { listening: gB }); const cu = phieuMo(X); luu(X, { listening: gA });
    const moGv = (u: number) => { xoaNho(); const e = maLoi(() => bg.phieuBanGiaoGv(loadPrincipal(u), cu.id)); return e && [e.status, e.message]; };
    assert(one('SELECT trang_thai t FROM ban_giao_gv WHERE id = ?', cu.id).t === 'huy', 'tiền đề: phiếu đổi GV đã huỷ');
    bang([moGv(gA), moGv(x.ngoai)?.[0]], [[410, 'Việc bàn giao đã huỷ.'], 403], 'phiếu đổi GV');
    for (const c of ['Quyết định chuyển lớp đã huỷ.', 'Việc bàn giao đã huỷ.']) assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', c)), `thiếu bản Anh: ${c}`);
  }));
  check('D61-29 · GV dạy hai kỹ năng: mô tả việc bàn giao kể đủ kỹ năng, lớp nào nhận kỹ năng nào; "n bài chờ điểm" có bản Anh', thu(() => {
    const moTa = (x: any) => { xoaNho(); const u = loadPrincipal(x.mon), { id } = gvs.moBanGiaoMon(u, { lopId: x.N, mon: 'listening' }); xoaNho(); return gvs.xemGiaoViec(u, 'ban_giao_mon', id).moTaTuDong; };
    const x = chuyen(), [mN, mA, mB] = [x.N, x.A, x.B].map((l) => one('SELECT code c FROM classes WHERE id = ?', l).c);
    bang(moTa(x), `GV bàn giao phần Listening, Speaking lớp ${mN} cho GV lớp ${mA}, ${mB}.`, 'cùng lớp nhận');
    for (const l of x.lenh) bgl.ghiMon(loadPrincipal(x.mon), l, 'speaking', 'Nói tốt');
    bang(moTa(x), `GV bàn giao phần Listening, Speaking lớp ${mN} cho GV lớp ${mA}, ${mB}.`, 'đã ghi S: câu đứng yên');
    const y = chuyen({ boS: true }), [nN, nA, nB] = [y.N, y.A, y.B].map((l) => one('SELECT code c FROM classes WHERE id = ?', l).c);
    bang(moTa(y), `GV bàn giao lớp ${nN}: Listening cho GV lớp ${nA}, ${nB}; Speaking cho GV lớp ${nA}.`, 'khác lớp nhận');
    for (const c of ['1 bài chờ điểm', '4 bài chờ điểm', '4 bài chờ điểm · PA bổ trợ Progress Test L chờ Kết quả cuối (Tran An)', 'PA bổ trợ Progress Test L chờ Kết quả cuối']) assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', c)), `thiếu bản Anh: ${i18n.dichMau('en', c)}`);
  }));

  // ---------------------------------------------------------------- ý 26, 28 · web
  check('D61-26 · đổi ngày quyết định chuyển lớp: khung việc ghi "Đã đổi ngày", không "Đã giao cho bạn"', () => {
    assert(/m\.xong \?\? \(n \? /.test(web('modules/congViec/HangVuaSinh.tsx')), 'hàng đầu khung');
    assert(/!lenh \|\| soGiao \? undefined : lenh\.lopDichId === toClassId && lenh\.tuan !== tuan \? t\('Đã đổi ngày'\)/.test(web('modules/students/ChuyenLopPanel.tsx')), 'nơi sửa quyết định');
    assert(!/[à-ỹđ]/i.test(i18n.dichMau('en', 'Đã đổi ngày')), 'thiếu bản Anh');
  });
  check('D61-28 · ô tuần đủ chỗ cho mã có năm ("W1 JAN 2027"); bảng HV của lớp: dòng chỉ còn một việc thì cột cuối đủ chỗ cho nút chữ, các cột vừa khung 918', () => {
    assert(/\.pc-o-tuan \{[^}]*width: 156px/.test(fs.readFileSync(path.join(REPO, 'web/src/index.css'), 'utf8')), 'hộp Lưu phân công');
    const w = web('modules/classes/BangHoSoLop.tsx'), cot = w.slice(w.indexOf('const RONG_COT = '), w.indexOf('};', w.indexOf('const RONG_COT = ')));
    assert(/motNut: !!roster\.data\?\.some\(\(r\) => mucHang\(r\)/.test(w), 'cột cuối theo việc thật của từng dòng');
    /* Đợt 63d: bốn bộ (⋯ hay nút chữ × có KCK), bộ nào cũng vừa khung. */
    const bo = [...cot.matchAll(/\{ ten:[^}]*\}/g)].map((m) => [...m[0].matchAll(/: (\d+)/g)].map((x) => Number(x[1])));
    assert(bo.length === 4 && bo.every((r) => r.length === 8 && r.reduce((x, y) => x + y, 0) <= 918), `tổng ${JSON.stringify(bo)}`);
  });
  void emY;
}
