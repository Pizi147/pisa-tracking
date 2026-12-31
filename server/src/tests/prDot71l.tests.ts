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
  const cn: any = await import('../classes/hoanTacChuyenNgay.ts'), thv: any = await import('../students/trangThaiHv.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, soCauSql, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts'), st: any = await import('../students/students.ts');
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

  // ---------------------------------------------------------------- sửa sau rà lần hai
  const moLai = (x: D, v: number) => lam(() => bp.moLaiBaoPh(loadPrincipal(x.tvv), v));
  const dangMo = (x: D) => viec(x).filter((v) => v.tt === 'mo').map((v) => [v.nhan, v.lenh, Number(String(v.mau).split('|')[0]) || v.mau]);
  const lai = (x: D, v: number) => lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [v], ketQua: 'da_bao', ghiChu: 'Đã báo PH' }));
  check('71l-16 · rà lần hai P2: TVV mở lại việc đã báo: (a) quyết định sau cùng lớp đã chuyển, (b) quyết định sau sang lớp khác Ngay hôm nay, (c) đã huỷ, không có quyết định nào, (d) chính quyết định đó đã sửa sang lớp khác: luôn đúng một việc, theo quyết định mới nhất; ghi lại là đã báo thì về như trước', thu(() => {
    const a = dung(), ra1 = ra(a), va = bao(a); huy(ra1.id); const ra2 = ra(a), sang = (x: D, id: number) => { chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE id = ?`, id); chay(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`, x.B, x.sid); }; sang(a, ra2.id);
    moLai(a, va); bang(dangMo(a), [[MOI, ra2.id, a.B]], 'a'); lai(a, va); bang(mo(a), [], 'a: ghi lại');
    const b = dung(), rb1 = ra(b), vb = bao(b); huy(rb1.id); const rb2 = ra(b, b.C, NAY); bang(dangMo(b), [[LAI, rb2.id, b.C]], 'b: dựng');
    moLai(b, vb); bang(dangMo(b), [[LAI, rb2.id, b.C]], 'b'); lai(b, vb); bang(dangMo(b), [[LAI, rb2.id, b.C]], 'b: ghi lại');
    const c = dung(), rc = ra(c), vc = bao(c); huy(rc.id); moLai(c, vc); bang(mo(c), [], 'c: PH chưa nghe gì, quyết định đã huỷ'); lai(c, vc); bang(mo(c), [HUY], 'c: ghi lại');
    const d = dung(), rd = ra(d), vd = bao(d); ra(d, d.C); moLai(d, vd); bang(dangMo(d), [[LAI, rd.id, d.C]], 'd'); lai(d, vd); bang(dangMo(d), [[LAI, rd.id, d.C]], 'd: ghi lại');
    /* Quyết định đã chuyển, TVV mở lại việc của chính nó để ghi lại: việc ở nguyên. */
    const e = dung(), re = ra(e), ve = bao(e); sang(e, re.id); moLai(e, ve); bang(dangMo(e), [[MOI, re.id, e.B]], 'e');
  }));
  check('71l-17 · rà lần hai P2: việc chính Chuyển lớp của quyết định mới nhất theo kịp: việc con cuối đóng vì TVV ghi lại việc cũ thì tự xong', thu(() => {
    const x = dung(), r = ra(x), v = bao(x); huy(r.id); chay('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?', cong(NAY, -1), r.id); const r2 = ra(x); moLai(x, v); bang(dangMo(x), [[MOI, r2.id, x.B]], 'dựng');
    const chinh = () => one(`SELECT progress p FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?`, r2.id)?.p;
    chay(`UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = nguoi_ra_lenh WHERE id = ?`, NOW, r2.id); chay(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ? WHERE id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id = ?)`, NOW, r2.id);
    chay(`UPDATE tasks SET progress = 'done' WHERE parent_task_id IN (SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?)`, r2.id);
    assert(chinh() && chinh() !== 'done', `dựng: việc chính còn mở ${chinh()}`); lai(x, v); bang([mo(x), chinh()], [[], 'done'], 'ghi lại');
  }));
  check('71l-18 · rà lần hai P3: đã báo B, sửa sang Bảo lưu, huỷ, Khôi phục: đang Bảo lưu thì "Báo lại · Huỷ" đóng; huỷ lần nữa thì mở lại đúng việc đó', thu(() => {
    const x = dung(), r = ra(x), dat = (sql: string) => { chay(`UPDATE lenh_chuyen_lop SET ${sql} WHERE id = ?`, r.id); lam(() => lpb.dongBoLienPhongLenh([r.id], P.mbManager.userId)); };
    bao(x); dat(`huong = 'bao_luu', lop_dich_id = NULL`); dat(`trang_thai = 'huy'`); bang(mo(x), [HUY], 'huỷ'); const n = viec(x).length;
    dat(`trang_thai = 'cho'`); bang(mo(x), [], 'Khôi phục Bảo lưu'); dat(`trang_thai = 'huy'`); bang([mo(x), viec(x).length], [[HUY], n], 'huỷ lần nữa');
  }));
  const sangTiep = (x: D, tu: number, dich: number, tuan: string) => {
    chay(`UPDATE enrollments SET status = 'active', class_id = ? WHERE student_id = ? AND id = (SELECT MAX(id) FROM enrollments WHERE student_id = ?)`, tu, x.sid, x.sid); xoaNho();
    return ra({ ...x, A: tu }, dich, tuan).id;
  };
  check('71l-19 · rà lần hai P3: "Báo lại" sang C còn mở mà HV rời C: Ngay hôm nay thì một việc sang lớp mới, về đúng lớp PH đã nghe thì hết việc; hẹn tuần thì việc sang C đóng ngay, còn một việc sang lớp mới; đồng bộ lại không đổi', thu(() => {
    const D = lop({ gvcn: nguoi('teacher') }), dungC = () => { const x = dung(), r = ra(x); bao(x); huy(r.id); ra(x, x.C, NAY); bang(mo(x), [LAI], 'dựng: Báo lại C'); return x; };
    const x = dungC(); assert(lam(() => lpb.seGiaoChuyenLop(x.sid, { id: x.C, ft: true, vao: cong(T2, -70) }, { id: D, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: NAY, tuan: NAY })).viecGiao[NAY].some((v: any) => v.viec === 'Trao đổi với PH'), 'hộp trước khi lưu');
    const r3 = sangTiep(x, x.C, D, NAY); bang(dangMo(x), [[LAI, r3, D]], 'C sang D'); lam(() => lpb.dongBoLienPhongLenh([r3], P.mbManager.userId)); bang(dangMo(x), [[LAI, r3, D]], 'đồng bộ lại'); bao(x); bang(mo(x), [], 'báo xong');
    const y = dungC(); sangTiep(y, y.C, y.B, NAY); bang(mo(y), [], 'C về B, PH đã nghe B');
    const z = dungC(), rz = sangTiep(z, z.C, D, HAI); bang(dangMo(z), [[LAI, rz, D]], 'hẹn: chỉ một việc, sang D');
    lam(() => lenh.thiHanhLenhDenHan(HAI)); bang([one('SELECT trang_thai t FROM lenh_chuyen_lop WHERE id = ?', rz).t, dangMo(z)], ['da_chuyen', [[LAI, rz, D]]], 'tới tuần: vẫn việc sang D');
  }));
  check('71l-20 · rà lần hai P3: "Báo lại · Huỷ" của một HV mở lại thì tin chung nhiều HV chỉ bớt HV đó', thu(() => {
    const x = dung(), sids = [x.sid, em(x.A, x.tvv), em(x.A, x.tvv)], hv = sids.map((sid) => ({ ...x, sid }));
    const ds = hv.map((h) => ra(h)); for (const h of hv) bao(h);
    chay(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id IN (${ds.map((r) => r.id).join(',')})`); lam(() => lpb.dongBoLienPhongLenh(ds.map((r) => r.id), P.mbManager.userId));
    const tin = () => all(`SELECT title t, hv, read_at doc, entity_id e, dedup_key k FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bao-ph-moi:%' AND title LIKE '%Huỷ%' ORDER BY id`, x.tvv).map((n) => JSON.parse(n.hv).sort());
    bang(tin(), [[...sids].sort()], 'dựng: một tin ba HV');
    const r2 = ra(hv[0]); huy(r2.id); bang(tin().sort((a: number[], b: number[]) => b.length - a.length), [[sids[1], sids[2]].sort(), [sids[0]]], 'tin chung còn hai HV, HV vừa mở lại có tin riêng');
    const chung = one(`SELECT title t, dedup_key k FROM notifications WHERE user_id = ? AND json_array_length(hv) = 2 AND title LIKE '%Huỷ%'`, x.tvv); assert(!chung.t.includes(one('SELECT full_name n FROM students WHERE id = ?', sids[0]).n) && chung.t.includes('2 HV'), chung.t);
  }));
  check('71l-21 · rà lần hai P3: bỏ Cần bàn giao mà TVV có "Báo lại · Chuyển lớp": TVV chỉ một tin', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id); const m = one('SELECT MAX(id) m FROM notifications').m; ra(x, x.C, HAI, { banGiao: false });
    bang([mo(x), all('SELECT dedup_key k FROM notifications WHERE id > ? AND user_id = ?', m, x.tvv).map((n) => String(n.k).split(':')[0])], [[LAI], ['bao-ph-moi']], 'tin của TVV');
    const y = dung(), m2 = one('SELECT MAX(id) m FROM notifications').m; ra(y, y.C, HAI, { banGiao: false }); bang(all('SELECT dedup_key k FROM notifications WHERE id > ? AND user_id = ?', m2, y.tvv).map((n) => String(n.k).split(':')[0]), ['cl-khong-bg'], 'không việc thì vẫn có tin');
  }));
  check('71l-22 · rà lần hai: TVV đã báo xong "Báo lại C" thì Hoàn tác Ngay hôm nay vẫn chạy: HV về lớp cũ, lần báo của TVV còn, có đúng một "Báo lại · Huỷ"', thu(() => {
    const x = dung(), r = ra(x); bao(x); huy(r.id);
    const kq = lam(() => cn.chuyenNgayCoHoanTac(P.mbManager, x.sid, [x.A, x.C], () => lenh.raLenh(P.mbManager, vao(x, x.C, NAY)), (k: any) => k.daChuyen.length > 0)); bang(mo(x), [LAI], 'dựng'); const v = bao(x);
    lam(() => cn.hoanTacChuyenNgay(P.mbManager, x.sid, kq.dao));
    bang([one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c, mo(x), one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', v).t, one('SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?', v).n], [x.A, [HUY], 'xong', 1], 'sau Hoàn tác');
  }));
  check('71l-23 · rà lần hai P3: hộp trước khi lưu kể "Báo lại" cả khi bỏ Cần bàn giao', thu(() => {
    const lamHop = (x: D, dich: number, tuan: string) => lam(() => lpb.seGiaoChuyenLop(x.sid, { id: x.A, ft: true, vao: cong(T2, -70) }, { id: dich, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: NAY, tuan })).baoLai?.[tuan]?.map((v: any) => v.viec);
    const x = dung(), r = ra(x); bao(x); huy(r.id); bang([lamHop(x, x.C, HAI), lamHop(x, x.B, HAI), lamHop(x, x.C, NAY)], [['Trao đổi với PH'], [], ['Trao đổi với PH']], 'PH đã nghe B'); const y = dung(); bang([lamHop(y, y.C, HAI), lamHop(y, y.C, NAY)], [[], []], 'PH chưa nghe gì');
  }));

  // ---------------------------------------------------------------- sửa sau rà lần ba: một hàm tính từ sự thật
  const oLop = (x: D) => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c as number;
  /** Quyết định từ lớp HV đang học. */
  const tiep = (x: D, dich: number, tuan: string) => ra({ ...x, A: oLop(x) }, dich, tuan).id;
  const ngayDao = (x: D, dich: number) => lam(() => cn.chuyenNgayCoHoanTac(P.mbManager, x.sid, [oLop(x), dich], () => lenh.raLenh(P.mbManager, vao({ ...x, A: oLop(x) }, dich, NAY)), (k: any) => k.daChuyen.length > 0)).dao as number;
  /** Quyết định đang chờ tới tuần: tuần ghi ở quyết định và việc thành hôm nay, rồi lượt quét chạy. */
  const denTuan = (x: D) => {
    const l = one(`SELECT id, lop_dich_id d, tuan_bat_dau t FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid);
    chay('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?', NAY, l.id); chay('UPDATE viec_bao_ph SET lenh_mau = ? WHERE lenh_chuyen_id = ? AND lenh_mau = ?', `${l.d}|${NAY}`, l.id, `${l.d}|${l.t}`);
    lam(() => lenh.thiHanhLenhDenHan(NAY)); bang([one('SELECT trang_thai t FROM lenh_chuyen_lop WHERE id = ?', l.id).t, oLop(x)], ['da_chuyen', l.d], 'dựng: tới tuần');
  };
  const chinhCua = (l: number) => one(`SELECT progress p FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?`, l)?.p;
  check('71l-24 · rà lần ba P2-6: (a) PH đã nghe C mà TVV mở lại việc B: không còn việc sang B; (b) HV từ C về B Ngay, TVV ghi "đã báo" C ở khung còn mở: một việc báo lại B', thu(() => {
    const a = dung(); ra(a); const va = bao(a); denTuan(a); tiep(a, a.C, HAI); bao(a); denTuan(a); bang(mo(a), [], 'a: dựng');
    moLai(a, va); bang(mo(a), [], 'a: mở lại việc B'); lai(a, va); bang(dangMo(a).map((v) => v[2]), [a.C], 'a: TVV ghi lại là đã báo B: PH vừa nghe B, HV ở C');
    const b = dung(); ra(b); bao(b); denTuan(b); tiep(b, b.C, NAY); const vb = viec(b).find((v) => v.tt === 'mo'); bang(dangMo(b).map((v) => v[2]), [b.C], 'b: dựng'); tiep(b, b.B, NAY); bang(mo(b), [], 'b: về lại B');
    lai(b, vb.id); bang(dangMo(b).map((v) => [v[0], v[2]]), [[MOI, b.B]], 'b: ghi đã báo C: báo HV từ C sang B'); bao(b); bang(mo(b), [], 'b: báo xong');
  }));
  check('71l-25 · rà lần ba P2-7: A→B đã chạy mà chưa báo PH, rồi B→C: Ngay hôm nay hay Từ tuần đều đúng một việc sang C; huỷ thì về việc sang B; HV về lại A thì hết việc; hộp trước khi lưu cũng nói vậy', thu(() => {
    const hopTu = (x: D, dich: number, tuan: string) => lam(() => lpb.seGiaoChuyenLop(x.sid, { id: oLop(x), ft: true, vao: cong(T2, -70) }, { id: dich, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: NAY, tuan })).viecGiao[tuan].some((v: any) => v.viec === 'Trao đổi với PH');
    const dungB = () => { const x = dung(); ra(x); denTuan(x); bang(dangMo(x).map((v) => v[2]), [x.B], 'dựng: việc B còn mở sau khi tới tuần'); return x; };
    const x = dungB(); bang([hopTu(x, x.C, NAY), hopTu(x, x.A, NAY)], [true, false], 'hộp'); const r = tiep(x, x.C, NAY); bang(dangMo(x), [[MOI, r, x.C]], 'Ngay'); lam(() => lpb.dongBoLienPhongLenh([r], P.mbManager.userId)); bang(dangMo(x), [[MOI, r, x.C]], 'đồng bộ lại');
    tiep(x, x.A, NAY); bang(mo(x), [], 'về A');
    const y = dungB(), q = tiep(y, y.C, HAI); bang(dangMo(y).map((v) => v[2]), [y.C], 'Từ tuần: chỉ việc C'); huy(q); bang(dangMo(y).map((v) => v[2]), [y.B], 'huỷ: PH chưa biết HV ở B');
    const z = dungB(), dao = ngayDao(z, z.C); lam(() => cn.hoanTacChuyenNgay(P.mbManager, z.sid, dao)); bang([oLop(z), dangMo(z).map((v) => v[2])], [z.B, [z.B]], 'Hoàn tác');
    const k = dung(); ra(k, k.B, NAY); bang(mo(k), [], 'Ngay ngay từ đầu'); tiep(k, k.C, NAY); bang(mo(k), [], 'PH chưa có việc nào: Ngay không sinh việc (N73)');
  }));
  check('71l-26 · rà lần ba P2-8: việc báo PH của quyết định trước đóng thì việc chính của quyết định trước tính lại', thu(() => {
    const x = dung(), r = ra(x); chay('UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE id = ?', cong(NAY, -1), r.id); denTuan(x);
    chay(`UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = nguoi_ra_lenh WHERE id = ?`, NOW, r.id); chay(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ? WHERE id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id = ?)`, NOW, r.id);
    chay(`UPDATE tasks SET progress = 'done' WHERE parent_task_id IN (SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa = ?)`, r.id);
    assert(chinhCua(r.id) && chinhCua(r.id) !== 'done', `dựng: việc chính A sang B còn mở ${chinhCua(r.id)}`); tiep(x, x.C, NAY); bang(chinhCua(r.id), 'done', 'việc chính A sang B');
  }));
  check('71l-27 · rà lần ba P3-9, P3-10: HV đi hai lớp, PH đã nghe huỷ; Hoàn tác Ngay khi TVV đã báo: lần báo gắn vào quyết định đã đưa HV vào lớp, không trỏ quyết định đã xoá', thu(() => {
    const x = dung(); ra(x); bao(x); denTuan(x); const q = tiep(x, x.C, HAI); bao(x); huy(q); bang(mo(x), [HUY], 'dựng'); bao(x); bang(mo(x), [], 'PH đã nghe: vẫn ở B');
    tiep(x, x.A, NAY); bang(dangMo(x).map((v) => v[2]), [x.A], 'về A: PH đang tin B');
    const z = dung(); ra(z); bao(z); denTuan(z); const qz = tiep(z, z.C, HAI); huy(qz); bang(mo(z), [], 'chưa báo C đã huỷ'); const q2 = tiep(z, z.C, BA); bao(z); huy(q2);
    const c = lam(() => bp.xemViecBaoPh(loadPrincipal(z.tvv), viec(z).find((v) => v.tt === 'mo').id)).chuyenLop; bang([c.loai, c.lopCu.id, c.lopMoi.id, c.tuan], ['huy', z.B, z.C, BA], 'khung Huỷ: lớp PH nghe cuối');
    const w = dung(); ra(w); bao(w); denTuan(w); tiep(w, w.C, NAY); bao(w); const qw = tiep(w, w.A, HAI); huy(qw); bang(mo(w), [], 'PH biết HV ở C, chưa nghe A');
    const y = dung(), r = ra(y); bao(y); denTuan(y); const dao = ngayDao(y, y.C), v = bao(y); lam(() => cn.hoanTacChuyenNgay(P.mbManager, y.sid, dao));
    bang([oLop(y), one('SELECT lenh_chuyen_id l, trang_thai t FROM viec_bao_ph WHERE id = ?', v), one('SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?', v).n], [y.B, { l: r.id, t: 'xong' }, 1], 'lần báo còn');
    bang(dangMo(y).map((k) => [k[0], k[2]]), [[LAI, y.B]], 'PH đang tin C mà HV ở B');
    assert(!one('SELECT 1 x FROM viec_bao_ph v WHERE v.student_id = ? AND v.lenh_chuyen_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id)', y.sid), 'không việc nào trỏ quyết định đã xoá');
  }));
  check('71l-28 · rà lần ba P3-3: việc đóng chỉ gỡ tin "Cập nhật" chưa đọc, tin đã đọc giữ', thu(() => {
    for (const doc of [false, true]) {
      const x = dung(), r = ra(x), khoa = `bao-ph-moi:${viec(x)[0].id}:doi`; chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.tvv); ra(x, x.B, BA);
      const co = () => one('SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?', x.tvv, khoa).n; bang(co(), 1, 'dựng: có tin Cập nhật');
      if (doc) chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.tvv); huy(r.id); bang(co(), doc ? 1 : 0, doc ? 'đã đọc' : 'chưa đọc');
    }
  }));
  check('71l-30 · quyết định đã tới tuần mà chưa chạy được vẫn là đang chờ: TVV mở lại, ghi lại hay HV có việc khác thì việc báo PH giữ; việc trỏ quyết định không còn thì không làm hỏng; TVV đã tự bỏ việc thì không dựng lại', thu(() => {
    const x = dung(), r = ra(x), v = bao(x); chay('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?', NAY, r.id); chay('UPDATE viec_bao_ph SET lenh_mau = ? WHERE id = ?', `${x.B}|${NAY}`, v);
    chay(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, bo_ly_do, tao_luc, lenh_chuyen_id, lenh_mau) VALUES (?, ?, ?, 'bo', 'system_lenh_huy', ?, 99999999, 'huy')`, x.sid, HUY, NAY, NOW);
    chay(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?,?,?,'chuyen_lop','giua-khoa',?,?,?,'huy','2020-01-01T00:00:00.000Z')`, x.sid, x.A, x.C, NAY, P.mbManager.userId, NAY);
    moLai(x, v); bang(dangMo(x), [[MOI, r.id, x.B]], 'mở lại'); lam(() => lpb.baoPhToiTuan([r.id])); bang(dangMo(x), [[MOI, r.id, x.B]], 'tính lại lần nữa'); lai(x, v); bang(mo(x), [], 'ghi lại');
    const y = dung(); ra(y); denTuan(y); chay(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'khac', bo_boi = ? WHERE student_id = ?`, y.tvv, y.sid); tiep(y, y.C, NAY); bang(mo(y), [], 'TVV đã tự bỏ việc B: PH coi như đã biết, Ngay không sinh việc');
  }));
  /** Quyết định Bảo lưu / Dừng học ở lớp HV đang học: trả mã quyết định, `dao`. */
  const nghi = (x: D, huong: string, tuan = HAI) => ra({ ...x, A: oLop(x) }, null as any, tuan, { huong, toClassId: null, lyDo: 'Nghỉ', ...(huong === 'bao_luu' ? { ngayXemLai: cong(T2, 90) } : {}) });
  /** Quyết định Bảo lưu tới tuần, HV Tạm dừng, rồi Quay lại học. */
  const nghiRoiVe = (x: D) => {
    const l = oLop(x); chay(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE student_id = ? AND trang_thai = 'cho'`, NAY, x.sid); lam(() => lenh.thiHanhLenhDenHan(NAY));
    bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'inactive', 'dựng: Tạm dừng'); lam(() => thv.quayLaiHoc(P.mbManager, x.sid, { cach: 'hoc_tiep' })); bang(oLop(x), l, 'dựng: Quay lại học');
  };
  check('71l-31 · rà lần cuối P2: "Báo lại · Huỷ" đang mở mà ra quyết định mới Bảo lưu, Dừng học: việc giữ; huỷ quyết định nghỉ vẫn đúng việc đó. Tạm dừng thật thì việc đóng, Quay lại học mà PH đang tin sai lớp thì đúng một việc (N581 câu 28, thay N539 ①)', thu(() => {
    for (const huong of ['bao_luu', 'dung_hoc']) {
      const x = dung(), r = ra(x); bao(x); huy(r.id); const v = viec(x)[1].id, q = nghi(x, huong);
      bang([mo(x), viec(x).length], [[HUY], 2], `${huong}: việc của quyết định trước giữ`); lam(() => lpb.dongBoLienPhongLenh([q.id], P.mbManager.userId)); bang(mo(x), [HUY], `${huong}: đồng bộ lại`);
      huy(q.id); bang([mo(x), viec(x).at(-1).id], [[HUY], v], `${huong}: huỷ quyết định nghỉ`);
    }
    const y = dung(), r = ra(y); bao(y); huy(r.id); nghi(y, 'bao_luu'); nghiRoiVe(y); bang([mo(y), viec(y).length], [[HUY], 2], 'Tạm dừng rồi Quay lại học: chính việc cũ mở lại');
    const z = dung(), rz = ra(z); bao(z); huy(rz.id); const q2 = ra(z, z.C); huy(q2.id); bang(mo(z), [HUY], 'dựng'); nghi(z, 'bao_luu'); nghiRoiVe(z);
    lai(z, viec(z).find((v) => v.lenh === q2.id).id); bang(mo(z), [HUY], 'Quay lại học rồi TVV ghi "đã báo C": HV ở A nên lại có việc báo');
    ra(y, y.C); bang(mo(y), [LAI], 'quyết định sau vẫn báo đúng');
    const w = dung(); ra(w); denTuan(w); const vw = bao(w); tiep(w, w.A, NAY); bao(w); moLai(w, viec(w).at(-1).id); moLai(w, vw); bang(mo(w), [], 'PH chưa nghe gì, HV đã về lại A: mở lại cũng không còn gì để báo');
  }));
  /** HV Tạm dừng thật (quyết định Bảo lưu tới tuần). */
  const tamDung = (x: D) => { nghi(x, 'bao_luu'); chay(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE student_id = ? AND trang_thai = 'cho'`, NAY, x.sid); lam(() => lenh.thiHanhLenhDenHan(NAY)); bang([one('SELECT status s FROM students WHERE id = ?', x.sid).s, mo(x)], ['inactive', []], 'dựng: Tạm dừng'); };
  const ve = (x: D, o: object = {}) => lam(() => thv.quayLaiHoc(P.mbManager, x.sid, { cach: 'hoc_tiep', ...o }));
  check('71l-33 · N581 câu 28: Quay lại học, kể cả hẹn ngày: PH chưa nghe lần đã chạy thì đúng một việc nói lớp HV đang học; PH hiểu đúng thì không việc; Hoàn tác thì việc đóng lại, quay lại lần nữa vẫn một việc', thu(() => {
    const x = dung(), r = ra(x), v = viec(x)[0].id; denTuan(x); tamDung(x); ve(x); bang([dangMo(x), viec(x).length, viec(x)[0].id], [[[MOI, r.id, x.B]], 1, v], 'PH chưa nghe B: chính việc cũ mở lại');
    lam(() => thv.hoanTacQuayLai(P.mbManager, x.sid)); bang(mo(x), [], 'Hoàn tác: HV lại Tạm dừng'); ve(x); bang([dangMo(x), viec(x).length], [[[MOI, r.id, x.B]], 1], 'quay lại lần nữa');
    const h = dung(), rh = ra(h); denTuan(h); tamDung(h); ve(h, { tuan: HAI }); bang(mo(h), [], 'mới hẹn: chưa có việc'); chay('UPDATE students SET hen_quay_lai_tuan = ? WHERE id = ?', NAY, h.sid); bang(lam(() => thv.chayHenQuayLai(NAY, 999)), 1, 'dựng: hẹn chạy'); bang([oLop(h), dangMo(h)], [h.B, [[MOI, rh.id, h.B]]], 'hẹn tới tuần');
    const d = dung(); ra(d); bao(d); denTuan(d); tamDung(d); ve(d); bang(mo(d), [], 'PH đã nghe B');
    const t = dung(); ra(t); denTuan(t); chay(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'khac', bo_boi = ? WHERE student_id = ?`, t.tvv, t.sid); tamDung(t); ve(t); bang(mo(t), [], 'TVV đã tự bỏ việc');
  }));
  check('71l-34 · N581 câu 28: Quay lại học sang LỚP KHÁC: việc không bao giờ nói lớp HV không học; về đúng lớp PH đang tin thì không việc', thu(() => {
    const x = dung(); ra(x); denTuan(x); tamDung(x); ve(x, { lopMoiId: x.C }); bang([oLop(x), mo(x)], [x.C, []], 'HV ở C: không việc nói B');
    const a = dung(); ra(a); denTuan(a); tamDung(a); ve(a, { lopMoiId: a.A }); bang([oLop(a), mo(a)], [a.A, []], 'về A, PH vẫn tin A');
    const b = dung(); ra(b); bao(b); denTuan(b); tamDung(b); ve(b, { lopMoiId: b.A }); bang([oLop(b), mo(b)], [b.A, [HUY]], 'về A, PH đang tin B: báo lại');
    lam(() => thv.hoanTacQuayLai(P.mbManager, b.sid)); bang(mo(b), [], 'Hoàn tác');
  }));
  check('71l-32 · rà lần cuối P3: huỷ nhiều quyết định một lượt thì tin "Cập nhật" chưa đọc của cả lô gỡ', thu(() => {
    const x = dung(), hv = [x, { ...x, sid: em(x.A, x.tvv) }], ds = hv.map((h) => ra(h)); chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', NOW, x.tvv); for (const h of hv) ra(h, x.B, BA);
    const co = () => one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND read_at IS NULL AND (dedup_key LIKE 'bao-ph-moi:%:doi' OR body LIKE '%:doi"%')`, x.tvv).n; assert(co() > 0, 'dựng: có tin Cập nhật');
    const kq = lam(() => lenh.huyNhieuLenh(P.mbManager, ds.map((r) => r.id), null)); bang([kq.ok.length, co()], [2, 0], 'sau khi huỷ cả lô');
  }));
  /**
   * Chuỗi ngẫu nhiên, hạt giống cố định. Bất biến ③ soi từ dữ liệu, không qua mã đang kiểm: ① lần báo xong sau cùng · ② lớp HV đang học hoặc quyết định đang chờ · khác nhau thì đúng một việc mở nói đúng ②, giống nhau thì không.
   * Đang chờ Bảo lưu, Dừng học: việc đang mở trước đó giữ nguyên, không việc mới (LOI-4). Tạm dừng rồi Quay lại học không đổi gì điều PH đang tin (N581 câu 28).
   * PH chưa nghe lần nào: đang chờ thì một việc; không thì theo `no` (lớp PH vẫn tin khi một lần Từ tuần đã chạy mà chưa báo), Ngay hôm nay không sinh việc (N73).
   */
  let tuChoi = 0;
  const chuoi = (hat: number, soBuoc: number) => {
    let h = hat; const rnd = (n: number) => { h = (h * 1103515245 + 12345) % 2147483648; return Math.floor((h / 2147483648) * n); }, chon = <T>(ds: T[]): T => ds[rnd(ds.length)];
    const x = dung(), lops = [x.A, x.B, x.C], ten = (c: unknown) => 'ABC'[lops.indexOf(Number(c))] ?? String(c), vet: string[] = [];
    let no: number | null = null, daRut = false, truocNghi: string | null = null, tuan = 2, cuoi: { loai: string; dao: number; no: number | null; daRut: boolean } | null = null;
    const cho = () => one(`SELECT id, huong hg, lop_dich_id d, tuan_bat_dau t FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid);
    const nghe = () => one(`SELECT v.lenh_mau m, l.lop_nguon_id ng FROM viec_bao_ph v JOIN lenh_chuyen_lop l ON l.id = v.lenh_chuyen_id WHERE v.student_id = ? AND v.trang_thai = 'xong' ORDER BY (SELECT MAX(n.id) FROM viec_bao_ph_lan n WHERE n.viec_id = v.id AND n.ket_qua = 'da_bao') DESC LIMIT 1`, x.sid);
    const lopCua = (m: string, ng: number) => (m === 'huy' ? ng : Number(m.split('|')[0]));
    const dangMoId = () => JSON.stringify(viec(x).filter((v) => v.tt === 'mo').map((v) => v.id));
    const soi = () => {
      const c = cho(), o = oLop(x), n = nghe(), ds = all(`SELECT v.lenh_mau m, l.lop_nguon_id ng FROM viec_bao_ph v LEFT JOIN lenh_chuyen_lop l ON l.id = v.lenh_chuyen_id WHERE v.student_id = ? AND v.trang_thai = 'mo' AND v.lenh_chuyen_id IS NOT NULL`, x.sid);
      const noi = ds.map((v) => (c ? v.m : lopCua(v.m, v.ng))), dung2 = c ? `${c.d}|${c.t}` : o;
      const can = n ? (c ? n.m !== dung2 : lopCua(n.m, n.ng) !== o) : c ? true : no !== null;
      if (c && c.d === null) { if (truocNghi !== null) assert(dangMoId() === truocNghi, `hạt ${hat}: ${vet.join(' ')} → trước ${truocNghi}, nay ${dangMoId()}`); else assert(ds.length <= 1 && ds.every((v) => lopCua(v.m, v.ng) === o), `hạt ${hat}: ${vet.join(' ')} → mở ${JSON.stringify(ds)}`); }
      else if (!n && daRut && !c) assert(noi.length <= 1 && noi.every((v) => v === dung2), `${hat}: ${vet.join(' ')} → mở ${JSON.stringify(ds)}`);   // PH nghe rồi TVV rút: chỉ đòi không nói sai
      else assert(JSON.stringify(noi) === JSON.stringify(can ? [dung2] : []), `hạt ${hat}: ${vet.join(' ')} → PH nghe ${n ? ten(lopCua(n.m, n.ng)) : 'chưa'}, HV ở ${ten(o)}${c ? `, chờ sang ${ten(c.d)} ${c.t}` : ''}, mở ${JSON.stringify(ds.map((v) => [v.m === 'huy' ? 'huỷ' : ten(lopCua(v.m, v.ng)), v.m]))}`);
      const mat = one(`SELECT COUNT(*) n FROM viec_bao_ph v WHERE v.student_id = ? AND v.lenh_chuyen_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.id = v.lenh_chuyen_id)`, x.sid).n; bang(mat, 0, `${hat}: ${vet.join(' ')}: việc trỏ quyết định đã xoá`);
    };
    for (let i = 0; i < soBuoc; i++) try {
      const c = cho(), o = oLop(x), khac = lops.filter((l) => l !== o), moViec = viec(x).filter((v) => v.tt === 'mo'), xong = viec(x).filter((v) => v.tt === 'xong'), dong = viec(x).filter((v) => v.tt === 'bo');
      const buoc: string = chon<string>(['quyet', 'quyet', 'ngay', 'ngay', 'nghi', ...(c && c.hg === 'bao_luu' ? ['ve', 've'] : []), ...(c ? ['huy', ...(c.d === null ? [] : ['den', 'den'])] : []), ...(moViec.length ? ['bao', 'bao', 'bao'] : []), ...(xong.length ? ['moLai'] : []), ...(dong.length ? ['ghiDong'] : []), ...(cuoi ? ['hoanTac', 'hoanTac'] : [])]);
      if (!['bao', 'moLai', 'ghiDong'].includes(buoc)) truocNghi = null;
      if (buoc === 'nghi') { const hg = chon(['bao_luu', 'dung_hoc']); vet.push(hg); if (!c) truocNghi = dangMoId(); cuoi = { loai: buoc, no, daRut, dao: nghi(x, hg, cong(T2, 7 * tuan++)).dao }; }
      else if (buoc === 've') { vet.push('tạm dừng, quay lại'); nghiRoiVe(x); cuoi = null; }
      else if (buoc === 'quyet') { const d = chon(khac), t = c && rnd(2) ? c.t : cong(T2, 7 * tuan++); vet.push(`quyết ${ten(d)}`); cuoi = { loai: buoc, no, daRut, dao: ra({ ...x, A: o }, d, t, { lyDo: `Thử ${i}` }).dao }; }
      else if (buoc === 'ngay') { const d = chon(khac); vet.push(`ngay ${ten(d)}`); const truoc = { no, daRut }; cuoi = { loai: buoc, ...truoc, dao: ngayDao(x, d) }; if (no === d) no = null; }
      else if (buoc === 'huy') { vet.push('huỷ'); huy(c.id); cuoi = null; }
      else if (buoc === 'den') { vet.push(`tới tuần ${ten(c.d)}`); denTuan(x); if (!nghe() && no === null) no = o; else if (no === c.d) no = null; cuoi = null; }
      else if (buoc === 'bao') { vet.push('báo'); lai(x, moViec[0].id); no = null; daRut = false; truocNghi = null; }
      else if (buoc === 'moLai') { vet.push('mở lại'); truocNghi = null; moLai(x, chon(xong).id); if (!nghe()) daRut = true; }
      else if (buoc === 'ghiDong') { const v = chon(dong); if (viec(x).some((y) => y.id === v.id && y.tt !== 'bo')) continue; vet.push('ghi việc đã đóng'); lai(x, v.id); no = null; daRut = false; truocNghi = null; }
      else if (cuoi) { vet.push(`Hoàn tác ${cuoi.loai}`); const k: { loai: string; dao: number; no: number | null; daRut: boolean } = cuoi; cuoi = null;
        /* TVV báo xong bước cuối làm việc chính tự xong thì Hoàn tác bị từ chối (có từ trước): không gì đổi, bất biến vẫn phải đúng. */
        try { lam(() => (k.loai === 'ngay' ? cn.hoanTacChuyenNgay(P.mbManager, x.sid, k.dao) : ht.hoanTacLenhTuanSau(P.mbManager, one('SELECT * FROM ghi_dao WHERE id = ?', k.dao)))); } catch (e) { if ((e as any).status !== 409) throw e; tuChoi++; vet.push('(từ chối)'); soi(); continue; }
        if (!nghe()) { no = k.no; daRut ||= k.daRut; } }
      soi();
    } catch (e) { throw (e as Error).message.startsWith('hạt') ? e : new Error(`hạt ${hat}: ${vet.join(' ')} → ${(e as Error).message}`); }
  };
  check('71l-29 · rà lần ba: nhiều chuỗi ngẫu nhiên có hạt giống (quyết, sửa, huỷ, Ngay, tới tuần, báo, mở lại, ghi việc đã đóng, Hoàn tác; ba lớp): sau mỗi bước đúng một việc nói đúng lớp khi PH đang tin điều khác, không thì không việc nào', () => {
    const hong: string[] = []; const n = Number(process.env.SO_CHUOI ?? 24);
    for (let hat = 1; hat <= n; hat++) try { thu(() => chuoi(hat * 7919, Number(process.env.SO_BUOC ?? 14)))(); } catch (e) { hong.push(String((e as Error).message).slice(0, 420)); }
    console.log(`      ${n} chuỗi, Hoàn tác bị từ chối ${tuChoi} lần`); assert(tuChoi <= n / 10, `Hoàn tác bị từ chối ${tuChoi} lần`);
    assert(!hong.length, `${hong.length}/${n} chuỗi sai:\n        ${hong.slice(0, 6).join('\n        ')}`);
  });

  const hl: any = await import('../students/hangLoat.ts');
  const ketThuc = (x: D) => { lam(() => voiXacNhan(() => thv.doiTrangThai(P.mbManager, x.sid, { status: 'finished', date: NAY, reason: 'Thử' }))); bang([one('SELECT status s FROM students WHERE id = ?', x.sid).s, mo(x)], ['finished', []], 'dựng: Kết thúc học'); };
  check('71l-35 · rà 76b: HV Kết thúc học, Quay lại học rồi Hoàn tác: việc báo PH đóng lại như lúc Tạm dừng; quay lại lần nữa vẫn một việc; Hoàn tác Kết thúc học thì đúng việc cũ mở lại', thu(() => {
    const x = dung(), r = ra(x), v = viec(x)[0].id, can = [[[MOI, r.id, x.B]], 1]; denTuan(x); ketThuc(x); ve(x); bang([dangMo(x), viec(x).length], can, 'quay lại');
    lam(() => thv.hoanTacQuayLai(P.mbManager, x.sid)); bang([mo(x), viec(x)[0].ly], [[], 'system_luu_tru'], 'Hoàn tác'); ve(x); bang([dangMo(x), viec(x).length], can, 'quay lại lần nữa');
    lam(() => thv.hoanTacQuayLai(P.mbManager, x.sid)); lam(() => voiXacNhan(() => st.hoanTacKetThuc(P.mbManager, x.sid))); bang([dangMo(x), viec(x)[0].id], [can[0], v], 'Hoàn tác Kết thúc học');
  }));
  check('71l-36 · rà 76b: Học lại hàng loạt, Học tiếp sau thi, Lộ trình mới cho HV đã nghỉ cũng tính lại việc báo PH; Hoàn tác thì việc đóng lại; HV đang học đổi bước tiếp thì việc giữ', thu(() => {
    const loat = (x: D, viec: string) => { const k = lam(() => voiXacNhan(() => hl.chay(P.mbManager, { viec, studentIds: [x.sid], lyDo: 'Thử', date: NAY, moLaiLop: true }))); assert(k.ok.length === 1, JSON.stringify(k)); };
    const l = dung(), rl = ra(l); denTuan(l); ketThuc(l); loat(l, 'hoc-lai'); bang(dangMo(l), [[MOI, rl.id, l.B]], 'hàng loạt'); loat(l, 'hoan-tac-hoc-lai'); bang(mo(l), [], 'hàng loạt: Hoàn tác');
    const thi = (x: D) => { const cy = one('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', x.sid).id as number; chay(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`, cong(NAY, -3), cy); return cy; };
    for (const [ten, nghi] of [['Tạm dừng', tamDung], ['Kết thúc học', ketThuc]] as const) for (const chon of [{ chon: 'hoc_tiep' }, { chon: 'lo_trinh_moi', route: 'LT2', taoViec: false }]) {
      const x = dung(), r = ra(x); denTuan(x); const cy = thi(x); nghi(x); const nhan = `${ten} · ${chon.chon}`;
      lam(() => voiXacNhan(() => bt.chonBuocTiep(P.mbManager, cy, chon))); bang(dangMo(x), [[MOI, r.id, x.B]], nhan);
      lam(() => voiXacNhan(() => bt.boChonBuocTiep(P.mbManager, cy))); bang([one('SELECT status s FROM students WHERE id = ?', x.sid).s === 'active', mo(x)], [false, []], `${nhan}: Hoàn tác`);
    }
    const d = dung(), rd = ra(d); denTuan(d); const cy = thi(d); lam(() => voiXacNhan(() => bt.chonBuocTiep(P.mbManager, cy, { chon: 'lo_trinh_moi', route: 'LT2', taoViec: false }))); bang(dangMo(d), [[MOI, rd.id, d.B]], 'đang học');
    lam(() => voiXacNhan(() => bt.boChonBuocTiep(P.mbManager, cy))); bang(dangMo(d), [[MOI, rd.id, d.B]], 'đang học: Hoàn tác');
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
