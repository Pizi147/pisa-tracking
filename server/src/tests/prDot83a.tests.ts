/**
 * PHÉP KIỂM ĐỢT 83a (N601; `docs/superpowers/specs/2027-01-01-dot-83/ke-hoach.md`, số ca = số ý): Cuối khoá, Kế hoạch Test, ghi vắng, Quá hạn chấm, hồ sơ lớp, Hoàn tác sửa điểm lớp thường.
 * Phần máy chủ chạy trên lớp demo trong một giao dịch rồi cuộn lại; phần web vẽ bằng DOM giả, tên HV ở đó là tên giả.
 */
import { moDomGia } from './domGia.ts';

export async function runPrDot83aTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 83a · Điểm, Test, Cuối khoá, hồ sơ lớp');
  const X: any = await import('../../../shared/domain/index.ts'), attempts: any = await import('../fasttrack/attempts.ts'), regular: any = await import('../normal/regular.ts');
  const absence: any = await import('../fasttrack/absence.ts'), ss: any = await import('../fasttrack/skillSchedule.ts'), week: any = await import('../platform/week.ts');
  const tr: any = await import('../classes/transition.ts'), dao: any = await import('../classes/hoanTacChuyenNgay.ts'), lenh: any = await import('../classes/lenhChuyen.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts'), lt: any = await import('../classes/luatLoTrinh.ts'), kh: any = await import('../keHoach/keHoachTest.ts');
  const casesMod: any = await import('../cases/cases.ts'), { loadPrincipal }: any = await import('../permissions.ts'), { xoaNho, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[], one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { return e; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const HEAD = P.mbManager, WS = week.mondayOf(TODAY) as string, pid = (w: string) => week.ensurePeriod(w).id as number;
  const diemO = (aid: number, k: string) => one('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, k);

  // ---------------------------------------------------------------- 2 · Cuối khoá
  const LOP = classId('MB BE 03') as number, T = X.tuanChonDuoc(TODAY) as string[];
  /** HV có TVV ở lớp đã học đủ lâu; hai lớp đến cùng chương trình (thiếu thì thêm một lớp). */
  const dungCk = () => {
    conn.prepare(`UPDATE enrollments SET started_at = ? WHERE class_id = ? AND status = 'active'`).run(addDays(TODAY, -60), LOP); xoaNho();
    const k = tr.transitionPlan(HEAD, LOP), be = k.candidates.filter((c: any) => c.programmeCode === 'BE'), ft = k.candidates.filter((c: any) => c.ft);
    const sid = k.students.find((s: any) => !s.lenh && one('SELECT consultant_user_id u FROM students WHERE id = ?', s.id).u).id as number;
    return { sid, A: be[0].id as number, B: ft[0].id as number, tvv: one('SELECT consultant_user_id u FROM students WHERE id = ?', sid).u as number };
  };
  type Ck = ReturnType<typeof dungCk>;
  const huongCua = (x: Ck, dich: number) => (dich === x.B ? 'fast_track' : 'hoc_lai');
  const chot = (x: Ck, dich: number, tuan: string, banGiao?: boolean) => {
    const r = lam(() => dao.chotCaLop(HEAD, LOP, { dongs: [{ studentId: x.sid, huong: huongCua(x, dich), toClassId: dich, tuan, lyDo: 'Thử', mucTieu: dich === x.B ? 6.5 : null, ...(banGiao === false ? { banGiao } : {}) }] }));
    assert(r.ok.length === 1, json(r.failed));
  };
  const viecPh = (x: Ck) => all(`SELECT id, nhan FROM viec_bao_ph WHERE student_id = ? AND lenh_chuyen_id IS NOT NULL AND trang_thai = 'mo'`, x.sid);
  const bao = (x: Ck) => { const v = viecPh(x); bang(v.length, 1, 'dựng: một việc để báo'); lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [v[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); };
  const huy = (x: Ck) => lam(() => lenh.huyLenh(HEAD, one(`SELECT MAX(id) id FROM lenh_chuyen_lop WHERE student_id = ?`, x.sid).id, null));
  /** Dòng "Trao đổi với PH" ở hộp Chốt. */
  const hop = (x: Ck, dich: number, tuan: string, coBg = true) => {
    const k = lam(() => tr.transitionPlan(HEAD, LOP)), lop = k.candidates.find((c: any) => c.id === dich);
    return X.viecChotLop(k.nguonGiao, [{ sid: x.sid, huong: huongCua(x, dich), tuan, lop }], TODAY, coBg).filter((v: any) => v.viec === 'Trao đổi với PH') as any[];
  };
  const DA_NGHE = (x: Ck) => { chot(x, x.A, T[1]); bao(x); huy(x); };
  for (const [ten, truoc, dich, tuan, coBg, so] of [
    ['HV mới, chưa quyết lần nào', () => {}, 'A', T[1], true, 1],
    ['quyết lại y như PH đã nghe', DA_NGHE, 'A', T[1], true, 0],
    ['quyết lại khác tuần', DA_NGHE, 'A', T[2], true, 1],
    ['quyết lại khác lớp', DA_NGHE, 'B', T[1], true, 1],
    ['PH nghe cả "không chuyển nữa" rồi mới quyết lại', (x: Ck) => { DA_NGHE(x); bao(x); }, 'A', T[1], true, 1],
    ['chuyển ngay, PH chưa nghe gì', () => {}, 'A', TODAY, true, 0],
    ['chuyển ngay sang lớp khác lớp PH đã nghe', DA_NGHE, 'B', TODAY, true, 1],
    ['chuyển ngay sang đúng lớp PH đã nghe', DA_NGHE, 'A', TODAY, true, 0],
    ['Chỉ chốt, HV mới', () => {}, 'A', T[1], false, 0],
    ['Chỉ chốt, khác lớp PH đã nghe', DA_NGHE, 'B', T[1], false, 1],
  ] as [string, (x: Ck) => void, 'A' | 'B', string, boolean, number][]) check(`83a-2a · hộp Chốt ghi đúng số việc Trao đổi với PH sẽ sinh: ${ten}`, thu(() => {
    const x = dungCk(); truoc(x);
    const xem = hop(x, x[dich], tuan, coBg); chot(x, x[dich], tuan, coBg);
    bang([xem.length, viecPh(x).length], [so, so], 'hộp, việc thật');
    if (so) { const v = one(`SELECT COALESCE(v.han_chon, v.han) han, u.full_name ten FROM viec_bao_ph v JOIN users u ON u.id = COALESCE(v.phu_trach_id, v.nguoi_luat, ?2) WHERE v.id = ?1`, viecPh(x)[0].id, x.tvv); bang([xem[0].han, xem[0].nguoi], [v.han, [v.ten]], 'hạn, người'); }
  }));
  check('83a-2b · dòng báo trước khi Chốt: HV mà lượt Final đã có việc Trao đổi với PH thì không đếm nữa (máy chủ không sinh lại)', thu(() => {
    const x = dungCk(), aid = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ? AND kind = 'final' ORDER BY id DESC LIMIT 1`, x.sid, LOP)?.id as number;
    assert(aid, 'dựng: HV có lượt Final');
    const daCo = () => lam(() => tr.transitionPlan(HEAD, LOP)).nguonGiao.hv[x.sid].luotDaBao as number[];
    bang(daCo().includes(aid), false, 'chưa có việc');
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'bao_ph_tvv', 1, 'done', '2026-01-01T00:00:00Z')`).run(aid, x.sid);
    bang(daCo().includes(aid), true, 'đã có việc');
    const goiY = X.goiYCuoiKhoa({ ct: 'BE', tyLe: 0.4, monTruot: [] }), d = (daBaoPh?: boolean) => X.tacDongChot([{ huong: 'hoc_lai', goiY, toFt: false, kyVong: null, daBaoPh }]).baoPh;
    bang([d(), d(false), d(true)], [1, 1, 0], 'tacDongChot');
  }));

  // ---------------------------------------------------------------- 3, 4 · Ghi vắng khi người khác vừa chấm
  const HV_CON_HOC = `JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'`;
  const sach = (aid: number) => {
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(WS), aid);
    xoaNho(); return aid;
  };
  const luotFt = () => sach(one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.attempt_no DESC, a.id LIMIT 1`, classId('MB FT 101')).id);
  const luotThuong = () => sach(one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} WHERE a.class_id = ? AND a.kind = 'progress' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, classId('MB FOU 12')).id);
  const oLich = (loai: 'ft' | 'thuong', lop: string, aid: number, k: string, p = HEAD) => {
    const r = lam(() => (loai === 'ft' ? kh.luoiFT : kh.luoiThuong)(p, classId(lop)));
    for (const h of r.hang) for (const d of Object.values(h.dot) as any[]) if (d?.attemptId === aid) return d.kn[k];
    throw new Error('không thấy lượt trong lưới');
  };
  const lucMoCua = (await moXuat(`export { diemLucMoLich } from './modules/test/keHoach/HopKyNang.tsx';`)).diemLucMoLich as (loai: string, k: string, o: any) => any;
  check('83a-3 · Kế hoạch Test, ô đang hiện điểm: người khác sửa điểm sau lúc mở thì ghi vắng phải hỏi, điểm mới còn; không ai sửa thì ghi ngay', thu(() => {
    const ft = luotFt(), th = luotThuong(), mon = one('SELECT skill FROM attempt_skills WHERE attempt_id = ? ORDER BY id LIMIT 1', th).skill as string;
    lam(() => attempts.saveScore(HEAD, ft, 'listening', { rawScore: 26 }, TODAY)); lam(() => attempts.saveScore(HEAD, ft, 'writing2', { criteria: [6, 6, 6, 6] }, TODAY)); lam(() => regular.saveRegularScore(HEAD, th, mon, { score: 20, total: 40 }, TODAY));
    const mo = { L: lucMoCua('ft', 'listening', oLich('ft', 'MB FT 101', ft, 'listening')), W: lucMoCua('ft', 'writing', oLich('ft', 'MB FT 101', ft, 'writing')), T: lucMoCua('thuong', mon, oLich('thuong', 'MB FOU 12', th, mon)) };
    const ghi = () => [() => absence.baoVang(HEAD, ft, 'listening', null, TODAY, mo.L), () => absence.baoVang(HEAD, ft, 'writing', null, TODAY, mo.W), () => regular.saveRegularScore(HEAD, th, mon, { noShow: true, diemLucMo: mo.T }, TODAY)].map((f) => { const e = loi(f); return [e?.status ?? 200, !!e?.details?.chamTrung]; });
    conn.exec('SAVEPOINT a'); bang(ghi(), [[200, false], [200, false], [200, false]], 'không ai sửa'); conn.exec('ROLLBACK TO a');
    lam(() => attempts.saveScore(P.admin, ft, 'listening', { rawScore: 30, lyDo: 'x' }, TODAY)); lam(() => attempts.saveScore(P.admin, ft, 'writing2', { criteria: [7, 7, 7, 7], lyDo: 'x' }, TODAY)); lam(() => regular.saveRegularScore(P.admin, th, mon, { score: 33, total: 40, lyDo: 'x' }, TODAY));
    bang(ghi(), [[409, true], [409, true], [409, true]], 'người khác vừa sửa'); bang([diemO(ft, 'listening').raw_score, diemO(ft, 'writing2').band, diemO(th, mon).raw_score], [30, 7, 33], 'điểm mới còn');
  }));
  check('83a-3b · ai chỉ có quyền đổi tuần không nhận số thô của ô (như điểm)', () => {
    assert(kh.boDiem, 'chưa xuất hàm bỏ điểm');
    bang(kh.boDiem([{ dot: { 1: { kn: { listening: { khoa: 'đã có điểm', tuan: WS, diem: '6.5', diemMo: { listening: [30, 6.5] } } } } } }]), [{ dot: { 1: { kn: { listening: { khoa: 'đã có điểm', tuan: WS } } } } }], 'bỏ cả số thô');
  });
  check('83a-4 · gõ "-" ở W1, hoặc bấm Vắng Writing, khi người khác vừa chấm cả W1 và W2: một câu hỏi kể đủ hai điểm; đồng ý một lần là ghi; chỉ một điểm mới thì câu như cũ', thu(() => {
    const TR = [null, null, null, null, null, null], ten = one('SELECT full_name t FROM users WHERE id = ?', HEAD.userId).t as string;
    const go = (aid: number, kia: unknown = TR) => attempts.saveScore(P.admin, aid, 'writing1', { noShow: true, diemLucMo: TR, diemLucMoKia: { writing2: kia } }, TODAY), menu = (aid: number) => absence.baoVang(P.admin, aid, 'writing', null, TODAY, { writing1: TR, writing2: TR });
    for (const [cach, ghi] of [['gõ "-"', go], ['menu Vắng', menu]] as const) {
      conn.exec('SAVEPOINT b'); const aid = luotFt();
      lam(() => attempts.saveScore(HEAD, aid, 'writing1', { criteria: [5, 5, 5, 5] }, TODAY)); lam(() => attempts.saveScore(HEAD, aid, 'writing2', { criteria: [7, 7, 7, 7] }, TODAY));
      const e = loi(() => ghi(aid)); bang([e?.status, e?.details?.nut, e?.details?.khong, e?.details?.chamTrung], [409, 'Ghi vắng', 'Giữ điểm', true], cach);
      assert(new RegExp(`^${ten} vừa chấm W1 5\\.0, W2 7\\.0 lúc .+ — vẫn ghi vắng\\?$`).test(e.message), `${cach}: ${e.message}`);
      bang([diemO(aid, 'writing1').band, diemO(aid, 'writing2').band], [5, 7], `${cach}: điểm còn`);
      xoaNho(); chayTrongRequest('PUT', () => ghi(aid), new Set([e.details.ma])); xoaNho(); bang([diemO(aid, 'writing1').band, diemO(aid, 'writing2').band], [null, null], `${cach}: đồng ý`); conn.exec('ROLLBACK TO b');
    }
    const aid = luotFt(); lam(() => attempts.saveScore(HEAD, aid, 'writing1', { criteria: [5, 5, 5, 5] }, TODAY)); lam(() => attempts.saveScore(HEAD, aid, 'listening', { rawScore: 20 }, TODAY));
    assert(/vừa chấm 5\.0 lúc/.test(loi(() => go(aid))?.message ?? ''), 'một điểm mới: câu như cũ');
  }));

  // ---------------------------------------------------------------- 1 · Hoàn tác sửa điểm lớp thường
  const ht: any = await import('../fasttrack/hoanTacDiem.ts'), { chayHenNgay }: any = await import('../db.ts');
  const CAC_BANG = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao')`).map((r) => r.name as string);
  /** Mọi dòng của mọi bảng, trừ nhật ký và chính bản ghi đảo. */
  const moiBang = () => { lam(() => chayHenNgay()); return new Map(CAC_BANG.map((b) => [b, all(`SELECT * FROM "${b}"`).map(json).sort()] as const)); };
  const lech = (a: Map<string, string[]>, b: Map<string, string[]>) => [...a.keys()].flatMap((k) => { const x = a.get(k)!, y = b.get(k)!; return json(x) === json(y) ? [] : [`${k}: mất ${x.filter((r) => !y.includes(r)).slice(0, 1)} · thừa ${y.filter((r) => !x.includes(r)).slice(0, 1)}`]; });
  const luuT = (aid: number, k: string, score: number, p = HEAD) => lam(() => { const r = regular.saveRegularScore(p, aid, k, { score, total: 40 }, TODAY); chayHenNgay(); return r; });
  const vangT = (aid: number, k: string, bat = true) => lam(() => regular.saveRegularScore(HEAD, aid, k, { noShow: bat }, TODAY));
  const hoanTac = (dao: number, p = HEAD) => lam(() => { const r = ht.hoanTacSuaDiem(p, dao); chayHenNgay(); return r; });
  const monCua = (aid: number) => all('SELECT skill FROM attempt_skills WHERE attempt_id = ? ORDER BY id', aid).map((x) => x.skill as string);
  const caseMo = (aid: number) => all(`SELECT sc.id FROM sos_cases sc JOIN case_signals g ON g.case_id = sc.id AND g.attempt_id = ? WHERE sc.status != 'done' GROUP BY sc.id`, aid);
  /** Lưu rồi Hoàn tác: có nút, và mọi bảng y như trước. */
  const vong = (ten: string, luu: () => any, p = HEAD) => { const truoc = moiBang(), r = luu(); assert(r.dao, `${ten}: không có Hoàn tác`); assert(lech(truoc, moiBang()).length, `${ten}: dựng hỏng, lưu không đổi gì`); hoanTac(r.dao, p); bang(lech(truoc, moiBang()), [], ten); return r; };
  check('83a-1a · sửa điểm đổi đạt / chưa đạt: Hoàn tác trả điểm, người nhập, Case, PA, việc báo PH, tin, MỌI bảng y như trước', thu(() => {
    const aid = luotThuong(), m = monCua(aid); m.forEach((k) => luuT(aid, k, 36));
    bang(caseMo(aid).length, 0, 'dựng: chưa Case');
    vong('đạt thành trượt', () => luuT(aid, m[0], 8, P.admin), P.admin); luuT(aid, m[0], 8); assert(caseMo(aid).length, 'sửa xuống trượt sinh Case');
    vong('trượt thành đạt', () => luuT(aid, m[0], 36, P.admin), P.admin); vong('thêm môn trượt', () => luuT(aid, m[1], 5)); vong('chỉ đổi điểm, vẫn trượt', () => luuT(aid, m[0], 9));
  }));
  check('83a-1b · điểm vào ô đang "-", ô đã huỷ, ô ở tuần sau: Hoàn tác trả dấu, trạng thái huỷ, tuần, MỌI bảng y như trước', thu(() => {
    for (const [ten, dung, dau] of [
      ['bỏ vắng', (aid: number, k: string) => vangT(aid, k), 'boVang'],
      ['bỏ huỷ', (aid: number, k: string) => conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled' WHERE attempt_id = ? AND skill = ?`).run(aid, k), 'boHuy'],
      ['dời tuần', (aid: number, k: string) => conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = ?').run(pid(addDays(WS, 7)), aid, k), 'tuan'],
    ] as [string, (aid: number, k: string) => void, string][]) for (const score of [36, 6]) {
      conn.exec('SAVEPOINT v'); const aid = luotThuong(), m = monCua(aid); m.slice(1).forEach((k) => luuT(aid, k, 36)); dung(aid, m[0]); xoaNho();
      const r = vong(`${ten}, ${score}/40`, () => luuT(aid, m[0], score)); assert(r.tuDong?.[dau], `${ten}: dựng hỏng ${json(r.tuDong)}`); conn.exec('ROLLBACK TO v');
    }
  }));
  check('83a-1c · Final: sửa điểm đổi bổ trợ (Case, PA, Mini Test) rồi Hoàn tác, MỌI bảng y như trước; kể cả khi đã chốt Cuối khoá', thu(() => {
    const ids = all(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} JOIN classes c ON c.id = a.class_id AND c.is_fast_track = 0 AND c.status = 'active' WHERE a.kind = 'final' AND a.status != 'cancelled' ORDER BY a.class_id = ? DESC, a.id`, LOP).map((x) => x.id as number);
    let so = 0;
    for (const id of ids.slice(0, 6)) { conn.exec('SAVEPOINT f'); sach(id); const m = monCua(id); m.forEach((k) => luuT(id, k, 30)); vong(`Final ${id}, xuống trượt`, () => luuT(id, m[0], 10)); luuT(id, m[0], 10); vong(`Final ${id}, lên đạt`, () => luuT(id, m[0], 38)); so += 1; conn.exec('ROLLBACK TO f'); }
    assert(so, 'dựng: không có lượt Final');
    const x = dungCk(), fin = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND class_id = ? AND kind = 'final' ORDER BY id DESC LIMIT 1`, x.sid, LOP).id as number; sach(fin);
    const m = monCua(fin); m.forEach((k) => luuT(fin, k, 20)); chot(x, x.A, TODAY); vong('đã chuyển lớp, sửa điểm Final', () => luuT(fin, m[0], 4));
  }));
  check('83a-1d · người khác đã làm tiếp: Case có người viết thì giữ và nêu tên, điểm môn khác giữ nguyên; chính ô đó đã đổi tiếp thì báo, không đè; người khác không hoàn tác hộ được', thu(() => {
    const aid = luotThuong(), m = monCua(aid); m.forEach((k) => luuT(aid, k, 36));
    const r = luuT(aid, m[0], 8), ca = caseMo(aid)[0].id as number;
    conn.exec('SAVEPOINT a'); lam(() => casesMod.suaCase(P.admin, ca, { summary: 'Yếu phần nghe số', nhom: [X.issuesForTopic(one('SELECT topic FROM sos_cases WHERE id = ?', ca).topic).find((i: any) => !X.laKhac(i.code)).code] })); const kq = hoanTac(r.dao);
    bang([diemO(aid, m[0]).raw_score, kq.giuCase?.length, one('SELECT status != \'done\' mo FROM sos_cases WHERE id = ?', ca)?.mo], [36, 1, 1], 'giữ Case'); conn.exec('ROLLBACK TO a'); xoaNho();
    conn.exec('SAVEPOINT b'); luuT(aid, m[1], 30, P.admin); hoanTac(r.dao); bang([diemO(aid, m[0]).raw_score, diemO(aid, m[1]).raw_score, caseMo(aid).length], [36, 30, 0], 'môn khác giữ'); conn.exec('ROLLBACK TO b'); xoaNho();
    conn.exec('SAVEPOINT c'); lam(() => regular.saveRegularScore(P.admin, aid, m[0], { score: 12, total: 40 }, TODAY)); const e = loi(() => ht.hoanTacSuaDiem(HEAD, r.dao)); bang([e?.status, diemO(aid, m[0]).raw_score], [409, 12], 'ô đã đổi tiếp'); conn.exec('ROLLBACK TO c'); xoaNho();
    bang(loi(() => ht.hoanTacSuaDiem(P.admin, r.dao))?.status, 403, 'người khác');
  }));

  // ---------------------------------------------------------------- 5 · Quá hạn chấm
  await checkAsync('83a-5 · Quá hạn chấm: phần của mình hết, GV khác còn bài thì Hạn không tô đỏ; mình còn nợ, hoặc Head xem, thì vẫn đỏ', async () => {
    const g = await moDomGia(`export { KhoiNo } from './modules/test/lichTest/KhoiNo.tsx';`, { api: () => null });
    const d = (key: string, phan: any) => ({ key, classId: 1, classCode: key, mode: 'ielts_band', chuongTrinh: 'FT', kind: 'mock', attemptNo: 3, dotLabel: 'MT3', periodId: 1, weekStart: '2026-12-14', kyNang: ['listening'], kyNangLabel: 'L', conBai: 2, soHv: 2, attemptIds: [1], tong: 4, daCham: 2, han: '2026-12-23', quaHan: true, luiLich: null,
      cuaToi: true, duocCham: true, coDayLop: true, hrefDayDu: '/', gvNo: ['GV B'], gvMon: { 'GV B': ['R'] }, phan, luoi: [], soDong: 1, luot: [] });
    const khac = { kyNang: ['R'], con: 2, quaHanNgay: 9 };
    await g.ve('KhoiNo', { no: [d('XONG', { toi: { kyNang: ['L'], con: 0 }, khac }), d('KHONG DAY', { toi: null, khac }), d('CON', { toi: { kyNang: ['L'], con: 1 }, khac }), d('HEAD', null)], mo: true, onMo() {}, dongMo: null, onMoDong() {}, hep: false, homNay: '2026-12-30', onDaLuu() {}, knUrl: null, chuaLuu: {}, baoChuaLuu() {}, sang: null });
    const DO = 'text-late', o = (k: string) => g.go1(`[data-lt="no:${k}"]`).querySelectorAll('span').find((x: any) => /23\/12/.test(x.textContent) && /tabular-nums/.test(x.getAttribute('class') ?? ''))!;
    bang(['XONG', 'KHONG DAY', 'CON', 'HEAD'].map((k) => [k, o(k).getAttribute('class').includes(DO)]), [['XONG', false], ['KHONG DAY', false], ['CON', true], ['HEAD', true]], 'tô đỏ'); await g.het();
  });

  // ---------------------------------------------------------------- 6 · Lớp chưa có HV
  await checkAsync('83a-6 · lớp chưa có HV (Fast Track và lớp thường): bảng trống có nút "+ Học viên", bấm là mở hộp thêm HV; người không có quyền thêm thì không có nút', async () => {
    const g = await moDomGia(`export { BangHoSoLop } from './modules/classes/BangHoSoLop.tsx'; export { BangDiemLopThuong } from './modules/classes/BangDiemLopThuong.tsx';`, { api: (_m, u) => (/\/cases/.test(u) ? { rows: [] } : /viec-theo-em/.test(u) ? { viec: [], soQuaHanLop: 0 } : []) });
    for (const ten of ['BangHoSoLop', 'BangDiemLopThuong']) for (const quyen of [true, false]) {
      let bam = 0; await g.ve(ten, { classId: 1, maLop: 'LỚP MẪU', quyen: {}, onDoi() {}, dai: null, nhanChuyen: new Map(), sapChuyen: null, ...(quyen ? { onThemHocVien: () => { bam += 1; } } : {}) }); await g.yen(20);
      assert(/Lớp chưa có học viên/.test(g.doc.body.textContent), `${ten}: không thấy bảng trống`);
      const nut = g.doc.body.querySelectorAll('button').find((x: any) => x.textContent.trim() === '+ Học viên'); bang(!!nut, quyen, `${ten}: nút`); if (nut) { await g.phat(nut, 'click'); bang(bam, 1, `${ten}: bấm`); }
    }
    await g.het();
  });

  // ---------------------------------------------------------------- 8 · Tên môn Foundation
  await checkAsync('83a-8 · Chuyển lớp, khối Case đổi GV: HV lớp Foundation ghi Grammar + Vocabulary, Pronunciation; lớp khác ghi như cũ', async () => {
    const ca = (ma: string, k: string) => { const r = one(`SELECT sc.id, sc.student_id sid FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = ? WHERE sc.owner_user_id IS NOT NULL AND sc.status != 'done' AND sc.tam = 0 ORDER BY sc.id LIMIT 1`, ma);
      conn.exec('BEGIN IMMEDIATE'); try { conn.prepare('UPDATE sos_cases SET topic = ?, category = ? WHERE id = ?').run(k, k, r.id); for (const d of all(`SELECT id FROM classes WHERE status = 'active' AND code != ? ORDER BY is_fast_track, id`, ma)) { let ds: any[] = []; try { ds = lam(() => lt.xemChuyenLop(P.admin, r.sid, d.id)).caseDoiGv; } catch { /* lớp không chuyển tới được */ } if (ds.length) return ds; }
        throw new Error(`dựng: ${ma} không có Case đổi GV`); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
    const g = await moDomGia(`export { KhoiCaseDoi } from './modules/students/ChuyenLopPanel.tsx';`, { api: () => null });
    const chu = async (ds: any[]) => { await g.ve('KhoiCaseDoi', { ds }); return g.doc.body.querySelectorAll('.cl-case b').map((x: any) => x.textContent)[0]; };
    bang([await chu(ca('MB FOU 12', 'writing')), await chu(ca('MB FOU 12', 'speaking')), await chu(ca('HD BE 21', 'writing'))], ['Grammar + Vocabulary', 'Pronunciation', 'Writing'], 'tên môn'); await g.het();
  });

  // ---------------------------------------------------------------- 9 · Trang Test: một lớp một lưới (N602 ②)
  const MUON = { chuongTrinh: 'FT', kyNang: ['listening'], kyNangLabel: 'L', quaHan: true, hrefDayDu: '/', gvMon: {}, phan: null };
  const dongNo = (classId: number, them: any = {}) => ({ ...MUON, key: `${classId}:mock:1:40`, classId, classCode: `LOP ${classId}`, mode: 'ielts_band', kind: 'mock', attemptNo: 1, dotLabel: 'MT1', periodId: 40, weekStart: '2026-12-14', conBai: 2, soHv: 2, attemptIds: [1, 2], tong: 4, daCham: 2,
    han: '2026-12-23', luiLich: null, cuaToi: true, duocCham: true, coDayLop: true, gvNo: ['GV B'], ...them });
  const hangTuan = (classId: number, them: any = {}) => ({ ...MUON, key: String(classId), classId, classCode: `LOP ${classId}`, mode: 'ielts_band', branchName: 'CN', boMon: ['listening'], kind: null, dotLabel: 'MT1', kyNangTuan: ['listening'], soHv: 4, luot: [{ dot: 'MT1', soHv: 4, ids: [1, 2, 3, 4] }],
    tong: 4, daCham: 2, conBai: 2, conBaiCuaToi: 0, tongCuaToi: 0, han: '2026-12-23', nhan: { loai: 'qua-han', chu: '' }, moSan: true, choDuyetDoi: 0, periodId: 40, weekStart: '2026-12-14', dong: [], ...them });
  check('83a-9a · bài tuần của lớp nằm hết trong Quá hạn chấm thì coi là một chỗ; còn bài khác, tuần khác, hoặc mới nằm một phần thì không', () => {
    const o = (l: any, no: any[]) => X.namHetTrongQuaHan(hangTuan(1, l), no);
    const thuong = { mode: 'ratio', kind: 'checkpoint:2' }, cp = (n: number) => dongNo(1, { mode: 'ratio', kind: 'checkpoint', attemptNo: n });
    bang([o({}, [dongNo(1)]), o({ conBai: 4 }, [dongNo(1), dongNo(1, { kind: 'mock', attemptNo: 2 })]), o(thuong, [cp(2)]), o({ kind: 'mt0' }, [dongNo(1, { kind: 'mt0', attemptNo: 0 })])], [true, true, true, true], 'nằm hết');
    bang([o({ conBai: 3 }, [dongNo(1)]), o({}, [dongNo(1, { periodId: 39 })]), o({}, [dongNo(2)]), o(thuong, [cp(1)]), o({}, [dongNo(1, { kind: 'mt0' })]), o({ conBai: 0 }, []), o({ conBai: 1 }, [dongNo(1)])], [false, false, false, false, false, false, false], 'còn bài ở tuần');
  });
  await checkAsync('83a-9b · bấm hàng tuần của lớp đang ở Quá hạn chấm: mở lưới ở Quá hạn chấm, không mở lưới thứ hai; lớp còn bài khác thì vẫn mở ở tuần', async () => {
    const luoi: string[] = [];
    const du = { scopeEmpty: false, tuan: { id: 40, weekStart: '2026-12-14', weekEnd: '2026-12-20' }, laTuanNay: false, phamVi: 'tat-ca', coPhamViRong: false, coPhanCong: false, lopDangLoc: null, no: [dongNo(1), dongNo(2)], lop: [hangTuan(1), hangTuan(2, { conBai: 3 }), hangTuan(3)],
      sEx: [], nhacLichSu: [], tvv: null, coThieuDiem: false, lopCuCua: [], chuaXepCp: [], chamTuanNay: null };
    const g = await moDomGia(`export { LichTestTab } from './modules/test/LichTestTab.tsx';`, { api: (_m, u) => {
      if (/^\/cham\/lich-test/.test(u)) return du;
      if (/^\/classes\/\d+\/cham/.test(u)) { luoi.push(u); return { ma: 500, than: { error: 'x' } }; }
      return []; } });
    const mo = () => g.doc.body.querySelectorAll('tbody[data-lt]').filter((x: any) => x.querySelector('.lt-luoi')).map((x: any) => x.getAttribute('data-lt'));
    const bam = async (k: string) => { await g.phat(g.go1(`[data-lt="${k}"]`).querySelector('tr'), 'click'); await g.yen(20); };
    await g.ve('LichTestTab'); await g.yen(40);
    bang(mo(), ['40:2'], 'tự mở: lớp đầu còn bài ngoài Quá hạn chấm');
    await bam('40:1'); bang(mo(), ['no:lop:1', '40:2'], 'bấm lớp 1 ở tuần'); assert(g.go1('[data-lt="no:lop:1"]').getAttribute('class')?.includes('lt-sang'), 'không nhảy tới hàng Quá hạn chấm');
    await bam('40:1'); bang(mo(), ['no:lop:1', '40:2'], 'bấm lần nữa vẫn một lưới');
    await bam('40:3'); bang(mo(), ['no:lop:1', '40:2', '40:3'], 'lớp không quá hạn mở ở tuần');
    await bam('40:2'); await bam('40:2'); bang(mo(), ['no:lop:1', '40:2', '40:3'], 'lớp còn bài khác: đóng, mở lại ở tuần');
    await g.het();
  });
}

/** Nạp hàm thuần của web (không vẽ). */
async function moXuat(nguon: string): Promise<any> {
  const { build } = await import('esbuild' as string), goc = process.cwd().replace(/\\/g, '/');
  const ra = await build({ stdin: { resolveDir: `${goc}/web/src`, loader: 'ts', contents: nguon }, bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', define: { 'import.meta.env': '{}' }, alias: { '@shared': `${goc}/shared` },
    loader: { '.css': 'empty', '.woff2': 'empty', '.svg': 'empty', '.png': 'empty', '.ttf': 'empty' }, banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr('file:///${goc}/package.json');` } });
  return import(`data:text/javascript;base64,${Buffer.from(ra.outputFiles[0].text).toString('base64')}`);
}
