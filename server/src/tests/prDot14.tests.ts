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
  const hvl: any = await import('../classes/hocVienLop.ts');
  const cl: any = await import('../classes/classes.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const { addDaysIso, XEM_TOI_KHI_XONG }: any = await import('../../../shared/domain/index.ts');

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

  check('D14-3b · HV chuyển đi: GV + GVCN đang dạy thấy ở nhóm "HV cũ" (sang lớp nào, đến ngày nào) tới D+30, hôm sau hết; bảng chính, sĩ số, Học viên & Lớp, xuất Excel không có HV đó', () => thu(() => {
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
    assert(!tr.hocVien.some((h: any) => h.id === sid && h.classId === ft), 'Học viên & Lớp (nguồn của Xuất Excel) còn HV cũ ở lớp');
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

  check('D14-3d · vai khác không có nhóm HV cũ; GV không dạy lớp 403; GV vào lớp sau ngày HV rời: thấy tên, không mở được hồ sơ; HV đã lưu trữ thì hết', () => thu(() => {
    batDauPc('2026-01-05');
    const D = addDaysIso(T, -10), sid = roiLop(D, lopKhac.id);
    assert(cuCua(P.mbManager.userId).length === 0 && cuCua(P.admin.userId).length === 0, 'Head / Quản trị');
    const gvNgoai = ngoai('MB');
    assert(ma(() => cl.hvCuCuaLop(gvNgoai, ft)) === 403, 'GV ngoài lớp');
    assert(cuCua(gvLop).find((r) => r.id === sid)?.xemHoSo !== false, 'GV từng dạy phải mở được hồ sơ');
    batDauPc(addDaysIso(D, 1));
    assert(cuCua(gvLop).find((r) => r.id === sid)?.xemHoSo === false, 'GV chưa từng dạy HV: không link dẫn tới 403');
    conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(T, sid);
    assert(!cuCua(gvLop).some((r) => r.id === sid), 'đã lưu trữ');
  }));

}
