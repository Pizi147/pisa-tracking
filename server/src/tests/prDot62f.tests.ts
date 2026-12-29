/**
 * PHÉP KIỂM Đợt 62f (N540, chủ SP 29/12): rời lớp thường giữa chừng — hạn bàn giao theo tuần chuyển, bài chưa tới của lớp cũ bỏ đi, phiếu bàn giao
 * cùng quyền ở mọi cửa. Mọi ca chạy trong giao dịch cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot62fTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const sch: any = await import('../classes/schedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  console.log('\nĐỢT 62f · Rời lớp thường giữa chừng, bàn giao (N540)');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  const T2 = d.mondayOfDate(TODAY) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`, MB).map((r) => loadPrincipal(r.user_id));
  let seq = 0;
  const lop = (kind: string, tuanHienTai: number, ft = false) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
    return intake.createClass(P.admin, { code: `MB-D62F${seq}`, branchId: MB, kind, isFastTrack: ft, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const gan = (l: number, u: number, skill: string | null, core: boolean) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(u, l, skill, core ? 1 : 0, new Date().toISOString());
  const em = (l: number, ma = 'BE') => {
    seq += 1;
    const now = new Date().toISOString(), vao = addDays(TODAY, -21);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D62F${seq}`, `Hoc vien D62F${seq}`, `hoc vien d62f${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, l, vao, now);
    const cyc = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, ?, 5.5, ?, 'active', ?)`).run(sid, ma, vao, now).lastInsertRowid);
    return { sid, cyc };
  };
  const ra = (nguon: number, dongs: { sid: number; dich: number; tuan: string; huong?: string }[], boiCanh = 'cuoi-khoa') => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh, tuanChung: null, dongs: dongs.map((x) => ({ studentId: x.sid, huong: x.huong ?? 'fast_track', toClassId: x.dich, tuan: x.tuan, mucTieu: 5.5, lyDo: 'Đủ trình độ' })) });
    assert(r.ok.length === dongs.length, JSON.stringify(r.failed)); xoaNho();
  };
  const lenhCua = (sid: number) => get('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);

  // ------------------------------------------------------------------ ý 1 · hạn
  check('62f-1a · hanBanGiaoLenh: "Từ tuần" → Chủ nhật trước tuần vào, "Ngay hôm nay" → Chủ nhật tuần đó; tuần Final trước / cùng / sau không đổi gì (sáu ca)', () => {
    const vao = addDays(T2, 14);
    for (const tuanFinal of [addDays(T2, -7), T2, vao, addDays(vao, 42)]) {
      const o = { nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal, ngay: TODAY };   // tham số cũ: có gửi cũng không còn nghĩa
      bang([d.hanBanGiaoLenh({ ...o, tuanVao: vao }), d.hanBanGiaoLenh({ ...o, tuanVao: TODAY })].map((h) => [h.gvcn, h.gvbm]),
        [[addDays(vao, -1), addDays(vao, -1)], [d.hanChuNhat(TODAY), d.hanChuNhat(TODAY)]], `Final ${tuanFinal}`);
    }
  });
  check('62f-1b · lệnh thật ở lớp thường còn 7 tuần mới Final: hạn lưu theo tuần chuyển; dời Final của lớp không đổi hạn, kể cả hạn người đã đặt sớm hơn', thu(() => {
    const nguon = lop('BE', 3), dich = lop('FT', 1, true), [a, b, c] = [em(nguon), em(nguon), em(nguon)], vao = addDays(T2, 14);
    gan(nguon, GV[0].userId, null, true); xoaNho();
    ra(nguon, [{ sid: a.sid, dich, tuan: vao }, { sid: b.sid, dich, tuan: TODAY }, { sid: c.sid, dich, tuan: vao }]);
    const han = () => { xoaNho(); return [a, b, c].map((x) => lenhCua(x.sid).han_gvcn); };
    bang(han(), [addDays(vao, -1), d.hanChuNhat(TODAY), addDays(vao, -1)], 'hạn lưu');
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, 5), addDays(T2, 5), lenhCua(c.sid).id);
    const cu = sch.classProgress(nguon).finalWeekStart;
    sch.setClassProgress(P.mbManager, nguon, { finalWeek: 8 });
    assert(sch.classProgress(nguon).finalWeekStart !== cu, 'Final chưa dời');
    bang(han(), [addDays(vao, -1), d.hanChuNhat(TODAY), addDays(T2, 5)], 'sau khi dời Final');
  }));

  // ------------------------------------------------------------------ ý 3 · bài còn lại của lớp cũ
  const MIG: any = await import('../migrate/prDot62f.ts');
  const hoanTac: any = await import('../classes/hoanTacChuyenNgay.ts');
  const cho: any = await import('../fasttrack/conOCho.ts');
  const luat: any = await import('../classes/luatLoTrinh.ts');
  const deu = (n: number) => addDays(T2, 7 * n);
  const kyCua = (tuan: string) => week.ensurePeriod(tuan).id as number;
  /** Bài của khoá đang học ở lớp `l`, tuần `tuan` (null = chưa xếp); `cu` = tuần đã tới rồi mới dời ra `tuan` (thi bù). */
  const bai = (e: { sid: number; cyc: number }, l: number, kind: string, tuan: string | null, o: { cu?: string; dieu?: string; diem?: boolean; huyTay?: boolean } = {}) => {
    seq += 1;
    const now = new Date().toISOString(), ky = tuan && kyCua(tuan);
    const id = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, planned_period_id, plan_source, created_at) VALUES (?,?,?,?,?,'planned',?,'auto',?)`)
      .run(e.cyc, e.sid, 700 + seq, kind, l, ky, now).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) conn.prepare(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, plan_source, created_at) VALUES (?,?,1,?,?,'auto',?)`)
      .run(id, k, o.huyTay ? 'cancelled' : 'scheduled', ky, now);
    if (o.cu) conn.prepare(`INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, created_at) VALUES (?, 'moved', 'planned_period', (SELECT code FROM report_periods WHERE id = ?), 'x', 'Dời', ?)`)
      .run(id, kyCua(o.cu), `${o.dieu ?? TODAY}T03:00:00.000Z`);
    if (o.diem) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, entered_at) VALUES (?, 'listening', 12, ?)`).run(id, now);
    cho.capNhatConOCho([id]); xoaNho();
    return id;
  };
  const tt = (ids: number[]) => ids.map((id) => { const r = get('SELECT status, class_id, cancel_reason FROM assessment_attempts WHERE id = ?', id); return r.status === 'cancelled' ? `huỷ:${r.cancel_reason}` : `giữ:${r.class_id}`; });
  const boBai = (nguon: number) => { const e = em(nguon); return { ...e, ids: [
    bai(e, nguon, 'progress', deu(-1)),                                                   // tuần trước, chờ điểm
    bai(e, nguon, 'checkpoint', deu(0)),                                                  // đúng tuần chuyển
    bai(e, nguon, 'progress', deu(3)), bai(e, nguon, 'final', deu(8)), bai(e, nguon, 'checkpoint', null),   // chưa tới · chưa xếp
    bai(e, nguon, 'final', deu(4), { diem: true }),                                       // có điểm
    bai(e, nguon, 'progress', deu(2), { cu: deu(-1) }),                                   // thi bù: đã tới tuần rồi mới dời
    bai(e, nguon, 'progress', deu(5), { cu: deu(-1), dieu: addDays(deu(-1), -10) }),      // dời trước khi tới tuần
    bai(e, nguon, 'final', deu(6), { huyTay: true }),                                     // GV đã huỷ tay hết ô
  ] }; };
  const HUY = 'huỷ:Chuyển lớp';
  const lopHv = (sid: number) => get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.c;

  check('62f-3a · Lên FT "Ngay hôm nay" từ lớp thường: bài chưa tới huỷ (kể cả chưa xếp tuần, ô đã huỷ tay); bài tuần trước, có điểm, thi bù ở lại lớp cũ; bài của tuần chuyển huỷ khi chuyển đúng thứ Hai', thu(() => {
    const nguon = lop('BE', 4), dich = lop('FT', 1, true), x = boBai(nguon);
    gan(nguon, GV[0].userId, null, true); xoaNho();
    ra(nguon, [{ sid: x.sid, dich, tuan: TODAY }]);
    const giu = `giữ:${nguon}`;
    bang(tt(x.ids), [giu, T2 >= TODAY ? HUY : giu, HUY, HUY, HUY, giu, giu, HUY, HUY], 'bài');
    assert(lopHv(x.sid) === dich, 'chưa sang lớp mới');
    bang(all(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'cancelled'`, x.ids[2]).map((r) => r.reason), ['Chuyển lớp'], 'nhật ký lịch');
    bang(get(`SELECT COUNT(*) n FROM nghia_vu WHERE khoa GLOB 'bai:' || ? || ':*' AND khong_tinh IS NULL`, x.ids[2]).n, 0, 'sổ nghĩa vụ còn tính');
  }));

  check('62f-3b · chuyển giữa tuần (thứ Tư): bài của chính tuần đó ở lại lớp cũ; các hướng Lên lớp, Học lại cũng huỷ bài chưa tới', thu(() => {
    const nguon = lop('BE', 4), be = lop('ELE', 1), hl = lop('BE', 1), ft = lop('FT', 1, true);
    for (const [huong, dich] of [['fast_track', ft], ['len_lop', be], ['hoc_lai', hl]] as const) {
      const x = boBai(nguon), giu = `giữ:${nguon}`;
      luat.apDungMotDong(P.admin, { sid: x.sid, toClassId: dich, boiCanh: 'cuoi-khoa', huong, ngay: addDays(T2, 2), lyDo: 'thử', nhieu: false, mucTieu: 5.5 }); xoaNho();
      bang(tt(x.ids), [giu, giu, HUY, HUY, HUY, giu, giu, HUY, HUY], huong);
    }
  }));

  check('62f-3c · đường cả lớp (`apDungCaLop`) và lệnh "Từ tuần" chạy sau: cùng kết quả; bài lộ trình mới của lớp đích không bị huỷ', thu(() => {
    const nguon = lop('BE', 4), ele = lop('ELE', 1), ft = lop('FT', 1, true), [a, b, c] = [boBai(nguon), boBai(nguon), boBai(nguon)], giu = `giữ:${nguon}`;
    const dongLop = (dich: number, ftd: boolean, sid: number, huong: string) => { const r = get('SELECT * FROM classes WHERE id = ?', dich); return { sid, huong, toClassId: dich, mucTieu: ftd ? 5.5 : null, thangThi: null,
      toClass: { id: dich, code: r.code, branchId: r.branch_id, ma: r.programme_code, ft: ftd, route: r.route } }; };
    luat.apDungCaLop(P.admin, { fromClass: get('SELECT id, code FROM classes WHERE id = ?', nguon), ngay: addDays(T2, 2), dongs: [dongLop(ele, false, a.sid, 'len_lop'), dongLop(ft, true, b.sid, 'fast_track')] }); xoaNho();
    for (const x of [a, b]) bang(tt(x.ids), [giu, giu, HUY, HUY, HUY, giu, giu, HUY, HUY], 'cả lớp');
    assert(get(`SELECT COUNT(*) n FROM assessment_attempts WHERE student_id = ? AND class_id = ? AND status = 'planned'`, a.sid, ele).n >= 1, 'lớp mới không có bài');
    /* Lệnh "Từ tuần" chạy ngày vào lớp. */
    ra(nguon, [{ sid: c.sid, dich: ft, tuan: deu(2) }]);
    bang(tt(c.ids).filter((s) => s === HUY), [], 'lệnh chưa chạy thì chưa huỷ');
    lenh.thiHanhLenhDenHan(deu(2)); xoaNho();
    assert(lopHv(c.sid) === ft, 'lệnh chưa chạy');
    bang(tt(c.ids), [giu, giu, HUY, HUY, HUY, giu, giu, HUY, HUY], 'từ tuần');
  }));

  check('62f-3d · Hoàn tác "Ngay hôm nay", một HV và cả lớp: bài, ô, nhật ký lịch, lệnh về đúng từng dòng như trước', thu(() => {
    const nguon = lop('BE', 4), ft = lop('FT', 1, true), a = boBai(nguon), b = boBai(nguon), c = boBai(nguon);
    gan(nguon, GV[0].userId, null, true); xoaNho();
    const anh = (sids: number[]) => { const j = JSON.stringify(sids), em1 = 'IN (SELECT value FROM json_each(?))'; return JSON.stringify([
      all(`SELECT * FROM assessment_attempts WHERE student_id ${em1} ORDER BY id`, j), all(`SELECT k.* FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.student_id ${em1} ORDER BY k.rowid`, j),
      all(`SELECT h.* FROM attempt_schedule_history h JOIN assessment_attempts a ON a.id = h.attempt_id WHERE a.student_id ${em1} ORDER BY h.id`, j), all(`SELECT * FROM learning_cycles WHERE student_id ${em1} ORDER BY id`, j),
      all(`SELECT * FROM lenh_chuyen_lop WHERE student_id ${em1} ORDER BY id`, j)]); };
    const dong = (sid: number) => ({ studentId: sid, huong: 'fast_track', toClassId: ft, tuan: TODAY, mucTieu: 5.5, lyDo: 'Đủ trình độ' });
    const t1 = anh([a.sid]);
    const r = hoanTac.chuyenNgayCoHoanTac(P.mbManager, a.sid, [nguon, ft], () => lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'giua-khoa', tuanChung: null, dongs: [dong(a.sid)] }), (x: any) => x.daChuyen.includes(a.sid)); xoaNho();
    bang(tt(a.ids).filter((x) => x === HUY).length >= 5, true, 'một HV: có huỷ');
    hoanTac.hoanTacChuyenNgay(P.mbManager, a.sid, r.dao); xoaNho();
    bang(anh([a.sid]) === t1, true, 'một HV: về như trước');
    const t2 = anh([b.sid, c.sid]);
    const kq = hoanTac.chotCaLop(P.mbManager, nguon, { tuanChung: null, dongs: [dong(b.sid), dong(c.sid)] }); xoaNho();
    bang(tt(b.ids).filter((x) => x === HUY).length >= 5, true, 'cả lớp: có huỷ');
    hoanTac.hoanTacChuyenNgay(P.mbManager, nguon, kq.dao, 'classes'); xoaNho();
    bang(anh([b.sid, c.sid]) === t2, true, 'cả lớp: về như trước');
  }));

  // ------------------------------------------------------------------ ý 5 · "bài chưa làm" ở phiếu bàn giao
  check('62f-5 · Việc còn dở của phiếu: chỉ bài của lớp nguồn đã tới tuần còn chờ điểm; MT của lộ trình FT mới, bài tuần sau không tính; hết chờ thì "Không có"', thu(() => {
    const nguon = lop('BE', 4), ft = lop('FT', 1, true), [a, b] = [boBai(nguon), em(nguon)];
    gan(nguon, GV[0].userId, null, true); xoaNho();
    bai(b, nguon, 'final', deu(8));
    ra(nguon, [{ sid: a.sid, dich: ft, tuan: deu(2) }, { sid: b.sid, dich: ft, tuan: deu(2) }]);
    const do1 = () => { xoaNho(); return [a, b].map((x) => bg.phieuBanGiao(P.mbManager, { lenhId: lenhCua(x.sid).id }).ds[0].tuDien.viecConDo); };
    bang(do1(), ['2 bài chờ điểm', 'Không có'], 'trước khi chuyển: tuần trước + tuần này');
    lenh.thiHanhLenhDenHan(deu(2));
    assert(get(`SELECT COUNT(*) n FROM assessment_attempts WHERE student_id = ? AND class_id = ? AND status = 'planned'`, b.sid, ft).n > 0, 'FT chưa xếp MT');
    bang(do1(), ['2 bài chờ điểm', 'Không có'], 'sau khi sang FT');
  }));

  // ------------------------------------------------------------------ ý 4 · hệ quả ở lớp cũ
  const { noDiemKemTuan } = await import('../worklist/scoreDebt.ts');
  const chuyen: any = await import('../classes/transition.ts'), ketThuc: any = await import('../classes/xoaKetThucLop.ts');
  check('62f-4 · HV đã rời: qua tuần Final lớp cũ không còn chờ điểm bài đã huỷ (chỉ bài đã tới tuần lúc rời), Cuối khoá không tính HV, lớp hết HV vẫn tự kết thúc', thu(() => {
    const nguon = lop('BE', 4), ft = lop('FT', 1, true), a = em(nguon), b = em(nguon), sau = deu(30);
    gan(nguon, GV[0].userId, null, true); xoaNho();
    const cho1 = bai(a, nguon, 'progress', deu(-1)), xa = [bai(a, nguon, 'final', deu(6)), bai(b, nguon, 'final', deu(6))];
    const cham = () => [cho1, ...xa].map((id) => { xoaNho(); return noDiemKemTuan(P.admin, id === cho1 ? TODAY : addDays(deu(6), 8), [nguon]).some((c: any) => c.attemptId === id); });
    bang(cham(), [true, true, true], 'trước khi rời: qua tuần Final thì GV còn chờ điểm cả ba bài');
    ra(nguon, [{ sid: a.sid, dich: ft, tuan: TODAY }, { sid: b.sid, dich: ft, tuan: TODAY }]);
    bang(tt([cho1, ...xa]), [`giữ:${nguon}`, HUY, HUY], 'bài');
    bang(cham(), [true, false, false], 'sau khi rời: chỉ bài đã tới tuần lúc rời');
    xoaNho(); const ck = chuyen.transitionPlan(P.admin, nguon);
    bang((ck.daChuyen ?? []).map((x: any) => x.id).sort(), [a.sid, b.sid].sort(), 'Cuối khoá: đã chuyển');
    assert(!JSON.stringify({ ...ck, daChuyen: null }).includes(`"id":${b.sid},`), 'Cuối khoá còn tính HV đã chuyển');
    /* Còn giữ lớp mở: bài đã tới tuần và MT0 (`noiMt0VaoFt` để MT0 ở lớp cũ cho GV cũ chấm) — không còn Progress, Final chưa tới. */
    bang(all(`SELECT kind FROM assessment_attempts WHERE class_id = ? AND status = 'planned' ORDER BY id`, nguon).map((r) => r.kind), ['progress', 'mt0', 'mt0'], 'bài còn chờ ở lớp cũ');
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE class_id = ? AND status = 'planned'`).run(nguon); xoaNho();
    conn.prepare(`INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES ('bc_ph_viec_gv_tu', ?, ?)`).run(addDays(TODAY, 1), TODAY); xoaNho();   // chỉ xét đợt sau ngày rời: không đợt nào đòi HV đã đi
    assert(ketThuc.dongLopTrong(sau).includes(nguon), 'lớp hết HV không tự kết thúc');
  }));

  // ------------------------------------------------------------------ ý 6, 7 · quyền theo người, sửa hạn, bỏ phiếu của một HV
  const giaoViec: any = await import('../worklist/giaoViec.ts'), { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  const xoa: any = await import('../classes/xoaBanGiao.ts'), tc: any = await import('../worklist/tuyenChinh.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'qua'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } finally { xoaNho(); } };
  /** N261: một lớp nguồn, hai HV đi HAI lớp khác nhau, cùng tuần. GVCN nguồn GV0, GVBM Listening GV1, GVCN hai lớp đích GV2, GV3. */
  const haiLop = () => {
    const nguon = lop('BE', 4), d1 = lop('FT', 1, true), d2 = lop('FT', 1, true), a = em(nguon), b = em(nguon);
    gan(nguon, GV[0].userId, null, true); gan(nguon, GV[1].userId, 'listening', false); gan(d1, GV[2].userId, null, true); gan(d2, GV[3].userId, null, true); xoaNho();
    ra(nguon, [{ sid: a.sid, dich: d1, tuan: TODAY }, { sid: b.sid, dich: d2, tuan: TODAY }]);
    return { nguon, d1, d2, a, b, la: lenhCua(a.sid).id as number, lb: lenhCua(b.sid).id as number };
  };
  const mo = (p: any, f: object) => { xoaNho(); return bg.phieuBanGiao(p, f); };
  const viec = (x: { nguon: number }) => { xoaNho(); return bg.viecBanGiao(null, null, x.nguon).map((v: any) => [v.loai, v.n, v.han, v.tenHv.length]); };

  check('62f-6 · mở từ lớp đích, lớp nguồn, hồ sơ HV: cùng một quyền theo người; người chỉ thuộc lớp đích không có quyền nào, máy chủ chặn ghi', thu(() => {
    const x = haiLop();
    for (const [ten, p, viet, sua] of [['Quản trị', P.admin, true, true], ['Head', P.mbManager, true, true], ['GVCN cũ', GV[0], true, false], ['GVCN lớp đích', GV[2], false, false]] as const) {
      const cua = [mo(p, { lopNguonId: x.nguon, dich: x.d1 }), mo(p, { lenhId: x.la }), ...(viet ? [mo(p, { lopNguonId: x.nguon })] : [])].map((d) => [d.nguoiXem.xacNhan, d.nguoiXem.suaPhieu, d.nguoiXem.monGhi.length > 0]);
      for (const c of cua) bang(c, [viet, sua, viet], ten);
      bang(maLoi(() => { conn.exec('SAVEPOINT thu'); try { bg.luuNhapNhanXet(p, x.la, `Nháp của ${ten}`); } finally { conn.exec('ROLLBACK TO thu'); conn.exec('RELEASE thu'); } }), viet ? 'qua' : 403, `${ten}: viết`);
    }
  }));
  check('62f-7a · sửa hạn một HV (N261): đúng HV đó đổi cả GVCN và GVBM, HV kia giữ; 409 khi hạn đã đổi; về mặc định; Hoàn tác = hạn cũ; GVCN cũ, GV lớp đích, Head chi nhánh khác 403; có lịch sử, nhật ký', thu(() => {
    const x = haiLop(), goc = d.hanChuNhat(TODAY), moi = addDays(TODAY, 2), hai = () => { xoaNho(); return [x.la, x.lb].map((id) => { const l = get('SELECT han_gvcn c, han_gvbm b FROM lenh_chuyen_lop WHERE id = ?', id); return [l.c, l.b]; }); };
    for (const [ten, p] of [['GVCN cũ', GV[0]], ['GV lớp đích', GV[2]], ['GVBM', GV[1]]] as const) bang(maLoi(() => bg.suaHanLenh(p, x.la, { han: moi, hanCu: goc })), 403, ten);
    bang(maLoi(() => bg.suaHanLenh(P.mbManager, x.la, { han: '31/12', hanCu: goc })), 400, 'ngày sai');
    xoaNho(); const c0 = soCauSql(); bg.suaHanLenh(P.mbManager, x.la, { han: moi, hanCu: goc }); const n = soCauSql() - c0; console.log(`      sửa hạn một HV: ${n} câu`);
    assert(n <= TRAN_GHI_LO.suaHanBanGiaoHv, `sửa hạn: ${n} câu > trần`);
    bang(hai(), [[moi, moi], [goc, goc]], 'đúng một HV');
    bang([mo(P.admin, { lenhId: x.la }).ds[0].hanGvcn, mo(P.admin, { lenhId: x.la }).ds[0].hanMacDinh], [moi, goc], 'phiếu');
    bang(viec(x).map((v: any) => v[2]), [moi, moi], 'việc GVCN, GVBM lấy hạn sớm nhất');
    bang(maLoi(() => bg.suaHanLenh(P.admin, x.la, { han: addDays(TODAY, 9), hanCu: goc })), 409, 'hạn đã đổi');
    bg.suaHanLenh(P.mbManager, x.la, { han: goc, hanCu: moi }); bang(hai(), [[goc, goc], [goc, goc]], 'Hoàn tác');
    bg.suaHanLenh(P.admin, x.la, { han: moi, hanCu: goc }); bg.suaHanLenh(P.admin, x.la, { han: null, hanCu: moi }); bang(hai(), [[goc, goc], [goc, goc]], 'về mặc định');
    bang([get(`SELECT COUNT(*) n FROM viec_han_lan WHERE loai = 'ban_giao_lenh' AND viec_id = ?`, x.la).n, get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'ban_giao.han'`).n], [4, 4], 'lịch sử');
  }));
  check('62f-7b · hạn đặt sau cùng thắng: hạn đặt tay cho cả lớp trước đó không đè hạn riêng của HV; đặt lại cả lớp sau đó thì đè', thu(() => {
    const x = haiLop(), gv: any = giaoViec, ca = addDays(TODAY, 20), rieng = addDays(TODAY, 3), sau = addDays(TODAY, 25);
    const cho1 = () => { const t0 = Date.now(); while (Date.now() - t0 < 3); };
    const han = () => [x.la, x.lb].map((id) => mo(P.admin, { lenhId: id }).ds[0].hanGvcn);
    gv.suaHan(P.mbManager, 'ban_giao', x.nguon, { han: ca, hanCu: null }); xoaNho(); bang(han(), [ca, ca], 'cả lớp'); cho1();
    bg.suaHanLenh(P.mbManager, x.la, { han: rieng, hanCu: ca }); bang(han(), [rieng, ca], 'riêng một HV'); bang(viec(x)[0][2], rieng, 'Công việc'); cho1();
    gv.suaHan(P.mbManager, 'ban_giao', x.nguon, { han: sau, hanCu: ca }); bang(han(), [sau, sau], 'đặt lại cả lớp');
  }));
  check('62f-7d · Hoàn tác sửa hạn một HV trả đúng như trước: cả hai hạn, hạn đặt tay theo môn; mấy lần sửa liền trong một lần mở; người khác vừa sửa thì 409', thu(() => {
    const x = haiLop(), gv: any = giaoViec, D = (n: number) => addDays(TODAY, n), cho1 = () => { const t0 = Date.now(); while (Date.now() - t0 < 3); };
    const km = Number(conn.prepare("INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, tao_luc) VALUES (?, 'listening', 'mo', ?)").run(x.nguon, new Date().toISOString()).lastInsertRowid);
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(D(6), D(5), x.la); xoaNho(); cho1();   // bản cũ: hai hạn khác nhau
    gv.suaHan(P.mbManager, 'ban_giao_mon', km, { han: D(10), hanCu: null }); cho1();
    const anh = () => { xoaNho(); const l = get('SELECT han_gvcn c, han_gvbm b FROM lenh_chuyen_lop WHERE id = ?', x.la);
      const mon = bg.viecBanGiao(null, null, x.nguon).filter((v: any) => v.loai === 'ban_giao_mon' || v.mon).flatMap((v: any) => v.lenhEm ?? []).filter((e: any) => e[0] === x.la).map((e: any) => e[2]);
      return [l.c, l.b, mo(P.admin, { lenhId: x.la }).ds[0].hanGvcn, mon]; };
    const goc = anh(); bang(goc, [D(6), D(5), D(6), [D(10)]], 'trước khi sửa');
    const r1 = bg.suaHanLenh(P.mbManager, x.la, { han: D(15), hanCu: D(6) }); cho1();
    bang(anh(), [D(15), D(15), D(15), [D(15)]], 'sửa riêng một HV');
    bg.suaHanLenh(P.mbManager, x.la, { han: D(6), hanCu: D(15), hoanTac: r1?.lan }); bang(anh(), goc, 'Hoàn tác');
    /* Gõ hai ngày trong một lần mở ô: Hoàn tác về lúc mở. */
    const a = bg.suaHanLenh(P.mbManager, x.la, { han: D(7), hanCu: D(6) }); cho1(); bg.suaHanLenh(P.mbManager, x.la, { han: D(8), hanCu: D(7) });
    bg.suaHanLenh(P.mbManager, x.la, { han: D(6), hanCu: D(8), hoanTac: a.lan }); bang(anh(), goc, 'Hoàn tác hai lần sửa');
    bang(maLoi(() => bg.suaHanLenh(P.mbManager, x.la, { han: D(6), hanCu: D(6), hoanTac: a.lan })), 409, 'Hoàn tác lần hai');
    const c = bg.suaHanLenh(P.mbManager, x.la, { han: D(7), hanCu: D(6) }); cho1(); bg.suaHanLenh(P.admin, x.la, { han: D(9), hanCu: D(7) });
    bang(maLoi(() => bg.suaHanLenh(P.mbManager, x.la, { han: D(6), hanCu: D(9), hoanTac: c.lan })), 409, 'người khác sửa sau'); bang(anh()[0], D(9), 'giữ hạn người sau');
    bang(maLoi(() => bg.suaHanLenh(GV[0], x.la, { han: D(6), hanCu: D(9), hoanTac: c.lan })), 403, 'GVCN cũ');
  }));
  check('62f-7e · Hoàn tác hạn CẢ LỚP, cả môn trả đúng như trước: hạn riêng của HV đặt trước đó lại thắng; đổi đi đổi lại trong một lần mở; người khác vừa sửa thì 409', thu(() => {
    const x = haiLop(), gv: any = giaoViec, D = (n: number) => addDays(TODAY, n), cho1 = () => { const t0 = Date.now(); while (Date.now() - t0 < 3); };
    const km = Number(conn.prepare("INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, tao_luc) VALUES (?, 'listening', 'mo', ?)").run(x.nguon, new Date().toISOString()).lastInsertRowid);
    const anh = () => { xoaNho(); const mon = bg.viecBanGiao(null, null, x.nguon).flatMap((v: any) => v.lenhEm ?? []).map((e: any) => [e[0], e[2]]);
      return [[x.la, x.lb].map((id) => mo(P.admin, { lenhId: id }).ds[0].hanGvcn), mon]; };
    const sua = (loai: string, id: number, han: string, hanCu: string | null, o: object = {}, p: any = P.mbManager) => { const r = gv.suaHan(p, loai, id, { han, hanCu, ...o }); xoaNho(); cho1(); return r; };
    cho1(); sua('ban_giao', x.nguon, D(20), null); sua('ban_giao_mon', km, D(21), null);
    bg.suaHanLenh(P.mbManager, x.la, { han: D(15), hanCu: D(20) }); cho1();
    const goc = anh(); bang(goc[0], [D(15), D(20)], 'trước khi sửa');
    for (const [loai, id, cu] of [['ban_giao', x.nguon, D(20)], ['ban_giao_mon', km, D(21)]] as const) {
      const r = sua(loai, id, D(25), cu); assert(JSON.stringify(anh()) !== JSON.stringify(goc), `${loai}: sửa cả lớp phải đè`);
      sua(loai, id, cu, D(25), { hoanTac: r.hanLan }); bang(anh(), goc, `${loai}: Hoàn tác`);
      const a = sua(loai, id, D(25), cu); sua(loai, id, cu, D(25)); sua(loai, id, cu, cu, { hoanTac: a.hanLan }); bang(anh(), goc, `${loai}: đổi đi đổi lại rồi Hoàn tác`);
      const c = sua(loai, id, D(25), cu); sua(loai, id, D(26), D(25), {}, P.admin);
      bang(maLoi(() => sua(loai, id, cu, D(26), { hoanTac: c.hanLan })), 409, `${loai}: người khác sửa sau`);
      sua(loai, id, D(25), D(26), { hoanTac: get('SELECT MAX(id) i FROM viec_han_lan WHERE loai = ? AND viec_id = ?', loai, id).i }, P.admin); sua(loai, id, cu, D(25), { hoanTac: c.hanLan }); bang(anh(), goc, `${loai}: gỡ lần lượt`);
    }
  }));
  check('62f-7f · "Về mặc định" không ra ngày đã qua: quyết định đổi tuần sát ngày vào thì hôm nay + 3; phiếu quá hạn chưa ai sửa thì vẫn là hạn mặc định', thu(() => {
    const x = haiLop(), dat = (id: number, han: string) => conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ?, tuan_bat_dau = ?, han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, -10), T2, han, han, id);
    dat(x.la, addDays(TODAY, 5)); dat(x.lb, addDays(T2, -1));
    const em1 = (id: number) => { const e = mo(P.admin, { lenhId: id }).ds[0]; return [e.hanGvcn, e.hanMacDinh]; };
    bang([em1(x.la), em1(x.lb)], [[addDays(TODAY, 5), addDays(TODAY, 3)], [addDays(T2, -1), addDays(T2, -1)]], 'phiếu');
    bg.suaHanLenh(P.mbManager, x.la, { han: null, hanCu: addDays(TODAY, 5) }); bang(em1(x.la), [addDays(TODAY, 3), addDays(TODAY, 3)], 'về mặc định');
  }));
  check('62f-7c · bỏ bàn giao một HV (N261): việc GVCN, GVBM của HV đó thôi, HV kia còn; dải đếm lại; Hoàn tác, Khôi phục trả đúng từng dòng; bỏ HV cuối thì hết việc; GVCN cũ, GV lớp đích 403', thu(() => {
    const x = haiLop(), dongLenh = () => JSON.stringify(all('SELECT * FROM lenh_chuyen_lop WHERE id IN (?, ?) ORDER BY id', x.la, x.lb)), truoc = dongLenh();
    bang(viec(x).map((v: any) => [v[0], v[1]]), [['gvcn', 2], ['gvbm', 2]], 'trước');
    for (const [ten, p] of [['GVCN cũ', GV[0]], ['GV lớp đích', GV[2]]] as const) bang(maLoi(() => xoa.xoaBanGiao(p, 'ban_giao_lenh', x.la)), 403, ten);
    xoaNho(); const c0 = soCauSql(), r = xoa.xoaBanGiao(P.admin, 'ban_giao_lenh', x.la), n = soCauSql() - c0; xoaNho(); console.log(`      bỏ phiếu một HV: ${n} câu`);
    assert(n <= TRAN_GHI_LO.boBanGiaoHv, `bỏ phiếu: ${n} câu > trần`);
    bang(viec(x).map((v: any) => [v[0], v[1]]), [['gvcn', 1], ['gvbm', 1]], 'sau khi bỏ');
    const px = mo(P.mbManager, { lopNguonId: x.nguon });
    bang([px.tong, px.ds.map((e: any) => e.lenhId)], [1, [x.lb]], 'phiếu của lớp');
    bang(((myWork(GV[0]) as any).items ?? []).filter((i: any) => i.group === 'ban_giao' && i.classId === x.nguon).map((i: any) => i.count), [1], 'Công việc GVCN cũ');
    khoiPhucRac(P.admin, r.thungRacId); xoaNho();
    bang(dongLenh() === truoc, true, 'Hoàn tác'); bang(viec(x).map((v: any) => v[1]), [2, 2], 'Hoàn tác: việc');
    tc.taoViecChinh('chuyen_lop', [{ khoa: x.la, tieuDe: 'Chuyển lớp', cn: MB, boi: P.mbManager.userId, moTa: null, lop: x.nguon, hv: [x.a.sid, x.b.sid] }]); xoaNho();
    const chinh = () => all(`SELECT id, progress FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?)`, x.nguon), chinh0 = chinh();
    const hai = [x.la, x.lb].map((id) => { const k = xoa.xoaBanGiao(P.mbManager, 'ban_giao_lenh', id).thungRacId; xoaNho(); return k; });
    bang(viec(x), [], 'bỏ hết'); bang(maLoi(() => xoa.xoaBanGiao(P.mbManager, 'ban_giao_lenh', x.lb)), 400, 'bỏ lần hai');
    bang(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'ban_giao_lenh.xoa'`).n, 3, 'nhật ký');
    bang(chinh().map((r) => r.progress), ['done'], 'bỏ phiếu cuối: việc chính tự xong');
    for (const k of hai.reverse()) { khoiPhucRac(P.mbManager, k); xoaNho(); }
    bang([dongLenh() === truoc, viec(x).map((v: any) => v[1]), chinh()], [true, [2, 2], chinh0], 'khôi phục cả hai: phiếu, việc, việc chính');
    assert(chinh0.length > 0, 'thiếu việc chính để thử');
  }));

  // ------------------------------------------------------------------ ý 2, 4 · dữ liệu cũ
  check('62f-2b · migrate: quyết định đổi tuần sát ngày vào lớp (ngày ra giữ ngày cũ) mà hạn tính lại đã qua thì giữ hạn đang có; hạn sinh từ tuần Final cũ mà Chủ nhật trước tuần vào đã qua thì hôm nay + 3; chạy lại không đổi', thu(() => {
    const m: any = MIG; m.suaDot62f(conn);
    const nguon = lop('BE', 3), dich = lop('FT', 1, true), a = em(nguon), b = em(nguon), c = em(nguon); gan(nguon, GV[0].userId, null, true); xoaNho();
    ra(nguon, [a, b, c].map((x) => ({ sid: x.sid, dich, tuan: addDays(T2, 14) })));
    const [la, lb, lc] = [a, b, c].map((x) => lenhCua(x.sid).id as number), con = addDays(TODAY, 3);
    /* Ra từ tuần trước, hôm qua đổi thành vào ngay: hạn đang có còn 3 ngày, tính lại từ ngày ra cũ thì là Chủ nhật tuần trước. */
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ?, tuan_bat_dau = ?, han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, -10), T2, con, con, la);
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, 48), addDays(T2, 48), lb);
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ?, tuan_bat_dau = ?, han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, -6), T2, addDays(T2, 48), addDays(T2, 48), lc);
    bang(m.suaDot62f(conn).han, [lb, lc], 'chỉ đổi hạn sinh từ tuần Final');
    const han = () => [la, lb, lc].map((i) => { const l = get('SELECT han_gvcn c, han_gvbm b FROM lenh_chuyen_lop WHERE id = ?', i); return [l.c, l.b]; });
    bang(han(), [[con, con], [addDays(T2, 13), addDays(T2, 13)], [addDays(TODAY, 3), addDays(TODAY, 3)]], 'hạn');
    bang([m.suaDot62f(conn).han, han()[2][0]], [[], addDays(TODAY, 3)], 'chạy lại');
  }));
  check('62f-2 · migrate: hạn cũ theo tuần Final → theo tuần chuyển; hạn đặt tay, phiếu vừa Mở lại, hạn đã qua thì giữ; bài sót của khoá đóng vì chuyển lớp huỷ, HV kết thúc học thì giữ; chạy lại không đổi', thu(() => {
    const m: any = MIG;
    m.suaDot62f(conn);   // dữ liệu của chuỗi trước
    const nguon = lop('BE', 3), dich = lop('FT', 1, true), vao = addDays(T2, 14), xa = addDays(T2, 48), qua = addDays(TODAY, -1);
    const h = Array.from({ length: 5 }, () => em(nguon)); gan(nguon, GV[0].userId, null, true); xoaNho();
    ra(nguon, h.map((x) => ({ sid: x.sid, dich, tuan: vao })));
    const id = h.map((x) => lenhCua(x.sid).id as number), dat = (i: number, han: string) => conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(han, han, id[i]);
    [xa, xa, xa, qua, xa].forEach((x, i) => dat(i, x));
    bg.suaHanLenh(P.mbManager, id[1], { han: addDays(xa, 1), hanCu: xa });   // người đặt tay
    conn.prepare(`UPDATE lenh_chuyen_lop SET tu_dien = '{"moLai":{"boi":1}}' WHERE id = ?`).run(id[2]);
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ? WHERE id = ?').run(new Date().toISOString(), id[4]);
    /* Bài sót: rời khoá hôm nay, bài tuần sau còn `planned` như bản cũ để lại. */
    const y = em(nguon), z = em(nguon), con = [bai(y, nguon, 'progress', deu(1)), bai(y, nguon, 'final', deu(5))], cu = bai(y, nguon, 'checkpoint', deu(-1)), giu = bai(z, nguon, 'final', deu(5)), tay = bai(y, nguon, 'checkpoint', deu(4), { huyTay: true });
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id IN (?, ?)`).run(TODAY, y.cyc, z.cyc);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', end_kind = 'sang_ft', ended_at = ? WHERE student_id = ?`).run(TODAY, y.sid);
    conn.prepare(`UPDATE enrollments SET status = 'completed', end_kind = 'ket_thuc', ended_at = ? WHERE student_id = ?`).run(TODAY, z.sid); xoaNho();
    bang(m.suaDot62f(conn), { han: [id[0]], bai: con }, 'lần một');
    bang(id.map((i) => get('SELECT han_gvcn h FROM lenh_chuyen_lop WHERE id = ?', i).h), [addDays(vao, -1), addDays(xa, 1), xa, qua, xa], 'hạn');
    bang([...con, cu, giu, tay].map((i) => get('SELECT status s, cancel_reason r FROM assessment_attempts WHERE id = ?', i)).map((r) => `${r.s}:${r.r}`), ['cancelled:Chuyển lớp', 'cancelled:Chuyển lớp', 'planned:null', 'planned:null', 'planned:null'], 'bài');
    bang(m.suaDot62f(conn), { han: [], bai: [] }, 'lần hai');
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(m.KHOA_DOT62F);
    const a1: string[] = [], a2: string[] = []; dat(0, xa); m.migratePrDot62f(conn, a1); dat(0, xa); m.migratePrDot62f(conn, a2);
    bang([a1.length, a2.length], [1, 0], 'khoá: chỉ một lần');
  }));
}
