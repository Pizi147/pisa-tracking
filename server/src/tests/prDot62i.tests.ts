/**
 * PHÉP KIỂM ĐỢT 62i (N543, chủ SP 29/12): đã quyết thì việc sinh ngay, nhận thông tin xong chậm nhất Chủ nhật trước tuần xảy ra.
 *  1 · hạn Nhận thông tin (GVCN, BPXL) một hàm · 2 · ba loại hẹn sinh việc, tin lúc lưu · 3 · tới tuần chỉ thi hành · 4 · đổi hẹn thì việc đổi theo, một tin gộp · 5 · huỷ, Hoàn tác, HV nghỉ.
 */
export async function runPrDot62iTests(t: any) {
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
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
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
}
