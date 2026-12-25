/**
 * PHÉP KIỂM ĐỢT 32b (N459, N463 ③ — chủ SP 25/12): người viết Báo cáo PH theo cột, theo HV. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot32bTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nĐợt 32b · người viết Báo cáo PH theo cột, theo HV');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const { migratePrDot32b } = await import('../migrate/prDot32b.ts');
  const { demoToday }: any = await import('../demoConfig.ts');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tat = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  let so = 0;
  /** Tài khoản thử tạo trong giao dịch của ca (cuộn lại cùng ca). */
  const taiKhoan = (ten: string, role = 'teacher', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot32b.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot32b-${ten}`, fullName: `DOT32B ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const dongCua = (u: number, f: Record<string, unknown> = {}) => { xoaNho(); return (mw.myWork(loadPrincipal(u), f).items ?? []) as any[]; };

  /* Một việc Báo cáo PH của seed: GV `A` giữ các cột `cotA` ở lớp `cid`, đợt `dot`. */
  const viecBc = dongCua(P.mbManager.userId, { nguoi: 'tat-ca' }).find((x) => x.group === 'bao_cao_ph' && /^bc-ph:\d+:\d+:/.test(x.key));
  assert(viecBc, 'seed: cần một việc Báo cáo PH ở MB');
  const [, g0, l0, ...d0] = viecBc.key.split(':') as string[], A = Number(g0), cid = Number(l0), dot = d0.join(':');
  const luat = () => { const d = bc.dotCuaLop(bc.docLop(cid), demoToday()).ds.find((x: any) => x.ma === dot); return bc.nguoiPhanDot(bc.dongPcBc([cid]), d, demoToday()) as Map<string, { id: number }[]>; };
  const cotA = [...luat()].filter(([, ds]) => ds.some((x) => x.id === A)).map(([k]) => k);

  // ---------------------------------------------------------------- 1 · luật một ô
  check('D32b-1 · Luật một ô: đổi riêng HV → đổi của cột → theo luật; phần khác và HV khác không động', () => {
    const A = { id: 1, ten: 'A' }, B = { id: 2, ten: 'B' }, C = { id: 3, ten: 'C' }, D = { id: 4, ten: 'D' };
    const luat = new Map([['L', [A, B]], ['W2', [A]]]);
    const ai = (doi: unknown[], phan: string, hv: number | null) => dm.nguoiVietO(luat, doi, phan, hv).map((x: any) => x.id).join();
    const cot = { ...C, phan: 'L', hv: null }, rieng = { ...D, phan: 'L', hv: 7 };
    assert(ai([], 'L', null) === '1,2' && ai([], 'L', 7) === '1,2', 'chưa đổi: hai GV cùng cột như luật');
    assert(ai([cot], 'L', null) === '3' && ai([cot], 'L', 7) === '3' && ai([cot], 'W2', 7) === '1', 'đổi cột L: một người giữ cả cột, W2 không đổi');
    assert(ai([rieng], 'L', 7) === '4' && ai([rieng], 'L', 8) === '1,2' && ai([rieng], 'L', null) === '1,2', 'đổi riêng HV 7: cột không đổi');
    assert(ai([cot, rieng], 'L', 7) === '4' && ai([rieng, cot], 'L', 8) === '3', 'có cả hai mức: riêng thắng cột, không theo thứ tự dòng');
    assert(ai([{ ...D, phan: 'chung', hv: null }], 'chung', 7) === '4' && ai([], 'chung', 7) === '', 'phần luật không có ai: vẫn giao được');
  });
  // ---------------------------------------------------------------- 2 · migrate
  /** Ghi đè cũ (trước Đợt 32b): `viec_khoa` của GV theo luật trỏ sang người khác, kèm một người theo dõi và một dòng lịch sử. */
  const ghiDeCu = (gv: number, toi: number, theoDoi: number, luc = '2026-01-05T03:00:00.000Z', ma = dot) => {
    const id = conn.prepare("INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc) VALUES ('bc_ph', ?, ?, ?, 1, ?, ?) RETURNING id")
      .get(`bc-ph:${gv}:${cid}:${ma}`, luc, toi, P.mbManager.userId, luc).id as number;
    conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, luc) VALUES ('k:bc_ph', ?, ?, ?)").run(id, theoDoi, luc);
    conn.prepare("INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('bc_ph', ?, 'phu_trach', NULL, ?, ?, ?)").run(id, String(toi), P.mbManager.userId, luc);
    return id;
  };
  const dongNguoi = () => tat('SELECT phan, student_id AS hv, user_id AS u, giao_boi AS boi, luc FROM bao_cao_ph_nguoi WHERE class_id = ? AND dot = ? ORDER BY phan, student_id', cid, dot);
  const chup = () => JSON.stringify(['bao_cao_ph_nguoi', 'viec_khoa', 'viec_theo_doi', 'viec_giao_lan', 'viec_mo_ta', 'notifications'].map((b) => tat(`SELECT * FROM ${b} ORDER BY rowid`)));

  check('D32b-2 · Migrate: ghi đè cũ → đúng các cột GV đó giữ; người theo dõi, lịch sử theo sang người viết; không sinh tin; chạy lần hai không đổi gì', () => thu(() => {
    const C = taiKhoan('nhan').userId as number, T = taiKhoan('theodoi').userId as number, tin = mot('SELECT COUNT(*) AS n FROM notifications').n;
    const id = ghiDeCu(A, C, T), ghi: string[] = [];
    migratePrDot32b(conn, ghi);
    assert(ghi.length === 1 && cotA.length > 0, JSON.stringify(ghi));
    assert(dongNguoi().map((x) => x.phan).sort().join() === [...cotA].sort().join() && dongNguoi().every((x) => x.u === C && x.hv === null && x.boi === P.mbManager.userId && x.luc.startsWith('2026-01-05')), JSON.stringify(dongNguoi()));
    const k = mot('SELECT khoa, phu_trach_id AS pt, giao_boi AS boi FROM viec_khoa WHERE id = ?', id);
    assert(k.khoa === `bc-ph:${C}:${cid}:${dot}` && k.pt === null && k.boi === null, JSON.stringify(k));
    assert(mot("SELECT 1 AS c FROM viec_theo_doi WHERE ref_id = ? AND loai = 'k:bc_ph' AND user_id = ?", id, T) && mot("SELECT moi FROM viec_giao_lan WHERE ref_id = ? AND loai = 'bc_ph'", id).moi === String(C), 'theo dõi, lịch sử không theo sang');
    assert(mot('SELECT COUNT(*) AS n FROM notifications').n === tin, 'migrate sinh tin');
    const truoc = chup(), lai: string[] = [];
    migratePrDot32b(conn, lai);
    assert(!lai.length && chup() === truoc, `lần hai còn đổi: ${lai}`);
  }));

  check('D32b-3 · Migrate: người được giao đã nghỉ việc → về theo luật; hai người cùng cột đều đã đổi → lần giao sau giữ cột; đợt không còn → khép lại', () => thu(() => {
    const C = taiKhoan('nghi').userId as number, D = taiKhoan('sau').userId as number, B = taiKhoan('cungday').userId as number;
    conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(C);
    ghiDeCu(A, C, D);
    migratePrDot32b(conn, []);
    assert(!dongNguoi().length && !mot("SELECT 1 AS c FROM viec_khoa WHERE loai = 'bc_ph' AND phu_trach_id IS NOT NULL"), JSON.stringify(dongNguoi()));
    conn.prepare("DELETE FROM viec_theo_doi WHERE loai = 'k:bc_ph'").run();   // id `viec_khoa` dùng lại
    conn.prepare("DELETE FROM viec_khoa WHERE loai = 'bc_ph' AND khoa = ?").run(`bc-ph:${A}:${cid}:${dot}`);
    const cotSao = tat('PRAGMA table_info(teacher_assignments)').map((x) => x.name).filter((x) => x !== 'id');
    conn.prepare(`INSERT INTO teacher_assignments (${cotSao.join()}) SELECT ${cotSao.map((x) => (x === 'user_id' ? B : x)).join()} FROM teacher_assignments WHERE class_id = ? AND user_id = ?`).run(cid, A);
    xoaNho();
    const E = taiKhoan('truoc').userId as number;
    ghiDeCu(A, E, D, '2026-01-05T03:00:00.000Z'); ghiDeCu(B, D, E, '2026-01-06T03:00:00.000Z'); ghiDeCu(A, E, D, '2026-01-07T03:00:00.000Z', 'thang:2020-01');
    migratePrDot32b(conn, []);
    assert(dongNguoi().length === cotA.length && dongNguoi().every((x) => x.u === D), `lần giao sau thắng: ${JSON.stringify(dongNguoi())}`);
    assert(!mot("SELECT 1 AS c FROM viec_khoa WHERE loai = 'bc_ph' AND phu_trach_id IS NOT NULL") && !mot("SELECT 1 AS c FROM bao_cao_ph_nguoi WHERE dot = 'thang:2020-01'"), 'ghi đè của đợt không còn phải khép lại');
  }));
}
