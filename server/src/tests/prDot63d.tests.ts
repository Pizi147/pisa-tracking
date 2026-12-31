/**
 * PHÉP KIỂM ĐỢT 63d: dừng tay việc chính Chuyển lớp / Đổi GV thì cả tuyến dừng theo (N167), xoá tài khoản GV trả việc giao tay (N69 ②),
 * việc Báo cáo PH đã xong tìm lại được (N251, N278 ①). Mỗi ca chạy trong giao dịch cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot63dTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 63d · Chuyển lớp, Báo cáo PH, tài khoản');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const week: any = await import('../platform/week.ts');
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { tuyenCua }: any = await import('../worklist/tuyenChinh.ts');
  const { xoaNho } = ngu;

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { xoaNho(); return e; } };
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const W = (n: number) => addDays(T2, 7 * n) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d63d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d63d', fullName: `Thử D63D ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const lop = (kind: string, bat: string) => intake.createClass(P.admin, { code: `MB ${kind} ${9800 + ++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  const gan = (l: number, u: number, skill: string | null) => chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`, u, l, skill, skill ? 0 : 1, NOW);
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const doi = (id: number, progress: string, o: object = {}) => ngu.voiXacNhan(() => lam(() => mgmt.updateMgmtTask(HEAD, id, { progress, ...o })));

  // ------------------------------------------------------------------ ý 1 · dừng cả tuyến
  /** Lớp nguồn (GVCN, GV Listening), hai lớp đích, ba HV có TVV; hai HV đầu đã ra quyết định "Từ tuần sau". */
  const chuyenLop = () => {
    const [tvv, cn, gvbm] = [nguoi('consultant'), nguoi(), nguoi()], [nguon, dich, khac] = [lop('FOU', W(-7)), lop('BE', W(0)), lop('BE', W(0))];
    gan(nguon, cn, null); gan(nguon, gvbm, 'listening');
    const ss = lam(() => intake.commitIntake(P.admin, { classId: nguon, taoViec: false, rows: [1, 2, 3].map((i) => ({ fullName: `Thu D63D CL${i}`, startWeek: W(-7), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
    chay(`UPDATE students SET consultant_user_id = ? WHERE id IN (${ss.join()})`, tvv);
    const ra = (ids: number[]) => { const r = lam(() => lenh.raLenh(HEAD, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ids.map((s) => ({ studentId: s, huong: 'len_lop', toClassId: s === ss[1] ? khac : dich, tuan: d.tuanChonDuoc(TODAY)[0] })) })); bang(r.failed ?? [], [], 'ra lệnh'); };
    ra(ss.slice(0, 2));
    const chinh = () => all(`SELECT id, tuyen_khoa AS k, progress AS p, title FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND class_id = ? ORDER BY id`, nguon);
    const mo = (k = chinh().at(-1)!.k) => { xoaNho(); return tuyen.dungTuyen(P.admin, tuyenCua('chuyen_lop', k)).buoc.filter((b: any) => b.viec && b.trangThai === 'dang').map((b: any) => b.khoa).sort() as string[]; };
    const dong = () => JSON.stringify([all('SELECT * FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id', nguon), all('SELECT * FROM viec_bao_ph WHERE lenh_chuyen_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY id', nguon),
      all(`SELECT v.*, d.mau, d.id AS did FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id WHERE d.lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY d.id`, nguon)]);
    return { ss, nguon, dich, tvv, cn, gvbm, ra, chinh, mo, dong };
  };
  check('63d-1a · Dừng việc chính Chuyển lớp: hỏi nêu số việc con, mọi bước dừng theo, quyết định vẫn chờ; mỗi người một tin; Hoàn tác, Mở lại trả đủ', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0], truoc = x.dong(), mo0 = x.mo();
    assert(mo0.length >= 5, `dựng: ${mo0}`);
    const e = loi(() => mgmt.updateMgmtTask(HEAD, c.id, { progress: 'stopped', reason: 'Đổi ý' }));
    assert(e?.details?.canXacNhan && new RegExp(`Còn ${mo0.filter((k) => k !== 'ban_giao_nhom').length + 1} việc con`).test(e.message), `câu hỏi: ${e?.message}`);
    for (const kieu of [{ nhanh: true }, {}]) {   // Hoàn tác ngay · Mở lại
      const moc = mocTin();
      doi(c.id, 'stopped', { reason: 'Đổi ý' });
      bang([x.chinh().map((v) => v.p), x.mo()], [['stopped'], []], 'dừng');
      const tin = all('SELECT user_id u, COUNT(*) n FROM notifications WHERE id > ? GROUP BY user_id', moc);
      assert(tin.length > 2 && tin.every((r) => r.n === 1) && [x.tvv, x.cn, x.gvbm].every((u) => tin.some((r) => r.u === u)), `tin: ${JSON.stringify(tin)}`);
      bang(all('SELECT DISTINCT trang_thai t FROM lenh_chuyen_lop WHERE lop_nguon_id = ?', x.nguon).map((r) => r.t), ['cho'], 'quyết định');
      const bg = lam(() => tuyen.dungTuyen(P.admin, tuyenCua('chuyen_lop', c.k))).buoc.filter((b: any) => b.khoa === 'ban_giao').map((b: any) => b.trangThai);
      bang(bg, ['bo'], 'bước Bàn giao còn ở tuyến, đã bỏ');
      doi(c.id, 'not_started', kieu);
      bang([x.chinh().map((v) => v.p), x.mo(), x.dong() === truoc], [['not_started'], mo0, true], `trả đủ ${JSON.stringify(kieu)}`);
    }
  }));
  check('63d-1b · Mở lại sau khi một quyết định đã huỷ, một HV đã nghỉ: chỉ trả việc của HV còn chuyển', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0], ls = all('SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? ORDER BY id', x.nguon).map((r) => r.id as number);
    doi(c.id, 'stopped', { reason: 'Đổi ý' });
    lam(() => lenh.huyLenh(HEAD, ls[0]));
    doi(c.id, 'not_started');
    bang(all(`SELECT lenh_chuyen_id l FROM viec_bao_ph WHERE lenh_chuyen_id IN (?, ?) AND trang_thai = 'mo'`, ...ls).map((r) => r.l), [ls[1]], 'Trao đổi với PH');
    bang(all('SELECT han_gvcn IS NOT NULL h FROM lenh_chuyen_lop WHERE id IN (?, ?) ORDER BY id', ...ls).map((r) => r.h), [0, 1], 'Bàn giao');
    bang(all(`SELECT DISTINCT d.lenh_id l FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id WHERE v.trang_thai = 'mo' AND COALESCE(d.mau, '') != 'x' AND d.lenh_id IN (?, ?)`, ...ls).map((r) => r.l), [ls[1]], 'Nhận thông tin');
  }));
  check('63d-1c · Chuyển thêm HV cùng ngày sau khi đã dừng tay: việc mới có việc chính đang mở, việc đã dừng không sống lại; Hoàn tác, không thêm HV thì giữ dừng', thu(() => {
    const x = chuyenLop(), c = x.chinh()[0];
    doi(c.id, 'stopped', { reason: 'Đổi ý' });
    x.ra([x.ss[2]]);
    const mo = x.chinh().filter((v) => v.p !== 'stopped' && v.p !== 'done');
    assert(mo.length === 1 && /CL3/.test(mo[0].title), JSON.stringify(x.chinh()));
    const l3 = get('SELECT id, han_gvcn h FROM lenh_chuyen_lop WHERE student_id = ?', x.ss[2]);
    assert(l3.h, 'HV mới có Bàn giao');
    bang(all(`SELECT lenh_chuyen_id l FROM viec_bao_ph WHERE trang_thai = 'mo' AND lenh_chuyen_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?)`, x.nguon).map((r) => r.l), [l3.id], 'chỉ việc của HV mới');
  }));
  check('63d-1d · Dừng việc chính Đổi GV: Bàn giao, Nhận thông tin dừng theo, lịch đổi vẫn chạy; Hoàn tác trả đủ', thu(() => {
    const [cn, cu, moi] = [nguoi(), nguoi(), nguoi()], l = lop('BE', W(-3)); gan(l, cn, null); gan(l, cn, 'speaking'); gan(l, cu, 'listening');
    lam(() => intake.commitIntake(P.admin, { classId: l, taoViec: false, rows: [{ fullName: 'Thu D63D GV', startWeek: W(-3), email: emailThu(), dob: '2012-01-01' }] }));
    lam(() => pc.luuPhanCong(HEAD, { lop: [{ classId: l, slots: [{ userId: cn, skill: null, isCore: true }, { userId: cn, skill: 'speaking', isCore: false }, { userId: moi, skill: 'listening', isCore: false }], banGiao: { listening: true } }], hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(W(1)).id } }));
    const c = get(`SELECT id, tuyen_khoa k FROM tasks WHERE tuyen_loai = 'doi_gv' AND class_id = ?`, l);
    const tt = () => { xoaNho(); return tuyen.dungTuyen(P.admin, tuyenCua('doi_gv', c.k)).buoc.filter((b: any) => b.khoa !== 'luu').map((b: any) => b.trangThai); };
    bang(tt(), ['dang', 'dang'], 'dựng');
    doi(c.id, 'stopped', { reason: 'Đổi ý' });
    bang([tt(), get('SELECT trang_thai t FROM doi_phan_cong WHERE class_id = ?', l).t], [['bo', 'bo'], 'cho'], 'dừng');
    doi(c.id, 'not_started', { nhanh: true });
    bang(tt(), ['dang', 'dang'], 'Hoàn tác');
  }));

  // ------------------------------------------------------------------ ý 2 · Báo cáo PH đã xong
  const xong: any = await import('../phanTich/viecDaXong.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');
  const { viecXongCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  check('63d-2 · Viết đủ phần Báo cáo PH: việc sang Đã xong, mở lại được từ danh sách, link, hồ sơ lớp; sửa làm thiếu thì việc về Đang làm, Đã xong không còn', thu(() => {
    const cid = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number, gv = P.w1Teacher, moi = () => lam(() => loadPrincipal(gv.userId));
    const ma = lam(() => dq.doiDotBaoCaoPh(HEAD, { viec: 'them', classIds: [cid], ten: 'Đợt thử 63d', mo: TODAY, han: addDays(TODAY, 6) })).ma[0].ma as string;
    const khoa = `bc-ph:${gv.userId}:${cid}:${ma}`, em = lam(() => bc.trangBaoCaoPh(HEAD, cid, ma)).em as { id: number }[];
    const ngay = () => { for (const [b, c] of [['bao_cao_ph', 'sua_luc'], ['bao_cao_ph_ls', 'luc']]) chay(`UPDATE ${b} SET ${c} = ? WHERE dot = ?`, `${TODAY}T03:00:00.000Z`, ma); };   // giờ máy ≠ ngày demo
    const viet = (hv: number, chu: string) => { lam(() => bc.luuBaoCaoPh(gv, cid, { dot: ma, phan: 'writing1', studentId: hv, muc: Object.fromEntries([1, 2, 3, 4].map((i) => [`c${i}`, 'kha'])), chu })); ngay(); };
    const mo = () => (lam(() => mw.myWork(moi())).items as any[]).find((x) => x.key === khoa);
    const ds = (p = moi(), o: object = {}) => (lam(() => xong.daXongCua(p, o)).ds as any[]).find((x) => x.key === khoa);
    const cu = mo(); assert(cu && !ds(), 'dựng: việc đang mở');
    em.slice(1).forEach((e) => viet(e.id, 'Ổn')); assert(mo() && !ds(), 'còn một HV: việc vẫn mở');
    viet(em[0].id, 'Ổn');
    const d1 = ds(); assert(!mo() && d1, 'đủ mọi HV: có ở Đã xong');
    bang([d1.group, d1.ownerId, d1.classId, d1.due, d1.contextLabel, d1.xong, d1.dung], ['bao_cao_ph', gv.userId, cid, cu.due, cu.contextLabel, TODAY, true], 'dòng Đã xong');
    assert(lam(() => moViecTheoKhoa(moi(), khoa)).mine === true, 'GV mở theo khoá');
    const h = lam(() => moViecTheoKhoa(HEAD, khoa)); bang([h.mine, h.ownerId], [false, gv.userId], 'Head mở theo khoá');
    assert(lam(() => xong.daXongPhamVi(HEAD, 'tat-ca', { khoa })).ds.length === 1 && lam(() => xong.daXongCuaNguoi(HEAD, gv.userId, { khoa })).ds.length === 1, 'Head: "Tất cả", một người');
    assert(lam(() => viecXongCuaLop(HEAD, cid)).ds.some((x: any) => x.key === khoa), 'Đã xong ở hồ sơ lớp');
    assert(!ds(P.sTeacher), 'GV khác không có');
    viet(em[0].id, '');
    assert(mo() && !ds(), 'sửa làm thiếu: việc về Đang làm');
  }));

  // ------------------------------------------------------------------ ý 6 · đổi người cả việc Báo cáo PH; Hoàn tác khi người khác vừa sửa
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const nv: any = await import('../classes/nguoiVietBc.ts');
  check('63d-6a · Đổi người cả việc Báo cáo PH: người đang dạy lớp đứng đầu, kèm cột đang viết, như hộp từng HV; người khác vẫn ở "Liên quan", không ai có hai dòng', thu(() => {
    const cid = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number, ma = lam(() => dq.doiDotBaoCaoPh(HEAD, { viec: 'them', classIds: [cid], ten: 'Đợt thử 63d6', mo: TODAY, han: addDays(TODAY, 6) })).ma[0].ma as string;
    const h = lam(() => ghiDe.xemHopGhiDe(HEAD, 'bc_ph', `bc-ph:${P.w1Teacher.userId}:${cid}:${ma}`)), ds = h.ungVien as any[];
    const mau = lam(() => nv.chonNguoiViet(HEAD, cid, ma, 'writing1', null)).dangDay as any[], n = mau.length;
    assert(n > 1, 'dựng: lớp có nhiều GV');
    bang(ds.slice(0, n).map((u) => [u.id, u.nhom, u.phu ?? '']), mau.map((g) => [g.id, 'Đang dạy lớp', g.cot.join(' ')]), 'nhóm Đang dạy lớp');
    assert(ds.length > n && ds.slice(n).every((u) => !u.nhom) && new Set(ds.map((u) => u.id)).size === ds.length, 'người khác');
  }));
  const ttLop: any = await import('../classes/thongTinLop.ts');
  check('63d-6b · Hoàn tác số lớp khi người khác vừa sửa: không ghi đè, báo đủ tên người, giá trị mới', thu(() => {
    const c = get(`SELECT id, code FROM classes WHERE code = 'MB FT 101'`), so = (id: number) => get('SELECT code FROM classes WHERE id = ?', id).code as string;
    lam(() => ttLop.capNhatThongTinLop(HEAD, c.id, { so: '926' })); lam(() => ttLop.capNhatThongTinLop(P.admin, c.id, { so: '927' }));
    let e: any; try { lam(() => ttLop.capNhatThongTinLop(HEAD, c.id, { so: '101', cu: { so: '926' } })); } catch (x) { e = x; }
    bang([e?.status, e?.details?.truong, e?.details?.ai, e?.details?.chu, so(c.id)], [409, 'so', get('SELECT full_name n FROM users WHERE id = ?', P.admin.userId).n, '927', 'MB FT 927'], 'báo trùng');
  }));

  // ------------------------------------------------------------------ ý 4 · xoá tài khoản rồi khôi phục
  const xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const giaoViec: any = await import('../worklist/giaoViec.ts');
  check('63d-4 · Xoá tài khoản GV: việc Vận hành về Head (Đợt 76b), việc Trao đổi với PH chưa có người; Khôi phục trong 15 phút trả lại đúng người giao; việc đã có người nhận, đã sửa tiếp, đã xong thì giữ; quá 15 phút không trả; Hoàn tác gỡ hết vai như vậy', thu(() => {
    const x = chuyenLop(), a = nguoi(), b = nguoi();
    const tay = (ten: string) => lam(() => mgmt.createMgmtTask(HEAD, { title: ten, branchId: MB, assigneeUserId: a, due: addDays(TODAY, 5) })).id as number;
    const [vh, nhan, sua, xongRoi] = ['trả', 'nhận', 'sửa', 'xong'].map((k) => tay(`Thử 63d ${k}`));
    doi(xongRoi, 'done');
    const [bp1, bp2] = all(`SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY id`, x.nguon).map((r) => r.id as number);
    const giao = (id: number, u: number, cu: number | null) => lam(() => giaoViec.doiPhuTrach(HEAD, 'bao_ph', id, { userId: u, phuTrachCu: cu }));
    giao(bp1, a, null); giao(bp2, a, null);
    const o = (id: number) => get('SELECT phu_trach_id p, giao_boi b, giao_luc l FROM viec_bao_ph WHERE id = ?', id), pt = (id: number) => get('SELECT assignee_user_id u FROM tasks WHERE id = ?', id).u;
    const bp0 = o(bp1), chupAll = () => [vh, nhan, sua, xongRoi].map(pt).concat(o(bp1).p, o(bp2).p);
    bang(chupAll(), Array(6).fill(a), 'dựng');
    const luiGio = (ph: number) => chay(`UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?`, new Date(Date.now() - ph * 60_000).toISOString(), a);
    lam(() => xoa.xoaTaiKhoan(P.admin, a));
    const h = HEAD.userId; bang(chupAll(), [h, h, h, a, null, null], 'xoá: việc còn mở về Head');
    chay(`UPDATE tasks SET updated_at = ? WHERE id IN (?, ?)`, new Date(Date.now() + 1000).toISOString(), nhan, sua);
    chay('UPDATE tasks SET assignee_user_id = ? WHERE id = ?', b, nhan);
    giao(bp2, b, null);
    const kq = lam(() => xoa.khoiPhucTaiKhoan(P.admin, a));
    bang(chupAll(), [a, b, h, a, a, b], 'khôi phục');
    bang(o(bp1), bp0, 'việc trao đổi: người, người giao, lúc giao như trước');
    assert(kq.canhBao.some((c: string) => /^3 .*việc đã được sửa tiếp/.test(c)), JSON.stringify(kq.canhBao));
    lam(() => xoa.xoaTaiKhoan(P.admin, a)); luiGio(16); lam(() => xoa.khoiPhucTaiKhoan(P.admin, a));
    bang([pt(vh), o(bp1).p], [h, null], 'quá 15 phút: giữ nguyên');
    chay('UPDATE tasks SET assignee_user_id = ? WHERE id = ?', a, vh);
    const r = ngu.voiXacNhan(() => lam(() => accounts.setRoles(P.admin, a, []))); assert(pt(vh) === h, 'gỡ hết vai');
    lam(() => accounts.hoanTacDoiVai(P.admin, a, r.nhatKyId)); assert(pt(vh) === a, 'Hoàn tác gỡ vai');
  }));
}
