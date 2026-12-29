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
}
