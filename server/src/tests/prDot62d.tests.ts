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
  await checkAsync('62d-15b · đường API: BPXL nhận `sosMuc` ở cả hai lối vào trang, `sos` / `sosDem` vẫn null, không chữ Case, PA; `goc=sos` 403; GV không nhận `sosMuc`', () => goiHttp(async (goi) => {
    const b = nguoi(['scheduler', ['MB']]);
    const dem = await goi(b, '/hoc-vien-lop?kem=sos-dem'), bangSos = await goi(b, '/hoc-vien-lop?kem=sos');
    bang([dem.status, dem.body.sosDem, bangSos.status, bangSos.body.sos], [200, null, 200, null], 'cổng Case');
    assert(dem.body.sosMuc.rows.length > 0, 'không có mức SOS'); bang(bangSos.body.sosMuc, dem.body.sosMuc, 'vào thẳng tab Đang SOS');
    assert(!/"cases"|"nhanXet"|"nguyenNhan"|"lienHe"/.test(JSON.stringify(dem.body.sosMuc)), 'lộ nội dung Case');
    assert((await goi(b, '/hoc-vien-lop?goc=sos')).status === 403, 'goc=sos');
    assert(!('sosMuc' in (await goi(P.coreTeacher.userId, '/hoc-vien-lop?kem=sos-dem')).body), 'GV nhận sosMuc');
  }));
  check('62d-15c · web: số trên tab Đang SOS đọc cùng tập mức SOS', () => {
    assert(/const soSos = mucSos \?/.test(web('modules/students/StudentsPage.tsx')), 'soSos');
  });

  // ---------------------------------------------------------------- ⑯ Admin xem Đã xong như Head, trừ Case
  type Goi = Parameters<Parameters<typeof goiHttp>[0]>[0];
  /** Mọi dòng của một danh sách Đã xong (đi hết các trang). */
  const hetDong = async (goi: Goi, u: number, qs: string) => {
    const co = new Map<string, any>(); let dem: any = null;
    /* Gom thêm theo từng lớp: "Xem thêm" có thể rơi một dòng ở mép trang (lỗi có trước: sắp bằng localeCompare, cắt bằng <). */
    for (const lop of ['', ...(all('SELECT id FROM classes WHERE branch_id = ?', MB).map((c) => `&lop=${c.id}`))]) {
      let sau: string | null = null;
      do { const r: any = await goi(u, `/my-work/da-xong?${qs}${lop}${sau ? `&sau=${encodeURIComponent(sau)}` : ''}`); if (r.status !== 200) return { ma: r.status, ds: [] as any[], dem }; for (const v of r.body.ds) co.set(v.key, v); dem ??= r.body.dem; sau = r.body.tiep; } while (sau);
    }
    return { ma: 200, ds: [...co.values()], dem };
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
    assert(/else if \(laQuanLy && nguoi !== 'toi'\) \{ qsDx\.set\('nguoi', nguoi\)/.test(tab) && !/qsDx\.set\('loai', 'score'\)/.test(tab), 'tham số');
    const diem = { group: 'score', key: 'score:1' };
    bang(d.tabCuaAdmin([diem], { 'y-thuc': 2, 'tat-ca': 3, khong: 0 }).includes('y-thuc') || d.TAB_CV.some((k: string) => d.tabCuaAdmin([diem], { [k]: 1 }).includes(k)), true, 'mục của việc đã xong');
    bang(d.tabCuaAdmin([diem], { [d.TAB_CV[0]]: 0 }).join(), d.TAB_ADMIN.join(), 'mục trống');
    assert(/anNguoi && !it\.xong/.test(web('modules/congViec/DanhSachViec.tsx')), 'người làm');
  });
}
