/**
 * PHÉP KIỂM ĐỢT 25b — lớp, chuyển lớp, phân công, Cuối khoá (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ban-giao-dot-25b.md).
 */
export async function runPrDot25bTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const util: any = await import('../util.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { capNhatConOCho }: any = await import('../fasttrack/conOCho.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const QL = P.mbManager;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const start = addDays(T2, -28);
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d25b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25b', fullName: `Thử D25B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number) => {
    const ten = `Thử D25B HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D25B-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  /** Lớp A (GVCN, L, S) · C (R) · D (W1, W2), một HV; B chưa dạy. */
  const dung = (code = 'MB D25B-X') => {
    const [A, B, C, D] = [nguoi(), nguoi(), nguoi(), nguoi()];
    const X = lopFt(code, { gvcn: A, listening: A, reading: C, writing1: D, writing2: D, speaking: A });
    xoaNho();
    return { A, B, C, D, X, hv: hvMoi(X) };
  };

  /* ------------------------------------------------------------------ b1 · bài đã có điểm ở lại lớp cũ */
  console.log('\nĐỢT 25b — b1: chuyển lớp Ngay hôm nay, bài đã có điểm');
  /** Bài MT tuần `tuan`: `diem` = ô đã chấm, `huy` = kỹ năng Đã huỷ. */
  const bai = (sid: number, lop: number, no: number, tuan: string, diem: string[], huy: string[] = []) => {
    const ky = week.ensurePeriod(tuan).id as number, cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
    const id = Number(chay(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, planned_period_id, plan_source, created_at) VALUES (?,?,?,'mock',?,'planned',?,'auto',?)`, sid, lop, cy, no, ky, NOW).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) chay(`INSERT INTO attempt_skills (attempt_id, skill, required, sit_status, planned_period_id, created_at) VALUES (?,?,1,?,?,?)`, id, k, huy.includes(k) ? 'cancelled' : 'scheduled', ky, NOW);
    for (const k of diem) chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,5,?)`, id, k, NOW);
    capNhatConOCho([id]);
    return id;
  };
  const lopBai = (id: number) => get('SELECT class_id c FROM assessment_attempts WHERE id = ?', id).c as number;
  check('D25b-1 · bài đủ điểm trừ kỹ năng Đã huỷ ở lại lớp cũ; bài chưa thi và bài tuần này còn dở đi theo HV; Hoàn tác về đúng', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y');
    const xong = bai(x.hv, x.X, 1, addDays(T2, -14), ['listening', 'reading', 'writing1', 'writing2'], ['speaking']);
    const dang = bai(x.hv, x.X, 2, T2, ['listening']);
    const sau = bai(x.hv, x.X, 3, addDays(T2, 14), []);
    const o = get('SELECT status s, o_cho_tu o FROM assessment_attempts WHERE id = ?', xong);
    bang([o.s, o.o], ['planned', null], 'tiền đề: bài chưa "done" mà không còn ô chờ');
    xoaNho();
    const r = htcn.chuyenNgayCoHoanTac(QL, x.hv, [x.X, y.X], () => lenh.raLenh(QL, { lopNguonId: x.X, boiCanh: 'giua-khoa', tuanChung: TODAY, dongs: [lenh.dongTuBody({ studentId: x.hv, huong: 'chuyen_lop', toClassId: y.X, lyDo: 'D25b' })] }), (k: any) => k.daChuyen.length > 0);
    assert(r.dao, JSON.stringify(r)); xoaNho();
    bang([lopBai(xong), lopBai(dang), lopBai(sau)], [x.X, y.X, y.X], 'lớp của ba bài');
    htcn.hoanTacChuyenNgay(QL, x.hv, r.dao); xoaNho();
    bang([lopBai(xong), lopBai(dang), lopBai(sau)], [x.X, x.X, x.X], 'sau Hoàn tác');
  }));

  /* ------------------------------------------------------------------ b2 + b3 · đổi GV nhiều lần trong ngày */
  console.log('\nĐỢT 25b — b2 + b3: đổi GV, đổi về, đổi lại trong ngày');
  const pc: any = await import('../classes/phanCongGv.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const { hanChuNhat }: any = await import('../../../shared/domain/index.ts');
  const slotsCua = (l: number) => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
  const doiO = (l: number, o: Record<string, number>) => slotsCua(l).map((x) => { const k = x.isCore ? 'gvcn' : x.skill as string; return { ...x, userId: o[k] ?? x.userId }; });
  /** Lưu như web: `giao` = ô Giao việc của mọi môn đổi; bỏ trống = theo tích sẵn của hộp. Trả kèm hộp xem trước. */
  const luu = (l: number, o: Record<string, number>, giao?: boolean, hieuLuc?: any) => {
    xoaNho();
    const hop = pc.xemTruocLuu(QL, { lop: [{ classId: l, slots: doiO(l, o) }] }).lop[0]; xoaNho();
    const tich = hop.cap.filter((c: any) => giao ?? !c.suaNham);
    const r = pc.luuPhanCong(QL, { ...(hieuLuc ? { hieuLuc } : {}), lop: [{ classId: l, slots: doiO(l, o), ...(giao === undefined ? {} : { banGiao: Object.fromEntries(hop.cap.map((c: any) => [c.khoa, giao])) }) }] }); xoaNho();
    return { ...r, hop, tich: tich.length as number };
  };
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const viecNt = (l: number) => all(`SELECT v.*, COALESCE(v.phu_trach_id, v.nguoi_luat) giu FROM viec_nhan_tin v WHERE class_id = ? AND loai = 'doi_gv' ORDER BY id`, l);
  const dongNt = (id: number) => { xoaNho(); return lpb.xemNhanTin(P.admin, id).doi.map((x: any) => `${x.khoa}: ${x.gvCu} → ${x.gvMoi}${x.trangThai === 'huy' ? ' ✕' : ''}`); };
  const cap = (k: string, a: number, b: number, huy = false) => `${k}: ${ten(a)} → ${ten(b)}${huy ? ' ✕' : ''}`;
  const chinh = (id: number) => get(`SELECT progress, note FROM tasks WHERE tuyen_loai = 'doi_gv' AND tuyen_khoa = ?`, id);
  const tinNhan = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' ORDER BY id`, u).map((r) => r.title as string);
  const tinViec = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key GLOB 'doi-gv:*' AND title LIKE '%Đổi GV%'`, u).length;

  check('D25b-2a · A → B → A → B: người đã dạy lâu rời ô thì ô Giao việc vẫn tích (N407 ③); lần cuối một việc mở, đúng môn vừa đổi; người mới nhận lớp hôm nay rời ô thì tự bỏ tích', () => thu(() => {
    const { A, B, C, X } = dung();
    luu(X, { listening: B, reading: B });
    const v1 = viecNt(X)[0];
    bang([viecNt(X).length, dongNt(v1.id)], [1, [cap('listening', A, B), cap('reading', C, B)]], 'lần 1');
    const ve = luu(X, { listening: A, reading: C });
    bang([ve.hop.cap.map((c: any) => c.suaNham), viecNt(X).map((v) => v.trang_thai)], [[true, true], ['bo']], 'đổi về');
    const lai = luu(X, { listening: B });
    bang(lai.hop.cap.map((c: any) => c.suaNham), [false], 'A dạy lâu: ô vẫn tích');
    const v = viecNt(X);
    bang([v.map((x) => x.trang_thai), dongNt(v[1].id), chinh(v1.id).progress, tinViec(v[1].giu)], [['bo', 'mo'], [cap('listening', A, B)], 'stopped', 1], 'đổi lại: một việc mở, một tin, không có Reading');
    pc.hoanTacLuu(QL, { lo: lai.lo }); xoaNho();
    bang(viecNt(X).map((x) => x.trang_thai), ['bo', 'bo'], 'Hoàn tác đổi lại');
    pc.hoanTacLuu(QL, { lo: ve.lo }); xoaNho();
    bang([viecNt(X).map((x) => x.trang_thai), dongNt(v1.id)], [['mo', 'bo'], [cap('listening', A, B), cap('reading', C, B)]], 'Hoàn tác đổi về: việc đầu mở lại');
  }));
  check('D25b-2b · đổi lại mà bỏ tích: không việc, không tin; Hoàn tác lần đó cũng không mở lại việc đã đóng', () => thu(() => {
    const { A, B, X } = dung();
    luu(X, { listening: B }); luu(X, { listening: A });
    const giu = viecNt(X)[0].giu;
    const r = luu(X, { listening: B }, false);
    bang([r.tich, viecNt(X).map((v) => v.trang_thai), tinViec(giu)], [0, ['bo'], 0], 'bỏ tích');
    const e = luu(X, { listening: nguoi() }, false);
    pc.hoanTacLuu(QL, { lo: e.lo }); xoaNho();
    bang([viecNt(X).map((v) => v.trang_thai), tinViec(giu)], [['bo'], 0], 'Hoàn tác lần đổi sau');
  }));
  check('D25b-2c · lớp còn việc Đổi GV mở: lần lưu sau thêm vào việc đó, hộp ghi đúng người đang giữ; Hoàn tác bỏ đúng dòng của lần sau; việc đã xác nhận thì có việc mới', () => thu(() => {
    const { A, B, C, X } = dung();
    luu(X, { listening: B });
    const v = viecNt(X)[0], n0 = chinh(v.id).note, khac = nguoi('scheduler');
    chay('UPDATE viec_nhan_tin SET phu_trach_id = ? WHERE id = ?', khac, v.id);
    const r = luu(X, { reading: B });
    bang([viecNt(X).length, dongNt(v.id), r.hop.bpxl], [1, [cap('listening', A, B), cap('reading', C, B)], ten(khac)], 'thêm môn');
    bang(chinh(v.id).note.split('\n').length, n0.split('\n').length + 1, 'việc chính thêm một dòng');
    pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho();
    bang([viecNt(X)[0].trang_thai, dongNt(v.id), chinh(v.id).note], ['mo', [cap('listening', A, B)], n0], 'Hoàn tác');
    luu(X, { listening: A }, true);
    bang([viecNt(X).map((x) => x.trang_thai), dongNt(v.id)], [['mo'], [cap('listening', A, B, true), cap('listening', B, A)]], 'đổi về có tích: vẫn một việc');
    xoaNho(); lpb.xacNhanNhanTin(P.admin, v.id); xoaNho();
    luu(X, { reading: B }, true);
    bang(viecNt(X).map((x) => x.trang_thai), ['xong', 'mo'], 'đã xác nhận → việc mới');
  }));
  check('D25b-2d · việc đang mở đã quá hạn: thêm cặp mới thì hạn tính lại từ hôm nay; lịch "Từ tuần" sau không đẩy hạn lùi (N430)', () => thu(() => {
    const { B, X } = dung();
    luu(X, { listening: B });
    const v = viecNt(X)[0], tuan = week.ensurePeriod(addDays(T2, 14)).id;
    luu(X, { reading: B }, true, { loai: 'tuan', tuanId: tuan });
    bang([viecNt(X).length, viecNt(X)[0].han], [1, v.han], 'lịch tuần sau: giữ hạn sớm');
    chay('UPDATE viec_nhan_tin SET han = ? WHERE id = ?', addDays(TODAY, -9), v.id);
    luu(X, { writing1: B }, true);
    bang([viecNt(X).length, viecNt(X)[0].han], [1, hanChuNhat(TODAY)], 'việc quá hạn');
  }));

  check('D25b-3a · A → B → A: tin nhận lớp chưa đọc của B gỡ, A không có tin; Hoàn tác trả tin của B. A → B → C: B mất tin, C có tin. Tin đã đọc thì giữ', () => thu(() => {
    const { A, B, X } = dung(), C2 = nguoi();
    luu(X, { listening: B });
    const t = tinNhan(B);
    bang(t, ['Bạn nhận MB D25B-X · L'], 'B nhận');
    const ve = luu(X, { listening: A });
    bang([tinNhan(A), tinNhan(B)], [[], []], 'đổi về A');
    pc.hoanTacLuu(QL, { lo: ve.lo }); xoaNho();
    bang([tinNhan(A), tinNhan(B)], [[], t], 'Hoàn tác');
    luu(X, { listening: C2 });
    bang([tinNhan(B), tinNhan(C2)], [[], t], 'sang C');
    chay(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND kind = 'phan_cong_moi'`, NOW, C2);
    luu(X, { listening: A });
    bang([tinNhan(A), tinNhan(C2)], [[], t], 'C đã đọc');
  }));
  check('D25b-3b · B nhận hai môn rồi mất một: tin chỉ còn môn đang dạy; ô B dạy từ trước không vào tin; người nhận lại sau một ngày thì vẫn có tin', () => thu(() => {
    const { A, B, X } = dung(), C2 = nguoi();
    luu(X, { listening: B, reading: B });
    const r = luu(X, { listening: A });
    bang(tinNhan(B), ['Bạn nhận MB D25B-X · R'], 'còn Reading');
    pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho();
    bang(tinNhan(B), ['Bạn nhận MB D25B-X · L, R'], 'Hoàn tác');
    luu(X, { listening: A }); luu(X, { speaking: C2 });
    luu(X, { speaking: A, writing1: A });
    bang([tinNhan(A), tinNhan(C2)], [['Bạn nhận MB D25B-X · W1'], []], 'A về Speaking (đã dạy) và nhận thêm W1');
    const y = dung('MB D25B-Z');
    luu(y.X, { listening: y.B });
    chay(`UPDATE teacher_assignments SET effective_to = ? WHERE class_id = ? AND effective_to = ?`, addDays(TODAY, -1), y.X, TODAY);
    chay(`UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ? AND effective_from = ?`, addDays(TODAY, -1), y.X, TODAY);
    luu(y.X, { listening: y.A });
    bang([tinNhan(y.A), tinNhan(y.B)], [['Bạn nhận MB D25B-Z · L'], []], 'khác ngày');
  }));

  /* ------------------------------------------------------------------ b6 · Chốt lộ trình đã xong */
  console.log('\nĐỢT 25b — b6: Chốt lộ trình đã xong ở Đã hoàn thành, mở được từ link');
  const dx: any = await import('../phanTich/viecDaXong.ts');
  const mo: any = await import('../worklist/moViec.ts');
  const tran: any = await import('../classes/transition.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const lopThuong = (code: string, kind: string, tuan: number) => {
    const bat = addDays(T2, -7 * (tuan - 1));
    return intake.createClass(P.admin, { code, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const hvThuong = (lop: number) => { const sid = hvMoi(lop); chay(`UPDATE learning_cycles SET route = NULL, programme_code = 'FOU', target_score = NULL WHERE student_id = ?`, sid); return sid; };
  const loiCua = (fn: () => unknown): number => { try { fn(); return 0; } catch (e: any) { return e.status ?? -1; } finally { xoaNho(); } };
  const dongXong = (p: any, khoa: string) => { xoaNho(); return dx.daXongCua(p, { khoa }).ds.map((v: any) => [v.tieuDe, v.xong, v.count, v.mine !== false, v.nguoiXong]); };
  check('D25b-6 · chốt đủ HV thì người chốt có dòng ở Đã hoàn thành, link mở được (cả người khác xem được lớp, cả sau khi HV đã rời lớp, vẫn đủ HV); huỷ một quyết định thì dòng mất', () => thu(() => {
    const X = lopThuong('MB D25B-CK', 'FOU', 11), Y = lopThuong('MB D25B-CB', 'BE', 1), gv = nguoi(), la = nguoi();
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, gv, X, NOW);
    const hv = [hvThuong(X), hvThuong(X)], khoa = `chotft:${X}`, tuan = addDays(T2, 7);
    const chot = (sid: number) => { xoaNho(); const r = lenh.raLenh(QL, { lopNguonId: X, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: Y, tuan }] }); xoaNho(); bang(r.failed, [], 'chốt'); };
    chot(hv[0]);
    bang(dongXong(QL, khoa), [], 'còn một HV: chưa xong');
    bang(mo.moViecTheoKhoa(QL, khoa).xong, undefined, 'việc còn mở'); xoaNho();
    chot(hv[1]);
    const dong = [['Chốt lộ trình · MB D25B-CK', TODAY, 2, true, QL.fullName]];
    bang(dongXong(QL, khoa), dong, 'Đã hoàn thành của người chốt');
    const moRa = (p: any) => { xoaNho(); const d = mo.moViecTheoKhoa(p, khoa); xoaNho(); return [d.group, d.classId, d.xong, d.nguoiXong, d.mine]; };
    bang([moRa(QL), moRa(P.admin), moRa(loadPrincipal(gv))], [['chot_len_ft', X, TODAY, QL.fullName, true], ['chot_len_ft', X, TODAY, QL.fullName, false], ['chot_len_ft', X, TODAY, QL.fullName, false]], 'mở từ link');
    bang(loiCua(() => mo.moViecTheoKhoa(loadPrincipal(la), khoa)), 403, 'GV không dạy lớp');
    /* Người được giao việc mà người khác chốt: cả hai có dòng. */
    const khac = nguoi('manager');
    chay(`INSERT INTO viec_chot_lo_trinh (id, phu_trach_id, tao_luc) VALUES (?,?,?)`, X, khac, NOW);
    bang([dongXong(loadPrincipal(khac), khoa).length, dongXong(QL, khoa).length], [1, 1], 'người phụ trách và người bấm');
    chay('DELETE FROM viec_chot_lo_trinh WHERE id = ?', X);
    const l = all(`SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id`, X).map((r) => r.id as number);
    conn.exec('SAVEPOINT b6');
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE lop_nguon_id = ?`, X);
    chay(`UPDATE enrollments SET status = 'ended' WHERE class_id = ?`, X);
    bang([dongXong(QL, khoa), moRa(QL)[2]], [dong, TODAY], 'HV đã sang lớp mới');
    const kh = tran.transitionPlan(QL, X); xoaNho();
    bang([kh.students.length, kh.daChuyen.map((x: any) => [x.id, x.huong, x.lopDichMa, x.tuan])], [0, hv.map((h) => [h, 'len_lop', 'MB D25B-CB', tuan])], 'panel vẫn đủ HV');
    conn.exec('ROLLBACK TO b6; RELEASE b6');
    xoaNho(); lenh.huyLenh(QL, l[1]);
    bang(dongXong(QL, khoa), [], 'huỷ một quyết định: việc lại mở');
    bang(mo.moViecTheoKhoa(QL, khoa).xong, undefined, 'mở ra việc đang làm'); xoaNho();
  }));

  /* ------------------------------------------------------------------ b14 */
  console.log('\nĐỢT 25b — b14 Q1: HV chuyển sau có hạn bàn giao riêng');
  const bg: any = await import('../classes/banGiao.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const { hanBanGiaoLenh, viecChotLop }: any = await import('../../../shared/domain/index.ts');
  const chuyen = (sid: number, tu: number, den: number, tuan: string) => { xoaNho(); const r = lenh.raLenh(QL, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: den, tuan, lyDo: 'D25b' }] }); xoaNho(); bang(r.failed, [], 'chuyển lớp'); return get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai != 'huy' ORDER BY id DESC`, sid).id as number; };
  check('D25b-14a · lớp còn HV cũ quá hạn bàn giao: HV mới giữ hạn theo tuần chuyển ở hộp xem trước, tuyến và panel; HV cũ xong thì việc của lớp theo hạn HV mới; hạn đặt tay cho HV cũ không áp cho HV mới', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y'), moi = hvMoi(x.X), t1 = addDays(T2, 7), t2 = addDays(T2, 14);
    const han = hanBanGiaoLenh({ nguonFt: true, boiCanh: 'giua-khoa', tuanFinal: null, ngay: TODAY, tuanVao: t2 }).gvcn as string, qua = addDays(TODAY, -5);
    const cu = chuyen(x.hv, x.X, y.X, t1);
    chay('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ?, tao_luc = ? WHERE id = ?', qua, qua, `${addDays(TODAY, -9)}T01:00:00.000Z`, cu);
    const hop = () => { xoaNho(); const g = lpb.seGiaoChuyenLop(moi, { id: x.X, ft: true, vao: start }, { id: y.X, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', tuanFinal: null, homNay: TODAY }); return [...new Set(g.viecGiao[t2].filter((v: any) => v.viec === 'Bàn giao').map((v: any) => v.han))]; };
    const chotLop = () => { xoaNho(); const n = lpb.nguonChotLop({ id: x.X, ft: true, cn: MB, tuanFinal: null }, [{ id: moi, tvv: null, vao: start, mdk: null }], 1); return [...new Set(viecChotLop(n, [{ sid: moi, huong: 'chuyen_lop', tuan: t2, lop: { id: y.X } }], TODAY).filter((v: any) => v.viec === 'Bàn giao').map((v: any) => v.han))]; };
    bang([hop(), chotLop()], [[han], [han]], 'hộp xem trước');
    /* Hạn đặt tay cho việc của lớp, đặt trước khi HV mới chuyển, nay đã qua. */
    const tay = addDays(TODAY, -2), luc = `${addDays(TODAY, -3)}T01:00:00.000Z`;
    chay(`INSERT INTO viec_ban_giao (id, trang_thai, han_chon, tao_luc) VALUES (?, 'mo', ?, ?)`, x.X, tay, luc);
    const km = Number(chay(`INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, han_chon, tao_luc) VALUES (?, 'reading', 'mo', ?, ?)`, x.X, tay, luc).lastInsertRowid);
    for (const [l, id] of [['ban_giao', x.X], ['ban_giao_mon', km]]) chay(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, boi, luc) VALUES (?,?,?,?,?,?)`, l, id, qua, tay, QL.userId, luc);
    bang([hop(), chotLop()], [[han], [han]], 'hộp xem trước khi lớp có hạn đặt tay');
    const m = chuyen(moi, x.X, y.X, t2);
    const tuyen = (id: number) => { xoaNho(); const t = ty.dungTuyen(P.admin, { loai: 'chuyen_lop', khoa: String(id) }); const ra: Record<string, string> = {}; const di = (bs: any[]) => { for (const b of bs) { if (/^ban_giao/.test(b.khoa) && b.trangThai === 'dang' && b.han) ra[b.khoa.replace(/:\d+:/, ':')] = b.han; di(b.con ?? []); } }; di(t.buoc); return ra; };
    const tCu = tuyen(cu), tMoi = tuyen(m);
    assert(Object.values(tMoi).length >= 2 && Object.values(tMoi).every((h) => h === han), `tuyến HV mới: ${JSON.stringify(tMoi)}`);
    assert(Object.values(tCu).every((h) => h === qua || h === tay) && Object.values(tCu).includes(tay), `tuyến HV cũ: ${JSON.stringify(tCu)}`);
    const viec = (u: number) => { xoaNho(); return mw.myWork(loadPrincipal(u), {}).items.filter((i: any) => i.key.startsWith('ban_giao') && i.classId === x.X).map((i: any) => [i.key.split(':')[0], i.due]); };
    bang([viec(x.A), viec(x.C)], [[['ban_giao', tay]], [['ban_giao_mon', tay]]], 'việc của lớp khi HV cũ còn chờ');
    chay('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = ? WHERE id = ?', TODAY, x.A, cu);
    chay(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, 'reading', 'Đủ', ?, ?)`, cu, x.C, TODAY);
    bang([viec(x.A), viec(x.C)], [[['ban_giao', han]], [['ban_giao_mon', han]]], 'HV cũ xong');
  }));

  console.log('\nĐỢT 25b — b14 Q4: mở lại trang Cuối khoá vẫn hoàn tác được lượt chốt');
  const kv: any = await import('../normal/kyVong.ts');
  check('D25b-14d · luotChot: hai lời gọi liền nhau là một lượt; chỉ người đã chốt; hết khi bàn giao, sửa, huỷ, hoàn tác; lượt có Kỳ vọng 15 phút; Ngay hôm nay cũng có', () => thu(() => {
    const X = lopThuong('MB D25B-Q4', 'BE', 11), Y = lopThuong('MB D25B-Q4Y', 'ELE', 1), Y2 = lopThuong('MB D25B-Q4Z', 'ELE', 1), hv = [0, 1, 2].map(() => hvThuong(X)), D = nguoi(), H2 = nguoi('manager');
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, D, X, NOW);
    const tuan = addDays(T2, 7);
    const luot = (u = QL) => { xoaNho(); const r = htcn.luotChotGanNhat(u, X); return r && { ...r, ok: [...r.ok].sort((a: number, b: number) => a - b) }; };
    const chot = (ds: number[], t = tuan, den = Y) => { xoaNho(); const r = htcn.chotCaLop(QL, X, { tuanChung: null, dongs: ds.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: den, tuan: t, lyDo: 'Q4' })) }); assert(r.ok.length === ds.length, JSON.stringify(r)); return r.dao as number; };
    const lui = (dao: number[]) => { xoaNho(); htcn.hoanTacChuyenNgay(QL, X, dao, 'classes'); };
    const lenhCua = (sid: number) => get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid).id as number;
    const thuLai = (fn: () => void) => { conn.exec('SAVEPOINT q4'); try { fn(); } finally { conn.exec('ROLLBACK TO q4; RELEASE q4'); xoaNho(); } };
    bang(luot(), null, 'chưa chốt');
    const cu = chot([hv[2]]);
    chay('UPDATE ghi_dao SET luc = ? WHERE id = ?', new Date(Date.now() - 3600_000).toISOString(), cu);
    const d1 = chot([hv[0]]), d2 = chot([hv[1]]), can = { dao: [d1, d2], ngay: false, ok: [hv[0], hv[1]] };
    bang(luot(), can, 'hai lời gọi một lượt, không kéo lượt một giờ trước');
    bang([luot(loadPrincipal(H2)), luot(loadPrincipal(D))], [null, null], 'người khác');
    thuLai(() => { lui(luot()!.dao); bang([luot(), all(`SELECT 1 FROM lenh_chuyen_lop WHERE trang_thai = 'cho' AND student_id IN (?, ?)`, hv[0], hv[1]).length], [null, 0], 'đã hoàn tác'); });
    thuLai(() => { chay('INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, ?, ?, ?, ?)', lenhCua(hv[0]), 'reading', 'Đủ', D, new Date(Date.now() + 1000).toISOString()); bang(luot(), null, 'đã ghi bàn giao môn'); });
    thuLai(() => { chay('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = ? WHERE id = ?', new Date(Date.now() + 1000).toISOString(), D, lenhCua(hv[1])); bang(luot(), null, 'GVCN đã xác nhận'); });
    thuLai(() => { lenh.huyLenh(QL, lenhCua(hv[0])); bang(luot(), null, 'đã huỷ một quyết định'); });
    thuLai(() => { xoaNho(); lenh.raLenh(QL, { lopNguonId: X, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: hv[0], huong: 'len_lop', toClassId: Y2, tuan, lyDo: 'Sửa' }] }); bang(luot(), null, 'đã sửa một quyết định'); });
    thuLai(() => {
      const len = hvThuong(X), F = lopFt('MB D25B-Q4F', { gvcn: D }); xoaNho();
      const d3 = htcn.chotCaLop(QL, X, { tuanChung: null, dongs: [{ studentId: len, huong: 'fast_track', toClassId: F, tuan, mucTieu: 6, lyDo: 'Q4' }] }).dao;
      for (const k of ['listening', 'reading', 'speaking']) chay(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) SELECT id, ?, 5, ? FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, k, NOW, len);
      xoaNho();
      const r = kv.voiHoanTacKyVong(QL, { bang: 'classes', id: X }, [len], [X], () => kv.luuKyVong(QL, X, { dong: [{ sid: len, dat: true, nguyenNhan: null, mon: [], lyDo: null }] }));
      assert(r.dao, `tiền đề: ${JSON.stringify(r)}`);
      bang(luot(), { ...can, dao: [d1, d2, d3, r.dao], ok: [hv[0], hv[1], len] }, 'có Kỳ vọng');
      chay('UPDATE ghi_dao SET luc = ? WHERE id = ?', new Date(Date.now() - 16 * 60_000).toISOString(), r.dao);
      chay('UPDATE ghi_dao SET luc = ? WHERE id IN (?, ?, ?)', new Date(Date.now() - 16 * 60_000).toISOString(), d1, d2, d3);
      bang(luot(), null, 'Kỳ vọng quá 15 phút');
    });
    thuLai(() => {
      const n1 = chot([hv[0]], TODAY), n2 = chot([hv[1]], TODAY);
      bang(luot(), { dao: [n1, n2], ngay: true, ok: [hv[0], hv[1]] }, 'chốt lại HV vừa chốt là lượt mới; Ngay hôm nay, từng HV một lời gọi');
      const c0 = soCauSql(); luot(); const c = soCauSql() - c0;
      assert(c <= 30, `đọc lượt Ngay hôm nay: ${c} câu`);
      lui([n1, n2]);
      bang(all(`SELECT class_id AS c FROM enrollments WHERE status = 'active' AND student_id IN (?, ?)`, hv[0], hv[1]).map((r: any) => r.c), [X, X], 'HV về lớp cũ');
    });
  }));

  console.log('\nĐỢT 25b — b14 Q8: bấm từng HV cùng lớp, còn một tin');
  check('D25b-14h · chuyển ba HV cùng lớp bấm từng HV: GVCN và BPXL mỗi người một tin "· 3 HV" mở đúng việc; đọc rồi thì HV sau là tin mới; huỷ một HV bớt dòng; lớp khác tin riêng', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y'), z = dung('MB D25B-Z'), hv = [x.hv, hvMoi(x.X), hvMoi(x.X), hvMoi(x.X)], t = addDays(T2, 7);
    const tin = (dau: string) => all(`SELECT user_id AS u, title, duong, read_at AS doc, body FROM notifications WHERE dedup_key LIKE ? OR (dedup_key LIKE 'cl-luot:%' AND body LIKE ?) ORDER BY id`, `${dau}:%`, `%"${dau}:%`);
    const gvcn = () => tin('cl-bg').filter((r) => r.u === x.A).map((r) => r.title);
    const l1 = chuyen(hv[0], x.X, y.X, t);
    const bpxl = [...new Set(tin('cl-nt').map((r) => r.u as number))];
    assert(bpxl.length > 0, 'tiền đề: BPXL có tin');
    chuyen(hv[1], x.X, y.X, t); chuyen(hv[2], x.X, z.X, t);
    bang(gvcn(), ['Bàn giao · Chuyển lớp · 3 HV'], 'GVCN một tin');
    bang(tin('cl-bg').filter((r) => r.u === x.A).map((r) => [r.duong, r.doc, JSON.parse(r.body).ds.map((d: any) => d.sid)]), [[`/cong-viec?viec=ban_giao:${x.X}`, null, hv.slice(0, 3)]], 'mở đúng việc, đủ ba HV');
    for (const u of bpxl) {
      const cua = tin('cl-nt').filter((r) => r.u === u), viec = new Set(all('SELECT d.viec_id AS v FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.lop_nguon_id = ?', x.X).map((r) => r.v));
      assert(cua.length === viec.size && cua.reduce((n, r) => n + (r.body.startsWith('{') ? JSON.parse(r.body).ds.length : 1), 0) === 3, `BPXL ${u}: ${JSON.stringify(cua)}`);
    }
    xoaNho(); lenh.huyLenh(QL, l1);
    bang(gvcn(), ['Bàn giao · Chuyển lớp · 2 HV'], 'huỷ một HV');
    chuyen(z.hv, z.X, y.X, t);
    bang(tin('cl-bg').filter((r) => r.u === z.A).length, 1, 'lớp khác: tin riêng của GVCN lớp đó');
    chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.A);
    chuyen(hv[3], x.X, y.X, t);
    const sau = gvcn();
    assert(sau.length === 2 && sau[0] === 'Bàn giao · Chuyển lớp · 2 HV' && !/HV$/.test(sau[1]), `đọc rồi: ${JSON.stringify(sau)}`);
  }));
  check('D25b-14i · hai HV chuyển Ngay hôm nay, tin đã gộp: Hoàn tác HV trước vẫn được, tin còn HV sau; Hoàn tác nốt thì hết tin', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y'), hai = [x.hv, hvMoi(x.X)]; xoaNho();
    const ngay = (sid: number) => { xoaNho(); return htcn.chuyenNgayCoHoanTac(QL, sid, [x.X, y.X], () => lenh.raLenh(QL, { lopNguonId: x.X, boiCanh: 'giua-khoa', tuanChung: TODAY, dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: y.X, tuan: TODAY, lyDo: 'Q8' })] }), (r: any) => r.daChuyen.includes(sid)).dao as number; };
    const tin = () => all(`SELECT title FROM notifications WHERE user_id = ? AND (dedup_key LIKE 'cl-bg:%' OR (dedup_key LIKE 'cl-luot:%' AND body LIKE '%"cl-bg:%')) ORDER BY id`, x.A).map((r) => r.title);
    const [d1, d2] = [ngay(hai[0]), ngay(hai[1])], ten = get('SELECT full_name AS t FROM students WHERE id = ?', hai[1]).t;
    bang(tin(), ['Bàn giao · Chuyển lớp · 2 HV'], 'gộp');
    xoaNho(); htcn.hoanTacChuyenNgay(QL, hai[0], d1);
    bang([tin(), get(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, hai[0]).c], [[`Bàn giao · Chuyển lớp · ${ten}`], x.X], 'Hoàn tác HV trước');
    xoaNho(); htcn.hoanTacChuyenNgay(QL, hai[1], d2);
    bang(tin(), [], 'Hoàn tác nốt');
  }));

  console.log('\nĐỢT 25b — b14 Q2: lịch đổi GV "Từ tuần" — tin Sắp nhận lớp, xem trước');
  const { can }: any = await import('../permissions.ts');
  const { PERMISSIONS }: any = await import('../../../shared/domain/index.ts');
  const { classOverview }: any = await import('../classes/classes.ts');
  const { studentProfile }: any = await import('../students/profile.ts');
  const { maTuan }: any = await import('../../../shared/domain/khoangThoiGian.ts');
  const tinSap = (u: number) => all(`SELECT title, duong FROM notifications WHERE user_id = ? AND kind = 'sap_day' ORDER BY id`, u).map((r) => [r.title, r.duong]);
  const maT = (d: string) => maTuan(d).ma as string;
  const tuanSau = (n: number) => { const ngay = addDays(T2, 7 * n); return { ngay, hl: { loai: 'tuan', tuanId: week.ensurePeriod(ngay).id } }; };
  /** Quyền người đó có ở lớp / HV, trừ quyền mức vai mà GV nào cũng có. */
  const la = nguoi();
  const quyen = (u: number, ctx: Record<string, unknown>) => { xoaNho(); const p = loadPrincipal(u), q = loadPrincipal(la); return (Object.values(PERMISSIONS) as string[]).filter((k) => can(p, k, ctx) && !can(q, k, ctx)).sort(); };
  const CHI_XEM = [PERMISSIONS.ATTEMPT_VIEW, PERMISSIONS.STUDENT_VIEW].sort();
  const moLop = (u: number, x: number) => { xoaNho(); return loiCua(() => classOverview(loadPrincipal(u), x)); };
  check('D25b-14b · đổi GV "Từ tuần" sau: GV mới có ngay một tin "Sắp nhận", mở được lớp và HV của lớp, chỉ hai quyền xem; lớp khác, HV đã rời lớp, người khác thì không; huỷ lịch là hết, Hoàn tác huỷ là có lại', () => thu(() => {
    const { A, B, X, hv } = dung(), y = dung('MB D25B-Y'), roi = hvMoi(X), { ngay, hl } = tuanSau(2);
    chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`, TODAY, roi);
    bang([quyen(B, { classId: X }), quyen(B, { studentId: hv })], [[], []], 'tiền đề: B chưa thấy lớp');
    const r = luu(X, { listening: B, reading: B }, false, hl);
    bang([tinSap(B), tinNhan(B), tinSap(A)], [[[`Sắp nhận MB D25B-X · L, R từ ${maT(ngay)}`, `/hoc-vien/lop/${X}`]], [], []], 'tin lúc lưu');
    bang([quyen(B, { classId: X }), quyen(B, { studentId: hv }), quyen(B, { classId: X, studentId: hv, skill: 'listening' })], [CHI_XEM, CHI_XEM, CHI_XEM], 'chỉ xem');
    bang([quyen(B, { classId: y.X }), quyen(B, { studentId: y.hv }), quyen(B, { studentId: roi }), quyen(y.B, { classId: X })], [[], [], [], []], 'lớp khác, HV đã rời, người khác');
    assert(!moLop(B, X) && !!moLop(y.B, X), 'mở hồ sơ lớp');
    xoaNho();
    bang(classOverview(loadPrincipal(B), X).dai?.sapDay, { tu: ngay, monNgan: ['L', 'R'] }, 'dải Chỉ xem ở hồ sơ lớp');
    xoaNho(); assert(studentProfile(loadPrincipal(B), hv), 'mở hồ sơ HV');
    assert(loiCua(() => pc.luuPhanCong(loadPrincipal(B), { lop: [{ classId: X, slots: doiO(X, { speaking: B }) }] })), 'không sửa được phân công');
    const cho = all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, X).map((d) => d.id);
    xoaNho(); const h = pc.huyCho(QL, cho);
    bang([tinSap(B), quyen(B, { classId: X }), quyen(B, { studentId: hv }), !!moLop(B, X)], [[], [], [], true], 'huỷ lịch');
    xoaNho(); pc.hoanTacLuu(QL, { dao: h.dao });
    bang([tinSap(B).length, quyen(B, { classId: X })], [1, CHI_XEM], 'Hoàn tác huỷ');
    xoaNho(); pc.hoanTacLuu(QL, { lo: r.lo });
    bang([tinSap(B), quyen(B, { classId: X })], [[], []], 'Hoàn tác lưu');
  }));
  check('D25b-14c · lịch chờ đổi tuần, đổi người, tới hạn: tin Sắp nhận theo đúng lịch đang chờ; đã đọc thì không báo lại lịch cũ; tới hạn còn một tin "Bạn nhận lớp"', () => thu(() => {
    const { A, B, X } = dung(), B2 = nguoi(), t2 = tuanSau(2), t3 = tuanSau(3);
    luu(X, { listening: B }, false, t2.hl);
    const cho = () => all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, X).map((d) => d.id);
    xoaNho(); pc.doiMocCho(QL, cho(), t3.hl);
    bang(tinSap(B).map((x) => x[0]), [`Sắp nhận MB D25B-X · L từ ${maT(t3.ngay)}`], 'đổi tuần');
    luu(X, { listening: B2 }, false, t3.hl);
    bang([tinSap(B), tinSap(B2).length, quyen(B, { classId: X }), quyen(B2, { classId: X })], [[], 1, [], CHI_XEM], 'đổi sang người khác');
    chay(`UPDATE notifications SET read_at = ? WHERE user_id = ?`, NOW, B2);
    luu(X, { reading: B2 }, false, t2.hl);
    bang(tinSap(B2).map((x) => x[0]), [`Sắp nhận MB D25B-X · L từ ${maT(t3.ngay)}`, `Sắp nhận MB D25B-X · R từ ${maT(t2.ngay)}`], 'lịch thêm: chỉ báo phần mới');
    xoaNho(); pc.doiMocCho(QL, cho(), { loai: 'hom-nay' });
    bang([tinSap(B2).map((x) => x[0]), tinNhan(B2)], [[`Sắp nhận MB D25B-X · L từ ${maT(t3.ngay)}`], ['Bạn nhận MB D25B-X · L, R']], 'áp hôm nay: tin chưa đọc gỡ');
    const len = quyen(B2, { classId: X, skill: 'listening' });
    assert(len.length > CHI_XEM.length, `đã dạy lớp: quyền thật (${len.length})`);
    luu(X, { speaking: A }, false, t2.hl);
    bang(tinSap(A), [], 'không đổi người thì không tin');
  }));

  /* ------------------------------------------------------------------ b4 + b11 · dòng việc của BPXL */
  console.log('\nĐỢT 25b — b4, b11: dòng Đổi GV đếm HV, tìm tên HV ra dòng Chuyển lớp');
  const { khopTimViec }: any = await import('../../../shared/domain/index.ts');
  const { boDau }: any = await import('../../../shared/huongDan/kieu.ts');
  const dongCn = (id: number) => { xoaNho(); const u = get('SELECT COALESCE(phu_trach_id, nguoi_luat) u FROM viec_nhan_tin WHERE id = ?', id).u; return mw.myWork(loadPrincipal(u), {}).items.find((x: any) => x.key === `nhan_tin:${id}`); };
  const tenHv = (sid: number) => get('SELECT full_name n FROM students WHERE id = ?', sid).n as string;
  check('D25b-4 · đổi 2 ô ở lớp 3 HV: dòng Đổi GV ghi 3 HV (không phải số ô); lớp hết HV vẫn còn dòng', () => thu(() => {
    const { B, X, hv } = dung(); hvMoi(X); hvMoi(X);
    luu(X, { listening: B, reading: B }, true);
    const v = viecNt(X)[0];
    bang([dongNt(v.id).length, dongCn(v.id)?.count], [2, 3], 'hai ô, ba HV');
    chay('UPDATE students SET archived_at = ? WHERE id = ?', TODAY, hv);
    bang(dongCn(v.id)?.count, 2, 'HV Lưu trữ không đếm');
    chay(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE class_id = ?`, TODAY, X);
    bang(dongCn(v.id)?.count, 0, 'lớp hết HV: việc vẫn mở thì dòng vẫn còn');
  }));
  check('D25b-11 · gõ tên HV ở Công việc ra dòng Chuyển lớp của lớp đến; HV đã huỷ quyết định hoặc Lưu trữ thì không', () => thu(() => {
    const { X, hv } = dung(), Y = dung('MB D25B-Y').X, h2 = hvMoi(X), h3 = hvMoi(X), sau = tuanSau(1).ngay;
    const l = [hv, h2, h3].map((h) => chuyen(h, X, Y, sau));
    const id = get(`SELECT id FROM viec_nhan_tin WHERE class_id = ? AND loai != 'doi_gv' AND trang_thai = 'mo'`, Y).id as number;
    const ra = () => { const d = dongCn(id); return [hv, h2, h3].map((h) => !!d && khopTimViec(d, boDau(tenHv(h)).toLowerCase())); };
    bang([ra(), dongCn(id).count, dongCn(id).contextLabel], [[true, true, true], 3, `Chuyển lớp · từ ${get('SELECT code FROM classes WHERE id = ?', X).code}`], 'ba HV');
    xoaNho(); lenh.huyLenh(QL, l[1]);
    chay('UPDATE students SET archived_at = ? WHERE id = ?', TODAY, h3);
    bang(ra(), [true, false, false], 'huỷ, Lưu trữ');
  }));

  /* ------------------------------------------------------------------ b13 · máy tự huỷ quyết định */
  console.log('\nĐỢT 25b — b13: HV đã rời lớp cũ, máy tự huỷ quyết định chuyển lớp');
  check('D25b-13 · máy tự huỷ: GV lớp đến nhận y như khi có người bấm huỷ (đã đọc: tin không chuyển tới nữa; chưa đọc: số giảm); không còn ai thì gỡ', () => {
    /** `may` = máy tự huỷ khi tới tuần; ngược lại người ra lệnh bấm huỷ. Trả tin GVCN (đã đọc) và GV khác (chưa đọc) của lớp đến. */
    const chayThu = (may: boolean, caHai: boolean) => thu(() => {
      const { X, hv } = dung(), y = dung('MB D25B-Y'), h2 = hvMoi(X), sau = tuanSau(1).ngay;
      const l = [hv, h2].map((h) => chuyen(h, X, y.X, sau));
      chay(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB 'sap_nhan:*'`, NOW, y.A);
      const di = caHai ? [0, 1] : [0];
      if (may) {
        for (const i of di) chay(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE student_id = ? AND status = 'active'`, TODAY, [hv, h2][i]);
        if (!caHai) chay(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?`, addDays(sau, 7), l[1]);   // HV kia chưa tới tuần
        xoaNho(); bang(lenh.thiHanhLenhDenHan(sau).huy, di.length, 'máy huỷ');
      } else for (const i of di) { xoaNho(); lenh.huyLenh(QL, l[i]); }
      xoaNho();
      const tin = (u: number) => all(`SELECT title, read_at IS NOT NULL d FROM notifications WHERE user_id = ? AND (dedup_key GLOB 'sap_nhan:*' OR dedup_key GLOB 'khong-toi:*') ORDER BY title`, u).map((r) => [r.title.replace(/HV \d+/, 'HV'), r.d]);
      return [tin(y.A), tin(y.C)];
    });
    for (const caHai of [false, true]) {
      const nguoiHuy = chayThu(false, caHai);
      assert(nguoiHuy[0].some((x: any) => /không chuyển tới/.test(x[0])), `tiền đề: ${JSON.stringify(nguoiHuy)}`);
      bang(chayThu(true, caHai), nguoiHuy, caHai ? 'huỷ cả hai' : 'huỷ một');
    }
  });

  /* ------------------------------------------------------------------ b5 · dải Sắp nhận */
  const cdl: any = await import('../classes/daiChuyenLop.ts');
  const { chiaTheoHan } = await import('../../../shared/domain/viecSeGiao.ts');
  check('D25b-5 · dải Sắp nhận: HV vào hai tuần khác nhau thì mỗi tuần một đoạn, đúng lớp nguồn; ≤ 3 HV thì có tên', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y'), z = dung('MB D25B-Z'), h2 = hvMoi(x.X), [t1, t2] = [tuanSau(1).ngay, tuanSau(2).ngay];
    chuyen(x.hv, x.X, z.X, t2); chuyen(y.hv, y.X, z.X, t1);
    const doc = () => { xoaNho(); return cdl.daiLop(loadPrincipal(QL.userId), z.X, { pr: null, ft: true, ct: null }).sapNhan.dot.map((d: any) => [d.tuan, d.n, d.tuLop.map((l: any) => l.id), d.hv.map((h: any) => h.id)]); };
    bang(doc(), [[t1, 1, [y.X], [y.hv]], [t2, 1, [x.X], [x.hv]]], 'hai tuần');
    chuyen(h2, x.X, z.X, t1); chuyen(hvMoi(x.X), x.X, z.X, t2);
    bang(doc(), [[t1, 2, [y.X, x.X], []], [t2, 2, [x.X], []]], '4 HV: chỉ số');
  }));

  /* ------------------------------------------------------------------ b12 · panel chuyển lớp */
  check('D25b-12 · khối việc tự giao: việc có hai hạn thành hai dòng, mỗi dòng đúng người; cùng hạn thì một dòng', () => {
    const v = (vai: string, nguoi: string, han: string) => ({ viec: 'Bàn giao', vai, nguoi: [nguoi], han }), ten = (x: any) => x.nguoi.join(), h1 = addDays(T2, 3), h2 = addDays(T2, 6);
    bang(chiaTheoHan([{ viec: [v('GVCN', 'A', h2), v('', 'GV B', h1)], ai: 'A, GV B', han: h2 }], ten), [{ han: h1, ai: ['GV B'] }, { han: h2, ai: ['A'] }], 'một HV, hai hạn');
    bang(chiaTheoHan([{ viec: [v('GVCN', 'A', h1)], ai: 'GVCN A', han: h2 }, { viec: [], ai: 'GVCN C', han: h1 }, { viec: [], ai: 'Không tạo', han: null }], ten), [{ han: h1, ai: ['GVCN A', 'GVCN C'] }, { han: null, ai: ['Không tạo'] }], 'nhiều HV');
  });

  /* ------------------------------------------------------------------ b10 · hộp Lưu phân công */
  console.log('\nĐỢT 25b — b10: hộp Lưu phân công đếm như tin nhận lớp, kê đủ lớp');
  const caseMo = (sid: number, mon: string | null, chu: number | null) => Number(chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?,?,?,?, 'open', ?, 'teacher_report')`, sid, mon, mon ?? 'listening', chu, NOW).lastInsertRowid);
  const paMo = (cid: number, nguoiLam: number) => chay(`INSERT INTO case_interventions (case_id, kind, performer_user_id, status, created_at) VALUES (?, 'teaching_adjust', ?, 'started', ?)`, cid, nguoiLam, NOW);
  /** Số "nhận ngay" của từng người ở hộp · số ở tin nhận lớp của họ · số chờ nhận ở hộp · số Case chờ nhận thật. */
  const dmPc = await import('../../../shared/domain/phanCongGv.ts');
  const soNhan = (hop: any, us: number[]) => {
    const r = dmPc.casePaLuuPc(hop.cap, hop.nhanThem, true), cua = (loai: string, u: number) => r.filter((x) => x.loai === loai && x.ai[0] === u).reduce((n, x) => [n[0] + x.soCase, n[1] + x.soPa], [0, 0]);
    return us.map((u) => ({ hop: cua('nhan', u), tin: /(\d+) Case · (\d+) PA/.exec(tinNhan(u)[0] ?? '')?.slice(1).map(Number) ?? [0, 0], cho: cua('cho', u)[0], choThat: get(`SELECT COUNT(*) n FROM viec_han_lan WHERE loai = 'cho_nhan' AND nguoi_moi = ?`, u).n }));
  };
  check('D25b-10a · số Case, PA GV mới nhận ở hộp = số ở tin nhận lớp: có Case chưa có người, PA theo GVCN mới; Case GV cũ thả ra ghi riêng là chờ nhận', () => thu(() => {
    const { A, B, C, D, X, hv } = dung(), E = nguoi();
    caseMo(hv, 'reading', null); caseMo(hv, 'reading', null);      // về GV Reading mới
    caseMo(hv, null, null);                                          // về GVCN mới
    caseMo(hv, 'speaking', null);                                    // về A: không đổi ô, không có tin
    paMo(caseMo(hv, 'reading', C), C);                                        // C thả ra, B chọn nhận
    paMo(caseMo(hv, 'speaking', A), C);                              // PA của C, Case của A: C rời lớp
    paMo(caseMo(hv, null, D), C);                                    // PA Case không kỹ năng → GVCN mới
    const { hop } = luu(X, { reading: B, listening: E, gvcn: E });
    const n = soNhan(hop, [B, E]);
    for (const x of n) { bang(x.hop, x.tin, `hộp ≠ tin: ${JSON.stringify(n)}`); bang(x.cho, x.choThat, `chờ nhận: ${JSON.stringify(n)}`); }
    bang(n.map((x) => [x.hop, x.cho]), [[[2, 0], 1], [[1, 1], 0]], 'số từng người');
  }));
  check('D25b-10b · hộp kê đủ mọi lớp có đổi: ô Chưa có → B và A → Chưa có vẫn có dòng', () => thu(() => {
    const x = dung(), y = dung('MB D25B-Y');
    chay(`DELETE FROM teacher_assignments WHERE class_id = ? AND skill = 'reading'`, y.X); xoaNho();
    const r = pc.xemTruocLuu(QL, { lop: [{ classId: x.X, slots: doiO(x.X, { listening: x.B }).filter((s) => s.skill !== 'speaking') }, { classId: y.X, slots: [...slotsCua(y.X), { userId: y.B, skill: 'reading', isCore: false }] }] });
    bang(r.lop.map((l: any) => [l.cap.map((c: any) => c.nhan), l.doiKhac.map((c: any) => [c.nhan, c.nguoiCu, c.nguoiMoi])]), [[['L'], [['S', x.A, null]]], [[], [['R', null, y.B]]]], 'ô đổi từng lớp');
  }));
}
