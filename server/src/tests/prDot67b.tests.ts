/**
 * PHÉP KIỂM ĐỢT 67b: BPXL có tin khi HV sang lớp khác ngay (N563) · Head có tin khi xoá tài khoản làm lớp thiếu GV (N565) · GVCN lớp mới giữ việc "Nhận thông tin"
 * đọc được tiến trình chuyển lớp, chỉ đọc (N566) · tên lớp ở đầu khung việc đó, tin Trao đổi với PH theo tuần mới.
 */
export async function runPrDot67bTests(t: any) {
  const batAdmin = (await import('./tatAdminMau.ts')).tatAdminMau(t.conn);   // Đợt 70: Admin thử ở prDot70
  try { await than(t); } finally { batAdmin(); }
}
async function than(t: any) {
  const { checkAsync, assert, conn, P } = t;
  console.log('\nĐợt 67b · Tin khi chuyển ngay, khi lớp thiếu GV; quyền xem tiến trình chuyển lớp');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts'), hv: any = await import('../students/trangThaiHv.ts'), ve: any = await import('../loTrinh/veLoTrinhCu.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts'), htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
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
    return accounts.createAccount(P.admin, { email: `d67b.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot67b', fullName: `Thử D67b ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const TVV = nguoi('consultant'), HEAD = nguoi('manager');
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = () => {
    seq += 1;
    const start = cong(T2, -70), l = intake.createClass(P.admin, { code: `MB D67-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher'), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler');
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    return { id: l, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (classId: number) => {
    seq += 1;
    const bd = cong(T2, -70), ten = `Học viên D67 ${seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-D67-${seq}`, ten, ten.toLowerCase(), MB, TVV, NOW).lastInsertRowid);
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
  const toi = (n: string) => vaoNgay(n, async () => { lenhSvc.quetLenhDenHan(n); xoaNho(); hv.chayHenQuayLai(n, 500); xoaNho(); });
  const LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const W = (n: string, h = T6) => d.tuanLich(n, h) as string;
  const sang = (x: Em, B: Lop, them = {}, p = Q()) => chon(x.cy, { ...LTM, lopMoiId: B.id, ...them }, p);
  const vcCon = (sid: number) => one(`SELECT t.id, t.due_date AS han FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE 'GVCN nhận thông tin%' ORDER BY t.id DESC LIMIT 1`, sid);
  /** Tin nói tới một HV: cột `hv`, đối tượng của tin, tên trong tiêu đề hoặc trong thân. */
  const ve1 = (x: Em, o: { u?: number; dau?: string; chuaDoc?: boolean } = {}) => (all(`SELECT id, user_id, title, body, read_at, dedup_key AS k FROM notifications WHERE instr(title, ?1) OR instr(COALESCE(body, ''), ?1) OR (entity_type = 'student' AND entity_id = ?2) ORDER BY id`, x.ten, x.sid) as any[])
    .filter((r) => (o.u === undefined || r.user_id === o.u) && (!o.dau || (r.title as string).startsWith(o.dau)) && (!o.chuaDoc || !r.read_at));
  const chu = (ds: any[]) => JSON.stringify(ds.map((r) => [one('SELECT full_name AS n FROM users WHERE id = ?', r.user_id)?.n, r.title, r.body, r.k]));
  const khong = (ds: any[], ten: string) => assert(!ds.length, `${ten}: ${chu(ds)}`);
  const doc = (u: number) => { conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ?').run(NOW, u); };
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;

  const NT = 'Nhận thông tin · Chuyển lớp';
  const NGAY_T6 = `${T6.slice(8, 10)}/${T6.slice(5, 7)}/${T6.slice(2, 4)}`;   // Đợt 87: tin ghi ngày chuyển, không ghi "Ngay hôm nay" (hôm sau đọc sai)
  const ten = (u: number) => one('SELECT full_name AS n FROM users WHERE id = ?', u).n as string;
  /** Tin chuyển ngay của BPXL về một HV. */
  const ngayTin = (x: Em, u?: number) => ve1(x, { u }).filter((r) => (r.k as string).startsWith('cl-ngay:') || r.body?.includes('"cl-ngay:'));
  const soViecNt = () => one('SELECT COUNT(*) AS n FROM viec_nhan_tin').n as number;
  const cuon = async (fn: () => void) => { conn.exec('SAVEPOINT x67'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK TO x67'); conn.exec('RELEASE x67'); xoaNho(); } };
  /** Panel Chuyển lớp: một HV, `luot` = mã lượt khi chọn nhiều HV. */
  const chuyen = (goi: Goi, x: Em, B: Lop, tuan: string, them = {}) => goi(HEAD, `/students/${x.sid}/transfer`, { toClassId: B.id, tuan, reason: 'Thử', lyDo: 'Khác', ...them });

  // ------------------------------------------------------------------ N563
  await checkAsync('67b-1 · Lộ trình mới, Học tiếp, Chuyển lớp làm ngay: BPXL lớp mới có đúng một tin, không có việc mới; bấm tin mở hồ sơ HV; Hoàn tác gỡ tin', async () => {
    for (const kieu of ['lo_trinh_moi', 'hoc_tiep', 'chuyen_lop']) for (const giao of [true, false]) {
      const A = lop(), B = lop(), x = emThi(A.id), y = em(A.id), nhan = `${kieu}, giao việc ${giao}`;
      await vaoNgay(T6, async (goi) => {
        const n0 = soViecNt(), e = kieu === 'chuyen_lop' ? y : x;
        const r = kieu === 'chuyen_lop' ? await chuyen(goi, y, B, T6, { banGiao: giao }) : sang(x, B, { ...(kieu === 'hoc_tiep' ? { chon: 'hoc_tiep', route: undefined, mucTieu: undefined, thiTiep: undefined, monDangKy: undefined } : {}), batDau: 'ngay', taoViec: giao });
        bang(one(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, e.sid).c, B.id, `${nhan}: HV đã sang`);
        bang(ngayTin(e, B.bpxl).map((t0) => [t0.user_id, t0.title, t0.body]), [[B.bpxl, `Chuyển lớp · ${e.ten} · ${A.ma} → ${B.ma}`, `${A.ma} → ${B.ma} · ${NGAY_T6}`]], nhan);
        const t1 = one('SELECT duong, cua_ban, loai FROM notifications WHERE id = ?', ngayTin(e)[0].id);
        /* N570 ③: có việc chính thì tin mở việc chính. */
        const vc = one(`SELECT t.id FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.tuyen_loai IS NOT NULL ORDER BY t.id DESC`, e.sid);
        bang([t1.duong, t1.cua_ban], [vc ? `/cong-viec?theo-doi=van_hanh:${vc.id}` : `/hoc-vien/${e.sid}`, 0], `${nhan}: đường mở`);
        await goi(B.bpxl, `/students/${e.sid}`);
        bang(ve1(e, { u: B.bpxl }).length, 1, `${nhan}: BPXL một tin`);
        bang(soViecNt(), n0, `${nhan}: không sinh việc`);
        if (kieu === 'chuyen_lop') htcn.hoanTacChuyenNgay(Q(), e.sid, r.dao); else bt.hoanTacHocTiepDoiLop(Q(), e.cy, r.dao);
        xoaNho(); khong(ngayTin(e), `${nhan}: sau Hoàn tác`);
      });
    }
  });
  // ------------------------------------------------------------------ N613 (Đợt 87 · B4)
  await checkAsync('87-B4a · làm ngay: TVV của HV có đúng một tin để biết, mở hồ sơ HV, không việc; Lộ trình mới, Học tiếp đã có tin riêng thì không tin thứ hai; Hoàn tác thì gỡ', async () => {
    for (const kieu of ['chuyen_lop', 'lo_trinh_moi', 'hoc_tiep']) {
      const A = lop(), B = lop(), e = kieu === 'chuyen_lop' ? em(A.id) : emThi(A.id);
      await vaoNgay(T6, async (goi) => {
        const ph = one('SELECT COUNT(*) AS n FROM viec_bao_ph').n;
        const r = kieu === 'chuyen_lop' ? await chuyen(goi, e, B, T6) : sang(e, B, { ...(kieu === 'hoc_tiep' ? { chon: 'hoc_tiep', route: undefined, mucTieu: undefined, thiTiep: undefined, monDangKy: undefined } : {}), batDau: 'ngay' });
        const tin = ve1(e, { u: TVV }); bang([tin.length, one('SELECT COUNT(*) AS n FROM viec_bao_ph').n], [1, ph], `${kieu}: ${chu(tin)}`);
        if (kieu !== 'chuyen_lop') return bang(ngayTin(e, TVV), [], kieu);
        bang([tin[0].title, tin[0].body, one('SELECT cua_ban AS c FROM notifications WHERE id = ?', tin[0].id).c], [`Chuyển lớp · ${e.ten} · ${A.ma} → ${B.ma}`, `${A.ma} → ${B.ma} · ${NGAY_T6}`, 0], 'chữ tin');
        await goi(TVV, `/students/${e.sid}`);
        htcn.hoanTacChuyenNgay(Q(), e.sid, r.dao); xoaNho(); bang(ve1(e, { u: TVV }), [], 'sau Hoàn tác');
      });
    }
  });
  await checkAsync('87-B4b · nhiều HV cùng lớp đến: một lượt thì TVV một tin, bấm từng HV thì mỗi lần một tin (N629); TVV tự bấm thì không có tin; PH đang tin lớp khác thì TVV chỉ có tin việc báo lại', async () => {
    for (const luot of ['luot-d87-b4', undefined]) {
      const A = lop(), B = lop(), ds = [em(A.id), em(A.id), em(A.id)];
      await vaoNgay(T6, async (goi) => {
        for (const x of ds) await chuyen(goi, x, B, T6, luot ? { luot } : {});
        const cua = all('SELECT title, body FROM notifications WHERE user_id = ? AND instr(body, ?)', TVV, B.ma); bang(cua.map((x) => x.title), luot ? ['Chuyển lớp · 3 HV'] : ds.map((x) => `Chuyển lớp · ${x.ten} · ${A.ma} → ${B.ma}`), `lượt ${luot}`);
      });
    }
    const A = lop(), B = lop(), C = lop(), x = em(A.id), y = em(A.id);
    await vaoNgay(T6, async (goi) => {
      await goi(TVV, `/students/${x.sid}/transfer`, { toClassId: B.id, tuan: T6, reason: 'Thử', lyDo: 'Khác' }); bang(ve1(x, { u: TVV }), [], 'tự bấm');
      await chuyen(goi, y, B, BA); (await import('../yThuc/baoPhTvv.ts') as any).ghiKetQuaBaoPh(loadPrincipal(TVV), { viecIds: all(`SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, y.sid).map((v) => v.id), ketQua: 'da_bao', ngay: T6, ghiChu: 'PH đồng ý' }); xoaNho();
      const truoc = ve1(y, { u: TVV }).map((t0) => t0.id); await chuyen(goi, y, C, T6);
      bang(ve1(y, { u: TVV }).filter((t0) => !truoc.includes(t0.id)).map((t0) => (t0.k as string).split(':')[0]), ['bao-ph-moi'], `báo lại: ${chu(ve1(y, { u: TVV }))}`);
    });
  });
  await checkAsync('67b-2 · Người nhận tin = người mà lần chuyển hẹn tuần sẽ giao "Nhận thông tin": người nhận lớp, người đang giữ việc mở của lớp đó, BPXL ít việc nhất', async () => {
    for (const ca of ['nhận lớp', 'chưa ai nhận lớp', 'việc đang mở do người khác giữ']) {
      const A = lop(), B = lop(), C = lop(), x = emThi(A.id), y = emThi(C.id), khac = nguoi('scheduler');
      await vaoNgay(T6, async () => {
        if (ca !== 'nhận lớp') { conn.prepare('DELETE FROM lop_xep_lich WHERE class_id = ?').run(B.id); xoaNho(); }
        if (ca.startsWith('việc')) { sang(y, B); conn.prepare(`UPDATE viec_nhan_tin SET phu_trach_id = ? WHERE class_id = ? AND trang_thai = 'mo'`).run(khac, B.id); xoaNho(); }
        let giu: number[] = [];
        await cuon(() => { sang(x, B); giu = all(`SELECT DISTINCT COALESCE(v.phu_trach_id, v.nguoi_luat) AS u FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id = ? AND v.trang_thai = 'mo'`, x.sid).map((r) => r.u); });
        bang(giu.length, 1, `${ca}: dựng`);
        const xem = bt.xemTruocLoTrinhMoi(Q(), x.cy, { route: 'LT2', lopMoiId: B.id, batDau: 'ngay' }).tinNgay; xoaNho();
        sang(x, B, { batDau: 'ngay' });
        bang(ngayTin(x).map((r) => r.user_id), giu, ca); bang(xem, ten(giu[0]), `${ca}: hộp báo trước`);
      });
    }
  });
  await checkAsync('67b-3 · Đang hẹn rồi đổi thành ngay: BPXL đang giữ việc còn đúng một tin về HV; đã xác nhận thì chỉ có tin Cập nhật; đổi sang lớp thứ ba thì BPXL lớp đó có tin', async () => {
    for (const ca of ['mở', 'đã xong', 'lớp thứ ba']) {
      const A = lop(), B = lop(), C = lop(), x = emThi(A.id), den = ca === 'lớp thứ ba' ? C : B;
      await vaoNgay(T6, async () => {
        sang(x, B);
        if (ca === 'đã xong') { conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ?, xong_boi = ? WHERE class_id = ?`).run(NOW, B.bpxl, B.id); xoaNho(); }
        sang(x, den, { batDau: 'ngay' });
        const ds = ve1(x, { u: den.bpxl });
        if (ca === 'đã xong') { khong(ngayTin(x), ca); bang(ds.filter((r) => /^Cập nhật · /.test(r.title)).length, 1, `${ca}: ${chu(ds)}`); } else bang(ds.map((r) => (r.k as string).split(':')[0]), ['cl-ngay'], `${ca}: ${chu(ds)}`);
      });
    }
  });
  await checkAsync('67b-4 · Nhiều HV sang cùng lớp: một lượt gom một tin, bấm từng HV thì mỗi lần một tin dù tin trước chưa đọc (N629); Hoàn tác một HV chỉ bớt HV đó', async () => {
    for (const luot of ['luot-d67b-1', undefined]) {
      const A = lop(), B = lop(), ds = [em(A.id), em(A.id), em(A.id)];
      await vaoNgay(T6, async (goi) => {
        const r: any[] = []; for (const x of ds) r.push(await chuyen(goi, x, B, T6, luot ? { luot } : {}));
        const cua = all('SELECT title, body, cua_ban, duong FROM notifications WHERE user_id = ?', B.bpxl);
        if (!luot) {
          const t3 = ds.map((x) => `Chuyển lớp · ${x.ten} · ${A.ma} → ${B.ma}`);
          bang(cua.map((t0) => t0.title), t3, 'từng lần');
          htcn.hoanTacChuyenNgay(Q(), ds[1].sid, r[1].dao); xoaNho();
          bang(all('SELECT title FROM notifications WHERE user_id = ? ORDER BY id', B.bpxl).map((t0) => t0.title), [t3[0], t3[2]], 'Hoàn tác một lần: chỉ tin của lần đó mất');
          return;
        }
        bang(cua.map((t0) => [t0.title, t0.cua_ban, t0.duong]), [['Chuyển lớp · 3 HV', 0, `/hoc-vien/lop/${B.id}`]], `lượt ${luot}: ${JSON.stringify(cua)}`);
        const dong = JSON.parse(cua[0].body).ds as any[];
        bang(dong.map((q) => Object.values(q.tin)), ds.map(() => [`${A.ma} → ${B.ma} · ${NGAY_T6}`]), 'chữ từng HV');
        htcn.hoanTacChuyenNgay(Q(), ds[1].sid, r[1].dao); xoaNho();
        const [con] = all('SELECT title, body FROM notifications WHERE user_id = ?', B.bpxl);
        bang([con.title, JSON.parse(con.body).ds.map((q: any) => q.sid)], ['Chuyển lớp · 2 HV', [ds[0].sid, ds[2].sid]], 'sau Hoàn tác một HV');
      });
    }
  });
  await checkAsync('67b-5 · Không tin thừa: hẹn tới tuần thì BPXL không có tin lần hai; người bấm, người đã có tin "chuyển vào lớp" không có thêm; Về lộ trình cũ gỡ tin, Hoàn tác trả lại', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id), z = emThi(A.id);
    await vaoNgay(T6, async () => { sang(x, B); });
    await toi(BA); khong(ngayTin(x), 'hẹn tới tuần');
    await vaoNgay(T6, async () => {
      cho(B.bpxl, B.id, 0, 'listening'); xoaNho();
      const xem = bt.xemTruocLoTrinhMoi(Q(), y.cy, { route: 'LT2', lopMoiId: B.id, batDau: 'ngay' }).tinNgay; xoaNho();
      sang(y, B, { batDau: 'ngay' }); khong(ngayTin(y), 'BPXL cũng là GV lớp mới'); bang(xem, null, 'hộp không ghi');
      conn.prepare(`DELETE FROM teacher_assignments WHERE user_id = ?`).run(B.bpxl); xoaNho();
      const r = sang(z, B, { batDau: 'ngay' }); assert(r && ngayTin(z).length === 1, 'dựng');
      const truoc = chu(ngayTin(z)), v = ve.veLoTrinhCu(Q(), z.cy, {}); xoaNho();
      khong(ngayTin(z), 'Về lộ trình cũ'); bang(ve1(z, { u: B.bpxl, dau: 'HV về lại' }).length, 1, 'tin về');
      ve.hoanTacVeLoTrinhCu(Q(), z.cy, v.dao); xoaNho(); bang(chu(ngayTin(z)), truoc, 'Hoàn tác về');
    });
  });
  await checkAsync('67b-6 · Hộp báo trước: làm ngay ghi tên BPXL nhận tin, số việc không đổi; hẹn tuần thì BPXL đứng ở dòng việc, không có dòng tin', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = em(A.id);
    await vaoNgay(T6, async (goi) => {
      const ngay = await goi(HEAD, `/cycles/${x.cy}/lo-trinh-moi/xem-truoc?route=LT2&lopMoiId=${B.id}&batDau=ngay`), hen = await goi(HEAD, `/cycles/${x.cy}/lo-trinh-moi/xem-truoc?route=LT2&lopMoiId=${B.id}&batDau=${BA}`);
      bang([ngay.tinNgay, hen.tinNgay], [ten(B.bpxl), null], 'Lộ trình mới');
      assert(!ngay.viec.some((v: any) => v.viec === NT) && hen.viec.some((v: any) => v.viec === NT && v.nguoi.includes(ten(B.bpxl))), JSON.stringify([ngay.viec, hen.viec]));
      const ht = await goi(HEAD, `/students/${x.sid}/hoc-lai/lop-dich?hocTiep=1`);
      bang(ht.lop.find((l: any) => l.id === B.id).tinNgay, ten(B.bpxl), 'Học tiếp, theo lớp chọn');
      const cl = await goi(HEAD, `/students/${y.sid}/chuyen-lop?toClassId=${B.id}`);
      bang(cl.seGiao.tinNgay, ten(B.bpxl), 'Chuyển lớp');
      bang(lpb.seGiaoChuyenLop(y.sid, { id: A.id, ft: true, vao: '2026-12-01' }, { id: B.id, branch_id: MB }, { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: T6, boi: B.bpxl }).tinNgay, null, 'chính BPXL bấm');
    });
  });
  await checkAsync('67b-7 · Hộp Chốt ở Cuối khoá: HV chuyển ngay thì ghi BPXL của lớp đó', async () => {
    const n = { banGiao: { vai: 'GVCN', nguoi: ['A'], mon: {} }, hv: { 1: { vao: '2026-01-05', mon: [], vai: 'TVV', nguoi: 'T', hanChon: null }, 2: { vao: '2026-01-05', mon: [], vai: 'TVV', nguoi: 'T', hanChon: null } }, leadTvv: [], xepLich: ['Xếp 1', 'Xếp 2'], tinNgay: 'Xếp 1' };
    const co = { id: 5, nhanTin: { nguoi: 'Lớp 5', hanChon: null, monCungGv: [], tinNgay: 'Lớp 5' } }, chua = { id: 6, nhanTin: { nguoi: null, hanChon: null, monCungGv: [], tinNgay: null } };
    bang(d.tinChotLop(n, [{ sid: 1, huong: 'len_lop', tuan: T6, lop: co }, { sid: 2, huong: 'len_lop', tuan: T6, lop: chua }], T6), ['Lớp 5', 'Xếp 1'], 'hai lớp');
    bang(d.tinChotLop(n, [{ sid: 1, huong: 'len_lop', tuan: BA, lop: co }, { sid: 2, huong: 'bao_luu', tuan: T6, lop: null }], T6), [], 'hẹn tuần, tạm dừng');
  });

  // ------------------------------------------------------------------ N565
  const xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const tinThieu = (u?: number) => all(`SELECT * FROM notifications WHERE kind = 'nghi_chua_nguoi' ${u ? 'AND user_id = ?' : ''} ORDER BY id`, ...(u ? [u] : []));
  const xoaTk = (u: number, p = P.admin, o?: object) => { xoaNho(); voiXacNhan(() => xoa.xoaTaiKhoan(p, u, o)); xoaNho(); };
  const { headCua }: any = await import('../worklist/nguoiNhan.ts');
  const thu = async (fn: () => void) => cuon(() => { conn.prepare(`DELETE FROM notifications WHERE kind = 'nghi_chua_nguoi'`).run(); fn(); });
  await checkAsync('67b-8 · Xoá GV không còn việc nào: Head của lớp vẫn có một tin ghi lớp nào thiếu GVCN, GV môn nào và tên GV; bấm tin mở lớp; Khôi phục gỡ tin chưa đọc', async () => {
    await thu(() => {
      const u = nguoi('teacher'), A = lop(), h = headCua(MB) as number;
      conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ?').run(A.id); cho(u, A.id, 1, null); cho(u, A.id, 0, 'reading');
      xoaTk(u);
      const ds = tinThieu(); bang(ds.map((r) => [r.user_id, r.title, r.body, r.duong, r.cua_ban]), [[h, `Lớp ${A.ma} thiếu GV`, `Tài khoản ${ten(u).replace(' (đã xoá)', '')} đã xoá · ${A.ma} thiếu GVCN, GV Reading`, `/hoc-vien/lop/${A.id}`, 1]], 'tin');
      xoaNho(); xoa.khoiPhucTaiKhoan(P.admin, u); xoaNho(); bang(tinThieu().length, 0, 'Khôi phục');
    });
  });
  await checkAsync('67b-9 · Còn việc chưa có người nữa thì vẫn một tin, ghi cả hai; ô vẫn còn GV khác giữ, lớp đã kết thúc, phân công đã hết hạn thì không tính là thiếu', async () => {
    await thu(() => {
      const u = nguoi('teacher'), v = nguoi('teacher'), [A, B, C, D] = [lop(), lop(), lop(), lop()], h = headCua(MB) as number;
      for (const x of [A, B, C, D]) conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ?').run(x.id);
      cho(u, A.id, 1, null); cho(u, B.id, 0, 'listening'); cho(v, B.id, 0, 'listening'); cho(u, C.id, 1, null); cho(u, D.id, 0, 'speaking');
      conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(C.id);
      mgmt.createMgmtTask(loadPrincipal(h), { title: 'Thử D67b việc tay', branchId: MB, assigneeUserId: u, due: cong(T2, 30) });
      xoaTk(u, P.admin, { theoLop: true });   // Đợt 76b: không chọn theo lớp thì việc về Head
      const [t1, ...khac] = tinThieu(h); bang(khac.length, 0, 'một tin');
      assert(/^2 lớp thiếu GV · \d+ việc chưa có người$/.test(t1.title), t1.title);
      assert(/đã xoá, để lại 1 việc · /.test(t1.body) && t1.body.includes(`${A.ma} thiếu GVCN`) && t1.body.includes(`${D.ma} thiếu GV Speaking`) && !t1.body.includes(B.ma) && !t1.body.includes(C.ma), t1.body);
      assert(t1.duong.includes('loc=chua-nguoi'), t1.duong);
    });
  });
  await checkAsync('67b-10 · GV dạy hai chi nhánh: mỗi Head chỉ có tin về lớp chi nhánh mình; Head tự xoá thì không tự báo; GV không đứng lớp nào thì không có tin', async () => {
    await thu(() => {
      const cn2 = one(`SELECT id FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).id as number, u = nguoi('teacher'), A = lop(), B = lop(), h1 = headCua(MB) as number;
      const h2 = accounts.createAccount(P.admin, { email: `d67b.h2${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot67b', fullName: 'Thử D67b Head hai', roles: [{ role: 'manager', branches: [one('SELECT code FROM branches WHERE id = ?', cn2).code] }] }).userId as number;
      conn.prepare('UPDATE classes SET branch_id = ? WHERE id = ?').run(cn2, B.id); xoaNho();
      for (const x of [A, B]) { conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ?').run(x.id); cho(u, x.id, 1, null); }
      const hai = headCua(cn2) as number; assert(hai !== h1 && !!h2, 'dựng: hai Head');
      xoaTk(u);
      const cua = (h: number) => tinThieu(h).map((r) => r.body as string);
      bang([cua(h1).length, cua(hai).length], [1, 1], 'mỗi Head một tin');
      assert(cua(h1)[0].includes(A.ma) && !cua(h1)[0].includes(B.ma) && cua(hai)[0].includes(B.ma) && !cua(hai)[0].includes(A.ma), JSON.stringify([cua(h1), cua(hai)]));
      conn.prepare(`DELETE FROM notifications WHERE kind = 'nghi_chua_nguoi'`).run();
      xoaTk(nguoi('teacher')); bang(tinThieu().length, 0, 'không đứng lớp nào');
      const w = nguoi('teacher'); cho(w, A.id, 1, null); conn.prepare(`UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE key = 'system_admin'), branch_id = NULL WHERE user_id = ?`).run(h1); xoaNho();
      const lam = headCua(MB) as number; xoaTk(w, { ...P.admin, userId: lam }); bang(tinThieu(lam).length, 0, 'người bấm');
    });
  });

  // ------------------------------------------------------------------ N566 + tên lớp ở khung việc
  await checkAsync('67b-11 · GVCN lớp mới giữ việc "Nhận thông tin" đọc được tiến trình chuyển lớp: tên bước, người, hạn, trạng thái, không nội dung; người khác và mọi đường ghi, đường xem việc của bước vẫn bị chặn', async () => {
    const A = lop(), B = lop(), C = lop(), D = lop(), x = emThi(A.id), y = emThi(C.id), cnKhac = one(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).code as string,
      TVV2 = accounts.createAccount(P.admin, { email: `d67b.tvv2${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot67b', fullName: 'Thử D67b TVV hai', roles: [{ role: 'consultant', branches: [cnKhac] }] }).userId as number;
    await vaoNgay(T6, async (goi) => {
      sang(x, B); sang(y, D);
      const lenh = (e: Em) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, e.sid).id as number, url = `/tuyen/chuyen_lop_lo/${lenh(x)}`;
      const ma = async (u: number, duong: string, body?: unknown, m?: string) => { try { await goi(u, duong, body, m); return 200; } catch (e: any) { return Number(/→ (\d+)/.exec(e.message)?.[1]); } };
      const r = await goi(B.gvcn, url), that = await goi(HEAD, url);
      const cot = (t0: any) => t0.buoc.filter((b: any) => !b.khoa.startsWith('vc:')).map((b: any) => [b.khoa, b.trangThai, b.nguoi, b.han]);
      bang(cot(r), cot(that), 'cùng bước, người, hạn, trạng thái như Head thấy'); assert(r.buoc.length >= 3, 'có bước');
      for (const b of r.buoc) bang([b.noiDung ?? null, b.chiTiet, b.viec, b.them ?? null, b.coNoiDung], [null, null, null, null, false], `bước ${b.khoa}`);
      assert(!r.nguoiIds && !JSON.stringify(r).includes(y.ten), 'không trả thêm');
      bang(await ma(B.gvbm, url), 200, 'GV bộ môn lớp mới (N600)');
      for (const [ai, u] of [['GVCN lớp khác', D.gvcn], ['GV bộ môn lớp khác', D.gvbm], ['TVV chi nhánh khác', TVV2]] as [string, number][]) bang(await ma(u, url), 404, ai);
      const b0 = that.buoc.find((b: any) => b.viec && b.viec.loai !== 'mgmt'), k = `${url}/viec/${b0.viec.loai}/${b0.viec.id}`;
      for (const u of [B.gvcn, B.gvbm]) bang([await ma(u, k), await ma(u, `${url}/theo-doi`, {}), await ma(u, `${url}/theo-doi`, undefined, 'DELETE')], [404, 404, 404], 'nội dung bước, theo dõi, bỏ theo dõi');
      bang(await ma(D.gvcn, `/tuyen/chuyen_lop_lo/${lenh(y)}`), 200, 'người giữ việc của lần chuyển kia đọc lần của mình');
      const v = vcCon(x.sid).id;
      conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(B.gvbm, v); xoaNho();
      bang([await ma(B.gvcn, url), await ma(B.gvbm, url)], [200, 200], 'giao việc cho người khác thì người đó xem được; GVCN lớp mới vẫn xem được vì đang phụ trách lớp đến (N596 ⑰)');
      conn.prepare(`UPDATE tasks SET assignee_user_id = ? WHERE id = ?`).run(B.gvcn, v);
      conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(B.gvcn); xoaNho();
      bang(await ma(B.gvcn, url), 404, 'hết vai');
    });
  });
  await checkAsync('67b-12 · Đầu khung việc "GVCN nhận thông tin" ghi lớp của việc, không ghi lớp cũ; việc giao tay vẫn ghi lớp HV đang học', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B);
      const lopO = (id: number, u: number) => { xoaNho(); const r = mgmt.mgmtTaskDetail(loadPrincipal(u), id); xoaNho(); return r.hocVien.map((h: any) => h.lop); };
      bang(lopO(vcCon(x.sid).id, B.gvcn), [B.ma], 'việc của GVCN lớp mới');
      const tay = mgmt.createMgmtTask(Q(), { title: 'Thử D67b tay', branchId: MB, assigneeUserId: B.gvcn, studentIds: [x.sid], due: cong(T2, 10) }).id;
      bang(lopO(tay, B.gvcn), [A.ma], 'việc giao tay');
    });
  });

  // ------------------------------------------------------------------ tin Trao đổi với PH theo tuần mới
  await checkAsync('67b-13 · Đổi tuần chuyển: tin "Trao đổi với PH" chưa đọc của TVV ghi tuần mới, hạn mới, kể cả dòng trong tin một lượt; tin đã đọc giữ nguyên', async () => {
    const tinPh = (x: Em) => ve1(x, { u: TVV }).filter((r) => (r.k as string).startsWith('bao-ph-moi:'));
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async (goi) => {
      sang(x, B); const [t0] = tinPh(x); assert(t0?.body.includes(W(BA)), `dựng: ${chu(tinPh(x))}`);
      sang(x, B, { batDau: BON, sua: true });
      const [t1] = tinPh(x), v = one(`SELECT han FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, x.sid);
      assert(t1.body === t0.body.replaceAll(W(BA), W(BON)) && t1.body !== t0.body, `${t0.body} → ${t1.body}`);
      bang([one('SELECT han FROM notifications WHERE id = ?', t1.id).han, tinPh(x).length, t1.read_at], [v.han, 1, null], 'hạn, một tin, vẫn chưa đọc');
      doc(TVV); sang(x, B, { sua: true }); bang(tinPh(x)[0].body, t1.body, 'đã đọc thì giữ');
      const C = lop(), D = lop(), y = em(C.id), z = em(C.id);
      for (const e of [y, z]) await chuyen(goi, e, D, BA, { luot: 'luot-d67b-2' });
      await chuyen(goi, y, D, BON);
      const [g] = all(`SELECT body FROM notifications WHERE user_id = ? AND dedup_key LIKE 'cl-luot:%:ph' ORDER BY id DESC LIMIT 1`, TVV), cua = (e: Em) => Object.values((JSON.parse(g.body).ds as any[]).find((q) => q.sid === e.sid).tin).join();
      assert(cua(y).includes(W(BON)) && !cua(y).includes(W(BA)) && cua(z).includes(W(BA)), g.body);
    });
  });
  await checkAsync('67b-14 · Dòng trong chuông: tin chuyển ngay của BPXL đủ lớp cũ, lớp mới; tin lớp thiếu GV ghi tên GV đã nghỉ trước', async () => {
    const chung = { id: 1, created_at: NOW, read_at: null, ten_boi: 'Người Bấm', boi: 1 }, dong = (n: any) => d.cauDong(d.dongTinChuong([{ ...chung, ...n }])[0], T6, '10:00');
    const tin = { kind: 'giao_viec', nhom: 'biet', title: 'Chuyển lớp · Trần Gia Hân · FT 1 → FT 2', body: 'FT 1 → FT 2 · Ngay hôm nay', student_id: 5, ten_hv: 'Trần Gia Hân', lop: 'FT 2' };
    const x = d.xepTin({ kind: tin.kind, title: tin.title, nhom: 'biet', dedupKey: 'cl-ngay:2:9' }); bang([x.loai, x.cua_ban], ['chuyen_luot', 0], 'loại');
    const a = dong({ ...tin, loai: x.loai, cua_ban: 0 }); bang([a.dau.map((q: any) => q.chu).join(''), a.duoi.map((q: any) => q.chu)], ['Người Bấm chuyển lớp Gia Hân', ['FT 2', 'Từ FT 1 · Ngay hôm nay']], 'BPXL');
    const b = dong({ kind: 'nghi_chua_nguoi', title: 'Lớp FT 1 thiếu GV', body: 'Tài khoản Cô Lan đã xoá · FT 1 thiếu GVCN', loai: 'khac', cua_ban: 1 });
    bang([b.dau.map((q: any) => q.chu).join(''), b.duoi.map((q: any) => q.chu), b.loiNhan], ['Lớp FT 1 thiếu GV', ['Tài khoản Cô Lan đã xoá · FT 1 thiếu GVCN'], null], 'Head');
  });
}
