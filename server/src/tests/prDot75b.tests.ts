/**
 * PHÉP KIỂM ĐỢT 75b (N577): một nút xác nhận mọi HV đã có nhận xét, ở phiếu Bàn giao chuyển lớp và phiếu Bàn giao đổi GV.
 * Ca máy chủ cuộn lại sau khi chạy; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot75bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t as any;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const gv: any = await import('../classes/banGiaoGv.ts');
  const xoaHv: any = await import('../students/xoaHocVien.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const { dongTinChuong, cauDong }: any = await import('../../../shared/domain/cauTin.ts');
  const { suKienHocVien }: any = await import('../students/suKien.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { chayTrongRequest, soCauSql, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_XAC_NHAN_NHIEU }: any = await import('./tocDoDuong.ts');
  console.log('\nĐỢT 75b: xác nhận cả phiếu bàn giao (N577)');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const dem = (fn: () => void): number => { const dau = soCauSql(); chayTrongRequest('GET', fn); return soCauSql() - dau; };

  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const HEAD = P.mbManager, NX = 'Chăm, ngại nói trước lớp. Mẹ theo sát.';
  let so = 0;
  const nguoi = () => loadPrincipal(accounts.createAccount(P.admin, { email: `d75b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d75b', fullName: `Thử D75B ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId);
  const lop = (o: Record<string, any> = {}) => {
    const start = addDays(T2, -28);
    const id = intake.createClass(P.admin, { code: `MB D75B-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u.userId, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hv = (l: number) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`).run(`D75B${++so}`, `HV D75B ${so}`, `hv d75b ${so}`, MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, l, addDays(TODAY, -20), NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, 'LT1', 'FT', ?, 'active', ?)`).run(sid, addDays(TODAY, -20), NOW);
    return sid;
  };
  /** Lớp X (GVCN G, GV Reading R) có `nx.length` HV chuyển sang Y (GVCN H); `nx[i]` = nhận xét đã lưu nháp. */
  const dungCl = (nx: (string | null)[]) => {
    const G = nguoi(), R = nguoi(), H = nguoi(), X = lop({ gvcn: G, reading: R }), Y = lop({ gvcn: H });
    const id = nx.map((chu) => Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvcn, han_gvbm, tao_luc, nhan_xet_chung)
      VALUES (?, ?, ?, 'chuyen_lop', 'giua_khoa', ?, ?, ?, 'cho', ?, ?, ?, ?)`).run(hv(X), X, Y, addDays(T2, 14), HEAD.userId, TODAY, addDays(TODAY, 5), addDays(TODAY, 5), NOW, chu).lastInsertRowid));
    xoaNho();
    return { G, R, H, X, Y, id };
  };
  const hvCua = (id: number) => one('SELECT student_id s FROM lenh_chuyen_lop WHERE id = ?', id).s as number;
  const xn = (id: number) => one('SELECT xac_nhan_boi AS boi, xac_nhan_luc AS luc, nhan_xet_chung AS nx FROM lenh_chuyen_lop WHERE id = ?', id);
  /** Lớp X: GV cũ A (GVCN, Listening) bàn giao Listening cho B; `co` = HV nào đã có góp ý. */
  const dungGv = (co: boolean[]) => {
    const A = nguoi(), B = nguoi(), X = lop({ gvcn: A, listening: A, reading: A }), sid = co.map(() => hv(X));
    xoaNho();
    pc.luuPhanCong(HEAD, { lop: [{ classId: X, slots: [{ userId: A.userId, skill: null, isCore: true }, { userId: A.userId, skill: 'reading', isCore: false }, { userId: B.userId, skill: 'listening', isCore: false }] }] }); xoaNho();
    const id = one('SELECT id FROM ban_giao_gv WHERE class_id = ?', X).id as number;
    const gop = (s: number, chu = 'Nghe ý chính tốt.') => { gv.ghiGopYGv(A, id, { studentId: s, mon: 'listening', noiDung: chu }); xoaNho(); };
    co.forEach((c, i) => { if (c) gop(sid[i]); });
    const tt = () => { xoaNho(); return one('SELECT trang_thai AS tt, xong_luc AS luc FROM ban_giao_gv WHERE id = ?', id); };
    /** HV nào đang là đã xác nhận, theo phiếu người dùng đọc. */
    const da = () => { xoaNho(); const m = new Map(gv.phieuBanGiaoGv(A, id).em.map((e: any) => [e.studentId, !!e.xacNhan])); return sid.map((s) => m.get(s)); };
    return { A, B, X, id, sid, gop, tt, da };
  };

  // ---------------------------------------------------------------- phiếu Bàn giao chuyển lớp
  check('75b-1 · chuyển lớp: xác nhận HV đã có nhận xét, HV thiếu ở lại; mỗi HV một sự kiện Hành trình, GV lớp mới nhận đủ tin', thu(() => {
    const x = dungCl([NX, 'ngắn', NX, null]);
    const r = bg.xacNhanNhieu(x.G, x.X, { ids: x.id });
    bang([r.xacNhan, r.thieu, r.daXong], [[x.id[0], x.id[2]], 2, 0], 'kết quả');
    bang(x.id.map((i) => xn(i).boi), [x.G.userId, null, x.G.userId, null], 'người xác nhận');
    bang(x.id.map((i) => xn(i).nx), [NX, 'ngắn', NX, null], 'nhận xét giữ nguyên');
    bang(x.id.map((i) => one('SELECT COUNT(*) n FROM journey_events WHERE dedup_key = ?', `ban_giao:${i}`).n), [1, 0, 1, 0], 'Hành trình');
    bang(all(`SELECT hv FROM notifications WHERE user_id = ? AND dedup_key LIKE 'ban_giao_xong:%' ORDER BY id`, x.H.userId).map((y) => JSON.parse(y.hv)), [[x.id[0], x.id[2]].map(hvCua)], 'GV lớp mới: một tin cho cả lần bấm');
    const chup = JSON.parse(one('SELECT tu_dien t FROM lenh_chuyen_lop WHERE id = ?', x.id[0]).t);
    assert(chup.tuDien && Array.isArray(chup.gvbmChuaBanGiao), 'chụp phần tự điền như xác nhận từng HV');
  }));

  check('75b-2 · chuyển lớp: hai người cùng xác nhận thì HV người kia vừa xác nhận được bỏ qua, không đè nhận xét; bấm đôi không ghi hai lần', thu(() => {
    const x = dungCl([NX, NX, NX]);
    bg.xacNhanBanGiao(HEAD, x.id[1], 'Head viết nhận xét của Head cho HV này.'); xoaNho();
    const truoc = xn(x.id[1]);
    const r = bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); xoaNho();
    bang([r.xacNhan, r.daXong], [[x.id[0], x.id[2]], 1], 'kết quả');
    bang(xn(x.id[1]), truoc, 'HV của Head');
    const lai = bg.xacNhanNhieu(x.G, x.X, { ids: x.id });
    bang([lai.xacNhan, lai.daXong], [[], 3], 'bấm đôi');
    bang(one(`SELECT COUNT(*) n FROM journey_events WHERE ref_table = 'lenh_chuyen_lop' AND ref_id IN (${x.id})`).n, 3, 'mỗi HV một sự kiện');
  }));

  check('75b-3 · chuyển lớp: Hoàn tác một lần trả đúng HV của lần bấm; HV xác nhận từ trước và HV người khác vừa sửa thì giữ', thu(() => {
    const x = dungCl([NX, NX, NX, NX]);
    bg.xacNhanBanGiao(x.G, x.id[0], NX); xoaNho();
    const r = bg.xacNhanNhieu(x.G, x.X, { ids: x.id.slice(1) }); xoaNho();
    conn.prepare('UPDATE lenh_chuyen_lop SET nhan_xet_chung = ?, sua_luc = ? WHERE id = ?').run('Head sửa lại sau khi đã xác nhận.', new Date(Date.now() + 5000).toISOString(), x.id[3]);
    const ht = bg.hoanTacXacNhanNhieu(x.G, x.X, { ids: x.id, luc: r.luc }); xoaNho();
    bang([ht.traLai, ht.giu], [2, 2], 'số HV');
    bang(x.id.map((i) => !!xn(i).luc), [true, false, false, true], 'đã xác nhận');
    bang(x.id.map((i) => xn(i).nx), [NX, NX, NX, 'Head sửa lại sau khi đã xác nhận.'], 'nhận xét còn đủ');
    bang(bg.hoanTacXacNhanNhieu(x.G, x.X, { ids: x.id, luc: r.luc }).traLai, 0, 'hoàn tác lần nữa');
  }));

  check('75b-4 · chuyển lớp: GV bộ môn, GVCN lớp khác không xác nhận, không hoàn tác được; mã HV của lớp khác thì 404 và không ghi gì', thu(() => {
    const x = dungCl([NX, NX]), y = dungCl([NX]);
    for (const p of [x.R, x.H, y.G]) bang([ma(() => bg.xacNhanNhieu(p, x.X, { ids: x.id })), ma(() => bg.xacNhanNhieu(p, x.X, {})), ma(() => bg.hoanTacXacNhanNhieu(p, x.X, {}))], [403, 403, 403], 'ngoài quyền');
    bang(ma(() => bg.xacNhanNhieu(x.G, x.X, { ids: [x.id[0], y.id[0]] })), 404, 'lẫn HV lớp khác');
    bang([...x.id, ...y.id].map((i) => xn(i).luc), [null, null, null], 'không ghi gì');
    for (const ids of [undefined, [], ['a'], 'x']) bang(ma(() => bg.xacNhanNhieu(x.G, x.X, { ids })), 400, `ids ${JSON.stringify(ids)}`);
  }));

  check('75b-5 · chuyển lớp: GVCN cũ chỉ xác nhận HV có quyết định ra lúc mình giữ lớp', thu(() => {
    const x = dungCl([NX, NX]);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND is_core = 1`).run(TODAY, x.X);
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?').run(addDays(TODAY, -3), x.id[0]); xoaNho();
    const G = loadPrincipal(x.G.userId);
    bang(ma(() => bg.xacNhanNhieu(G, x.X, { ids: x.id })), 403, 'có HV của GVCN mới'); xoaNho();
    bang(bg.xacNhanNhieu(G, x.X, { ids: [x.id[0]] }).xacNhan, [x.id[0]], 'HV của mình');
  }));

  // ---------------------------------------------------------------- phiếu Bàn giao đổi GV
  check('75b-6 · đổi GV: xác nhận một phần, HV thiếu góp ý ở lại, phiếu còn mở; xác nhận nốt thì phiếu xong', thu(() => {
    const x = dungGv([true, true, false]);
    const r = gv.xacNhanHvGv(x.A, x.id, { ids: x.sid });
    bang([[...r.xacNhan].sort(), r.thieu, r.daXong], [[x.sid[0], x.sid[1]].sort(), 1, 0], 'lần một');
    bang([x.tt().tt, x.da()], ['mo', [true, true, false]], 'phiếu còn mở');
    x.gop(x.sid[2]);
    const r2 = gv.xacNhanHvGv(x.A, x.id, { ids: x.sid });
    bang([r2.xacNhan, r2.daXong], [[x.sid[2]], 2], 'lần hai');
    bang([x.tt().tt, x.da()], ['xong', [true, true, true]], 'phiếu xong');
    const p = gv.phieuBanGiaoGv(loadPrincipal(x.B.userId), x.id);
    assert(p.em.length === 3 && p.em.every((e: any) => e.tuDien && !('xn' in e.tuDien)), 'GV mới đọc đủ HV, bản chụp sạch');
  }));

  check('75b-7 · đổi GV: Hoàn tác lần bấm sau cùng chỉ trả HV của lần đó; góp ý còn nguyên; HV có góp ý người khác vừa sửa thì giữ', thu(() => {
    const x = dungGv([true, true, false, false]);
    gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(0, 2) }); xoaNho();
    x.gop(x.sid[2]); x.gop(x.sid[3]);
    const r = gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(2) }); xoaNho();
    bang([x.tt().tt, ma(() => gv.hoanTacMoLaiBanGiaoGv(x.A, x.id))], ['xong', 409], 'xong');
    conn.prepare('UPDATE ban_giao_gv_em SET noi_dung = ?, nguoi_ghi = ?, ghi_luc = ? WHERE ban_giao_id = ? AND student_id = ?').run('Head sửa', HEAD.userId, new Date(Date.now() + 5000).toISOString(), x.id, x.sid[3]);
    const ht = gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: x.sid, luc: r.luc });
    bang([ht.traLai, ht.giu], [1, 3], 'số HV');
    bang([x.tt(), x.da()], [{ tt: 'mo', luc: null }, [true, true, false, true]], 'phiếu mở lại, HV khác giữ');
    bang(one('SELECT COUNT(*) n FROM ban_giao_gv_em WHERE ban_giao_id = ?', x.id).n, 4, 'góp ý còn đủ');
  }));

  check('75b-8 · đổi GV: nút xác nhận cả phiếu như cũ vẫn chặn khi thiếu, vẫn xong khi đủ, gộp với HV đã xác nhận trước; hoàn tác trả đúng phần của lần đó', thu(() => {
    const x = dungGv([true, true, false]);
    gv.xacNhanHvGv(HEAD, x.id, { ids: [x.sid[0]] }); xoaNho();
    bang(ma(() => gv.xacNhanBanGiaoGv(x.A, x.id)), 400, 'còn thiếu'); xoaNho();
    x.gop(x.sid[2]);
    const r = gv.xacNhanBanGiaoGv(x.A, x.id);
    bang([x.tt().tt, [...r.xacNhan].sort()], ['xong', [x.sid[1], x.sid[2]].sort()], 'xong');
    gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: r.xacNhan, luc: r.luc });
    bang([x.tt().tt, x.da()], ['mo', [true, false, false]], 'HV của Head giữ');
  }));

  check('75b-8b · đổi GV: đã Mở lại rồi xác nhận một phần thì Hoàn tác Mở lại không đè lên phần vừa xác nhận', thu(() => {
    const x = dungGv([true, true]);
    gv.xacNhanBanGiaoGv(x.A, x.id); xoaNho(); gv.moLaiBanGiaoGv(x.A, x.id); xoaNho();
    bang(x.da(), [false, false], 'mở lại');
    gv.xacNhanHvGv(HEAD, x.id, { ids: [x.sid[0]] }); xoaNho();
    bang([ma(() => gv.hoanTacMoLaiBanGiaoGv(x.A, x.id)), x.tt().tt, x.da()], [409, 'mo', [true, false]], 'giữ phần Head vừa xác nhận');
  }));

  check('75b-9 · đổi GV: người ngoài quyền 403, HV ngoài phiếu 404, phiếu người kia vừa xác nhận hết 409; không ghi gì', thu(() => {
    const x = dungGv([true, true]), y = dungGv([true]);
    for (const p of [x.B, y.A]) bang([ma(() => gv.xacNhanHvGv(p, x.id, { ids: x.sid })), ma(() => gv.xacNhanHvGv(p, x.id, {})), ma(() => gv.hoanTacXacNhanHvGv(p, x.id, {}))], [403, 403, 403], 'ngoài quyền');
    bang(ma(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0], y.sid[0]] })), 404, 'HV ngoài phiếu');
    bang([x.tt().tt, x.da()], ['mo', [false, false]], 'không ghi gì');
    gv.xacNhanBanGiaoGv(HEAD, x.id); xoaNho();
    bang(ma(() => gv.xacNhanHvGv(x.A, x.id, { ids: x.sid })), 409, 'đã xong');
  }));

  check('75b-10 · Hành trình: phiếu đổi GV xác nhận một phần thì HV chưa xác nhận vẫn có dòng Bàn giao', thu(() => {
    const x = dungGv([true, false]);
    gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] }); xoaNho();
    bang(x.sid.map((s) => { xoaNho(); return suKienHocVien(HEAD, s, null).moc.some((m: any) => m.loai === 'doi_gv' && m.banGiao); }), [true, true], 'dòng Bàn giao của từng HV');
  }));

  check('75b-11 · tốc độ: số câu không tăng theo số HV, cả xác nhận lẫn hoàn tác, hai loại phiếu', thu(() => {
    const m = dungCl([NX]), x = dungCl(Array.from({ length: 10 }, () => NX)), y = dungCl(Array.from({ length: 20 }, () => NX)), a = dungGv([true, true, false]), b = dungGv([...Array.from({ length: 12 }, () => true), false]);
    const le = dem(() => bg.xacNhanBanGiao(m.G, m.id[0], NX));
    let r: any; const nhieu = dem(() => { r = bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); });
    const lui = dem(() => bg.hoanTacXacNhanNhieu(x.G, x.X, { ids: r.xacNhan, luc: r.luc }));
    const nhieu20 = dem(() => { r = bg.xacNhanNhieu(y.G, y.X, { ids: y.id }); });
    let ht: any; const lui20 = dem(() => { ht = bg.hoanTacXacNhanNhieu(y.G, y.X, { ids: r.xacNhan, luc: r.luc }); });
    bang([r.xacNhan.length, ht.traLai], [20, 20], 'đủ 20 HV');
    const g3 = dem(() => gv.xacNhanHvGv(a.A, a.id, { ids: a.sid.slice(0, 2) })), g12 = dem(() => gv.xacNhanHvGv(b.A, b.id, { ids: b.sid.slice(0, 12) }));
    console.log(`    (lẻ ${le} · 10 HV ${nhieu} · 20 HV ${nhieu20} · hoàn tác ${lui}, ${lui20} · đổi GV 2 HV ${g3}, 12 HV ${g12})`);
    assert(nhieu20 - nhieu <= 2 && lui20 - lui <= 2, `chuyển lớp tăng theo số HV: ${nhieu} → ${nhieu20}, hoàn tác ${lui} → ${lui20}`);
    assert(nhieu20 <= TRAN_XAC_NHAN_NHIEU.chuyenLop && lui20 <= TRAN_XAC_NHAN_NHIEU.hoanTac, `chuyển lớp: 20 HV ${nhieu20}, hoàn tác ${lui20}`);
    assert(g12 === g3 && g12 <= TRAN_XAC_NHAN_NHIEU.doiGv, `đổi GV: ${g3}, ${g12}`);
  }));

  // ---------------------------------------------------------------- sửa sau rà mã
  check('75b-15 · đổi GV: đã xác nhận rồi việc thêm môn thì HV đó về chưa xác nhận, kể cả khi góp ý môn mới đã ghi; xác nhận lại có dấu lần bấm để hoàn tác', thu(() => {
    const x = dungGv([true, true]);
    gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] }); xoaNho();
    pc.luuPhanCong(HEAD, { lop: [{ classId: x.X, slots: [{ userId: x.A.userId, skill: null, isCore: true }, { userId: x.A.userId, skill: 'speaking', isCore: false }, { userId: x.B.userId, skill: 'reading', isCore: false }, { userId: x.B.userId, skill: 'listening', isCore: false }] }] }); xoaNho();
    bang(all(`SELECT mon FROM ban_giao_gv_mon WHERE ban_giao_id = ? AND trang_thai = 'mo' ORDER BY mon`, x.id).map((r) => r.mon), ['listening', 'reading'], 'tiền đề: một phiếu hai môn');
    for (const s of x.sid) { gv.ghiGopYGv(x.A, x.id, { studentId: s, mon: 'reading', noiDung: 'Đọc chậm.' }); xoaNho(); }
    bang(x.da(), [false, false], 'thêm môn thì chưa xác nhận');
    const r = gv.xacNhanHvGv(x.A, x.id, { ids: x.sid }); xoaNho();
    bang([[...r.xacNhan].sort(), x.tt().tt], [[...x.sid].sort(), 'xong'], 'xác nhận lại cả hai');
    gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: r.xacNhan, luc: r.luc });
    bang([x.tt().tt, x.da()], ['mo', [false, false]], 'hoàn tác');
  }));

  check('75b-16 · đổi GV: mọi HV đã xác nhận từ trước rồi mới đóng phiếu, Hoàn tác chỉ mở phiếu, giữ xác nhận của từng người; người khác, lần khác không lui được', thu(() => {
    const x = dungGv([true, true, false]);
    gv.xacNhanHvGv(HEAD, x.id, { ids: [x.sid[0]] }); xoaNho(); gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[1]] }); xoaNho();
    conn.prepare(`UPDATE enrollments SET status = 'ended' WHERE student_id = ?`).run(x.sid[2]); xoaNho();
    bang([gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(0, 2) }).xacNhan, x.tt().tt], [[], 'mo'], 'nút nhóm không đóng phiếu khi không chốt thêm HV nào');
    const r = gv.xacNhanBanGiaoGv(x.A, x.id); xoaNho();
    bang([r.xacNhan, x.tt().tt], [[], 'xong'], 'đóng phiếu');
    bang([ma(() => gv.hoanTacXacNhanHvGv(HEAD, x.id, { ids: [], luc: r.luc })), ma(() => gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: [], luc: 'khác' }))], [409, 409], 'không phải lần bấm của mình'); xoaNho();
    gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: [], luc: r.luc });
    bang([x.tt(), x.da().slice(0, 2)], [{ tt: 'mo', luc: null }, [true, true]], 'giữ xác nhận');
  }));

  check('75b-17 · chuyển lớp: phiếu ghi HV nào người xem xác nhận được; GVCN cũ còn dạy một môn chỉ được HV của mình, GVCN mới không tick sẵn phần GVCN cũ', thu(() => {
    const x = dungCl([NX, NX]), moi = nguoi();
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND is_core = 1`).run(TODAY, x.X);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,?,'active',?), (?,?,'listening',0,'2026-01-01','active',?)`).run(moi.userId, x.X, TODAY, NOW, x.G.userId, x.X, NOW);
    conn.prepare('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?').run(addDays(TODAY, -3), x.id[0]);
    const doc = (u: number) => { xoaNho(); const ds = bg.phieuBanGiao(loadPrincipal(u), { lopNguonId: x.X }).ds; return x.id.map((i) => { const e = ds.find((y: any) => y.lenhId === i); return [e.xacNhanDuoc, e.cuaGvcnCu]; }); };
    bang(doc(x.G.userId), [[true, false], [false, false]], 'GVCN cũ');
    bang(doc(moi.userId), [[true, true], [true, false]], 'GVCN mới');
    bang(doc(HEAD.userId), [[true, false], [true, false]], 'Head');
  }));

  check('75b-18 · một lần bấm xác nhận ba HV: Head một tin, GV lớp mới một tin, đủ HV; mở lại một HV thì tin bớt đúng HV đó, không bật lại; còn một HV thì ghi tên', thu(() => {
    const x = dungCl([NX, NX, NX]), sid = x.id.map(hvCua), head = headCua(MB), code = one('SELECT code FROM classes WHERE id = ?', x.X).code, den = one('SELECT code FROM classes WHERE id = ?', x.Y).code;
    bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); xoaNho();
    const tin = () => [[head, 'ban_giao_xn:'], [x.H.userId, 'ban_giao_xong:']].map(([u, k]) => all(`SELECT title, hv, read_at d FROM notifications WHERE user_id = ? AND dedup_key LIKE ? AND hv LIKE ?`, u, `${k}%`, `%${sid[2]}%`).map((r) => [r.title, JSON.parse(r.hv), !!r.d]));
    bang(tin(), [[[`${x.G.fullName} đã xác nhận bàn giao 3 HV · ${code}`, sid, false]], [[`Đã có bàn giao · 3 HV · ${code} → ${den}`, sid, false]]], 'một lần bấm');
    conn.prepare(`UPDATE notifications SET read_at = ? WHERE hv = ?`).run(NOW, JSON.stringify(sid));
    bg.moLaiBanGiao(x.G, x.id[0]); xoaNho();
    bang(tin().map((t) => t.map((r) => r.slice(1))), [[[sid.slice(1), true]], [[sid.slice(1), true]]], 'mở lại một HV');
    bg.moLaiBanGiao(x.G, x.id[1]); xoaNho();
    const ten = one('SELECT full_name t FROM students WHERE id = ?', sid[2]).t;
    bang(tin().map((t) => t[0][0]), [`${x.G.fullName} đã xác nhận bàn giao ${ten} · ${code}`, `Đã có bàn giao · ${ten} · ${code} → ${den}`], 'còn một HV');
  }));

  check('75b-18b · Đợt 92: hai lần bấm xác nhận là hai tin cho Head, hai tin cho GV lớp mới; tin trước đã đọc thì giữ nguyên; gọi lại cùng HV không thêm tin', thu(() => {
    const x = dungCl([NX, NX, NX, NX]), sid = x.id.map(hvCua), head = headCua(MB);
    const tin = () => [[head, 'ban_giao_xn:'], [x.H.userId, 'ban_giao_xong:']].map(([u, k]) => all(`SELECT * FROM notifications WHERE user_id = ? AND dedup_key LIKE ? AND EXISTS (SELECT 1 FROM json_each(hv) j WHERE j.value IN (${sid})) ORDER BY id`, u, `${k}%`));
    bg.xacNhanNhieu(x.G, x.X, { ids: x.id.slice(0, 2) }); xoaNho();
    conn.prepare(`UPDATE notifications SET read_at = ? WHERE hv = ?`).run(NOW, JSON.stringify(sid.slice(0, 2))); const truoc = JSON.stringify(tin());
    bg.xacNhanNhieu(x.G, x.X, { ids: x.id.slice(2) }); xoaNho();
    bang(tin().map((t) => t.map((r) => [JSON.parse(r.hv), !!r.read_at])), [0, 1].map(() => [[sid.slice(0, 2), true], [sid.slice(2), false]]), 'hai lần bấm');
    bang(JSON.stringify(tin().map((t) => t.slice(0, 1))), truoc, 'tin lần đầu');
    bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); xoaNho(); bang(tin().map((t) => t.length), [2, 2], 'gọi lại');
  }));

  check('75b-18c · Đợt 92: HV trong tin nhiều HV đã bị xoá hẳn: Mở lại, Huỷ quyết định của HV kia vẫn lưu, tin còn đúng HV còn lại, hết HV thì gỡ', thu(() => {
    const x = dungCl([NX, NX, NX]), sid = x.id.map(hvCua), head = headCua(MB);
    bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); xoaNho();
    const tin = () => [[head, 'ban_giao_xn:'], [x.H.userId, 'ban_giao_xong:']].map(([u, k]) => all(`SELECT hv FROM notifications WHERE user_id = ? AND dedup_key LIKE ? AND EXISTS (SELECT 1 FROM json_each(hv) j WHERE j.value IN (${sid}))`, u, `${k}%`).map((r) => JSON.parse(r.hv)));
    xoaHv.xoaHocVien(loadPrincipal(HEAD.userId), sid[2]); xoaNho();
    assert(!one('SELECT 1 FROM lenh_chuyen_lop WHERE id = ?', x.id[2]), 'tiền đề: dòng quyết định đã mất');
    bg.moLaiBanGiao(x.G, x.id[0]); xoaNho(); bang(tin(), [[[sid[1]]], [[sid[1]]]], 'mở lại một HV');
    bg.moLaiBanGiao(x.G, x.id[1]); xoaNho(); bang(tin(), [[], []], 'hết HV');
  }));

  check('75b-19 · đổi GV: HV vừa rời lớp thì bỏ qua, HV khác vẫn xác nhận; HV chưa từng ở lớp thì 404', thu(() => {
    const x = dungGv([true, true, true]), y = dungGv([true]);
    conn.prepare(`UPDATE enrollments SET status = 'ended' WHERE student_id = ?`).run(x.sid[1]); xoaNho();
    bang(ma(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0], y.sid[0]] })), 404, 'HV lớp khác');
    bang(gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(0, 2) }).xacNhan, [x.sid[0]], 'HV còn ở lớp');
  }));

  check('75b-20 · chuyển lớp: hoàn tác rồi xác nhận, hoàn tác lại thì tin "mở lại" không lặp tên HV', thu(() => {
    const x = dungCl([NX, NX]);
    for (let i = 0; i < 2; i++) { const r = bg.xacNhanNhieu(HEAD, x.X, { ids: x.id }); xoaNho(); bg.hoanTacXacNhanNhieu(HEAD, x.X, { ids: x.id, luc: r.luc }); xoaNho(); }
    const t = all(`SELECT title FROM notifications WHERE dedup_key GLOB ?`, `gv:ban_giao:${x.X}:sua:*`).map((y) => y.title as string);
    assert(t.length > 0 && t.every((s) => (s.match(/mở lại bàn giao/g) ?? []).length === 2), `tin: ${JSON.stringify(t)}`);
    bang(one(`SELECT COUNT(*) n FROM journey_events WHERE ref_table = 'lenh_chuyen_lop' AND ref_id IN (${x.id}) AND dedup_key GLOB 'ban_giao:*:mo_lai:*'`).n, 4, 'Hành trình cũ giữ làm lịch sử');
    bang(one(`SELECT COUNT(*) n FROM notifications WHERE dedup_key IN (${x.id.flatMap((i) => [`'ban_giao_xn:${i}'`, `'ban_giao_xong:${i}'`])}) OR dedup_key LIKE 'ban_giao_xn:${x.X}:%' OR dedup_key LIKE 'ban_giao_xong:${x.X}:%'`).n, 0, 'tin đã thu hồi');
  }));

  await checkAsync('75b-22 · chuyển lớp qua Turso giả: gửi gộp ghi đúng như gửi từng câu, cả xác nhận lẫn hoàn tác; số lượt mạng không theo số HV', async () => {
    const { moKhungGhiGop }: any = await import('./khungGhiGop.ts');
    const { createSession, datGocNhin }: any = await import('../auth.ts');
    const [lopTu, lopDen] = all(`SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'active' ORDER BY (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') DESC, c.id LIMIT 2`, MB).map((r) => r.id as number);
    const hvs = all(`SELECT s.id FROM students s WHERE s.branch_id = ? AND s.status = 'active' ORDER BY s.id LIMIT 30`, MB).map((r) => r.id as number);
    assert(hvs.length === 30, 'tiền đề: đủ 30 HV');
    const ai = createSession(HEAD.userId); datGocNhin(ai, 'manager');
    const k = await moKhungGhiGop(t, 'dot75b');
    try {
      const dau = one('SELECT COALESCE(MAX(id), 0) + 1000 AS n FROM lenh_chuyen_lop').n as number;
      for (const b of [k.moi, k.cu]) hvs.forEach((s, i) => b.tep.prepare(`INSERT INTO lenh_chuyen_lop (id, student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvcn, han_gvbm, tao_luc, nhan_xet_chung)
        VALUES (?,?,?,?,'chuyen_lop','giua_khoa',?,?,?,'cho',?,?,?,?)`).run(dau + i, s, lopTu, lopDen, addDays(T2, 14), HEAD.userId, TODAY, addDays(TODAY, 5), addDays(TODAY, 5), NOW, NX));
      const luot: number[] = [], so: number[] = [];
      const { sai, ma } = await k.chayDoi(async (lam: any) => {
        for (const ids of [hvs.slice(0, 10), hvs.slice(10)].map((ds, i) => ds.map((_, j) => dau + i * 10 + j))) {
          const url = `/classes/${lopTu}/ban-giao/xac-nhan`, [a, b] = await lam({ ai, method: 'POST', url, body: { ids } });
          const kq = [a, b].map((r: any) => JSON.parse(r.than));
          /* Dấu lần bấm mỗi bản một khác: hoàn tác gọi riêng từng bản. */
          const ht = [await k.goi(k.moi, { ai, method: 'POST', url: `${url}/hoan-tac`, body: { ids, luc: kq[0].luc } }), await k.goi(k.cu, { ai, method: 'POST', url: `${url}/hoan-tac`, body: { ids, luc: kq[1].luc } })];
          so.push(kq[0].xacNhan?.length, JSON.parse(ht[0].than).traLai, JSON.parse(ht[1].than).traLai);
          luot.push(a.luot, ht[0].luot);
        }
      });
      console.log(`      lượt mạng: 10 HV ${luot[0]}, hoàn tác ${luot[1]} · 20 HV ${luot[2]}, hoàn tác ${luot[3]}`);
      bang([sai, ma, so], [[], { 200: 2 }, [10, 10, 10, 20, 20, 20]], 'hai đường ghi');
      assert(luot[2] - luot[0] <= 2 && luot[3] - luot[1] <= 2, `lượt mạng tăng theo số HV: ${luot}`);
    } finally { k.dong(); }
  });

  // ---------------------------------------------------------------- web
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  try {
    const may = { cl: null as any, gv: null as any, hong: null as RegExp | null, traLoi: null as any };
    web = await napWebThiThat(async (m, u) => {
      if (may.hong?.test(u)) return { ma: 500, than: { error: 'hỏng' } };
      if (m === 'GET') return { ma: 200, than: /^\/ban-giao-gv|^\/lenh-chuyen/.test(u) ? JSON.parse(JSON.stringify(/ban-giao-gv/.test(u) ? may.gv : may.cl)) : [] };
      return { ma: 200, than: may.traLoi ?? { ok: true } };
    }, TODAY, `export { BanGiaoPanel } from './web/src/modules/classes/BanGiaoPanel.tsx'; export { BanGiaoGvPanel } from './web/src/modules/classes/BanGiaoGvPanel.tsx';`);
    const S = web.S, nghi = async () => { for (let i = 0; i < 6; i++) do await new Promise((r) => setTimeout(r, 0)); while (S.dang); };
    const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
    const nut = (cay: any, re: RegExp) => timPt([cay, cay.props.chan?.phu, cay.props.chan?.chinh], (y) => y.type === 'button' && re.test(chu(y.props.children)))[0];
    const hang = (cay: any) => timPt(cay, (y) => typeof y.props.ten === 'string' && typeof y.props.onMo === 'function');
    const tich = (cay: any) => timPt(cay, (y) => typeof y.props.co === 'boolean' && typeof y.props.onDoi === 'function').filter((y) => y.props.co);
    const em = (id: number, o: object = {}) => ({ lenhId: id, studentId: id, ten: `HV ${id}`, maHv: '', huong: 'chuyen_lop', trangThaiLenh: 'cho', lopDich: { id: 2, code: 'Y' }, tuan: T2, ngayXemLai: null, dot: T2, hanGvbm: null, hanGvcn: addDays(TODAY, 5), hanMacDinh: addDays(TODAY, 5),
      phieu: { khoa: 'dang' }, soMonDaGhi: 0, soMon: 0, tuDien: null, tuDienDaChup: false, mon: [], writingCu: null, nhanXetChung: NX, diemMon: null, xacNhan: null, gvbmChuaBanGiao: [], suaDuoc: false, gvcnCung: false, monBo: [], xacNhanDuoc: true, cuaGvcnCu: false, ...o });
    const cl = (ds: any[]) => ({ lop: { id: 7, code: 'X', ct: 'FT', ft: true, mon: [] }, homNay: TODAY, nguoiXem: { gvcn: true, qlThay: false, monGhi: [], monDay: [], xacNhan: true, xemTuNguon: true, ql: false, suaPhieu: false, lamThay: null },
      tong: ds.length, daXacNhan: 0, dot: [{ tuan: T2, tong: ds.length, daXacNhan: 0 }], hanGvcn: null, hanGvcnEm: null, theoMon: [], ds });
    /** Khung giả chỉ vẽ một lớp: gọi thẳng thân phiếu (thành phần con của panel) với props của nó. */
    const than = (goc: any) => { const p = [goc].flat()[0]; return p.props?.dto ? p.type(p.props) : p; };
    const di: string[] = [];
    const moCl = (tiep = false) => web!.mo((m) => than(m.BanGiaoPanel({ classId: 7, onClose() {}, onDone() { di.push('xong'); }, ...(tiep ? { onTiep() { di.push('tiep'); } } : {}) })));
    const moGv = (tiep = false) => web!.mo((m) => than(m.BanGiaoGvPanel({ id: 5, onClose() {}, onDone() { di.push('xong'); }, ...(tiep ? { onTiep() { di.push('tiep'); } } : {}) })));

    await checkAsync('75b-12 · web, chuyển lớp: nút ghi đúng số HV đủ nhận xét, bỏ chọn thì bớt và không gửi HV đó; ít hơn 2 HV thì vẫn có ô chọn (Đợt 89)', async () => {
      may.cl = cl([em(1), em(2), em(3), em(4, { nhanXetChung: 'ngắn' })]); may.traLoi = { xacNhan: [1, 3], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(); let v = await ve();
      assert(nut(v, /^Xác nhận 3 HV$/), `nút 3 HV: ${chu(v.props.chan?.chinh)}`); bang(hang(v).map((h: any) => tich(h.props.chon).length), [0, 1, 1, 1], 'ô chọn: HV thiếu (nhóm đầu, Đợt 77c) không có ô');
      tich(hang(v).find((h: any) => h.props.id === 2).props.chon)[0].props.onDoi(); v = await ve();
      nut(v, /^Xác nhận 2 HV$/).props.onClick(); await nghi();
      bang(S.gui, [{ m: 'POST', u: '/classes/7/ban-giao/xac-nhan', b: { ids: [1, 3] } }], 'gửi');
      assert(/Đã xác nhận 2 HV/.test(JSON.stringify(S.toast)) && /còn 1 HV thiếu nhận xét/.test(JSON.stringify(S.toast)), `câu báo: ${JSON.stringify(S.toast)}`);
      may.cl = cl([em(1), em(4, { nhanXetChung: null })]); v = await moCl()();
      assert(nut(v, /^Xác nhận 1 HV$/) && hang(v).flatMap((h: any) => tich(h.props.chon)).length === 1, 'một HV đủ: một ô chọn');
    });

    await checkAsync('75b-13 · web, chuyển lớp: chữ đang gõ lưu xong mới xác nhận; HV lưu lỗi ở lại, không gửi', async () => {
      may.cl = cl([em(1), em(2), em(3)]); may.traLoi = { xacNhan: [2, 3], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(); let v = await ve();
      hang(v)[0].props.onMo(); v = await ve();   // Đợt 77c: HV nào cũng đủ nhận xét thì không mở sẵn
      const o = timPt(v, (y) => y.type === 'textarea')[0];
      o.props.onChange({ target: { value: `${NX} Thêm.` } }); v = await ve();
      may.hong = /nhan-xet-nhap/;
      try {
        timPt(v, (y) => y.type === 'textarea')[0].props.onBlur(); nut(v, /^Xác nhận 3 HV$/).props.onClick(); await nghi();
        bang(S.gui.filter((g: any) => g.m === 'POST').map((g: any) => g.b), [{ ids: [2, 3] }], 'chỉ HV lưu được');
        bang(S.gui.at(-1).m, 'POST', 'lưu trước, xác nhận sau');
      } finally { may.hong = null; }
    });

    await checkAsync('75b-13b · web, chuyển lớp: phiếu còn nhóm chờ, mở HV đã xác nhận thì vẫn có Mở lại, sửa chữ thì có Lưu', async () => {
      may.cl = cl([em(1), em(2), em(3, { xacNhan: { boi: 'A', luc: NOW, thay: false }, suaDuoc: true })]);
      const ve = moCl();
      hang(await ve()).find((h: any) => h.props.id === 3).props.onMo(); let v = await ve();
      assert(nut(v, /^Mở lại$/) && nut(v, /^Xác nhận 2 HV$/), 'Mở lại cạnh nút nhóm');
      timPt(v, (y) => y.type === 'textarea')[0].props.onChange({ target: { value: `${NX} Sửa.` } }); v = await ve();
      assert(nut(v, /^Mở lại$/) && nut(v, /^Lưu$/), 'Mở lại và Lưu');
    });

    await checkAsync('75b-14 · web, đổi GV: còn HV thiếu vẫn xác nhận được phần đủ; HV đã xác nhận không còn ô chọn', async () => {
      const e = (id: number, chuG: string | null, x: string | null = null) => ({ studentId: id, ten: `HV ${id}`, tuDien: null, gopY: { listening: chuG ? { noiDung: chuG, nguoiGhi: 'A', ghiLuc: NOW, dienThay: false } : null }, xacNhan: x });
      const phieu = (ds: any[]) => ({ id: 5, lop: { id: 7, code: 'X', ct: 'FT' }, nguoiCu: { id: 1, ten: 'A' }, cot: [{ mon: 'listening', nhan: 'L', ten: 'Listening', nguoiMoi: { id: 2, ten: 'B' } }], han: addDays(TODAY, 5), hieuLuc: TODAY, trangThai: 'mo', homNay: TODAY, nhanXetChung: null, xacNhan: null,
        em: ds, nguoiXem: { viet: true, xacNhan: true, thay: false, lamThay: null, moLai: false }, viecChinh: null });
      may.gv = phieu([e(1, 'a'), e(2, 'b'), e(3, null), e(4, 'd', NOW)]); may.traLoi = { xacNhan: [1, 2], thieu: 0, daXong: 0, conThieu: 1, luc: 'L' };
      const ve = moGv(); let v = await ve();
      bang(hang(v).map((h: any) => tich(h.props.chon).length), [0, 1, 1], 'ô chọn');
      nut(v, /^Xác nhận 2 HV$/).props.onClick(); await nghi();
      bang(S.gui, [{ m: 'POST', u: '/ban-giao-gv/5/xac-nhan-hv', b: { ids: [1, 2] } }], 'gửi');
      assert(/còn 1 HV thiếu góp ý/.test(JSON.stringify(S.toast)), `câu báo: ${JSON.stringify(S.toast)}`);
      may.gv = phieu([e(1, 'a'), e(3, null)]); v = await moGv()();
      assert(nut(v, /^Xác nhận 1 HV$/) && !tich(v).length, 'một HV đủ: không ô chọn');

      /* Sửa sau rà mã. */
      const oLoi = (cay: any) => timPt(cay, (y) => !!y.props.hang?.chuaLuu)[0].props.hang.chuaLuu as Map<string, string>;
      const tiep = async (chuan: (v: any) => void) => { di.length = 0; S.gui.length = 0; const f = moGv(true); v = await f(); chuan(v); nut(v, /^Xác nhận · việc tiếp ›$/).props.onClick(); await nghi(); };
      may.gv = phieu([e(1, 'a'), e(2, 'b')]); may.traLoi = { xacNhan: [1, 2], thieu: 0, daXong: 0, conThieu: 0, xong: true, luc: 'L' };
      await tiep((cay) => oLoi(cay).set('chung', 'chữ chưa lưu'));
      bang([S.gui, di], [[], []], 'nhận xét chung chưa lưu được: dừng, không gửi, không sang việc kế');
      await tiep((cay) => oLoi(cay).delete('chung'));
      bang(di, ['xong', 'tiep'], 'phiếu xong thì sang việc kế');
      may.traLoi = { xacNhan: [1], thieu: 1, daXong: 0, conThieu: 1, xong: false, luc: 'L' };
      await tiep(() => {});
      bang(di, [], 'máy chủ báo còn HV thiếu: ở lại');
      may.gv = phieu([e(1, 'a', NOW), e(2, 'b', NOW)]); may.traLoi = { xacNhan: [], thieu: 0, daXong: 2, conThieu: 0, xong: true, luc: 'L' };
      await tiep(() => {});
      S.gui.length = 0; await S.toast.fn(); await nghi();
      bang(S.gui.filter((g: any) => g.m === 'POST'), [{ m: 'POST', u: '/ban-giao-gv/5/xac-nhan-hv/hoan-tac', b: { ids: [], luc: 'L' } }], 'Hoàn tác không gọi Mở lại');
    });

    await checkAsync('75b-21 · web, chuyển lớp: HV không được xác nhận thì không có ô chọn, không gửi; HV phần GVCN cũ có ô nhưng không tick sẵn, tick thì gửi', async () => {
      may.cl = cl([em(1), em(2), em(3, { xacNhanDuoc: false }), em(4, { cuaGvcnCu: true })]); may.traLoi = { xacNhan: [1, 2, 4], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(); let v = await ve();
      bang(hang(v).map((h: any) => tich(h.props.chon).map((o) => o.props.chon)), [[true], [true], [], [false]], 'ô chọn');
      assert(nut(v, /^Xác nhận 2 HV$/), 'không đếm HV chưa tick');
      tich(hang(v).find((h: any) => h.props.id === 4).props.chon)[0].props.onDoi(); v = await ve();
      nut(v, /^Xác nhận 3 HV$/).props.onClick(); await nghi();
      bang(S.gui[0].b, { ids: [1, 2, 4] }, 'gửi');
    });

    await checkAsync('75b-23 · web, chuyển lớp: GVCN mới xác nhận hết HV của mình là xong việc, phần GVCN cũ chưa tick không giữ lại, không tự mở; HV của mình chưa tick thì còn giữ', async () => {
      const cu = { cuaGvcnCu: true };
      may.cl = cl([em(1), em(2), em(3, cu), em(4, { ...cu, nhanXetChung: null })]); may.traLoi = { xacNhan: [1, 2], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(true); di.length = 0; let v = await ve();
      nut(v, /^Xác nhận · việc tiếp ›$/).props.onClick(); await nghi(); v = await ve();
      bang([di, hang(v).filter((h: any) => h.props.mo).length], [['xong', 'tiep'], 0], 'nhóm');
      may.cl = cl([em(1), em(3, cu)]); di.length = 0; v = await moCl(true)();
      nut(v, /^Xác nhận · việc tiếp ›$/).props.onClick(); await nghi();
      bang(di, ['xong', 'tiep'], 'một HV');
      may.cl = cl([em(1), em(2), em(5)]); di.length = 0; const f = moCl(true); v = await f();
      tich(hang(v).find((h: any) => h.props.id === 5).props.chon)[0].props.onDoi(); v = await f();
      assert(!nut(v, /việc tiếp/), 'còn HV của mình chưa tick'); nut(v, /^Xác nhận 2 HV$/).props.onClick(); await nghi();
      bang([di, hang(await f()).filter((h: any) => h.props.mo).map((h: any) => h.props.id)], [[], [5]], 'ở lại, mở HV của mình');
    });

    await checkAsync('75b-24 · web, chuyển lớp: chưa tick HV nào thì chân phiếu là nút của HV đang mở, vẫn còn ô để tick', async () => {
      may.cl = cl([em(3, { cuaGvcnCu: true }), em(4, { cuaGvcnCu: true })]);
      const ve = moCl(); let v = await ve();
      assert(!nut(v, /^Xác nhận 0 HV$/) && nut(v, /^Xác nhận$/).props['aria-disabled'], 'chưa mở HV nào');
      hang(v)[0].props.onMo(); v = await ve();
      assert(nut(v, /^Xác nhận · 1 HV$/) && tich(hang(v)[0].props.chon).length === 1, `chân: ${chu(v.props.chan?.chinh)}`);
      tich(hang(v)[1].props.chon)[0].props.onDoi(); v = await ve();
      assert(nut(v, /^Xác nhận 1 HV$/), 'tick một HV');
    });

    await checkAsync('75b-25 · web, chuyển lớp: HV người xem không được xác nhận thì chân phiếu không có nút xác nhận', async () => {
      may.cl = cl([em(1, { xacNhanDuoc: false })]);
      for (const tiep of [false, true]) assert(!nut(await moCl(tiep)(), /xác nhận/i), `việc kế ${tiep}`);
    });
  } finally { web?.don(); }
}
