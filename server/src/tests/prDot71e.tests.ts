/**
 * PHÉP KIỂM ĐỢT 71e (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 2 và 8):
 * hai người cùng sửa một nhận xét, ghi vắng đè điểm, S Expert, câu hỏi tình hình · lưới Test giữ hàng vừa chấm, hạn chấm và xếp cả lớp có Hoàn tác ·
 * hai ý P3 về Checkpoint của HV chuyển lớp. Mỗi ca máy chủ dựng trong một giao dịch rồi cuộn lại; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot71eTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, classId, addDays } = t as any;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const regular: any = await import('../normal/regular.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const sEx: any = await import('../cham/sExpert.ts');
  const week: any = await import('../platform/week.ts');
  const t0Cham: any = await import('../cham/canCham.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, voiXacNhan, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 71e: hai người cùng sửa điểm và nhận xét, lưới Test giữ hàng, Hoàn tác hạn chấm');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } finally { xoaNho(); } };
  const HN = demoToday() as string, WS = week.mondayOf(HN) as string, pid = (w: string) => week.ensurePeriod(w).id as number;
  const HEAD = P.mbManager, GV = P.lrTeacher, GVT = P.normalSubjectTeacher;
  const tenCua = (p: any) => one('SELECT full_name t FROM users WHERE id = ?', p.userId).t as string;
  const diemO = (aid: number, k: string) => one('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, k);
  const nx = (aid: number, k: string) => diemO(aid, k)?.comment ?? null;
  const HV_CON_HOC = `JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'`;

  /** Lượt MT sạch của lớp FT, mọi kỹ năng ở tuần này, chưa điểm. */
  const luotFt = (): number => {
    const aid = one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.attempt_no DESC, a.id LIMIT 1`, classId('MB FT 101')).id as number;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(WS), aid);
    xoaNho();
    return aid;
  };
  /** Lượt lớp thường sạch và một môn GVBM dạy. */
  const luotThuong = (): { aid: number; mon: string } => {
    const lop = classId('MB FOU 12');
    const mon = one(`SELECT skill FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active' AND skill IN ('listening','reading','writing','speaking')`, lop, GVT.userId).skill as string;
    const aid = one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} WHERE a.class_id = ? AND a.kind = 'progress' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, lop).id as number;
    ss.ensureSkillRows(aid);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(aid, mon);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, huy_vang = 0 WHERE attempt_id = ? AND skill = ?`).run(pid(WS), aid, mon);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned' WHERE id = ?`).run(aid);
    xoaNho();
    return { aid, mon };
  };
  /** 409 có đủ thứ web cần vẽ hai bản, không phải câu hỏi của hộp chung. */
  const laHaiBan = (e: any, ai: any, hien: string | null, ten: string) => {
    assert(e?.status === 409, `${ten}: cần 409, có ${e?.status ?? 'lưu được'} ${e?.message ?? ''}`);
    bang([e.details?.canXacNhan ?? null, e.details?.ai, e.details?.hien], [null, tenCua(ai), hien], ten);
  };

  // ---------------------------------------------------------------- nhóm 2
  check('71e-1 · nhận xét MT: người khác vừa sửa thì không đè, báo ai và chữ nào; đã thấy chữ mới, tự sửa lại, gửi đúng chữ đang lưu, trang cũ không gửi chữ lúc mở thì lưu như thường', thu(() => {
    const aid = luotFt(), luu = (p: any, v: string | null, cu?: unknown) => attempts.saveScore(p, aid, 'listening', { nhanXet: v, ...(cu === undefined ? {} : { nhanXetLucMo: cu }) }, HN);
    luu(HEAD, 'Chữ của Head', null);
    laHaiBan(loi(() => luu(GV, 'Chữ của GV', null)), HEAD, 'Chữ của Head', 'đè');
    bang(nx(aid, 'listening'), 'Chữ của Head', 'chữ Head còn');
    luu(GV, 'Chữ của Head', null);
    luu(GV, 'Chữ của GV', 'Chữ của Head'); luu(GV, 'GV sửa tiếp', 'Chữ của Head');
    bang(nx(aid, 'listening'), 'GV sửa tiếp', 'tự sửa hai lần');
    luu(HEAD, 'Trang cũ'); bang(nx(aid, 'listening'), 'Trang cũ', 'không gửi chữ lúc mở');
    luu(HEAD, null, 'Trang cũ'); laHaiBan(loi(() => luu(GV, 'GV viết lại', 'Trang cũ')), HEAD, null, 'vừa bị xoá');
    bang(loi(() => luu(GV, 'x', 5))?.status, 400, 'chữ lúc mở hỏng');
  }));

  check('71e-2 · điểm kèm nhận xét (hộp nhập điểm MT): chữ người khác vừa sửa thì chặn cả lần lưu, điểm chưa ghi; điểm người khác vừa sửa vẫn hỏi như cũ', thu(() => {
    const aid = luotFt(), TRONG = [null, null, null, null, null, null];
    attempts.saveScore(HEAD, aid, 'listening', { nhanXet: 'Chữ của Head' }, HN);
    const gui = { rawScore: 30, diemLucMo: TRONG, nhanXet: 'Chữ của GV' };
    laHaiBan(loi(() => attempts.saveScore(GV, aid, 'listening', { ...gui, nhanXetLucMo: null }, HN)), HEAD, 'Chữ của Head', 'kèm điểm');
    bang([diemO(aid, 'listening').raw_score, nx(aid, 'listening')], [null, 'Chữ của Head'], 'chưa ghi gì');
    attempts.saveScore(GV, aid, 'listening', { ...gui, nhanXetLucMo: 'Chữ của Head' }, HN);
    bang([diemO(aid, 'listening').raw_score, nx(aid, 'listening')], [30, 'Chữ của GV'], 'giữ của tôi');
    laHaiBan(loi(() => attempts.saveScore(HEAD, aid, 'listening', { nhanXet: 'Head nữa', nhanXetLucMo: 'Chữ của Head' }, HN)), GV, 'Chữ của GV', 'chữ ghi kèm điểm cũng biết ai');
    bang(loi(() => attempts.saveScore(HEAD, aid, 'listening', { rawScore: 20, diemLucMo: TRONG }, HN))?.details?.chamTrung, true, 'điểm');
  }));

  check('71e-3 · nhận xét lớp thường: người khác vừa sửa thì không đè, điểm sửa giữa chừng không tính là sửa chữ', thu(() => {
    const { aid, mon } = luotThuong(), luu = (p: any, v: string | null, cu?: unknown) => regular.saveRegularScore(p, aid, mon, { nhanXet: v, ...(cu === undefined ? {} : { nhanXetLucMo: cu }) }, HN);
    luu(P.admin, 'Chữ Admin', null);
    laHaiBan(loi(() => luu(GVT, 'Chữ GV', null)), P.admin, 'Chữ Admin', 'đè');
    luu(GVT, 'Chữ GV', 'Chữ Admin');
    regular.saveRegularScore(P.admin, aid, mon, { score: 30, total: 40 }, HN);
    luu(GVT, 'Chữ GV 2', 'Chữ GV');
    laHaiBan(loi(() => luu(P.admin, 'Admin 2', 'Chữ GV')), GVT, 'Chữ GV 2', 'người sửa chữ, không phải người chấm');
    luu(P.admin, 'Trang cũ'); bang(nx(aid, mon), 'Trang cũ', 'trang cũ');
  }));

  check('71e-4 · lớp thường, ghi vắng: ô vừa có điểm người khác chấm thì hỏi trước, điểm còn; đồng ý thì ghi vắng; ô trống như lúc mở, trang cũ thì ghi ngay', thu(() => {
    const { aid, mon } = luotThuong(), vang = (cu?: unknown) => regular.saveRegularScore(GVT, aid, mon, { noShow: true, ...(cu === undefined ? {} : { diemLucMo: cu }) }, HN);
    regular.saveRegularScore(P.admin, aid, mon, { score: 30, total: 40, diemLucMo: [null, null] }, HN);
    const e = loi(() => vang([null, null]));
    bang([e?.status, e?.details?.chamTrung, e?.details?.nut, e?.details?.khong], [409, true, 'Ghi vắng', 'Giữ điểm'], 'hỏi');
    assert(/30\/40/.test(e.message) && e.message.includes(tenCua(P.admin)), `câu hỏi: ${e.message}`);
    bang(diemO(aid, mon).raw_score, 30, 'điểm còn');
    voiXacNhan(() => vang([null, null]));
    bang([diemO(aid, mon).raw_score, !!diemO(aid, mon).no_show_period_id], [null, true], 'đồng ý');
    const b = luotThuong(); regular.saveRegularScore(P.admin, b.aid, b.mon, { score: 30, total: 40 }, HN);
    bang(regular.saveRegularScore(GVT, b.aid, b.mon, { noShow: true, diemLucMo: [30, 40] }, HN).daCat, true, 'đã thấy điểm');
    const c = luotThuong(); regular.saveRegularScore(P.admin, c.aid, c.mon, { score: 30, total: 40 }, HN);
    bang(regular.saveRegularScore(GVT, c.aid, c.mon, { noShow: true }, HN).daCat, true, 'trang cũ');
    const d = luotThuong(); regular.saveRegularScore(P.admin, d.aid, d.mon, { score: 30, total: 40 }, HN); regular.saveRegularScore(P.admin, d.aid, d.mon, { score: null }, HN);
    bang(regular.saveRegularScore(GVT, d.aid, d.mon, { noShow: true, diemLucMo: [30, 40] }, HN).moved, true, 'điểm đã bị xoá: không còn gì để đè');
  }));

  check('71e-5 · MT, ghi vắng: gõ "-" và nút Vắng ở menu đều hỏi khi người khác vừa chấm', thu(() => {
    const aid = luotFt(), TRONG = [null, null, null, null, null, null];
    attempts.saveScore(HEAD, aid, 'listening', { rawScore: 26 }, HN);
    const e = loi(() => attempts.saveScore(GV, aid, 'listening', { noShow: true, diemLucMo: TRONG }, HN));
    bang([e?.status, e?.details?.nut], [409, 'Ghi vắng'], 'gõ "-"');
    const m = loi(() => absence.baoVang(GV, aid, 'listening', null, HN, { listening: TRONG }));
    bang([m?.status, m?.details?.nut, diemO(aid, 'listening').raw_score], [409, 'Ghi vắng', 26], 'menu');
    absence.baoVang(GV, aid, 'listening', null, HN);
    bang(diemO(aid, 'listening').raw_score, null, 'trang cũ');
  }));

  check('71e-6 · S Expert: hai người cùng chấm một lượt thì không đè band, nhận xét của nhau; chỉ sửa nhận xét thì band người kia còn', thu(() => {
    const hv = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`).id;
    const id = sEx.themSEx(P.admin, { studentId: hv, tuan: addDays(WS, -7) }).id as number, dong = () => { const r = one('SELECT diem, nhan_xet FROM s_expert WHERE id = ?', id); return [r.diem, r.nhan_xet]; };
    sEx.suaSEx(P.admin, id, { diem: 6.5, nhanXet: 'Admin', diemLucMo: null, nhanXetLucMo: null });
    const e = loi(() => sEx.suaSEx(P.sTeacher, id, { diem: 5, diemLucMo: null }));
    laHaiBan(e, P.admin, '6.5', 'band'); bang(e.details.truong, 'diem', 'ô nào');
    const f = loi(() => sEx.suaSEx(P.sTeacher, id, { nhanXet: 'GV', nhanXetLucMo: null }));
    laHaiBan(f, P.admin, 'Admin', 'nhận xét'); bang(f.details.truong, 'nhanXet', 'ô nào');
    bang(dong(), [6.5, 'Admin'], 'không ghi gì');
    sEx.suaSEx(P.sTeacher, id, { nhanXet: 'GV', nhanXetLucMo: 'Admin' }); bang(dong(), [6.5, 'GV'], 'band còn');
    sEx.suaSEx(P.admin, id, { diem: 7 }); bang(dong(), [7, 'GV'], 'trang cũ');
    bang(loi(() => sEx.suaSEx(P.admin, id, { diem: 8, diemLucMo: 'x' }))?.status, 400, 'band lúc mở hỏng');
  }));

  check('71e-7 · đường nhập điểm không thêm câu SQL khi gửi kèm chữ, điểm lúc mở và không ai sửa chen', thu(() => {
    const aid = luotFt(), a: number[] = [];
    attempts.saveScore(GV, aid, 'listening', { rawScore: 20, nhanXet: 'A' }, HN);
    /* Hai lần lưu giống hệt, từ cùng một trạng thái, chỉ khác có gửi bản lúc mở hay không. */
    const dem = (fn: () => unknown) => { conn.exec('SAVEPOINT dem'); xoaNho(); const t0 = soCauSql(); fn(); const n = soCauSql() - t0; conn.exec('ROLLBACK TO dem'); conn.exec('RELEASE dem'); xoaNho(); return n; };
    const o = diemO(aid, 'listening'), mo = (r: any) => [r.raw_score, r.band, r.c1, r.c2, r.c3, r.c4];
    a.push(dem(() => attempts.saveScore(GV, aid, 'listening', { rawScore: 21, nhanXet: 'B', diemLucMo: mo(o) }, HN)));
    a.push(dem(() => attempts.saveScore(GV, aid, 'listening', { rawScore: 21, nhanXet: 'B', diemLucMo: mo(o), nhanXetLucMo: 'A' }, HN)));
    assert(a[1] <= a[0], `số câu ${a}`);
    const { aid: r, mon } = luotThuong(); regular.saveRegularScore(GVT, r, mon, { score: 20, total: 40, nhanXet: undefined }, HN);
    const b = [dem(() => regular.saveRegularScore(GVT, r, mon, { nhanXet: 'B' }, HN)), dem(() => regular.saveRegularScore(GVT, r, mon, { nhanXet: 'B', nhanXetLucMo: null }, HN))];
    assert(b[1] <= b[0], `lớp thường: số câu ${b}`);
  }));

  check('71e-8 · hỏi chấm trùng khi người kia mới chấm vài tiêu chí: nói đang chấm dở và đúng tiêu chí đã có', thu(() => {
    const aid = luotFt(), TRONG = [null, null, null, null, null, null];
    attempts.saveScore(HEAD, aid, 'writing1', { criteria: [5, 6, null, null] }, HN);
    const e = loi(() => attempts.saveScore(P.admin, aid, 'writing1', { criteria: [6, 6, 6, 6], diemLucMo: TRONG }, HN));
    bang([e?.status, e?.details?.nut], [409, 'Ghi đè'], 'hỏi');
    assert(/đang chấm dở lúc .+: TA 5, CC 6 — ghi đè/.test(e.message), e.message);
  }));

  check('71e-25 · gõ "-" ở W1: người khác vừa chấm W2 thì hỏi, không cất điểm; đã thấy điểm W2 hoặc trang cũ thì ghi như thường', thu(() => {
    const aid = luotFt(), TRONG = [null, null, null, null, null, null], W2 = () => diemO(aid, 'writing2')?.band ?? null;
    attempts.saveScore(HEAD, aid, 'writing2', { band: 6 }, HN);
    const e = loi(() => attempts.saveScore(P.admin, aid, 'writing1', { noShow: true, diemLucMo: TRONG, diemLucMoKia: { writing2: TRONG } }, HN));
    bang([e?.status, e?.details?.nut, W2()], [409, 'Ghi vắng', 6], 'hỏi');
    bang(loi(() => attempts.saveScore(P.admin, aid, 'writing1', { noShow: true, diemLucMoKia: { writing2: 'x' } }, HN))?.status, 400, 'điểm lúc mở hỏng');
    attempts.saveScore(P.admin, aid, 'writing1', { noShow: true, diemLucMo: TRONG, diemLucMoKia: { writing2: [null, 6, null, null, null, null] } }, HN);
    bang(W2(), null, 'đã thấy điểm W2');
  }));

  check('71e-15 · Lịch Test: Admin chi nhánh kiêm TVV vào là thấy cả chi nhánh; vẫn chọn được HV của mình; TVV thường như cũ', () => {
    const cham = t0Cham, tvv = { ...P.admin, roleKeys: ['consultant'] }, kiem = { ...P.admin, roleKeys: ['office_admin', 'consultant'] };
    bang([cham.tvvLoc(kiem, null), cham.tvvLoc(kiem, String(kiem.userId)), cham.tvvLoc(kiem, 'all'), cham.tvvLoc(tvv, null)], [null, kiem.userId, null, tvv.userId], 'lọc');
  });

  // ---------------------------------------------------------------- web nhóm 2
  const { createApp } = await import('../app.ts');
  const may = createApp().listen(0);
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  /** Tài khoản đang ngồi ở màn; `cho` = chờ xong mọi lời gọi. */
  const ngoi = { la: GV.userId as number };
  try {
    const cong = (may.address() as any).port as number, phien = new Map<number, string>();
    const goi = async (u: number, method: string, url: string, body?: unknown, xn?: string): Promise<{ ma: number; than: any }> => {
      if (!phien.has(u)) phien.set(u, ((await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) })).headers.get('set-cookie') ?? '').split(';')[0]);
      const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(u)!, ...(xn ? { 'x-xac-nhan': xn } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      xoaNho();
      return { ma: r.status, than: await r.json().catch(() => null) };
    };
    const ok = async (...a: Parameters<typeof goi>) => { const r = await goi(...a); if (r.ma !== 200) throw new Error(`${a[1]} ${a[2]}: ${r.ma} ${JSON.stringify(r.than).slice(0, 300)}`); return r.than; };
    web = await napWebThiThat((m, u, b) => goi(ngoi.la, m, u, b), TODAY, ['fasttrack/HopNhapDiemHop.tsx:HopNhanXetThuong,HopNhapDiem', 'fasttrack/HopNhapDiem.tsx:nguCanhTaskKia', 'fasttrack/NhanXet.tsx:ONhanXet', 'fasttrack/ScoreEntry.tsx:useSaveScore,HangLuoiCtx', 'cham/LuoiThuong.tsx:useLuuThuong',
      'test/keHoach/HopSEx.tsx:HopSEx', 'yThuc/TinhHinh.tsx:HopTinhHinh', 'cham/DongThi.tsx:useGiuHang', 'cham/GvCham.tsx:useGvChamCot', 'fasttrack/ScoreEntry.tsx:cungUrl,ODiemThuong', 'test/keHoach/HopKyNang.tsx:diemLucMoLich'].map((x) => { const [f, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${f}';`; }).join('\n'));
    web.mo((m) => { m.HangLuoiCtx.v = false; return null; })();   // khung giả thay ngữ cảnh trống bằng một vật: đây là lưu ngoài lưới
    const S = web.S, nghi = async () => { do await new Promise((r) => setTimeout(r, 0)); while (S.dang); };
    const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
    const haiBan = (cay: any) => timPt(cay, (y) => typeof y.props.onGiu === 'function')[0];
    const nutChinh = (cay: any) => timPt(cay, (y) => y.type === 'button' && /btn-primary/.test(y.props.className ?? ''))[0];
    const oChu = (cay: any) => timPt(cay, (y) => y.type === 'textarea')[0];
    const go = (el: any, v: string) => el.props.onChange({ target: { value: v } });

    await checkAsync('71e-9 · hộp Nhận xét lớp thường: người khác vừa ghi thì hiện hai bản, nút Lưu tắt; Giữ của tôi gửi chữ đang ở hộp rồi đóng; Dùng bản mới thì lấy chữ họ và ở lại hộp', async () => {
      const { aid, mon } = luotThuong(), U = `/regular/attempts/${aid}/scores/${mon}`; ngoi.la = GVT.userId;
      const mo = () => { const g = { dong: 0 }; return { g, ve: web!.mo((m) => { const l = m.useLuuThuong(aid, () => {}); return m.HopNhanXetThuong({ anchor: {}, tenMon: 'L', phu: 'HV', giaTri: null, nguon: null, onLuu: (v: any, c: any) => l.nhanXet(mon, v, c), onDong: () => { g.dong += 1; } }); }) }; };
      let h = mo(); go(oChu(await h.ve()), 'Chữ GV');
      await ok(P.admin.userId, 'PUT', U, { nhanXet: 'Chữ Admin' });
      nutChinh(await h.ve()).props.onClick(); await nghi(); let v = await h.ve();
      assert(haiBan(v)?.props.kia === 'Chữ Admin' && haiBan(v).props.bao.startsWith(tenCua(P.admin)), 'hiện hai bản');
      bang([nutChinh(v).props.disabled, h.g.dong, nx(aid, mon)], [true, 0, 'Chữ Admin'], 'chưa đè');
      go(oChu(v), 'Chữ GV thêm'); haiBan(await h.ve()).props.onGiu(); await h.ve(); await nghi(); await h.ve();
      bang([nx(aid, mon), h.g.dong], ['Chữ GV thêm', 1], 'giữ của tôi');
      await ok(P.admin.userId, 'PUT', U, { nhanXet: 'Admin 2' });
      h = mo(); go(oChu(await h.ve()), 'GV 3'); nutChinh(await h.ve()).props.onClick(); await nghi();
      haiBan(await h.ve()).props.onDung(); v = await h.ve();
      bang([oChu(v).props.value, !!haiBan(v), nutChinh(v).props.disabled, h.g.dong, nx(aid, mon)], ['Admin 2', false, false, 0, 'Admin 2'], 'dùng bản mới');
    });

    await checkAsync('71e-10 · hộp nhập điểm MT: chữ người khác vừa ghi thì hiện hai bản, điểm chưa lưu; Giữ của tôi lưu cả điểm và chữ; chỉ nhập điểm thì không gửi nhận xét', async () => {
      const aid = luotFt(); ngoi.la = GV.userId;
      const cell = { skill: 'listening', assessedSkill: 'listening', canEdit: true, required: true, rawScore: null, band: null, criteria: [null, null, null, null], nhanXet: null, nhomNguyenNhan: null, progress: 'due', weekStart: WS };
      const mo = () => web!.mo((m) => { const l = m.useSaveScore(aid, () => {}, 'HV'); return m.HopNhapDiem({ cell, anchor: {}, ctx: { attemptId: aid, tenHv: 'HV', lop: 'L', luot: 'MT1' }, onSave: (p: any, o: any) => l.save('listening', p, o), onDong: () => {} }); });
      const oDiem = (cay: any) => timPt(cay, (y) => y.type === 'input' && y.props.id === 'hop-diem-o')[0];
      let ve = mo(), v = await ve(); go(oDiem(v), '30'); go(oChu(v), 'Chữ GV');
      await ok(HEAD.userId, 'PUT', `/attempts/${aid}/scores/listening`, { nhanXet: 'Chữ Head' });
      nutChinh(await ve()).props.onClick(); await nghi(); v = await ve();
      bang([haiBan(v)?.props.kia, nutChinh(v).props.disabled, diemO(aid, 'listening').raw_score], ['Chữ Head', true, null], 'hai bản');
      go(oDiem(v), '31'); haiBan(await ve()).props.onGiu(); await ve(); await nghi(); v = await ve();
      bang([diemO(aid, 'listening').raw_score, nx(aid, 'listening'), !!haiBan(v)], [31, 'Chữ GV', false], 'giữ của tôi: đúng điểm đang ở hộp');
      ve = mo(); go(oDiem(await ve()), '32'); nutChinh(await ve()).props.onClick(); await nghi();
      assert(!('nhanXet' in S.gui[0].b), `chỉ điểm: ${JSON.stringify(S.gui)}`);
    });

    await checkAsync('71e-11 · ô nhận xét ở hồ sơ MT, bài lớp thường: rời ô mà người khác vừa ghi thì hiện hai bản, không thành "Chưa lưu"', async () => {
      const aid = luotFt(); ngoi.la = GV.userId;
      const ve = web!.mo((m) => { const l = m.useSaveScore(aid, () => {}, 'HV'); return m.ONhanXet({ nhan: 'Nhận xét', giaTri: null, onLuu: (v: any, c: any) => l.save('listening', { nhanXet: v, nhanXetLucMo: c }).then((r: any) => r === true) }); });
      go(oChu(await ve()), 'Chữ GV'); await ok(HEAD.userId, 'PUT', `/attempts/${aid}/scores/listening`, { nhanXet: 'Chữ Head' });
      oChu(await ve()).props.onBlur(); await nghi(); let v = await ve();
      bang([haiBan(v)?.props.kia, nx(aid, 'listening'), /Chưa lưu/.test(chu(v))], ['Chữ Head', 'Chữ Head', false], 'hai bản');
      oChu(v).props.onBlur(); await nghi(); bang(nx(aid, 'listening'), 'Chữ Head', 'rời ô lần nữa không đè');
      haiBan(await ve()).props.onGiu(); await ve(); await nghi(); v = await ve();
      bang([nx(aid, 'listening'), !!haiBan(v)], ['Chữ GV', false], 'giữ của tôi');
    });

    await checkAsync('71e-12 · lưới lớp thường: ghi vắng gửi kèm điểm đang thấy, bấm Giữ điểm thì không báo đã vắng; vắng xong báo tại ô kèm Hoàn tác, không thông báo góc; nhận xét lưu được không xoá "Lưu lại" của điểm; Hoàn tác bị từ chối thì ô tải lại', async () => {
      const { aid, mon } = luotThuong(), U = `/regular/attempts/${aid}/scores/${mon}`; ngoi.la = GVT.userId;
      const o = { taiLai: 0, vua: null as any }, ve = web!.mo((m) => m.useLuuThuong(aid, () => { o.taiLai += 1; }, 'FOU', 'HV', true, (x: any) => { o.vua = x; }));
      await ok(P.admin.userId, 'PUT', U, { score: 30, total: 40 });
      S.loi = (m: string, u: string) => { if (m === 'PUT' && u.startsWith(U)) throw Object.assign(new Error('hỏi'), { huy: true, status: 409, details: { chamTrung: true } }); return false; };
      const kq = await (await ve()).dau(mon, true, undefined, [null, null]);
      bang([kq, S.gui.at(-1).b, S.bao.length, o.vua], [false, { noShow: true, diemLucMo: [null, null] }, 0, null], 'Giữ điểm');
      S.loi = () => false;
      bang(await (await ve()).dau(mon, true, undefined, [30, 40]), true, 'ghi vắng');
      bang([o.vua?.vang, o.vua?.diem, typeof o.vua?.lui, S.bao.length], [true, null, 'function', 0], 'báo tại ô');
      o.vua.lui(); await nghi(); await nghi();
      bang([diemO(aid, mon).raw_score, o.vua], [30, null], 'Hoàn tác trả điểm');
      S.loi = (m: string) => m === 'PUT'; await (await ve()).luu(mon, { score: 12, total: 40 }); bang((await ve()).o[mon], 'loi', 'điểm lỗi');
      S.loi = () => false; await (await ve()).nhanXet(mon, 'Chữ', null);
      bang([(await ve()).o[mon], (await ve()).coGuiLai, nx(aid, mon)], ['loi', true, 'Chữ'], 'còn Lưu lại');
      (await ve()).luuLai(mon); await nghi(); bang([diemO(aid, mon).raw_score, (await ve()).o[mon]], [12, 'da-luu'], 'Lưu lại gửi đúng điểm');
      await (await ve()).luu(mon, { score: 13, total: 40, diemLucMo: [12, 40] } as any); const lui = o.vua?.lui; assert(lui, 'có Hoàn tác');
      await ok(P.admin.userId, 'PUT', U, { score: 29, total: 40 }); const n = o.taiLai; lui(); await nghi(); await nghi();
      bang([diemO(aid, mon).raw_score, o.taiLai > n], [29, true], 'bị từ chối thì tải lại');
    });

    await checkAsync('71e-13 · hộp S Ex: chỉ gửi ô đã đổi, đổi ngày cũng tính là chưa lưu; band người khác vừa chấm thì hiện hai bản dưới ô Band; Hoàn tác không đè bản mới hơn', async () => {
      const hv = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`).id;
      const id = sEx.themSEx(P.admin, { studentId: hv, tuan: addDays(WS, -7) }).id as number, dong = () => { const r = one('SELECT diem, nhan_xet FROM s_expert WHERE id = ?', id); return [r.diem, r.nhan_xet]; }; xoaNho();
      ngoi.la = HEAD.userId;
      const mo = () => web!.mo((m) => m.HopSEx({ studentId: hv, ten: 'HV', dong: { id, tuan: addDays(WS, -7), ngay: null, diem: null, nhanXet: null, sua: true, cham: true }, onDong: () => {}, onXong: () => {} }));
      const oBand = (c: any) => timPt(c, (y) => y.type === 'input' && y.props.inputMode === 'decimal')[0], oNgay = (c: any) => timPt(c, (y) => y.props.kieu === 'ngay')[0];
      let ve = mo(), v = await ve(); bang(v.props.daSua, false, 'mới mở'); oNgay(v).props.onChange(addDays(WS, -6)); bang((await ve()).props.daSua, true, 'đổi ngày');
      ve = mo(); go(oChu(await ve()), 'Head'); await ok(P.admin.userId, 'PUT', `/s-expert/${id}`, { diem: 6.5 });
      nutChinh(await ve()).props.onClick(); await nghi(); bang([dong(), 'diem' in S.gui.at(-1).b], [[6.5, 'Head'], false], 'chỉ nhận xét');
      ve = mo(); go(oBand(await ve()), '5'); await ok(P.admin.userId, 'PUT', `/s-expert/${id}`, { diem: 7 });
      nutChinh(await ve()).props.onClick(); await nghi(); v = await ve();
      bang([haiBan(v)?.props.kia, nutChinh(v).props.disabled, dong()[0]], ['7', true, 7], 'hai bản');
      haiBan(v).props.onGiu(); await ve(); await nghi(); bang(dong()[0], 5, 'giữ của tôi');
      const hoan = S.toast.fn; await ok(P.admin.userId, 'PUT', `/s-expert/${id}`, { diem: 8 }); await hoan(); await nghi();
      bang([dong()[0], S.bao.at(-1)?.kind], [8, 'error'], 'Hoàn tác không đè');
      conn.prepare('DELETE FROM s_expert WHERE id = ?').run(id);
    });

    await checkAsync('71e-14 · Sửa câu hỏi tình hình: người khác vừa sửa thì không đè, hiện bản của họ; Giữ của tôi lưu tiếp', async () => {
      const th: any = await import('../yThuc/tinhHinh.ts');
      const hv = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`).id;
      const id = th.guiTinhHinh(HEAD, { chieu: 'tvv_gvcn', studentIds: [hv], noiDung: 'Câu hỏi lúc đầu của Head' }).ids[0] as number; xoaNho(); ngoi.la = HEAD.userId;
      const nd = () => one('SELECT noi_dung n FROM tinh_hinh_hoc_tap WHERE id = ?', id).n;
      const ve = web!.mo((m) => m.HopTinhHinh({ neo: { current: null }, che: { loai: 'sua', x: { id, noiDung: 'Câu hỏi lúc đầu của Head', chieu: 'tvv_gvcn' } }, homNay: TODAY, onDong: () => {}, onXong: () => {} }));
      go(oChu(await ve()), 'Câu hỏi Head sửa lại'); th.suaTinhHinh(P.admin, id, { noiDung: 'Câu hỏi Admin vừa sửa' }); xoaNho();
      nutChinh(await ve()).props.onClick(); await nghi(); await nghi(); const v = await ve();
      assert(haiBan(v), `chưa hiện hai bản: ${chu(v).slice(-160)} ${JSON.stringify(S.gui)}`);
      bang([haiBan(v)?.props.kia, nutChinh(v).props.disabled, nd()], ['Câu hỏi Admin vừa sửa', true, 'Câu hỏi Admin vừa sửa'], 'không đè');
      haiBan(v).props.onGiu(); await ve(); await nghi(); bang(nd(), 'Câu hỏi Head sửa lại', 'giữ của tôi');
    });

    // ---------------------------------------------------------------- nhóm 8
    await checkAsync('71e-16 · lưới lọc "Còn trống": hàng đã hiện ở lại khi vừa đủ điểm; tắt lọc hoặc đổi tuần thì tính lại', async () => {
      const o = { khoa: 'W1' as string | null }, ve = web!.mo((m) => m.useGiuHang(o.khoa));
      let giu = await ve(); bang([giu(1, true), giu(2, false)], [true, false], 'mở lọc');
      giu = await ve(); bang([giu(1, false), giu(2, false)], [true, false], 'vừa chấm xong');
      giu(5, true); giu(3, true); bang([5, 1, 3].sort((a, b) => giu.thu(a) - giu.thu(b)), [1, 5, 3], 'giữ chỗ lúc hiện');
      o.khoa = 'W2'; giu = await ve(); bang(giu(1, false), false, 'đổi tuần');
      giu(1, true); o.khoa = null; giu = await ve(); o.khoa = 'W2'; giu = await ve(); bang(giu(1, false), false, 'tắt rồi bật lọc');
    });

    await checkAsync('71e-17 · đang gõ điểm: trang tự ghi tuần lên địa chỉ thì không bị giữ; đổi tuần, đổi trang vẫn hỏi', async () => {
      let ra: any; await web!.mo((m) => { const u = (search: string, state?: unknown, pathname = '/test') => ({ pathname, search, state });
        ra = [m.cungUrl(u(''), u('?periodId=5', { ghimTuan: true })), m.cungUrl(u(''), u('?periodId=5')), m.cungUrl(u(''), u('?periodId=5', { ghimTuan: true }, '/khac')), m.cungUrl(u('?a=1'), u('?a=1')), m.cungUrl(u(''), u('?periodId=5', { ghimTuan: true }), 'POP')]; return null; })();
      bang(ra, [true, false, false, true, false], 'cungUrl');
    });

    await checkAsync('71e-18 · dời hạn chấm một môn, cả đợt: có Hoàn tác về đúng hạn và lý do cũ; người khác đổi tiếp thì không đè', async () => {
      const aid = luotFt(), HAN = addDays(HN, 20), H = HEAD.userId;
      const mon = () => { const r = one(`SELECT deadline_override h, deadline_override_reason l FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, aid); return [r.h, r.l]; };
      const ca = () => { const r = one('SELECT deadline_override h, deadline_override_reason l FROM assessment_attempts WHERE id = ?', aid); return [r.h, r.l]; };
      for (const [u, doc] of [[`/attempts/${aid}/skills/listening/deadline`, mon], [`/attempts/${aid}/deadline`, ca]] as const) {
        await ok(H, 'POST', u, { deadline: HAN, reason: 'GV nghỉ' });
        const r = await ok(H, 'POST', u, { deadline: addDays(HAN, 1), reason: 'Đổi', hoanTac: true }); assert(r.dao, `${u}: không có Hoàn tác`);
        await ok(H, 'POST', '/ke-hoach-test/hoan-tac', { dao: [r.dao] }); bang(doc(), [HAN, 'GV nghỉ'], 'về hạn cũ');
        const r2 = await ok(H, 'POST', u, { deadline: null, hoanTac: true });
        await ok(P.mbManager.userId, 'POST', u, { deadline: addDays(HAN, 5), reason: 'Người khác' });
        bang([(await goi(H, 'POST', '/ke-hoach-test/hoan-tac', { dao: [r2.dao] })).ma, doc()[0]], [409, addDays(HAN, 5)], 'không đè');
        await ok(H, 'POST', u, { deadline: null });
      }
    });

    await checkAsync('71e-19 · Xếp cả lớp theo đề xuất (lớp thường) có Hoàn tác: bài vừa tạo mất hết, bài cũ còn nguyên', async () => {
      const lop = classId('MB FOU 12'), dem = () => one('SELECT COUNT(*) n, SUM(id) t FROM assessment_attempts WHERE class_id = ?', lop);
      const boi = one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} WHERE a.class_id = ? AND a.kind = 'final' AND NOT EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id) ORDER BY a.id LIMIT 1`, lop);
      assert(boi, 'cần một bài Final chưa chấm');
      const xoa = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(boi.id);
      conn.prepare(`UPDATE assessment_attempts SET kind = 'mt0' WHERE id = ?`).run(boi.id); xoaNho();   // coi như HV chưa có Final
      try {
        const truoc = dem(), r = await ok(HEAD.userId, 'POST', `/regular/classes/${lop}/plan`, {});
        assert(r.created > 0 && r.dao, `tạo ${r.created}, dao ${r.dao}`);
        await ok(HEAD.userId, 'POST', '/ke-hoach-test/hoan-tac', { dao: [r.dao] }); bang(dem(), truoc, 'về như trước');
      } finally { conn.prepare('UPDATE assessment_attempts SET kind = ? WHERE id = ?').run(xoa.kind, boi.id); xoaNho(); }
    });

    await checkAsync('71e-20 · Kế hoạch Test gửi ngày sinh để phân biệt HV trùng tên; người chỉ xem lịch thì không có', async () => {
      const kh: any = await import('../keHoach/keHoachTest.ts');
      for (const [lop, u] of [['MB FT 101', 'ft'], ['MB FOU 12', 'thuong']]) {
        const r = await ok(HEAD.userId, 'GET', `/ke-hoach-test/${u}/${classId(lop)}`);
        assert(r.hang.length && r.hang.every((h: any) => 'dob' in h), `${lop}: thiếu ngày sinh`);
        const x = kh.chiLich({ ...P.admin, grants: [], roleKeys: [], permissions: new Set() }, classId(lop), r);
        assert(x.hang.every((h: any) => !('dob' in h)), `${lop}: người chỉ xem lịch vẫn nhận ngày sinh`);
      }
    });

    await checkAsync('71e-26 · ô điểm lớp thường: hàng tải lại giữa lúc đang gõ thì vẫn gửi điểm lúc bắt đầu gõ, cả khi lưu điểm lẫn gõ "-"', async () => {
      const o = { cell: { diem: null as number | null, tong: null as number | null, dau: false, tuanDoiTu: null, tuanHienTai: null }, luu: [] as any[], vang: [] as any[] };
      const ve = web!.mo((m) => m.ODiemThuong({ cell: o.cell, tongCot: 40, canEdit: true, onSave: async (p: any) => { o.luu.push(p.diemLucMo); return true; }, onDau: async (_b: any, _h: any, l: any) => { o.vang.push(l); return true; } }));
      const nhap = (v: any, i: number) => timPt(v, (y) => y.type === 'input')[i], enter = { key: 'Enter', preventDefault() {} };
      go(nhap(await ve(), 0), '2'); go(nhap(await ve(), 1), '40');
      o.cell = { ...o.cell, diem: 25, tong: 40 };
      go(nhap(await ve(), 0), '20'); nhap(await ve(), 0).props.onKeyDown(enter); await nghi();
      bang(o.luu, [[null, null]], 'lưu điểm');
      await ve(); go(nhap(await ve(), 0), '-'); o.cell = { ...o.cell, diem: 30 }; nhap(await ve(), 0).props.onKeyDown(enter); await nghi();
      bang(o.vang, [[25, 40]], 'gõ "-"');
    });

    await checkAsync('71e-27 · hộp MT, ô W1: ghi vắng gửi kèm điểm W2 lúc mở hộp; Kế hoạch Test chưa có điểm thì gửi ô trống', async () => {
      const cell = (skill: string, band: number | null) => ({ skill, assessedSkill: 'writing', canEdit: true, required: true, rawScore: null, band, criteria: [null, null, null, null], nhanXet: null, nhomNguyenNhan: null, progress: 'due', weekStart: WS, vangRa: { kq: 'doi' } });
      const gui: any[] = [], ds = [cell('writing1', null), cell('writing2', null)]; let kia: any, lich: any;
      const ve = web!.mo((m) => { kia = m.nguCanhTaskKia('writing1', (k: string) => ds.find((c) => c.skill === k)); lich = [m.diemLucMoLich('ft', 'writing', { khoa: null }), m.diemLucMoLich('thuong', 'listening', { khoa: 'đã làm bài' }), m.diemLucMoLich('ft', 'writing', { khoa: 'đã có điểm' }) ?? null];
        return m.HopNhapDiem({ cell: ds[0], anchor: {}, ctx: { tenHv: 'HV', lop: 'L', luot: 'MT1', ...kia }, onSave: async (p: any) => { gui.push(p); return true; }, onDong: () => {} }); });
      await ve(); ds[1] = cell('writing2', 6); const v = await ve();
      const nut = timPt(v, (y) => y.type === 'button' && /Vắng/.test(chu(y)))[0]; assert(nut, 'không thấy nút Vắng'); nut.props.onClick(); await nghi();
      const T = [null, null, null, null, null, null];
      bang([gui[0]?.noShow, gui[0]?.diemLucMoKia], [true, { writing2: T }], 'điểm W2 lúc mở');
      bang(lich, [{ writing1: T, writing2: T }, [null, null], null], 'Kế hoạch Test');
    });

    await checkAsync('71e-28 · Sửa câu hỏi rồi mở lại hộp khi danh sách chưa tải lại: thấy bản vừa lưu, không báo người khác sửa', async () => {
      const th: any = await import('../yThuc/tinhHinh.ts');
      const hv = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1 OFFSET 2`).id;
      const id = th.guiTinhHinh(HEAD, { chieu: 'tvv_gvcn', studentIds: [hv], noiDung: 'Câu hỏi bản đầu tiên' }).ids[0] as number; xoaNho(); ngoi.la = HEAD.userId;
      const mo = () => web!.mo((m) => m.HopTinhHinh({ neo: { current: null }, che: { loai: 'sua', x: { id, noiDung: 'Câu hỏi bản đầu tiên', chieu: 'tvv_gvcn' } }, homNay: TODAY, onDong: () => {}, onXong: () => {} }));
      let ve = mo(); go(oChu(await ve()), 'Câu hỏi sửa lần một'); nutChinh(await ve()).props.onClick(); await nghi();
      ve = mo(); bang(oChu(await ve()).props.value, 'Câu hỏi sửa lần một', 'mở lại'); go(oChu(await ve()), 'Câu hỏi sửa lần hai'); nutChinh(await ve()).props.onClick(); await nghi();
      bang([!!haiBan(await ve()), one('SELECT noi_dung n FROM tinh_hinh_hoc_tap WHERE id = ?', id).n], [false, 'Câu hỏi sửa lần hai'], 'lưu lần hai');
    });

    await checkAsync('71e-21 · chọn GV chấm ở đầu cột mà lưu lỗi: về người cũ, báo "Không lưu được" kèm Thử lại', async () => {
      const ve = web!.mo((m) => m.useGvChamCot(classId('MB FT 101'), 'mt1', null));
      S.loi = (m: string) => m === 'PUT'; (await ve())[1]({ kieu: 'ngoai', ten: 'GV ngoài' }); await nghi();
      bang([(await ve())[0], S.bao.length, S.bao[0]?.kind], [null, 1, 'error'], 'lỗi'); S.loi = () => false;
      (S.bao[0] as any).opts.hanhDong.onBam(); await nghi(); bang([(await ve())[0]?.ten, S.gui.length, S.bao.length], ['GV ngoài', 2, 1], 'thử lại');
    });
  } finally { web?.don(); may.close(); }
}
