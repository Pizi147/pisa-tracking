/**
 * PHÉP KIỂM ĐỢT 14 (N359 ② ③, N360, N368 ④, N369 — chủ SP 23/12): Admin đổi người viết Báo cáo PH · lớp cũ, HV cũ ở cuối · GV tìm và xem HV cùng chi nhánh ·
 * cảm xúc bình luận · ảnh đại diện. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

/** N368 ④: các đường GET của trang Hồ sơ HV được bật quyền xem cùng chi nhánh — thêm / bớt đường phải sửa ở đây. */
const DUONG_MO_CA_CN = [
  'get /attempts/:id', 'get /attachments', 'get /attachments/:id/download', 'get /students/:id/violations', 'get /students/:id/y-thuc',
  'get /violations/:id', 'get /y-thuc/xu-ly/:id', 'get /y-thuc/tra-lai/:id', 'get /y-thuc/bao-ph/:id', 'get /regular/attempts/:id',
  'get /students/:id/lo-trinh', 'get /lo-trinh/:cycleId/tong-ket', 'get /cycles/:id', 'get /cycles/:id/tuan-day', 'get /cycles/:id/buoc-tiep',
  'get /lenh-chuyen/:id/ban-giao', 'post /dich', 'get /cases/:id', 'get /students/:id/phoi-hop-sos', 'get /phoi-hop-sos/:id/chon-buoc', 'get /phoi-hop-sos/:id/meeting', 'get /y-thuc/xu-ly/:id/meeting',
  'get /giao-viec/:loai/:id', 'get /binh-luan/:id/ban-cu', 'get /binh-luan/:loai/:id', 'get /tuyen/:loai/:khoa', 'get /tuyen/:loai/:khoa/viec/:vloai/:vid', 'get /theo-doi-viec/:loai',
  'get /students/:id/skill-board', 'get /students/:id/s-expert', 'get /students/:id/bai-tren-lop', 'get /students/:id/case-topics', 'get /students/:id/hanh-trinh', 'get /students/:id/su-kien',
  'get /students/:id',
];

