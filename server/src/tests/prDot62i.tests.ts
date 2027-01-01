/**
 * PHÉP KIỂM ĐỢT 62i (N543, chủ SP 29/12): đã quyết thì việc sinh ngay, nhận thông tin xong chậm nhất Chủ nhật trước tuần xảy ra.
 *  1 · hạn Nhận thông tin (GVCN, BPXL) một hàm · 2 · ba loại hẹn sinh việc, tin lúc lưu · 3 · tới tuần chỉ thi hành · 4 · đổi hẹn thì việc đổi theo, một tin gộp · 5 · huỷ, Hoàn tác, HV nghỉ.
 */
export async function runPrDot62iTests(t: any) {
  const batAdmin = (await import('./tatAdminMau.ts')).tatAdminMau(t.conn);   // Đợt 70: Admin thử ở prDot70
  try { await than(t); } finally { batAdmin(); }
}
async function than(t: any) {
  const { checkAsync, check, assert, conn, P } = t;
  console.log('\nĐợt 62i · Việc sinh ngay lúc quyết');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho, soCauSql, voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  /* Tuần thử: T2 01/03/2027; tuần kề 08/03, ba tuần sau 22/03. */
  const T2 = '2027-03-01', T6 = cong(T2, 4), T7 = cong(T2, 5), CN = cong(T2, 6), KE = cong(T2, 7), BA = cong(T2, 21);
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `d62i.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot62i', fullName: `Thử D62i ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const TVV = nguoi('consultant'), HEAD = nguoi('manager');
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = (start = cong(T2, -70)) => {
    seq += 1;
    const l = intake.createClass(P.admin, { code: `MB I62-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher'), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler');
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    return { id: l, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  const em = (classId: number) => {
    seq += 1;
    const bd = cong(T2, -70);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-I62-${seq}`, `Học viên I62 ${seq}`, `hoc vien i62 ${seq}`, MB, TVV, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`)
      .run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy, ten: `Học viên I62 ${seq}` };
  };
  type Goi = (ai: number, url: string, body?: unknown, method?: string) => Promise<any>;
  async function vaoNgay<R>(ngay: string, fn: (goi: Goi) => Promise<R>): Promise<R> {
    const cu = getConfig('demo_date');
    const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
    const goi: Goi = async (ai, url, body, method = body === undefined ? 'GET' : 'POST') => {
      if (!phien.has(ai)) {
        const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
        phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(goc + url, { method, headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, body: body === undefined ? undefined : JSON.stringify(body) });
      const x = await r.json().catch(() => null);
      if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${JSON.stringify(x)}`);
      return x;
    };
    const sangNgay = () => conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa LIKE 'quet:%'`).run();
    try { setConfig('demo_date', ngay); xoaNho(); sangNgay(); return await fn(goi); } finally { may.close(); setConfig('demo_date', cu); xoaNho(); sangNgay(); }
  }
  /** Việc con của HV (chính bỏ ra), theo thứ tự sinh. */
  const viec = (sid: number) => all(`SELECT t.id, t.title, t.assignee_user_id AS u, t.due_date AS han, t.progress AS tt, t.note, t.class_id AS lop FROM tasks t JOIN task_students s ON s.task_id = t.id
      WHERE s.student_id = ? AND t.parent_task_id IS NOT NULL ORDER BY t.id`, sid);
  const hanCua = (l: { gvcn: number; bpxl: number }, ds: any[]) => [l.gvcn, l.bpxl].map((u) => ds.filter((v) => v.u === u).map((v) => v.han).join());

  // ------------------------------------------------------------------ 1 · hạn
  const NGAY = [T2, T6, T7, CN];
  /** [GVCN, BPXL] đúng luật: GVCN = Chủ nhật trước tuần đó; BPXL = Chủ nhật tuần giao (ít nhất 3 ngày) nếu sớm hơn. */
  const CAN: Record<string, [string, string][]> = { [KE]: [[CN, CN], [CN, CN], [CN, CN], [CN, CN]], [BA]: [[cong(BA, -1), CN], [cong(BA, -1), KE], [cong(BA, -1), cong(KE, 1)], [cong(BA, -1), cong(KE, 2)]] };
  check('D62i-1a · hanNhanTin: quyết T2, T6, T7, CN cho tuần kề, ba tuần sau: không sau Chủ nhật trước tuần đó, không trước hôm nay; làm ngay, không tuần thì như cũ', () => {
    for (const tuan of [KE, BA]) bang(NGAY.map((n) => [d.hanNhanTin('GVCN', tuan, n), d.hanNhanTin('BPXL', tuan, n)]), CAN[tuan], `tuần ${tuan}`);
    for (const n of NGAY) bang([d.hanNhanTin('GVCN', n, n), d.hanNhanTin('BPXL', null, n), d.hanNhanTin('Head', undefined, n)], [d.hanChuNhat(n), d.hanChuNhat(n), d.hanChuNhat(n)], `ngay ${n}`);
    bang([d.hanNhanTin('GVCN', cong(T2, 2), T2), d.hanNhanTin('BPXL', cong(T2, 2), T2)], [T2, T2], 'khai giảng giữa tuần này: trong ngày');
  });
  await checkAsync('D62i-1b · chuyển lớp từ tuần kề, quyết T7: BPXL hạn đúng Chủ nhật trước tuần vào; đổi muộn hơn thì giữ hạn; TVV, Bàn giao giữ luật cũ; hộp báo trước cùng hạn', async () => {
    const A = lop(), D = lop(), x = em(A.id);
    await vaoNgay(T7, async (goi) => {
      const xem = llt.xemChuyenLop(loadPrincipal(HEAD), x.sid, D.id); xoaNho();
      const lenh = (tuan: string) => goi(HEAD, `/students/${x.sid}/transfer`, { huong: 'chuyen_lop', toClassId: D.id, tuan, lyDo: 'Thử 62i' });
      const nt = () => one(`SELECT v.han FROM viec_nhan_tin v WHERE v.class_id = ? AND v.trang_thai = 'mo'`, D.id)?.han;
      const bp = () => one(`SELECT han FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, x.sid)?.han;
      bang(xem.seGiao.viecGiao[KE].filter((v: any) => v.vai === 'BPXL').map((v: any) => v.han), [CN], 'hộp báo trước');
      await lenh(KE); bang([nt(), bp()], [CN, d.hanTruocTuanVao(KE, T7)], 'tuần kề');
      await lenh(cong(T2, 14)); bang([nt(), bp()], [CN, d.hanTruocTuanVao(cong(T2, 14), T7)], 'dời muộn hơn: BPXL giữ hạn (N430)');
    });
  });
  await checkAsync('D62i-1b2 · quyết T7 cho ba tuần sau rồi dời về tuần kề: hạn BPXL không ở lại sau ngày vào lớp', async () => {
    const A = lop(), D = lop(), x = em(A.id);
    await vaoNgay(T7, async (goi) => {
      const han: string[] = [];
      for (const tuan of [BA, KE]) { await goi(HEAD, `/students/${x.sid}/transfer`, { huong: 'chuyen_lop', toClassId: D.id, tuan, lyDo: 'Thử 62i' }); han.push(one(`SELECT v.han FROM viec_nhan_tin v WHERE v.class_id = ? AND v.trang_thai = 'mo'`, D.id).han); }
      bang(han, [cong(KE, 1), CN]);
    });
  });
  await checkAsync('D62i-1c · hai HV cùng vào một lớp, tuần khác nhau: hạn BPXL theo tuần sớm nhất, kể cả HV sau vào tuần muộn hơn', async () => {
    const A = lop(), D = lop(), x = em(A.id), y = em(A.id);
    await vaoNgay(T7, async (goi) => {
      const lenh = (sid: number, tuan: string) => goi(HEAD, `/students/${sid}/transfer`, { huong: 'chuyen_lop', toClassId: D.id, tuan, lyDo: 'Thử 62i' });
      await lenh(x.sid, KE); await lenh(y.sid, BA);
      bang(all(`SELECT han FROM viec_nhan_tin WHERE class_id = ? AND trang_thai = 'mo'`, D.id).map((r) => r.han), [CN]);
    });
  });
  await checkAsync('D62i-1d · đổi GV từ tuần kề, lưu CN: BPXL hạn trong ngày; dời muộn hơn thì giữ, lưu cho ba tuần sau rồi dời về tuần kề thì hạn theo', async () => {
    const A = lop(), moi = nguoi('teacher');
    const pc: any = await import('../classes/phanCongGv.ts');
    await vaoNgay(CN, async () => {
      pc.luuPhanCong(loadPrincipal(HEAD), { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(KE).id }, lop: [{ classId: A.id, slots: [{ userId: moi, skill: null, isCore: true }, { userId: moi, skill: 'listening', isCore: false }, { userId: A.gvbm, skill: 'reading', isCore: false }] }] }); xoaNho();
      const nt = () => one(`SELECT han FROM viec_nhan_tin WHERE class_id = ? AND loai = 'doi_gv'`, A.id)?.han;
      bang(nt(), CN, 'tuần kề');
      pc.doiMocCho(loadPrincipal(HEAD), all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, A.id).map((r) => r.id), { loai: 'tuan', tuanId: week.ensurePeriod(BA).id }); xoaNho();
      bang(nt(), CN, 'dời muộn hơn');
      conn.prepare('UPDATE viec_nhan_tin SET han = ? WHERE class_id = ?').run(cong(KE, 2), A.id);
      pc.doiMocCho(loadPrincipal(HEAD), all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, A.id).map((r) => r.id), { loai: 'tuan', tuanId: week.ensurePeriod(KE).id }); xoaNho();
      bang(nt(), CN, 'dời về tuần kề');
    });
  });
  await checkAsync('D62i-1e · HV mới, lớp mới chưa khai giảng: GVCN, BPXL hạn trước tuần khai giảng; lớp đang chạy như cũ', async () => {
    for (const [start, n] of [[KE, T7], [BA, T2], [cong(T2, -70), T6]]) await vaoNgay(n, async () => {
      const L = lop(start);
      const vao = { classId: L.id, taoViec: true, rows: [{ fullName: `Em mới ${seq}`, target: 6.5 }] };
      const xem = intake.xemTruocNhap(loadPrincipal(HEAD), vao).viec.filter((v: any) => v.viec === 'Nhận thông tin').map((v: any) => [v.vai, v.han]); xoaNho();
      intake.commitIntake(loadPrincipal(HEAD), vao); xoaNho();
      const ds = all(`SELECT assignee_user_id u, due_date han FROM tasks WHERE class_id = ? AND parent_task_id IS NOT NULL`, L.id);
      const tuan = start > n ? start : null;
      bang(hanCua(L, ds), [d.hanNhanTin('GVCN', tuan, n), d.hanNhanTin('BPXL', tuan, n)], `khai giảng ${start}, thêm ${n}`);
      bang(xem, [['GVCN', d.hanNhanTin('GVCN', tuan, n)], ['BPXL', d.hanNhanTin('BPXL', tuan, n)]], 'hộp báo trước');
      bang(one(`SELECT due_date han FROM tasks WHERE class_id = ? AND tuyen_loai = 'hv_moi'`, L.id).han, [d.hanNhanTin('GVCN', tuan, n), d.hanNhanTin('BPXL', tuan, n)].sort().at(-1), 'việc chính theo việc con muộn nhất');
    });
  });

  // ------------------------------------------------------------------ 2–5 · hẹn
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const hv: any = await import('../students/trangThaiHv.ts');
  const st: any = await import('../students/students.ts');
  const lenhSvc: any = await import('../classes/lenhChuyen.ts');
  const thv: any = await import('../students/trangThaiHv.ts'), hl: any = await import('../students/hangLoat.ts'), ktl: any = await import('../classes/xoaKetThucLop.ts');
  const Q = () => loadPrincipal(HEAD), QV = () => loadPrincipal(TVV);
  const coKq = (cy: number) => conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`).run(cong(T2, -3), cy);
  const emThi = (l: number) => { const x = em(l); coKq(x.cy); return x; };
  const chinh = (sid: number) => all(`SELECT t.id, t.title, t.tuyen_loai AS loai, t.tuyen_khoa AS khoa, t.due_date AS han, t.progress AS tt FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.parent_task_id IS NULL ORDER BY t.id`, sid);
  /** Tin về HV (theo tên hoặc HV gắn tin) của một người, chữ gọn. */
  const tin = (sid: number, u?: number) => all(`SELECT n.id, n.user_id AS u, n.title, n.body, n.read_at AS doc, n.dedup_key AS k FROM notifications n JOIN students s ON s.id = ? WHERE (instr(n.title, s.full_name) OR instr(COALESCE(n.body, ''), s.full_name) OR (n.entity_type = 'student' AND n.entity_id = s.id)) ${u ? 'AND n.user_id = ?' : ''} ORDER BY n.id`, ...(u ? [sid, u] : [sid]));
  const docHet = (u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(new Date().toISOString(), u);
  const xongViec = (id: number) => conn.prepare(`UPDATE tasks SET progress = 'done', completed_at = ? WHERE id = ?`).run(T2, id);
  const chon = (cy: number, body: any, p = Q()) => { const r = bt.chonBuocTiep(p, cy, body); xoaNho(); return r; };
  const bo = (cy: number, motBuoc = false) => { const r = bt.boChonBuocTiep(Q(), cy, motBuoc); xoaNho(); return r; };
  const quay = (sid: number, body: any, p = Q()) => { const r = hv.quayLaiHoc(p, sid, body); xoaNho(); return r; };
  const suaHen = (sid: number, lam: string, luc?: string) => { const r = hv.suaHenQuayLai(Q(), sid, lam, luc); xoaNho(); return r; };
  const dung = (sid: number) => {
    const cu = getConfig('demo_date'); setConfig('demo_date', T2); xoaNho();
    try { st.setStudentStatus(Q(), sid, 'inactive', cong(T2, -14), 'Thử'); } finally { setConfig('demo_date', cu); xoaNho(); }
    conn.prepare(`DELETE FROM notifications WHERE dedup_key LIKE 'tuyen-le:tam_dung:%'`).run();
  };
  /** Cả kho trừ nhật ký, lịch sử chỉ thêm dòng; ba tập có mốc lưu riêng thì so ở phép khác. */
  const KHONG_SO = ['audit_logs', 'ghi_dao', 'task_history', 'journey_events', 'nghia_vu', 'moc_he_thong', 'user_sessions', 'sessions', 'users', 'learning_cycles', 'students', 'ban_chup_lo_trinh', 'ban_chup_luot'];
  const caKho = () => all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !KHONG_SO.includes(b))
    .flatMap((b) => all(`SELECT rowid AS r_, * FROM "${b}" ORDER BY rowid`).filter((r) => b !== 'notifications' || !/^(hoc_tiep|gv:buoc_tiep):/.test(r.dedup_key ?? ''))
      .map((r) => `${b} ${JSON.stringify(b === 'notifications' ? { ...r, r_: 0, id: 0 } : r)}`));   // tin gỡ rồi trả: số dòng có thể mới, chữ và giờ như cũ
  let cauToi = 0;
  const toi = (n: string) => vaoNgay(n, async () => { const c0 = soCauSql(); lenhSvc.quetLenhDenHan(n); xoaNho(); hv.chayHenQuayLai(n, 500); xoaNho(); cauToi = soCauSql() - c0; });   // lượt quét khi đọc chỉ làm 3 HV
  const NGAY_HEN = T6, LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const HT = { chon: 'hoc_tiep', batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true };
  /** Ba loại hẹn giữ lớp: [tên, lưu hẹn (thân thêm), loại việc]. */
  const HEN: [string, (l: number) => { sid: number; cy: number; ten: string }, (x: any, them?: any, p?: any) => any, string][] = [
    ['Lộ trình mới', emThi, (x, them = {}, p) => chon(x.cy, { ...LTM, ...them }, p), 'lo_trinh_moi'],
    ['Học tiếp', emThi, (x, them = {}, p) => chon(x.cy, { ...HT, ...them }, p), 'hoc_tiep'],
    ['Quay lại học · Học tiếp', (l) => { const x = em(l); dung(x.sid); return x; }, (x, { batDau, ...them } = {} as any, p) => quay(x.sid, { cach: 'hoc_tiep', tuan: batDau ?? BA, thiTiep: '2027-09', taoViec: true, ...them }, p), 'quay_lai'],
    ['Quay lại học · Lộ trình mới', (l) => { const x = em(l); dung(x.sid); return x; }, (x, { batDau, ...them } = {} as any, p) => quay(x.sid, { cach: 'lo_trinh_moi', tuan: batDau ?? BA, mucTieu: '7', route: 'LT2', thiTiep: '2027-09', ...them }, p), 'lo_trinh_moi'],
  ];
  const W = (n: string, h = NGAY_HEN) => d.tuanLich(n, h).replace(' ', '\u00a0');

  for (const [ten, dungEm, hen, loai] of HEN) {
    await checkAsync(`D62i-2 · ${ten} hẹn tuần: việc, tin có ngay lúc lưu, hạn trước tuần đó, mô tả đủ`, async () => {
      for (const n of NGAY) for (const tuan of [KE, BA]) await vaoNgay(n, async () => {
        const L = lop(), x = dungEm(L.id), da = viec(x.sid).length;
        hen(x, { batDau: tuan });
        const ds = viec(x.sid).slice(da), c = chinh(x.sid).at(-1);
        bang(hanCua(L, ds), CAN[tuan][NGAY.indexOf(n)], `quyết ${n} cho ${tuan}`);
        bang([c.loai, c.tt, c.han], [loai, 'not_started', cong(tuan, -1)], 'việc chính');
        for (const v of ds) for (const can of [`: ${L.ma}`, `- Bắt đầu: ${W(tuan, n)}`, '- Target: ', '- Thi tiếp: ', '- Môn học: ']) assert(v.note.includes(can), `mô tả thiếu "${can}": ${v.note}`);
        const bao = tin(x.sid).filter((r: any) => !r.k.startsWith('gv:') && r.k.includes(loai));
        if (loai !== 'hoc_tiep') assert(bao.some((r: any) => r.u === L.gvbm && r.body === `Bắt đầu ${d.tuanLich(tuan, n)}`), `GV bộ môn có tin: ${JSON.stringify(bao)}`);
        for (const u of [L.gvcn, L.bpxl, L.gvbm, TVV]) assert(bao.filter((r: any) => r.u === u).length + ds.filter((v: any) => v.u === u).length <= 1, `mỗi người một tin (${u}): ${JSON.stringify(bao)}`);
      });
    });
    await checkAsync(`D62i-2 · ${ten} hẹn, không giao việc: chỉ tin, gửi lúc lưu; tới tuần không báo lần hai`, async () => {
      const L = lop(), x = dungEm(L.id), da = viec(x.sid).length;
      await vaoNgay(NGAY_HEN, async () => { hen(x, { taoViec: false }); });
      bang(viec(x.sid).length, da, 'không việc');
      const truoc = tin(x.sid);
      assert(truoc.some((r: any) => r.u === L.gvcn), `GVCN có tin: ${JSON.stringify(truoc)}`);
      await toi(BA);
      bang([viec(x.sid).length, tin(x.sid).filter((r: any) => !truoc.some((q: any) => q.id === r.id))], [da, []], 'tới tuần');
      bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'active', 'đã học');
    });
    await checkAsync(`D62i-3 · ${ten}: tới tuần chỉ thi hành, việc giữ; Hoàn tác sau đó dừng đúng việc`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => { hen(x); });
      const v0 = viec(x.sid), t0 = tin(x.sid);
      await toi(BA); console.log(`    đo tới tuần · ${ten}: ${cauToi} câu`); await toi(BA);
      bang(viec(x.sid), v0, 'việc y nguyên');
      bang(tin(x.sid).filter((r: any) => !t0.some((q: any) => q.id === r.id)), [], 'không tin mới');
      const s = one('SELECT status s, hen_quay_lai h FROM students WHERE id = ?', x.sid), lt = one('SELECT buoc_tiep_hen h, buoc_tiep_json j FROM learning_cycles WHERE id = ?', x.cy);
      bang([s.s, s.h, lt.h, /viecHen/.test(lt.j ?? '')], ['active', null, null, false], 'đã thi hành');
      await vaoNgay(BA, async () => { if (ten.startsWith('Quay lại')) { hv.hoanTacQuayLai(Q(), x.sid); xoaNho(); } else bo(x.cy); });
      bang([...new Set(viec(x.sid).filter((v: any) => v0.some((o: any) => o.id === v.id && o.tt !== 'stopped')).map((v: any) => v.tt))], ['stopped'], 'Hoàn tác: việc Dừng hẳn');
    });
    await checkAsync(`D62i-3 · ${ten} đặt trước bản này (chưa có việc): sinh lúc thi hành như cũ`, async () => {
      const L = lop(), x = dungEm(L.id), da = viec(x.sid).length;
      await vaoNgay(NGAY_HEN, async () => { hen(x, { taoViec: false }); });
      conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(json_remove(buoc_tiep_json, '$.viecHen'), '$.vao.taoViec', json('true')) WHERE id = ? AND buoc_tiep_json IS NOT NULL`).run(x.cy);
      conn.prepare(`UPDATE students SET hen_quay_lai = json_set(json_remove(hen_quay_lai, '$.viecHen'), '$.vao.taoViec', json('true')) WHERE id = ? AND hen_quay_lai IS NOT NULL`).run(x.sid);
      await toi(BA); console.log(`    đo tới tuần, chưa có việc · ${ten}: ${cauToi} câu`);
      bang(viec(x.sid).length - da, 2, 'GVCN, BPXL');
    });
    await checkAsync(`D62i-3 · ${ten}: bắt đầu sớm một hẹn đã có việc: việc giữ, không báo lần hai`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => {
        hen(x); const v0 = viec(x.sid);
        hen(x, { batDau: ten.startsWith('Quay lại') ? NGAY_HEN : 'ngay' });
        const v1 = viec(x.sid);
        bang(v1.map((v: any) => [v.id, v.u, v.tt]), v0.map((v: any) => [v.id, v.u, v.tt]), 'cùng việc');
        assert(v1.at(-1).note.includes(`- Bắt đầu: ${W(NGAY_HEN)}`), v1.at(-1).note);
        bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'active');
      });
    });
    await checkAsync(`D62i-4 · ${ten}: đổi tuần, Target, môn bốn lần liền: việc giữ, mô tả theo bản cuối, mỗi người đúng một tin Cập nhật; người đặt có tin`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => {
        hen(x, {}, QV());
        const v0 = viec(x.sid).filter((v: any) => v.tt !== 'stopped'); docHet(L.gvcn);
        conn.prepare(`UPDATE tasks SET note = note || char(10) || 'Ghi thêm tay' WHERE id = ?`).run(v0.find((v: any) => v.u === L.gvcn).id);
        for (const mon of [['listening'], ['listening', 'reading'], ['writing2'], ['speaking']]) hen(x, { monDangKy: mon, batDau: KE });
        const v1 = viec(x.sid).filter((v: any) => v.tt !== 'stopped');
        bang(v1.map((v: any) => [v.id, v.u]), v0.map((v: any) => [v.id, v.u]), 'cùng việc');
        bang(hanCua(L, v1), [CN, CN], 'hạn theo tuần mới');
        for (const v of v1) { assert(v.note.includes(`- Bắt đầu: ${W(KE)}`) && v.note.includes('- Môn học: S') && !v.note.includes(W(BA)), v.note); bang(v.note.split('\n').filter((s: string) => s.startsWith('- Môn học')).length, 1); }
        assert(v1.find((v: any) => v.u === L.gvcn).note.endsWith('Ghi thêm tay'), 'giữ chữ người dùng');
        const cn = (u: number) => tin(x.sid, u).filter((r: any) => r.title.startsWith('Cập nhật · '));
        bang([L.gvcn, TVV, L.bpxl, HEAD].map((u) => cn(u).length), [1, 1, 0, 0], 'một tin cho người đã đọc và người đặt');
        assert(/Bắt đầu: .* → /.test(cn(TVV)[0].body) && /Môn học: .* → S/.test(cn(TVV)[0].body), cn(TVV)[0].body);
      });
    });
    await checkAsync(`D62i-5 · ${ten}: huỷ hẹn thì việc thôi, tin chưa đọc gỡ; Hoàn tác trả đủ`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => {
        hen(x);
        const v0 = viec(x.sid), t0 = tin(x.sid), kho0 = caKho(), hen0 = one('SELECT buoc_tiep_json j FROM learning_cycles WHERE id = ?', x.cy).j;
        if (loai !== 'hoc_tiep' && !ten.startsWith('Quay lại') || loai === 'hoc_tiep') bo(x.cy); else suaHen(x.sid, 'huy');
        bang([...new Set(viec(x.sid).map((v: any) => v.tt))], ['stopped'], 'việc thôi');
        bang(tin(x.sid).filter((r: any) => !r.doc && /^(Việc mới|Lộ trình mới|Quay lại học|Học tiếp) · /.test(r.title)).map((r: any) => r.title), [], 'tin chưa đọc gỡ');
        if (ten.startsWith('Quay lại')) suaHen(x.sid, 'khoi_phuc'); else chon(x.cy, JSON.parse(hen0).vao);
        bang(viec(x.sid), v0, 'việc trả đủ');
        const gon = (ds: any[]) => ds.filter((r) => !/^(hoc_tiep|gv:buoc_tiep):/.test(r.k)).map((r) => [r.u, r.title, r.body, r.doc, r.k]);   // hai loại tin sẵn có của Bước tiếp, không phải của việc
        bang(gon(tin(x.sid)), gon(t0), 'tin trả đủ');
        const nay = caKho(), a = new Set(kho0), b = new Set(nay);
        bang([...kho0.filter((r) => !b.has(r)).map((r) => `mất ${r}`), ...nay.filter((r) => !a.has(r)).map((r) => `thêm ${r}`)], [], 'cả kho như trước khi huỷ');
      });
    });
    await checkAsync(`D62i-5 · ${ten}: người đã xong việc thì việc đó giữ, có tin huỷ; Kết thúc học, Tạm dừng khi còn chờ thì việc còn mở thôi`, async () => {
      const L = lop(), x = dungEm(L.id), y = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => {
        hen(x); xongViec(viec(x.sid).find((v: any) => v.u === L.gvcn && v.tt === 'not_started').id);
        if (ten.startsWith('Quay lại')) suaHen(x.sid, 'huy'); else bo(x.cy);
        bang(viec(x.sid).filter((v: any) => v.u === L.gvcn).at(-1).tt, 'done');
        bang(tin(x.sid, L.gvcn).filter((r: any) => r.title.startsWith('Đã huỷ hẹn · ')).length, 1, 'tin huỷ');
        hen(y); const mo = () => viec(y.sid).filter((v: any) => v.tt === 'not_started').length;
        bang(mo(), 2);
        st.setStudentStatus(Q(), y.sid, 'finished', NGAY_HEN, 'Thử'); xoaNho();
        bang(mo(), 0, 'Kết thúc học');
      });
    });
  }
  await checkAsync('D62i-4b · đổi lớp hai lần: người lớp cũ thôi, người lớp mới nhận; người lớp cũ đã xong thì có tin, việc đó giữ', async () => {
    const A = lop(), B = lop(), C = lop(), x = em(A.id); dung(x.sid);
    await vaoNgay(NGAY_HEN, async () => {
      const luu = (l: any) => quay(x.sid, { cach: 'lo_trinh_moi', tuan: BA, mucTieu: '7', route: 'LT2', ...(l.id === A.id ? {} : { lopMoiId: l.id }) });
      luu(A); luu(B);
      let mo = viec(x.sid).filter((v: any) => v.tt === 'not_started');
      bang(mo.map((v: any) => v.u).sort(), [B.gvcn, B.bpxl].sort(), 'lớp B giữ');
      /* N559 (30/12): GV lớp cũ còn đúng một tin, ghi lớp HV sẽ vào. */
      for (const u of [A.gvcn, A.gvbm]) bang(tin(x.sid, u).map((r: any) => r.title), [`Lộ trình mới · ${one('SELECT full_name AS t FROM students WHERE id = ?', x.sid).t} · ${B.ma}`], 'GV lớp cũ: một tin, lớp mới');
      assert(tin(x.sid, B.gvbm).length === 1, 'GV bộ môn theo lớp');
      xongViec(mo.find((v: any) => v.u === B.gvcn).id); luu(C);
      mo = viec(x.sid).filter((v: any) => v.tt === 'not_started');
      bang(mo.map((v: any) => v.u).sort(), [C.gvcn, C.bpxl].sort(), 'lớp C giữ');
      const cn = tin(x.sid, B.gvcn).filter((r: any) => r.title.startsWith('Cập nhật · '));
      bang([cn.length, cn[0]?.body.includes(`Lớp: ${B.ma} → ${C.ma}`)], [1, true], `tin cho người đã xong: ${JSON.stringify(cn)}`);
      assert(mo.every((v: any) => v.note.includes(`- Lớp: ${A.ma} → ${C.ma}`)), mo[0].note);
    });
    const t0 = tin(x.sid), v0 = viec(x.sid);
    await toi(BA);
    bang([viec(x.sid), tin(x.sid).filter((r: any) => !t0.some((q: any) => q.id === r.id))], [v0, []], 'tới tuần sang lớp C: không sinh, không báo');
    bang(one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c, C.id);
  });
  await checkAsync('D62i-4c · Lộ trình mới và Học tiếp sang lớp khác khi đang học: quyết định chuyển lớp ra ngay; đổi hẹn thì cùng quyết định, một tin gộp; tới tuần vào lớp, áp Target', async () => {
    for (const than of [LTM, HT]) {
      const A = lop(), B = lop(), C = lop(), x = emThi(A.id);
      await vaoNgay(NGAY_HEN, async () => {
        const xem = than === HT ? bt.viecSeGiaoBuocTiep(Q(), x.cy, 'hoc_tiep', { tuan: BA, lop: B.id }) : bt.xemTruocLoTrinhMoi(Q(), x.cy, { ...LTM, lopMoiId: B.id }).viec; xoaNho();
        const { taoViec: _, ...b } = than;
        chon(x.cy, { ...b, lopMoiId: B.id }, QV());
        const l = () => one(`SELECT id, lop_dich_id d, trang_thai tt, tuan_bat_dau t FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, x.sid), l0 = l();
        bang([l0.d, l0.tt, l0.t], [B.id, 'cho', BA], 'quyết định');
        const nt = one(`SELECT v.han, COALESCE(v.phu_trach_id, v.nguoi_luat) u FROM viec_nhan_tin v WHERE v.class_id = ? AND v.trang_thai = 'mo'`, B.id);
        bang([nt?.u, nt?.han], [B.bpxl, CAN[BA][1][1]], 'BPXL lớp đến');
        assert(xem.some((v: any) => v.vai === 'BPXL' && v.han === nt.han), `hộp báo trước: ${JSON.stringify(xem)}`);
        for (const [mon, lm] of [[['listening'], B], [['reading'], B], [['writing2'], C], [['speaking'], C]] as any) chon(x.cy, { ...b, monDangKy: mon, lopMoiId: lm.id });
        bang([l().id, l().d], [l0.id, C.id], 'cùng quyết định, lớp mới');
        const cn = tin(x.sid, TVV).filter((r: any) => r.title.startsWith('Cập nhật · '));
        bang(cn.length, 1, `một tin gộp: ${JSON.stringify(cn)}`);
        assert(cn[0].body.includes(`${B.ma} → ${C.ma}`) && /Môn học: .* → S/.test(cn[0].body), cn[0].body);
      });
      await toi(BA);
      bang([one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c, one('SELECT target_score t FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', x.sid).t, one('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', x.cy).b], [C.id, 7, than.chon], 'tới tuần');
    }
  });
  await checkAsync('D62i-4d · Học tiếp ↔ Lộ trình mới, bật tắt Giao việc: đúng một bộ việc mở', async () => {
    const L = lop(), x = emThi(L.id);
    await vaoNgay(NGAY_HEN, async () => {
      const mo = () => viec(x.sid).filter((v: any) => v.tt === 'not_started').length, loai = () => chinh(x.sid).filter((c: any) => c.tt === 'not_started').map((c: any) => c.loai);
      chon(x.cy, HT); chon(x.cy, LTM); bang([mo(), loai()], [2, ['lo_trinh_moi']]);
      chon(x.cy, { ...LTM, taoViec: false }); bang([mo(), loai()], [0, []]);
      chon(x.cy, { ...HT }); bang([mo(), loai()], [2, ['hoc_tiep']]);
      chon(x.cy, { chon: 'ket_thuc' }); bang(chinh(x.sid).filter((c: any) => c.tt === 'not_started' && c.loai !== 'dung_hoc').length, 0, 'Kết thúc học');
    });
  });
  await checkAsync('D62i-3f · tới tuần không thi hành được: việc Dừng hẳn, mô tả ghi lý do, người hẹn có tin', async () => {
    const A = lop(), B = lop(), x = em(A.id); dung(x.sid);
    await vaoNgay(NGAY_HEN, async () => { quay(x.sid, { cach: 'lo_trinh_moi', tuan: BA, mucTieu: '7', route: 'LT2', lopMoiId: B.id }); });
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(B.id);
    await toi(BA);
    const ds = viec(x.sid).filter((v: any) => v.note?.includes('Chưa bắt đầu được: '));
    bang(ds.map((v: any) => v.tt), ['stopped', 'stopped'], JSON.stringify(viec(x.sid)));
    assert(tin(x.sid, HEAD).some((r: any) => r.title.startsWith('Chưa quay lại học được')), 'người hẹn có tin');
  });
  await checkAsync('D62i-2q · hỏi việc của hẹn theo lớp: lớp chi nhánh khác, tuần không hợp lệ thì chặn; lớp trong phạm vi thì đủ việc', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), xa = one(`SELECT id FROM classes WHERE branch_id != ? AND is_fast_track = 1 AND status = 'active' ORDER BY id LIMIT 1`, MB).id;
    await vaoNgay(NGAY_HEN, async (goi) => {
      const hoi = (ai: number, them: string) => goi(ai, `/cycles/${x.cy}/buoc-tiep/viec?chon=hoc_tiep&tuan=${them}`).then((r) => r.viec.length as number, (e: Error) => Number(/→ (\d+)/.exec(e.message)?.[1]));
      bang([await hoi(HEAD, `${BA}&lop=${xa}`), await hoi(TVV, `${BA}&lop=${xa}`), await hoi(HEAD, cong(BA, 1)), (await hoi(HEAD, `${BA}&lop=${B.id}`)) >= 2, await hoi(HEAD, BA)], [403, 403, 400, true, 2]);
    });
  });
  await checkAsync('D62i-5b · HV học lại bằng đường khác trong lúc chờ: việc của hẹn thôi; Hoàn tác lần sửa hẹn trả việc như trước', async () => {
    const A = lop(), x = em(A.id), y = em(A.id); dung(x.sid); dung(y.sid);
    await vaoNgay(NGAY_HEN, async () => {
      quay(x.sid, { cach: 'lo_trinh_moi', tuan: BA, mucTieu: '7', route: 'LT2' });
      st.setStudentStatus(Q(), x.sid, 'active', NGAY_HEN, 'Thử'); xoaNho();
      bang(viec(x.sid).filter((v: any) => v.tt === 'not_started').length, 0);
      quay(y.sid, { cach: 'lo_trinh_moi', tuan: BA, mucTieu: '7', route: 'LT2' });
      docHet(A.gvcn);
      const v0 = viec(y.sid), t0 = tin(y.sid).map((r: any) => [r.u, r.title, r.body]);
      const { luc } = quay(y.sid, { cach: 'lo_trinh_moi', tuan: KE, mucTieu: '6', route: 'LT2' });
      bang(tin(y.sid, A.gvcn).filter((r: any) => r.title.startsWith('Cập nhật')).length, 1);
      suaHen(y.sid, 'hoan_tac', luc);
      bang([viec(y.sid), tin(y.sid).map((r: any) => [r.u, r.title, r.body])], [v0, t0]);
    });
  });

  // ------------------------------------------------------------------ 6 · hẹn Tạm dừng / Kết thúc học (quyết định chuyển lớp Bảo lưu, Dừng học)
  const GDCN = nguoi('branch_director');
  const TEN_NGHI: Record<string, string> = { bao_luu: 'Tạm dừng', dung_hoc: 'Kết thúc học' };
  const nghi = (goi: Goi, l: { id: number }, ds: [{ sid: number }, string, string][], lyDo = 'Thử nghỉ', ai = HEAD) =>
    goi(ai, `/classes/${l.id}/transition`, { tuanChung: null, dongs: ds.map(([x, huong, tuan]) => ({ studentId: x.sid, huong, tuan, lyDo, ...(huong === 'bao_luu' ? { ngayXemLai: cong(BA, 28) } : {}) })) }).then((r) => { assert(!r.failed.length, JSON.stringify(r)); return r; });
  const daoLai = (goi: Goi, l: { id: number }, dao: number) => goi(HEAD, `/classes/${l.id}/hoan-tac-chuyen-ngay`, { dao });
  const lenhCua = (sid: number) => one('SELECT id, trang_thai AS tt, tuan_bat_dau AS tuan FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);
  const chu = (sid: number, u: number) => tin(sid, u).map((r: any) => r.title);
  const tuNghi = (huong: string, tuan: string, x: { ten: string }, l: { ma: string }, n = T6) => `${TEN_NGHI[huong]} từ ${d.tuanLich(tuan, n)} · ${x.ten} · ${l.ma}`;
  const lopThuong = (l: { id: number }) => { conn.prepare('UPDATE classes SET is_fast_track = 0, route = NULL WHERE id = ?').run(l.id); return l; };
  for (const [huong, thuong] of [['bao_luu', false], ['bao_luu', true], ['dung_hoc', false], ['dung_hoc', true]] as const) {
    await checkAsync(`D62i-6a · hẹn ${TEN_NGHI[huong]} (${thuong ? 'lớp thường' : 'FT'}): lưu là có tin ghi tuần, chưa sinh hay đóng việc; tới tuần chỉ người mới phụ trách có tin`, async () => {
      const L = lop(), x = em(L.id), moi = nguoi('teacher'), tvvMoi = nguoi('consultant');
      if (thuong) lopThuong(L);
      const tk = Number(conn.prepare(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, source_type, created_by, created_at) VALUES (?, 'Gọi PH', 'branch_ops', 'long_term', ?, ?, ?, 'not_started', 'tay', ?, ?)`)
        .run(`I62-N${x.sid}`, MB, L.gvcn, BA, HEAD, NOW).lastInsertRowid);
      conn.prepare('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)').run(tk, x.sid, NOW);
      const nhan = [TVV, L.gvcn, L.gvbm, L.bpxl, GDCN], khong = [HEAD];
      const soViec = () => one('SELECT COUNT(*) n FROM task_students WHERE student_id = ?', x.sid).n, viecTay = () => one('SELECT progress p FROM tasks WHERE id = ?', tk).p;
      await vaoNgay(T6, async (goi) => {
        await nghi(goi, L, [[x, huong, BA]]);
        for (const u of nhan) bang(chu(x.sid, u), [tuNghi(huong, BA, x, L)], `lúc lưu, người ${u}`);
        for (const u of khong) bang(chu(x.sid, u), [], `không nhận, người ${u}`);
        bang([soViec(), viecTay(), one('SELECT status s FROM students WHERE id = ?', x.sid).s], [1, 'not_started', 'active'], 'chưa động tới việc');
      });
      docHet(L.gvcn);
      cho(moi, L.id, 0, 'listening'); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvvMoi, x.sid);
      await toi(BA);
      bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, huong === 'bao_luu' ? 'inactive' : 'finished');
      for (const u of nhan) bang(chu(x.sid, u), [tuNghi(huong, BA, x, L)], `tới tuần, người ${u}`);
      for (const u of khong) bang(chu(x.sid, u), [], `tới tuần không nhận, người ${u}`);
      bang([chu(x.sid, tvvMoi), chu(x.sid, moi)], [[`${TEN_NGHI[huong]} · ${x.ten} · ${L.ma}`], [`${TEN_NGHI[huong]} · ${x.ten} · ${L.ma}`]], 'người mới');
      bang(viecTay(), 'stopped', 'tới tuần mới đóng việc');
    });
  }
  await checkAsync('D62i-6b · hẹn nhiều HV một lần: một tin mỗi người; bỏ một HV thì tin chưa đọc chỉ còn HV kia, ai đã đọc nhận tin huỷ', async () => {
    const L = lop(), x = em(L.id), y = em(L.id), z = em(L.id);
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, L, [[x, 'bao_luu', BA], [y, 'bao_luu', BA], [z, 'dung_hoc', BA]]);
      const [a] = tin(x.sid, L.gvcn);
      bang([tin(x.sid, L.gvcn).length, a.title, tin(y.sid, L.gvcn)[0].id === a.id, chu(z.sid, L.gvcn)], [1, `Tạm dừng từ ${d.tuanLich(BA, T6)} · 2 HV · ${L.ma}`, true, [tuNghi('dung_hoc', BA, z, L)]], 'một tin hai HV');
      bang(JSON.parse(one('SELECT hv FROM notifications WHERE id = ?', a.id).hv).sort(), [x.sid, y.sid].sort(), 'trải ra từng HV');
      docHet(L.gvcn);
      await goi(HEAD, `/lenh-chuyen/${lenhCua(x.sid).id}/huy`, {});
      bang([chu(x.sid, TVV), chu(y.sid, TVV)], [[], [tuNghi('bao_luu', BA, y, L)]], 'TVV chưa đọc');
      bang([chu(x.sid, L.gvcn).at(-1), chu(y.sid, L.gvcn).length], [`Đã huỷ hẹn · ${tuNghi('bao_luu', BA, x, L)}`, 1], 'GVCN đã đọc');
      bang(chu(x.sid, HEAD), [], 'người bấm');
      const a2 = em(L.id), b2 = em(L.id);
      await nghi(goi, L, [[a2, 'bao_luu', BA], [b2, 'bao_luu', BA]]);
      conn.prepare('DELETE FROM lenh_chuyen_lop WHERE student_id = ?').run(a2.sid);   // như khi xoá hẳn HV
      await goi(HEAD, `/lenh-chuyen/${lenhCua(b2.sid).id}/huy`, {});
      bang(chu(b2.sid, TVV), [], 'HV kia đã xoá: không lỗi, tin hết HV thì gỡ');
    });
  });
  await checkAsync('D62i-6c · đổi tuần, đổi hướng hẹn nghỉ: chưa đọc thì thay tin, đã đọc thì có tin đổi; đổi lý do không báo; Hoàn tác về như trước', async () => {
    const L = lop(), x = em(L.id), BON = cong(BA, 7);
    await vaoNgay(T6, async (goi) => {
      const { dao: d0 } = await nghi(goi, L, [[x, 'bao_luu', BA]]);
      docHet(L.gvcn);
      const t0 = [L.gvcn, TVV, GDCN].map((u) => chu(x.sid, u));
      const { dao } = await nghi(goi, L, [[x, 'bao_luu', BON]]);
      const doi = `Đổi hẹn · ${tuNghi('bao_luu', BON, x, L)}`;
      bang([chu(x.sid, L.gvcn), chu(x.sid, TVV)], [[tuNghi('bao_luu', BA, x, L), doi], [tuNghi('bao_luu', BON, x, L)]], 'đổi tuần');
      await daoLai(goi, L, dao);
      bang([L.gvcn, TVV, GDCN].map((u) => chu(x.sid, u)), t0, 'Hoàn tác đổi tuần');
      await nghi(goi, L, [[x, 'bao_luu', BA]], 'Lý do khác');
      bang([L.gvcn, TVV, GDCN].map((u) => chu(x.sid, u)), t0, 'đổi lý do');
      docHet(GDCN);
      await nghi(goi, L, [[x, 'dung_hoc', BA]]);
      bang([L.gvcn, GDCN].map((u) => chu(x.sid, u).at(-1)), Array(2).fill(`Đổi hẹn · ${tuNghi('dung_hoc', BA, x, L)}`), 'đổi hướng: người đã đọc đều biết');
      bang([chu(x.sid, TVV), chu(x.sid, L.gvbm)], Array(2).fill([tuNghi('dung_hoc', BA, x, L)]), 'chưa đọc: thay');
      const y = em(L.id), { dao: d1 } = await nghi(goi, L, [[y, 'bao_luu', BA]]);
      docHet(L.gvcn); await daoLai(goi, L, d1);
      bang([chu(y.sid, TVV), chu(y.sid, L.gvcn).at(-1)], [[], `Đã huỷ hẹn · ${tuNghi('bao_luu', BA, y, L)}`], 'Hoàn tác lần đặt');
      assert(d0, 'có Hoàn tác');
    });
    await toi(BA);
    bang([chu(x.sid, L.gvcn).length, chu(x.sid, TVV).length], [2, 1], 'tới tuần không báo lại');
  });
  await checkAsync('D62i-6g · N553 Kết thúc học báo đủ GVCN, TVV, BPXL, GV bộ môn, Head, GĐCN, trừ người làm; mỗi người một tin, không sinh việc', async () => {
    const du = (L: any, tru: number) => [TVV, L.gvcn, L.gvbm, L.bpxl, HEAD, GDCN].filter((u) => u !== tru);
    const xem = (L: any, ds: any[], tru: number, can: string, nhan: string) => {
      for (const u of du(L, tru)) for (const x of ds) bang(chu(x.sid, u).filter((c: string) => c.startsWith('Kết thúc học')), [can], `${nhan}, người ${u}`);
      for (const x of ds) bang([chu(x.sid, tru).filter((c: string) => c.startsWith('Kết thúc học')), one('SELECT COUNT(*) n FROM task_students WHERE student_id = ?', x.sid).n], [[], 0], `${nhan}: người làm, việc`);
    };
    const mot = (x: any, L: any) => `Kết thúc học · ${x.ten} · ${L.ma}`, hai = (L: any) => `Kết thúc học · 2 HV · ${L.ma}`;
    await vaoNgay(T6, async (goi) => {
      const A = lop(), a = em(A.id), b = em(A.id), c = em(A.id), e = em(A.id), g = emThi(A.id);
      for (const [x, ai] of [[a, HEAD], [b, GDCN]] as const) { thv.doiTrangThai(loadPrincipal(ai), x.sid, { status: 'finished', date: T6, reason: 'Thử' }); xoaNho(); xem(A, [x], ai, mot(x, A), 'ngay'); }
      st.hoanTacKetThuc(Q(), a.sid); xoaNho();
      bang(tin(a.sid).filter((r: any) => r.title.startsWith('Kết thúc học')).length, 0, 'Hoàn tác gỡ tin');
      hl.chay(Q(), { viec: 'ket-thuc', studentIds: [c.sid, e.sid], date: T6 }); xoaNho(); xem(A, [c, e], HEAD, hai(A), 'hàng loạt');
      chon(g.cy, { chon: 'ket_thuc' }); xem(A, [g], HEAD, mot(g, A), 'Bước tiếp');
      const B = lop(), h = em(B.id), i = em(B.id);
      await nghi(goi, B, [[h, 'dung_hoc', T6], [i, 'dung_hoc', T6]]); xem(B, [h, i], HEAD, hai(B), 'bảng chuyển lớp, ngay hôm nay');
      const C = lop(), k = em(C.id), l = em(C.id);
      voiXacNhan(() => ktl.ketThucLop(Q(), C.id)); xoaNho();
      /* N606: GV của lớp có tin của lớp thay tin Kết thúc học, vẫn mỗi người một tin. */
      for (const x of [k, l]) bang([TVV, C.bpxl, GDCN, C.gvcn, C.gvbm, HEAD].map((u) => chu(x.sid, u).filter((c: string) => c.startsWith('Kết thúc học'))), [[hai(C)], [hai(C)], [hai(C)], [], [], []], 'Kết thúc lớp');
      for (const u of [C.gvcn, C.gvbm]) bang(all(`SELECT title FROM notifications WHERE user_id = ? AND entity_type = 'class' AND entity_id = ?`, u, C.id).map((r: any) => r.title), [`Lớp ${C.ma} đã kết thúc`], `tin của lớp, người ${u}`);
    });
    /* Hẹn cũ mới báo ba người: tới tuần chỉ người chưa có tin nhận. */
    const D = lop(), m = em(D.id), n = em(D.id);
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, D, [[m, 'dung_hoc', BA], [n, 'dung_hoc', BA]]);
      conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(tin(m.sid).filter((r: any) => [HEAD, GDCN, D.gvbm].includes(r.u)).map((r: any) => r.id)));
    });
    await toi(BA); await toi(BA);
    const tu = `Kết thúc học từ ${d.tuanLich(BA, T6)} · 2 HV · ${D.ma}`;
    bang([TVV, D.gvcn, D.bpxl, D.gvbm, GDCN, HEAD].map((u) => chu(m.sid, u)), [[tu], [tu], [tu], [hai(D)], [hai(D)], []], 'hẹn cũ báo ba người, tới tuần');
  });
  await checkAsync('D62i-6d · huỷ nhiều hẹn nghỉ rồi khôi phục: một tin mỗi lần cho cả lô, khôi phục thì gỡ tin huỷ', async () => {
    const L = lop(), x = em(L.id), y = em(L.id);
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, L, [[x, 'bao_luu', BA], [y, 'bao_luu', BA]]);
      docHet(L.gvcn);
      const ids = [x, y].map((e) => lenhCua(e.sid).id), t0 = [L.gvcn, TVV].map((u) => chu(x.sid, u)), hai = `Tạm dừng từ ${d.tuanLich(BA, T6)} · 2 HV · ${L.ma}`;
      lenhSvc.huyNhieuLenh(Q(), ids, null); xoaNho();
      bang([chu(x.sid, L.gvcn), chu(x.sid, TVV)], [[hai, `Đã huỷ hẹn · ${hai}`], []], 'huỷ cả lô');
      lenhSvc.khoiPhucLenh(Q(), ids); xoaNho();
      bang([L.gvcn, TVV].map((u) => chu(x.sid, u)), t0, 'khôi phục');
    });
  });
  await checkAsync('D62i-6e · hẹn nghỉ đặt trước bản này: tới tuần vẫn báo đủ; đổi thành Ngay hôm nay: đúng một tin; Hoàn tác Tạm dừng gỡ tin hẹn chưa đọc', async () => {
    const L = lop(), x = em(L.id), y = em(L.id), z = em(L.id);
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, L, [[x, 'bao_luu', BA]]);
      conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(tin(x.sid).map((r: any) => r.id)));
      await nghi(goi, L, [[y, 'bao_luu', BA]]); docHet(L.gvcn);
      const t0 = [TVV, L.gvcn, GDCN].map((u) => chu(y.sid, u)), { dao } = await nghi(goi, L, [[y, 'bao_luu', T6]]);
      await daoLai(goi, L, dao);
      bang([lenhCua(y.sid).tt, lenhCua(y.sid).tuan, [TVV, L.gvcn, GDCN].map((u) => chu(y.sid, u))], ['cho', BA, t0], 'Hoàn tác Ngay hôm nay');
      const { dao: d2 } = await goi(HEAD, `/students/${y.sid}/transfer`, { huong: 'chuyen_lop', toClassId: lop().id, tuan: T6, lyDo: 'Thử' });
      bang(chu(y.sid, L.gvcn).filter((c: string) => c === `Đã huỷ hẹn · ${tuNghi('bao_luu', BA, y, L)}`).length, 1, 'chuyển lớp ngay: hẹn nghỉ đã bỏ');
      await goi(HEAD, `/students/${y.sid}/hoan-tac-chuyen-ngay`, { dao: d2 });
      bang([lenhCua(y.sid).tt, [TVV, L.gvcn, GDCN].map((u) => chu(y.sid, u))], ['cho', t0], 'Hoàn tác chuyển lớp ngay');
      await nghi(goi, L, [[y, 'bao_luu', T6]]);
      bang([chu(y.sid, TVV), chu(y.sid, L.gvcn)], [[`Tạm dừng · ${y.ten} · ${L.ma}`], [tuNghi('bao_luu', BA, y, L), `Tạm dừng · ${y.ten} · ${L.ma}`]], 'ngay hôm nay');
      await nghi(goi, L, [[z, 'bao_luu', BA]]);
    });
    await toi(BA);
    bang([TVV, L.gvcn, L.gvbm, L.bpxl, GDCN].map((u) => chu(x.sid, u)), Array(5).fill([`Tạm dừng · ${x.ten} · ${L.ma}`]), 'hẹn cũ');
    await vaoNgay(BA, async () => { st.hoanTacTamDung(Q(), z.sid); xoaNho(); });
    bang([one('SELECT status s FROM students WHERE id = ?', z.sid).s, chu(z.sid, TVV)], ['active', []], 'Hoàn tác Tạm dừng');
  });
  await checkAsync('D62i-6f · hẹn nghỉ bị người khác đổi: người đặt có đúng một tin, tới tuần không báo lại; người vừa đổi không tự nhận', async () => {
    const L = lop(), x = em(L.id), H2 = nguoi('manager'), BON = cong(BA, 7);
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, L, [[x, 'bao_luu', BA]]);
      bang(chu(x.sid, H2).length, 1, 'Head kia có tin');
      await nghi(goi, L, [[x, 'bao_luu', BON]], 'Đổi', H2);
      bang([chu(x.sid, H2), chu(x.sid, HEAD).length], [[], 1], 'người đổi, người đặt');
    });
    await toi(BON);
    bang([chu(x.sid, H2), chu(x.sid, HEAD).length], [[], 1], 'tới tuần');
  });
  // ------------------------------------------------------------------ 7 · rà độc lập: việc của hẹn theo HV, theo người đang phụ trách
  const pcGv: any = await import('../classes/phanCongGv.ts');
  const xl: any = await import('../classes/xepLichLop.ts');
  const TUAN3 = cong(KE, 7);   // tuần giữa tuần hẹn (KE) và tuần bắt đầu (BA)
  const mo = (sid: number) => viec(sid).filter((v: any) => v.tt === 'not_started');
  const doiGv = (l: { id: number; gvcn: number; gvbm: number }, moi: { gvcn?: number; gvbm?: number }) => {
    Object.assign(l, moi);
    pcGv.luuPhanCong(Q(), { lop: [{ classId: l.id, slots: [{ userId: l.gvcn, skill: null, isCore: true }, { userId: l.gvcn, skill: 'listening', isCore: false }, { userId: l.gvbm, skill: 'reading', isCore: false }] }] }); xoaNho();
  };
  const cuaHen = (sid: number, u: number) => tin(sid, u).filter((r: any) => /^(Việc mới|Lộ trình mới|Quay lại học|Học tiếp) · /.test(r.title));
  for (const [ten, dungEm, hen] of HEN.slice(0, 2)) for (const xong of [false, true]) {
    await checkAsync(`D62i-A1 · ${ten} hẹn, HV Tạm dừng rồi quay lại trước tuần đó${xong ? ', GVCN đã xong việc' : ''}: việc sống lại ngay, tới tuần không sinh thêm`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(T6, async () => { hen(x); docHet(L.gvcn); docHet(L.bpxl); if (xong) xongViec(viec(x.sid).find((v: any) => v.u === L.gvcn).id); });
      const v0 = viec(x.sid), can = xong ? [L.bpxl] : [L.gvcn, L.bpxl];
      await vaoNgay(KE, async () => { st.setStudentStatus(Q(), x.sid, 'inactive', KE, 'Thử'); xoaNho(); });
      bang(mo(x.sid), [], 'Tạm dừng: việc đóng');
      await vaoNgay(TUAN3, async () => { docHet(L.gvcn); docHet(L.bpxl); st.setStudentStatus(Q(), x.sid, 'active', TUAN3, 'Thử'); xoaNho(); });
      bang(mo(x.sid).map((v: any) => [v.id, v.u]), v0.filter((v: any) => can.includes(v.u)).map((v: any) => [v.id, v.u]), 'việc sống lại');
      assert(mo(x.sid).every((v: any) => v.han >= TUAN3 && v.han < BA), `hạn còn hiệu lực: ${JSON.stringify(mo(x.sid))}`);
      for (const u of can) bang(tin(x.sid, u).filter((r: any) => !r.doc && r.title.startsWith('Việc mới')).length, 1, `tin việc, người ${u}`);
      bang(chinh(x.sid).at(-1).tt, 'not_started', 'việc chính');
      const v1 = viec(x.sid), t1 = tin(x.sid);
      await toi(BA);
      bang([viec(x.sid), tin(x.sid).filter((r: any) => !t1.some((q: any) => q.id === r.id))], [v1, []], 'tới tuần');
    });
  }
  await checkAsync('D62i-A1b · hẹn Lộ trình mới, HV Kết thúc học rồi học lại lớp cũ; Hoàn tác Tạm dừng: đúng một bộ việc mở', async () => {
    const L = lop(), x = emThi(L.id), y = emThi(L.id);
    await vaoNgay(T6, async () => { chon(x.cy, LTM); chon(y.cy, LTM); });
    await vaoNgay(KE, async () => { st.setStudentStatus(Q(), x.sid, 'finished', KE, 'Thử'); st.setStudentStatus(Q(), y.sid, 'inactive', KE, 'Thử'); xoaNho(); st.hoanTacTamDung(Q(), y.sid); xoaNho(); });
    bang([mo(x.sid).length, mo(y.sid).length], [0, 2], 'Kết thúc học · Hoàn tác Tạm dừng');
    await vaoNgay(TUAN3, async () => { st.hocLai(Q(), x.sid, { date: TUAN3, lyDo: 'Thử' }); xoaNho(); });
    bang(mo(x.sid).length, 0, 'học lại');
    await toi(BA);
    bang([mo(x.sid).length, mo(y.sid).length], [0, 2], 'tới tuần: Kết thúc học đã bỏ hẹn (N555)');
  });
  for (const [ten, dungEm, hen, loai] of HEN) {
    await checkAsync(`D62i-A2 · ${ten} hẹn, đổi GVCN: việc chưa xong sang GVCN mới, có tin ngay; dời tuần, tới tuần vẫn của người mới`, async () => {
      const L = lop(), x = dungEm(L.id), cu = L.gvcn, moi = nguoi('teacher');
      await vaoNgay(T6, async () => {
        hen(x); const v0 = mo(x.sid);
        doiGv(L, { gvcn: moi });
        bang(mo(x.sid).map((v: any) => [v.id, v.u]), v0.map((v: any) => [v.id, v.u === cu ? moi : v.u]), 'việc sang người mới');
        bang(v0.map((v: any) => all(`SELECT old_value a, new_value b, actor_user_id n FROM task_history WHERE task_id = ? AND field = 'assignee_user_id'`, v.id)), v0.map((v: any) => (v.u === cu ? [{ a: String(cu), b: String(moi), n: null }] : [])), 'Lịch sử của việc ghi đổi người');
        bang([cuaHen(x.sid, moi).length, cuaHen(x.sid, cu).length], [1, 0], 'người mới có tin, tin chưa đọc của người cũ gỡ');
        hen(x, { batDau: KE });
        bang(mo(x.sid).map((v: any) => v.u).sort(), [moi, L.bpxl].sort(), 'dời tuần');
      });
      const v1 = viec(x.sid), t1 = tin(x.sid);
      await toi(KE);
      bang([viec(x.sid), tin(x.sid).filter((r: any) => !t1.some((q: any) => q.id === r.id))], [v1, []], 'tới tuần');
    });
    await checkAsync(`D62i-A2 · ${ten} hẹn, GVCN cũ đã xong: việc đó giữ, GVCN mới nhận đúng một tin; GV bộ môn, TVV, BPXL mới cũng biết ngay; Hoàn tác đổi GV trả việc`, async () => {
      const L = lop(), x = dungEm(L.id), y = dungEm(L.id), cu = L.gvcn, moi = nguoi('teacher'), bm = nguoi('teacher'), tvvMoi = nguoi('consultant'), bp = nguoi('scheduler'), bpCu = L.bpxl;
      await vaoNgay(T6, async () => {
        hen(x); hen(y); const vx = viec(x.sid).find((v: any) => v.u === cu && v.tt === 'not_started').id; xongViec(vx);
        const pc = pcGv.luuPhanCong(Q(), { lop: [{ classId: L.id, slots: [{ userId: moi, skill: null, isCore: true }, { userId: moi, skill: 'listening', isCore: false }, { userId: bm, skill: 'reading', isCore: false }] }] }); xoaNho();
        const v = viec(x.sid).find((r: any) => r.id === vx);
        bang([v.u, v.tt, cuaHen(x.sid, moi).length, cuaHen(x.sid, bm).length], [cu, 'done', 1, loai === 'hoc_tiep' ? 0 : 1], 'GVCN, GV bộ môn mới');
        pcGv.hoanTacLuu(Q(), { lo: pc.lo }); xoaNho();
        bang(mo(y.sid).map((r: any) => r.u).sort(), [cu, bpCu].sort(), 'Hoàn tác đổi GV');
        bang(cuaHen(y.sid, moi).length, 0, 'Hoàn tác: tin của người nhận nhầm gỡ');
        xl.ganXepLich(Q(), L.id, { userId: bp, cu: bpCu }); xoaNho();
        bang([mo(x.sid).map((r: any) => r.u), cuaHen(x.sid, bp).length], [[bp], 1], 'BPXL mới');
        st.updateStudent(Q(), x.sid, { consultantUserId: tvvMoi }); xoaNho();
        bang(cuaHen(x.sid, tvvMoi).length, ten === 'Lộ trình mới' ? 0 : 1, 'TVV mới: như người nhận lúc hẹn');
      });
      const t1 = tin(x.sid);
      await toi(BA);
      bang(tin(x.sid).filter((r: any) => !t1.some((q: any) => q.id === r.id)), [], 'tới tuần không báo lại');
    });
    await checkAsync(`D62i-A2 · ${ten} hẹn, không giao việc: GVCN mới có tin ngay, tới tuần không lặp; giao tay cho người khác thì giữ`, async () => {
      const L = lop(), x = dungEm(L.id), y = dungEm(L.id), moi = nguoi('teacher'), tay = nguoi('teacher'), bm = nguoi('teacher');
      await vaoNgay(T6, async () => {
        hen(x, { taoViec: false }); hen(y);
        conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(tay, mo(y.sid).find((v: any) => v.u === L.gvcn).id);
        doiGv(L, { gvbm: bm });
        bang(mo(y.sid).map((v: any) => v.u).sort(), [tay, L.bpxl].sort(), 'GVCN không đổi: người được giao tay giữ');
        doiGv(L, { gvcn: moi });
        bang(cuaHen(x.sid, moi).length, 1);
      });
      const t1 = tin(x.sid);
      await toi(BA);
      bang(tin(x.sid).filter((r: any) => !t1.some((q: any) => q.id === r.id)), [], 'tới tuần');
    });
  }
  await checkAsync('D62i-A2b · đổi người bằng đường không báo hẹn: tới tuần vẫn về người đang phụ trách; GVCN mới từ tuần kề có việc khi lịch đổi tới hạn', async () => {
    const L = lop(), M = lop(), x = emThi(L.id), y = emThi(M.id), moi = nguoi('teacher');
    await vaoNgay(T6, async () => {
      chon(x.cy, LTM); chon(y.cy, LTM);
      pcGv.luuPhanCong(Q(), { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(KE).id }, lop: [{ classId: M.id, slots: [{ userId: moi, skill: null, isCore: true }, { userId: moi, skill: 'listening', isCore: false }, { userId: M.gvbm, skill: 'reading', isCore: false }] }] }); xoaNho();
      bang(mo(y.sid).some((v: any) => v.u === M.gvcn), true, 'chưa tới ngày đổi: GVCN cũ giữ');
    });
    await vaoNgay(KE, async () => { pcGv.apDoiDenHan(KE); xoaNho(); });
    bang(mo(y.sid).map((v: any) => v.u).sort(), [moi, M.bpxl].sort(), 'lịch đổi tới hạn');
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1 AND status = 'active'`).run(moi, L.id);
    await toi(BA);
    bang([mo(x.sid).map((v: any) => v.u).sort(), cuaHen(x.sid, moi).length], [[moi, L.bpxl].sort(), 1], 'tới tuần');
  });
  const huyHen = (ten: string, x: { sid: number; cy: number }) => (ten.startsWith('Quay lại') ? suaHen(x.sid, 'huy') : bo(x.cy));
  for (const [ten, dungEm, hen, loai] of HEN) {
    await checkAsync(`D62i-A3 · ${ten}: huỷ rồi hẹn lại tuần khác trong ngày: người đã đọc vẫn có tin mới chưa đọc`, async () => {
      const L = lop(), x = dungEm(L.id), u = loai === 'hoc_tiep' ? TVV : L.gvbm;
      await vaoNgay(T6, async () => {
        hen(x); docHet(u); huyHen(ten, x); docHet(u); hen(x, { batDau: KE });
        const ds = cuaHen(x.sid, u).filter((r: any) => !r.doc);
        bang(ds.map((r: any) => r.body), [`Bắt đầu ${d.tuanLich(KE, T6)}`], JSON.stringify(tin(x.sid, u)));
      });
    });
    for (const xongSau of [false, true]) await checkAsync(`D62i-A4 · ${ten}: bắt đầu sớm rồi Hoàn tác${xongSau ? ', BPXL đã xong việc sau khi bắt đầu' : ''}: việc cũ trở lại, việc đã xong không giao lại, không còn tin đổi ngày`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(NGAY_HEN, async () => {
        hen(x, {}, QV()); xongViec(viec(x.sid).find((v: any) => v.u === L.gvcn && v.tt === 'not_started').id); docHet(L.gvbm);
        const gon = () => tin(x.sid).filter((r: any) => !/^(hoc_tiep|gv:buoc_tiep):/.test(r.k)).map((r: any) => [r.u, r.title, r.body, r.doc]), v0 = viec(x.sid), c0 = chinh(x.sid), t0 = gon();
        hen(x, { batDau: ten.startsWith('Quay lại') ? NGAY_HEN : 'ngay' });
        if (xongSau) xongViec(viec(x.sid).find((v: any) => v.u === L.bpxl && v.tt === 'not_started').id);
        if (ten.startsWith('Quay lại')) { hv.hoanTacQuayLai(Q(), x.sid); xoaNho(); } else bo(x.cy);
        bang(viec(x.sid).map((v: any) => [v.id, v.u, v.tt, v.note, v.han]), v0.map((v: any) => [v.id, v.u, xongSau && v.u === L.bpxl && v.tt === 'not_started' ? 'done' : v.tt, v.note, v.han]), 'việc như trước');
        bang(chinh(x.sid).map((c: any) => [c.id, c.khoa]), c0.map((c: any) => [c.id, c.khoa]), 'việc chính');
        if (!xongSau) bang(gon(), t0, 'tin như trước');
        bang(tin(x.sid).filter((r: any) => !r.doc && r.title.startsWith('Cập nhật')).map((r: any) => [r.u, r.body]), xongSau ? [[L.bpxl, `Bắt đầu: ${W(T2, NGAY_HEN)} → ${W(BA, NGAY_HEN)}`]] : [], 'chỉ người đã làm theo tuần bắt đầu sớm biết hẹn về tuần cũ');
      });
      const v1 = viec(x.sid);
      await toi(BA);
      bang(viec(x.sid), v1, 'tới tuần');
    });
    await checkAsync(`D62i-A7 · ${ten}: huỷ, mấy ngày sau hẹn lại y hệt: việc cũ trở lại với hạn, người của hôm nay; việc đã xong giữ`, async () => {
      const L = lop(), x = dungEm(L.id), cu = L.gvcn, moi = nguoi('teacher'), HAI = cong(KE, 2);
      await vaoNgay(T2, async () => { hen(x); huyHen(ten, x); });
      const v0 = viec(x.sid);
      await vaoNgay(HAI, async () => {
        doiGv(L, { gvcn: moi });
        if (ten.startsWith('Quay lại')) suaHen(x.sid, 'khoi_phuc'); else hen(x);
        const m = mo(x.sid);
        bang(m.map((v: any) => [v.u, v.han]), [[moi, cong(BA, -1)], [L.bpxl, d.hanNhanTin('BPXL', BA, HAI)]], 'hạn, người');
        bang(m.map((v: any) => v.id), v0.slice(-2).map((v: any) => v.id), 'cùng việc');
        bang(chinh(x.sid).at(-1).han, cong(BA, -1), 'việc chính');
        bang([cuaHen(x.sid, moi).length, cuaHen(x.sid, cu).length], [1, 0], 'tin');
      });
    });
  }
  await checkAsync('D62i-A5 · hẹn giữ lớp đổi sang lớp khác: người đặt, người đã đọc nhận Cập nhật (không phải Đã huỷ hẹn); sửa tiếp thì gộp', async () => {
    for (const than of [LTM, HT]) {
      const A = lop(), B = lop(), C = lop(), x = emThi(A.id), doc = than === HT ? A.gvcn : A.gvbm;
      await vaoNgay(T6, async () => {
        chon(x.cy, { ...than, taoViec: than === LTM }, QV()); docHet(doc);
        const { taoViec: _, ...b } = than;
        chon(x.cy, { ...b, lopMoiId: B.id });
        for (const u of [TVV, doc]) {
          bang(tin(x.sid, u).filter((r: any) => r.title.startsWith('Đã huỷ hẹn')).length, 0, `${than.chon}: không tin huỷ`);
          const cn = tin(x.sid, u).filter((r: any) => r.title.startsWith('Cập nhật · '));
          bang([cn.length, cn[0]?.body.includes(`Lớp: ${A.ma} → ${B.ma}`)], [1, true], `${than.chon}, người ${u === TVV ? 'đặt' : 'đã đọc'}: ${JSON.stringify(tin(x.sid, u))}`);
        }
        chon(x.cy, { ...b, lopMoiId: C.id });
        const cn = tin(x.sid, TVV).filter((r: any) => r.title.startsWith('Cập nhật · '));
        bang([cn.length, cn[0]?.body.includes(`Lớp: ${A.ma} → ${C.ma}`)], [1, true], `gộp: ${JSON.stringify(cn)}`);
      });
    }
  });
  await checkAsync('D62i-A6 · hẹn sang lớp khác đổi về giữ lớp: người đặt hẹn vẫn nhận tin sửa', async () => {
    for (const than of [LTM, HT]) {
      const A = lop(), B = lop(), x = emThi(A.id), { taoViec: _, ...b } = than;
      await vaoNgay(T6, async () => {
        chon(x.cy, { ...b, lopMoiId: B.id }, QV());
        chon(x.cy, than);
        const cn = () => tin(x.sid, TVV).filter((r: any) => r.title.startsWith('Cập nhật · '));
        bang([cn().length, cn()[0]?.body.includes(`Lớp: ${B.ma} → ${A.ma}`)], [1, true], `${than.chon}, đổi về: ${JSON.stringify(tin(x.sid, TVV))}`);
        docHet(TVV); chon(x.cy, { ...than, mucTieu: '6' });
        const moi = cn().filter((r: any) => !r.doc);
        bang([moi.length, moi[0]?.body], [1, 'Target: 7 → 6'], `${than.chon}, sửa tiếp`);
        bang(mo(x.sid).map((v: any) => v.u).sort(), [A.gvcn, A.bpxl].sort(), 'việc của lớp A');
      });
    }
  });
  const thiThatSvc: any = await import('../loTrinh/thiThat.ts');
  for (const [ten, dungEm, hen] of HEN) {
    await checkAsync(`D62i-A8 · ${ten}: hẹn cuối năm, sang năm mới: chữ tuần thôi năm không phải là đổi hẹn; hẹn lại y hệt trả việc cũ`, async () => {
      const L = lop(), x = dungEm(L.id), y = dungEm(L.id), CUOI = '2026-12-29', MOI = '2027-01-04', JAN = '2027-01-18', KIA = '2027-01-25';
      assert(d.tuanLich(JAN, CUOI) !== d.tuanLich(JAN, MOI), 'chữ tuần đổi theo năm');
      const nghiTu = (s: number) => { for (const [b, c, k] of [['students', 'archived_at', 'id'], ['journey_events', 'event_date', 'student_id']]) conn.prepare(`UPDATE ${b} SET ${c} = '2026-12-28' WHERE ${k} = ? AND ${c} IS NOT NULL`).run(s); };   // Tạm dừng trước ngày hẹn
      if (ten.startsWith('Quay lại')) { nghiTu(x.sid); nghiTu(y.sid); }
      await vaoNgay(CUOI, async () => { hen(x, { batDau: JAN }); hen(y, { batDau: JAN }); for (const u of [L.gvbm, TVV]) docHet(u); huyHen(ten, y); });
      const vx = viec(x.sid).filter((v: any) => v.tt === 'not_started'), vy = viec(y.sid);
      await vaoNgay(MOI, async () => {
        hen(x, { batDau: JAN, mucTieu: '7.5' });
        const co = tin(x.sid).filter((r: any) => r.title.startsWith('Cập nhật'));
        assert(co.length > 0 && co.every((r: any) => /^Target: /.test(r.body) && !/Bắt đầu/.test(r.body)), JSON.stringify(co));
        bang(mo(x.sid).map((v: any) => v.id), vx.map((v: any) => v.id), 'cùng việc');
        for (const v of mo(x.sid)) bang(v.note.split('\n').filter((s: string) => s.startsWith('- Bắt đầu')), [`- Bắt đầu: ${W(JAN, MOI)}`], 'một dòng tuần');
        if (ten.startsWith('Quay lại')) suaHen(y.sid, 'khoi_phuc'); else hen(y, { batDau: JAN });
        bang(viec(y.sid).map((v: any) => v.id), vy.map((v: any) => v.id), 'hẹn lại y hệt: việc cũ');
        bang(mo(y.sid).length, 2, 'việc mở lại');
      });
      const z = dungEm(L.id); if (ten.startsWith('Quay lại')) nghiTu(z.sid);
      await vaoNgay(CUOI, async () => { hen(z, { batDau: JAN }); docHet(L.gvbm); docHet(TVV); hen(z, { batDau: KIA }); });
      await vaoNgay(MOI, async () => {
        hen(z, { batDau: JAN });
        bang(tin(z.sid).filter((r: any) => !r.doc && r.title.startsWith('Cập nhật')).map((r: any) => r.body), [], 'đổi rồi đổi về qua năm mới: không còn gì để báo');
      });
    });
  }
  await checkAsync('D62i-A9 · hẹn Lộ trình mới đổi sang Học tiếp (và ngược lại): ai đã đọc đều biết, mỗi người một tin', async () => {
    for (const [tu, sang] of [[LTM, HT], [HT, LTM]]) {
      const L = lop(), x = emThi(L.id);
      await vaoNgay(T6, async () => {
        chon(x.cy, tu, QV());
        const biet = [...new Set(tin(x.sid).map((r: any) => r.u))].filter((u) => u !== TVV) as number[];
        for (const u of biet) docHet(u);
        const t0 = new Set(tin(x.sid).map((r: any) => r.id));
        chon(x.cy, sang, QV());
        const moi = tin(x.sid).filter((r: any) => !t0.has(r.id) && !r.doc && !/^gv:buoc_tiep/.test(r.k));
        for (const u of biet) {
          const cua = moi.filter((r: any) => r.u === u && !/Dừng hẳn/.test(r.title));
          bang(cua.length, 1, `${tu.chon} → ${sang.chon}, người ${u === L.gvbm ? 'GV bộ môn' : u === HEAD ? 'Head' : u === L.gvcn ? 'GVCN' : u === L.bpxl ? 'BPXL' : u}: ${JSON.stringify(moi.filter((r: any) => r.u === u))}`);
        }
        if (tu === LTM) for (const u of [L.gvbm, HEAD]) assert(moi.some((r: any) => r.u === u && r.title.startsWith('Cập nhật · Học tiếp')), `${u}`);
      });
    }
  });
  await checkAsync('D62i-A10 · Học tiếp lần 2 lúc việc lần 1 còn mở: không giao trùng, GVCN và BPXL vẫn có tin lần này; sửa hẹn thì đã đọc nhận Cập nhật', async () => {
    const L = lop(), x = emThi(L.id);
    await vaoNgay(T2, async () => { chon(x.cy, { ...HT, batDau: 'ngay' }); });
    const v1 = mo(x.sid); bang(v1.length, 2, 'việc lần 1');
    await vaoNgay(T6, async () => {
      thiThatSvc.datKetQuaThiThat(Q(), x.cy, { ngayThi: cong(T2, 3), l: 6, r: 6, w: 6, s: 6 }); xoaNho();
      bang(one('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', x.cy).b, null, 'chọn lại được');
      docHet(L.gvcn); docHet(L.bpxl);
      const t0 = new Set(tin(x.sid).map((r: any) => r.id));
      chon(x.cy, HT);
      bang(mo(x.sid).map((v: any) => v.id), v1.map((v: any) => v.id), 'không giao trùng');
      const moi = (u: number) => tin(x.sid, u).filter((r: any) => !t0.has(r.id) && !r.doc);
      for (const [ai, u] of [['GVCN', L.gvcn], ['BPXL', L.bpxl], ['TVV', TVV]] as const) bang(moi(u).filter((r: any) => !/^gv:buoc_tiep/.test(r.k)).length, 1, `${ai}: ${JSON.stringify(moi(u))}`);
      docHet(L.gvcn); docHet(L.bpxl);
      chon(x.cy, { ...HT, batDau: KE });
      for (const u of [L.gvcn, L.bpxl]) bang(moi(u).map((r: any) => r.body), [`Bắt đầu: ${W(BA, T6)} → ${W(KE, T6)}`], `sửa hẹn, người ${u}`);
    });
  });
  await checkAsync('D62i-A11 · Học tiếp hẹn sang lớp khác kèm Tạo việc: tới tuần không sinh thêm việc Học tiếp', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => { chon(x.cy, { ...HT, lopMoiId: B.id }); });
    await toi(BA); await toi(BA);
    bang([one('SELECT buoc_tiep_hen h FROM learning_cycles WHERE id = ?', x.cy).h, one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c], [null, B.id], 'đã thi hành');
    bang(chinh(x.sid).filter((c: any) => c.loai === 'hoc_tiep'), [], 'việc Học tiếp');
  });
  await checkAsync('D62i-A12 · hẹn Tạm dừng, lớp chưa có người xếp lịch: đổi lý do, tới tuần đều giữ một BPXL', async () => {
    const L = lop(), x = em(L.id);
    conn.prepare('DELETE FROM lop_xep_lich WHERE class_id = ?').run(L.id);
    const bp = new Set(((await import('../worklist/nguoiNhan.ts')) as any).nhomVaiCn('scheduler', MB) as number[]), co = () => [...new Set(tin(x.sid).map((r: any) => r.u))].filter((u) => bp.has(u));
    await vaoNgay(T6, async (goi) => {
      await nghi(goi, L, [[x, 'bao_luu', BA]]);
      const [u] = co(); assert(u && bp.size > 1, `${co()} / ${bp.size}`);
      for (let i = 0; i < 40; i++) conn.prepare(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, progress, source_type, created_by, created_at) VALUES (?,?, 'branch_ops', 'long_term', ?, ?, 'not_started', 'manual', ?, ?)`).run(`D62I-A12-${i}`, 'Việc khác', MB, u, HEAD, NOW);
      await nghi(goi, L, [[x, 'bao_luu', BA]], 'Lý do khác');
      bang(co(), [u], 'chỉ đổi lý do');
    });
    const [u] = co();
    await toi(BA);
    bang([one('SELECT status s FROM students WHERE id = ?', x.sid).s, co()], ['inactive', [u]], 'tới tuần');
  });
  for (const [ten, dungEm, hen] of HEN.slice(0, 2)) for (const [ca, tao, xong] of [['', true, false], [', GVCN đã xong việc', true, true], [', không giao việc', false, false]] as const) {
    await checkAsync(`D62i-A1c · ${ten} hẹn, HV Tạm dừng, tới tuần vẫn đang nghỉ${ca}: hẹn đưa HV về học thì việc cũ sống lại (một bộ), mỗi người liên quan một tin`, async () => {
      const L = lop(), x = dungEm(L.id);
      await vaoNgay(T6, async () => { hen(x, { taoViec: tao }); if (xong) xongViec(viec(x.sid).find((v: any) => v.u === L.gvcn).id); });
      const v0 = viec(x.sid);
      await vaoNgay(KE, async () => { st.setStudentStatus(Q(), x.sid, 'inactive', KE, 'Thử'); xoaNho(); for (const u of [L.gvcn, L.bpxl, L.gvbm, TVV, GDCN]) docHet(u); });
      const t0 = new Set(tin(x.sid).map((r: any) => r.id));
      await toi(BA);
      bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'active', 'đang học');
      bang(viec(x.sid).map((v: any) => [v.id, v.u, v.tt]), v0.map((v: any) => [v.id, v.u, v.tt]), 'đúng bộ việc cũ');
      assert(mo(x.sid).every((v: any) => v.han >= BA), `hạn: ${JSON.stringify(mo(x.sid))}`);
      const moi = (u: number) => tin(x.sid, u).filter((r: any) => !t0.has(r.id)).map((r: any) => r.title.split(' · ')[0]), viecCua = new Set(mo(x.sid).map((v: any) => v.u));
      for (const [ai, u] of [['GVCN', L.gvcn], ['BPXL', L.bpxl], ['GV bộ môn', L.gvbm], ['TVV', TVV], ['GĐCN', GDCN]] as const) bang(moi(u), [viecCua.has(u) ? 'Việc mới' : 'Quay lại học'], ai);
      const v1 = viec(x.sid), t1 = tin(x.sid).length;
      await toi(BA); bang([viec(x.sid), tin(x.sid).length], [v1, t1], 'quét lần hai');
      await vaoNgay(BA, async () => { bo(x.cy); });
      bang([one('SELECT status s FROM students WHERE id = ?', x.sid).s, mo(x.sid)], ['inactive', []], 'Hoàn tác: về Tạm dừng, việc dừng');
      bang(tin(x.sid).filter((r: any) => !r.doc && r.title.startsWith('Quay lại học')).map((r: any) => r.u), [], 'Hoàn tác: tin quay lại học chưa đọc gỡ');
    });
  }
  await checkAsync('D62i-A1d · Học tiếp hẹn trước bản này, HV Tạm dừng, tới tuần vẫn đang nghỉ: có việc, ai cũng biết HV quay lại', async () => {
    const L = lop(), x = emThi(L.id);
    await vaoNgay(T6, async () => { chon(x.cy, { ...HT, taoViec: false }); });
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(json_remove(buoc_tiep_json, '$.viecHen', '$.dat'), '$.vao.taoViec', json('true')) WHERE id = ?`).run(x.cy);
    await vaoNgay(KE, async () => { st.setStudentStatus(Q(), x.sid, 'inactive', KE, 'Thử'); xoaNho(); });
    const t0 = new Set(tin(x.sid).map((r: any) => r.id));
    await toi(BA); await toi(BA);
    bang(mo(x.sid).map((v: any) => v.u).sort(), [L.gvcn, L.bpxl].sort(), 'một bộ việc');
    for (const [ai, u, can] of [['GVCN', L.gvcn, 'Việc mới'], ['BPXL', L.bpxl, 'Việc mới'], ['GV bộ môn', L.gvbm, 'Quay lại học'], ['TVV', TVV, 'Quay lại học']] as const) bang(tin(x.sid, u).filter((r: any) => !t0.has(r.id)).map((r: any) => r.title.split(' · ')[0]), [can], ai);
  });
  /* 8 · N555: Kết thúc học thì bỏ luôn Bước tiếp, hẹn Quay lại học đang chờ. */
  const ketThuc = (sid: number, n: string, ai = HEAD) => { thv.doiTrangThai(loadPrincipal(ai), sid, { status: 'finished', date: n, reason: 'Thử', huyLenh: true }); xoaNho(); };
  const lam = (viecLam: string, sid: number, n: string) => { const r = voiXacNhan(() => hl.chay(Q(), { viec: viecLam, studentIds: [sid], date: n })); xoaNho(); assert(!r.failed.length, JSON.stringify(r)); return r; };
  const henConLai = (sid: number) => [one('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ? AND buoc_tiep_hen IS NOT NULL', sid).n, one('SELECT hen_quay_lai_tuan t FROM students WHERE id = ?', sid).t,
    one(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid).n];
  const khoaT = (r: any) => `${r.id} ${r.title}`;   // id tin vừa gỡ được dùng lại
  const tt = (sid: number) => one('SELECT status s FROM students WHERE id = ?', sid).s;
  const anh = (x: any) => ({ tt: tt(x.sid), viec: viec(x.sid), chinh: chinh(x.sid), tin: tin(x.sid).map((r: any) => [r.u, r.title, r.body, !!r.doc]).sort(), hen: all('SELECT id, buoc_tiep, buoc_tiep_luc, buoc_tiep_boi, buoc_tiep_json, buoc_tiep_hen, status FROM learning_cycles WHERE student_id = ? ORDER BY id', x.sid),
    ql: one('SELECT hen_quay_lai_tuan t, hen_quay_lai j FROM students WHERE id = ?', x.sid), lenh: all('SELECT id, trang_thai, tuan_bat_dau, lop_dich_id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id', x.sid),
    nhanTin: all(`SELECT v.id, v.trang_thai, v.phu_trach_id, v.han FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id = ? ORDER BY v.id`, x.sid),
    baoPh: all('SELECT id, trang_thai FROM viec_bao_ph WHERE student_id = ? ORDER BY id', x.sid) });
  const giong = (a: any, b: any, t: string) => { for (const k of Object.keys(b)) bang(a[k], b[k], `${t}, ${k}`); };
  const N555: [string, (l: number) => any, (x: any, B?: any) => void][] = [...HEN.map(([ten, dung, hen]: any) => [ten, dung, (x: any) => hen(x, {})] as any),
    ['Lộ trình mới sang lớp khác', emThi, (x, B) => chon(x.cy, { ...LTM, lopMoiId: B.id, taoViec: undefined })], ['Học tiếp sang lớp khác', emThi, (x, B) => chon(x.cy, { ...HT, lopMoiId: B.id, taoViec: undefined })]];
  for (const [ten, dung, hen] of N555) {
    await checkAsync(`D62i-8a · N555 ${ten} đang chờ mà HV Kết thúc học: bỏ hẹn, việc dừng, mỗi người một tin; tới tuần không về học; Hoàn tác thì y như trước`, async () => {
      const L = lop(), B = lop(), x = dung(L.id);
      await vaoNgay(T6, async () => { hen(x, B); }); docHet(L.gvcn); docHet(L.bpxl); docHet(TVV); docHet(GDCN);
      const a0 = anh(x), t0 = new Set(tin(x.sid).map(khoaT));
      await vaoNgay(KE, async () => {
        ketThuc(x.sid, KE);
        bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['finished', [0, null, 0], 0], 'Kết thúc học: hẹn, việc');
        const moi = tin(x.sid).filter((r: any) => !t0.has(khoaT(r)));
        for (const [ai, u] of [['GVCN', L.gvcn], ['BPXL', L.bpxl], ['GV bộ môn', L.gvbm], ['TVV', TVV], ['GĐCN', GDCN]] as const) bang(moi.filter((r: any) => r.u === u).map((r: any) => r.title), [`Kết thúc học · ${x.ten} · ${L.ma}`], ai);
        assert(moi.find((r: any) => r.u === TVV).body?.startsWith('Bỏ hẹn '), `tin nói hẹn đã bỏ: ${moi.find((r: any) => r.u === TVV).body}`);
        bang(tin(x.sid).filter((r: any) => !r.doc && /^(Việc mới|Lộ trình mới|Quay lại học|Học tiếp)/.test(r.title)).length, 0, 'tin hẹn chưa đọc gỡ');
        assert(/bo_hen|Bỏ hẹn|huỷ hẹn/i.test(JSON.stringify(all(`SELECT title FROM journey_events WHERE student_id = ?`, x.sid))) || ten.startsWith('Quay lại'), 'Hành trình ghi huỷ hẹn');
        lam('hoan-tac-ket-thuc', x.sid, KE);
        giong(anh(x), a0, 'Hoàn tác');
        ketThuc(x.sid, KE);
      });
      const v1 = viec(x.sid).length;
      await toi(BA); await toi(cong(BA, 7));
      bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length, viec(x.sid).length], ['finished', [0, null, 0], 0, v1], 'tới tuần');
      await vaoNgay(cong(BA, 7), async () => { lam('hoan-tac-ket-thuc', x.sid, cong(BA, 7)); });
      bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], [a0.tt, [0, null, 0], 0], 'Hoàn tác khi tuần hẹn đã qua: chọn lại');
    });
  }
  await checkAsync('D62i-8b · N555 mọi đường Kết thúc học: hàng loạt, Bước tiếp, bảng chuyển lớp (ngay, hẹn tuần), Kết thúc lớp', async () => {
    for (const [duong, chay, dao] of [
      ['hàng loạt', (_g, x) => lam('ket-thuc', x.sid, KE), (_g, x) => lam('hoan-tac-ket-thuc', x.sid, KE)],
      ['Bước tiếp', (_g, x) => chon(x.cy, { chon: 'ket_thuc' }), (_g, x) => bo(x.cy, true)],
      ['bảng chuyển lớp', (g, x, L) => nghi(g, L, [[x, 'dung_hoc', KE]]), null],
      ['Kết thúc lớp', (_g, _x, L) => { voiXacNhan(() => ktl.ketThucLop(Q(), L.id)); xoaNho(); }, (_g, x) => { lam('hoan-tac-ket-thuc', x.sid, KE); }],
    ] as [string, (g: Goi, x: any, l: any) => any, ((g: Goi, x: any) => any) | null][]) for (const [ten, moc] of [['Lộ trình mới', LTM], ['Học tiếp', HT]] as const) {
      const L = lop(), x = emThi(L.id), nhan = `${duong}, ${ten}`;
      await vaoNgay(T6, async () => { chon(x.cy, moc); }); docHet(L.gvcn);
      const a0 = anh(x), t0 = new Set(tin(x.sid).map(khoaT));
      await vaoNgay(KE, async (goi) => {
        await chay(goi, x, L);
        bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['finished', [0, null, 0], 0], nhan);
        const moi = tin(x.sid).filter((r: any) => !t0.has(khoaT(r)));
        for (const u of [L.gvcn, L.bpxl, L.gvbm, TVV, GDCN]) bang(moi.filter((r: any) => r.u === u).map((r: any) => r.title.split(' · ')[0]), duong === 'Kết thúc lớp' && [L.gvcn, L.gvbm].includes(u) ? [] /* tin của lớp, N606 */ : ['Kết thúc học'], `${nhan}, người ${u}`);
        if (dao) { await dao(goi, x); const a = anh(x); bang([a.tt, a.viec, a.hen.map((h: any) => [h.buoc_tiep, h.buoc_tiep_hen])], [a0.tt, a0.viec, a0.hen.map((h: any) => [h.buoc_tiep, h.buoc_tiep_hen])], `${nhan}: Hoàn tác`); bang(a.tin, a0.tin, `${nhan}: Hoàn tác, tin`); await chay(goi, x, L); }
      });
      await toi(BA); bang([tt(x.sid), mo(x.sid).length], ['finished', 0], `${nhan}: tới tuần`);
    }
    /* Hẹn Kết thúc học cho tuần sau: Bước tiếp còn nguyên tới lúc Kết thúc học có hiệu lực. */
    const L = lop(), x = emThi(L.id);
    await vaoNgay(T6, async (goi) => { chon(x.cy, LTM); await nghi(goi, L, [[x, 'dung_hoc', KE]]); bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['active', [1, null, 1], 2], 'đặt hẹn Kết thúc: chưa bỏ'); });
    await toi(KE); bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['finished', [0, null, 0], 0], 'Kết thúc học có hiệu lực');
    await toi(BA); bang(tt(x.sid), 'finished', 'tới tuần Bước tiếp');
  });
  await checkAsync('D62i-8c · N555 đã Kết thúc học rồi mới hẹn Bước tiếp, Quay lại học: vẫn chạy; hẹn có từ trước lúc Kết thúc học (dữ liệu cũ): tới tuần không về học', async () => {
    const L = lop(), x = emThi(L.id), y = emThi(L.id), z = em(L.id);
    await vaoNgay(T6, async () => { for (const e of [x, y, z]) ketThuc(e.sid, T6); chon(x.cy, LTM); chon(y.cy, { ...HT }); quay(z.sid, { cach: 'hoc_tiep', tuan: BA, taoViec: true }); });
    await toi(BA); bang([x, y, z].map((e) => tt(e.sid)), ['active', 'active', 'active'], 'hẹn sau Kết thúc học');
    const M = lop(), hen = [LTM, HT].map((m) => [emThi(M.id), m] as const), q = em(M.id);
    await vaoNgay(T6, async () => {
      for (const [e, m] of hen) chon(e.cy, m);
      st.setStudentStatus(Q(), q.sid, 'inactive', T6, 'Thử'); xoaNho(); quay(q.sid, { cach: 'hoc_tiep', tuan: BA, taoViec: true });
    });
    const giu = hen.map(([e]) => one('SELECT * FROM learning_cycles WHERE id = ?', e.cy)), gq = one('SELECT * FROM students WHERE id = ?', q.sid);
    await vaoNgay(KE, async () => { for (const [e] of hen) ketThuc(e.sid, KE); ketThuc(q.sid, KE); });
    /* Như bản đang chạy: Kết thúc học để nguyên hẹn, hẹn chưa có việc. */
    for (const g of giu) conn.prepare(`UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_luc = ?, buoc_tiep_boi = ?, buoc_tiep_hen = ?, buoc_tiep_json = json_remove(?, '$.viecHen') WHERE id = ?`).run(g.buoc_tiep, g.buoc_tiep_luc, g.buoc_tiep_boi, g.buoc_tiep_hen, g.buoc_tiep_json, g.id);
    conn.prepare(`UPDATE students SET hen_quay_lai_tuan = ?, hen_quay_lai = json_remove(?, '$.viecHen') WHERE id = ?`).run(gq.hen_quay_lai_tuan, gq.hen_quay_lai, q.sid);
    await toi(BA); await toi(BA);
    for (const [e, ten] of [[hen[0][0], 'Lộ trình mới'], [hen[1][0], 'Học tiếp'], [q, 'Quay lại học']] as const) bang([tt(e.sid), henConLai(e.sid), mo(e.sid).length], ['finished', [0, null, 0], 0], `dữ liệu cũ: ${ten}`);
  });
  await checkAsync('D62i-8d · N555 Hoàn tác Kết thúc học khi việc đã bị sửa: hẹn trở lại, đủ một bộ việc mở; đã chọn bước tiếp khác: giữ lựa chọn mới, có câu báo', async () => {
    for (const [ten, dung, hen] of N555) {
      const L = lop(), B = lop(), x = dung(L.id);
      await vaoNgay(T6, async () => { hen(x, B); });
      const n0 = mo(x.sid).length, h0 = henConLai(x.sid);
      await vaoNgay(KE, async () => {
        const v = mo(x.sid)[0]?.id, l = h0[2] ? one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ?', x.sid).id : null;
        ketThuc(x.sid, KE);
        assert(v || l, `${ten}: có việc hoặc quyết định`);
        if (v) conn.prepare(`UPDATE tasks SET note = 'Đã sửa' WHERE id = ?`).run(v); else conn.prepare(`UPDATE lenh_chuyen_lop SET ly_do_huy = ly_do_huy, sua_luc = '2027-03-01T00:00:00.000Z' WHERE id = ?`).run(l);
        const r = lam('hoan-tac-ket-thuc', x.sid, KE);
        bang([henConLai(x.sid), mo(x.sid).length], [h0, n0], `${ten}: ${JSON.stringify(r)}`);
      });
      await toi(BA); bang(tt(x.sid), 'active', `${ten}: tới tuần`);
    }
    const L = lop(), x = emThi(L.id);
    await vaoNgay(T6, async () => { chon(x.cy, LTM); ketThuc(x.sid, T6); chon(x.cy, HT); const r: any = lam('hoan-tac-ket-thuc', x.sid, T6);
      assert(JSON.stringify(r).includes('đã chọn bước tiếp khác'), JSON.stringify(r)); bang([tt(x.sid), henConLai(x.sid)], ['active', [1, null, 0]], 'giữ Học tiếp'); });
    bang(one('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', x.cy).b, 'hoc_tiep', 'lựa chọn mới');
  });
  await checkAsync('D62i-8e · N555 Kết thúc học, hẹn Lộ trình mới, chọn lại Kết thúc học, Hoàn tác từng bước: HV ở nguyên Kết thúc học tới bước đầu', async () => {
    const L = lop(), x = emThi(L.id);
    await vaoNgay(T6, async () => {
      chon(x.cy, { chon: 'ket_thuc' }); chon(x.cy, LTM); chon(x.cy, { chon: 'ket_thuc' }); bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['finished', [0, null, 0], 0], 'Kết thúc lần hai');
      bo(x.cy, true); bang([tt(x.sid), henConLai(x.sid), mo(x.sid).length], ['finished', [1, null, 0], 2], 'về hẹn');
    });
    await toi(BA); bang(tt(x.sid), 'active', 'hẹn sau Kết thúc học vẫn chạy');
  });
}
