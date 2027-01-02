/** PHÉP KIỂM ĐỢT 62d (N539 ⑭ ⑮ ⑯ ⑰ ⑱; `docs/superpowers/specs/2026-12-29-dot-62/ke-hoach.md`): quyền xem, Hoàn tác trả lời. Mỗi quyền hai chiều, có người chi nhánh khác. Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot62dTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 62d · quyền xem, Hoàn tác trả lời');
  const d: any = await import('../../../shared/domain/index.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { createApp }: any = await import('../app.ts');
  const { createSession, SESSION_COOKIE }: any = await import('../auth.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'), CP = cn('CP'), HEAD = P.mbManager, NOW = new Date().toISOString();
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  let so = 0;
  const nguoi = (...vai: [string, string[]][]) => accounts.createAccount(P.admin, { email: `d62d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d62d', fullName: `Người D62D ${so}`, roles: vai.map(([role, branches]) => ({ role, branches })) }).userId as number;
  const vai = (...v: [string, string[]][]) => { const p = loadPrincipal(nguoi(...v)); xoaNho(); return p; };

  // ---------------------------------------------------------------- ⑮ BPXL đếm đủ HV đang SOS, chỉ mức
  const sosSvc: any = await import('../classes/hocVienSos.ts');
  check('62d-15a · BPXL đếm HV đang SOS cùng tập với Head (cả lớp thường), cùng trường với Admin; bảng Đang SOS vẫn 403; BPXL chi nhánh khác không có HV nào của MB', thu(() => {
    const f = { phamVi: 'chi-nhanh', branchId: MB }, bpxl = vai(['scheduler', ['MB']]), khac = vai(['scheduler', ['CP']]), ad = vai(['office_admin', ['MB']]);
    const cua = (p: any, x: any = f) => { xoaNho(); return sosSvc.demSos(p, x).rows; };
    const head = cua(HEAD), b = cua(bpxl);
    assert(head.some((r: any) => !r.ft) && head.some((r: any) => r.ft), 'mẫu cần HV SOS cả hai khung');
    bang(b, head, 'BPXL khác Head'); bang(b, cua(ad), 'BPXL khác Admin');
    bang([...new Set(b.flatMap((r: any) => Object.keys(r)))].sort(), ['classId', 'ft', 'kyNang', 'sosLevel', 'studentId', 'tam', 'tvv'], 'trường trả ra');
    for (const p of [bpxl, khac]) assert(ma(() => sosSvc.dangSos(p, f)) === 403, 'BPXL mở được bảng Đang SOS');
    const hvMb = new Set(head.map((r: any) => r.studentId));
    assert(!cua(khac, {}).some((r: any) => hvMb.has(r.studentId)), 'BPXL CP thấy HV của MB');
  }));
  const goiHttp = async (viec: (goi: (u: number, duong: string, o?: any) => Promise<{ status: number; body: any }>) => Promise<void>) => {
    const sv = createApp().listen(0); await new Promise((r) => sv.once('listening', r));
    try {
      await viec(async (u, duong, o = {}) => {
        const r = await fetch(`http://127.0.0.1:${sv.address().port}/api${duong}`, { method: o.m ?? 'GET', headers: { cookie: `${SESSION_COOKIE}=${createSession(u)}`, 'content-type': 'application/json' }, ...(o.than ? { body: JSON.stringify(o.than) } : {}) });
        return { status: r.status, body: await r.json().catch(() => null) };
      });
    } finally { await new Promise((r) => sv.close(r)); }
  };
  await checkAsync('62d-15b · đường API: BPXL nhận `sosMuc` khi vào trang, `sosDem` vẫn null, không chữ Case, PA; `goc=sos` 403; GV không nhận `sosMuc`', () => goiHttp(async (goi) => {
    const b = nguoi(['scheduler', ['MB']]);
    const dem = await goi(b, '/hoc-vien-lop?kem=sos-dem');
    bang([dem.status, dem.body.sosDem], [200, null], 'cổng Case'); assert(dem.body.sosMuc.rows.length > 0, 'không có mức SOS');
    assert(!/"cases"|"nhanXet"|"nguyenNhan"|"lienHe"/.test(JSON.stringify(dem.body.sosMuc)), 'lộ nội dung Case');
    assert((await goi(b, '/hoc-vien-lop?goc=sos')).status === 403, 'goc=sos');
    assert(!('sosMuc' in (await goi(P.coreTeacher.userId, '/hoc-vien-lop?kem=sos-dem')).body), 'GV nhận sosMuc');
  }));
  check('62d-15c · N545 web: chỉ BPXL (như Admin) không có tab Đang SOS và số trên tab; link `view=sos` và số SOS ở dòng lớp mở tab Tất cả kèm lọc SOS; BPXL kiêm vai khác vẫn có tab', () => {
    const tr = web('modules/students/StudentsPage.tsx'), co = (r: RegExp, ten: string) => assert(r.test(tr), ten);
    co(/const chiBpxl = laChiXepLich\(session\?\.roles\), khongTabSos = admin \|\| chiBpxl;/, 'cờ');
    co(/gocUrl\.goc === 'sos' && !khongTabSos \? 'sos'/, 'link'); co(/\.\.\.\(khongTabSos \? \[\] : \[\{ key: 'sos'/, 'tab'); co(/view: khongTabSos \? null : 'sos'/, 'số SOS ở dòng lớp');
    co(/docTich\(chiBpxl && gocUrl\.goc === 'sos' \? 'sos' : goc,/, 'link kèm lọc');
    bang([['scheduler'], ['scheduler', 'teacher'], ['scheduler', 'manager'], ['teacher'], ['consultant'], ['cx']].map((r) => d.laChiXepLich(r)), [true, false, false, false, false, false], 'ai không có tab');
    const o = (qs: string) => [...d.docTich('sos', (k: string) => new URLSearchParams(qs).get(k))].sort(), muc = d.nhomTatCa({ viec: null }).flatMap((n: any) => n.muc.map((m: any) => m.k));
    bang([o('view=sos'), o('view=sos&muc=23')], [['sos1', 'sos2', 'sos3'], ['sos2', 'sos3']], 'ô lọc từ link'); for (const k of o('view=sos')) assert(muc.includes(k), `tab Tất cả không có ô ${k}`);
  });

  // ---------------------------------------------------------------- ⑯ Admin xem Đã xong như Head, trừ Case
  type Goi = Parameters<Parameters<typeof goiHttp>[0]>[0];
  /** Mọi dòng của một danh sách Đã xong (đi hết các trang): đủ như số đếm, không trùng. */
  const tong = (dem: Record<string, number>) => Object.values(dem).reduce((x, y) => x + y, 0);
  const hetDong = async (goi: Goi, u: number, qs: string) => {
    const ds: any[] = []; let dem: any = null, sau: string | null = null;
    do { const r: any = await goi(u, `/my-work/da-xong?${qs}${sau ? `&sau=${encodeURIComponent(sau)}` : ''}`); if (r.status !== 200) return { ma: r.status, ds: [] as any[], dem }; ds.push(...r.body.ds); dem ??= r.body.dem; sau = r.body.tiep; } while (sau);
    bang([ds.length, new Set(ds.map((v) => v.key)).size], [tong(dem), tong(dem)], `${u} ${qs}: số dòng tải hết các trang, số khoá`);
    return { ma: 200, ds, dem };
  };
  const cnDong = (v: any): number | null => (v.classId ? one('SELECT branch_id b FROM classes WHERE id = ?', v.classId)?.b : v.cn) ?? null;
  const khoaCua = (ds: any[]) => ds.map((v) => v.key).sort();
  const laCase = (v: any) => v.caseId != null || v.paId != null || d.tabCuaViec(v) === 'case-hoc-thuat' && /case|pa$|_pa|action/i.test(`${v.group}|${v.key}`);
  await checkAsync('62d-16a · Admin xem Đã xong "Tất cả" = đúng tập của Head cùng chi nhánh trừ Case, PA; không dòng chi nhánh khác; Admin CP không thấy MB; GV, TVV, BPXL 403', () => goiHttp(async (goi) => {
    const ad = nguoi(['office_admin', ['MB']]), adCp = nguoi(['office_admin', ['CP']]);
    const head = await hetDong(goi, HEAD.userId, 'nguoi=tat-ca'), a = await hetDong(goi, ad, 'nguoi=tat-ca&tabAdmin=1'), cp = await hetDong(goi, adCp, 'nguoi=tat-ca');
    bang([head.ma, a.ma, cp.ma], [200, 200, 200], 'mã');
    const nen = (ds: any[]) => ds.filter((v) => v.group !== 'bc_ph_dot');   // dòng riêng của Admin (theo dõi Báo cáo PH)
    const mong = nen(head.ds).filter((v) => !laCase(v) && !v.tuGiao && cnDong(v) === MB);
    assert(nen(head.ds).some(laCase) && mong.some((v) => v.group === 'score') && mong.some((v) => v.group !== 'score'), `mẫu cần Case, chấm, việc khác: ${[...new Set(head.ds.map((v) => v.group))]}`);
    const lech = (x: any[], y: any[]) => x.filter((v) => !y.some((w) => w.key === v.key)).map((v) => ({ key: v.key, mine: v.mine, cn: cnDong(v), lop: v.classId, nguoi: v.nguoiXong }));
    bang([lech(nen(a.ds), mong), lech(mong, nen(a.ds))], [[], []], 'Admin MB khác Head MB (thừa, thiếu)');
    assert(!a.ds.some(laCase) && nen(a.ds).every((v) => cnDong(v) === MB && v.mine === false && v.owner), 'lộ Case, chi nhánh khác, hoặc thiếu tên người làm');
    bang(Object.values(a.dem).reduce((x: any, y: any) => x + y, 0), a.ds.length, 'số đếm khác số dòng (số của Case lộ ra)');
    assert(nen(cp.ds).every((v) => cnDong(v) === CP), 'Admin CP thấy MB');
    for (const u of [P.coreTeacher.userId, nguoi(['consultant', ['MB']]), nguoi(['scheduler', ['MB']])]) for (const n of ['tat-ca', 'gv']) assert((await goi(u, `/my-work/da-xong?nguoi=${n}`)).status === 403, `${u} ${n}`);
  }));
  await checkAsync('62d-16b · Admin kiêm GV chi nhánh khác: việc của người khác vẫn chỉ ở chi nhánh có vai Admin; chọn một GV thì như Head trừ Case', () => goiHttp(async (goi) => {
    const kiem = nguoi(['office_admin', ['MB']], ['teacher', ['CP']]), ad = nguoi(['office_admin', ['MB']]), gv = P.coreTeacher.userId;
    const k = await hetDong(goi, kiem, 'nguoi=tat-ca'); bang(k.ma, 200, 'mã');
    assert(k.ds.some((v) => v.mine === false) && k.ds.every((v) => v.mine !== false || cnDong(v) === MB), 'lộ việc chi nhánh khác');
    const h1 = await hetDong(goi, HEAD.userId, `nguoi=${gv}`), a1 = await hetDong(goi, ad, `nguoi=${gv}`);
    assert(h1.ds.some(laCase) && h1.ds.some((v) => !laCase(v) && v.group !== 'score'), 'mẫu một GV');
    bang(khoaCua(a1.ds), khoaCua(h1.ds.filter((v) => !laCase(v))), 'Admin xem một GV');
    bang(await hetDong(goi, nguoi(['office_admin', ['CP']]), `nguoi=${gv}`).then((r) => r.ma === 403 || r.ds.every((v) => cnDong(v) === CP)), true, 'Admin CP xem GV MB');
  }));
  check('62d-16c · web Admin: Đã xong gửi "Tất cả" như Head, không khoá ở việc chấm; cột nhóm có mục của việc đã xong; dòng đã xong ghi người làm', () => {
    const tab = web('modules/congViec/HoTroHocVienTab.tsx');
    assert(/else if \(laQuanLy && nguoi !== 'toi'\) qsDx\.set\('nguoi', nguoi\)/.test(tab) && !/qsDx\.set\('loai', 'score'\)/.test(tab), 'tham số');
    const diem = { group: 'score', key: 'score:1' };
    bang(d.tabCuaAdmin([diem], { 'y-thuc': 2, 'tat-ca': 3, khong: 0 }).includes('y-thuc') || d.TAB_CV.some((k: string) => d.tabCuaAdmin([diem], { [k]: 1 }).includes(k)), true, 'mục của việc đã xong');
    bang(d.tabCuaAdmin([diem], { [d.TAB_CV[0]]: 0 }).join(), d.TAB_ADMIN.join(), 'mục trống');
    assert(/anNguoi && !it\.xong/.test(web('modules/congViec/DanhSachViec.tsx')), 'người làm');
  });

  // ---------------------------------------------------------------- Hai lỗi có trước (PTA 29/12): "Xem thêm" rơi dòng · Admin mở việc đã xong bằng link
  const giaoViecMod: any = await import('../worklist/giaoViec.ts'), mgm: any = await import('../worklist/mgmttasks.ts'), ht: any = await import('../worklist/hoanThanh.ts');
  const dx: any = await import('../phanTich/viecDaXong.ts'), mo: any = await import('../worklist/moViec.ts'), mw: any = await import('../worklist/mywork.ts');
  /** GV dạy hai chi nhánh, mỗi lớp `n` dòng Bàn giao môn xong cùng một lúc: khoá là tiền tố của nhau (`900001` · `9000011`), tên môn có dấu, chữ hoa thường. */
  const banGiaoXong = (gv: number, cns: number[], n: number) => {
    const MON = ['m:Đọc hiểu', 'm:đọc hiểu', 'm:Ấn phẩm', 'm:Âm vị', 'm:Zoom', 'm:a_b', 'm:a b', 'm:A-b', 'reading', 'speaking'], ra: { key: string; cn: number }[] = [];
    let id = one('SELECT MAX(900001, COALESCE(MAX(id), 0) + 1) m FROM ban_giao_mon').m as number;
    for (const cn of cns) {
      const T = week.mondayOf(TODAY) as string, start = addDays(T, -70);
      const lop = intake.createClass(P.admin, { code: `${cn === MB ? 'MB' : 'CP'} D62D-BG-${++so}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
      const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D62D-${++so}`, `Học viên D62D ${so}`, `hoc vien d62d ${so}`, cn, NOW);
      for (const mon of MON) them(`INSERT INTO viec_ban_giao_mon (lop_id, mon, phu_trach_id, trang_thai, han_chon, tao_luc) VALUES (?,?,?, 'mo', ?, ?)`, lop, mon, gv, TODAY, addDays(TODAY, -5));
      for (let i = 0; i < n; i += MON.length) {
        const lenh = them(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, han_gvbm, trang_thai, tao_luc) VALUES (?,?, 'chuyen', 'giua-khoa', ?, ?, ?, ?, 'da', ?)`, sid, lop, T, HEAD.userId, TODAY, TODAY, NOW);
        for (const mon of MON) {
          const b = id < 900010 ? id++ : (id = Math.max(id, 9000010) + 1);
          them(`INSERT INTO ban_giao_mon (id, lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?,?,?, 'x', ?, ?)`, b, lenh, mon, gv, `${TODAY}T03:00:00.000Z`);
          const key = `ban-giao-xong:gvbm:${b}:${mon}`; ra.push({ key, cn });
          them('INSERT OR REPLACE INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?,?,?,?)', key, gv, TODAY, cn);
        }
      }
    }
    return ra;
  };
  check('62d-1a · "Xem thêm" ở Đã xong: tải hết các trang = đúng danh sách đầy đủ, không trùng, không thiếu (nhiều dòng cùng giờ, chữ có dấu)', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), bg = banGiaoXong(gv, [MB, CP], 50), p = loadPrincipal(gv);
    const day = dx.viecXongCua(p, { tu: addDays(TODAY, -30), den: TODAY }).map((v: any) => v.key).sort();
    assert(day.length === bg.length && bg.length === 100, `mẫu: ${day.length} / ${bg.length}`);
    const ds: any[] = []; let sau: string | undefined;
    do { const r: any = dx.daXongCua(p, { sau }); bang(tong(r.dem), 100, 'số đếm'); ds.push(...r.ds); sau = r.tiep ?? undefined; } while (sau);
    bang(ds.map((v) => v.key).sort(), day, 'tải hết các trang');
    assert(ds.every((v, i) => !i || ds[i - 1].xong >= v.xong), 'ngày mới nhất trước');
  }));
  check('62d-1a2 · hai người làm hai kỳ của một PA cùng ngày = hai dòng cùng khoá: dòng nào ở mép trang cũng không mất', () => {
    const ds = Array.from({ length: 45 }, (_, i) => ({ xong: TODAY, key: `action:${1000 + (i >> 1)}`, ownerId: 7 + (i % 2) }));
    for (let bo = 0; bo < 3; bo++) {   // xê một dòng để cặp trùng khoá rơi đúng mép
      const ra: any[] = []; let sau: string | undefined;
      do { const r: any = dx.catTrang(ds.slice(bo), sau); ra.push(...r.trang); sau = r.tiep ?? undefined; } while (sau);
      bang(ra.map((v) => `${v.key}|${v.ownerId}`).sort(), ds.slice(bo).map((v) => `${v.key}|${v.ownerId}`).sort(), `bỏ ${bo} dòng đầu`);
    }
  });
  check('62d-1b · Admin mở việc đã xong của GV bằng link: chỉ chi nhánh mình, không Case, PA (như danh sách); Head, GĐCN cũng chỉ chi nhánh mình (N549); CX, QT và GV đó mở cả hai; TVV, BPXL, Admin chi nhánh khác không', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), bg = banGiaoXong(gv, [MB, CP], 10), cua = (c: number) => bg.find((x) => x.cn === c)!.key;
    const moDuoc = (p: any, key: string) => ma(() => mo.moViecTheoKhoa(p, key));
    const ad = vai(['office_admin', ['MB']]), adCp = vai(['office_admin', ['CP']]), gdcn = vai(['branch_director', ['MB']]), cx = vai(['cx', ['MB', 'CP']]);
    bang([moDuoc(ad, cua(MB)), moDuoc(ad, cua(CP)), moDuoc(adCp, cua(MB)), moDuoc(adCp, cua(CP))], [200, 404, 404, 200], 'Admin theo chi nhánh');
    for (const [ten, p] of [['Head', HEAD], ['GĐCN', gdcn]] as const) bang([moDuoc(p, cua(MB)), moDuoc(p, cua(CP))], [200, 404], ten);
    for (const [ten, p] of [['CX', cx], ['QT', P.admin], ['GV', loadPrincipal(gv)]] as const) bang([moDuoc(p, cua(MB)), moDuoc(p, cua(CP))], [200, 200], ten);
    for (const p of [vai(['consultant', ['MB']]), vai(['scheduler', ['MB']]), P.subjectTeacher]) assert(moDuoc(p, cua(MB)) >= 403, 'vai không xem việc người khác');
    const d1 = (xoaNho(), mo.moViecTheoKhoa(ad, cua(MB))); bang([d1.mine, d1.owner, d1.xong], [false, one('SELECT full_name t FROM users WHERE id = ?', gv).t, TODAY], 'dòng Admin nhận');
    /* Case, PA: việc thật trong mẫu mà Head mở được bằng link. */
    const cot = all(`SELECT DISTINCT user_id id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.branch_id = ?`, MB).map((r) => r.id as number);
    const viec = cot.flatMap((id) => { xoaNho(); return dx.viecXongCua(loadPrincipal(id), { tu: '2025-01-01', den: TODAY }).filter((v: any) => v.ownerId === id && !v.tuGiao && cnDong(v) === MB && !d.giaoCuaDong({ key: v.key })); });
    const mau = [...new Map<string, any>(viec.map((v: any) => [`${v.group}`, v])).values()].filter((v) => moDuoc(HEAD, v.key) === 200);
    const cs = mau.filter((v) => d.laViecCase(v)), khac = mau.filter((v) => !d.laViecCase(v));
    assert(cs.length >= 2 && khac.length >= 1, `mẫu: ${mau.map((v) => v.group)}`);
    for (const v of cs) assert(moDuoc(ad, v.key) >= 403, `Admin mở được ${v.group}`);
    for (const v of khac) bang(moDuoc(ad, v.key), 200, `Admin mất ${v.group}`);
  }));

  check('62d-1c · chọn MỘT GV: HV không còn lớp tính theo chi nhánh của HV — Admin, Head, GĐCN không thấy việc của HV chi nhánh khác, vẫn thấy HV chi nhánh mình; GV tự xem vẫn đủ', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), T = week.mondayOf(TODAY) as string;
    const viec = (cn: number, coLop: boolean) => {
      const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D62D-${++so}`, `Học viên D62D ${so}`, `hoc vien d62d ${so}`, cn, NOW);
      if (coLop) {
        const start = addDays(T, -70), lop = intake.createClass(P.admin, { code: `${cn === MB ? 'MB' : 'CP'} D62D-HV-${++so}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
        them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
      }
      const id = them(`INSERT INTO viec_bao_ph (nhan, han, trang_thai, tao_luc, student_id, phu_trach_id) VALUES ('Report 1', ?, 'xong', ?, ?, ?)`, TODAY, NOW, sid, gv);
      them(`INSERT INTO viec_bao_ph_lan (viec_id, ngay, ket_qua, ghi_boi, ghi_luc) VALUES (?, ?, 'da_bao', ?, ?)`, id, TODAY, gv, `${TODAY}T03:00:00.000Z`);
      return `bao-ph:${id}`;
    };
    const mbKhong = viec(MB, false), cpKhong = viec(CP, false), mbCo = viec(MB, true), cpCo = viec(CP, true);
    const tuXem = (xoaNho(), dx.daXongCua(loadPrincipal(gv), {}));
    bang([khoaCua(tuXem.ds), tong(tuXem.dem)], [[mbKhong, cpKhong, mbCo, cpCo].sort(), 4], 'GV tự xem');
    bang(tuXem.ds.filter((v: any) => v.classId == null).length, 2, 'mẫu cần HV không còn lớp');
    const xem = (p: any) => { xoaNho(); const r = dx.daXongCuaNguoi(p, gv, {}); bang(tong(r.dem), r.ds.length, 'số đếm'); return khoaCua(r.ds); };
    const cuaMb = [mbKhong, mbCo].sort(), cuaCp = [cpKhong, cpCo].sort();
    for (const [ten, p, mong] of [['Admin MB', vai(['office_admin', ['MB']]), cuaMb], ['Head MB', HEAD, cuaMb], ['GĐCN MB', vai(['branch_director', ['MB']]), cuaMb],
      ['Admin CP', vai(['office_admin', ['CP']]), cuaCp], ['Head CP', P.cpManager, cuaCp], ['QT', P.admin, [...cuaMb, ...cuaCp].sort()]] as const) bang(xem(p), mong, ten);
  }));

  check('62d-1d · chọn MỘT GV: việc giao tay "Toàn hệ thống" (không chi nhánh, HV, lớp) làm xong vẫn ở Đã xong và số đếm, như lúc đang mở; gắn HV không rõ chi nhánh, hoặc của chi nhánh khác thì không', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]);
    const viec = (cn: number | null, tienDo: string, hv = false) => {
      const id = them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?,?, 'branch_ops', ?,?,?,?,?,?,?)`,
        `D62D-VT-${++so}`, `Việc tay ${so}`, cn, gv, P.admin.userId, TODAY, tienDo, tienDo === 'done' ? `${TODAY}T03:00:00.000Z` : null, NOW);
      if (hv) them('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)', id, one('SELECT id FROM students WHERE branch_id = ?', CP).id, NOW);
      return `mgmt:${id}`;
    };
    const mo1 = viec(null, 'doing'), xong = viec(null, 'done'), mb = viec(MB, 'done'), cp = viec(CP, 'done'), coHv = viec(null, 'done', true);
    assert(mw.viecCuaNguoi(HEAD, gv).items.some((v: any) => v.key === mo1), 'mẫu: Head phải thấy lúc việc đang mở');
    xoaNho(); bang(khoaCua(dx.daXongCua(loadPrincipal(gv), {}).ds), [xong, mb, cp, coHv].sort(), 'GV tự xem');
    for (const [ten, p, mong] of [['Head MB', HEAD, [xong, mb]], ['GĐCN MB', vai(['branch_director', ['MB']]), [xong, mb]], ['Admin MB', vai(['office_admin', ['MB']]), [xong, mb]],
      ['Head CP', P.cpManager, [xong, cp]], ['QT', P.admin, [xong, mb, cp, coHv]]] as const) {
      xoaNho(); const r = dx.daXongCuaNguoi(p, gv, {}); bang([khoaCua(r.ds), tong(r.dem)], [[...mong].sort(), mong.length], ten);
    }
  }));

  check('62d-1e · N549: "Tất cả" = hợp việc của từng người, cùng số đếm: có HV không còn lớp của chi nhánh mình và việc Toàn hệ thống; không lộ HV chi nhánh khác, kể cả với Head kiêm GV chi nhánh kia; chọn chi nhánh thì lọc cả hai', thu(() => {
    const T = week.mondayOf(TODAY) as string, gv = nguoi(['teacher', ['MB', 'CP']]), gvMb = nguoi(['teacher', ['MB']]), tvv = nguoi(['consultant', ['MB']]), qt = nguoi(['system_admin', []]);
    const lop = (cn: number) => { const start = addDays(T, -70); return intake.createClass(P.admin, { code: `${cn === MB ? 'MB' : 'CP'} D62D-TC-${++so}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number; };
    const lopMb = lop(MB), lopCp = lop(CP);
    const hv = (cn: number, coLop: boolean) => {
      const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D62D-${++so}`, `Học viên D62D ${so}`, `hoc vien d62d ${so}`, cn, NOW);
      if (coLop) them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, cn === MB ? lopMb : lopCp, addDays(T, -70), NOW);
      return sid;
    };
    const ph = (ai: number, cn: number, coLop: boolean) => {
      const id = them(`INSERT INTO viec_bao_ph (nhan, han, trang_thai, tao_luc, student_id, phu_trach_id) VALUES ('Report 1', ?, 'xong', ?, ?, ?)`, TODAY, NOW, hv(cn, coLop), ai);
      them(`INSERT INTO viec_bao_ph_lan (viec_id, ngay, ket_qua, ghi_boi, ghi_luc) VALUES (?, ?, 'da_bao', ?, ?)`, id, TODAY, ai, `${TODAY}T03:00:00.000Z`);
      them('INSERT OR REPLACE INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?,?,?,?)', `bao-ph:${id}`, ai, TODAY, cn);   // sổ người làm lúc xong: `gvMb`, `tvv` có việc ở chi nhánh không thuộc về
      return `bao-ph:${id}`;
    };
    const tay = (ai: number, cn: number | null, hvId?: number) => {
      const id = them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?,?, 'branch_ops', ?,?,?,?, 'done', ?,?)`,
        `D62D-TC-${++so}`, `Việc tay ${so}`, cn, ai, P.admin.userId, TODAY, `${TODAY}T03:00:00.000Z`, NOW);
      if (hvId) them('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)', id, hvId, NOW);
      return `mgmt:${id}`;
    };
    /* Việc của `gv` (dạy hai chi nhánh), `gvMb`, `tvv`: đủ nhiều để qua trang. */
    const mb: string[] = [], cp: string[] = [], chung: string[] = [];
    for (let i = 0; i < 8; i++) { mb.push(ph(gv, MB, false), ph(gvMb, MB, false), ph(gv, MB, true)); cp.push(ph(gv, CP, false), ph(gvMb, CP, false), ph(gv, CP, true)); }
    mb.push(tay(gv, MB), ph(tvv, MB, false)); cp.push(tay(gv, CP), ph(tvv, CP, false)); chung.push(tay(gv, null), tay(gvMb, null), tay(tvv, null));
    const gan = tay(gv, null, hv(CP, false)), minhCp = ph(qt, CP, false);   // gắn HV, không rõ chi nhánh · việc của chính Quản trị, HV CP không còn lớp
    const moi = new Set([...mb, ...cp, ...chung, gan, minhCp]), loc = (ds: any[]) => khoaCua(ds.filter((v) => moi.has(v.key)));
    const xep = (...x: string[][]) => x.flat().sort();
    const kiem = nguoi(['manager', ['MB']], ['teacher', ['CP']]), adKiem = nguoi(['office_admin', ['MB']], ['teacher', ['CP']]);
    /** Đi hết các trang của một danh sách (`ai`: một người; không có: "Tất cả"). `null` = 403. */
    const het = (u: number, ai?: number, cn?: number): any[] | null => {
      const p = loadPrincipal(u), ds: any[] = []; let sau: string | undefined, dem = 0;
      do {
        xoaNho(); let r: any;
        try { r = ai ? dx.daXongCuaNguoi(p, ai, { sau, cn }) : dx.daXongPhamVi(p, 'tat-ca', { sau, cn }); } catch (e: any) { if (e?.status === 403 || e?.status === 404) return null; throw e; }
        ds.push(...r.ds); dem = tong(r.dem); sau = r.tiep ?? undefined;
      } while (sau);
      bang([ds.length, new Set(ds.map((v) => v.key)).size], [dem, dem], `${u} ${ai ?? 'Tất cả'} ${cn ?? ''}: số dòng tải hết, số khoá, số đếm`);
      return ds;
    };
    for (const [ten, u, mong, chon] of [['Head MB', HEAD.userId, xep(mb, chung), 3], ['GĐCN MB', nguoi(['branch_director', ['MB']]), xep(mb, chung), 3], ['Head MB kiêm GV CP', kiem, xep(mb, chung), 3],
      ['Admin MB', nguoi(['office_admin', ['MB']]), xep(mb, chung), 2], ['Admin MB kiêm GV CP', adKiem, xep(mb, chung), 2], ['Lead TVV MB', nguoi(['lead_consultant', ['MB']]), xep(mb, chung), 1],
      ['CX MB', nguoi(['cx', ['MB']]), xep(mb, chung), 2], ['Head hai chi nhánh', nguoi(['manager', ['MB', 'CP']]), xep(mb, cp, chung), 3], ['QT', qt, xep(mb, cp, chung, [gan, minhCp]), 3]] as [string, number, string[], number][]) {
      const a = het(u)!; bang(loc(a), mong, ten);
      let so = 0;   // số người chọn được: CX, Admin không chọn TVV; Lead TVV chỉ chọn TVV
      for (const ai of [gv, gvMb, tvv]) { const r = het(u, ai); if (!r) continue; so++; bang(khoaCua(a.filter((v) => moi.has(v.key) && v.ownerId === ai)), loc(r), `${ten}, chọn ${ai}`); }
      bang(so, chon, `${ten}: số người chọn được`);
    }
    const headCp = het(P.cpManager.userId)!; bang(loc(headCp), loc(het(P.cpManager.userId, gv)!), 'Head CP: chỉ `gv` thuộc chi nhánh'); assert(!headCp.some((v) => mb.includes(v.key)), 'Head CP thấy MB');
    for (const [cn, ds] of [[MB, mb], [CP, cp]] as const) {
      bang(loc(het(qt, undefined, cn)!), xep(ds, chung, [gan], cn === CP ? [minhCp] : []), `QT lọc chi nhánh ${cn}`);
      bang([gv, gvMb, tvv].flatMap((ai) => loc(het(qt, ai, cn)!)).sort(), xep(ds, chung, [gan]), `QT chọn từng người, chi nhánh ${cn}`);
    }
    assert(ma(() => dx.daXongPhamVi(loadPrincipal(gv), 'tat-ca', {})) === 403, 'GV xem Tất cả');
    const adMb = vai(['office_admin', ['MB']]), link = (k: string) => ma(() => mo.moViecTheoKhoa(adMb, k));
    bang([link(mb[0]), link(cp[0]) >= 403], [200, true], 'Admin mở bằng link: HV không còn lớp của MB, của CP');
  }));
  check('62d-1f · web: chọn một người thì tab Đã xong cũng gửi chi nhánh đang chọn, như "Tất cả"', () =>
    assert(/if \(branchId && laQuanLy && nguoi !== 'toi'\) qsDx\.set\('branchId'/.test(web('modules/congViec/HoTroHocVienTab.tsx')), 'tham số branchId'));

  check('62d-1g · N549 link việc đã xong của người khác khớp danh sách: Head, GĐCN kiêm GV chi nhánh kia không mở được việc ở đó; vẫn mở được việc của chính mình, việc mình đang theo dõi, việc mình đã giao; CX, QT như cũ', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), bg = banGiaoXong(gv, [MB, CP], 10), key = (c: number) => bg.find((x) => x.cn === c)!.key;
    const mo2 = (u: number) => { const p = loadPrincipal(u); return [MB, CP].map((c) => { const m = ma(() => mo.moViecTheoKhoa(p, key(c))), k = (xoaNho(), khoaCua(dx.daXongCuaNguoi(p, gv, { khoa: key(c) }).ds).length); return [m === 200, k === 1]; }); };
    for (const [ten, u, mong] of [['Head MB', HEAD.userId, [true, false]], ['Head MB kiêm GV CP', nguoi(['manager', ['MB']], ['teacher', ['CP']]), [true, false]], ['GĐCN MB kiêm GV CP', nguoi(['branch_director', ['MB']], ['teacher', ['CP']]), [true, false]],
      ['Head hai chi nhánh', nguoi(['manager', ['MB', 'CP']]), [true, true]], ['CX', nguoi(['cx', ['MB', 'CP']]), [true, true]], ['QT', P.admin.userId, [true, true]]] as [string, number, boolean[]][])
      bang(mo2(u), mong.map((x) => [x, x]), `${ten}: link, danh sách ở MB, CP`);
    /* N273 c7: CX gán một chi nhánh vẫn mở được bằng link việc ở chi nhánh khác (danh sách vẫn theo chi nhánh của mình); Head, GĐCN thì không. */
    for (const [ten, u, mong] of [['CX MB', nguoi(['cx', ['MB']]), [true, true]], ['GĐCN MB', nguoi(['branch_director', ['MB']]), [true, false]], ['Head CP', P.cpManager.userId, [false, true]]] as [string, number, boolean[]][]) bang(mo2(u).map((x) => x[0]), mong, `${ten}: link ở MB, CP`);
    const hd = nguoi(['manager', ['MB']], ['teacher', ['CP']]), p = () => { xoaNho(); return loadPrincipal(hd); }, moCp = () => ma(() => mo.moViecTheoKhoa(p(), key(CP)));
    /* Việc của chính Head ở CP (là GV ở đó). */
    const minh = banGiaoXong(hd, [CP], 10)[0].key; bang(ma(() => mo.moViecTheoKhoa(p(), minh)), 200, 'việc của chính mình ở CP');
    /* Người theo dõi, người đã giao đúng việc đó; người giao việc khác thì không. */
    const vk = them(`INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES ('khai_bac', ?, ?)`, key(CP), NOW); bang(moCp() >= 403, true, 'chưa liên quan');
    const td = them(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('k:khai_bac', ?, ?, 'tay', ?)`, vk, hd, NOW); bang(moCp(), 200, 'đang theo dõi');
    conn.prepare('DELETE FROM viec_theo_doi WHERE id = ?').run(td); bang(moCp() >= 403, true, 'thôi theo dõi');
    conn.prepare('UPDATE viec_khoa SET giao_boi = ?, phu_trach_id = ? WHERE id = ?').run(hd, gv, vk); bang(moCp(), 200, 'mình đã giao');
    conn.prepare('UPDATE viec_khoa SET giao_boi = ? WHERE id = ?').run(P.admin.userId, vk); bang(moCp() >= 403, true, 'người khác giao');
  }));
  check('62d-1g2 · N549 link việc Case đã xong ở chi nhánh khác: Head kiêm GV đang theo dõi Case đó vẫn mở được, không theo dõi thì không', thu(() => {
    const hd = nguoi(['manager', ['MB']], ['teacher', ['CP']]); let v: any;
    for (const { id } of all(`SELECT DISTINCT user_id id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.branch_id = ?`, CP)) {
      xoaNho(); v ??= dx.viecXongCua(loadPrincipal(id), { tu: '2025-01-01', den: TODAY }).find((x: any) => x.caseId && x.ownerId === id && !x.tuGiao && cnDong(x) === CP && !d.giaoCuaDong({ key: x.key })); }
    assert(v, 'mẫu: cần một việc Case đã xong ở CP');
    them(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'teacher'`, v.ownerId, MB, NOW);   // người làm dạy cả MB: Head MB chọn được
    const moCp = () => { xoaNho(); const p = loadPrincipal(hd); return ma(() => mo.moViecTheoKhoa(p, v.key)); };
    bang(moCp() >= 403, true, `không theo dõi (${v.key})`);
    them(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('case', ?, ?, 'tay', ?)`, v.caseId, hd, NOW); bang(moCp(), 200, 'đang theo dõi Case');
  }));
  await checkAsync('62d-1h · N539 ⑯ Admin mở việc giao tay ĐÃ XONG của chi nhánh mình (đúng tập ở Đã xong), chỉ đọc: mọi nút tắt, mọi đường ghi và bình luận 403; việc đang mở, việc tự giao, chi nhánh khác 403; TVV, BPXL, GV khác 403', async () => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), tvv = nguoi(['consultant', ['MB']]), ad = nguoi(['office_admin', ['MB']]), adCp = nguoi(['office_admin', ['CP']]), adKiem = nguoi(['office_admin', ['MB']], ['teacher', ['CP']]);
    const ids: number[] = [], tay = (ai: number, cnv: number | null, tienDo = 'done', giao = P.admin.userId) => { const id = them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?,?, 'branch_ops', ?,?,?,?,?,?,?)`,
      `D62D-AD-${++so}`, `Việc tay ${so}`, cnv, ai, giao, TODAY, tienDo, tienDo === 'done' ? `${TODAY}T03:00:00.000Z` : null, NOW); ids.push(id); return id; };
    const mb = tay(gv, MB), cuaTvv = tay(tvv, MB), chung = tay(gv, null), cp = tay(gv, CP), dang = tay(gv, MB, 'doing'), tuGiao = tay(gv, MB, 'done', gv), viec = [mb, cuaTvv, chung, cp, dang, tuGiao];
    const con = them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, created_at, parent_task_id) VALUES (?, 'Việc con', 'branch_ops', ?,?,?,?, 'doing', ?, ?)`, `D62D-AD-${++so}`, MB, gv, P.admin.userId, TODAY, NOW, mb); ids.push(con);
    const bl = them(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('van_hanh', ?, ?, 'xong rồi', ?)`, mb, gv, NOW); xoaNho();
    try {
      await goiHttp(async (goi) => {
        const doc = async (u: number) => { const ra: number[] = []; for (const id of viec) ra.push((await goi(u, `/mgmt-tasks/${id}`)).status); return ra; };
        const trongDs = (u: number) => { const p = loadPrincipal(u), k = new Set<string>(); let sau: string | undefined; do { xoaNho(); const r: any = dx.daXongPhamVi(p, 'tat-ca', { sau }); for (const v of r.ds) k.add(v.key); sau = r.tiep ?? undefined; } while (sau); return viec.map((id) => (k.has(`mgmt:${id}`) ? 200 : 403)); };
        for (const [ten, u, mong] of [['Admin MB', ad, [200, 200, 200, 403, 403, 403]], ['Admin MB kiêm GV CP', adKiem, [200, 200, 200, 403, 403, 403]], ['Admin CP', adCp, [403, 403, 200, 200, 403, 403]]] as [string, number, number[]][]) {
          bang(trongDs(u), mong, `mẫu danh sách ${ten}`); bang(await doc(u), mong, ten); }
        for (const u of [nguoi(['consultant', ['MB']]), nguoi(['scheduler', ['MB']]), nguoi(['teacher', ['MB']])]) bang(await doc(u), viec.map(() => 403), 'vai khác');
        bang((await goi(ad, `/mgmt-tasks/${con}`)).status, 403, 'việc con đang mở của việc đã xong');
        const xem = (await goi(ad, `/mgmt-tasks/${mb}`)).body; bang(Object.entries(xem.viewer).filter(([k, x]) => x === true && k !== 'viecTay').map(([k]) => k), ['canNhanBan'], 'nút')   /* N639: ai xem được thì nhân bản được, không đụng việc này */;
        const anh = () => JSON.stringify([all('SELECT * FROM tasks WHERE id IN (SELECT value FROM json_each(?))', JSON.stringify(ids)), all(`SELECT * FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, mb), all(`SELECT * FROM viec_binh_luan WHERE loai = 'van_hanh' AND ref_id = ?`, mb), all('SELECT * FROM task_updates WHERE task_id = ?', mb)]), truoc = anh();
        const b = await goi(ad, `/binh-luan/van_hanh/${mb}`); bang([b.status, b.body.chiDoc, b.body.ds.length], [200, true, 1], 'đọc bình luận');
        for (const [m, duong, than] of [['PATCH', `/mgmt-tasks/${mb}`, { title: 'x', phienBan: xem.updatedAt }], ['POST', `/mgmt-tasks/${mb}/update`, { progress: 'doing', nhanh: true, phienBan: xem.updatedAt }], ['DELETE', `/mgmt-tasks/${mb}`, undefined], ['POST', `/mgmt-tasks/${mb}/tu-theo-doi`, {}],
          ['POST', '/mgmt-tasks', { title: 'con', parentTaskId: mb, branchId: MB, assigneeUserId: ad, due: TODAY }], ['PUT', `/giao-viec/van_hanh/${mb}/chu`, { khoi: 'ket_qua', noiDung: 'x', noiDungCu: null }],
          ['POST', `/binh-luan/van_hanh/${mb}`, { noiDung: 'x' }], ['PUT', `/binh-luan/${bl}/cam-xuc/thich`, { bat: true }]] as const) {
          const r = await goi(ad, duong, { m, than }); assert(r.status === 403, `${m} ${duong}: ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`); }
        bang(anh(), truoc, 'dữ liệu không đổi');
        const g = await goi(gv, `/binh-luan/van_hanh/${mb}`, { m: 'POST', than: { noiDung: 'cảm ơn' } }); assert(g.status < 300, `mẫu: người làm vẫn bình luận được (${g.status})`);
      });
    } finally { conn.prepare(`DELETE FROM viec_binh_luan WHERE loai = 'van_hanh' AND ref_id = ?`).run(mb); for (const id of ids.reverse()) for (const b of ['task_history', 'task_updates']) conn.prepare(`DELETE FROM ${b} WHERE task_id = ?`).run(id); for (const id of ids) conn.prepare('DELETE FROM tasks WHERE id = ?').run(id); xoaNho(); }
  });

  await checkAsync('62d-1i · N118, N141 Lead BPXL đọc được đúng việc giao tay của BPXL trong đội mà danh sách có (đang mở và đã xong); việc của GV, TVV, việc tự giao 403; BPXL thường, Lead TVV, GV không mở được; Admin vẫn 403 với việc đang mở', async () => {
    const lead = nguoi(['scheduler', []]), bp = nguoi(['scheduler', ['MB']]), bpCp = nguoi(['scheduler', ['CP']]), gv = nguoi(['teacher', ['MB']]), tvv = nguoi(['consultant', ['MB']]), ids: number[] = [];
    const tay = (ai: number, cnv: number, tienDo: string, giao = P.admin.userId) => { const id = them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?,?, 'branch_ops', ?,?,?,?,?,?,?)`,
      `D62D-LB-${++so}`, `Việc tay ${so}`, cnv, ai, giao, TODAY, tienDo, tienDo === 'done' ? `${TODAY}T03:00:00.000Z` : null, NOW); ids.push(id); return id; };
    try {
      const viec = ['doing', 'done'].flatMap((x) => [tay(bp, MB, x), tay(bpCp, CP, x), tay(gv, MB, x), tay(tvv, MB, x), tay(bp, MB, x, bp)]), mong = [200, 200, 403, 403, 403]; xoaNho();
      await goiHttp(async (goi) => {
        const doc = async (u: number) => { const ra: number[] = []; for (const id of viec) ra.push((await goi(u, `/mgmt-tasks/${id}`)).status); return ra; };
        const ds = new Set<string>(); for (const ai of [bp, bpCp, gv, tvv]) { xoaNho(); try { for (const v of mw.viecCuaNguoi(loadPrincipal(lead), ai).items) ds.add(v.key); } catch (e: any) { if (e?.status !== 403) throw e; } }
        let sau: string | undefined; do { xoaNho(); const r: any = dx.daXongPhamVi(loadPrincipal(lead), 'tat-ca', { sau }); for (const v of r.ds) ds.add(v.key); sau = r.tiep ?? undefined; } while (sau);
        bang(viec.map((id) => (ds.has(`mgmt:${id}`) ? 200 : 403)), [...mong, ...mong], 'mẫu: danh sách của Lead BPXL'); bang(await doc(lead), [...mong, ...mong], 'Lead BPXL mở');
        for (const [ten, u] of [['BPXL cùng chi nhánh', nguoi(['scheduler', ['MB']])], ['GV', nguoi(['teacher', ['MB']])]] as const) bang(await doc(u), viec.map(() => 403), ten);
        bang((await doc(nguoi(['office_admin', ['MB']]))).slice(0, 5), [403, 403, 403, 403, 403], 'Admin, việc đang mở');
        const leadTvv = await doc(nguoi(['lead_consultant', ['CP']])); bang([leadTvv[0], leadTvv[3], leadTvv[5], leadTvv[8]], [403, 403, 403, 403], 'Lead TVV chi nhánh khác');
      });
    } finally { for (const id of ids) conn.prepare('DELETE FROM tasks WHERE id = ?').run(id); xoaNho(); }
  });
  await checkAsync('62d-1l · N554 Lead BPXL làm thay việc giao tay của BPXL trong đội: cờ và kết quả từng đường ghi y như người phụ trách (sửa, hoàn thành, mở lại, bình luận, tệp, việc con, chuyển, Hoàn tác); Lịch sử ghi làm thay ai; người phụ trách có tin; ngoài đội 403, không đổi gì', async () => {
    const lead = nguoi(['scheduler', []]), bp = nguoi(['scheduler', ['MB']]), bp2 = nguoi(['scheduler', ['CP']]), gv = nguoi(['teacher', ['MB']]), tvv = nguoi(['consultant', ['MB']]), giao = nguoi(['manager', ['MB']]), cuoi = one('SELECT COALESCE(MAX(id), 0) m FROM tasks').m;
    const tay = (ai: number, tt = 'doing', o: Record<string, unknown> = {}) => { const c = { code: `D62D-LT-${++so}`, title: `Việc ${so}`, kind: 'branch_ops', branch_id: MB, assignee_user_id: ai, created_by: giao, due_date: addDays(TODAY, 3), progress: tt, completed_at: tt === 'done' ? TODAY : null, created_at: NOW, ...o };
      const id = them(`INSERT INTO tasks (${Object.keys(c).join(', ')}) VALUES (${Object.keys(c).map(() => '?').join(', ')})`, ...Object.values(c)); if (tt !== 'doing') them(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', 'doing', ?, ?, ?)`, id, tt, ai, NOW); return id; };
    const anh = (id: number) => [one('SELECT * FROM tasks WHERE id = ?', id), ...['task_updates', 'task_history'].map((b) => one(`SELECT COUNT(*) n FROM ${b} WHERE task_id = ?`, id).n), ...['viec_binh_luan', 'viec_theo_doi', 'viec_giao_lan', 'viec_ket_qua'].map((b) => one(`SELECT COUNT(*) n FROM ${b} WHERE loai = 'van_hanh' AND ref_id = ?`, id).n), one(`SELECT COUNT(*) n FROM attachments WHERE owner_type = 'task' AND owner_id = ?`, id).n, one('SELECT COUNT(*) n FROM tasks WHERE parent_task_id = ?', id).n];
    try {
      await goiHttp(async (goi) => {
        const doc = async (u: number, id: number) => { xoaNho(); return (await goi(u, `/mgmt-tasks/${id}`)).body; };
        const co = (x: any) => Object.entries(x.viewer ?? {}).filter(([, y]) => y === true).map(([k]) => k).sort(), boHan = (x: string[]) => x.filter((k) => !['canSuaHan', 'deNghiHan', 'canKhan'].includes(k));
        const lech = (x: [string, number][], y: [string, number][]) => x.flatMap(([k, m], i) => (m === y[i][1] ? [] : [`${k} ${m}`]));
        /** Mọi đường ghi của việc giao tay, theo thứ tự một người làm thật; trả mã từng bước. `ban`: phiên bản đọc bằng QT để người bị chặn cũng gửi đúng. */
        const chuoi = async (u: number, id: number) => {
          const ra: [string, number][] = [], b = async () => ({ phienBan: (await doc(P.admin.userId, id)).updatedAt ?? null });
          const g = async (ten: string, duong: string, m: string, than?: any) => { xoaNho(); const r = await goi(u, duong, { m, than }); ra.push([ten, r.status]); return r; };
          const v = `/mgmt-tasks/${id}`, x = `/giao-viec/van_hanh/${id}`, han = addDays(TODAY, 9);
          await g('tên, mô tả', v, 'PATCH', { title: 'Tên mới', note: 'Mô tả mới', ...await b() }); await g('theo dõi', v, 'PATCH', { theoDoiIds: [giao, tvv], ...await b() });
          await g('hạn', v, 'PATCH', { due: han, ...await b() }); await g('đề nghị hạn', `${x}/de-nghi-han`, 'POST', { han, lyDo: 'Chờ phòng' });
          await g('hạng mục', v, 'PATCH', { hangMuc: null, studentIds: [], ...await b() }); await g('lặp', v, 'PATCH', { lap: { kieu: 'tuan', ngay: [1] }, ...await b() }); await g('dừng lặp', `${v}/lap`, 'POST', { dung: true });
          await g('khẩn', `${x}/khan`, 'POST', { khan: true, khanCu: false }); await g('kết quả', `${x}/chu`, 'PUT', { khoi: 'ket_qua', noiDung: 'Đã xếp', noiDungCu: null });
          await g('tệp', '/attachments/link', 'POST', { ownerType: 'task', ownerId: id, url: 'https://example.com/a', displayName: 'Lịch' }); const bl = await g('bình luận', `/binh-luan/van_hanh/${id}`, 'POST', { noiDung: 'Đã gọi' });
          await g('sửa bình luận', `/binh-luan/${bl.body?.id ?? 0}`, 'PATCH', { noiDung: 'Đã gọi lại' }); await g('việc con', '/mgmt-tasks', 'POST', { title: 'Việc con', parentTaskId: id });
          await g('hoàn thành', `${v}/update`, 'POST', { progress: 'done', ...await b() }); await g('hoàn tác', `${v}/update`, 'POST', { progress: 'doing', nhanh: true, ...await b() });
          await g('hoàn thành lại', `${v}/update`, 'POST', { progress: 'done', ...await b() }); await g('sửa khi xong', v, 'PATCH', { note: 'Mô tả sau', ...await b() }); await g('mở lại', `${v}/update`, 'POST', { progress: 'doing', ...await b() });
          await g('dừng', `${v}/update`, 'POST', { progress: 'stopped', reason: 'Thôi', ...await b() }); await g('xoá', v, 'DELETE');
          await g('chuyển', v, 'PATCH', { assigneeUserId: gv, ...await b() }); await g('hoàn tác chuyển', v, 'PATCH', { hoanTacGiao: true, ...await b() });
          return ra;
        };
        const [a, z] = [tay(bp), tay(bp)], [ma, mz] = [tay(bp, 'doing', { source_type: 'tuyen' }), tay(bp, 'doing', { source_type: 'tuyen' })], [mxa, mxz] = [tay(bp, 'done', { source_type: 'tuyen' }), tay(bp, 'done', { source_type: 'tuyen' })], [xa, xz] = [tay(bp, 'done'), tay(bp, 'done')], [da, dz] = [tay(bp, 'stopped'), tay(bp, 'stopped')];
        for (const [i, j] of [[a, z], [ma, mz], [xa, xz], [mxa, mxz], [da, dz]]) { const c = co(await doc(bp, j)), l = co(await doc(lead, i)); assert(c.length > 5, 'mẫu cờ'); bang(boHan(l), boHan(c), `cờ ${j}`);
          bang([l.includes('canSuaHan'), l.includes('deNghiHan'), l.includes('canKhan')], [true, false, false], `Lead đổi hạn thẳng (N133), không Khẩn ${i}`); }
        const cuaBp = await chuoi(bp, z), cuaLead = await chuoi(lead, a); bang(lech(cuaLead, cuaBp), ['hạn 200', 'đề nghị hạn 403'], 'từng đường ghi');
        const mayBp = await chuoi(bp, mz), mayLead = await chuoi(lead, ma); bang(lech(mayLead, mayBp), ['hạn 200', 'đề nghị hạn 403', 'khẩn 403'], 'việc máy sinh');
        const chan = cuaBp.filter(([, m]) => m >= 400).map(([k]) => k); bang(chan, ['hạn', 'hạng mục', 'lặp', 'dừng lặp', 'khẩn', 'dừng', 'xoá'], 'mẫu: người phụ trách không được');
        for (const [i, j] of [[xa, xz], [da, dz]]) for (const [u, id] of [[lead, i], [bp, j]]) { xoaNho(); const r = await goi(u!, `/mgmt-tasks/${id}/update`, { m: 'POST', than: { progress: 'doing' } }); bang([r.status, one('SELECT progress p FROM tasks WHERE id = ?', id).p], [200, 'doing'], 'mở lại việc cũ'); }
        { const r = await goi(lead, `/mgmt-tasks/${da}/update`, { m: 'POST', than: { progress: 'stopped', reason: 'Dừng hẳn', nhanh: true } }); bang(r.status, 200, 'Hoàn tác mở lại việc đã dừng'); }
        /* Lịch sử */
        const x = await doc(bp, a), y = await doc(bp, z), ten = one('SELECT full_name t FROM users WHERE id = ?', bp).t, tenLead = one('SELECT full_name t FROM users WHERE id = ?', lead).t;
        assert(x.updates.length === 4 && x.updates.every((u: any) => u.by === tenLead && u.thay === ten), `cập nhật ${JSON.stringify(x.updates)}`);
        const ls = (v: any) => v.lichSu.filter((l: any) => l.truong !== 'giao').map((l: any) => [l.truong, l.thay ?? null]); bang(ls(x).filter(([k]: any) => k === 'ket_qua'), [['ket_qua', ten]], 'kết quả');
        bang(ls(x).filter(([k]: any) => k === 'assignee_user_id'), [['assignee_user_id', ten], ['assignee_user_id', null]], 'chuyển, hoàn tác chuyển'); assert(ls(x).some(([k, v]: any) => k === 'theo_doi' && v === ten), 'theo dõi');
        assert(!JSON.stringify(y).includes('"thay"') && !JSON.stringify(x).includes('lam_thay'), 'người phụ trách tự làm: không ghi');
        bang([x.dueHistory.map((h: any) => h.thay), (await doc(bp, ma)).updates.every((u: any) => u.thay === ten)], [[ten], true], 'đổi hạn, việc máy sinh');
        /* N133: Lead đổi hạn thẳng, kèm giờ như web gửi; không chuông (N206 Q5, mới hơn); việc đã xong người phụ trách sửa hạn được, web gửi kèm `gio` */
        const h1 = tay(bp); them(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`, h1, tvv, giao, NOW);
        bang((await goi(lead, `/mgmt-tasks/${h1}`, { m: 'PATCH', than: { due: addDays(TODAY, 6), gio: '15:00', gioCu: null } })).status, 200, 'hạn có giờ'); bang([(await doc(bp, h1)).due, (await doc(bp, h1)).gio], [addDays(TODAY, 6), '15:00'], 'hạn mới');
        bang(all(`SELECT DISTINCT user_id u FROM notifications WHERE dedup_key LIKE ? AND user_id IN (?, ?) ORDER BY user_id`, `gv:van_hanh:${h1}:han:%`, bp, tvv).map((r: any) => r.u), [], 'tin đổi hạn');
        const h2 = tay(bp, 'done'); bang((await goi(bp, `/mgmt-tasks/${h2}`, { m: 'PATCH', than: { due: addDays(TODAY, 6), gio: null, gioCu: null } })).status, 200, 'việc đã xong, người phụ trách sửa hạn');
        bang((await goi(bp, `/mgmt-tasks/${h1}`, { m: 'PATCH', than: { gio: '16:00', gioCu: '15:00' } })).status, 403, 'người phụ trách đổi giờ của hạn đang mở');
        /* Tin của người phụ trách */
        const tin = all(`SELECT title t FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, bp, `gv:van_hanh:${a}:%`).map((r: any) => r.t); assert(tin.some((k: string) => k.startsWith(`${tenLead} đã `) && k.includes('mở lại')), `tin ${JSON.stringify(tin)}`);
        const x2 = tay(bp); await goi(lead, `/mgmt-tasks/${x2}/update`, { m: 'POST', than: { progress: 'done' } }); assert(all(`SELECT title t FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, bp, `gv:van_hanh:${x2}:xong:%`).map((r: any) => r.t).join().startsWith(`${tenLead} đã xong`), 'tin xong');
        /* Lead là người giao, người theo dõi: vẫn làm thay, việc của người giao (hạn) không ghi làm thay */
        const cg = tay(bp, 'doing', { created_by: lead }); await goi(lead, `/mgmt-tasks/${cg}`, { m: 'PATCH', than: { due: addDays(TODAY, 5) } }); await goi(lead, `/mgmt-tasks/${cg}/update`, { m: 'POST', than: { progress: 'done' } }); const c = await doc(lead, cg); bang([c.dueHistory[0].thay ?? null, c.updates[0].thay], [null, ten], 'Lead là người giao');
        const td = tay(bp); them(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`, td, lead, giao, NOW); assert(co(await doc(lead, td)).includes('canXong'), 'Lead đang theo dõi');
        /* Ngoài đội */
        const mat = nguoi(['scheduler', []]); conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(mat); const doiVai = nguoi(['scheduler', ['MB']]), nghi = nguoi(['scheduler', ['MB']]);
        const rieng = tay(bp, 'doing', { created_by: bp }), cuaGv = tay(gv), cuaTvv = tay(tvv), cuaNghi = tay(nghi), khung = tay(bp, 'doing', { source_type: 'tuyen', tuyen_loai: 'doi_gv', tuyen_khoa: 987654 }), may = tay(bp, 'doing', { source_type: 'tuyen' }), conGv = tay(gv, 'doing', { source_type: 'tuyen', parent_task_id: khung }), v = tay(bp2), vx = tay(bp2, 'done'), adm = nguoi(['office_admin', ['CP']]); conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(nghi);
        for (const [t2, u, ds] of [['Lead', lead, [rieng, cuaGv, cuaTvv, cuaNghi, khung, conGv]], ['Lead mất vai', mat, [v, vx]], ['BPXL một chi nhánh', doiVai, [v, vx]], ['GV', gv, [v, vx]], ['Admin', adm, [v, vx]]] as [string, number, number[]][]) for (const id of ds) {
          const truoc = anh(id), r = await chuoi(u, id); assert(r.every(([k, m]) => m === 403 || (k === 'sửa bình luận' && m === 404) || (k === 'hoàn tác chuyển' && m === 409)), `${t2} · ${ds.indexOf(id)}: ${JSON.stringify(r.filter(([, m]) => m !== 403))}`); bang(anh(id), truoc, `${t2}: không đổi gì`); }
        /* Dòng ở danh sách: cờ làm thay cùng luật với panel */
        xoaNho(); const ds = new Map(mw.viecCuaNguoi(loadPrincipal(lead), bp).items.map((i: any) => [i.key, i.lamThay])); bang([ds.get(`mgmt:${td}`), ds.get(`mgmt:${may}`), ds.has(`mgmt:${rieng}`)], [true, true, false], 'cờ ở dòng');
      });
    } finally { for (const { id } of all('SELECT id FROM tasks WHERE id > ? ORDER BY id DESC', cuoi)) { for (const b of ['task_history', 'task_updates', 'task_students']) conn.prepare(`DELETE FROM ${b} WHERE task_id = ?`).run(id); for (const b of ['viec_binh_luan', 'viec_theo_doi', 'viec_giao_lan', 'viec_ket_qua']) conn.prepare(`DELETE FROM ${b} WHERE loai = 'van_hanh' AND ref_id = ?`).run(id);
      conn.prepare(`DELETE FROM attachments WHERE owner_type = 'task' AND owner_id = ?`).run(id); conn.prepare(`DELETE FROM yeu_cau_duyet WHERE doi_tuong_loai = 'viec:van_hanh' AND doi_tuong_id = ?`).run(id); conn.prepare('DELETE FROM notifications WHERE dedup_key LIKE ?').run(`gv:van_hanh:${id}:%`); conn.prepare('DELETE FROM tasks WHERE id = ?').run(id); } xoaNho(); }
  });
  check('62d-1m · N118, N133, N141 Lead BPXL làm thay Xếp lịch họp, Nhận thông tin của BPXL trong đội: từng đường ghi như người phụ trách (trừ Khẩn), đổi hạn thẳng, Nhật ký ghi thay ai; BPXL khác 403', () => {
    const lead = nguoi(['scheduler', []]), bp = nguoi(['scheduler', ['MB']]), bpKhac = nguoi(['scheduler', ['CP']]), gv = nguoi(['teacher', ['MB']]), L = one('SELECT full_name t FROM users WHERE id = ?', lead).t, B = one('SELECT full_name t FROM users WHERE id = ?', bp).t;
    const hop = one(`SELECT mp.id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.phan = 'xep_lich' AND mp.trang_thai = 'mo' AND mp.branch_id = ? AND x.attempt_id IS NOT NULL AND mp.phu_trach_id IS NULL ORDER BY mp.id`, MB)?.id; assert(hop, 'mẫu: Xếp lịch họp đang mở');
    const gvs: any = giaoViecMod, chay = (loai: string, uid: number) => { let ra: any; thu(() => {
      const id = loai === 'meeting' ? hop : them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, han, nguoi_luat, tao_luc) VALUES ('doi_gv', ?, ?, ?, ?, ?)`, classId('MB FT 101'), MB, addDays(TODAY, 2), bp, NOW);
      if (loai === 'meeting') { conn.prepare('UPDATE meeting_phan SET nguoi_luat = ? WHERE id = ?').run(bp, id); conn.prepare('DELETE FROM lop_xep_lich').run(); }
      const p = loadPrincipal(uid), khoi = (): any => { xoaNho(); return gvs.xemGiaoViec(P.admin, loai, id); }, buoc: [string, () => unknown][] = [
        ['mô tả', () => gvs.suaMoTa(p, loai, id, { moTa: 'Hẹn tối', moTaCu: null })], ['tên', () => gvs.suaTen(p, loai, id, { ten: 'Tên riêng', tenCu: null })], ['hạn', () => gvs.suaHan(p, loai, id, { han: addDays(TODAY, 8), hanCu: khoi().hanChon })],
        ['theo dõi', () => gvs.themTheoDoi(p, loai, id, { userIds: [gv] })], ['bỏ theo dõi', () => gvs.boTheoDoi(p, loai, id, gv)], ['khẩn', () => gvs.datKhan(p, loai, id, { khan: true, khanCu: false })],
        ['việc con', () => mgm.createMgmtTask(p, { title: 'Gọi phòng', chaLoai: loai, chaId: id, due: TODAY })], ['kết quả', () => ht.suaKhoiChu(p, loai, id, { khoi: 'ket_qua', noiDung: 'Đã xếp', noiDungCu: null })],
        ['hoàn thành', () => ht.hoanThanhViec(p, loai, id, { xong: true })], ['hoàn tác', () => ht.hoanThanhViec(p, loai, id, { xong: false, nhanh: true })], ['chuyển', () => gvs.doiPhuTrach(p, loai, id, { userId: gv, phuTrachCu: null })], ['hoàn tác chuyển', () => gvs.hoanTacGiao(p, loai, id)]];
      xoaNho(); const x = ma(() => gvs.xemGiaoViec(p, loai, id)) === 200 ? gvs.xemGiaoViec(p, loai, id) : {};
      const co = Object.entries(x).filter(([k, y]) => y === true && k !== 'coTheKhan').map(([k]) => k).sort(); ra = { co, khan: x.coTheKhan, ma: buoc.map(([k, f]) => { conn.exec('SAVEPOINT s62'); const m = ma(f); if (m !== 200) conn.exec('ROLLBACK TO s62'); conn.exec('RELEASE s62'); return [k, m]; }), ls: khoi().lichSu }; })(); return ra; };
    for (const loai of ['meeting', 'nhan_tin']) {
      const b = chay(loai, bp), l = chay(loai, lead);
      bang(b.ma.map(([, m]: any) => m), b.ma.map(() => 200), `${loai} mẫu: người phụ trách làm được hết`); bang(l.ma.filter(([, m]: any) => m !== 200), [['khẩn', 403]], `${loai}: Lead`); bang([l.co, l.khan], [b.co, false], `${loai}: cờ`); assert(l.co.includes('coTheSuaHan'), 'hạn thẳng');
      const cua = l.ls.filter((x: any) => x.nguoi === L), khong = cua.filter((x: any) => x.thay !== B).map((x: any) => x.truong); bang(khong, ['phu_trach'], `${loai}: chỉ lần Hoàn tác chuyển (việc đang ở GV) không ghi thay`); assert(cua.length >= 9 && !JSON.stringify(l.ls).includes('lam_thay'), `${loai}: ${cua.length} dòng`);
      assert(!b.ls.some((x: any) => x.thay), `${loai}: người phụ trách tự làm`);
      const k = chay(loai, bpKhac); bang(k.ma.filter(([, m]: any) => m === 200), [], `${loai}: BPXL chi nhánh khác`);
    }
  });
  check('62d-1j · link việc đã xong mở được mọi dòng danh sách của mình có: người làm là TVV (CX, Admin không chọn được TVV), dòng cũ không có trong sổ người làm; chi nhánh khác, GV khác vẫn không', thu(() => {
    const tvv = nguoi(['consultant', ['MB']]), gv = nguoi(['teacher', ['MB']]), cu = banGiaoXong(tvv, [MB], 10)[0].key, khongSo = banGiaoXong(gv, [MB], 10)[0].key;
    conn.prepare('DELETE FROM viec_xong_nguoi WHERE khoa = ?').run(khongSo);
    for (const [ten, p, duoc] of [['Head', HEAD, true], ['CX', vai(['cx', ['MB']]), true], ['Admin', vai(['office_admin', ['MB']]), true], ['QT', P.admin, true], ['Head CP', P.cpManager, false], ['Admin CP', vai(['office_admin', ['CP']]), false], ['GV khác', vai(['teacher', ['MB']]), false], ['TVV khác', vai(['consultant', ['MB']]), false]] as [string, any, boolean][]) {
      const trongDs = (k: string) => { xoaNho(); try { return dx.daXongPhamVi(p, 'tat-ca', { khoa: k }).ds.length > 0; } catch { return false; } };
      bang([trongDs(cu), trongDs(khongSo)], [duoc, duoc], `mẫu danh sách ${ten}`); bang([ma(() => mo.moViecTheoKhoa(p, cu)) === 200, ma(() => mo.moViecTheoKhoa(p, khongSo)) === 200], [duoc, duoc], `link ${ten}`);
    }
    xoaNho(); const d1 = mo.moViecTheoKhoa(vai(['cx', ['MB']]), cu); bang([d1.mine, d1.owner, d1.xong], [false, one('SELECT full_name t FROM users WHERE id = ?', tvv).t, TODAY], 'dòng CX nhận');
  }));

  check('62d-1k · mở một việc giao tay đã xong chỉ đọc đúng việc đó, ra y nguyên dòng của danh sách Đã xong; việc ngoài danh sách thì không có', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), tvv = nguoi(['consultant', ['MB']]), bp = nguoi(['scheduler', ['MB']]), sid = one(`SELECT id FROM students WHERE branch_id = ? ORDER BY id`, CP).id, ngay = (n: number) => `${addDays(TODAY, -n)}T03:00:00.000Z`;
    const ids = [[gv, MB, 1], [gv, CP, 2], [gv, null, 3], [tvv, MB, 4], [bp, MB, 5], [HEAD.userId, MB, 6]].map(([ai, cnv, n]) => them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?,?, 'branch_ops', ?,?,?,?, 'done', ?, ?)`, `D62D-1K-${++so}`, `Việc tay ${so}`, cnv, ai, P.admin.userId, addDays(TODAY, -3), ngay(n!), NOW));
    ids.push(them(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, created_by, due_date, progress, completed_at, created_at) VALUES (?, 'Tự giao', 'branch_ops', ?,?,?,?, 'done', ?, ?)`, `D62D-1K-${++so}`, MB, gv, gv, TODAY, ngay(1), NOW));
    them('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?, ?, ?)', ids[2], sid, NOW);   // Toàn hệ thống mà gắn HV: không rõ chi nhánh
    let co = 0, khong = 0;
    for (const [ten, p] of [['QT', P.admin], ['Head MB', HEAD], ['Head CP', P.cpManager], ['CX', vai(['cx', ['MB']])], ['Admin MB', vai(['office_admin', ['MB']])], ['Lead BPXL', vai(['scheduler', []])], ['Lead TVV', vai(['lead_consultant', ['MB']])]] as [string, any][]) {
      const ds = new Map<string, any>(); let sau: string | undefined; do { xoaNho(); const r: any = dx.daXongPhamVi(p, 'tat-ca', { sau, loai: 'mgmt' }); for (const v of r.ds) ds.set(v.key, v); sau = r.tiep ?? undefined; } while (sau);
      for (const id of ids) { xoaNho(); const mot = dx.dongDaXong(p, `mgmt:${id}`); bang(mot ?? null, ds.get(`mgmt:${id}`) ?? null, `${ten} · việc ${ids.indexOf(id)}`); if (mot) co++; else khong++; }
    }
    assert(co > 8 && khong > 8, `mẫu: ${co} có, ${khong} không`);
  }));

  // ---------------------------------------------------------------- ⑱ Lead TVV chọn TVV ngay ở dòng
  const tuyen: any = await import('../yThuc/tuyen.ts'), baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const T2 = week.mondayOf(TODAY) as string;
  const viecPh = (tvv: number | null, o: Record<string, unknown> = {}) => {
    const start = addDays(T2, -70), LOP = intake.createClass(P.admin, { code: `MB D62D-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D62D-${++so}`, `Học viên D62D ${so}`, `hoc vien d62d ${so}`, MB, NOW, tvv);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, LOP, start, NOW);
    const mid = them(`INSERT INTO discipline_measures (student_id, class_id, kind, status, performed_on, created_at, created_by) VALUES (?,?, 'report_1', 'done', ?, ?, ?)`, sid, LOP, TODAY, NOW, HEAD.userId);
    const cot = { nhan: 'Report 1', han: addDays(TODAY, 3), trang_thai: 'mo', tao_luc: NOW, student_id: sid, measure_id: mid, ...o };
    const id = them(`INSERT INTO viec_bao_ph (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`, ...Object.values(cot));
    return { id, sid, mid, LOP };
  };
  const dong = (p: any, v: { mid: number }) => { xoaNho(); return tuyen.tomTat(tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: String(v.mid) })).dangO; };
  const boLead = () => conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(MB);
  check('62d-18a · HV chưa có TVV: Lead TVV chi nhánh có ô Chọn TVV ở dòng, cả khi mình giữ (vẫn "Bạn") và khi Head giữ; Head như cũ; GVCN, TVV, Lead chi nhánh khác không có', thu(() => {
    boLead(); const lead = vai(['lead_consultant', ['MB']]), leadCp = vai(['lead_consultant', ['CP']]), tvv = vai(['consultant', ['MB']]);
    const cuaLead = viecPh(null, { nguoi_luat: lead.userId }), cuaHead = viecPh(null), coTvv = viecPh(tvv.userId), giao = viecPh(null, { nguoi_luat: lead.userId, phu_trach_id: lead.userId, giao_boi: HEAD.userId, giao_luc: NOW });
    const co = (p: any, v: any) => { let o: any = null; const m = ma(() => { o = dong(p, v); }); return m === 200 ? !!o?.ganTvv : m; };
    bang([co(lead, cuaLead), dong(lead, cuaLead).laToi, co(lead, cuaHead)], [true, true, true], 'Lead');
    bang([co(HEAD, cuaHead), co(HEAD, cuaLead)], [true, false], 'Head như cũ');
    for (const [ten, p] of [['TVV', tvv], ['GVCN', P.coreTeacher], ['Lead CP', leadCp]] as const) for (const v of [cuaLead, cuaHead]) assert(co(p, v) !== true, `${ten} có ô gán`);
    bang([co(lead, coTvv), co(lead, giao)], [false, false], 'có TVV, đã giao tay');
  }));
  await checkAsync('62d-18b · danh sách chỉ TVV của chi nhánh; Lead gán được, Hoàn tác về chưa có TVV; Lead chi nhánh khác không gán được', () => goiHttp(async (goi) => {
    const lead = nguoi(['lead_consultant', ['MB']]), leadCp = nguoi(['lead_consultant', ['CP']]), tvv = nguoi(['consultant', ['MB']]), tvvCp = nguoi(['consultant', ['CP']]), v = viecPh(null, { nguoi_luat: lead });
    const ds = (await goi(lead, `/y-thuc/bao-ph/${v.id}`)).body.ganTvv.ds.map((x: any) => x.id);
    assert(ds.includes(tvv) && !ds.includes(tvvCp) && ds.every((id: number) => one(`SELECT 1 x FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.branch_id = ? AND ur.status = 'active' AND r.key IN ('consultant', 'lead_consultant')`, id, MB)), `danh sách ${ds}`);
    const gan = (u: number, id: number | null) => goi(u, `/students/${v.sid}`, { m: 'PATCH', than: { consultantUserId: id } }).then((r) => r.status), nay = () => one('SELECT consultant_user_id c FROM students WHERE id = ?', v.sid).c;
    assert((await gan(leadCp, tvv)) === 403 && nay() === null, 'Lead CP gán được');
    bang([await gan(lead, tvv), nay()], [200, tvv], 'gán'); assert(!dong(loadPrincipal(lead), v)?.ganTvv, 'gán xong vẫn còn cờ');
    bang([await gan(lead, null), nay(), !!dong(loadPrincipal(lead), v)?.ganTvv], [200, null, true], 'Hoàn tác');
  }));
  check('62d-18c · web: Lead đang giữ việc vẫn có nút Ghi kết quả ở hồ sơ HV', () => {
    assert(/o\.ganTvv && !o\.laToi \? t\('Gán TVV'\)/.test(web('modules/yThuc/DongYtHv.tsx')), 'nút');
  });

  // ---------------------------------------------------------------- ⑭ Hoàn tác câu trả lời khi người hỏi chưa đọc
  const yc: any = await import('../duyet/yeuCau.ts');
  const GV = P.coreTeacher;
  const hoi = (xin: number = GV.userId) => {
    const iv = one(`SELECT iv.id, sc.student_id sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id WHERE iv.status IN ('planned', 'started') AND sc.status != 'done' AND s.branch_id = ?
      AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'xin_y_kien' AND y.doi_tuong_id = iv.id) ORDER BY iv.id LIMIT 1`, MB);
    return { ...iv, id: yc.taoYeuCau(conn, { loai: 'xin_y_kien', doiTuongLoai: 'intervention', doiTuongId: iv.id, hocVienId: iv.sid, nguoiXin: xin, lyDo: 'HV không tiến bộ, nên đổi PA?' }) as number };
  };
  const the = (id: number) => one('SELECT trang_thai tt, tra_loi tl, nguoi_duyet nd FROM yeu_cau_duyet WHERE id = ?', id);
  const tinCua = (id: number) => all(`SELECT dedup_key k, read_at doc FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ? AND user_id = ? ORDER BY id`, id, GV.userId);
  const hanhTrinh = (id: number) => all(`SELECT title FROM journey_events WHERE dedup_key = ? OR dedup_key LIKE ?`, `xin-y-kien:${id}`, `xin-y-kien:${id}:%`).length;
  const lam = <T>(fn: () => T): T => { xoaNho(); return fn(); };
  check('62d-14a · Head trả lời rồi Hoàn tác khi GV chưa đọc: thẻ về chờ, tin và dòng Hành trình gỡ, trả lời lại GV nhận một tin; Hoàn tác của lần Hoàn tác trả đủ', thu(() => {
    const { id } = hoi(), r = lam(() => yc.traLoiYeuCau(HEAD, id, 'Giữ PA thêm 2 tuần'));
    bang([r.coTheHuy, tinCua(id).length, hanhTrinh(id)], [true, 1, 1], 'sau trả lời');
    lam(() => yc.suaTraLoi(HEAD, id, 'Giữ PA thêm 3 tuần')); bang([tinCua(id).length, hanhTrinh(id)], [2, 2], 'sau sửa');
    lam(() => yc.huyQuyetDinh(HEAD, id)); bang([the(id), tinCua(id), hanhTrinh(id)], [{ tt: 'cho', tl: null, nd: null }, [], 0], 'sau Hoàn tác');
    lam(() => yc.boHuyQuyetDinh(HEAD, id)); bang([the(id).tl, tinCua(id).length, hanhTrinh(id)], ['Giữ PA thêm 3 tuần', 2, 2], 'trả lại');
    lam(() => yc.huyQuyetDinh(HEAD, id)); lam(() => yc.traLoiYeuCau(HEAD, id, 'Đổi sang Tutor')); bang([the(id).tl, tinCua(id).length, hanhTrinh(id)], ['Đổi sang Tutor', 1, 1], 'trả lời lại');
  }));
  check('62d-14b · GV đã đọc (tin đầu hoặc tin sửa) thì không Hoàn tác, 409, câu trả lời còn nguyên, vẫn Sửa trả lời được; Head tự hỏi tự trả lời thì Hoàn tác được', thu(() => {
    const huy = (p: any, id: number) => ma(() => yc.huyQuyetDinh(p, id)), doc = (id: number, k: string) => conn.prepare('UPDATE notifications SET read_at = ? WHERE entity_id = ? AND dedup_key LIKE ?').run(NOW, id, k);
    const a = hoi().id; lam(() => yc.traLoiYeuCau(HEAD, a, 'Giữ PA')); doc(a, 'duyet_ket_qua:%');
    bang([huy(HEAD, a), the(a).tl], [409, 'Giữ PA'], 'đã đọc'); lam(() => yc.suaTraLoi(HEAD, a, 'Giữ PA, thêm Tutor')); bang([the(a).tl, huy(HEAD, a)], ['Giữ PA, thêm Tutor', 409], 'sửa sau khi đọc');
    const b = hoi().id; lam(() => yc.traLoiYeuCau(HEAD, b, 'Giữ PA')); lam(() => yc.suaTraLoi(HEAD, b, 'Giữ PA nhé')); doc(b, 'sua_tra_loi:%'); bang(huy(HEAD, b), 409, 'đọc tin sửa');
    const c = hoi(HEAD.userId).id; bang([lam(() => yc.traLoiYeuCau(HEAD, c, 'Tự ghi')).coTheHuy, huy(HEAD, c)], [true, 200], 'tự hỏi');
  }));
  check('62d-14c · GV hỏi, GV khác, Head chi nhánh khác không Hoàn tác được; Đã xử lý chỉ có nút ở thẻ chưa đọc; PA đã huỷ thì không có nút', thu(() => {
    const { id } = hoi(); lam(() => yc.traLoiYeuCau(HEAD, id, 'Giữ PA'));
    for (const p of [GV, P.subjectTeacher, P.cpManager]) bang(ma(() => yc.huyQuyetDinh(p, id)), 403, 'quyền'); bang(the(id).tt, 'da_tra_loi', 'còn nguyên');
    const co = () => lam(() => yc.hopChoDuyet(HEAD, { xem: 'da-xu-ly' })).the.find((x: any) => x.id === id)?.coTheHuy ?? false;
    bang(co(), true, 'chưa đọc'); conn.prepare(`UPDATE notifications SET read_at = ? WHERE dedup_key = ?`).run(NOW, `duyet_ket_qua:${id}`); bang(co(), false, 'đã đọc');
    const x = hoi(); lam(() => yc.traLoiYeuCau(HEAD, x.id, 'Giữ PA')); conn.prepare(`UPDATE case_interventions SET status = 'cancelled' WHERE id = (SELECT doi_tuong_id FROM yeu_cau_duyet WHERE id = ?)`).run(x.id); bang(ma(() => yc.huyQuyetDinh(HEAD, x.id)), 409, 'PA đã huỷ');
  }));
  check('62d-14d · web: gửi trả lời xong có Hoàn tác, nút ở Đã xử lý ghi "Hoàn tác"', () => {
    assert(/\(duyet\|tu-choi\|tra-loi(\|phan)?\)\$/.test(web('modules/duyet/TheYeuCau.tsx')), 'toast');
    for (const f of ['TheYeuCau', 'BangDaXuLy']) assert(/=== 'da_tra_loi' \? t\('Hoàn tác'\) : t\('Huỷ quyết định'\)/.test(web(`modules/duyet/${f}.tsx`)), f);
  });

  // ---------------------------------------------------------------- N550 · mục "Lớp từng dạy" ở Danh sách HV
  const hvl: any = await import('../classes/hocVienLop.ts'), caseMod: any = await import('../cases/cases.ts'), lopSvc: any = await import('../classes/classes.ts'), tq: any = await import('../worklist/tongQuan.ts'), scoreDebt: any = await import('../worklist/scoreDebt.ts'), qv: any = await import('../permissions.ts');
  const { PERMISSIONS: PM }: any = d, FT = classId('MB FT 101');
  const phanCong = (u: number, lop: number, tt = 'active', den: string | null = null) => them(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?, ?, 'reading', 0, '2026-01-05', ?, ?, ?)`, lop, u, den, tt, NOW);
  /** GV `u` bị đổi khỏi lớp `n` ngày trước. */
  const doiGv = (u: number, n: number, lop = FT) => { const tu = addDays(TODAY, -n); phanCong(u, lop, 'ended', addDays(tu, -1));
    them(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, hieu_luc, trang_thai, xem_den, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, 'da_ap', ?, ?, ?)`, lop, u, tu, addDays(tu, 30), P.admin.userId, `${tu}T08:00:00`); };
  /** Lớp không còn bài thi nào chờ chấm (`phanCongCu`). */ const hetBai = () => conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE class_id = ?').run(FT);
  /** Người đang dạy reading ở lớp nhận môn từ `n` ngày trước: ô thi trước đó là của GV cũ (`nguoiGiuO`). */
  const nhanTu = (n: number) => conn.prepare(`UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(addDays(TODAY, -n), FT);
  const hvLop = (lop: number) => one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.archived_at IS NULL ORDER BY e.id`, lop).id as number;
  const caseCua = (u: number, lop = FT, sid = hvLop(lop)) => them(`INSERT INTO sos_cases (student_id, cycle_id, topic, category, status, sos_level, owner_user_id, goc_class_id, created_at, updated_at) VALUES (?, (SELECT MAX(id) FROM learning_cycles WHERE student_id = ?), ?, 'reading', 'in_progress', 1, ?, ?, ?, ?)`, sid, sid, `D62D ${++so}`, u, lop, NOW, NOW);
  const trang = (u: number) => { xoaNho(); return hvl.danhSachHocVienLop(loadPrincipal(u), {}); };
  const mucCu = (u: number) => trang(u).lopChiXem.filter((x: any) => x.conXem).map((x: any) => x.id);
  const moLop = (u: number, lop = FT) => ma(() => lopSvc.classOverview(loadPrincipal(u), lop));
  const GHI = [PM.SCORE_EDIT, PM.SOS_REPORT, PM.SOS_EDIT, PM.CASE_CLOSE, PM.VIOLATION_RECORD, PM.DISCIPLINE_MANAGE, PM.STUDENT_EDIT, PM.SCHEDULE_MOVE, PM.CLASS_ASSIGN_SUBJECT];
  const ghiDuoc = (u: number, lop = FT) => { xoaNho(); const p = loadPrincipal(u); return GHI.filter((q) => qv.can(p, q, { classId: lop, studentId: hvLop(lop), skill: 'reading' }) || qv.can(p, q, { classId: lop })); };

  check('62d-7a · N550 đổi GV: hết 30 ngày mà còn bài chưa chấm hoặc Case của lớp đó thì lớp vẫn ở mục và mở được (chỉ xem); Case xong thì rời, 403; GV lạ, GV chi nhánh khác không thấy; không vào số HV, số lớp', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), la = nguoi(['teacher', ['MB']]), cp = nguoi(['teacher', ['CP']]); nhanTu(40); doiGv(cu, 40);
    conn.prepare('UPDATE assessment_attempts SET deadline_override = ? WHERE class_id = ? AND o_cho_tu IS NOT NULL').run(addDays(TODAY, 2), FT);   // Đợt 63b: bài quá 30 ngày không giữ lớp; hạn còn mới thì còn là việc
    bang([mucCu(cu), moLop(cu), ghiDuoc(cu)], [[FT], 200, []], 'còn bài thi trước ngày đổi chưa chấm'); hetBai();
    bang([mucCu(cu), moLop(cu)], [[], 403], 'hết việc, hết hạn');
    const c = caseCua(cu); bang([mucCu(cu), moLop(cu), ghiDuoc(cu)], [[FT], 200, []], 'còn Case');
    const tr = trang(cu); bang([tr.rows.length, tr.hocVien.length, tr.dem['tat-ca'] ?? 0], [0, 0, 0], 'không tính vào số');
    for (const u of [la, cp]) bang([mucCu(u), moLop(u)], [[], 403], 'GV lạ');
    conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE id = ?`).run(c); bang([mucCu(cu), moLop(cu)], [[], 403], 'xong Case');
  }));
  check('62d-7b · N550 còn việc khác ở lớp cũ (Báo cáo PH) cũng giữ; Case của lớp khác, Case của người khác thì không mở lớp này', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), ban = nguoi(['teacher', ['MB']]), lop2 = one(`SELECT id FROM classes WHERE status = 'active' AND id != ? AND branch_id = ? AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = classes.id AND e.status = 'active') ORDER BY id`, FT, MB).id; doiGv(cu, 40); hetBai();
    caseCua(cu, lop2, hvLop(FT)); caseCua(ban); bang([mucCu(cu), moLop(cu)], [[], 403], 'Case không phải của lớp này, của mình');
    const nv = them(`INSERT INTO nghia_vu (loai, kieu, khoa, chi_nhanh, lop, nguoi, han_goc, han, cap_nhat) VALUES ('bcph', 'bao_cao_ph', ?, ?, ?, ?, ?, ?, ?)`, `viec:bc-ph:${cu}:${FT}:d62d`, MB, FT, cu, addDays(TODAY, -20), addDays(TODAY, -20), NOW);
    bang([mucCu(cu), moLop(cu), ghiDuoc(cu)], [[FT], 200, []], 'còn Báo cáo PH');
    conn.prepare('UPDATE nghia_vu SET xong_luc = ? WHERE id = ?').run(NOW, nv); bang([mucCu(cu), moLop(cu)], [[], 403], 'đã viết xong');
  }));
  await checkAsync('62d-7b2 · N550 xem kéo dài nhờ việc cũ chỉ để ĐỌC trang của lớp: GET lớp 200, không nút giao việc; tạo việc cho lớp hoặc HV lớp đó, ghi vi phạm vẫn bị chặn y như khi hết việc; hồ sơ HV không đổi', async () => {
    const cu = nguoi(['teacher', ['MB']]), sid = hvLop(FT), giu = all('SELECT id, o_cho_tu o FROM assessment_attempts WHERE class_id = ?', FT);
    const viec = { title: 'D62D thử', branchId: MB, classId: FT, studentIds: [], due: addDays(TODAY, 3), assigneeUserId: cu };
    try {
      doiGv(cu, 40); hetBai(); phanCong(cu, one(`SELECT id FROM classes WHERE status = 'active' AND id != ? AND branch_id = ? ORDER BY id`, FT, MB).id);   // còn dạy lớp khác
      await goiHttp(async (goi) => {
        const tao = async (o: any) => { const r = await goi(cu, '/mgmt-tasks', { m: 'POST', than: { ...viec, ...o } }); return [r.status, r.body?.error ?? 'đã tạo']; };
        const thuHet = async () => [await tao({}), await tao({ classId: null, studentIds: [sid] }),
          (await goi(cu, '/violations', { m: 'POST', than: { studentId: sid, classId: FT } })).status, qv.can(loadPrincipal(cu), PM.STUDENT_VIEW, { studentId: sid }), { ...(await goi(cu, `/students/${sid}`)).body?.viewer, lopVe: 0 }];   // `lopVe`: link về lớp, có thêm vì lớp mở được
        const truoc = await thuHet(); bang((await goi(cu, `/classes/${FT}/overview`)).status, 403, 'hết việc');
        const c = caseCua(cu); const o = await goi(cu, `/classes/${FT}/overview`); bang([o.status, o.body.viewer?.khongTask], [200, true], 'còn Case');
        const soCase = async (u: number) => Number(/"soCaseMo":(\d+)/.exec(JSON.stringify((await goi(u, `/classes/${FT}/overview`)).body))?.[1] ?? 0), cs = await soCase(cu);
        bang(cs, await soCase(HEAD.userId), 'số Case đang mở của lớp như Head'); assert(cs > 0, 'mẫu: lớp phải có Case đang mở');
        /* Mọi đường GET của trang lớp: không ghi gì (việc tới hạn đã quét ở lượt của Head) — so số dòng ghi với một đường GET chỉ đọc. `POST /dich` chỉ đọc: theo đúng quyền xem của trang. */
        const duongLop = [...new Set([...fs.readFileSync(path.join(REPO, 'server/src/routes/index.ts'), 'utf8').matchAll(/^api\.get\('(\/classes\/:(?:id|classId)[^':]*|\/ke-hoach-test\/thuong\/:classId)'/gm)].map((m) => m[1].replace(/:\w+/, String(FT))))];
        const ghi = async (u: number, dg: string) => { conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa LIKE 'quet:%'").run(new Date().toISOString(), TODAY);   // lượt quét định kỳ tới giờ giữa chừng không tính là đường GET ghi
          const n0 = one('SELECT total_changes() n').n; const ma1 = (await goi(u, dg)).status; return [ma1, one('SELECT total_changes() n').n - n0]; };
        for (const dg of duongLop) await goi(HEAD.userId, dg);
        const nen = (await ghi(cu, '/hoc-vien-lop'))[1], maGet: number[] = [];
        for (const dg of duongLop) { const [m1, g1] = await ghi(cu, dg); maGet.push(m1); bang(g1, nen, `GET ${dg} có ghi`); }
        assert(duongLop.length > 5 && maGet.filter((m1) => m1 === 200).length > 3, `mẫu: ${duongLop.length} đường, ${maGet}`);
        const td = one('SELECT id, noi_dung c FROM tien_do_lop WHERE class_id = ?', FT) ?? { id: them(`INSERT INTO tien_do_lop (class_id, skill, tuan, noi_dung, ghi_luc) VALUES (?, 'reading', ?, 'x', ?)`, FT, week.mondayOf(TODAY), NOW), c: null }, giaCu = process.env.DICH_GIA; process.env.DICH_GIA = '1';
        const dich = async (u: number) => (await goi(u, '/dich', { m: 'POST', than: { bang: 'tien_do_lop', id: td.id, cot: 'noi_dung', den: 'en' } })).status;
        try { conn.prepare(`UPDATE tien_do_lop SET noi_dung = 'Lớp học chậm một buổi' WHERE id = ?`).run(td.id); bang([await dich(cu), await dich(HEAD.userId), await dich(nguoi(['teacher', ['MB']]))], [200, 200, 403], 'dịch chữ của lớp đang xem được; GV lạ thì không'); }
        finally { if (td.c === null) conn.prepare('DELETE FROM tien_do_lop WHERE id = ?').run(td.id); else conn.prepare('UPDATE tien_do_lop SET noi_dung = ? WHERE id = ?').run(td.c, td.id); if (giaCu === undefined) delete process.env.DICH_GIA; else process.env.DICH_GIA = giaCu; }
        bang(await thuHet(), truoc, 'đường ghi'); assert(/Không tìm thấy lớp/.test(JSON.stringify(truoc[0])) && /không thuộc chi nhánh/.test(JSON.stringify(truoc[1])) && (truoc[2] as number) === 403, `mẫu: phải bị chặn ${JSON.stringify(truoc)}`);
        conn.prepare('DELETE FROM sos_cases WHERE id = ?').run(c);
      });
    } finally {
      conn.prepare('DELETE FROM teacher_assignments WHERE user_id = ?').run(cu); conn.prepare('DELETE FROM doi_phan_cong WHERE nguoi_cu = ?').run(cu);
      for (const x of giu) conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ? WHERE id = ?').run(x.o, x.id); xoaNho();
    }
  });
  check('62d-7b3 · N550 GV không còn dạy lớp nào vẫn thấy đúng số Case ở lớp cũ như GV bị đổi mà còn dạy lớp khác (trong 30 ngày, và quá hạn còn Case); hết quyền xem, GV lạ, GV chi nhánh khác không thấy Case nào', thu(() => {
    const khac = one(`SELECT id FROM classes WHERE status = 'active' AND id != ? AND branch_id = ? ORDER BY id`, FT, MB).id, sid = hvLop(FT); caseCua(HEAD.userId);
    const cs = caseMod, xem = (u: number) => [{ classId: FT }, {}, { studentId: sid }, { branchId: MB }].map((f) => { xoaNho(); return cs.listCases(loadPrincipal(u), f).rows.filter((r: any) => r.homeClassId === FT).map((r: any) => r.id).sort((x: number, y: number) => x - y); });
    for (const [ngay, giu] of [[5, false], [40, true]] as const) {
      const [a, b] = [nguoi(['teacher', ['MB']]), nguoi(['teacher', ['MB']])]; for (const u of [a, b]) doiGv(u, ngay); phanCong(b, khac); hetBai(); if (giu) for (const u of [a, b]) caseCua(u);
      const xa = xem(a), xb = xem(b); bang(xa, xb, `${ngay} ngày: không lớp nào = còn lớp khác`); if (giu) { assert(xa[0].length > 1, 'mẫu: lớp phải có Case'); xoaNho(); bang(xa[0], cs.listCases(HEAD, { classId: FT }).rows.map((r: any) => r.id).sort((x: number, y: number) => x - y), 'như Head'); }
      if (giu) { conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE owner_user_id IN (?, ?)`).run(a, b); bang(xem(a), [[], [], [], []], 'hết quyền xem'); }
    }
    for (const c1 of ['MB', 'CP']) bang(xem(nguoi(['teacher', [c1]])), [[], [], [], []], `GV lạ ${c1}`);
  }));
  check('62d-7b4 · N550, N225, N287: bài chưa chấm chỉ giữ lớp cũ khi còn là việc của mình: Head chuyển cho người đang dạy, hoặc giao người khác, thì hết xem lớp; trả lại, còn bài khác, hoặc giao đúng mình thì vẫn xem; quyền chấm theo người giữ, không đổi', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), moi = nguoi(['teacher', ['MB']]), khac = nguoi(['teacher', ['MB']]); hetBai();
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = '2025-12-31' WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(FT); phanCong(moi, FT); nhanTu(40); doiGv(cu, 40);
    const o = all(`SELECT a.id, a.kind, kp.id ky, substr(kp.week_start, 1, 10) tuan FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'reading' JOIN report_periods kp ON kp.id = k.planned_period_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent') AND kp.week_start BETWEEN '2026-01-05' AND ? ORDER BY kp.week_start DESC, a.id`, FT, addDays(TODAY, -42));
    const cho = (x: any) => { conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ?, deadline_override = ? WHERE id = ?').run(x.tuan, addDays(TODAY, 2), x.id); conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`).run(x.id); };   // hạn còn mới: vẫn là việc (Đợt 63b)
    for (const x of o) cho(x);   // chỉ lấy bài thật sự là việc chấm ở Công việc (`conBaiCham` hỏi cùng luật)
    const viec = new Set((xoaNho(), scoreDebt.scoreDebtCells(HEAD, TODAY, null, [FT])).filter((c: any) => c.skill === 'reading' && c.userId === cu).map((c: any) => c.attemptId)), ds = o.filter((x: any) => viec.has(x.id)); hetBai();
    const [a, b] = [ds[0], ds.find((x: any) => x.tuan !== ds[0]?.tuan)]; assert(a && b, 'mẫu: cần hai tuần thi trước ngày đổi');
    const chuyen = (x: any) => conn.prepare(`INSERT INTO doi_nguoi_cham (class_id, mon, tuan, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, ?)`).run(FT, x.tuan, HEAD.userId, NOW);
    const xem = () => [mucCu(cu), moLop(cu)], cham = (x: any) => [cu, moi, khac].map((u) => { xoaNho(); return qv.can(loadPrincipal(u), PM.SCORE_EDIT, { classId: FT, skill: 'reading', attemptId: x.id }); });
    cho(a); bang(xem(), [[FT], 200], 'còn bài của mình'); bang(cham(a).slice(0, 1), [true], 'chấm được bài của mình');
    chuyen(a); bang([xem(), cham(a)[0]], [[[], 403], false], 'chuyển cho người đang dạy');
    conn.prepare('DELETE FROM doi_nguoi_cham WHERE class_id = ?').run(FT); bang(xem(), [[FT], 200], 'trả lại');
    cho(b); chuyen(a); bang([xem(), cham(b)[0]], [[[FT], 200], true], 'còn bài tuần khác'); chuyen(b); bang(xem(), [[], 403], 'chuyển hết');
    conn.prepare('DELETE FROM doi_nguoi_cham WHERE class_id = ?').run(FT); conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE id = ?').run(b.id);
    const vk = them(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc) VALUES ('cham', ?, ?, ?, ?, ?, ?)`, `score:${FT}|${a.kind}|p${a.ky}|u${cu}`, NOW, khac, MB, HEAD.userId, NOW);
    bang(xem(), [[], 403], 'giao người khác'); conn.prepare('UPDATE viec_khoa SET phu_trach_id = ? WHERE id = ?').run(cu, vk); bang(xem(), [[FT], 200], 'giao đúng mình');
    conn.prepare('UPDATE viec_khoa SET phu_trach_id = ? WHERE id = ?').run(khac, vk); caseCua(cu); bang(xem(), [[FT], 200], 'đã giao bài đi, còn Case');
    conn.prepare('UPDATE doi_phan_cong SET hieu_luc = ? WHERE nguoi_cu = ?').run(addDays(TODAY, -5), cu); conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE owner_user_id = ?`).run(cu); bang(xem(), [[FT], 200], 'trong 30 ngày: vẫn xem như N68');
  }));
  await checkAsync('62d-7b5 · N550 người chỉ còn xem lớp nhờ việc cũ: khối bình luận ở việc của người khác chỉ đọc (Case, Phối hợp SOS, Xử lý vi phạm, Trao đổi với PH), khớp đường gửi; trong 30 ngày và người đang dạy như cũ; web: chỉ đọc thì không có Sửa, Xoá', async () => {
    const cu = nguoi(['teacher', ['MB']]), gan = nguoi(['teacher', ['MB']]), sid = hvLop(FT), giu = all('SELECT id, o_cho_tu o FROM assessment_attempts WHERE class_id = ?', FT), nay = one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, FT).u;
    const bo: [string, number][] = [];
    try {
      doiGv(cu, 40); doiGv(gan, 5); hetBai(); for (const u of [cu, gan]) bo.push(['sos_cases', caseCua(u)]);
      const cuaNay = caseCua(nay); bo.push(['sos_cases', cuaNay]);
      const viec: [string, number][] = [['case', cuaNay]], tim = (loai: string, sql: string) => { const id = one(sql, FT)?.id; if (id) viec.push([loai, id]); };
      tim('phoi_hop', `SELECT x.id FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active' WHERE e.class_id = ? ORDER BY x.id LIMIT 1`);
      tim('xu_ly', `SELECT d.id FROM discipline_measures d WHERE d.class_id = ? ORDER BY d.id LIMIT 1`);
      tim('bao_ph', `SELECT v.id FROM viec_bao_ph v JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' WHERE e.class_id = ? ORDER BY v.id LIMIT 1`); xoaNho();
      await goiHttp(async (goi) => {
        let doc = 0;
        for (const [loai, id] of viec) for (const [ten, u] of [['quá 30 ngày, còn Case', cu], ['trong 30 ngày', gan], ['GVCN đang dạy', nay]] as [string, number][]) {
          const g = await goi(u, `/binh-luan/${loai}/${id}`); if (g.status !== 200) continue;
          const r = await goi(u, `/binh-luan/${loai}/${id}`, { m: 'POST', than: { noiDung: `D62D thử ${++so}` } });
          bang([g.body.chiDoc, r.status], g.body.chiDoc ? [true, 403] : [false, r.status < 300 ? r.status : 200], `${ten} · ${loai}`); if (u === cu) doc += g.body.chiDoc ? 1 : 0;
        }
        const c = await goi(cu, `/binh-luan/case/${cuaNay}`); bang([c.status, c.body.chiDoc], [200, true], 'Case của GV khác: đọc được, không ô viết'); assert(doc > 0, 'mẫu');
        bang((await goi(gan, `/binh-luan/case/${cuaNay}`)).body.chiDoc, false, 'trong 30 ngày');
        /* Bình luận cũ của chính mình: không mời Sửa, Xoá khi đường ghi đã chặn. */
        const bl = them(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'lúc còn dạy', ?)`, cuaNay, cu, NOW), d1 = (await goi(cu, `/binh-luan/case/${cuaNay}`)).body.ds.find((x: any) => x.id === bl);
        bang([d1.cuaToi, d1.xoaDuoc, (await goi(cu, `/binh-luan/${bl}`, { m: 'PATCH', than: { noiDung: 'x' } })).status, (await goi(cu, `/binh-luan/${bl}`, { m: 'DELETE' })).status], [false, false, 403, 403], 'bình luận cũ của mình');
        const cua = bo[0][1]; bang((await goi(cu, `/binh-luan/case/${cua}`)).body.chiDoc, false, 'Case của mình: viết được');
      });
    } finally {
      conn.prepare(`DELETE FROM viec_binh_luan WHERE noi_dung LIKE 'D62D thử%' OR noi_dung = 'lúc còn dạy'`).run(); conn.prepare(`DELETE FROM notifications WHERE body LIKE 'D62D thử%'`).run();
      for (const [b, id] of bo) conn.prepare(`DELETE FROM ${b} WHERE id = ?`).run(id);
      for (const u of [cu, gan]) { conn.prepare('DELETE FROM teacher_assignments WHERE user_id = ?').run(u); conn.prepare('DELETE FROM doi_phan_cong WHERE nguoi_cu = ?').run(u); }
      for (const x of giu) conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ? WHERE id = ?').run(x.o, x.id); xoaNho();
    }
  });
  check('62d-7b6 · N550 GV hết vai ở chi nhánh của lớp cũ: không mở được lớp thì mục "Lớp từng dạy" không có dòng đó (đổi GV, lớp kết thúc); còn vai thì có', thu(() => {
    const gv = nguoi(['teacher', ['MB', 'CP']]), sid = hvLop(FT), hetVai = (u: number, tt: string) => conn.prepare(`UPDATE user_roles SET status = ? WHERE user_id = ? AND branch_id = ?`).run(tt, u, MB), muc = (u: number) => [trang(u).lopChiXem.map((x: any) => x.id), moLop(u)];
    for (const ngay of [5, 40]) { conn.prepare('DELETE FROM teacher_assignments WHERE user_id = ?').run(gv); conn.prepare('DELETE FROM doi_phan_cong WHERE nguoi_cu = ?').run(gv); doiGv(gv, ngay); hetBai(); caseCua(gv, FT, sid);
      bang(muc(gv), [[FT], 200], `${ngay} ngày, còn vai`); hetVai(gv, 'ended'); bang(muc(gv), [[], 403], `${ngay} ngày, hết vai ở MB`); hetVai(gv, 'active'); }
    const kt = nguoi(['teacher', ['MB', 'CP']]); phanCong(kt, FT); conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${addDays(TODAY, -10)}T03:00:00.000Z`, FT);
    bang(muc(kt), [[FT], 200], 'lớp kết thúc, còn vai'); hetVai(kt, 'ended'); const [m, k] = muc(kt); bang(m, k === 200 ? [FT] : [], 'lớp kết thúc, hết vai: có dòng khi và chỉ khi mở được');
  }));
  check('62d-7c · N550 lớp kết thúc: ở mục 30 ngày, còn Case thì giữ tiếp, hết cả hai thì rời; vẫn mở được lớp như N71', thu(() => {
    const gv = nguoi(['teacher', ['MB']]), sid = hvLop(FT); phanCong(gv, FT);
    bang([trang(gv).rows.map((r: any) => r.id), trang(gv).lopChiXem.length], [[FT], 0], 'đang dạy');
    const kt = (n: number) => conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${addDays(TODAY, -n)}T03:00:00.000Z`, FT);
    kt(30); const l = trang(gv).lopChiXem; bang([l.map((x: any) => [x.id, x.den, x.conXem]), trang(gv).rows.length], [[[FT, TODAY, true]], 0], 'trong hạn');
    kt(31); bang([mucCu(gv), moLop(gv)], [[], 200], 'hết hạn, hết việc');
    const c = caseCua(gv, FT, sid); bang(mucCu(gv), [FT], 'hết hạn, còn Case'); conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE id = ?`).run(c); bang(mucCu(gv), [], 'xong Case');
  }));
  check('62d-7d · N550 dạy lại lớp cũ: chỉ một dòng ở phần trên; HV chuyển đi thì lớp đang dạy vẫn ở phần trên, lớp mới của HV không vào mục', thu(() => {
    const gv = nguoi(['teacher', ['MB']]), sid = hvLop(FT); doiGv(gv, 5); bang(mucCu(gv), [FT], 'vừa bị đổi');
    phanCong(gv, FT); caseCua(gv, FT, sid); const co = () => [trang(gv).rows.map((r: any) => r.id), trang(gv).lopChiXem.length]; bang(co(), [[FT], 0], 'dạy lại');
    const moi = one(`SELECT id FROM classes WHERE status = 'active' AND is_fast_track = 1 AND id != ? AND branch_id = ? ORDER BY id`, FT, MB).id;
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(addDays(TODAY, -40), sid, FT); them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`, sid, moi, addDays(TODAY, -40), NOW);
    bang([co(), moLop(gv, moi)], [[[FT], 0], 403], 'HV chuyển lớp');
  }));
  check('62d-7e · N550 "Lớp của tôi": lớp từng dạy (đã kết thúc, đã bị đổi) tách với lớp chưa dạy mà còn việc; web: hai nơi cùng tên mục, không còn "Lớp cũ"', thu(() => {
    const gv = nguoi(['teacher', ['MB']]); doiGv(gv, 40); xoaNho(); bang(tq.lopTungDayCuaGv(loadPrincipal(gv)), [FT], 'đã bị đổi');
    phanCong(gv, FT); xoaNho(); bang(tq.lopTungDayCuaGv(loadPrincipal(gv)), [], 'dạy lại');
    const la = nguoi(['teacher', ['MB']]); xoaNho(); bang(tq.lopTungDayCuaGv(loadPrincipal(la)), [], 'GV lạ');
    for (const f of ['modules/students/StudentsPage.tsx', 'modules/congViec/LopCuaToi.tsx']) { const s = web(f); assert(/t\('Lớp từng dạy'\)/.test(s) && !/t\('Lớp cũ'\)/.test(s), f); }
  }));
}
