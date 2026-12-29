/**
 * PHÉP KIỂM Đợt 62f (N540, chủ SP 29/12): rời lớp thường giữa chừng — hạn bàn giao theo tuần chuyển, bài chưa tới của lớp cũ bỏ đi, phiếu bàn giao
 * cùng quyền ở mọi cửa. Mọi ca chạy trong giao dịch cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot62fTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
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
}
