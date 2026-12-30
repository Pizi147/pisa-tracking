/**
 * PHÉP KIỂM ĐỢT 71l (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md` nhóm 20, K3-L21): chuyển lớp quyết lại, Hoàn tác, tin.
 * L1-L01 việc Trao đổi với PH theo điều PH đã nghe, qua mọi quyết định đã huỷ của cùng HV, cùng lớp đi · L1-L03 Hoàn tác Lộ trình mới không gửi tin thừa ·
 * L1-L07 hạn việc chính Đổi GV · K3-L21 việc Nhận thông tin đã xong đủ HV. Tên trong ca là tên giả.
 */
export async function runPrDot71lTests({ check, assert, conn, P }: any) {
  console.log('\nĐợt 71l · Chuyển lớp: quyết lại, Hoàn tác, tin');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts'), ht: any = await import('../classes/hoanTacLenh.ts'), lpb: any = await import('../classes/lienPhongBan.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts'), bp: any = await import('../yThuc/baoPhTvv.ts'), bt: any = await import('../loTrinh/buocTiep.ts'), pc: any = await import('../classes/phanCongGv.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday }: any = await import('../demoConfig.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const T2 = week.mondayOf(demoToday()) as string, HAI = cong(T2, 14), BA = cong(T2, 21);
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d71l.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d71l', fullName: `Người D71L ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const ten = (u: number) => one('SELECT full_name n FROM users WHERE id = ?', u)?.n as string;
  const lop = (gv: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D71L-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gv)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho();
    return id;
  };
  const em = (l: number, tvv: number | null) => {
    const t = `Học viên D71L ${++so}`, bd = cong(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D71L-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho();
    return sid;
  };
  const dung = () => { const tvv = nguoi('consultant'), A = lop({ gvcn: nguoi('teacher') }), B = lop({ gvcn: nguoi('teacher') }), C = lop({ gvcn: nguoi('teacher') }); return { tvv, A, B, C, sid: em(A, tvv) }; };
  type D = ReturnType<typeof dung>;
  const vao = (x: D, dich: number, tuan: string, them = {}) => ({ lopNguonId: x.A, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: x.sid, huong: 'chuyen_lop', toClassId: dich, tuan, lyDo: 'Thử', ...them }] });
  /** Quyết định chuyển sang `dich` từ `tuan`: trả mã quyết định, `dao` để Hoàn tác. */
  const ra = (x: D, dich = x.B, tuan = HAI, them = {}) => {
    const r = lam(() => ht.raLenhCoHoanTac(P.mbManager, x.sid, x.A, () => lenh.raLenh(P.mbManager, vao(x, dich, tuan, them))));
    assert(r.ok.length === 1, JSON.stringify(r.failed));
    return { id: one('SELECT MAX(id) id FROM lenh_chuyen_lop WHERE student_id = ?', x.sid).id as number, dao: r.dao as number };
  };
  const huy = (id: number) => lam(() => lenh.huyLenh(P.mbManager, id, null));
  const hoanTac = (dao: number) => lam(() => ht.hoanTacLenhTuanSau(P.mbManager, one('SELECT * FROM ghi_dao WHERE id = ?', dao)));
  const viec = (x: D) => all('SELECT id, nhan, trang_thai tt, bo_ly_do ly, lenh_chuyen_id lenh, lenh_mau mau FROM viec_bao_ph WHERE student_id = ? AND lenh_chuyen_id IS NOT NULL ORDER BY id', x.sid);
  const mo = (x: D) => viec(x).filter((v) => v.tt === 'mo').map((v) => v.nhan as string);
  /** TVV báo PH việc đang mở duy nhất. */
  const bao = (x: D) => { const v = viec(x).filter((r) => r.tt === 'mo'); bang(v.length, 1, 'dựng: một việc để báo'); lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [v[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); return v[0].id as number; };
  /** Hộp trước khi lưu có ghi việc Trao đổi với PH không. */
  const hop = (x: D, dich = x.B, tuan = HAI, boLenh?: number) => lam(() => lpb.seGiaoChuyenLop(x.sid, { id: x.A, ft: true, vao: cong(T2, -70) }, { id: dich, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: demoToday(), tuan, boLenh, boi: P.mbManager.userId }))
    .viecGiao[tuan].some((v: any) => v.viec === 'Trao đổi với PH');
  const MOI = 'Chuyển lớp', LAI = 'Báo lại · Chuyển lớp', HUY = 'Báo lại · Huỷ chuyển lớp';

  // ---------------------------------------------------------------- L1-L01
  for (const [cach, bo] of [['Huỷ', (r: any) => huy(r.id)], ['Hoàn tác', (r: any) => hoanTac(r.dao)]] as const) {
    check(`71l-1 · L1-L01 ① đã báo PH, ${cach}, quyết lại cùng lớp cùng tuần: TVV không còn việc nào, "Báo lại · Huỷ" tự đóng; hộp trước khi lưu không ghi việc`, thu(() => {
      const x = dung(), r = ra(x); bao(x); bo(r);
      bang(mo(x), [HUY], 'sau khi huỷ');
      bang([hop(x), hop(x, x.B, BA), hop(x, x.C)], [false, true, true], 'hộp trước khi lưu: cùng lớp tuần, khác tuần, khác lớp');
      const r2 = ra(x);
      bang(mo(x), [], 'sau khi quyết lại');
      const v = viec(x); bang([v.length, v[1].tt, v[1].ly, v[1].lenh], [2, 'bo', 'system_lenh_khoi_phuc', r.id], 'việc cũ giữ mã quyết định, đóng vì đã khôi phục');
      assert(r2.id !== r.id, 'quyết định mới');
    }));
    check(`71l-5 · ⑤ sau ①, ${cach} quyết định mới: có lại "Báo lại · Huỷ", đúng một việc, chính việc cũ mở lại`, thu(() => {
      const x = dung(), r = ra(x); bao(x); huy(r.id);
      const h = viec(x)[1].id, r2 = ra(x); bo(r2);
      bang(mo(x), [HUY], 'sau khi bỏ quyết định mới'); bang([viec(x).length, viec(x)[1].id, viec(x)[1].tt], [2, h, 'mo'], 'mở lại việc cũ');
      bao(x); bang(mo(x), [], 'báo xong thì hết'); lam(() => lpb.dongBoLienPhongLenh([r2.id], P.mbManager.userId)); bang(mo(x), [], 'đồng bộ lại không sinh thêm');
    }));
  }
  check('71l-2 · ② như ① nhưng đổi tuần, đổi lớp: một việc "Báo lại · Chuyển lớp", không có "Huỷ"; sửa về đúng điều PH đã nghe thì hết việc', thu(() => {
    for (const [dich, tuan] of [['B', BA], ['C', HAI]] as const) {
      const x = dung(), r = ra(x); bao(x); huy(r.id);
      const r2 = ra(x, x[dich], tuan);
      bang(mo(x), [LAI], `${dich} ${tuan}`); bang([viec(x).at(-1).lenh, viec(x).at(-1).mau], [r2.id, `${x[dich]}|${tuan}`], 'việc của quyết định mới');
      ra(x); bang(mo(x), [], 'sửa về như PH đã nghe'); ra(x, x.B, HAI, { lyDo: 'Đổi lý do' }); bang(mo(x), [], 'lưu lại lần nữa'); assert(!hop(x), 'hộp: đang đúng điều PH đã nghe');
      ra(x, x[dich], tuan); bang(mo(x), [LAI], 'sửa lại lần nữa'); bang(viec(x).length, 3, 'không nhân việc');
    }
  }));
  check('71l-3 · ③ chưa báo PH, huỷ, quyết lại: một việc như lần đầu', thu(() => {
    const x = dung(), r = ra(x); huy(r.id); bang(mo(x), [], 'huỷ khi chưa báo'); assert(hop(x), 'hộp có việc');
    const r2 = ra(x); bang(mo(x), [MOI], 'quyết lại'); bang(viec(x).at(-1).lenh, r2.id, 'của quyết định mới');
    huy(r2.id); bang(mo(x), [], 'huỷ nốt: PH chưa nghe gì');
  }));
  check('71l-4 · ④ PH đã nghe cả "Huỷ" rồi mới quyết lại: một việc mới "Chuyển lớp"', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); bao(x);
    assert(hop(x), 'hộp có việc');
    const r2 = ra(x); bang(mo(x), [MOI], 'quyết lại');
    huy(r2.id); bang(mo(x), [], 'huỷ khi chưa báo: PH vẫn biết là không chuyển');
    ra(x); bao(x); bang(mo(x), [], 'báo xong lần ba');
  }));
  check('71l-6 · ⑥ hai lần quyết lại liên tiếp: mỗi lần bỏ có đúng một "Huỷ", mỗi lần quyết lại không còn việc', thu(() => {
    const x = dung(); let r = ra(x); bao(x);
    for (let i = 0; i < 2; i++) { huy(r.id); bang(mo(x), [HUY], `bỏ lần ${i + 1}`); r = ra(x); bang(mo(x), [], `quyết lại lần ${i + 1}`); }
    bang(viec(x).length, 2, 'không nhân việc');
  }));
  check('71l-6b · quyết lại lớp khác chưa kịp báo rồi huỷ, hoặc sửa sang lớp khác chưa kịp báo rồi huỷ: PH đang tin là chuyển nên phải có "Báo lại · Huỷ"', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const r2 = ra(x, x.C); huy(r2.id); bang(mo(x), [HUY], 'quyết lại lớp khác');
    const y = dung(), q = ra(y); bao(y); ra(y, y.C); bang(mo(y), [LAI], 'sửa quyết định'); huy(q.id); bang(mo(y), [HUY], 'sửa rồi huỷ');
    lam(() => lenh.khoiPhucLenh(P.mbManager, [q.id])); bang(mo(y), [LAI], 'Khôi phục'); huy(q.id); bang(mo(y), [HUY], 'huỷ lại'); bang(viec(y).length, 3, 'không nhân việc');
  }));
  check('71l-6c · PH nghe lớp mới ở lần quyết sau rồi mới huỷ: "Huỷ" là việc của lần sau, ghi đúng lớp PH nghe cuối', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const r2 = ra(x, x.C); bao(x); huy(r2.id);
    bang(mo(x), [HUY], 'một việc'); bang(viec(x).at(-1).lenh, r2.id, 'của quyết định sau');
    bao(x); ra(x); bang(mo(x), [MOI], 'PH đã nghe huỷ');
  }));
  check('71l-6d · quyết lại "Ngay hôm nay" hoặc bỏ "Cần bàn giao": "Báo lại · Huỷ" không còn đúng nên tự đóng; huỷ tiếp thì có lại', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); ra(x, x.B, demoToday()); bang(mo(x), [], 'đã sang lớp');
    const y = dung(), q = ra(y); bao(y); huy(q.id); const q2 = ra(y, y.B, HAI, { banGiao: false }); bang(mo(y), [], 'không bàn giao'); huy(q2.id); bang(mo(y), [HUY], 'huỷ tiếp');
  }));
  check('71l-6e · HV đã sang lớp thật rồi về lại lớp cũ: lần chuyển sau là chuyện mới, có việc "Chuyển lớp"', thu(() => {
    const x = dung(), r = ra(x); bao(x);
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE id = ?`, r.id);
    ra(x); bang(mo(x), [MOI], 'lần chuyển sau');
  }));
  check('71l-6f · TVV đã tự bỏ việc "Huỷ" thì đồng bộ lại không dựng dậy; huỷ một quyết định khác thì có việc mới', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id);
    chay(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'khac', bo_boi = ? WHERE id = ?`, x.tvv, viec(x)[1].id);
    lam(() => lpb.dongBoLienPhongLenh([r.id], P.mbManager.userId)); bang(mo(x), [], 'đồng bộ lại');
    const r2 = ra(x); huy(r2.id); bang(mo(x), [HUY], 'lần huỷ sau');
  }));
  check('71l-6g · tốc độ: huỷ rồi quyết lại cả lớp không tốn hơn trước', thu(() => {
    const dem = (n: number) => {
      const x = dung(), sids = [x.sid, ...Array.from({ length: n - 1 }, () => em(x.A, x.tvv))];
      const raLo = () => lam(() => lenh.raLenh(P.mbManager, { ...vao(x, x.B, HAI), dongs: sids.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: x.B, tuan: HAI, lyDo: 'Thử' })) }));
      const c0 = soCauSql(); raLo(); const dau = soCauSql() - c0;
      const ids = all(`SELECT id FROM viec_bao_ph WHERE student_id IN (${sids.join(',')}) AND trang_thai = 'mo'`).map((v) => v.id);
      for (const id of ids) lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã báo PH' }));
      lam(() => lenh.huyNhieuLenh(P.mbManager, all(`SELECT id FROM lenh_chuyen_lop WHERE student_id IN (${sids.join(',')})`).map((l) => l.id), null));
      const moHuy = () => one(`SELECT COUNT(*) n FROM viec_bao_ph WHERE student_id IN (${sids.join(',')}) AND trang_thai = 'mo'`).n;
      bang(moHuy(), n, 'mỗi HV một "Huỷ"');
      const c = soCauSql(); raLo(); const k = soCauSql() - c; bang(moHuy(), 0, 'quyết lại cả lô'); return { dau, lai: k };
    };
    const [it, nhieu] = [dem(2), dem(8)]; console.log(`      câu SQL: 2 HV ${JSON.stringify(it)}, 8 HV ${JSON.stringify(nhieu)}`); assert(it.lai <= 105 && nhieu.lai <= 130, `trước Đợt 71l: 2 HV 112, 8 HV 148 câu; nay ${JSON.stringify([it, nhieu])}`);
  }));

  // ---------------------------------------------------------------- sửa sau rà mã 71l
  const NAY = demoToday() as string;
  check('71l-10 · rà P2-1: PH đã nghe lớp B, quyết lại sang lớp C "Ngay hôm nay" hoặc bỏ Cần bàn giao: một việc "Báo lại · Chuyển lớp" sang C; cùng lớp B thì hết việc; hộp trước khi lưu cũng nói vậy', thu(() => {
    for (const [cach, tuan, them] of [['Ngay hôm nay', NAY, {}], ['không bàn giao', HAI, { banGiao: false }]] as const) {
      const x = dung(), r = ra(x); bao(x); huy(r.id);
      if (tuan === NAY) bang([hop(x, x.C, NAY), hop(x, x.B, NAY)], [true, false], 'hộp');
      const r2 = ra(x, x.C, tuan, them); bang(mo(x), [LAI], cach);
      bang([viec(x).at(-1).lenh, String(viec(x).at(-1).mau).split('|')[0]], [r2.id, String(x.C)], `${cach}: việc của quyết định mới, lớp C`);
      lam(() => lpb.dongBoLienPhongLenh([r2.id], P.mbManager.userId)); bang(mo(x), [LAI], `${cach}: đồng bộ lại`);
      bao(x); lam(() => lpb.dongBoLienPhongLenh([r2.id], P.mbManager.userId)); bang(mo(x), [], `${cach}: báo xong`);
      const y = dung(), q = ra(y); bao(y); huy(q.id); ra(y, y.B, tuan, them); bang(mo(y), [], `${cach}, cùng lớp`);
      const z = dung(); ra(z, z.B, tuan, them); bang(mo(z), [], `${cach}, PH chưa nghe gì: không việc như nay`);
    }
    const x = dung(); ra(x); bao(x); ra(x, x.C); bang(mo(x), [LAI], 'dựng: sửa quyết định sang C'); ra(x, x.C, HAI, { banGiao: false }); bang(mo(x), [LAI], 'rồi bỏ Cần bàn giao: PH vẫn tin lớp B');
    const y = dung(), q = ra(y); bao(y); huy(q.id); bao(y); ra(y, y.B, NAY); bang(mo(y), [MOI], 'PH đã nghe "không chuyển nữa" mà HV sang lớp ngay');
  }));
  check('71l-11 · rà P2-2: B đã báo, huỷ, C đã báo, huỷ và đã báo huỷ; mở lại quyết định B: có việc "Chuyển lớp"', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const r2 = ra(x, x.C); bao(x); huy(r2.id); bao(x); bang(mo(x), [], 'dựng');
    lam(() => lenh.khoiPhucLenh(P.mbManager, [r.id])); bang(mo(x), [MOI], 'mở lại quyết định B');
    bang([viec(x).at(-1).lenh, viec(x).at(-1).mau], [r.id, `${x.B}|${HAI}`], 'việc của quyết định B');
  }));
  check('71l-12 · rà P2-3: TVV mở lại việc đã báo của quyết định đã huỷ khi quyết định mới y hệt đang chờ: đúng một việc, của quyết định mới; Hoàn tác thì hết; huỷ hoặc sửa quyết định mới không để lại việc trái nhau', thu(() => {
    const dungMo = () => { const x = dung(), r = ra(x), v = bao(x); huy(r.id); const r2 = ra(x); lam(() => bp.moLaiBaoPh(loadPrincipal(x.tvv), v)); return { ...x, r, v, r2 }; };
    const x = dungMo(); bang(viec(x).filter((v) => v.tt === 'mo').map((v) => [v.nhan, v.lenh]), [[MOI, x.r2.id]], 'mở lại');
    lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [x.v], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); bang(mo(x), [], 'ghi lại việc cũ là đã báo');
    const y = dungMo(); huy(y.r2.id); bang(mo(y), [], 'huỷ quyết định mới: PH chưa nghe gì');
    const z = dungMo(); ra(z, z.C); bang([mo(z), viec(z).at(-1).mau], [[MOI], `${z.C}|${HAI}`], 'sửa sang lớp C');
    /* Dữ liệu đã có hai việc mở trước bản sửa: lần đồng bộ sau dọn. */
    const w = dung(), r = ra(w), v = bao(w); huy(r.id); const r2 = ra(w); chay(`UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ?`, v); huy(r2.id); bang(mo(w), [], 'việc cũ đang mở cũng đóng');
  }));
  check('71l-13 · rà P2-5, P3: "Báo lại · Huỷ" mở lại thì TVV có một tin chưa đọc, hạn tính lại, hạn tự chọn đã qua thì bỏ; HV mất TVV thì về Lead TVV', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const h = viec(x)[1].id, r2 = ra(x);
    const tin = () => all(`SELECT read_at doc FROM notifications WHERE user_id = ? AND entity_type = 'viec_bao_ph' AND entity_id = ? AND dedup_key LIKE 'bao-ph-moi:%'`, x.tvv, h).map((t) => !t.doc);
    chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.tvv); chay('UPDATE viec_bao_ph SET han = ?, han_chon = ? WHERE id = ?', cong(NAY, -9), cong(NAY, -9), h);
    huy(r2.id); bang(mo(x), [HUY], 'mở lại'); bang(tin(), [true], 'một tin chưa đọc');
    const v = one('SELECT han, han_chon FROM viec_bao_ph WHERE id = ?', h); assert(v.han >= NAY && v.han_chon === null, `hạn ${JSON.stringify(v)}`);
    const r3 = ra(x), L = nguoi('lead_consultant'); chay(`UPDATE user_roles SET status = 'ended' WHERE role_id = (SELECT id FROM roles WHERE key = 'lead_consultant') AND user_id != ?`, L);
    chay('UPDATE students SET consultant_user_id = NULL WHERE id = ?', x.sid); huy(r3.id);
    bang([mo(x), one('SELECT nguoi_luat l FROM viec_bao_ph WHERE id = ?', h).l], [[HUY], L], 'HV mất TVV');
  }));
  check('71l-14 · rà P3: khung "Báo lại · Huỷ" ghi lớp, tuần PH nghe cuối, không phải lớp của quyết định vừa huỷ', thu(() => {
    const xem = (x: D) => { const c = lam(() => bp.xemViecBaoPh(loadPrincipal(x.tvv), viec(x).find((v) => v.tt === 'mo').id)).chuyenLop; return [c.loai, c.lopMoi.id, c.tuan]; };
    const x = dung(); const r = ra(x); bao(x); ra(x, x.C, BA); huy(r.id); bang(xem(x), ['huy', x.B, HAI], 'sửa sang C chưa kịp báo rồi huỷ');
    const y = dung(), q = ra(y); bao(y); huy(q.id); const q2 = ra(y, y.C); bao(y); huy(q2.id); bang(xem(y), ['huy', y.C, HAI], 'PH nghe C');
  }));
  check('71l-15 · rà P3: đã báo PH, quyết lại rồi sửa sang Bảo lưu, huỷ: PH vẫn tin là chuyển nên có "Báo lại · Huỷ"; đang Bảo lưu thì không việc mới', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const r2 = ra(x);
    chay(`UPDATE lenh_chuyen_lop SET huong = 'bao_luu', lop_dich_id = NULL WHERE id = ?`, r2.id); lam(() => lpb.dongBoLienPhongLenh([r2.id], P.mbManager.userId)); bang(mo(x), [], 'đang Bảo lưu');
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id = ?`, r2.id); lam(() => lpb.dongBoLienPhongLenh([r2.id], P.mbManager.userId)); bang(mo(x), [HUY], 'huỷ Bảo lưu');
  }));

  // ---------------------------------------------------------------- L1-L03
  const ltm = () => {
    const x = dung(), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler'), ad = nguoi('office_admin');
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,'reading',0,'2026-01-01','active',?)`, gvbm, x.B, NOW);
    chay('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)', x.B, bpxl, NOW);
    const cy = one('SELECT id FROM learning_cycles WHERE student_id = ?', x.sid).id as number;
    chay(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`, cong(demoToday(), -3), cy);
    const moc = one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
    lam(() => bt.chonBuocTiepCoHoanTac(P.mbManager, cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', monDangKy: ['listening', 'reading'], taoViec: true, lopMoiId: x.B }));
    const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid).id as number;
    /* Trừ tin "đã bỏ chọn bước tiếp" (Đợt 61, 63a): việc Chọn bước tiếp của TVV mở lại, không phải tin của quyết định. */
    const tin = () => all(`SELECT id, user_id u, title t, read_at doc, dedup_key k FROM notifications WHERE id > ? AND dedup_key NOT LIKE 'gv:buoc_tiep:%' ORDER BY id`, moc);
    const chuGv = (l: number) => one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1`, l).u as number;
    return { ...x, gvbm, bpxl, ad, cy, l, tin, gvcnA: chuGv(x.A), gvcnB: chuGv(x.B), bo: () => lam(() => bt.boChonBuocTiep(P.mbManager, cy)) };
  };
  const chu = (ds: any[]) => ds.map((r) => [ten(r.u), r.t, r.k]);
  check('71l-7 · L1-L03 ⑦ Lộ trình mới sang lớp khác rồi Hoàn tác ngay: 0 tin; việc của mọi người đóng', thu(() => {
    const x = ltm(); assert(x.tin().length >= 5, `dựng: có tin ${JSON.stringify(chu(x.tin()))}`);
    x.bo();
    bang(chu(x.tin()), [], 'tin còn lại'); bang(mo(x), [], 'Trao đổi với PH');
    bang(all(`SELECT t.title FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.progress NOT IN ('done', 'stopped')`, x.sid), [], 'việc chính, việc con');
  }));
  check('71l-7b · đã đọc tin đầu rồi mới Hoàn tác: mỗi người đã đọc đúng một tin huỷ, ghi tên HV; người chưa đọc không có tin', thu(() => {
    for (const vai of ['gvbm', 'gvcnB', 'bpxl', 'ad', 'tvv'] as const) {
      const x = ltm(), u = x[vai], cu = x.tin().filter((r) => r.u === u);
      assert(cu.length, `dựng: ${vai} có tin ${JSON.stringify(chu(x.tin()))}`);
      chay(`UPDATE notifications SET read_at = ? WHERE user_id = ?`, NOW, u);
      const m = one('SELECT MAX(id) m FROM notifications').m; x.bo();
      const moi = x.tin().filter((r) => r.id > m || !r.doc);
      bang(moi.map((r) => r.u), [u], `${vai}: ${JSON.stringify(chu(moi))}`);
      const hv = one('SELECT full_name n FROM students WHERE id = ?', x.sid).n; assert(String(moi[0].t).includes(hv), `${vai}: tin ghi tên HV ${moi[0].t}`);
      ra(x); bang(x.tin().filter((r) => r.id === moi[0].id).length, 0, `${vai}: lại có quyết định thì tin huỷ chưa đọc gỡ`);
    }
  }));
  check('71l-7d · rà P2-4: quyết lại sang lớp khác: người lớp B còn tin "Đã huỷ" chưa đọc; quyết lại đúng lớp B thì gỡ', thu(() => {
    for (const cung of [false, true]) {
      const x = ltm(); chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.bpxl); x.bo();
      const huyCua = () => x.tin().filter((r) => r.u === x.bpxl && !r.doc && r.k.startsWith('lenh_huy:')).length;
      bang(huyCua(), 1, `dựng: một tin huỷ ${JSON.stringify(x.tin().filter((r) => !r.doc))}`); ra(x, cung ? x.B : x.C); bang(huyCua(), cung ? 0 : 1, cung ? 'quyết lại lớp B' : 'quyết lại lớp C');
    }
  }));
  check('71l-7e · rà P3: Hoàn tác khi TVV đã báo PH: TVV có tin việc "Báo lại · Huỷ" thì không thêm tin "Đã huỷ quyết định"', thu(() => {
    const x = ltm(); bao(x); chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.tvv); x.bo();
    const moi = x.tin().filter((r) => r.u === x.tvv && !r.doc); bang(moi.map((r) => String(r.k).split(':')[0]), ['bao-ph-moi'], JSON.stringify(chu(moi)));
  }));
  check('71l-7c · bấm Huỷ quyết định thật: báo GV hai lớp như trước', thu(() => {
    const x = ltm(), m = one('SELECT MAX(id) m FROM notifications').m; huy(x.l);
    const nhan = x.tin().filter((r) => r.id > m && /^Dừng hẳn · Chuyển lớp/.test(r.t)).map((r) => r.u);
    assert([x.gvcnB, x.gvcnA, x.tvv].every((u) => nhan.includes(u)), `GVCN hai lớp, TVV: ${JSON.stringify(chu(x.tin()))}`);
  }));

  // ---------------------------------------------------------------- L1-L07
  check('71l-8 · L1-L07 đổi GV lần hai cùng lớp: hạn việc chính theo bước muộn nhất còn mở; Hoàn tác lần hai về hạn cũ; hạn sửa tay thì giữ', thu(() => {
    const dg = () => { const [a, b, c, d, e] = Array.from({ length: 5 }, () => nguoi('teacher')), l = lop({ gvcn: a, writing: a, speaking: a, listening: b, reading: c }); em(l, null); return { l, a, b, c, d, e }; };
    const slots = (l: number, doi: Record<string, number>) => all(`SELECT user_id u, skill k, is_core c FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: doi[r.k] ?? r.u, skill: r.k, isCore: r.c === 1 }));
    const luu = (l: number, doi: Record<string, number>, tuan: string) => lam(() => pc.luuPhanCong(P.mbManager, { lop: [{ classId: l, slots: slots(l, doi) }], hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(tuan).id } }));
    const chinh = (l: number) => one(`SELECT t.id, t.due_date han FROM tasks t JOIN viec_nhan_tin v ON v.id = t.tuyen_khoa WHERE t.tuyen_loai = 'doi_gv' AND v.class_id = ?`, l);
    const muon = (l: number) => { const v = one('SELECT id FROM viec_nhan_tin WHERE class_id = ?', l).id, b = lam(() => tuyen.dungTuyen(P.mbManager, { loai: 'doi_gv', khoa: String(v) })).buoc.filter((s: any) => s.viec && !['xong', 'bo'].includes(s.trangThai)); return b.map((s: any) => s.han ?? '').sort().at(-1); };
    const x = dg(); luu(x.l, { listening: x.d }, cong(T2, 7));
    const cu = chinh(x.l).han; bang(cu, muon(x.l), 'dựng: hạn lần một');
    const r = luu(x.l, { reading: x.e }, cong(T2, 28));
    assert(muon(x.l) > cu, `dựng: bước mới muộn hơn ${cu} ${muon(x.l)}`); bang(chinh(x.l).han, muon(x.l), 'hạn sau lần hai');
    lam(() => pc.hoanTacLuu(P.mbManager, { lo: r.lo })); bang(chinh(x.l).han, cu, 'Hoàn tác lần hai');
    const y = dg(); luu(y.l, { listening: y.d }, cong(T2, 7));
    const t = chinh(y.l), TAY = cong(T2, 3); chay('UPDATE tasks SET due_date = ? WHERE id = ?', TAY, t.id);
    chay(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'due_date', ?, ?, ?, ?)`, t.id, t.han, TAY, P.mbManager.userId, NOW);
    luu(y.l, { reading: y.e }, cong(T2, 28)); bang(chinh(y.l).han, TAY, 'hạn sửa tay');
  }));

  // ---------------------------------------------------------------- K3-L21
  check('71l-9 · K3-L21 việc Nhận thông tin đã xong, HV vào Lưu trữ hoặc đổi quyết định: danh sách còn đủ; HV rời trước lúc xong thì không', thu(() => {
    const x = dung(), y = { ...x, sid: em(x.A, x.tvv) }, z = { ...x, sid: em(x.A, x.tvv) };
    ra(x); const ly = ra(y), lz = ra(z); huy(lz.id);
    const v = one(`SELECT id, COALESCE(phu_trach_id, nguoi_luat) u FROM viec_nhan_tin WHERE class_id = ?`, x.B);
    const xem = () => lam(() => lpb.xemNhanTin(P.mbManager, v.id)).em.map((e: any) => e.studentId).sort((a: number, b: number) => a - b);
    bang(xem(), [x.sid, y.sid], 'lúc mở');
    lam(() => lpb.xacNhanNhanTin(loadPrincipal(v.u), v.id));
    chay('UPDATE students SET archived_at = ? WHERE id = ?', NOW, x.sid); huy(ly.id);
    bang(xem(), [x.sid, y.sid], 'sau khi xong');
  }));
}
