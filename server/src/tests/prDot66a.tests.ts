/**
 * PHÉP KIỂM ĐỢT 66a: tin và việc chính khi Lộ trình mới sang lớp khác đổi ý (N539 ㉑, N543 ③, N558, N559).
 */
export async function runPrDot66aTests(t: any) {
  const { checkAsync, assert, conn, P } = t;
  console.log('\nĐợt 66a · Tin và việc chính khi quyết định Lộ trình mới đổi');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts'), hv: any = await import('../students/trangThaiHv.ts'), ve: any = await import('../loTrinh/veLoTrinhCu.ts');
  const lenhSvc: any = await import('../classes/lenhChuyen.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, NOW = new Date().toISOString();
  const T2 = '2027-03-01', T6 = cong(T2, 4), KE = cong(T2, 7), HAI = cong(T2, 14), BA = cong(T2, 21), BON = cong(T2, 28);
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `d66a.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot66a', fullName: `Thử D66a ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const TVV = nguoi('consultant'), HEAD = nguoi('manager'), GDCN = nguoi('branch_director');
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = () => {
    seq += 1;
    const start = cong(T2, -70), l = intake.createClass(P.admin, { code: `MB D66-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher'), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler');
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    return { id: l, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (classId: number) => {
    seq += 1;
    const bd = cong(T2, -70), ten = `Học viên D66 ${seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-D66-${seq}`, ten, ten.toLowerCase(), MB, TVV, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy, ten };
  };
  type Em = ReturnType<typeof em>;
  const emThi = (l: number) => { const x = em(l); conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`).run(cong(T2, -3), x.cy); return x; };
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
  const Q = () => loadPrincipal(HEAD);
  const chon = (cy: number, body: any, p = Q()) => { const r = bt.chonBuocTiepCoHoanTac(p, cy, body); xoaNho(); return r; };
  const bo = (cy: number, motBuoc = false) => { const r = bt.boChonBuocTiep(Q(), cy, motBuoc); xoaNho(); return r; };
  const toi = (n: string) => vaoNgay(n, async () => { lenhSvc.quetLenhDenHan(n); xoaNho(); hv.chayHenQuayLai(n, 500); xoaNho(); });
  const docHet = (u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(new Date().toISOString(), u);
  /** Tin về HV (theo tên hoặc HV gắn tin) trong bảng. */
  const tin = (sid: number, u?: number) => all(`SELECT n.* FROM notifications n JOIN students s ON s.id = ? WHERE (instr(n.title, s.full_name) OR instr(COALESCE(n.body, ''), s.full_name) OR (n.entity_type = 'student' AND n.entity_id = s.id)
      OR EXISTS (SELECT 1 FROM json_each(COALESCE(n.hv, '[]')) h WHERE h.value = s.id)) ${u ? 'AND n.user_id = ?' : ''} ORDER BY n.id`, ...(u ? [sid, u] : [sid]));
  const LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const W = (n: string, h = T6) => d.tuanLich(n, h) as string;
  const sang = (x: Em, B: Lop, them = {}, p = Q()) => chon(x.cy, { ...LTM, lopMoiId: B.id, ...them }, p);
  const khung = (sid: number) => one(`SELECT t.id, t.progress AS p, t.stop_reason AS ly_do, t.due_date AS han FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.tuyen_loai = 'chuyen_lop' ORDER BY t.id DESC LIMIT 1`, sid);
  const vcCon = (sid: number) => one(`SELECT t.id, t.due_date AS han FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE 'GVCN nhận thông tin%' ORDER BY t.id DESC LIMIT 1`, sid);
  /** Tin nói tới một HV: cột `hv`, đối tượng của tin, tên trong tiêu đề hoặc trong thân. */
  const ve1 = (x: Em, o: { u?: number; dau?: string; chuaDoc?: boolean } = {}) => (all(`SELECT id, user_id, title, body, read_at, dedup_key AS k FROM notifications WHERE instr(title, ?1) OR instr(COALESCE(body, ''), ?1) OR (entity_type = 'student' AND entity_id = ?2) ORDER BY id`, x.ten, x.sid) as any[])
    .filter((r) => (o.u === undefined || r.user_id === o.u) && (!o.dau || (r.title as string).startsWith(o.dau)) && (!o.chuaDoc || !r.read_at));
  const chu = (ds: any[]) => JSON.stringify(ds.map((r) => [one('SELECT full_name AS n FROM users WHERE id = ?', r.user_id)?.n, r.title, r.body, r.k]));
  const khong = (ds: any[], ten: string) => assert(!ds.length, `${ten}: ${chu(ds)}`);
  const doc = (u: number) => { conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ?').run(NOW, u); };
  const mgmt: any = await import('../worklist/mgmttasks.ts'), tc: any = await import('../worklist/tuyenChinh.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;
  const DUNG = 'Dừng hẳn · Chuyển lớp';
  /** Đợt 71l: Huỷ hẹn = Hoàn tác, chỉ người đã đọc tin đầu có MỘT tin: "Đã huỷ quyết định chuyển lớp", hoặc "không chuyển tới lớp … nữa" nếu đã đọc "Sắp nhận". */
  const huyDi = (x: Em, o: { u?: number; chuaDoc?: boolean } = {}) => ve1(x, o).filter((r) => /^(Dừng hẳn · Chuyển lớp|Đã huỷ quyết định chuyển lớp) · | không chuyển tới lớp /.test(r.title));

  await checkAsync('66a-1 · Hẹn sang lớp khác, Huỷ hẹn, chọn lại: tin "đã dừng" chưa đọc được gỡ, tin đã đọc ở lại làm lịch sử', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      const ds = [A.gvcn, A.gvbm, B.gvcn, B.gvbm, TVV];
      sang(x, B); bo(x.cy); khong(huyDi(x), 'chưa ai đọc: không tin');
      sang(x, B); for (const u of ds) doc(u); bo(x.cy);
      for (const u of ds) bang(huyDi(x, { u }).length, 1, 'huỷ hẹn: mỗi người đã đọc một tin');
      doc(A.gvcn); sang(x, B);
      bang(khung(x.sid).p, 'not_started', 'việc chính mở lại');
      khong(huyDi(x, { chuaDoc: true }), 'tin huỷ còn sót');
      bang(huyDi(x, { u: A.gvcn }).length, 1, 'đã đọc thì giữ');
    });
  });
  await checkAsync('66a-2 · Hẹn rồi đổi thành Ngay bây giờ: HV chuyển thật nên không ai nhận "đã dừng, không bàn giao"; GV lớp cũ vẫn có tin Bàn giao, lớp mới có tin HV vào lớp', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); sang(x, B, { batDau: 'ngay' });
      khong(ve1(x, { dau: 'Dừng hẳn' }), 'tin dừng');
      const k = khung(x.sid); bang(k.p, 'stopped', 'việc chính'); assert(!/không bàn giao/.test(k.ly_do), k.ly_do);
      for (const u of [A.gvcn, A.gvbm]) bang(ve1(x, { u, dau: 'Việc mới · Bàn giao' }).length, 1, 'Bàn giao');
      for (const u of [B.gvcn, B.gvbm]) bang(ve1(x, { u }).map((r) => r.title), [`${x.ten} chuyển vào lớp ${B.ma}`], 'GV lớp mới');
    });
  });
  await checkAsync('66a-3 · Hai quyết định cùng ngày, cùng lớp nguồn: tin của HV nào chỉ tới người của HV đó; danh sách theo dõi khung vẫn đủ mọi lớp đích (N204 H1)', async () => {
    const X = lop(), Y = lop(), Z = lop(), x = emThi(X.id), y = emThi(X.id);
    const lopY = [Y.gvcn, Y.gvbm, Y.bpxl], lopZ = [Z.gvcn, Z.gvbm];
    await vaoNgay(T6, async () => {
      sang(x, Y); for (const u of lopY) doc(u); bo(x.cy);
      for (const u of [Y.gvcn, Y.gvbm]) bang(huyDi(x, { u }).length, 1, 'huỷ HV đầu: GV lớp Y có tin');
      sang(y, Z); for (const u of lopZ) doc(u); bo(y.cy);
      for (const u of lopY) khong(ve1(y, { u }), 'lớp Y nhận tin của HV sang Z');
      for (const u of lopZ) bang(huyDi(y, { u }).length, 1, 'GV lớp Z có tin huỷ');
      const td = tc.theoDoiViecChinh([one('SELECT * FROM tasks WHERE id = ?', khung(y.sid).id)]).get(khung(y.sid).id).map((v: any) => v.u);
      assert([Y.gvcn, Y.gvbm, ...lopZ].every((u) => td.includes(u)), 'danh sách theo dõi khung');
      /* cùng một HV: hẹn Y, huỷ, hẹn Z, huỷ → lớp Y không nhận lần hai. */
      const v = emThi(X.id);
      sang(v, Y); bo(v.cy); sang(v, Z); for (const u of lopZ) doc(u); bo(v.cy);
      for (const u of [Y.gvcn, Y.gvbm]) khong(huyDi(v, { u }), 'lớp Y nhận tin huỷ lần sang Z');
      for (const u of lopZ) bang(huyDi(v, { u }).length, 1, 'lớp Z có tin huỷ của HV đổi lớp');
    });
    /* khung còn mở vì HV khác: chuông của việc con không tới lớp đích của HV đã huỷ. */
    const X2 = lop(), a = emThi(X2.id), b = emThi(X2.id);
    await vaoNgay(T6, async () => {
      sang(a, Y); sang(b, Z); bo(a.cy);
      const ds = tc.nguoiViecChinh([khung(b.sid).id]).get(khung(b.sid).id).ds as any[], nhan = (u: number) => { const r = ds.find((q) => q.id === u); return r ? r.con !== 0 : null; };
      bang([Y.gvcn, Y.gvbm, ...lopZ, X2.gvcn].map(nhan), [false, false, true, true, true], 'ai nhận chuông của việc con (lớp Y vẫn có tên)');
    });
  });
  await checkAsync('66a-4 · Có hẹn, đã chạy, rồi Về lộ trình cũ: việc chính Dừng hẳn, tin của quyết định cũ không sống lại, mỗi người một tin "HV về lại lớp cũ"; Hoàn tác trả đúng như trước', async () => {
    const TIN_CU = /^(Sắp nhận|Việc mới · (Nhận thông tin|Bàn giao|GVCN)|Xong · Chuyển lớp|Dừng hẳn|Lộ trình mới)|không chuyển tới/;
    for (const ngay of [true, false]) for (const coCase of [false, true]) for (const daDoc of [false, true]) {
      const ten = `ngay ${ngay}, có Case ${coCase}, đã đọc ${daDoc}`, A = lop(), B = lop(), x = emThi(A.id), nguoiNhan = [A.gvcn, A.gvbm, A.bpxl, B.gvcn, B.gvbm, B.bpxl, TVV];
      await vaoNgay(T6, async () => { sang(x, B); if (daDoc) for (const u of [...nguoiNhan, HEAD, GDCN]) doc(u); if (ngay) sang(x, B, { batDau: 'ngay' }); });
      if (!ngay) await toi(BA);
      await vaoNgay(cong(BA, 2), async () => {
        if (coCase) conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, created_at, updated_at, dedup_key) VALUES (?, (SELECT id FROM learning_cycles WHERE student_id = ?1 AND status = 'active'),'speaking','speaking','Case mới','in_progress',?,?,?)`).run(x.sid, NOW, NOW, `66a:${x.sid}`);
        const chup = () => JSON.stringify([all('SELECT user_id, title, body, dedup_key, read_at FROM notifications WHERE hv = ? OR instr(title, ?) OR instr(COALESCE(body, \'\'), ?) ORDER BY user_id, dedup_key', JSON.stringify([x.sid]), x.ten, x.ten), khung(x.sid), vcCon(x.sid)]);
        const truoc = chup(), r = ve.veLoTrinhCu(Q(), x.cy, {}); xoaNho();
        khong(ve1(x).filter((t0) => TIN_CU.test(t0.title)), `${ten}: tin của quyết định cũ`);
        bang(khung(x.sid).p, 'stopped', `${ten}: việc chính`);
        for (const u of nguoiNhan) bang(ve1(x, { u, dau: 'HV về lại lớp cũ' }).length, 1, `${ten}: tin về`);
        ve.hoanTacVeLoTrinhCu(Q(), x.cy, r.dao); xoaNho();
        bang(JSON.parse(chup()), JSON.parse(truoc), `${ten}: Hoàn tác`);
      });
    }
  });
  await checkAsync('66a-5 · Về lộ trình cũ khi HV khác cùng lớp nguồn còn chờ sang lớp đó: tin Sắp nhận, tin gộp chỉ bớt HV đã về, việc chính vẫn mở cho HV kia', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id);
    await vaoNgay(T6, async () => { sang(x, B); sang(y, B, { batDau: BON }); });
    await toi(BA);
    await vaoNgay(cong(BA, 1), async () => {
      const chup = () => all(`SELECT user_id, title, body, dedup_key, hv FROM notifications WHERE user_id IN (?, ?, ?) ORDER BY user_id, dedup_key`, B.gvcn, B.bpxl, A.gvcn), truoc = chup();
      const r0 = ve.veLoTrinhCu(Q(), x.cy, {}); xoaNho();
      const sn = all(`SELECT title, body FROM notifications WHERE user_id = ? AND title LIKE 'Sắp nhận%'`, B.gvcn);
      bang(sn.length, 1, 'Sắp nhận'); assert(sn[0].title.startsWith('Sắp nhận 1 HV') && sn[0].body.includes(y.ten) && !sn[0].body.includes(x.ten), JSON.stringify(sn));
      for (const u of [B.bpxl, A.gvcn]) {
        khong(ve1(x, { u }).filter((r) => !r.title.startsWith('HV về lại')), 'tin việc của HV đã về');
        assert(ve1(y, { u }).length > 0, 'tin việc của HV còn chờ');
      }
      bang([khung(y.sid).p, ve1(y, { dau: 'Xong' }).length], ['not_started', 0], 'việc chính của HV còn chờ');
      ve.hoanTacVeLoTrinhCu(Q(), x.cy, r0.dao); xoaNho(); bang(chup(), truoc, 'Hoàn tác: tin gộp đủ HV như trước');
    });
  });
  await checkAsync('66a-7 · Đổi tuần hẹn: việc chính theo hạn mới như việc con, hạn sửa tay thì giữ; tin chưa đọc của BPXL ghi tuần mới, kể cả tin gộp nhiều HV', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); const h1 = khung(x.sid).han;
      sang(x, B, { batDau: BON, sua: true });
      bang([h1, khung(x.sid).han], [cong(BA, -1), cong(BON, -1)], 'hạn việc chính');
      bang(khung(x.sid).han, vcCon(x.sid).han, 'bằng việc con');
      const t1 = ve1(x, { u: B.bpxl, dau: 'Việc mới · Nhận thông tin' }); bang(t1.length, 1, 'tin BPXL');
      assert(t1[0].body.includes(W(BON)) && !t1[0].body.includes(W(BA)) && !t1[0].read_at, t1[0].body);
      doc(B.bpxl); mgmt.editMgmtTask(Q(), khung(x.sid).id, { due: cong(T2, 10) }); xoaNho();
      sang(x, B, { sua: true });
      bang(khung(x.sid).han, cong(T2, 10), 'hạn sửa tay');
      assert(ve1(x, { u: B.bpxl, dau: 'Việc mới · Nhận thông tin' })[0].body.includes(W(BON)), 'tin đã đọc giữ nguyên');
    });
    const C = lop(), D = lop(), y = emThi(C.id), z = emThi(C.id);
    await vaoNgay(T6, async () => {
      sang(y, D); sang(z, D); sang(y, D, { batDau: BON, sua: true });
      const [g] = all(`SELECT body FROM notifications WHERE user_id = ? AND kind = 'cl_luot'`, D.bpxl), dong = JSON.parse(g.body).ds as any[], cua = (e: Em) => Object.values(dong.find((q) => q.sid === e.sid).tin).join();
      assert(cua(y).includes(W(BON)) && cua(z).includes(W(BA)), g.body);
    });
  });
  const dungChinh = (id: number, b: any, u = HEAD) => { xoaNho(); voiXacNhan(() => mgmt.updateMgmtTask(loadPrincipal(u), id, b)); xoaNho(); };
  await checkAsync('66a-8 · Dừng việc chính kèm Huỷ luôn việc chuyển, rồi Mở lại hoặc Hoàn tác: tin "đã dừng" chưa đọc được gỡ, ai đã đọc thì biết việc mở lại; Hoàn tác lần Mở lại thì báo dừng lại đúng một tin', async () => {
    for (const nhanh of [true, false]) {
      const A = lop(), B = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => {
        sang(x, B); const k = khung(x.sid).id;
        dungChinh(k, { progress: 'stopped', reason: 'Đổi ý', huyChuyen: true });
        const coTin = [...new Set(ve1(x, { dau: 'Dừng hẳn' }).map((r) => r.user_id as number))];
        assert([A.gvcn, A.gvbm, B.gvcn, B.gvbm, B.bpxl, TVV].every((u) => coTin.includes(u)), chu(ve1(x, { dau: 'Dừng hẳn' })));
        doc(A.gvbm); doc(B.gvbm);
        dungChinh(k, { progress: 'not_started', nhanh });
        khong(ve1(x, { dau: 'Dừng hẳn', chuaDoc: true }), `nhanh ${nhanh}: tin dừng còn sót`);
        if (nhanh) return;
        const lai = ve1(x).filter((r) => /đã mở lại/.test(r.title));
        bang(lai.map((r) => r.user_id).filter((u) => u !== Q().userId).sort(), [A.gvbm, B.gvbm].sort(), `ai nhận tin mở lại: ${chu(lai)}`);
        dungChinh(k, { progress: 'stopped', reason: 'Đổi ý', nhanh: true });
        for (const u of [A.gvcn, B.gvcn, TVV, A.gvbm]) bang(ve1(x, { u, dau: 'Dừng hẳn' }).filter((r) => r.title.includes(' · Chuyển lớp · ')).length, 1, 'Hoàn tác Mở lại: mỗi người một tin dừng');
        khong(ve1(x).filter((r) => /đã mở lại/.test(r.title)), 'Hoàn tác Mở lại: tin mở lại');
      });
    }
  });
  await checkAsync('66a-9 · BPXL từng giữ việc con nhận tin "đã dừng" thì mở được việc chính để đọc, không ghi được; BPXL khác thì không', async () => {
    for (const huyChuyen of [true, false]) {
      const A = lop(), B = lop(), C = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => {
        sang(x, B); const k = khung(x.sid).id;
        dungChinh(k, { progress: 'stopped', reason: 'Đổi ý', huyChuyen });
        bang(ve1(x, { u: B.bpxl, dau: DUNG }).length, 1, 'BPXL có tin');
        const v = mgmt.mgmtTaskDetail(loadPrincipal(B.bpxl), k); xoaNho();
        bang([v.progress ?? v.task?.progress, mgmt.mucXemViec(loadPrincipal(B.bpxl), k)], ['stopped', 'tuyen'], 'mở để đọc');
        bang(mgmt.mucXemViec(loadPrincipal(C.bpxl), k), false, 'BPXL khác');
      });
    }
  });
}