export async function runPrDot14Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 14 · đổi người Báo cáo PH · lớp cũ, HV cũ · tìm HV cùng chi nhánh · cảm xúc · ảnh đại diện');
  const { xoaNho, chayTrongRequest, nhoCaRequest, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const tdBc: any = await import('../classes/theoDoiBcPh.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const cl: any = await import('../classes/classes.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { addDaysIso, XEM_TOI_KHI_XONG } = dm;

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tat = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const dv: any = { ketThuc: await import('../classes/xoaKetThucLop.ts'), rac: await import('../platform/khoiPhucRac.ts'), ghiDao: await import('../platform/ghiDao.ts'), huy: await import('../duyet/hoanTacHuy.ts'), intake: await import('../classes/intake.ts') };
  let so = 0;
  /** Tài khoản thử tạo trong giao dịch của ca (cuộn lại cùng ca). */
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot14.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot14-${ten}`, fullName: `DOT14 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const dongCua = (p: any, f: Record<string, unknown> = {}) => { xoaNho(); return (mw.myWork(loadPrincipal(p.userId), f).items ?? []) as any[]; };

  // ---------------------------------------------------------------- Việc 2 · N359 ②
  const viecBc = dongCua(P.mbManager, { nguoi: 'tat-ca' }).find((x) => x.group === 'bao_cao_ph' && /^bc-ph:\d+:\d+:/.test(x.key));
  const viecKhac = dongCua(P.mbManager, { nguoi: 'tat-ca' }).find((x) => ghiDe.loaiCua(x) && ghiDe.loaiCua(x) !== 'bc_ph');

  check('D14-2a · Admin chi nhánh đổi được người viết Báo cáo PH: người nhận thấy việc ở "Của tôi" và viết được; Hoàn tác về người cũ', () => thu(() => {
    assert(viecBc, 'seed: cần một việc Báo cáo PH ở MB');
    const admin = taiKhoan('admin', 'office_admin', 'MB'), nhan = taiKhoan('nhan', 'teacher', 'MB');
    const [, , lop, ...d] = viecBc.key.split(':'), dot = d.join(':');
    assert(ma(() => ghiDe.xemHopGhiDe(admin, 'bc_ph', viecBc.key)) === 200, 'Admin mở được hộp đổi người');
    const r = ghiDe.doiGhiDe(admin, 'bc_ph', { khoa: viecBc.key, userId: nhan.userId, phuTrachCu: null });
    assert(r.khoa === `bc-ph:${nhan.userId}:${lop}:${dot}` && dongCua(nhan).some((x) => x.key === r.khoa && x.mine), 'người nhận thấy việc (khoá mang người đang viết)');
    const p = loadPrincipal(nhan.userId), cid = Number(lop);
    const phan = bc.trangBaoCaoPh(p, cid, dot).phan.map((x: any) => x.khoa).filter((k: string) => ma(() => bc.phanBaoCaoPh(p, cid, dot, k)) === 200 && bc.phanBaoCaoPh(p, cid, dot, k).viet);
    assert(phan.length > 0, 'người nhận không viết được phần nào');
    const em = bc.phanBaoCaoPh(p, cid, dot, phan[0]).em[0];
    assert(ma(() => bc.luuBaoCaoPh(p, cid, { dot, phan: phan[0], studentId: em.id, muc: {}, chu: 'Ghi thử' })) === 200, 'người nhận lưu được');
    ghiDe.doiGhiDe(admin, 'bc_ph', { khoa: r.khoa, hoanTac: true, luot: r.luot, phuTrachCu: nhan.userId });
    assert(!dongCua(nhan).some((x) => x.key === r.khoa) && dongCua(P.mbManager, { nguoi: 'tat-ca' }).some((x) => x.key === viecBc.key), 'Hoàn tác: người nhận hết việc, việc về người cũ');
  }));

  check('D14-2b · cờ tên bấm được: Admin chỉ ở việc Báo cáo PH của chi nhánh mình', () => thu(() => {
    const admin = taiKhoan('admin', 'office_admin', 'MB'), adminCp = taiKhoan('admincp', 'office_admin', 'CP');
    const cn = mot('SELECT branch_id AS b FROM classes WHERE id = ?', Number(viecBc.key.split(':')[2])).b;
    const thuCo = (p: any, them: any = {}) => { const it = { key: viecBc.key, group: 'bao_cao_ph', classId: viecBc.classId, ...them } as any; xoaNho(); ghiDe.apDungGhiDe(p, [it], { tatCa: true, sinhLai: null }); return !!it.doiNguoi; };
    assert(thuCo(admin), 'Admin MB: việc Báo cáo PH bấm được');
    assert(!thuCo(adminCp), 'Admin CP: việc MB không bấm được');
    assert(!thuCo(admin, { key: `khai_bac:${viecBc.classId}`, group: 'khai_bac' }), 'loại khác không bấm được');
    assert(ghiDe.doiDuoc(admin, cn, 'bc_ph') && !ghiDe.doiDuoc(admin, cn) && !ghiDe.doiDuoc(admin, cn, 'cham'), 'doiDuoc theo loại');
  }));

  check('D14-2d · Admin không có dòng việc của GV: trang Báo cáo PH trả cờ đổi người + người viết, người theo luật từng cột; Admin chi nhánh khác, GV, TVV không có cờ', () => thu(() => {
    const admin = taiKhoan('admin', 'office_admin', 'MB'), nhan = taiKhoan('nhan', 'teacher', 'MB'), tvv = taiKhoan('tvv', 'consultant', 'MB');
    const [, gv, lop, ...d] = viecBc.key.split(':'), dot = d.join(':'), cid = Number(lop);
    const trang = (p: any) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(p.userId), cid, dot); };
    assert(!dongCua(admin, { nguoi: 'tat-ca' }).some((x) => x.key === viecBc.key), 'Admin nay có dòng việc của GV: xem lại ca này');
    assert(trang(admin).doiNguoi === true && trang(P.mbManager).doiNguoi === true, 'Admin, Head phải có cờ');
    const cotGv = trang(admin).phan.filter((x: any) => x.gv.some((g: any) => g.id === Number(gv))).map((x: any) => x.khoa) as string[];
    assert(cotGv.length > 0 && trang(admin).phan.every((x: any) => x.doi === false), 'chưa giao ai');
    ghiDe.doiGhiDe(admin, 'bc_ph', { khoa: viecBc.key, userId: nhan.userId, phuTrachCu: null });
    assert(trang(admin).phan.every((x: any) => !cotGv.includes(x.khoa) ? !x.doi : x.doi && x.nguoi.length === 1 && x.nguoi[0].id === nhan.userId && /^DOT14 NHAN/.test(x.nguoi[0].ten) && x.luat.some((g: any) => g.id === Number(gv))), JSON.stringify(trang(admin).phan));
    for (const p of [tvv, { userId: Number(gv) }]) assert(trang(p).doiNguoi === false, 'người không đổi được: không cờ');
    assert(ma(() => trang(taiKhoan('admincp', 'office_admin', 'CP'))) === 403, 'Admin chi nhánh khác không mở được lớp');
  }));

  check('D14-2f · N388 ①: đầu cột ghi người đang được giao (một người, hai người đổi một, giao cho người đã có trong cột, về mặc định); mọi người xem cùng tên; Theo dõi cùng tên', () => thu(() => {
    const [, g0, lop, ...d] = viecBc.key.split(':'), dot = d.join(':'), cid = Number(lop), A = Number(g0);
    const C = taiKhoan('nhan', 'teacher', 'MB').userId as number, tvv = taiKhoan('tvv', 'consultant', 'MB').userId as number, ql = P.mbManager.userId as number;
    const trang = (u: number) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(u), cid, dot); };
    const cotA = trang(ql).phan.filter((x: any) => x.gv.some((g: any) => g.id === A)).map((x: any) => x.khoa) as string[], k = cotA[0];
    const cot = (u: number) => trang(u).phan.find((x: any) => x.khoa === k);
    const ids = (u = ql) => cot(u).nguoi.map((x: any) => x.id).join();
    const giao = (tu: number, toi: number | null, cu: number | null) => { xoaNho(); ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: `bc-ph:${tu}:${cid}:${dot}`, userId: toi, phuTrachCu: cu }); };
    /* Theo dõi: bảng của lớp + danh sách phần thiếu phải cùng tên với tab Báo cáo. */
    const khopTheoDoi = () => {
      xoaNho(); const p = loadPrincipal(ql), dong = tdBc.dongTheoDoiBcPh([mot('SELECT branch_id AS b FROM classes WHERE id = ?', cid).b], demoToday()).find((x: any) => x.lop.some((l: any) => l.id === cid && l.dot?.ma === dot));
      assert(dong, 'seed: đợt phải có dòng Theo dõi');
      const ten = (x: any) => x.nguoi.map((n: any) => n.ten).join(', '), tab = trang(ql).phan;
      assert(JSON.stringify(tdBc.chiTietLopDotBc(p, dong.key, cid).phan.map(ten)) === JSON.stringify(tab.map(ten)), 'bảng lớp ở Theo dõi khác tab Báo cáo');
      const thieu = tdBc.panelDotBc(p, dong.key).lop.find((l: any) => l.id === cid).thieu;
      assert(thieu.length && thieu.every((t: any) => t.ai.join(', ') === ten(tab.find((x: any) => x.khoa === t.khoa))), JSON.stringify(thieu));
    };
    assert(ids() === String(A) && cot(A).laToi === true && cot(ql).laToi === false, 'một người, chưa đổi');
    khopTheoDoi();
    giao(A, C, null);
    assert(ids() === String(C) && cot(ql).luat.map((g: any) => g.id).join() === String(A), `một người: ${ids()}`);
    assert(cotA.every((x) => trang(ql).phan.find((y: any) => y.khoa === x).nguoi.some((n: any) => n.id === C)), 'mọi phần của A đổi theo');
    for (const u of [A, C, tvv]) assert(ids(u) === String(C) && cot(u).laToi === (u === C), `người xem ${u}: ${ids(u)}`);
    khopTheoDoi();
    giao(C, null, C);
    assert(ids() === String(A) && cot(A).laToi === true, 'Hoàn tác, một người');
    /* Hai GV dạy cùng lúc: B giữ y các dòng phân công của A. */
    const B = taiKhoan('cungday', 'teacher', 'MB').userId as number;
    const cotSao = tat('PRAGMA table_info(teacher_assignments)').map((x) => x.name).filter((x) => x !== 'id');
    conn.prepare(`INSERT INTO teacher_assignments (${cotSao.join()}) SELECT ${cotSao.map((x) => (x === 'user_id' ? B : x)).join()} FROM teacher_assignments WHERE class_id = ? AND user_id = ?`).run(cid, A);
    assert(ids() === `${A},${B}` && !cot(A).laToi && !cot(B).laToi, `hai người: ${ids()}`);
    giao(A, C, null);
    assert(ids() === String(C) && cot(C).laToi, `Đợt 32b mục 6: người mới giữ cả cột: ${ids()}`);
    khopTheoDoi();
    giao(C, B, C);
    assert(ids() === String(B) && cot(B).laToi === true, `giao cho người đã có trong cột: ${ids()}`);
    khopTheoDoi();
    giao(B, null, B);
    assert(ids() === `${A},${B}`, `về mặc định, hai người: ${ids()}`);
  }));

  check('D14-2g · người được giao viết được từ tab lớp (người ngoài lớp và GV đang dạy lớp); phần của mình vẫn còn; người thôi giữ, người theo dõi, người xem chỉ đọc; về mặc định thì về chỉ đọc', () => thu(() => {
    const [, g0, lop, ...d] = viecBc.key.split(':'), dot = d.join(':'), cid = Number(lop), A = Number(g0);
    const trang = (u: number) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(u), cid, dot); };
    const minh = (u: number) => trang(u).phan.filter(dm.cotMinhViet).map((x: any) => x.khoa) as string[];
    const cua = (u: number) => trang(u).phan.filter((x: any) => x.cuaToi).map((x: any) => x.khoa) as string[];
    const giao = (toi: number | null, cu: number | null) => { xoaNho(); ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: cu ? `bc-ph:${cu}:${cid}:${dot}` : viecBc.key, userId: toi, phuTrachCu: cu }); };
    const viet = (u: number, k: string) => { xoaNho(); return bc.phanBaoCaoPh(loadPrincipal(u), cid, dot, k).viet as boolean; };
    const luu = (u: number, k: string) => { xoaNho(); const p = loadPrincipal(u); const em = bc.phanBaoCaoPh(p, cid, dot, k).em[0].id; xoaNho(); return ma(() => bc.luuBaoCaoPh(p, cid, { dot, phan: k, studentId: em, muc: {}, chu: 'Ghi thử' })); };
    const cotA = cua(A), tat_ = trang(A).phan.map((x: any) => x.khoa) as string[];
    const ngoai = taiKhoan('nhan', 'teacher', 'MB').userId as number, tvv = taiKhoan('tvv', 'consultant', 'MB').userId as number;
    const trongLop = tat('SELECT DISTINCT user_id AS id FROM teacher_assignments WHERE class_id = ? AND status = \'active\' AND user_id <> ?', cid, A).map((x) => x.id as number).find((u) => cua(u).length > 0 && cotA.some((k) => !cua(u).includes(k)));
    assert(cotA.length && trongLop, 'seed: cần GV khác đang dạy lớp, có phần riêng');
    /* Số câu của trang trong một request: người được giao chỉ thêm hai câu hỏi khoá việc, không theo cột hay HV. */
    const soCau = (u: number) => { xoaNho(); return chayTrongRequest('GET', () => { const p = loadPrincipal(u), n = soCauSql(); bc.trangBaoCaoPh(p, cid, dot); return soCauSql() - n; }); };
    const cauTruoc = soCau(trongLop!);
    for (const u of [ngoai, trongLop!]) {
      const rieng = u === ngoai ? [] : cua(u);
      giao(u, null);
      const mong = tat_.filter((k) => cotA.includes(k) || rieng.includes(k));
      assert(minh(u).join() === mong.join(), `người ${u}: cột viết được ${minh(u)} ≠ ${mong}`);
      assert(cua(u).join() === mong.join(), `phần của việc mình: ${cua(u)}`);
      for (const k of mong) assert(viet(u, k) && luu(u, k) === 200, `${u} · ${k}: cột có khung mà máy chủ không cho viết`);
      assert(!minh(A).length && cotA.every((k) => !viet(A, k) && luu(A, k) === 403), 'GV gốc thôi viết các cột đã đổi');
      if (u === trongLop) { const sau = soCau(u); console.log(`      câu SQL trang Báo cáo PH, GV được giao thêm: ${cauTruoc} → ${sau}`); assert(sau <= cauTruoc + 2, `số câu ${cauTruoc} → ${sau}`); }
      giao(null, u);
      if (u === ngoai) assert(ma(() => trang(u)) === 403 && ma(() => viet(u, cotA[0])) === 403, 'Hoàn tác: người ngoài lớp phải hết quyền mở');
      else assert(minh(u).join() === rieng.join() && cotA.filter((k) => !rieng.includes(k)).every((k) => !viet(u, k) && luu(u, k) === 403), `Hoàn tác: ${minh(u)}`);
    }
    giao(ngoai, null);
    conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, luc) SELECT 'k:bc_ph', id, ?, '2026-01-05T03:00:00.000Z' FROM viec_khoa WHERE loai = 'bc_ph' AND khoa = ?").run(tvv, `bc-ph:${ngoai}:${cid}:${dot}`);
    assert(!minh(tvv).length && !viet(tvv, cotA[0]) && luu(tvv, cotA[0]) === 403, 'người theo dõi, TVV: chỉ đọc');
  }));

  check('D14-2e · GV đang dạy lớp nhận thêm việc của GV khác cùng lớp, cùng đợt: một dòng ghi đủ các phần đang giữ, đếm đủ ô; dòng thường không ghi phần', () => thu(() => {
    const ds = dongCua(P.mbManager, { nguoi: 'tat-ca' }).filter((x) => x.group === 'bao_cao_ph');
    assert(ds.length && ds.every((x) => !x.kyNang), 'dòng thường không ghi phần');
    const nhom = (x: any) => x.key.split(':').slice(2).join(':');
    const a = ds.find((x) => ds.some((y) => nhom(y) === nhom(x) && y.ownerId !== x.ownerId)), b = a && ds.find((y) => nhom(y) === nhom(a) && y.ownerId !== a.ownerId);
    assert(a && b, 'seed: cần hai GV cùng lớp × đợt');
    xoaNho(); const phan = () => { xoaNho(); return bc.trangBaoCaoPh(P.mbManager, b.classId, nhom(b).split(':').slice(1).join(':')).phan.filter((x: any) => x.gv.some((g: any) => g.id === b.ownerId)).map((x: any) => x.ngan) as string[]; }, truoc = phan();
    ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: a.key, userId: b.ownerId, phuTrachCu: null });
    const cua = dongCua({ userId: b.ownerId }).filter((x) => x.group === 'bao_cao_ph' && nhom(x) === nhom(a));
    assert(cua.length === 1 && cua[0].key === b.key && cua[0].kyNang?.join() === phan().join() && phan().length > truoc.length, JSON.stringify([cua.map((x) => [x.key, x.kyNang]), truoc, phan()]));
  }));

  check('D14-7 · Đang theo dõi, dòng nhắc MT đã xong: bốn loại nhận đúng số tham số câu cần (thừa thì libsql báo lỗi cả tab)', () => thu(() => {
    const u = P.normalCoreTeacher.userId as number;
    const khoa: Record<string, string> = { mt_thi: 'mt-thi:999999901', xep_lai_vang: 'xep-lai-vang:999999902:reading', du_kien_thi: 'moc:999999903', mt_trung: 'mt-trung:999999904:2020-01-06' };
    for (const [loai, k] of Object.entries(khoa)) {
      const id = conn.prepare("INSERT INTO viec_khoa (loai, khoa, nhan, tao_luc) VALUES (?, ?, ?, '2026-01-05T03:00:00.000Z')").run(`k:${loai}`, k, loai).lastInsertRowid;
      conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, luc) VALUES (?, ?, ?, '2026-01-05T03:00:00.000Z')").run(`k:${loai}`, id, u);
    }
    /* Đếm tham số của đúng các câu đọc lộ trình từ khoá (`AS cy`). */
    const goc = conn.prepare, sai: string[] = []; let dem = 0;
    (conn as any).prepare = function (sql: string) {
      const st = goc.call(this, sql); if (!/ AS cy /.test(sql) || !/\?1/.test(sql)) return st;
      const can = Math.max(...[...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1])));
      return new Proxy(st, { get: (o: any, k) => (k === 'get' ? (...a: unknown[]) => { dem += 1; if (a.length !== can) { sai.push(`cần ${can}, truyền ${a.length}: ${sql.slice(0, 60)}`); a = a.slice(0, can); } return o.get(...a); } : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
    };
    let dong: any[]; try { xoaNho(); dong = td.nhomTheoDoiViec(loadPrincipal(u)).flatMap((g: any) => g.vuaXong); } finally { conn.prepare = goc; }
    assert(Object.values(khoa).every((k) => dong.some((x) => x.khoa === k)) && dem === 4, `phải đọc đủ bốn loại: ${dem} · ${dong.map((x) => x.khoa)}`);
    assert(!sai.length, sai.join(' · '));
  }));

  check('D14-2c · chặn: Admin chi nhánh khác, GV, TVV 403; Admin đổi việc loại khác 403; Admin sửa người theo dõi 403; Head, Quản trị như cũ', () => thu(() => {
    const admin = taiKhoan('admin', 'office_admin', 'MB'), adminCp = taiKhoan('admincp', 'office_admin', 'CP'), gv = taiKhoan('gv', 'teacher', 'MB'), tvv = taiKhoan('tvv', 'consultant', 'MB');
    const doi = (p: any, loai = 'bc_ph', khoa = viecBc.key) => ma(() => ghiDe.doiGhiDe(p, loai, { khoa, userId: gv.userId, phuTrachCu: null }));
    assert([adminCp, gv, tvv].every((p) => doi(p) === 403), 'người ngoài phải 403');
    assert(viecKhac && doi(admin, ghiDe.loaiCua(viecKhac), viecKhac.key) === 403, 'loại khác phải 403');
    assert(ma(() => td.themTheoDoiViec(admin, 'bc_ph', viecBc.key, { userIds: [gv.userId] })) === 403, 'người theo dõi phải 403');
    let e: any; try { ghiDe.xemHopGhiDe(gv, 'bc_ph', viecBc.key); } catch (x) { e = x; }
    assert(/Admin/.test(e?.message ?? ''), `câu chặn chưa nhắc Admin: ${e?.message}`);
    assert(doi(P.mbManager) === 200, 'Head như cũ');
  }));

  // ---------------------------------------------------------------- Việc 3 · N359 ③
  const T = demoToday(), ft = classId('MB FT 101');
  /** GV đang dạy lớp FT (phân công thật của seed) + GVCN lớp. */
  const gvLop = mot(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 0 ORDER BY id`, ft).id as number;
  const gvcnLop = mot(`SELECT u.id, u.full_name AS ten FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE ta.class_id = ? AND ta.status = 'active' AND ta.is_core = 1`, ft);
  const ngoai = (cn: string) => taiKhoan('cu', 'teacher', cn);
  const bcGiao = (nguoi: number, tu: string) => conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, hieu_luc, trang_thai, xem_den, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, 'da_ap', ?, ?, ?)`)
    .run(ft, nguoi, tu, addDaysIso(tu, 30), P.admin.userId, `${tu}T08:00:00`).lastInsertRowid as number;

  check('D14-3a · GV rời lớp ngày D: lớp ở "Lớp cũ" tới D+30 kèm số HV + GVCN, hôm sau hết; không cộng vào hàng lớp, số HV', () => thu(() => {
    const gv = ngoai('MB'), soHv = mot(`SELECT COUNT(*) AS n FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.archived_at IS NULL`, ft).n;
    const id = bcGiao(gv.userId, addDaysIso(T, -30));
    const doc = () => { xoaNho(); return hvl.danhSachHocVienLop(loadPrincipal(gv.userId), {}); };
    const tr = doc();
    assert(tr.lopChiXem.length === 1, JSON.stringify(tr.lopChiXem));
    const l = tr.lopChiXem[0];
    assert(l.id === ft && l.den === T && l.soHv === soHv && l.gvcn?.id === gvcnLop.id && l.gvcn?.name === gvcnLop.ten, JSON.stringify(l));
    assert(!tr.rows.length && !tr.hocVien.length && !tr.dem['tat-ca'], 'lớp cũ lẫn vào danh sách chính');
    conn.prepare('UPDATE doi_phan_cong SET hieu_luc = ? WHERE id = ?').run(addDaysIso(T, -31), id);
    assert(doc().lopChiXem.length === 0, 'quá 30 ngày vẫn còn');
  }));

  /** HV rời lớp FT ngày `ngay`, sang `den` (null = không lớp mới). */
  const roiLop = (ngay: string, den: number | null, batDau = '2026-01-05') => {
    const e = mot(`SELECT e.id, e.student_id AS sid FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.archived_at IS NULL ORDER BY e.id`, ft);
    conn.prepare(`UPDATE enrollments SET status = 'transferred', started_at = ?, ended_at = ? WHERE id = ?`).run(batDau, ngay, e.id);
    if (den) conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(e.sid, den, ngay, ngay);
    return e.sid as number;
  };
  const lopKhac = mot(`SELECT id, code FROM classes WHERE is_fast_track = 1 AND id <> ? AND status = 'active' ORDER BY id`, ft);
  const batDauPc = (d: string) => conn.prepare(`UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ?`).run(d, ft);
  const cuCua = (u: number) => { xoaNho(); return cl.hvCuCuaLop(loadPrincipal(u), ft) as any[]; };
  const hangCua = (u: number) => { xoaNho(); return cl.classRoster(loadPrincipal(u), ft) as any[]; };

  check('D14-3b · HV chuyển đi: GV + GVCN đang dạy thấy ở nhóm "HV cũ" (sang lớp nào, đến ngày nào) tới D+30, hôm sau hết; bảng chính, sĩ số, Danh sách học sinh, xuất Excel không có HV đó', () => thu(() => {
    batDauPc('2026-01-05');
    const siSo = () => { xoaNho(); return cl.classOverview(loadPrincipal(gvLop), ft).summary.studentCount as number; };
    const truoc = hangCua(gvLop).length, siSoTruoc = siSo(), D = addDaysIso(T, -30), sid = roiLop(D, lopKhac.id);
    for (const u of [gvLop, gvcnLop.id]) {
      const cu = cuCua(u).filter((r) => r.id === sid);
      assert(cu.length === 1 && cu[0].hvCu.lopMoi === lopKhac.code && cu[0].hvCu.den === T, `GV ${u}: ${JSON.stringify(cu.map((r) => r.hvCu))}`);
      assert('history' in cu[0] && 'cycle' in cu[0], 'thiếu dữ liệu các cột');
    }
    assert(hangCua(gvLop).length === truoc - 1 && !hangCua(gvLop).some((r) => r.id === sid || r.hvCu), 'bảng chính lẫn HV cũ');
    xoaNho();
    const p = loadPrincipal(gvLop), tr = hvl.danhSachHocVienLop(p, {});
    assert(!tr.hocVien.some((h: any) => h.id === sid && h.classId === ft), 'Danh sách học sinh (nguồn của Xuất Excel) còn HV cũ ở lớp');
    assert(siSo() === siSoTruoc - 1, `sĩ số ${siSoTruoc} → ${siSo()}`);
    conn.prepare(`UPDATE enrollments SET ended_at = ? WHERE class_id = ? AND student_id = ?`).run(addDaysIso(T, -31), ft, sid);
    assert(!cuCua(gvLop).some((r) => r.id === sid), 'quá 30 ngày vẫn còn');
  }));

  check('D14-3c · bàn giao còn mở: HV cũ vẫn thấy sau 30 ngày (không ghi ngày); không lớp mới → lopMoi trống; HV quay lại lớp thì hết là HV cũ', () => thu(() => {
    batDauPc('2026-01-05');
    const sid = roiLop(addDaysIso(T, -60), null);
    assert(!cuCua(gvLop).some((r) => r.id === sid), 'quá hạn, không bàn giao');
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvcn, tao_luc)
      VALUES (?, ?, ?, 'chuyen_lop', 'giua_khoa', ?, ?, ?, 'da_thi_hanh', ?, ?)`).run(sid, ft, lopKhac.id, addDaysIso(T, -60), P.mbManager.userId, addDaysIso(T, -60), addDaysIso(T, -55), addDaysIso(T, -60));
    assert(cuCua(gvLop).find((r) => r.id === sid)?.hvCu.den === XEM_TOI_KHI_XONG, 'bàn giao mở phải còn thấy');
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ? WHERE student_id = ?').run(T, sid);
    assert(!cuCua(gvLop).some((r) => r.id === sid), 'bàn giao xong, quá 30 ngày');
    conn.prepare(`UPDATE enrollments SET ended_at = ? WHERE class_id = ? AND student_id = ?`).run(addDaysIso(T, -5), ft, sid);
    assert(cuCua(gvLop).find((r) => r.id === sid)?.hvCu.lopMoi === null, 'không lớp mới');
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, ft, T, T);
    assert(!cuCua(gvLop).some((r) => r.id === sid) && hangCua(gvLop).filter((r) => r.id === sid).length === 1, 'quay lại lớp');
  }));

  check('D14-3e · lớp thường không còn HV nào mà có HV cũ: bảng vẫn vẽ (nhóm "HV cũ" nằm trong bảng)', () => {
    const goc = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..', 'web/src/modules/classes/BangDiemLopThuong.tsx'), 'utf8');
    assert(/const rongLoc = !rows\.length && !\(loc === 'tat-ca' && cu\.length\)/.test(goc), 'chữ rỗng thay cả bảng');
  });

  check('D14-3d · vai khác không có nhóm HV cũ; GV không dạy lớp 403; GV vào lớp sau ngày HV rời: thấy tên, HV sang chi nhánh khác thì không mở được hồ sơ; HV đã lưu trữ thì hết', () => thu(() => {
    batDauPc('2026-01-05');
    const D = addDaysIso(T, -10), sid = roiLop(D, lopKhac.id);
    assert(cuCua(P.mbManager.userId).length === 0 && cuCua(P.admin.userId).length === 0, 'Head / Quản trị');
    const gvNgoai = ngoai('MB');
    assert(ma(() => cl.hvCuCuaLop(gvNgoai, ft)) === 403, 'GV ngoài lớp');
    assert(cuCua(gvLop).find((r) => r.id === sid)?.xemHoSo !== false, 'GV từng dạy phải mở được hồ sơ');
    batDauPc(addDaysIso(D, 1));
    /* N388 ③ (Đợt 22a): GV chưa từng dạy vẫn mở được hồ sơ HV CÙNG chi nhánh (N368 ④); chỉ HV sang chi nhánh khác mới không link dẫn tới 403. */
    assert(cuCua(gvLop).find((r) => r.id === sid)?.xemHoSo !== false, 'HV cùng chi nhánh: mở được');
    const xa = mot(`SELECT id, branch_id AS cn FROM classes WHERE status = 'active' AND branch_id <> (SELECT branch_id FROM classes WHERE id = ?) ORDER BY id`, ft);
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(xa.id, sid);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(xa.cn, sid);
    assert(cuCua(gvLop).find((r) => r.id === sid)?.xemHoSo === false, 'HV sang chi nhánh khác: không link dẫn tới 403');
    conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(T, sid);
    assert(!cuCua(gvLop).some((r) => r.id === sid), 'đã lưu trữ');
  }));

  // ---------------------------------------------------------------- Việc 5 · N360 cảm xúc bình luận
  const bl: any = await import('../worklist/binhLuan.ts');
  const tb: any = await import('../platform/thongBao.ts');
  const md: any = await import('../migrate/prDot14.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lai = (p: any) => { xoaNho(); return loadPrincipal(p.userId); };
  /** Một việc Trao đổi với PH ở MB FT 101 (GVCN phụ trách lớp + GV ghi vi phạm đọc được) → { id việc, id lần xử lý, HV }. */
  const viecPh = () => {
    const sid = mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' LIMIT 1", classId('MB FT 101')).id as number;
    const v = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDaysIso(demoToday(), -2) }).violation.id;
    const lan = xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: [v], performedOn: demoToday(), performerName: null, note: 'Nhắc nhở HV sau giờ học' }).id as number;
    return { lan, sid, id: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', lan).id as number };
  };
  const vietBl = (p: any, id: number, chu = 'PH nghe máy sau 20:00') => bl.vietBinhLuan(lai(p), 'bao_ph', id, { noiDung: chu }).id as number;
  const tha = (p: any, b: number, loai: string, bat = true) => bl.datCamXuc(lai(p), b, loai, bat) as any[];
  const cxCua = (p: any, id: number, b: number) => (bl.dsBinhLuan(lai(p), 'bao_ph', id) as any[]).find((x) => x.id === b)?.camXuc;
  const demCx = () => mot('SELECT COUNT(*) AS n FROM viec_binh_luan_cam_xuc WHERE bo_luc IS NULL').n as number;

  check('D14-5a · hai người thả cùng loại ra 2; một người gửi hai lần vẫn 1; tắt về 0 thì hết ô; đúng thứ tự năm loại; tự thả không chuông, bỏ hết thì gỡ chuông, không Theo dõi, không nhật ký', () => thu(() => {
    const { id } = viecPh(), b = vietBl(P.coreTeacher, id);
    const dem = () => ['notifications', 'viec_theo_doi', 'viec_giao_lan', 'audit_logs'].map((x) => mot(`SELECT COUNT(*) AS n FROM ${x}`).n).join();
    const truoc = dem();
    tha(P.coreTeacher, b, 'cam_on');
    let kq = tha(P.coreTeacher, b, 'dong_y');
    assert(JSON.stringify(kq.map((x) => [x.loai, x.n, x.toi])) === '[["dong_y",1,true],["cam_on",1,true]]', `thứ tự / số: ${JSON.stringify(kq)}`);
    kq = tha(P.coreTeacher, b, 'dong_y');
    assert(kq[0].n === 1, 'gửi hai lần vẫn 1');
    assert(dem() === truoc, 'tự thả bình luận của mình: không chuông');
    kq = tha(P.mbManager, b, 'dong_y');
    const gv = P.coreTeacher.fullName;
    assert(kq[0].n === 2 && kq[0].toi && JSON.stringify(kq[0].ten) === JSON.stringify([gv]), `hai người, tên = người khác: ${JSON.stringify(kq)}`);
    assert(JSON.stringify(cxCua(P.mbManager, id, b)) === JSON.stringify(kq), 'danh sách đọc lại phải khớp');
    assert(!tha(P.mbManager, b, 'cam_on', false).find((x) => x.loai === 'cam_on')?.toi, 'tắt loại mình chưa thả: không lỗi');
    tha(P.mbManager, b, 'dong_y', false); kq = tha(P.coreTeacher, b, 'dong_y', false);
    assert(!kq.some((x) => x.loai === 'dong_y') && kq.length === 1, 'về 0 thì hết ô');
    assert(dem() === truoc, 'không được sinh chuông / theo dõi / nhật ký');
  }));

  check('D14-5e2 · Đợt 92: tin cảm xúc chung gửi trước Đợt 92 còn chưa đọc: bỏ hết cảm xúc thì gỡ; còn người khác thả, hoặc đã đọc thì giữ', () => { for (const [con, daDoc] of [[false, false], [true, false], [false, true]]) thu(() => {
    const { id } = viecPh(), b = vietBl(P.coreTeacher, id), cu = `bl:cx:${b}`, co = () => tat('SELECT id FROM notifications WHERE dedup_key = ?', cu).length;
    tha(P.mbManager, b, 'thich'); tha(P.admin, b, 'vui');
    conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?`).run(`${cu}:${P.admin.userId}`);
    conn.prepare(`UPDATE notifications SET dedup_key = ?, read_at = ? WHERE dedup_key = ?`).run(cu, daDoc ? '2026-12-01' : null, `${cu}:${P.mbManager.userId}`);
    assert(co() === 1, 'dựng tin cũ');
    tha(P.mbManager, b, 'thich', false); assert(co() === 1, 'còn một người thả');
    if (!con) tha(P.admin, b, 'vui', false);
    assert(co() === (con || daDoc ? 1 : 0), `còn người thả: ${con}, đã đọc: ${daDoc}`);
  }); });

  check('D14-5e · chủ SP 24/12 "Thêm chuông", N629: mỗi người thả một tin cho người viết, mở đúng bình luận; cùng người thả thêm loại khác không báo lại; bỏ hết mà chưa đọc thì gỡ, đã đọc thì giữ; bật tắt lại không làm tin đã đọc sáng', () => thu(() => {
    const { id } = viecPh(), b = vietBl(P.coreTeacher, id), gv = P.coreTeacher.userId;
    const tin = () => tat("SELECT user_id, title, body, duong, read_at FROM notifications WHERE dedup_key GLOB ? || ':*' ORDER BY id", `bl:cx:${b}`) as any[];
    const cua = (p: any) => tin().filter((x) => String(x.title).startsWith(`${p.fullName} đã thả `));
    const docMoi = () => conn.prepare("UPDATE notifications SET read_at = '2026-12-01' WHERE dedup_key GLOB ? || ':*'").run(`bl:cx:${b}`);
    tha(P.mbManager, b, 'thich');
    assert(tin().length === 1 && cua(P.mbManager)[0]?.user_id === gv, `một người: ${JSON.stringify(tin())}`);
    assert(tin()[0].title.startsWith(`${P.mbManager.fullName} đã thả ❤️ · `), `nói thả gì (N631): ${tin()[0].title}`);
    assert(tin()[0].body === 'PH nghe máy sau 20:00' && new RegExp(`^/cong-viec\\?(viec|theo-doi)=.+&bl=${b}$`).test(tin()[0].duong), `mở đúng bình luận: ${JSON.stringify(tin())}`);
    docMoi(); tha(P.mbManager, b, 'vui');
    assert(tin().length === 1 && tin()[0].read_at === '2026-12-01', 'cùng người thả thêm loại khác: không báo lại');
    tha(P.admin, b, 'thich');
    assert(tin().length === 2 && !cua(P.admin)[0].read_at && cua(P.mbManager)[0].read_at, `người khác: tin riêng, tin trước vẫn đã đọc: ${JSON.stringify(tin())}`);
    tha(P.coreTeacher, b, 'thich');
    assert(tin().length === 2, 'người viết tự thả: không tin');
    tha(P.admin, b, 'thich', false);
    assert(!cua(P.admin).length && tin().length === 1, `bỏ, chưa đọc: gỡ: ${JSON.stringify(tin())}`);
    tha(P.mbManager, b, 'vui', false); tha(P.mbManager, b, 'thich', false);
    assert(tin().length === 1, 'bỏ, đã đọc: giữ làm lịch sử');
    tha(P.mbManager, b, 'thich'); tha(P.mbManager, b, 'vui');
    assert(tin().length === 1 && tin()[0].read_at === '2026-12-01', `đã đọc, bật tắt lại: không sáng, không thêm tin: ${JSON.stringify(tin())}`);
    const t1 = dm.truongTin({ kind: 'giao_viec', title: 'Cô Lan và 2 người khác đã thả cảm xúc · Trao đổi với PH · HV A', ten_hv: 'HV A' }), t2 = dm.truongTin({ kind: 'giao_viec', title: 'Cô Lan đã thả ❤️ · Bàn giao' });
    assert(t1.loai === 'Thả cảm xúc' && t1.ai === 'Cô Lan và 2 người khác' && t1.viec === 'Trao đổi với PH' && t1.hv === 'HV A' && t2.ai === 'Cô Lan' && t2.viec === 'Bàn giao', `chuông tách trường: ${JSON.stringify([t1, t2])}`);
  }));

  check('D14-5f · người viết không còn xem được việc hoặc đã nghỉ thì không nhận chuông; cảm xúc vẫn lưu; bình luận ở Case mở đúng Case', () => thu(() => {
    const { id } = viecPh(), ngoaiMb = ngoai('MB');
    const viet = (loai: string, ref: number, u: number) => Number(conn.prepare("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES (?, ?, ?, 'x', '2026-12-01')").run(loai, ref, u).lastInsertRowid);
    const tin = (b: number) => tat('SELECT user_id, title, duong FROM notifications WHERE dedup_key GLOB ? || \':*\'', `bl:cx:${b}`) as any[];
    const b1 = viet('bao_ph', id, ngoaiMb.userId);
    assert(tha(P.mbManager, b1, 'thich')[0]?.n === 1 && tin(b1).length === 0, 'hết quyền xem: lưu, không chuông');
    const cs = mot("SELECT id, owner_user_id AS o FROM sos_cases WHERE owner_user_id IS NOT NULL AND owner_user_id <> ? ORDER BY id LIMIT 1", P.admin.userId);
    const b2 = viet('case', cs.id, cs.o);
    tha(P.admin, b2, 'thich');
    assert(tin(b2).length === 1 && tin(b2)[0].user_id === cs.o && new RegExp(`(case=|case:)${cs.id}&bl=${b2}$`).test(tin(b2)[0].duong), `Case: ${JSON.stringify(tin(b2))}`);
    const b3 = viet('case', cs.id, cs.o);
    conn.prepare("UPDATE users SET status = 'disabled' WHERE id = ?").run(cs.o); xoaNho();
    tha(P.admin, b3, 'thich');
    assert(tin(b3).length === 0, 'tài khoản đã khoá: không chuông');
  }));

  check('D14-5g · chuông cảm xúc: xoá bình luận thì tin mất, Hoàn tác thì như cũ; không đẩy điện thoại, không vào Công việc; đọc chuông không thêm câu; số câu của đường thả', () => thu(() => {
    const { id } = viecPh(), b = vietBl(P.coreTeacher, id), gv = P.coreTeacher.userId;
    const doc = (fn: () => any) => { const c0 = soCauSql(); const kq = fn(); return { kq, cau: soCauSql() - c0 }; };
    const chuong = () => { xoaNho(); return doc(() => tb.thongBaoCua(gv)); }, chuaDoc = () => { xoaNho(); return doc(() => tb.tinChuaDoc(gv)); };
    const coTin = () => (chuong().kq as any[]).filter((x) => x.dedup_key.startsWith(`bl:cx:${b}:`)).length;
    const viec = () => (mw.myWork(lai(P.coreTeacher)).items as any[]).length;
    const c1 = chuong().cau, d1 = chuaDoc(), v1 = viec();
    const lanThu = (p: any, loai: string, bat = true) => { const q = lai(p); return doc(() => bl.datCamXuc(q, b, loai, bat)).cau; };
    const tuTha = lanThu(P.coreTeacher, 'vui'), themLoai0 = lanThu(P.coreTeacher, 'thich');
    /* Khoá đẩy giả: tin nhóm `viec` sẽ vào hàng chờ của request; tin này thì không. */
    const khoa = { VAPID_PUBLIC_KEY: 'x', VAPID_PRIVATE_KEY: 'x', VAPID_SUBJECT: 'mailto:x@example.com' }, cuKhoa = Object.keys(khoa).map((k) => [k, process.env[k]] as const);
    let hang = -1, moiNguoi = 0;
    Object.assign(process.env, khoa);
    try { chayTrongRequest('POST', () => { const c0 = soCauSql(); bl.datCamXuc(loadPrincipal(P.mbManager.userId), b, 'thich', true); moiNguoi = soCauSql() - c0; hang = nhoCaRequest('dayTin:hangCho', () => []).length; }); }
    finally { for (const [k, v] of cuKhoa) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    assert(hang === 0, 'không đẩy điện thoại');
    const themLoai = lanThu(P.mbManager, 'vui'), boLoai = lanThu(P.mbManager, 'vui', false);
    console.log(`      số câu đường thả: tự thả ${tuTha} / ${themLoai0} · người mới ${moiNguoi} (kèm nạp quyền) · thêm loại ${themLoai} · bỏ ${boLoai}`);
    assert(coTin() === 1 && chuong().cau === c1 && chuaDoc().cau === d1.cau && chuaDoc().kq.n === d1.kq.n + 1, `đọc chuông: ${c1} → ${chuong().cau} câu, chưa đọc ${d1.kq.n} → ${chuaDoc().kq.n}`);
    assert(viec() === v1, 'không vào Công việc');
    assert(themLoai <= tuTha + 2 && boLoai <= tuTha + 2, `thêm / bỏ loại chỉ thêm hai câu: ${tuTha} → ${themLoai}, ${boLoai}`);
    bl.xoaBinhLuan(lai(P.coreTeacher), b, true);
    assert(coTin() === 0 && chuaDoc().kq.n === d1.kq.n, 'xoá bình luận: tin mất ở chuông và số chưa đọc');
    tb.docHet(gv, '2026-12-02');
    bl.xoaBinhLuan(lai(P.coreTeacher), b, false);
    assert(coTin() === 1 && chuaDoc().kq.n === 1, 'Hoàn tác: tin về, vẫn chưa đọc dù vừa "Đọc hết"');
  }));

  check('D14-5h · nâng cấp bảng cảm xúc: bảng cũ thiếu cột `bo_luc` thì thêm, giữ dòng; chạy lần hai không làm gì', () => thu(() => {
    const b = vietBl(P.coreTeacher, viecPh().id);
    conn.exec('DROP TABLE viec_binh_luan_cam_xuc');
    conn.exec('CREATE TABLE viec_binh_luan_cam_xuc (binh_luan_id INTEGER NOT NULL REFERENCES viec_binh_luan(id) ON DELETE CASCADE, nguoi_id INTEGER NOT NULL REFERENCES users(id), loai TEXT NOT NULL, luc TEXT NOT NULL, PRIMARY KEY (binh_luan_id, nguoi_id, loai))');
    conn.prepare("INSERT INTO viec_binh_luan_cam_xuc (binh_luan_id, nguoi_id, loai, luc) VALUES (?, ?, 'thich', '2026-12-01')").run(b, P.mbManager.userId);
    const m1: string[] = [], m2: string[] = [];
    md.migratePrDot14(conn, m1); md.migratePrDot14(conn, m2);
    assert(m1.length === 1 && m2.length === 0 && demCx() === 1 && mot('SELECT bo_luc FROM viec_binh_luan_cam_xuc').bo_luc === null, JSON.stringify([m1, m2]));
  }));

  check('D14-5b · người không xem được việc 403; bình luận đã xoá / không có 404; loại lạ, bat không phải đúng-sai 400; khôi phục bình luận thì cảm xúc còn', () => thu(() => {
    const { id } = viecPh(), b = vietBl(P.coreTeacher, id);
    const gvNgoai = ngoai('MB');
    assert(ma(() => tha(gvNgoai, b, 'thich')) === 403, 'ngoài việc 403');
    assert(ma(() => tha(P.coreTeacher, b, '🔥')) === 400 && ma(() => bl.datCamXuc(lai(P.coreTeacher), b, 'thich', 'co')) === 400, 'loại lạ / bat lạ 400');
    assert(ma(() => tha(P.coreTeacher, 99999999, 'thich')) === 404, 'không có 404');
    tha(P.mbManager, b, 'vui');
    bl.xoaBinhLuan(lai(P.coreTeacher), b, true);
    assert(ma(() => tha(P.coreTeacher, b, 'thich')) === 404 && demCx() === 1, 'đã xoá 404, cảm xúc giữ');
    assert(bl.xoaBinhLuan(lai(P.coreTeacher), b, false).camXuc[0]?.loai === 'vui', 'Hoàn tác xoá: cảm xúc còn');
    assert(bl.suaBinhLuan(lai(P.coreTeacher), b, { noiDung: 'PH nghe máy sau 21:00' }).camXuc[0]?.n === 1, 'sửa chữ: cảm xúc còn');
  }));

  check('D14-5c · xoá cứng rồi khôi phục thì cảm xúc còn: xoá lớp trống · Khôi phục lần xử lý rồi Hoàn tác · dòng chụp của Huỷ quyết định', () => thu(() => {
    const ketThuc: any = dv.ketThuc, rac: any = dv.rac, ghiDao: any = dv.ghiDao, huy: any = dv.huy;
    const mb = mot("SELECT id FROM branches WHERE code = 'MB'").id;
    const lop = dv.intake.createClass(P.admin, { code: 'MB DOT14', branchId: mb, kind: 'FOU', isFastTrack: false, startDate: '2026-08-03' }).id as number;
    const them = (loai: string, ref: number) => {
      const b = Number(conn.prepare("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES (?, ?, ?, 'x', '2026-12-01')").run(loai, ref, P.coreTeacher.userId).lastInsertRowid);
      for (const u of [P.coreTeacher, P.mbManager]) conn.prepare("INSERT INTO viec_binh_luan_cam_xuc (binh_luan_id, nguoi_id, loai, luc) VALUES (?, ?, 'thich', '2026-12-01')").run(b, u.userId);
      return b;
    };
    const con = (b: number) => mot('SELECT COUNT(*) AS n FROM viec_binh_luan_cam_xuc WHERE binh_luan_id = ?', b).n as number;
    const b1 = them('ban_giao', lop);
    const { thungRacId } = ketThuc.xoaLop(P.admin, lop);
    assert(con(b1) === 0, 'xoá lớp: cảm xúc đi theo');
    rac.khoiPhucRac(P.admin, thungRacId);
    assert(con(b1) === 2, 'khôi phục lớp: cảm xúc về');
    /* Thu hồi lần xử lý → việc báo lại; Khôi phục gỡ việc đó, Hoàn tác trả lại — kể cả khi có người vừa thả cảm xúc ở việc khác (dòng mới dùng lại rowid). */
    const { lan, id } = viecPh();
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'da_bao' WHERE id = ?").run(id);
    xoaNho(); xu.thuHoiXuLy(P.mbManager, lan, { lyDo: 'Ghi nhầm học viên' });
    const viec = tat('SELECT id FROM viec_bao_ph WHERE measure_id = ?1 OR bao_lai_cua = ?1', lan).map((x) => x.id as number);
    const bs = viec.map((v) => them('bao_ph', v));
    xoaNho(); xu.khoiPhucThuHoi(P.mbManager, lan);
    const mat = bs.filter((b) => con(b) === 0);
    them('ban_giao', lop);
    xoaNho(); xu.hoanTacKhoiPhucThuHoi(P.mbManager, lan);
    assert(bs.every((b) => con(b) === 2), `Hoàn tác Khôi phục: ${bs.map(con)} (bị gỡ lúc khôi phục: ${mat.length})`);
    /* Huỷ quyết định: chụp mọi sổ phụ của việc của HV. */
    const x = viecPh(), b3 = vietBl(P.coreTeacher, x.id);
    tha(P.mbManager, b3, 'chuc_mung');
    const ds = huy.dongHuy({ id: 0, hoc_vien_id: x.sid, du_lieu: '{}' }).filter((d: any) => /^viec_binh_luan/.test(d.bang));
    const { g } = ghiDao.chupKhac(conn, ds, () => conn.prepare('DELETE FROM viec_binh_luan WHERE id = ?').run(b3));
    assert(con(b3) === 0, 'xoá theo');
    ghiDao.luuGhiDao(conn, { loai: 'thu-dot14', bang: 'students', id: x.sid, nguoi: P.admin.userId, ghi: g });
    ghiDao.daoLai(conn, ghiDao.timGhiDao(conn, 'thu-dot14', 'students', x.sid), P.admin.userId);
    assert(con(b3) === 1, 'đảo Huỷ quyết định: cảm xúc về');
  }));

  check('D14-5d · đọc danh sách: +1 câu dù 1 hay 30 bình luận', () => thu(() => {
    const { id } = viecPh();
    const doc = () => { const p = lai(P.coreTeacher); const c0 = soCauSql(); const n = bl.dsBinhLuan(p, 'bao_ph', id).length; return { cau: soCauSql() - c0, n }; };
    tha(P.mbManager, vietBl(P.coreTeacher, id), 'thich');
    const mot1 = doc();
    for (let i = 0; i < 29; i++) tha(P.mbManager, vietBl(P.coreTeacher, id, `Dòng ${i}`), 'thich');
    const nhieu = doc();
    assert(mot1.n === 1 && nhieu.n === 30 && mot1.cau === nhieu.cau, `câu: ${mot1.cau} (1) · ${nhieu.cau} (30)`);
  }));

  // ---------------------------------------------------------------- Việc 6 · N369 ảnh đại diện (qua HTTP thật, kho tệp trong bộ nhớ)
  const { createApp } = await import('../app.ts');
  const kt: any = await import('../platform/khoTep.ts');
  const kho = new Map<string, Buffer>();
  const cu = tat('SELECT id, anh, anh_truoc FROM users WHERE anh IS NOT NULL OR anh_truoc IS NOT NULL');
  kt.datKhoTepChoKiemThu({ ghi: async (k: string, d: Buffer) => { kho.set(k, d); }, doc: async (k: string) => kho.get(k) ?? null, xoa: async (k: string) => { kho.delete(k); } });
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const vao = async (p: any) => (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: p.userId }) })).headers.get('set-cookie')?.split(';')[0] ?? '';
  const goi = (cookie: string, method: string, url: string, body?: Buffer, kieu = 'image/png') =>
    fetch(goc + url, { method, headers: { cookie, ...(body ? { 'content-type': kieu } : {}) }, body: body as any });
  const PNG = (n = 40, dau = 1) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(n, dau)]);
  const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(20)]);
  const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
  const gv = P.coreTeacher, ql = P.mbManager;
  const xoaSach = () => { conn.prepare('UPDATE users SET anh = NULL, anh_truoc = NULL').run(); kho.clear(); };
  try {
    xoaSach();
    const a = await vao(gv), b = await vao(ql);
    const ds = async (ck: string) => (await (await goi(ck, 'GET', '/anh-nguoi')).json()) as Record<string, string>;

    await checkAsync('D14-6a · đặt ảnh: người khác thấy ngay, trả đúng byte và đúng loại (webp, jpg, png), nhớ một năm, nosniff; chưa đăng nhập 401', async () => {
      for (const [d, kieu, duoi] of [[WEBP, 'image/webp', 'webp'], [JPG, 'image/jpeg', 'jpg'], [PNG(), 'image/png', 'png']] as const) {
        const r = await goi(a, 'PUT', '/me/anh', d, kieu);
        assert(r.status === 200, `PUT ${kieu}: ${r.status} ${await r.clone().text()}`);
        const tep = (await ds(b))[gv.userId];
        assert(new RegExp(`^[0-9a-f]{32}\\.${duoi}$`).test(tep), `tên tệp: ${tep}`);
        const x = await goi(b, 'GET', `/anh-nguoi/${gv.userId}/${tep}`);
        assert(x.status === 200 && x.headers.get('content-type') === kieu && Buffer.from(await x.arrayBuffer()).equals(d), `trả ảnh: ${x.status} ${x.headers.get('content-type')}`);
        assert(x.headers.get('x-content-type-options') === 'nosniff' && /private/.test(x.headers.get('cache-control')!) && /immutable/.test(x.headers.get('cache-control')!), 'header');
      }
      assert((await goi('', 'GET', '/anh-nguoi')).status === 401 && (await goi('', 'PUT', '/me/anh', PNG())).status === 401, 'chưa đăng nhập 401');
      /* Loại lấy theo byte, không theo header gửi lên. */
      assert((await goi(a, 'PUT', '/me/anh', JPG, 'image/png')).status === 200 && /\.jpg$/.test((await ds(b))[gv.userId]), 'loại theo byte đầu tệp');
    });

    await checkAsync('D14-6b · chặn: SVG, HTML đổi đuôi, tệp rỗng, JSON, 301 KB đều 400; ảnh cũ giữ nguyên, kho không thêm tệp', async () => {
      const truoc = (await ds(a))[gv.userId], so = kho.size;
      const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>');
      const loi: [string, Buffer, string?][] = [['svg', svg, 'image/svg+xml'], ['svg đổi đuôi', svg], ['html đổi đuôi', Buffer.from('<!doctype html><script>1</script>')], ['rỗng', Buffer.alloc(0)],
        ['json', Buffer.from('{"a":1}'), 'application/json'], ['301 KB', PNG(301 * 1024)], ['riff khác webp', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt ')]), 'image/webp']];
      for (const [ten, d, kieu] of loi) { const r = await goi(a, 'PUT', '/me/anh', d, kieu); assert(r.status === 400, `${ten}: ${r.status}`); }
      assert((await goi(a, 'PUT', '/me/anh', PNG(299 * 1024))).status === 200, '299 KB nhận');
      assert((await goi(a, 'POST', '/me/anh/hoan-tac')).status === 200 && (await ds(a))[gv.userId] === truoc && kho.size <= so + 1, 'về ảnh trước');
    });

    await checkAsync('D14-6c · đổi nhiều lần chỉ còn hai tệp; ảnh cũ 404; Hoàn tác về ảnh trước; Bỏ ảnh rồi Hoàn tác thì còn', async () => {
      xoaSach();
      const ten: string[] = [];
      for (const k of [1, 2, 3]) { await goi(a, 'PUT', '/me/anh', PNG(40, k)); ten.push((await ds(a))[gv.userId]); }
      await kt.choViecNenKhoTep();
      assert(kho.size === 2, `kho còn ${kho.size} tệp`);
      const lay = async (t2: string, id = gv.userId) => (await goi(b, 'GET', `/anh-nguoi/${id}/${t2}`)).status;
      assert(await lay(ten[2]) === 200 && await lay(ten[1]) === 404 && await lay(ten[0]) === 404, 'ảnh cũ 404');
      assert(await lay(ten[2], ql.userId) === 404 && await lay('..%2F..%2Fx.png') === 404, 'sai người, sai đường 404');
      await goi(a, 'POST', '/me/anh/hoan-tac');
      assert((await ds(a))[gv.userId] === ten[1] && await lay(ten[1]) === 200, 'Hoàn tác về ảnh trước');
      assert((await goi(a, 'DELETE', '/me/anh')).status === 200 && !(gv.userId in await ds(a)), 'Bỏ ảnh');
      await goi(a, 'DELETE', '/me/anh');
      await goi(a, 'POST', '/me/anh/hoan-tac');
      await kt.choViecNenKhoTep();
      assert((await ds(a))[gv.userId] === ten[1] && await lay(ten[1]) === 200 && kho.size === 1, `Bỏ hai lần rồi Hoàn tác vẫn còn ảnh (kho ${kho.size})`);
    });

    await checkAsync('D14-6d · chỉ đổi được ảnh của mình; tài khoản đã xoá không còn trong danh sách, khôi phục thì còn; danh sách một câu', async () => {
      const truoc = (await ds(b))[gv.userId];
      for (const [m, u] of [['PUT', `/me/anh?userId=${gv.userId}`], ['DELETE', `/me/anh?userId=${gv.userId}`]]) await goi(b, m, u, m === 'PUT' ? PNG(40, 9) : undefined);
      assert((await ds(b))[gv.userId] === truoc, 'ảnh GV không đổi');
      assert((await goi(b, 'PUT', `/anh-nguoi/${gv.userId}/${truoc}`, PNG())).status === 404 && (await goi(b, 'DELETE', `/anh-nguoi/${gv.userId}/${truoc}`)).status === 404, 'không có đường ghi theo id');
      conn.prepare("UPDATE users SET status = 'deleted' WHERE id = ?").run(gv.userId);
      try { assert(!(gv.userId in await ds(b)), 'đã xoá: ẩn'); } finally { conn.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(gv.userId); }
      assert((await ds(b))[gv.userId] === truoc, 'khôi phục: còn');
      const anh: any = await import('../platform/anhNguoi.ts');
      const c0 = soCauSql(); anh.dsAnh(); assert(soCauSql() - c0 === 1, 'một câu');
    });

    // ---------------------------------------------------------------- Việc 4 · N368 ④ GV xem HV cùng chi nhánh
    const dom: any = await import('../../../shared/domain/index.ts'), { PERMISSIONS } = dom;
    const qv: any = await import('../permissions.ts');
    const homNayKt = (await import('../demoConfig.ts')).demoToday();
    const HV_DANG = (cn: string) => tat(`SELECT s.id, s.full_name AS ten, s.parent_phone AS sdt, s.phone, s.email, s.student_code AS maHv, e.class_id AS lop, c.code FROM students s
        JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
       WHERE b.code = ? AND s.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id WHERE e2.student_id = s.id AND c2.branch_id != c.branch_id) ORDER BY s.id`, cn);
    /** GV chỉ có vai GV ở MB, không dạy lớp nào của HV đó (không cả lớp cũ, bổ trợ, lớp sắp vào). */
    const gvMb = tat(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id JOIN users u ON u.id = ur.user_id
       WHERE r.key = 'teacher' AND b.code = 'MB' AND ur.status = 'active' AND u.status = 'active'
         AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.status = 'active' AND x.id != ur.id) ORDER BY ur.user_id`).map((r) => { xoaNho(); return loadPrincipal(r.id); });
    const taiKhoanVai = (key: string) => { const r = mot(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id JOIN users u ON u.id = ur.user_id
       WHERE r.key = ? AND b.code = 'MB' AND ur.status = 'active' AND u.status = 'active' AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.status = 'active' AND x.id != ur.id) LIMIT 1`, key); xoaNho(); return r ? loadPrincipal(r.id) : null; };
    const thay = (p: any, sid: number) => { xoaNho(); return qv.can(p, PERMISSIONS.STUDENT_VIEW, { studentId: sid }); };
    /** N363: GV lớp cũ sửa được Case của lộ trình cũ — cặp thử phải là GV CHƯA TỪNG dạy lớp nào của HV (không chỉ "đang không xem được"). */
    const tungDay = (u: number, sid: number) => !!mot('SELECT 1 AS co FROM teacher_assignments t JOIN enrollments e ON e.class_id = t.class_id WHERE t.user_id = ? AND e.student_id = ? LIMIT 1', u, sid);
    const coCase = new Map(tat(`SELECT a.student_id AS sid, MAX(sc.id) AS id FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.sos_level > 0 AND sc.status != 'cancelled' GROUP BY a.student_id`).map((r) => [r.sid, r.id]));
    const mb = HV_DANG('MB').sort((x, y) => Number(coCase.has(y.id)) - Number(coCase.has(x.id)));
    const cap = gvMb.filter((g) => g.assignments.length).flatMap((g) => { const h = mb.find((x) => !thay(g, x.id) && !tungDay(g.userId, x.id)); return h ? [{ g, h }] : []; }).sort((x, y) => Number(coCase.has(y.h.id)) - Number(coCase.has(x.h.id)))[0];
    const xa = HV_DANG('HD')[0];
    assert(cap && coCase.has(cap.h.id) && xa, 'seed: GV MB + HV MB lớp khác có Case + HV HD');
    const { g, h } = cap, ck = await vao(g), sid = h.id as number;
    const loTrinh = mot('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid).id, luot = mot('SELECT id FROM assessment_attempts WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid).id;
    const duongXem = (id: number, cs: number | null) => ['', '/y-thuc?pham-vi=tat-ca', '/violations', '/lo-trinh', '/phoi-hop-sos', '/skill-board', '/s-expert', '/bai-tren-lop', '/case-topics', '/hanh-trinh', '/su-kien'].map((x) => `/students/${id}${x}`)
      .concat(mot('SELECT id FROM assessment_attempts WHERE student_id = ? LIMIT 1', id) ? [`/attempts/${mot('SELECT id FROM assessment_attempts WHERE student_id = ? ORDER BY id DESC LIMIT 1', id).id}`] : [], cs ? [`/cases/${cs}`] : []);

    await checkAsync('D14-4a · GV mở hồ sơ HV lớp khác cùng chi nhánh: mọi đường đọc của trang 200, cờ "Chỉ xem", không liên hệ, không cờ ghi nào', async () => {
      const loi: string[] = [];
      for (const u of duongXem(sid, coCase.get(sid) ?? null)) { const r = await goi(ck, 'GET', u); if (r.status !== 200) loi.push(`${u} → ${r.status} ${(await r.text()).slice(0, 90)}`); }
      assert(!loi.length, loi.join('\n'));
      const tho = await (await goi(ck, 'GET', `/students/${sid}`)).text(), d = JSON.parse(tho);
      assert(d.viewer.chiXemCaCn === true && !d.viewer.lopCu && !d.viewer.lopDen, 'cờ chiXemCaCn');
      const CHO = new Set(['chiXemCaCn']);
      const bat = Object.entries(d.viewer).filter(([k, v]) => v === true && !CHO.has(k)).map(([k]) => k);
      assert(!bat.length, `cờ ghi còn bật: ${bat.join(', ')}`);
      /* Bấm thử 23/12: tên lớp là link chỉ khi người xem mở được trang lớp (cùng quyền `classOverview`). */
      assert((await goi(ck, 'GET', `/classes/${h.lop}/overview`)).status === 403 && d.dauHoSo.thongTin.lopId === h.lop && d.dauHoSo.thongTin.moLop === false, 'GV lớp khác: tên lớp không được là link');
      const ckQl = await vao(P.mbManager), xemLop = async (c: string) => (await (await goi(c, 'GET', `/attempts/${luot}`)).json() as any).xemLop;
      assert((await (await goi(ckQl, 'GET', `/students/${sid}`)).json() as any).dauHoSo.thongTin.moLop === true, 'Head: link');
      assert((await xemLop(ck))?.length === 0 && (await xemLop(ckQl))?.length > 0, 'bài Test: danh sách lớp mở được');
      for (const [k, v] of [['PH', h.sdt], ['HV', h.phone]]) assert(!v || !tho.includes(String(v)), `lộ SĐT ${k}`);
      assert(!d.lienHe || Object.values(d.lienHe).every((v) => v == null || v === ''), `liên hệ: ${JSON.stringify(d.lienHe)}`);
      const c = await (await goi(ck, 'GET', `/cases/${coCase.get(sid)}`)).json() as any;
      const ghiCase = Object.entries(c).filter(([k, v]) => v === true && k !== 'canFinish' && /^(can|coThe|duoc)/.test(k)).map(([k]) => k);
      assert(!ghiCase.length, `Case: cờ ghi còn bật: ${ghiCase.join(', ')}`);
      const ql1 = await (await goi(await vao(P.mbManager), 'GET', `/students/${sid}`)).json() as any;
      assert(ql1.viewer.chiXemCaCn === false, 'Head: không cờ');
    });

    await checkAsync('D14-4e · mục mở TỪ hồ sơ (tệp + bình luận + theo dõi của Case, vi phạm, lượt lớp thường, việc phối hợp + tuyến, phiếu bàn giao): 200 và chỉ xem; HV chi nhánh khác, TVV không có HV: vẫn đóng', async () => {
      /** Mỗi loại: dòng của HV đang học ở chi nhánh `cn` mà GV không dạy. */
      const LOAI: [string, string, (r: any) => string[]][] = [
        ['Case', 'SELECT a.student_id AS sid, sc.id FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.sos_level > 0', (r) => [`/attachments?ownerType=sos_case&ownerId=${r.id}`, `/binh-luan/case/${r.id}`, `/theo-doi-viec/case?khoa=${r.id}`]],
        ['vi phạm', 'SELECT student_id AS sid, id FROM violations', (r) => [`/violations/${r.id}`]],
        ['lượt lớp thường', "SELECT a.student_id AS sid, a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.kind IN ('progress','final','checkpoint')", (r) => [`/regular/attempts/${r.id}`]],
        ['phối hợp', `SELECT student_id AS sid, id, attempt_id AS luot FROM sos_coordination_actions WHERE status != 'cancelled' AND attempt_id IS NOT NULL AND kind NOT IN (${dom.VIEC_TVV_BAO_PH.map((k: string) => `'${k}'`).join()})`, (r) => [`/giao-viec/phoi_hop/${r.id}`, `/binh-luan/phoi_hop/${r.id}`, `/tuyen/phoi_hop/${r.luot}`]],
        ['bàn giao', "SELECT student_id AS sid, id FROM lenh_chuyen_lop WHERE trang_thai = 'da_chuyen'", (r) => [`/lenh-chuyen/${r.id}/ban-giao`]],
        ['trao đổi với PH', 'SELECT student_id AS sid, id FROM viec_bao_ph', (r) => [`/y-thuc/bao-ph/${r.id}`]],
        ['xử lý vi phạm', "SELECT student_id AS sid, id FROM discipline_measures WHERE status != 'nhap'", (r) => [`/y-thuc/xu-ly/${r.id}?kemTep=1`]],
        ['trả lại', 'SELECT student_id AS sid, id FROM vi_pham_tra_lai', (r) => [`/y-thuc/tra-lai/${r.id}`]],
        ['Meeting SOS', 'SELECT x.student_id AS sid, x.id FROM meeting_phan m JOIN sos_coordination_actions x ON x.id = m.phoi_hop_id', (r) => [`/phoi-hop-sos/${r.id}/meeting`]],
        ['Meeting vi phạm', 'SELECT x.student_id AS sid, x.id FROM meeting_phan m JOIN discipline_measures x ON x.id = m.xu_ly_id', (r) => [`/y-thuc/xu-ly/${r.id}/meeting`]],
        ['lộ trình', 'SELECT student_id AS sid, id FROM learning_cycles WHERE exam_date IS NOT NULL AND started_at IS NOT NULL AND route IS NOT NULL', (r) => [`/cycles/${r.id}`, `/cycles/${r.id}/buoc-tiep?quyen=1`, `/cycles/${r.id}/tuan-day`]],
      ];
      const loi: string[] = [], thieu: string[] = [], hd = new Set(HV_DANG('HD').map((x) => x.id)), dsMb = new Set(mb.map((x) => x.id));
      const cx = taiKhoanVai('consultant'), ckTvv = cx && await vao(cx);
      /* Seed không có dòng Trả lại / Meeting / ngày thi: dựng tạm, xoá đúng các dòng đó sau vòng (gọi HTTP nên không giữ được giao dịch). */
      const cuoi = (b: string) => mot(`SELECT COALESCE(MAX(id), 0) AS m FROM ${b}`).m, m0 = cuoi('meeting_phan'), t0 = cuoi('vi_pham_tra_lai'), khongNgay = tat('SELECT id FROM learning_cycles WHERE exam_date IS NULL');
      try {
      conn.prepare("INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han) SELECT student_id, id, 'thử', ?1, ?2, ?2 FROM violations").run(P.admin.userId, homNayKt);
      conn.prepare("INSERT OR IGNORE INTO meeting_phan (phoi_hop_id, phan, tao_luc, student_id) SELECT id, 'ket_qua', ?, student_id FROM sos_coordination_actions WHERE status != 'cancelled'").run(homNayKt);
      conn.prepare("INSERT OR IGNORE INTO meeting_phan (xu_ly_id, phan, tao_luc, student_id) SELECT id, 'ket_qua', ?, student_id FROM discipline_measures WHERE status != 'nhap'").run(homNayKt);
      conn.prepare("UPDATE learning_cycles SET exam_date = ? WHERE exam_date IS NULL").run(homNayKt);
      xoaNho();
      const co = (o: any, duong = ''): string[] => !o || typeof o !== 'object' ? [] : Object.entries(o).flatMap(([k, v]) => v === true && k !== 'canFinish' && /^(can[A-Z]|coThe|suaDuoc|duocSua|xacNhanDuoc)/.test(k) ? [duong + k] : co(v, `${duong}${k}.`));
      for (const [ten, sql, urls] of LOAI) {
        const dong = tat(sql), r = dong.find((x) => dsMb.has(x.sid) && !thay(g, x.sid)), y = dong.find((x) => hd.has(x.sid) && !thay(g, x.sid));
        if (!r) { thieu.push(ten); continue; }
        for (const u of urls(r)) {
          const kq = await goi(ck, 'GET', u), x = await kq.text();
          if (kq.status !== 200) { loi.push(`${ten} ${u} → ${kq.status} ${x.slice(0, 90)}`); continue; }
          const c = co(JSON.parse(x)); if (c.length) loi.push(`${ten} ${u}: cờ ghi còn bật: ${[...new Set(c)].join(', ')}`);
          if (ckTvv && !thay(cx, r.sid)) { const s = (await goi(ckTvv, 'GET', u)).status; if (s === 200) loi.push(`TVV ${u} → 200`); }
        }
        if (y) for (const u of urls(y)) { const s = (await goi(ck, 'GET', u)).status; if (s !== 403 && s !== 404) loi.push(`chi nhánh khác ${u} → ${s}`); }
      }
      } finally {
        conn.prepare('DELETE FROM meeting_phan WHERE id > ?').run(m0); conn.prepare('DELETE FROM vi_pham_tra_lai WHERE id > ?').run(t0);
        for (const r of khongNgay) conn.prepare('UPDATE learning_cycles SET exam_date = NULL WHERE id = ?').run(r.id);
        xoaNho();
      }
      assert(!loi.length, loi.join('\n'));
      assert(!thieu.length, `seed thiếu: ${thieu.join(', ')}`);
    });

    await checkAsync('D14-4b · cùng GV đó: đường ghi vẫn 403, dữ liệu không đổi', async () => {
      const cs = coCase.get(sid), pa = mot('SELECT id FROM case_interventions WHERE case_id = ? LIMIT 1', cs)?.id;
      const json = (m: string, u: string, b: unknown = {}) => goi(ck, m, u, Buffer.from(JSON.stringify(b)), 'application/json');
      const GHI: [string, string, unknown?][] = [
        ['PUT', `/attempts/${luot}/scores/listening`, { score: 6 }], ['POST', `/students/${sid}/y-thuc/ghi-nhan`, { loai: 'khac' }], ['PATCH', `/cases/${cs}`, { note: 'x' }],
        ['POST', `/cases/${cs}/interventions`, { action: 'x' }], ['POST', `/students/${sid}/bai-tren-lop`, { classId: h.lop, skill: 'listening', tenBai: 'x', diem: 5, thang: 10, tuan: mot('SELECT MAX(week_start) AS t FROM report_periods WHERE week_start <= ?', homNayKt).t }], ['PATCH', `/cycles/${loTrinh}`, { targetScore: 7 }],
        ['POST', `/students/${sid}/transfer`, { toClassId: h.lop }], ['POST', `/students/${sid}/status`, { status: 'inactive' }], ['PATCH', `/students/${sid}`, { fullName: 'x' }],
        ['POST', `/binh-luan/case/${cs}`, { noiDung: 'x' }], ['POST', '/attachments/link', { ownerType: 'sos_case', ownerId: cs, url: 'https://example.com/a', name: 'a' }], ['POST', `/students/${sid}/xoa`, {}],
        ['DELETE', `/cases/${cs}`], ['POST', `/students/${sid}/cycles`, {}], ...(pa ? [['POST', `/interventions/${pa}/result`, { result: 'x' }] as [string, string, unknown]] : []),
      ];
      const chup = () => JSON.stringify(['students', 'learning_cycles', 'sos_cases', 'case_interventions', 'assessment_attempts', 'violations', 'attachments'].map((b) => mot(`SELECT COUNT(*) AS n, MAX(id) AS m FROM ${b}`)).concat([mot('SELECT * FROM students WHERE id = ?', sid), mot('SELECT * FROM sos_cases WHERE id = ?', cs)]));
      const truoc = chup(), lot: string[] = [];
      for (const [m, u, b] of GHI) { const r = await json(m, u, b); if (r.status !== 403) lot.push(`${m} ${u} → ${r.status} ${(await r.text()).slice(0, 90)}`); }
      assert(!lot.length, lot.join('\n'));
      assert(chup() === truoc, 'dữ liệu đổi');
    });

    await checkAsync('D14-4c · tìm: HV lớp khác nằm ở nhóm riêng (chỉ tên + lớp), nhóm "Lớp của tôi" không phình; HV chi nhánh khác không thấy, không mở được', async () => {
      const tim = async (c: string, q: string, them = '') => await (await goi(c, 'GET', `/students?q=${encodeURIComponent(q)}&gioiHan=6&gon=1${them}`)).json() as any;
      const r = await tim(ck, h.ten);
      assert(!r.rows.some((x: any) => x.id === sid) && r.lopKhac?.some((x: any) => x.id === sid && x.lop === h.code), `lopKhac: ${JSON.stringify(r.lopKhac)}`);
      assert(r.lopKhac.length <= 6 && r.lopKhac.every((x: any) => Object.keys(x).sort().join() === 'fullName,id,lop'), 'chỉ tên + lớp, tối đa 6');
      assert(!(await tim(ck, h.ten[0])).lopKhac, 'một chữ cái: không tìm lớp khác');
      for (const q of [h.maHv, h.email].filter(Boolean)) assert(!(await tim(ck, q)).lopKhac?.length, 'mã / email không tìm ra HV lớp khác');
      assert(!(await tim(ck, xa.ten)).lopKhac?.some((x: any) => x.id === xa.id), 'HV chi nhánh khác: không thấy');
      const trang = await (await goi(ck, 'GET', `/hoc-vien-lop?q=${encodeURIComponent(h.ten)}`)).json() as any;
      assert(!trang.hocVien.some((x: any) => x.id === sid) && trang.lopKhac?.some((x: any) => x.id === sid), 'trang Học viên: nhóm riêng');
      for (const [ten, p] of [['Head', P.mbManager], ['TVV', taiKhoanVai('consultant')], ['BPXL', taiKhoanVai('scheduler')]] as const) if (p) assert(!(await tim(await vao(p), h.ten)).lopKhac, `${ten}: không có nhóm lớp khác`);
      const loi: string[] = [];
      for (const u of duongXem(xa.id, coCase.get(xa.id) ?? null)) { const s = (await goi(ck, 'GET', u)).status; if (s !== 403 && s !== 404) loi.push(`${u} → ${s}`); }
      assert(!loi.length, loi.join('\n'));
    });

    await checkAsync('D14-4f · bình luận chỉ đọc hay viết được tính theo TỪNG việc: GV giữ Case hoặc PA ngoài lớp viết được; GV cùng chi nhánh không giữ gì chỉ đọc', async () => {
      const cs = coCase.get(sid) as number, cu = mot('SELECT owner_user_id AS o FROM sos_cases WHERE id = ?', cs).o, m = (b: string) => mot(`SELECT COALESCE(MAX(id), 0) AS m FROM ${b}`).m, b0 = m('viec_binh_luan'), t0 = m('notifications');
      const xem = async (id: number) => { xoaNho(); const r = await goi(ck, 'GET', `/binh-luan/case/${id}`); assert(r.status === 200, `GET ${r.status}`); return await r.json() as any; };
      const viet = async (id: number) => { xoaNho(); return (await goi(ck, 'POST', `/binh-luan/case/${id}`, Buffer.from(JSON.stringify({ noiDung: 'D14-4f' })), 'application/json')).status; };
      const { kiemXemCase }: any = await import('../cases/cases.ts');
      const paCu: { id: number; u: number | null }[] = [];
      try {
        const d0 = await xem(cs);
        assert(d0.chiDoc === true && Array.isArray(d0.ds) && await viet(cs) === 403, `không giữ gì: chiDoc ${d0.chiDoc}`);
        conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(g.userId, cs); xoaNho();
        assert((await (await goi(ck, 'GET', `/students/${sid}`)).json() as any).viewer.chiXemCaCn === true, 'giữ Case vẫn là hồ sơ "Chỉ xem"');
        assert((await xem(cs)).chiDoc === false && await viet(cs) === 200, 'giữ Case: phải viết được');
        assert((await xem(cs)).ds.some((x: any) => x.noiDung === 'D14-4f' && x.cuaToi), 'thấy bình luận vừa viết');
        conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(cu, cs);
        assert((await xem(cs)).chiDoc === true && await viet(cs) === 403, 'hết giữ: về chỉ đọc');
        /* Người giữ việc Kết quả của một PA đang chạy (không phải chủ Case). */
        let pa = 0;
        for (const h2 of mb) {
          if (thay(g, h2.id) || pa) continue;
          for (const iv of tat(`SELECT iv.id, iv.case_id AS cs, iv.performer_user_id AS u FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
              WHERE COALESCE(sc.student_id, a.student_id) = ? AND iv.status IN ('planned', 'started') AND COALESCE(sc.owner_user_id, 0) != ?`, h2.id, g.userId)) {
            if ((await xem(iv.cs)).chiDoc !== true) continue;
            conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(g.userId, iv.id); paCu.push(iv); xoaNho();
            if (kiemXemCase(qv.moXemCaCn(g), iv.cs).giu.get(iv.id) !== g.userId) continue;
            assert((await xem(iv.cs)).chiDoc === false && await viet(iv.cs) === 200, 'giữ PA: phải viết được'); pa = iv.id; break;
          }
        }
        assert(pa, 'seed: cần PA đang chạy của HV MB ngoài lớp');
        assert((await goi(ck, 'GET', `/binh-luan/case/${coCase.get(xa.id) ?? tat('SELECT a.student_id AS s, sc.id FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id').find((x) => x.s === xa.id || !mb.some((y) => y.id === x.s) && !thay(g, x.s) && HV_DANG('HD').some((y) => y.id === x.s))!.id}`)).status === 403, 'HV chi nhánh khác: 403');
      } finally {
        conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(cu, cs);
        for (const x of paCu) conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(x.u, x.id);
        conn.prepare('DELETE FROM viec_binh_luan WHERE id > ?').run(b0); conn.prepare('DELETE FROM notifications WHERE id > ?').run(t0); xoaNho();
      }
    });

    await checkAsync('D14-4g · nút Dịch ở hồ sơ "Chỉ xem": GV cùng chi nhánh dịch được mô tả Case, vi phạm, bình luận, dòng Cả lớp của đúng lớp HV; chi nhánh khác, HV không thuộc lớp đó: 403', async () => {
      const cs = coCase.get(sid) as number, cu = mot('SELECT summary FROM sos_cases WHERE id = ?', cs).summary, giaCu = process.env.DICH_GIA, vpCu = mot('SELECT id, student_id AS sid, ten, description AS mt FROM violations ORDER BY id LIMIT 1');
      const them = (sql: string, ...v: unknown[]) => Number(conn.prepare(sql).run(...v).lastInsertRowid), tuan = mot('SELECT MAX(week_start) AS t FROM report_periods').t;
      const xoa: [string, number][] = [], them2 = (b: string, id: number) => { xoa.push([b, id]); return id; };
      const luot0 = mot('SELECT COALESCE(MAX(id), 0) AS m FROM dich_luot').m, nho0 = mot('SELECT COALESCE(MAX(rowid), 0) AS m FROM ban_dich').m;
      const gvHd = tat(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND b.code = 'HD' AND ur.status = 'active' AND u.status = 'active'`)
        .map((r) => { xoaNho(); return loadPrincipal(r.id); }).find((p: any) => !p.grants.some((x: any) => x.roleKey !== 'teacher' || x.branchId === mot("SELECT id FROM branches WHERE code = 'MB'").id) && !thay(p, sid));
      assert(gvHd, 'seed: GV HD');
      const ckHd = await vao(gvHd);
      const dich = async (c: string, bang: string, id: number, cot: string, hv?: number) => { xoaNho(); return (await goi(c, 'POST', '/dich', Buffer.from(JSON.stringify({ bang, id, cot, den: 'en', ...(hv && { hv }) })), 'application/json')).status; };
      process.env.DICH_GIA = '1';
      try {
        conn.prepare("UPDATE sos_cases SET summary = 'HV cần luyện thêm đọc hiểu D14.' WHERE id = ?").run(cs);
        conn.prepare("UPDATE violations SET student_id = ?, ten = 'Đi muộn', description = 'HV vào lớp muộn 20 phút D14.' WHERE id = ?").run(sid, vpCu.id);
        const nx = them2('bai_tren_lop', them("INSERT INTO bai_tren_lop (student_id, class_id, skill, tuan, nhan_xet, ghi_boi, ghi_luc) VALUES (?, ?, 'speaking', ?, 'HV nói trôi chảy hơn D14.', ?, 'x')", sid, h.lop, tuan, P.admin.userId));
        const bl1 = them2('viec_binh_luan', them("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'HV đã làm lại bài D14.', 'x')", cs, P.admin.userId));
        const loi: string[] = [];
        for (const [b, id, c] of [['sos_cases', cs, 'summary'], ['violations', vpCu.id, 'mo_ta'], ['bai_tren_lop', nx, 'nhan_xet'], ['viec_binh_luan', bl1, 'noi_dung']] as [string, number, string][]) {
          const [x, y] = [await dich(ck, b, id, c), await dich(ckHd, b, id, c)];
          if (x !== 200 || y !== 403) loi.push(`${b}: cùng chi nhánh ${x}, chi nhánh khác ${y}`);
        }
        /* Dòng "Cả lớp" (ô của LỚP): quyền theo HV chỉ khi HV đó học lớp của dòng — không mở quyền xem cả lớp. */
        const td = them2('tien_do_lop', them("INSERT INTO tien_do_lop (class_id, skill, tuan, noi_dung, ghi_boi, ghi_luc) VALUES (?, 'speaking', '2031-01-06', 'Cả lớp đã học xong Unit 5 D14.', ?, 'x')", h.lop, P.admin.userId));
        const banLop = tat('SELECT student_id AS id FROM enrollments WHERE class_id = ? AND student_id != ?', h.lop, sid).map((x) => x.id), khacLop = mb.find((x) => x.lop !== h.lop && !banLop.includes(x.id))!.id;
        for (const [ten, s, mong] of [['đúng HV của lớp', await dich(ck, 'tien_do_lop', td, 'noi_dung', sid), 200], ['không kèm HV', await dich(ck, 'tien_do_lop', td, 'noi_dung'), 403], ['HV lớp khác', await dich(ck, 'tien_do_lop', td, 'noi_dung', khacLop), 403],
          ['HV chi nhánh khác', await dich(ck, 'tien_do_lop', td, 'noi_dung', xa.id), 403], ['GV chi nhánh khác', await dich(ckHd, 'tien_do_lop', td, 'noi_dung', sid), 403], ['Head', await dich(await vao(P.mbManager), 'tien_do_lop', td, 'noi_dung'), 200]] as [string, number, number][]) if (s !== mong) loi.push(`dòng Cả lớp, ${ten}: ${s}, cần ${mong}`);
        assert(!loi.length, loi.join('\n'));
      } finally {
        conn.prepare('UPDATE violations SET student_id = ?, ten = ?, description = ? WHERE id = ?').run(vpCu.sid, vpCu.ten, vpCu.mt, vpCu.id);
        if (giaCu === undefined) delete process.env.DICH_GIA; else process.env.DICH_GIA = giaCu;
        conn.prepare('UPDATE sos_cases SET summary = ? WHERE id = ?').run(cu, cs);
        for (const [b, id] of xoa) conn.prepare(`DELETE FROM ${b} WHERE id = ?`).run(id);
        conn.prepare('DELETE FROM dich_luot WHERE id > ?').run(luot0); conn.prepare('DELETE FROM ban_dich WHERE rowid > ?').run(nho0); xoaNho();
      }
    });

    await checkAsync('D14-4d · danh sách, số đếm, chuông, việc, Lưu trữ của GV không có HV đó; quyền thường (không cờ) vẫn đóng; chỉ mở ở đúng các đường đã khai (GET, và Dịch: chỉ đọc chữ)', async () => {
      for (const u of ['/students', '/hoc-vien-lop', '/hoc-vien-lop/ids', '/cases', '/my-work', '/my-work?nguoi=tat-ca', '/notifications', '/hoc-vien-lop/luu-tru', `/tim/hoc-vien?q=${encodeURIComponent(h.ten)}&lop=toi`, `/tim/hoc-vien?q=${encodeURIComponent(h.ten)}`]) {
        const r = await goi(ck, 'GET', u), x = await r.text();
        assert(!x.includes(h.ten), `${u}: có HV lớp khác`);
      }
      assert(!thay(g, sid), 'principal thường: vẫn đóng');
      const mo = qv.moXemCaCn(g);
      const hoi = (q: string, ctx: any, p = mo) => { xoaNho(); return qv.can(p, q, ctx); };
      assert(hoi(PERMISSIONS.STUDENT_VIEW, { studentId: sid }) && hoi(PERMISSIONS.ATTEMPT_VIEW, { studentId: sid, classId: h.lop }), 'có cờ: mở theo HV');
      assert(!hoi(PERMISSIONS.STUDENT_VIEW, { classId: h.lop }) && !hoi(PERMISSIONS.ATTEMPT_VIEW, { classId: h.lop }), 'chỉ có lớp: đóng');
      assert(!hoi(PERMISSIONS.STUDENT_VIEW, { studentId: xa.id }), 'chi nhánh khác: đóng');
      assert(!hoi(PERMISSIONS.STUDENT_VIEW, { studentId: sid }, qv.khongQuyenTam(mo)) && !hoi(PERMISSIONS.STUDENT_VIEW, { studentId: sid }, qv.boLopCu(mo)), 'nơi mở quyền ghi / danh sách: đóng');
      const khac = Object.values(PERMISSIONS).filter((q: any) => q !== PERMISSIONS.STUDENT_VIEW && q !== PERMISSIONS.ATTEMPT_VIEW && hoi(q, { studentId: sid }) !== hoi(q, { studentId: sid }, g));
      assert(!khac.length, `quyền khác mở theo: ${khac.join(', ')}`);
      const { readFileSync } = await import('node:fs');
      const dong = readFileSync('server/src/routes/index.ts', 'utf8').split(/\r?\n(?=api\.)/).filter((x) => x.includes('moXemCaCn(principalOf(req))')).map((x) => x.match(/^api\.(\w+)\('([^']+)'/)!.slice(1).join(' '));
      assert(dong.join('\n') === DUONG_MO_CA_CN.join('\n'), `đường mở khác danh sách đã khai:\n${dong.join('\n')}`);
    });
  } finally {
    xoaSach();
    for (const r of cu) conn.prepare('UPDATE users SET anh = ?, anh_truoc = ? WHERE id = ?').run(r.anh, r.anh_truoc, r.id);
    kt.datKhoTepChoKiemThu(null);
    await new Promise((r) => may.close(r));
  }
}
