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
  const nv: any = await import('../classes/nguoiVietBc.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const tdBc: any = await import('../classes/theoDoiBcPh.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');
  const { migratePrDot32b } = await import('../migrate/prDot32b.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');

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

  // ---------------------------------------------------------------- 3 · đổi người, Hoàn tác, quyền, số đếm
  const QL = P.mbManager.userId as number;
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const trang = (u = QL) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(u), cid, dot); };
  /** Người viết từng ô theo trang Báo cáo PH: `phần|HV` → các id. */
  const oNguoi = (t = trang()): Map<string, string> => new Map(t.em.filter((e: any) => !e.bo).flatMap((e: any) => t.phan.filter((x: any) => !e.khong[x.khoa])
    .map((x: any) => [`${x.khoa}|${e.id}`, e.nguoi[x.khoa] ? String(e.nguoi[x.khoa].id) : x.nguoi.map((g: any) => g.id).join()] as [string, string])));
  const khacO = (a: Map<string, string>, b: Map<string, string>) => [...b].filter(([k, v]) => a.get(k) !== v).map(([k]) => k);
  const doi = (u: number, phan: string, hv: number | null, moi: number | null, nguoiCu: number | null) => { xoaNho(); return nv.doiNguoiViet(loadPrincipal(u), cid, { dot, phan, studentId: hv, userId: moi, nguoiCu }) as { luot: number }; };
  const hoan = (u: number, luot: number) => { xoaNho(); return nv.doiNguoiViet(loadPrincipal(u), cid, { dot, hoanTac: luot }) as { luot: number }; };
  const viet = (u: number, phan: string, hv: number) => ma(() => bc.luuBaoCaoPh(loadPrincipal(u), cid, { dot, phan, studentId: hv, muc: {}, chu: 'Ghi thử' }));
  const k1 = cotA[0], k2 = cotA[1];
  const hvCua = (phan: string) => [...oNguoi().keys()].filter((k) => k.startsWith(`${phan}|`)).map((k) => Number(k.split('|')[1]));
  /** Mọi nơi đếm theo người = số HV còn thiếu ở ô người đó giữ: Công việc, sổ nghĩa vụ (Phân tích GV); Theo dõi Báo cáo PH nêu cùng tên với trang. */
  const khopSo = (ds: number[]) => {
    const t = trang(), o = oNguoi(t), thieuCua = (u: number) => t.em.filter((e: any) => !e.bo && t.phan.some((x: any) => o.get(`${x.khoa}|${e.id}`)?.split(',').includes(String(u)) && e.o[x.khoa] !== 'du')).length;
    for (const u of ds) {
      const dong = dongCua(u).filter((x) => x.key === `bc-ph:${u}:${cid}:${dot}`);
      assert(dong.length === (thieuCua(u) ? 1 : 0) && (dong[0]?.count ?? 0) === thieuCua(u), `Công việc của ${u}: ${dong.map((x) => x.count)} ≠ ${thieuCua(u)}`);
      xoaNho(); const no = xb.nghiaVuBcPh([mot('SELECT branch_id AS b FROM classes WHERE id = ?', cid).b], demoToday(), '2020-01-01').filter((x: any) => x.classId === cid && x.dot === dot && x.userId === u && !x.xong);
      assert(no.length === (thieuCua(u) ? 1 : 0), `sổ nghĩa vụ của ${u}: ${no.length}`);
    }
    xoaNho(); const p = loadPrincipal(QL), d = tdBc.dongTheoDoiBcPh([mot('SELECT branch_id AS b FROM classes WHERE id = ?', cid).b], demoToday()).find((x: any) => x.lop.some((l: any) => l.id === cid && l.dot?.ma === dot));
    assert(d, 'seed: đợt phải có dòng Theo dõi');
    const ten = new Map<number, string>(tat('SELECT id, full_name AS ten FROM users').map((r) => [r.id, r.ten]));
    for (const x of tdBc.panelDotBc(p, d.key).lop.find((l: any) => l.id === cid).thieu) {
      const mong = new Set(t.em.filter((e: any) => !e.bo && !e.khong[x.khoa] && e.o[x.khoa] !== 'du').flatMap((e: any) => o.get(`${x.khoa}|${e.id}`)!.split(',').filter(Boolean).map((u: string) => ten.get(Number(u)))));
      assert(x.ai.length === mong.size && x.ai.every((n: string) => mong.has(n)), `Theo dõi · ${x.khoa}: ${x.ai} ≠ ${[...mong]}`);
    }
  };

  check('D32b-4 · Đổi một cột: đúng cột đó đổi, cột khác của cùng GV và cột người khác không động; quyền viết, Công việc, Theo dõi, Phân tích theo người mới; về mặc định trả như cũ', () => thu(() => {
    assert(k1 && k2, 'seed: GV cần giữ hai cột');
    const C = taiKhoan('nhan').userId as number, dau = oNguoi(), hv = hvCua(k1)[0];
    khopSo([A, C]);
    doi(QL, k1, null, C, null);
    const sau = oNguoi(), khac = khacO(dau, sau);
    assert(khac.length === hvCua(k1).length && khac.every((k) => k.startsWith(`${k1}|`) && sau.get(k) === String(C)), `ô đổi: ${khac}`);
    assert(viet(C, k1, hv) === 200 && viet(C, k2, hvCua(k2)[0]) === 403 && viet(A, k1, hv) === 403 && viet(A, k2, hvCua(k2)[0]) === 200, 'quyền viết theo người mới');
    khopSo([A, C]);
    const phan = trang().phan.find((x: any) => x.khoa === k1);
    assert(phan.doi && phan.luat.some((g: any) => g.id === A) && trang(C).phan.filter((x: any) => x.cuaToi).map((x: any) => x.khoa).join() === k1, 'đầu cột');
    doi(QL, k1, null, null, C);
    assert(!khacO(dau, oNguoi()).length && !dongNguoi().length && ma(() => trang(C)) === 403, 'về mặc định');
    khopSo([A, C]);
  }));

  check('D32b-5 · Đổi riêng một HV: cột và HV khác không động; đổi cả cột sau đó giữ dòng riêng; về mặc định của HV thì theo cột', () => thu(() => {
    const C = taiKhoan('rieng').userId as number, D = taiKhoan('cot').userId as number, dau = oNguoi(), [h1, h2] = hvCua(k1);
    assert(h1 && h2, 'seed: cột cần hai HV');
    doi(QL, k1, h1, C, null);
    assert(khacO(dau, oNguoi()).join() === `${k1}|${h1}`, `chỉ một ô đổi: ${khacO(dau, oNguoi())}`);
    assert(viet(C, k1, h1) === 200 && viet(C, k1, h2) === 403 && viet(A, k1, h1) === 403 && viet(A, k1, h2) === 200, 'quyền từng ô');
    xoaNho(); const ph = bc.phanBaoCaoPh(loadPrincipal(A), cid, dot, k1);
    assert(ph.em.find((e: any) => e.id === h1).viet === false && ph.em.find((e: any) => e.id === h1).nguoi.id === C && ph.em.find((e: any) => e.id === h2).viet === true, 'panel viết: từng HV');
    xoaNho(); assert(bc.phanBaoCaoPh(loadPrincipal(QL), cid, dot, k1).em.every((e: any) => e.viet === true), 'Head / QT viết thay được ô của mọi HV, kể cả HV đã giao riêng');
    khopSo([A, C]);
    doi(QL, k1, null, D, null);
    assert(oNguoi().get(`${k1}|${h1}`) === String(C) && oNguoi().get(`${k1}|${h2}`) === String(D), 'đổi cột: HV đổi riêng giữ người riêng');
    khopSo([A, C, D]);
    doi(QL, k1, h1, null, C);
    assert(oNguoi().get(`${k1}|${h1}`) === String(D), 'HV về mặc định = theo cột');
    /* Chọn đúng người vốn viết theo mức dưới = về mặc định, không để lại dòng. */
    doi(QL, k1, h1, D, null);
    assert(dongNguoi().length === 1 && dongNguoi()[0].hv === null, JSON.stringify(dongNguoi()));
  }));

  check('D32b-6 · Hoàn tác từng mức: trả đúng người trước đó (kể cả người đã đổi trước), Hoàn tác được chính lần Hoàn tác; người khác đổi xen giữa → 409, không ghi gì', () => thu(() => {
    const C = taiKhoan('ht1').userId as number, D = taiKhoan('ht2').userId as number, dau = oNguoi(), h1 = hvCua(k1)[0];
    const r1 = doi(QL, k1, null, C, null), sau1 = oNguoi(), r2 = doi(QL, k1, null, D, C), r3 = doi(QL, k1, h1, C, null);
    hoan(QL, r3.luot); assert(oNguoi().get(`${k1}|${h1}`) === String(D), 'Hoàn tác HV');
    const r4 = hoan(QL, r2.luot); assert(!khacO(sau1, oNguoi()).length, 'Hoàn tác cột về người đã đổi trước');
    hoan(QL, r4.luot); assert(oNguoi().get(`${k1}|${h1}`) === String(D), 'Hoàn tác của Hoàn tác');
    const chan = chup();
    assert(ma(() => hoan(QL, r1.luot)) === 409 && chup() === chan, 'lượt cũ đã bị đổi tiếp → 409');
    assert(ma(() => doi(QL, k1, null, C, null)) === 409 && ma(() => doi(QL, k1, null, A, C)) === 409 && ma(() => doi(QL, k1, h1, A, D)) === 409 && chup() === chan, 'hai người đổi cùng lúc: người sau 409');
    assert(ma(() => hoan(QL, 999999999)) === 404 && ma(() => nv.doiNguoiViet(loadPrincipal(QL), cid, { dot, phan: k1, userId: C })) === 400, 'lượt lạ 404, thiếu người cũ 400');
    doi(QL, k1, null, null, D); assert(!khacO(dau, oNguoi()).length, 'về mặc định');
  }));

  check('D32b-7 · Quyền: Head, Admin chi nhánh, Quản trị đổi được; GV, TVV, Admin chi nhánh khác 403; người đã nghỉ, phần / HV / đợt lạ 400; người viết nghỉ việc thì về mức dưới', () => thu(() => {
    const C = taiKhoan('q').userId as number, admin = taiKhoan('admin', 'office_admin').userId as number, xa = taiKhoan('adminxa', 'office_admin', 'CP').userId as number, tvv = taiKhoan('tvv', 'consultant').userId as number, h1 = hvCua(k1)[0];
    const xem = (u: number) => ma(() => nv.chonNguoiViet(loadPrincipal(u), cid, dot, k1, null));
    for (const u of [A, C, tvv, xa]) assert(ma(() => doi(u, k1, null, C, null)) === 403 && xem(u) === 403, `người ${u} phải 403`);
    for (const u of [QL, admin, P.admin.userId]) { const r = doi(u, k1, null, C, null); assert(xem(u) === 200, 'mở được hộp'); hoan(u, r.luot); }
    assert(ma(() => doi(QL, 'khong_co', null, C, null)) === 400 && ma(() => doi(QL, k1, 999999999, C, null)) === 400 && ma(() => nv.doiNguoiViet(loadPrincipal(QL), cid, { dot: 'thang:2020-01', phan: k1, userId: C, nguoiCu: null })) === 400, 'dữ liệu lạ');
    doi(QL, k1, null, C, null); doi(QL, k1, h1, tvv, null);
    conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(tvv);
    assert(oNguoi().get(`${k1}|${h1}`) === String(C), 'người riêng nghỉ việc → về cột');
    conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(C);
    assert(oNguoi().get(`${k1}|${h1}`)!.split(',').includes(String(A)) && ma(() => doi(QL, k1, null, C, null)) === 400, 'người của cột nghỉ việc → về luật; không chọn được người đã nghỉ');
    khopSo([A]);
  }));

  check('D32b-8 · Danh sách chọn: đang dạy kèm cột đang giữ, từng dạy kèm ngày thôi, người về mặc định, người đang đổi ở đúng mức', () => thu(() => {
    const C = taiKhoan('ds').userId as number, cu = taiKhoan('tungday').userId as number, h1 = hvCua(k1)[0];
    conn.prepare("INSERT INTO teacher_assignments (user_id, class_id, skill, effective_from, effective_to, status, created_at) VALUES (?, ?, 'listening', '2025-01-06', '2025-03-03', 'ended', '2025-01-06T00:00:00.000Z')").run(cu, cid);
    const xem = (em: number | null = null) => { xoaNho(); return nv.chonNguoiViet(loadPrincipal(QL), cid, dot, k1, em); };
    const h = xem(), a = h.dangDay.find((x: any) => x.id === A);
    assert(a && a.cot.join() === trang().phan.filter((x: any) => cotA.includes(x.khoa)).map((x: any) => x.ngan).join(), JSON.stringify(h.dangDay));
    assert(h.tungDay.some((x: any) => x.id === cu && x.den === '2025-03-02') && !h.tungDay.some((x: any) => h.dangDay.some((y: any) => y.id === x.id)), JSON.stringify(h.tungDay));
    assert(h.nguoiCu === null && h.macDinh.some((x: any) => x.id === A), 'chưa đổi');
    doi(QL, k1, null, C, null);
    assert(xem().nguoiCu === C && xem(h1).nguoiCu === null && xem(h1).macDinh.map((x: any) => x.id).join() === String(C), 'HV theo cột đã đổi');
  }));

  check('D32b-9 · Dòng Công việc: hộp nêu các cột đang giữ; đổi là đổi mọi cột của dòng; Hoàn tác trả đủ; "Về mặc định" chỉ khi đã đổi; hai người cùng đổi → 409', () => thu(() => {
    const C = taiKhoan('dong').userId as number, D = taiKhoan('dong2').userId as number, dau = oNguoi(), khoa = `bc-ph:${A}:${cid}:${dot}`;
    const hop = (k: string) => { xoaNho(); return ghiDe.xemHopGhiDe(loadPrincipal(QL), 'bc_ph', k); }, giao = (b: object) => { xoaNho(); return ghiDe.doiGhiDe(loadPrincipal(QL), 'bc_ph', b); };
    assert(hop(khoa).tieuDe === `Viết Báo cáo PH · ${trang().phan.filter((x: any) => cotA.includes(x.khoa)).map((x: any) => x.ngan).join(' · ')}` && hop(khoa).phuTrach === null, hop(khoa).tieuDe);
    const r = giao({ khoa, userId: C, phuTrachCu: null });
    assert(r.khoa === `bc-ph:${C}:${cid}:${dot}` && hop(r.khoa).phuTrach.id === C && cotA.every((k) => hvCua(k).every((h) => oNguoi().get(`${k}|${h}`) === String(C))), 'mọi cột đổi theo');
    assert(!dongCua(A).some((x) => x.key === khoa) && dongCua(C).some((x) => x.key === r.khoa && x.kyNang?.length === cotA.length), 'người cũ hết dòng, người mới có dòng ghi đủ cột');
    assert(ma(() => giao({ khoa, userId: D, phuTrachCu: null })) === 409, 'dòng cũ còn mở ở máy khác: 409');
    giao({ khoa: r.khoa, hoanTac: true, luot: r.luot });
    assert(!khacO(dau, oNguoi()).length && !dongNguoi().length, 'Hoàn tác');
    khopSo([A, C]);
  }));

  check('D32b-10 · Mở việc: người cũ hết ô mở link cũ thấy "Đã giao cho …", chỉ xem; người theo dõi đi theo việc; về mặc định thì người thôi viết hết quyền', () => thu(() => {
    const C = taiKhoan('mo').userId as number, xem = taiKhoan('xem').userId as number, B = taiKhoan('b').userId as number, khoa = (u: number) => `bc-ph:${u}:${cid}:${dot}`;
    const mo = (u: number, k: string) => { xoaNho(); return moViecTheoKhoa(loadPrincipal(u), k); }, ghi = (b: object) => { xoaNho(); return ghiDe.doiGhiDe(loadPrincipal(QL), 'bc_ph', b); };
    const r1 = ghi({ khoa: khoa(A), userId: B, phuTrachCu: null }); xoaNho();
    td.themTheoDoiViec(loadPrincipal(QL), 'bc_ph', r1.khoa, { userIds: [xem] });
    const r2 = ghi({ khoa: r1.khoa, userId: C, phuTrachCu: B });
    for (const u of [A, B]) for (const k of [khoa(u), r2.khoa]) { const d = mo(u, k); assert(d.key === khoa(C) && /DOT32B MO/.test(d.daGiaoCho) && d.chiXem && !d.doiNguoi, `${u} · ${k}: ${JSON.stringify([d.key, d.daGiaoCho, d.chiXem])}`); }
    assert(mo(C, r2.khoa).mine && ma(() => td.docTheoDoiViec(loadPrincipal(xem), 'bc_ph', r2.khoa)) === 200, 'người mới, người theo dõi');
    assert(ma(() => mo(taiKhoan('la').userId, r2.khoa)) >= 403, 'người lạ');
    ghi({ khoa: r2.khoa, userId: null, phuTrachCu: C });
    assert(ma(() => mo(C, r2.khoa)) >= 403 && ma(() => mo(B, r2.khoa)) >= 403 && mo(A, khoa(A)).mine, 'về mặc định');
    assert(ma(() => td.docTheoDoiViec(loadPrincipal(xem), 'bc_ph', khoa(A))) === 200, 'theo dõi theo về');
  }));

  // ---------------------------------------------------------------- 4 · tin ở chuông (mục 9)
  const tin = (u: number) => tat("SELECT title, body, nhom, duong, han, read_at AS doc, loai FROM (SELECT n.*, CASE WHEN n.cua_ban THEN 'viec' ELSE 'biet' END AS nhom FROM notifications n) WHERE user_id = ? AND dedup_key LIKE 'bc-ph-nguoi:%' ORDER BY id", u);
  const docTin = (u: number) => conn.prepare("UPDATE notifications SET read_at = '2026-01-05T03:00:00.000Z' WHERE user_id = ? AND read_at IS NULL").run(u);
  const ngan = (k: string) => trang().phan.find((x: any) => x.khoa === k).ngan as string;
  const DOT = dm.nhanDotBc(bc.dotCuaLop(bc.docLop(cid), demoToday()).ds.find((x: any) => x.ma === dot), demoToday()), LOP = mot('SELECT code FROM classes WHERE id = ?', cid).code;

  check('D32b-11 · Tin: người nhận "Việc mới · Báo cáo PH {cột} · {đợt} · {lớp}" mở đúng dòng; người thôi "Việc chuyển sang {tên}: …"; đổi ba cột ở ba lần là ba tin (Đợt 92); trả hết ô khi chưa đọc thì gỡ', () => thu(() => {
    const C = taiKhoan('tin').userId as number, ten = mot('SELECT full_name AS t FROM users WHERE id = ?', C).t, cot = trang().phan.map((x: any) => x.khoa).slice(0, 3) as string[];
    const truoc = tin(A).length;
    doi(QL, k1, null, C, null);
    assert(tin(C).length === 1 && tin(C)[0].title === `Việc mới · Báo cáo PH ${ngan(k1)} · ${DOT} · ${LOP}` && tin(C)[0].duong === `/cong-viec?viec=${encodeURIComponent(`bc-ph:${C}:${cid}:${dot}`)}` && tin(C)[0].han, JSON.stringify(tin(C)));
    assert(tin(A).length === truoc + 1 && tin(A)[truoc].title === `Việc chuyển sang ${ten}: Báo cáo PH ${ngan(k1)} · ${DOT} · ${LOP}` && tin(A)[truoc].loai === 'doi_nguoi', JSON.stringify(tin(A)));
    for (const k of cot.filter((x) => x !== k1)) doi(QL, k, null, C, null);
    const ba = [k1, ...cot.filter((x) => x !== k1)];
    assert(JSON.stringify(tin(C).map((x: any) => x.title)) === JSON.stringify(ba.map((k) => `Việc mới · Báo cáo PH ${ngan(k)} · ${DOT} · ${LOP}`)), JSON.stringify(tin(C)));
    assert(!tat("SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bc-ph-nguoi:%'", QL).length, 'người bấm không nhận tin');
    for (const k of new Set([k1, ...cot])) doi(QL, k, null, null, C);
    assert(!tin(C).length && tin(A).length === truoc, `trả hết khi chưa đọc: ${JSON.stringify([tin(C), tin(A)])}`);
  }));

  check('D32b-12 · Tin: đổi riêng một HV thêm tên HV; về mặc định sau khi đọc: người theo luật và người thôi đều có tin; Hoàn tác trước khi đọc gỡ, sau khi đọc gửi câu rút việc; người bấm tự nhận thì không có tin', () => thu(() => {
    const C = taiKhoan('tin2').userId as number, h1 = hvCua(k1)[0], tenHv = trang().em.find((e: any) => e.id === h1).ten, viec = `Báo cáo PH ${ngan(k1)} · ${DOT} · ${LOP}`;
    const r0 = doi(QL, k1, h1, C, null);
    assert(tin(C)[0].title === `Việc mới · Báo cáo PH ${ngan(k1)} (${tenHv}) · ${DOT} · ${LOP}`, tin(C)[0].title);
    hoan(QL, r0.luot); assert(!tin(C).length && !tin(A).length, 'Hoàn tác khi chưa đọc: gỡ tin cả hai');
    const r1 = doi(QL, k1, null, C, null); docTin(C); docTin(A);
    const r2 = hoan(QL, r1.luot);
    assert(tin(C).at(-1).title === dm.tinRutViec.hoanTac(viec) && !tin(C).at(-1).doc && tin(A).at(-1).title === dm.tinRutViec.veLai(viec), JSON.stringify([tin(C), tin(A)]));
    hoan(QL, r2.luot); docTin(C); docTin(A);
    doi(QL, k1, null, null, C);
    const tenA = mot('SELECT full_name AS t FROM users WHERE id = ?', A).t;
    assert(tin(A).at(-1).title === `Việc mới · ${viec}` && !tin(A).at(-1).doc && tin(C).at(-1).title.startsWith('Việc chuyển sang ') && tin(C).at(-1).title.includes(tenA), JSON.stringify([tin(A).at(-1), tin(C).at(-1)]));
    const n = tin(QL).length; doi(QL, k1, null, QL, null); assert(tin(QL).length === n, 'người bấm tự nhận: không tin');
  }));

  check('D32b-12b · Đợt 92: tin đã đọc không bật lại, lần sau là tin riêng; đổi qua đổi lại thì người đã thôi không còn tin giao việc chưa đọc của ô đó, tin của ô khác y nguyên; Hoàn tác chỉ đụng tin của lần đó', () => thu(() => {
    const C = taiKhoan('tin3').userId as number, D = taiKhoan('tin4').userId as number, k2 = trang().phan.map((x: any) => x.khoa).find((k: string) => k !== k1) as string;
    const het = (u: number) => tat("SELECT * FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bc-ph-nguoi:%' ORDER BY id", u), viec = (k: string) => `Việc mới · Báo cáo PH ${ngan(k)} · ${DOT} · ${LOP}`;
    doi(QL, k1, null, C, null); docTin(C); const dau = JSON.stringify(het(C));
    const r = doi(QL, k2, null, C, null);
    assert(JSON.stringify(het(C).slice(0, 1)) === dau && het(C).length === 2 && het(C)[1].title === viec(k2) && !het(C)[1].read_at, JSON.stringify(het(C)));
    hoan(QL, r.luot); assert(JSON.stringify(het(C)) === dau, `Hoàn tác lần sau: ${JSON.stringify(het(C))}`);
    doi(QL, k1, null, D, C); doi(QL, k2, null, D, null); const haiD = het(D);
    assert(haiD.length === 2, JSON.stringify(haiD));
    doi(QL, k1, null, C, D);
    assert(JSON.stringify(het(D)) === JSON.stringify(haiD.slice(1)), `D chỉ còn tin của ô đang viết: ${JSON.stringify(het(D))}`);
    doi(QL, k1, null, D, C); doi(QL, k1, null, C, D);
    assert(het(D).length === 1 && het(C).filter((x: any) => !x.read_at && x.title.startsWith('Việc mới')).length <= 1, JSON.stringify([het(C), het(D)]));
    doi(QL, k2, null, null, D); assert(!het(D).length, `D thôi hết: ${JSON.stringify(het(D))}`);
  }));
  check('D32b-13 · Web: ô của mình xét theo TỪNG HV — HV đã giao người khác viết riêng không tính; quản lý viết được thì mọi ô', () => {
    const A = { id: 1, ten: 'A' }, B = { id: 2, ten: 'B' }, cot = { khoa: 'writing1', nguoi: [A], duocGiao: false };
    const thuong = { nguoi: {} }, rieng = { nguoi: { writing1: B } }, khac = { nguoi: { listening: B } };
    assert(dm.nguoiCuaO(cot, thuong)[0] === A && dm.nguoiCuaO(cot, rieng)[0] === B && dm.nguoiCuaO(cot, khac)[0] === A, 'người của ô');
    assert(dm.oMinhViet(cot, thuong, 1) && !dm.oMinhViet(cot, rieng, 1) && dm.oMinhViet(cot, rieng, 2) && !dm.oMinhViet(cot, thuong, 2) && !dm.oMinhViet(cot, thuong, null), 'ô của mình');
    assert(dm.oMinhViet({ ...cot, duocGiao: true }, rieng, 9), 'quản lý viết hộ');
  });
  check('D32b-14 · Tốc độ: mở hộp chọn, đổi cả cột, đổi riêng một HV, Hoàn tác ≤ trần câu SQL', () => thu(() => {
    const C = taiKhoan('do').userId as number, p = loadPrincipal(QL);
    const dem = (tran: number, ten: string, fn: () => any, ghi = true) => { xoaNho(); let n = 0; const r = chayTrongRequest(ghi ? 'POST' : 'GET', () => { const c0 = soCauSql(), x = fn(); n = soCauSql() - c0; return x; }); console.log(`    đo ${ten}: ${n} câu`); assert(n <= tran, `${ten}: ${n} câu > ${tran}`); return r; };
    dem(TRAN_GHI_LO.chonNguoiVietBc, 'mở hộp chọn', () => nv.chonNguoiViet(p, cid, dot, k1, null), false);
    const r = dem(TRAN_GHI_LO.doiNguoiVietBc, 'đổi cả cột', () => nv.doiNguoiViet(p, cid, { dot, phan: k1, userId: C, nguoiCu: null }));
    dem(TRAN_GHI_LO.doiNguoiVietBc, 'đổi riêng một HV', () => nv.doiNguoiViet(p, cid, { dot, phan: k1, studentId: hvCua(k1)[0], userId: A, nguoiCu: null }));
    dem(TRAN_GHI_LO.doiNguoiVietBc, 'Hoàn tác', () => nv.doiNguoiViet(p, cid, { dot, hoanTac: r.luot }));
  }));
}
