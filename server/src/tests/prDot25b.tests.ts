/**
 * PHÉP KIỂM ĐỢT 25b — lớp, chuyển lớp, phân công, Cuối khoá (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ban-giao-dot-25b.md).
 */
export async function runPrDot25bTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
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
  check('D25b-2d · việc đang mở đã quá hạn: thêm cặp mới thì hạn không nằm trước hôm nay; lịch "Từ tuần" sau không đẩy hạn lùi', () => thu(() => {
    const { B, X } = dung();
    luu(X, { listening: B });
    const v = viecNt(X)[0], tuan = week.ensurePeriod(addDays(T2, 14)).id;
    luu(X, { reading: B }, true, { loai: 'tuan', tuanId: tuan });
    bang([viecNt(X).length, viecNt(X)[0].han], [1, v.han], 'lịch tuần sau: giữ hạn sớm');
    chay('UPDATE viec_nhan_tin SET han = ? WHERE id = ?', addDays(TODAY, -9), v.id);
    luu(X, { writing1: B }, true);
    bang([viecNt(X).length, viecNt(X)[0].han], [1, TODAY], 'việc quá hạn');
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
}
