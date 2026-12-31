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
  const pc: any = await import('../classes/phanCongGv.ts');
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
    bang(all(`SELECT dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE 'ban_giao_xong:%' ORDER BY id`, x.H.userId).map((y) => y.k), [x.id[0], x.id[2]].map((i) => `ban_giao_xong:${i}`), 'tin GV lớp mới');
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

  check('75b-11 · tốc độ: xác nhận 10 HV không tốn hơn 10 lần xác nhận lẻ, đổi GV không tăng theo số HV', thu(() => {
    const m = dungCl([NX]), x = dungCl(Array.from({ length: 10 }, () => NX)), a = dungGv([true, true, false]), b = dungGv([...Array.from({ length: 12 }, () => true), false]);
    const le = dem(() => bg.xacNhanBanGiao(m.G, m.id[0], NX));
    let r: any; const nhieu = dem(() => { r = bg.xacNhanNhieu(x.G, x.X, { ids: x.id }); });
    const lui = dem(() => bg.hoanTacXacNhanNhieu(x.G, x.X, { ids: r.xacNhan, luc: r.luc }));
    const g3 = dem(() => gv.xacNhanHvGv(a.A, a.id, { ids: a.sid.slice(0, 2) })), g12 = dem(() => gv.xacNhanHvGv(b.A, b.id, { ids: b.sid.slice(0, 12) }));
    console.log(`    (lẻ ${le} · 10 HV ${nhieu} · hoàn tác ${lui} · đổi GV 2 HV ${g3}, 12 HV ${g12})`);
    assert(nhieu < le * 10 && nhieu <= TRAN_XAC_NHAN_NHIEU.chuyenLop && lui <= TRAN_XAC_NHAN_NHIEU.hoanTac, `chuyển lớp: lẻ ${le}, 10 HV ${nhieu}, hoàn tác ${lui}`);
    assert(g12 === g3 && g12 <= TRAN_XAC_NHAN_NHIEU.doiGv, `đổi GV: ${g3}, ${g12}`);
  }));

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
      phieu: { khoa: 'dang' }, soMonDaGhi: 0, soMon: 0, tuDien: null, tuDienDaChup: false, mon: [], writingCu: null, nhanXetChung: NX, diemMon: null, xacNhan: null, gvbmChuaBanGiao: [], suaDuoc: false, gvcnCung: false, monBo: [], ...o });
    const cl = (ds: any[]) => ({ lop: { id: 7, code: 'X', ct: 'FT', ft: true, mon: [] }, homNay: TODAY, nguoiXem: { gvcn: true, qlThay: false, monGhi: [], monDay: [], xacNhan: true, xemTuNguon: true, ql: false, suaPhieu: false, lamThay: null },
      tong: ds.length, daXacNhan: 0, dot: [{ tuan: T2, tong: ds.length, daXacNhan: 0 }], hanGvcn: null, hanGvcnEm: null, theoMon: [], ds });
    /** Khung giả chỉ vẽ một lớp: gọi thẳng thân phiếu (thành phần con của panel) với props của nó. */
    const than = (goc: any) => { const p = [goc].flat()[0]; return p.props?.dto ? p.type(p.props) : p; };
    const moCl = () => web!.mo((m) => than(m.BanGiaoPanel({ classId: 7, onClose() {}, onDone() {} })));
    const moGv = () => web!.mo((m) => than(m.BanGiaoGvPanel({ id: 5, onClose() {}, onDone() {} })));

    await checkAsync('75b-12 · web, chuyển lớp: nút ghi đúng số HV đủ nhận xét, bỏ chọn thì bớt và không gửi HV đó; ít hơn 2 HV thì nút như cũ', async () => {
      may.cl = cl([em(1), em(2), em(3), em(4, { nhanXetChung: 'ngắn' })]); may.traLoi = { xacNhan: [1, 3], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(); let v = await ve();
      assert(nut(v, /^Xác nhận 3 HV$/), `nút 3 HV: ${chu(v.props.chan?.chinh)}`); bang(hang(v).map((h: any) => tich(h.props.chon).length), [1, 1, 1, 0], 'ô chọn: HV thiếu không có ô');
      tich(hang(v).find((h: any) => h.props.id === 2).props.chon)[0].props.onDoi(); v = await ve();
      nut(v, /^Xác nhận 2 HV$/).props.onClick(); await nghi();
      bang(S.gui, [{ m: 'POST', u: '/classes/7/ban-giao/xac-nhan', b: { ids: [1, 3] } }], 'gửi');
      assert(/Đã xác nhận 2 HV/.test(JSON.stringify(S.toast)) && /còn 1 HV thiếu nhận xét/.test(JSON.stringify(S.toast)), `câu báo: ${JSON.stringify(S.toast)}`);
      may.cl = cl([em(1), em(4, { nhanXetChung: null })]); v = await moCl()();
      assert(nut(v, /^Xác nhận · 1 HV$/) && !tich(v).length, 'một HV: nút như cũ');
    });

    await checkAsync('75b-13 · web, chuyển lớp: chữ đang gõ lưu xong mới xác nhận; HV lưu lỗi ở lại, không gửi', async () => {
      may.cl = cl([em(1), em(2), em(3)]); may.traLoi = { xacNhan: [2, 3], thieu: 0, daXong: 0, luc: 'L' };
      const ve = moCl(); let v = await ve();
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
      const ve = moCl(); await ve(); hang(await ve()).find((h: any) => h.props.id === 3).props.onMo(); let v = await ve();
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
      bang(hang(v).map((h: any) => tich(h.props.chon).length), [1, 1, 0, 0], 'ô chọn');
      nut(v, /^Xác nhận 2 HV$/).props.onClick(); await nghi();
      bang(S.gui, [{ m: 'POST', u: '/ban-giao-gv/5/xac-nhan-hv', b: { ids: [1, 2] } }], 'gửi');
      assert(/còn 1 HV thiếu góp ý/.test(JSON.stringify(S.toast)), `câu báo: ${JSON.stringify(S.toast)}`);
      may.gv = phieu([e(1, 'a'), e(3, null)]); v = await moGv()();
      assert(nut(v, /^Xác nhận bàn giao$/) && !tich(v).length, 'một HV đủ: nút như cũ');
    });
  } finally { web?.don(); }
}
