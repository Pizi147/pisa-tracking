/**
 * PHÉP KIỂM ĐỢT 14 (N359 ② ③, N360, N368 ④, N369 — chủ SP 23/12): Admin đổi người viết Báo cáo PH · lớp cũ, HV cũ ở cuối · GV tìm và xem HV cùng chi nhánh ·
 * cảm xúc bình luận · ảnh đại diện. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot14Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 14 · đổi người Báo cáo PH · lớp cũ, HV cũ · tìm HV cùng chi nhánh · cảm xúc · ảnh đại diện');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tat = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  let so = 0;
  /** Tài khoản thử tạo trong giao dịch của ca (cuộn lại cùng ca). */
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot14.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot14-${ten}`, fullName: `DOT14 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const dongCua = (p: any, f: Record<string, unknown> = {}) => { xoaNho(); return (mw.myWork(loadPrincipal(p.userId), f).items ?? []) as any[]; };

  // ---------------------------------------------------------------- Việc 2 · N359 ②
  const viecBc = dongCua(P.mbManager, { nguoi: 'tat-ca' }).find((x) => x.group === 'bao_cao_ph' && /^bc-ph:\d+:\d+:/.test(x.key));
  const viecKhac = dongCua(P.mbManager, { nguoi: 'tat-ca' }).find((x) => ghiDe.loaiCua(x) && !['bc_ph', 'bc_ph_qh'].includes(ghiDe.loaiCua(x)));

  check('D14-2a · Admin chi nhánh đổi được người viết Báo cáo PH: người nhận thấy việc ở "Của tôi" và viết được; Hoàn tác về người cũ', () => thu(() => {
    assert(viecBc, 'seed: cần một việc Báo cáo PH ở MB');
    const admin = taiKhoan('admin', 'office_admin', 'MB'), nhan = taiKhoan('nhan', 'teacher', 'MB');
    const [, , lop, ...d] = viecBc.key.split(':'), dot = d.join(':');
    assert(ma(() => ghiDe.xemHopGhiDe(admin, 'bc_ph', viecBc.key)) === 200, 'Admin mở được hộp đổi người');
    ghiDe.doiGhiDe(admin, 'bc_ph', { khoa: viecBc.key, userId: nhan.userId, phuTrachCu: null });
    assert(dongCua(nhan).some((x) => x.key === viecBc.key && x.mine), 'người nhận thấy việc');
    const p = loadPrincipal(nhan.userId), cid = Number(lop);
    const phan = bc.trangBaoCaoPh(p, cid, dot).phan.map((x: any) => x.khoa).filter((k: string) => ma(() => bc.phanBaoCaoPh(p, cid, dot, k)) === 200 && bc.phanBaoCaoPh(p, cid, dot, k).viet);
    assert(phan.length > 0, 'người nhận không viết được phần nào');
    const em = bc.phanBaoCaoPh(p, cid, dot, phan[0]).em[0];
    assert(ma(() => bc.luuBaoCaoPh(p, cid, { dot, phan: phan[0], studentId: em.id, muc: {}, chu: 'Ghi thử' })) === 200, 'người nhận lưu được');
    ghiDe.doiGhiDe(admin, 'bc_ph', { khoa: viecBc.key, userId: null, phuTrachCu: nhan.userId });
    assert(!dongCua(nhan).some((x) => x.key === viecBc.key), 'Hoàn tác: người nhận hết việc');
  }));

  check('D14-2b · cờ tên bấm được: Admin chỉ ở hai loại Báo cáo PH của chi nhánh mình (kể cả BC PH quá hạn)', () => thu(() => {
    const admin = taiKhoan('admin', 'office_admin', 'MB'), adminCp = taiKhoan('admincp', 'office_admin', 'CP');
    const cn = mot('SELECT branch_id AS b FROM classes WHERE id = ?', Number(viecBc.key.split(':')[2])).b;
    const thuCo = (p: any, them: any = {}) => { const it = { key: viecBc.key, group: 'bao_cao_ph', classId: viecBc.classId, ...them } as any; xoaNho(); ghiDe.apDungGhiDe(p, [it], { tatCa: true, sinhLai: null }); return !!it.doiNguoi; };
    assert(thuCo(admin) && thuCo(admin, { key: `bc-ph-qh:${viecBc.key.split(':').slice(2).join(':')}`, group: 'bc_ph_qua_han' }), 'Admin MB: hai loại Báo cáo PH bấm được');
    assert(!thuCo(adminCp), 'Admin CP: việc MB không bấm được');
    assert(!thuCo(admin, { key: `khai_bac:${viecBc.classId}`, group: 'khai_bac' }) && !thuCo(admin, { key: `lich-su:${viecBc.classId}`, group: 'missing_data' }), 'loại khác không bấm được');
    assert(ghiDe.doiDuoc(admin, cn, 'bc_ph') && ghiDe.doiDuoc(admin, cn, 'bc_ph_qh') && !ghiDe.doiDuoc(admin, cn) && !ghiDe.doiDuoc(admin, cn, 'cham'), 'doiDuoc theo loại');
    assert(dongCua(admin, { nguoi: 'tat-ca' }).filter((x) => x.key === viecBc.key).every((x) => x.doiNguoi?.loai === 'bc_ph'), 'dòng Công việc của Admin mang cờ đổi người (panel đọc cờ này)');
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
}
