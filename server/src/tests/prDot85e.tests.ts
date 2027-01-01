import fs from 'node:fs';
import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 85e: bốn lỗi của lượt bấm thử thứ hai. 1 · lưu Bước tiếp, KQ thi thật mà không đổi gì · 2 · Tuyến Chuyển lớp · 3 · bỏ chốt rồi chốt lại · 4 · huỷ chuyển lớp khi Admin đã xong việc. */
export async function runPrDot85eTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  console.log('\nĐợt 85e · Hoàn tác Bước tiếp, Tuyến và việc của Chuyển lớp');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const NOW = new Date().toISOString(), T2 = '2027-03-01', T6 = cong(T2, 4), KE = cong(T2, 7), HAI = cong(T2, 14);
  let seq = 0;
  const nguoi = (vai: string, ma: string) => accounts.createAccount(P.admin, { email: `d85e.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot85e', fullName: `Thử D85e ${seq}`, roles: [{ role: vai, branches: [ma] }] }).userId as number;
  /** Chi nhánh riêng của một ca. */
  const cn = () => {
    const ma = `E8${++seq}`, id = Number(conn.prepare(`INSERT INTO branches (code, name, status, created_at) VALUES (?, ?, 'active', ?)`).run(ma, `Chi nhánh thử ${ma}`, NOW).lastInsertRowid);
    xoaNho();
    const c = { id, ma, head: nguoi('manager', ma), tvv: nguoi('consultant', ma), ad: [nguoi('office_admin', ma), nguoi('office_admin', ma)] };
    xoaNho(); return c;
  };
  type Cn = ReturnType<typeof cn>;
  const lop = (c: Cn) => {
    const start = cong(T2, -70), ma = `${c.ma} L${++seq}`;
    const id = intake.createClass(P.admin, { code: ma, branchId: c.id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher', c.ma), gvbm = nguoi('teacher', c.ma), bpxl = nguoi('scheduler', c.ma);
    for (const [u, chinh, mon] of [[gvcn, 1, null], [gvbm, 0, 'reading']] as const) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, id, mon, chinh, NOW);
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(id, bpxl, NOW);
    xoaNho(); return { id, c, ma, gvcn, gvbm, bpxl };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (L: Lop, thi = false) => {
    const bd = cong(T2, -70), ten = `Học viên E85 ${++seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-E85-${seq}`, ten, ten.toLowerCase(), L.c.id, L.c.tvv, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, L.id, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    if (thi) conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, thi_that_nhap_luc = ?, thi_that_nhap_boi = ?, outcome_score = 6, outcome = 'not_reached' WHERE id = ?`).run(cong(T2, -3), NOW, L.c.head, cy);
    return { sid, cy, ten };
  };
  type Goi = (ai: number, url: string, body?: unknown, method?: string) => Promise<any>;
  async function vaoNgay<R>(ngay: string, fn: (goi: Goi) => Promise<R>): Promise<R> {
    const cu = getConfig('demo_date'), may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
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
  const tinMoi = (tu: number) => all('SELECT user_id AS u, title, body FROM notifications WHERE id > ? ORDER BY id', tu);
  const moc = () => one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number;

  // ------------------------------------------------------------------ 1 · lưu mà không đổi gì (lỗi 4)
  const anhHen = (x: { sid: number; cy: number }) => JSON.stringify([one('SELECT buoc_tiep, buoc_tiep_hen, buoc_tiep_json FROM learning_cycles WHERE id = ?', x.cy),
    all('SELECT id, lop_dich_id, tuan_bat_dau, trang_thai FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id', x.sid), all('SELECT t.id, t.progress, t.due_date, t.note FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? ORDER BY t.id', x.sid)]);

  await checkAsync('85e-1a · hẹn Học tiếp sang lớp khác: bấm Đổi, lưu y cũ thì máy chủ báo không đổi gì, không tin, hẹn và lệnh chuyển lớp giữ nguyên', async () => {
    const c = cn(), A = lop(c), B = lop(c), x = em(A, true);
    await vaoNgay(T6, async (goi) => {
      const than = { chon: 'hoc_tiep', lopMoiId: B.id, batDau: KE, mucTieu: '7' };
      const dau = await goi(c.head, `/cycles/${x.cy}/buoc-tiep`, than); assert(!dau.khongDoi, 'lần chọn đầu là có đổi');
      for (const lan of ['chưa đổi lần nào', 'đã dời tuần một lần']) {
        const bt = await goi(c.head, `/cycles/${x.cy}/buoc-tiep?quyen=1`), anh = anhHen(x), tu = moc();   // lượt đọc đầu chạy quét hằng ngày, có tin riêng
        /* Thân web gửi khi bấm Đổi rồi lưu: ô điền sẵn từ lựa chọn đã lưu. */
        const r = await goi(c.head, `/cycles/${x.cy}/buoc-tiep`, { ...bt.chiTiet.vao, sua: true });
        bang([r.khongDoi, r.chon, tinMoi(tu).length, anhHen(x) === anh], [true, 'hoc_tiep', 0, true], lan);
        if (lan === 'chưa đổi lần nào') { const doi = await goi(c.head, `/cycles/${x.cy}/buoc-tiep`, { ...bt.chiTiet.vao, batDau: HAI, sua: true }); assert(!doi.khongDoi, 'dời tuần là có đổi'); }
      }
      await goi(c.head, `/cycles/${x.cy}/buoc-tiep?sua=1`, undefined, 'DELETE');
      bang([one('SELECT buoc_tiep_hen AS h FROM learning_cycles WHERE id = ?', x.cy).h, one(`SELECT COUNT(*) AS n FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho' AND tuan_bat_dau = ?`, x.sid, KE).n], [KE, 1], 'Hoàn tác lần dời tuần');
    });
  });
  await checkAsync('85e-1b · Học tiếp đã áp, Target gõ "7", mở lại hiện "7.0": lưu y cũ cũng là không đổi gì', async () => {
    const c = cn(), A = lop(c), x = em(A, true);
    await vaoNgay(T6, async (goi) => {
      await goi(c.head, `/cycles/${x.cy}/buoc-tiep`, { chon: 'hoc_tiep', mucTieu: '7', taoViec: false });
      const anh = anhHen(x), nk = one('SELECT MAX(id) AS n FROM audit_logs').n, bt = await goi(c.head, `/cycles/${x.cy}/buoc-tiep?quyen=1`); bang(bt.target, '7.0', 'chữ Target');
      const r = await goi(c.head, `/cycles/${x.cy}/buoc-tiep`, { ...bt.chiTiet.vao, mucTieu: bt.target, sua: true });
      bang([r.khongDoi, anhHen(x) === anh, one(`SELECT COUNT(*) AS n FROM audit_logs WHERE id > ? AND entity_type = 'learning_cycle'`, nk).n], [true, true, 0]);
    });
  });
  await checkAsync('85e-1c · khung thi thật: lưu y cũ thì không có Hoàn tác, không gọi gỡ; có đổi thì Hoàn tác vẫn gỡ đúng lần sửa', async () => {
    for (const khongDoi of [true, false]) {
      const ds: string[] = [], than: any[] = [], vao = { chon: 'hoc_tiep', lopMoiId: 9, batDau: '2027-01-04', monDangKy: null, soMt: null };
      const g = await moDomGia(`import { KhungThiThat } from './modules/students/hoSo/KhungThiThat.tsx';
        const cy = { id: 1, seq: 1, route: 'LT1', status: 'active', startedAt: '2026-10-05', tuanDau: '2026-10-05', monDangKy: null, baseline: null, target: 6.5 };
        export const Thu = () => <KhungThiThat cy={cy} mo="tong-ket" hv={{ id: 5, ten: 'HV Mẫu' }} d={undefined} attempts={[]} rows={[]} lopQua={[]} loTrinhs={[cy]} ketThuc={null} tenLt="Fast Track LT1" lop="MB FT 1" gvcn={null} yThuc={null} nhapDuoc={false} sau={null} onSau={() => {}} onClose={() => {}} onDoi={() => {}} onXong={() => {}} />;`, {
        api: (m, url, body) => {
          if (m !== 'GET') { ds.push(`${m} ${url}`); than.push(body); return { chon: 'hoc_tiep', ...(khongDoi ? { khongDoi: true } : {}), viecSinh: [] }; }
          if (url.startsWith('/cycles/1/buoc-tiep?')) return { cycleId: 1, studentId: 5, chon: 'hoc_tiep', hen: '2027-01-04', henLop: 'MB FT 2', coTheChon: true, hoanTacDuoc: true, hocTiepDuoc: true, target: '6.5', goiY: null, lanSauGiu: [], daoDoiLop: null, lopNay: { id: 3, code: 'MB FT 1' }, route: 'LT1', soMt: 3, monDangKy: null, chiTiet: { vao, suaDuoc: true, lop: 'MB FT 2', tuan: '2027-01-04' } };
          if (url === '/cycles/1') return { id: 1, student_id: 5, route: 'LT1', status: 'active', started_at: '2026-10-05', target_score: 6.5, thi_that_l: 6, thi_that_r: 6, thi_that_w: 6, thi_that_s: 6, thi_that_ngay: '2026-12-20', outcome_score: 6, thi_that_nhap_luc: '2026-12-21T00:00:00Z' };
          if (url.includes('/viec?')) return { viec: [] };
          return url.includes('lop') ? { lop: [{ id: 9, code: 'MB FT 2', route: 'LT1', ft: true, chiNhanhId: 1 }], lopCu: { id: 3 } } : null;
        } });
      await g.ve('Thu'); await g.yen(20); await g.bam('Đổi'); await g.yen(20); await g.bam('Học tiếp Fast Track LT1'); await g.yen(20);
      bang([ds, g.tim('button', /Hoàn tác/).length], [['POST /cycles/1/buoc-tiep'], khongDoi ? 0 : 1], `không đổi ${khongDoi}: ${g.chu().slice(-300)}`);
      bang([than[0].monDangKy, than[0].soMt], [null, null], 'đủ môn, Số MT mặc định đã chọn vẫn gửi đúng');
      if (!khongDoi) { await g.bam(/Hoàn tác/); bang(ds.at(-1), 'DELETE /cycles/1/buoc-tiep?sua=1', 'gỡ đúng lần sửa'); }
      await g.het();
    }
    const ltm = fs.readFileSync('web/src/modules/students/PanelLoTrinhMoi.tsx', 'utf8'); assert(/khongDoi: kq\?\.khongDoi/.test(ltm), 'Lộ trình mới cũng theo cờ');
  });
  await checkAsync('85e-1d · lưu lại KQ thi thật y cũ: không tin "đã sửa", không mốc, không nhật ký; sửa một điểm thì TVV có tin', async () => {
    const c = cn(), A = lop(c), x = em(A, true);
    await vaoNgay(T6, async (goi) => {
      const than = { khongThi: false, ngayThi: cong(T2, -3), l: 6, r: 6, w: 6, s: 6, ghiChu: '', layLai: [] }, tu = moc(), mocHt = () => one('SELECT COUNT(*) AS n FROM journey_events WHERE student_id = ?', x.sid).n;
      const truoc = mocHt(), r = await goi(c.head, `/cycles/${x.cy}/outcome`, than, 'PUT');
      bang([r.khoiPhucId, tinMoi(tu), mocHt() - truoc], [null, [], 0], 'y cũ');
      const s = await goi(c.head, `/cycles/${x.cy}/outcome`, { ...than, w: 6.5 }, 'PUT');
      assert(s.khoiPhucId && tinMoi(tu).some((n) => n.u === c.tvv && n.title.includes('sửa kết quả thi thật')), `sửa điểm: ${JSON.stringify(tinMoi(tu))}`); bang(mocHt() - truoc, 1, 'mốc');
    });
  });

  const lenhSvc: any = await import('../classes/lenhChuyen.ts'), mgmt: any = await import('../worklist/mgmttasks.ts'), baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const lam = <R>(fn: () => R): R => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const chuyen = (goi: Goi, x: { sid: number }, A: Lop, B: Lop, tuan: string, them = {}) => goi(A.c.head, `/students/${x.sid}/transfer`, { toClassId: B.id, huong: 'chuyen_lop', tuan, lyDo: 'Thử', ...them });
  const lenhCua = (x: { sid: number }) => one('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', x.sid).id as number;
  const huy = (c: Cn, x: { sid: number }) => { const l = lenhCua(x); lam(() => lenhSvc.huyLenh(loadPrincipal(c.head), l)); return l; };
  const viecAdmin = (c: Cn) => all(`SELECT t.id, t.title, t.note, t.assignee_user_id AS u, t.progress AS tt, t.parent_task_id AS cha FROM tasks t WHERE t.title LIKE 'Admin nhận thông tin%' AND t.branch_id = ? ORDER BY t.id`, c.id);
  const xongAdmin = (v: { u: number; id: number }) => lam(() => mgmt.updateMgmtTask(loadPrincipal(v.u), v.id, { progress: 'done' }));
  const docTin = () => conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(new Date().toISOString());
  const khungCua = (x: { sid: number }) => one(`SELECT v.id, v.title, v.tuyen_khoa AS k FROM lenh_chuyen_lop l JOIN lenh_chuyen_lop y ON y.lop_nguon_id = l.lop_nguon_id AND y.ngay_ra_lenh = l.ngay_ra_lenh JOIN tasks v ON v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa = y.id WHERE l.student_id = ? ORDER BY v.id DESC LIMIT 1`, x.sid);
  const chang = (s: string) => s.replace(/\u00a0/g, ' ');

  // ------------------------------------------------------------------ 2 · Tuyến Chuyển lớp lẫn HV khác (lỗi 3)
  await checkAsync('85e-2a · Tuyến Chuyển lớp: số HV, lớp đến cùng tập với tên việc chính (HV chuyển không giao việc không tính); việc Admin của HV đã huỷ không nằm trong Tuyến của HV còn chuyển', async () => {
    const c = cn(), A = lop(c), B = lop(c), D = lop(c), khong = [em(A), em(A), em(A)], x = em(A), y = em(A);
    await vaoNgay(T6, async (goi) => {
      for (const e of khong) await chuyen(goi, e, A, B, HAI, { banGiao: false });
      await chuyen(goi, x, A, B, KE); const cu = viecAdmin(c)[0]; xongAdmin(cu);
      await chuyen(goi, y, A, D, KE); huy(c, x);
      const k = khungCua(y), t = await goi(c.head, `/tuyen/chuyen_lop_lo/${k.k}`), buoc = (khoa: string) => t.buoc.find((b: any) => b.khoa === khoa);
      assert(chang(k.title).includes(y.ten) && t.tieuDe.endsWith('· 1 HV'), `${k.title} | ${t.tieuDe}`);
      bang([buoc('lenh').chiTiet, t.tieuDe.includes(B.ma), /^W/.test(chang(buoc('vao_lop').chiTiet))], ['1 HV', false, true], 'số HV, lớp đến');
      const d = await goi(c.head, `/mgmt-tasks/${k.id}`); assert(d.subtasks.some((s: any) => s.id === cu.id), 'việc đã làm vẫn còn trong việc chính');
      bang(t.conBo, [cu.id], 'việc Admin của HV đã huỷ');
      huy(c, y); xoaNho(); bang((await goi(c.head, `/tuyen/chuyen_lop_lo/${k.k}`)).conBo ?? [], [], 'huỷ hết: Tuyến giữ đủ bước');
    });
  });
  await checkAsync('85e-2b · web: Tuyến bỏ dòng việc của HV đã huỷ, trừ khi đang mở chính việc đó', async () => {
    const con = [{ id: 11, ten: 'Admin nhận thông tin · HV Một', nguoi: 'Ad', han: null, tienDo: 'done' }, { id: 12, ten: 'Admin nhận thông tin · HV Hai', nguoi: 'Ad', han: null, tienDo: 'not_started' }];
    const g = await moDomGia(`import { TuyenViecChinh } from './modules/congViec/MucViecCon.tsx';
      const cha = { id: 9, ten: 'Chuyển lớp', tuyen: { loai: 'chuyen_lop_lo', khoa: '5' }, giaoBoi: null, giaoLuc: null, lam: null, han: null, xong: false, con: ${JSON.stringify(con)} };
      export const Khung = () => <TuyenViecChinh cha={cha} />;
      export const Rieng = () => <TuyenViecChinh cha={cha} dang={(b) => b.viec?.loai === 'mgmt' && b.viec.id === 11} />;`, {
      api: (_m: string, url: string) => (url === '/tuyen/chuyen_lop_lo/5' ? { loai: 'chuyen_lop_lo', khoa: '5', tieuDe: 'Chuyển lớp', em: null, xong: 1, tong: 1, soDang: 0, ketThuc: false, conBo: [11],
        buoc: [{ khoa: 'lenh', ten: 'Head chuyển lớp', trangThai: 'xong', chiTiet: '1 HV', nguoi: 'Head', laToi: false, ngay: null, han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false, viec: null }] } : null) });
    await g.ve('Khung'); await g.yen(20); bang([g.chu().includes('HV Một'), g.chu().includes('HV Hai')], [false, true], g.chu());
    await g.ve('Rieng'); await g.yen(20); bang([g.chu().includes('HV Một'), g.chu().includes('HV Hai')], [true, true], g.chu());
    await g.het();
  });

  // ------------------------------------------------------------------ 3 · bỏ chốt rồi chốt lại y cũ (lỗi 5)
  await checkAsync('85e-3a · TVV đã báo PH, Head huỷ rồi ra lại quyết định y cũ: việc đã xong đọc theo quyết định đang chờ, Tuyến mới có bước báo PH đã xong; ra lại sang lớp khác thì không nhận vơ', async () => {
    const c = cn(), A = lop(c), B = lop(c), D = lop(c), x = em(A);
    const viecPh = () => all('SELECT id, trang_thai AS tt, lenh_chuyen_id AS l FROM viec_bao_ph WHERE student_id = ? ORDER BY id', x.sid);
    let v = 0;
    await vaoNgay(T6, async (goi) => {
      await chuyen(goi, x, A, B, HAI); v = viecPh()[0].id;
      lam(() => baoPh.ghiKetQuaBaoPh(loadPrincipal(c.tvv), { viecIds: [v], ketQua: 'da_bao', ngay: T6, ghiChu: 'PH đồng ý' })); bang(viecPh().map((r) => r.tt), ['xong'], 'TVV xong');
      const l1 = huy(c, x); bang((await goi(c.tvv, `/y-thuc/bao-ph/${v}`)).chuyenLop.lenhDaHuy, true, 'đã huỷ, chưa ra lại');
      await chuyen(goi, x, A, B, HAI); const l2 = lenhCua(x); assert(l2 !== l1, 'quyết định mới');
      bang(viecPh().filter((r) => r.tt === 'mo').length, 0, 'PH đã biết đúng, không việc mới');
    });
    await vaoNgay(cong(T6, 1), async (goi) => {
      const p = await goi(c.tvv, `/y-thuc/bao-ph/${v}`); bang([p.chuyenLop.lenhDaHuy, p.chuyenLop.lenhId, p.chuyenLop.lopMoi.code], [false, lenhCua(x), B.ma], 'việc đã xong');
      const ph = (t: any) => t.buoc.filter((b: any) => b.viec?.loai === 'bao_ph').map((b: any) => [b.viec.id, b.trangThai]);
      bang(ph(p.tuyen), [[v, 'xong']], 'Tuyến ở việc TVV'); bang(ph(await goi(c.head, `/tuyen/chuyen_lop_lo/${khungCua(x).k}`)), [[v, 'xong']], 'Tuyến mới');
      huy(c, x); bang((await goi(c.tvv, `/y-thuc/bao-ph/${v}`)).chuyenLop.lenhDaHuy, true, 'huỷ tiếp');
      await chuyen(goi, x, A, D, HAI); bang([(await goi(c.tvv, `/y-thuc/bao-ph/${v}`)).chuyenLop.lenhDaHuy, ph(await goi(c.head, `/tuyen/chuyen_lop_lo/${khungCua(x).k}`)).some((b: any) => b[0] === v)], [true, false], 'ra lại sang lớp khác');
    });
  });

  // ------------------------------------------------------------------ 4 · huỷ chuyển lớp khi Admin đã xong việc (lỗi 2)
  await checkAsync('85e-4a · Head huỷ chuyển lớp khi Admin đã xong "Nhận thông tin": Admin đó có đúng một tin "Dừng hẳn", việc vẫn xong, mô tả ghi đã huỷ; khôi phục thì gỡ tin chưa đọc và dòng đã huỷ', async () => {
    for (const conHv of [false, true]) {
      const c = cn(), A = lop(c), B = lop(c), D = lop(c), x = em(A), y = em(A), nhan = conHv ? 'còn HV khác' : 'HV duy nhất';
      await vaoNgay(T6, async (goi) => {
        await chuyen(goi, x, A, B, HAI); const v = viecAdmin(c)[0]; xongAdmin(v); docTin();
        if (conHv) { await chuyen(goi, y, A, D, HAI); docTin(); }
        const tu = moc(), l = huy(c, x), cua = () => tinMoi(tu).filter((n) => n.u === v.u && n.title.includes(x.ten));
        bang(cua().map((n) => [n.title, n.body]), [[`Dừng hẳn · ${v.title}`, 'Quyết định chuyển lớp đã huỷ']], `${nhan}: tin`);
        const sau = viecAdmin(c).find((r) => r.id === v.id); bang(sau.tt, 'done', `${nhan}: việc vẫn xong`); assert(sau.note.startsWith(v.note) && sau.note.includes('- Quyết định: Đã huỷ'), `${nhan}: mô tả ${sau.note}`);
        lam(() => lenhSvc.khoiPhucLenh(loadPrincipal(c.head), [l]));
        const ve = viecAdmin(c).find((r) => r.id === v.id); bang([ve.tt, ve.note, cua()], ['done', v.note, []], `${nhan}: khôi phục`);
        for (const daDoc of [false, true]) {   // huỷ rồi ra lại y cũ (không phải Hoàn tác): chưa đọc tin huỷ thì như chưa có gì, đã đọc thì biết là có lại
          conn.prepare('DELETE FROM notifications WHERE user_id = ?').run(v.u); huy(c, x); if (daDoc) docTin(); await chuyen(goi, x, A, B, HAI);
          bang([tinMoi(0).filter((n) => n.u === v.u).map((n) => n.title.split(' · ')[0]), viecAdmin(c).find((r) => r.id === v.id).note], [daDoc ? ['Dừng hẳn', 'Cập nhật'] : [], v.note], `${nhan}: ra lại, đã đọc ${daDoc}`);
        }
      });
    }
  });
  await checkAsync('85e-4b · làm ngay, bỏ "Cần bàn giao" không phải huỷ: việc Admin đã xong không có tin "Dừng hẳn", không dòng đã huỷ; đổi lớp vẫn là "Cập nhật"', async () => {
    for (const [nhan, doi] of [['làm ngay', (D: Lop) => [D, T6, {}]], ['bỏ Cần bàn giao', (D: Lop) => [D, HAI, { banGiao: false }]], ['đổi lớp', (D: Lop) => [D, HAI, {}]]] as [string, (D: Lop) => [Lop, string, object]][]) {
      const c = cn(), A = lop(c), B = lop(c), D = lop(c), x = em(A);
      await vaoNgay(T6, async (goi) => {
        await chuyen(goi, x, A, B, HAI); const v = viecAdmin(c)[0]; xongAdmin(v); docTin();
        const tu = moc(), [L, tuan, them] = doi(D); await chuyen(goi, x, A, L, tuan, them);
        assert(!tinMoi(tu).some((n) => n.u === v.u && /Dừng hẳn|Đã huỷ/.test(n.title)) && !viecAdmin(c)[0].note.includes('Đã huỷ'), `${nhan}: ${JSON.stringify(tinMoi(tu))} ${viecAdmin(c)[0].note}`);
      });
    }
  });
}
