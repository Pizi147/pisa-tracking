/**
 * PHÉP KIỂM GV-1 (N58, chủ SP 20/11 — giao việc liên phòng ban, máy chủ; thiết kế `docs/superpowers/specs/2026-11-20-bpxl-giao-viec/thiet-ke.md` B, B2):
 *  · giao Trao đổi với PH cho Admin → Admin thấy ở /my-work ("{tên} giao"), ghi kết quả được; TVV cũ rời "Của tôi", thành người theo dõi, thấy ở /my-work/theo-doi.
 *  · Về mặc định · Hoàn tác (+ 409 sau thay đổi khác) · đổi song song · ngoài chi nhánh 400 · không quyền đổi 403 · người theo dõi ghi 403 · IDOR chi nhánh khác.
 *  · Người được giao bị xoá / hết vai → việc về người theo luật, người đó không ghi được · người nhận cũ không ghi được.
 *  · Tin chuông đúng người, không gửi chính người làm, không trùng tin N41 · id dùng lại sau Hoàn tác không thừa hưởng người theo dõi.
 *  · Meeting CX / GĐCN ba phần, TVV nhập hộ · Head "Tất cả" thấy Phối hợp đã giao · CX thuần: summary khớp dòng · đổi GVCN thật (+ Hoàn tác) / TVV ·
 *    xoá HV → khôi phục thùng rác giữ người theo dõi + lịch sử · migrate chạy hai lần.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrGiaoViecTests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nGV-1 · giao việc liên phòng ban: phụ trách · theo dõi · hạn · Meeting ba phần · /my-work');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const xoaTK: any = await import('../platform/xoaTaiKhoan.ts');
  const students: any = await import('../students/students.ts');
  const { nguoiVaiCuaChiNhanh } = await import('../platform/audit.ts');
  const mwMod: any = await import('../worklist/mywork.ts');
  const { myWork, NHOM_VIEC_TVV } = mwMod;
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const lop = classId('MB FT 101');
  const mbId = mot(`SELECT branch_id FROM classes WHERE id = ?`, lop).branch_id as number;
  let soTk = 0;
  const taiKhoan = (ten: string, role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `giaoviec.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-giaoviec-${ten}`, fullName: `GIAOVIEC ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant'); const tvv2 = taiKhoan('tvv2', 'consultant');
  const admin = taiKhoan('admin', 'office_admin'); const cx = taiKhoan('cx', 'cx'); const ngoai = taiKhoan('ngoai', 'consultant', 'CP');
  let dem = 0;
  const moiEm = (): number => {
    const ten = `GIAOVIEC HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `giaoviec-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    const cy = mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id);
    boLichTuTao(conn, cy.id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  /** Trao đổi với PH về vi phạm: GVBM ghi một vi phạm, GVCN xác nhận xử lý → việc TVV. */
  const xuLy = (sid: number) => {
    const vid = viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    return { mid: m.id as number, id: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const baoPhViPham = (sid: number): number => xuLy(sid).id;
  const meeting = (sid: number) => {
    const att = mot(`SELECT a.id FROM assessment_attempts a WHERE a.status != 'cancelled' AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = 'cx_meeting_student')
        AND NOT ${LUOT_SAU_THI_SQL('a')} LIMIT 1`).id;
    const aid = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 1, 'pending', ?)`)
      .run(att, sid, new Date().toISOString()).lastInsertRowid);
    ph.confirmCoordination(gvcn, aid, { performedOn: TODAY, note: 'Cần meeting CX với HV' });
    gv.sinhKetQuaMeeting(aid, sid);   // N206 Q2: Kết quả sinh khi Xếp lịch xong — dựng thẳng (= Xếp lịch xong rồi Hoàn tác) để phép cũ thử hai phần
    const phan = hang('SELECT * FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan', aid);
    return { aid, xep: phan.find((r) => r.phan === 'xep_lich'), kq: phan.find((r) => r.phan === 'ket_qua'), bpId: mot('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', aid)?.id as number };
  };
  const phoiHopViec = (sid: number, kind = 'gvcn_meeting') => {   // BAOPH-0: talk_family là nguồn việc TVV — không giao ở phoi_hop
    const att = mot(`SELECT a.id FROM assessment_attempts a WHERE a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND a.student_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = ?)
        AND NOT ${LUOT_SAU_THI_SQL('a')} LIMIT 1`, kind).id;
    return Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, ?, 1, 'pending', ?)`)
      .run(att, sid, kind, new Date().toISOString()).lastInsertRowid);
  };
  const giao = (p: any, loai: string, id: number, userId: number | null) => gv.doiPhuTrach(p, loai, id, { userId, phuTrachCu: gv.xemGiaoViec(P.admin, loai, id).duocGiao ? gv.xemGiaoViec(P.admin, loai, id).phuTrach[0].id : null });
  const items = (p: any, f: Record<string, unknown> = {}) => { xoaNho(); return ((myWork(p, f) as any).items ?? []) as any[]; };
  const theoDoi = (loai: string, id: number) => hang('SELECT user_id, nguon FROM viec_theo_doi WHERE loai = ? AND ref_id = ? ORDER BY user_id', loai, id);
  const tin = (khoa: string) => hang(`SELECT user_id FROM notifications WHERE dedup_key LIKE ?`, `${khoa}%`).map((r) => r.user_id as number);
  const ma = async (fn: () => unknown): Promise<number | null> => { try { await fn(); return null; } catch (e: any) { return e?.status ?? e?.statusCode ?? -1; } };

  await checkAsync('GV1-1 · Trao đổi với PH về vi phạm: theo dõi mặc định GVCN (gvcn) + GV ghi (gv_ghi) · TVV giao cho Admin → Admin thấy ("{tên} giao"), TVV rời "Của tôi", thành người theo dõi', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    const td0 = theoDoi('bao_ph', id);
    assert(td0.some((r) => r.user_id === gvcn.userId && r.nguon === 'gvcn') && td0.some((r) => r.user_id === gvbm.userId && r.nguon === 'gv_ghi') && !td0.some((r) => r.user_id === tvv.userId),
      `theo dõi mặc định: ${JSON.stringify(td0)}`);
    const k = giao(tvv, 'bao_ph', id, admin.userId);
    assert(k.duocGiao && k.phuTrach[0].id === admin.userId && k.hoanTac, JSON.stringify(k.phuTrach));
    const cuaAdmin = items(admin).find((x) => x.key === `bao-ph:${id}`);
    assert(cuaAdmin && cuaAdmin.mine && cuaAdmin.giaoBoi === 'GIAOVIEC TVV' && cuaAdmin.group === 'bao_ph_yt', `Admin: ${JSON.stringify(cuaAdmin)}`);
    assert(!items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `bao-ph:${id}`), 'TVV cũ không còn ở Của tôi');
    assert(theoDoi('bao_ph', id).some((r) => r.user_id === tvv.userId && r.nguon === 'tvv'), 'TVV cũ (người theo luật tự giao đi) theo dõi, giữ nguồn tvv');
    xoaNho();
    const d = gv.viecTheoDoi(tvv).nhom.find((g: any) => g.loai === 'bao_ph')?.mo.find((x: any) => x.refId === id);
    assert(d && d.phuTrach === 'GIAOVIEC ADMIN' && d.trangThai === 'mo', 'tab Đang theo dõi');
    assert(tin(`gv:bao_ph:${id}:giao:`).includes(admin.userId) && !tin(`gv:bao_ph:${id}:giao:`).includes(tvv.userId), 'Admin nhận tin, người làm (TVV) không');
    bp.ghiKetQuaBaoPh(admin, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV, mẹ hứa nhắc HV' });
    assert(mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'Admin ghi xong');
    const nhan = tin(`gv:bao_ph:${id}:ket_qua:`);
    assert(nhan.includes(tvv.userId) && nhan.includes(gvbm.userId) && !nhan.includes(admin.userId) && !nhan.includes(gvcn.userId), `tin kết quả: ${JSON.stringify(nhan)}`);
    assert(JSON.stringify(tin(`bao-ph-vp:${id}`)) === JSON.stringify([gvcn.userId]), 'GVCN: đúng MỘT tin (tin N41 sẵn có)');
    xoaNho();
    assert(gv.viecTheoDoi(tvv).nhom.find((g: any) => g.loai === 'bao_ph')?.vuaXong.some((x: any) => x.refId === id), 'vừa xong 7 ngày');
  }));

  await checkAsync('GV1-2 · Về mặc định · Hoàn tác · 409 (sau thay đổi khác, đổi song song, phuTrachCu cũ) · N287: 400 tài khoản khoá · 403 không quyền / người theo dõi / người nhận cũ', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    assert(await ma(() => gv.doiPhuTrach(tvv, 'bao_ph', id, { userId: admin.userId })) === 400, 'thiếu phuTrachCu → 400');
    const khoa = taiKhoan('khoa', 'consultant', 'CP'); conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(khoa.userId);
    assert(await ma(() => giao(tvv, 'bao_ph', id, khoa.userId)) === 400, 'N287: tài khoản khoá → 400');
    /* Rà 25/11 (việc 4): kiểm người theo dõi theo LÔ — một tài khoản khoá / id hỏng trong danh sách → 400, không ai được thêm. */
    const soTd = () => mot(`SELECT COUNT(*) AS n FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`, id).n;
    const td0 = soTd();
    assert(await ma(() => gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [tvv2.userId, khoa.userId] })) === 400 && soTd() === td0, 'N287: lô có tài khoản khoá → 400, không thêm ai');
    assert(await ma(() => gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [tvv2.userId, 'x'] })) === 400 && soTd() === td0, 'lô có id hỏng → 400');
    assert(await ma(() => giao(gvbm, 'bao_ph', id, admin.userId)) === 403, 'GVBM (người theo dõi, không phụ trách) đổi → 403');
    giao(tvv, 'bao_ph', id, admin.userId);
    /* LPB-0 (N73 ④, chủ SP 26/11): người ĐÃ GIAO (TVV) đổi tiếp được — kiểm bằng người không giữ, không giao: TVV khác cùng chi nhánh → 403. */
    assert(gv.xemGiaoViec(tvv, 'bao_ph', id).coTheDoiNguoi, 'người đã giao đổi được (N73 ④)');
    assert(await ma(() => gv.doiPhuTrach(tvv2, 'bao_ph', id, { userId: ql.userId, phuTrachCu: admin.userId })) === 403, 'không giữ, không giao → 403');
    assert(await ma(() => gv.doiPhuTrach(admin, 'bao_ph', id, { userId: tvv2.userId, phuTrachCu: null })) === 409, 'phuTrachCu cũ → 409');
    /* Đổi song song: hai lượt cùng thấy Admin → lượt sau 409. */
    gv.doiPhuTrach(ql, 'bao_ph', id, { userId: tvv2.userId, phuTrachCu: admin.userId });
    assert(await ma(() => gv.doiPhuTrach(ql, 'bao_ph', id, { userId: cx.userId, phuTrachCu: admin.userId })) === 409, 'song song → 409');
    /* Người nhận cũ (Admin) hết quyền theo việc. */
    assert(await ma(() => bp.ghiKetQuaBaoPh(admin, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Admin ghi sau khi mất việc' })) === 403, 'người nhận cũ ghi → 403');
    assert(await ma(() => bp.ghiKetQuaBaoPh(gvbm, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'GV ghi thử kết quả' })) === 403, 'người theo dõi ghi → 403');
    assert(await ma(() => gv.suaHan(gvbm, 'bao_ph', id, { han: addDays(TODAY, 3), hanCu: null })) === 403, 'người theo dõi sửa hạn → 403');
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [tvv2.userId] })) === 403, 'người theo dõi thêm theo dõi → 403');
    const xem = bp.xemViecBaoPh(gvbm, id);
    assert(!xem.coTheGhi && xem.lienHe.sdt === null, 'người theo dõi chỉ xem, không SĐT PH');
    /* IDOR: Head chi nhánh khác (xem học viên CP) không đọc được việc của em MB. */
    assert(await ma(() => gv.xemGiaoViec(P.cpManager, 'bao_ph', id)) === 403, 'Head CP đọc việc MB → 403');
    /* Về mặc định → TVV có lại việc; Hoàn tác → về TVV2; sửa hạn rồi Hoàn tác → 409. */
    const k = gv.doiPhuTrach(tvv2, 'bao_ph', id, { userId: null, phuTrachCu: tvv2.userId });
    assert(!k.duocGiao && k.phuTrach[0].id === tvv.userId, 'về mặc định');
    assert(tin(`gv:bao_ph:${id}:giao:`).some((u) => u === tvv.userId), 'TVV (người theo luật) nhận tin việc về lại');
    assert(items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `bao-ph:${id}` && x.mine && !x.giaoBoi), 'TVV có lại việc (theo luật)');
    gv.hoanTacGiao(tvv2, 'bao_ph', id);
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === tvv2.userId, 'Hoàn tác về TVV2');
    /* N119 (chủ SP 02/12): TVV2 là người NHẬN giao tay — không tự đổi hạn; Head đổi. */
    assert(await ma(() => gv.suaHan(tvv2, 'bao_ph', id, { han: addDays(TODAY, 9), hanCu: null })) === 403, 'người nhận giao tay sửa hạn → 403 (N119)');
    gv.suaHan(ql, 'bao_ph', id, { han: addDays(TODAY, 9), hanCu: null });
    /* PR-TB2 (N206 Q5, PTA 13/12): đổi hạn không chuông ai — hạn mới đã hiện ở Công việc. */
    assert(!tin(`gv:bao_ph:${id}:han:`).length, 'tin đổi hạn: không ai');
    gv.suaHan(ql, 'bao_ph', id, { han: addDays(TODAY, 10), hanCu: addDays(TODAY, 9) });
    gv.suaHan(ql, 'bao_ph', id, { han: addDays(TODAY, 9), hanCu: addDays(TODAY, 10) });
    assert(hang(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, tvv2.userId, `gv:bao_ph:${id}:han:%`).length === 0, 'đổi hạn A→B→A: không tin (PR-TB2)');
    assert(await ma(() => gv.hoanTacGiao(tvv2, 'bao_ph', id)) === 409, 'Hoàn tác sau thay đổi khác (hạn) → 409');
  }));

  await checkAsync('GV1-3 · N287: người được giao chuyển chi nhánh → giữ việc; bị xoá / hết mọi vai → việc về người theo luật (lịch sử), không còn ghi được', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    const tam = taiKhoan('tam', 'office_admin');
    giao(tvv, 'bao_ph', id, tam.userId);
    voiXacNhan(() => accounts.setRoles(P.admin, tam.userId, [{ role: 'office_admin', branches: ['CP'] }]));
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === tam.userId, 'N287: chuyển sang CP → vẫn giữ việc');
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(tam.userId);
    gv.donGiaoHetHieuLuc({ userId: tam.userId }, P.admin.userId); xoaNho();
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === null, 'hết mọi vai → NULL');
    assert(gv.xemGiaoViec(ql, 'bao_ph', id).lichSu.filter((l: any) => l.truong === 'phu_trach').length === 2, 'lịch sử đặt lại');
    assert(items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `bao-ph:${id}`), 'TVV có lại việc');
    assert(await ma(() => bp.ghiKetQuaBaoPh(loadPrincipal(tam.userId), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Người hết vai ghi thử' })) === 403, 'hết vai ghi → 403');
    /* Xoá tài khoản người được giao. */
    const tam2 = taiKhoan('tam2', 'office_admin');
    giao(tvv, 'bao_ph', id, tam2.userId);
    xoaTK.xoaTaiKhoan(P.admin, tam2.userId);
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === null, 'xoá tài khoản → NULL');
    /* Ghi đè còn trong DB mà hết hiệu lực (sửa tay) → đọc như NULL. */
    const tam3 = taiKhoan('tam3', 'office_admin');
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(tam3.userId, id);
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(tam3.userId);
    assert(gv.xemGiaoViec(ql, 'bao_ph', id).phuTrach[0].id === tvv.userId, 'đọc: người được giao hết hiệu lực → người theo luật');
  }));

  await checkAsync('GV1-4 · id dùng lại sau Hoàn tác (xử lý · tình hình) không thừa hưởng người theo dõi / lịch sử', () => thu(async () => {
    const sid = moiEm();
    const { mid, id } = xuLy(sid);
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [tvv2.userId] });
    xu.hoanTacXuLy(gvcn, mid);
    assert(!hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`, id).length && !hang(`SELECT 1 FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ?`, id).length, 'Hoàn tác xử lý: dọn theo dõi + lịch sử');
    const thId = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    gv.themTheoDoi(ql, 'tinh_hinh', thId, { userIds: [gvbm.userId] });
    th.rutTinhHinh(tvv, thId, { hoanTac: true });
    assert(!hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'tinh_hinh' AND ref_id = ?`, thId).length, 'Hoàn tác gửi tình hình: dọn theo dõi');
  }));

  await checkAsync('GV1-5 · Hỏi tình hình + Phối hợp SOS giao đi: người được giao làm được, rời dòng GVCN; Head "Tất cả" + hồ sơ HV thấy, đứng tên người được giao; người theo dõi 403', () => thu(async () => {
    const sid = moiEm();
    const thId = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    assert(items(gvcn).some((x) => x.key === `yt_hoi_tinh_hinh:${thId}`), 'trước: GVCN giữ');
    giao(gvcn, 'tinh_hinh', thId, tvv2.userId);
    assert(!items(gvcn).some((x) => x.key === `yt_hoi_tinh_hinh:${thId}`) && items(tvv2, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `yt_hoi_tinh_hinh:${thId}`), 'GVCN rời, TVV2 có');
    assert(await ma(() => th.traLoiTinhHinh(gvbm, thId, { traLoi: 'GVBM trả lời thử nội dung' })) === 403, 'người theo dõi / ngoài việc trả lời → 403');
    th.traLoiTinhHinh(tvv2, thId, { traLoi: 'HV học tốt, chăm làm bài tập' });
    assert(mot('SELECT trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', thId).trang_thai === 'xong', 'TVV2 trả lời được');
    assert(hang(`SELECT 1 FROM notifications WHERE user_id = ? AND ((dedup_key LIKE 'gv:tinh_hinh:%' AND dedup_key NOT LIKE '%:doi:%') OR dedup_key LIKE ? OR dedup_key LIKE 'bao-ph-moi:%')`, tvv.userId, `tinh-hinh-tra-loi:${thId}`).length === 1, 'TVV hỏi: MỘT tin trả lời (và một tin đổi người phụ trách, N637)');   // Đợt 42e: tin việc báo PH thay tin "đã trả lời"
    /* Phối hợp SOS giao cho TVV2: TVV2 xác nhận được; Head "Tất cả" thấy dòng đứng tên TVV2; người theo dõi xác nhận → 403. */
    const x = phoiHopViec(sid);
    giao(gvcn, 'phoi_hop', x, tvv2.userId);
    const tatCa = items(ql, { nguoi: 'tat-ca' }).find((it) => it.key === `phoi_hop_viec:${x}`);
    assert(tatCa && tatCa.ownerId === tvv2.userId && !tatCa.mine, `Head Tất cả: ${JSON.stringify(tatCa)}`);
    assert(items(tvv2, { chiNhom: NHOM_VIEC_TVV }).some((it) => it.key === `phoi_hop_viec:${x}`), 'TVV2 có ở Của tôi');
    assert(await ma(() => ph.confirmCoordination(gvbm, x, { performedOn: TODAY, note: 'GVBM xác nhận thử' })) === 403, 'người ngoài việc xác nhận → 403');
    ph.confirmCoordination(tvv2, x, { performedOn: TODAY, note: 'Đã gọi gia đình HV' });
    assert(mot('SELECT status FROM sos_coordination_actions WHERE id = ?', x).status === 'done', 'TVV2 xác nhận được');
    ph.confirmCoordination(tvv2, x, { performedOn: TODAY, note: 'Đã gọi gia đình HV (sửa)' });
    assert(hang(`SELECT 1 FROM notifications WHERE dedup_key LIKE ?`, `gv:phoi_hop:${x}:ket_qua:%`).length === hang(`SELECT DISTINCT user_id FROM viec_theo_doi WHERE loai = 'phoi_hop' AND ref_id = ? AND user_id != ?`, x, tvv2.userId).length,
      'sửa việc đã xong không báo lại');
  }));

  const voiMeeting = async (fn: () => Promise<void>) => fn();   // GV-2: hai nhóm Meeting luôn bật ở /my-work
  await checkAsync('GV1-6 · Meeting CX/GĐCN: ba phần độc lập, TVV nhập hộ, người theo dõi 403, Hoàn tác, sửa có lịch sử, CX thuần summary khớp, IDOR panel', () => thu(() => voiMeeting(async () => {
    const sid = moiEm();
    const { aid, xep, kq, bpId } = meeting(sid);
    assert(xep && kq && xep.trang_thai === 'mo' && kq.trang_thai === 'mo' && bpId, 'ba phần');
    const coBpxl = nguoiVaiCuaChiNhanh(mbId, 'scheduler').length > 0;
    if (!coBpxl) assert(items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `meeting_xep_lich:${xep.id}`), 'chưa có BPXL → TVV của HV xếp lịch');
    const wCx = myWork(cx, {}) as any;
    assert(wCx.items.some((x: any) => x.key === `meeting_ket_qua:${kq.id}` && x.mine), 'CX có Kết quả meeting');
    const dongHop = wCx.items.find((x: any) => x.key === `meeting_ket_qua:${kq.id}`), lc = mot('SELECT a.kind, a.attempt_no FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.id = ?', aid), luot = (await import('../../../shared/domain/index.ts')).nhanDotNgan(lc.kind, lc.attempt_no);
    assert(!!luot && dongHop.phu === luot, `Đợt 12 mục 30: dòng Kết quả meeting ghi MT nào (hai lượt của một HV không nhìn giống nhau): ${dongHop.phu}`);
    assert(wCx.summary.total === wCx.dong.length && wCx.summary.mine === wCx.dong.filter((d: any) => d.mine).length && wCx.summary.viec >= 1, `CX thuần: summary khớp số dòng ${JSON.stringify(wCx.summary)}`);
    assert(!items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `meeting_ket_qua:${kq.id}`), 'Kết quả meeting không phải việc của TVV');
    const td = theoDoi('meeting', kq.id);
    assert(!td.some((r) => ['tvv', 'gvcn', 'head'].includes(r.nguon)), `N258: Meeting không tự thêm người theo dõi: ${JSON.stringify(td)}`);
    assert(!theoDoi('bao_ph', bpId).some((r) => r.user_id === tvv.userId), 'người theo luật (TVV) không theo dõi chính việc Trao đổi với PH của mình');
    assert(items(ql, { nguoi: 'tat-ca' }).some((x) => x.key === `meeting_ket_qua:${kq.id}`), 'Head "Tất cả" thấy phần Meeting của CX');
    const k = gv.xongPhanMeeting(tvv, kq.id, { ketQua: 'Gia đình đồng ý kèm HV thêm' });
    assert(k.meeting.trangThai === 'xong' && k.meeting.nhapHoBoi === 'GIAOVIEC TVV', 'TVV nhập hộ');
    assert(mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', bpId).trang_thai === 'mo', 'Trao đổi với PH độc lập');
    conn.prepare("UPDATE meeting_phan SET trang_thai = 'mo', xong_boi = NULL, xong_luc = NULL WHERE id = ?").run(xep.id);   // N67: Xếp lịch họp đã tự xong theo Kết quả — dựng lại 'chưa xong' để thử quyền / sửa hạn (API mo-lai nay 409, C-9)
    assert(await ma(() => gv.xongPhanMeeting(gvbm, xep.id, {})) === 403, 'GVBM (không phụ trách) → 403');
    assert(await ma(() => gv.suaHan(gvbm, 'meeting', xep.id, { han: TODAY, hanCu: null })) === 403, 'GVBM sửa hạn phần Meeting → 403');
    gv.suaHan(gvcn, 'meeting', xep.id, { han: addDays(TODAY, 2), hanCu: null });   // N34 ①: GVCN sửa hạn được
    if (!coBpxl) {
      assert(await ma(() => gv.xongPhanMeeting(tvv, xep.id, { ngayGio: '2026-13-01' })) === 400, 'ngày giờ sai → 400');
      gv.xongPhanMeeting(tvv, xep.id, {});
      const k2 = gv.xongPhanMeeting(tvv, xep.id, { ngayGio: `${TODAY} 15:00` });
      assert(k2.meeting.ngayGio === `${TODAY} 15:00` && k2.lichSu.some((l: any) => l.truong === 'sua'), 'sửa có lịch sử');
      const dongBp = items(tvv, { chiNhom: NHOM_VIEC_TVV }).find((x) => x.key === `bao-ph:${bpId}`);
      assert(dongBp && !/meeting \d|15:00/.test(dongBp.phu ?? ''), `N297: dòng Trao đổi với PH · Meeting của TVV không mang giờ meeting: ${dongBp?.phu}`);
      gv.moLaiPhanMeeting(tvv, xep.id);
      assert(mot('SELECT trang_thai FROM meeting_phan WHERE id = ?', xep.id).trang_thai === 'mo', 'Hoàn tác → chưa xong');
    }
    assert(!tin(`gv:meeting:${kq.id}:ket_qua:`).includes(tvv.userId), 'tin có kết quả: người làm không nhận');   // N258: GVCN không còn tự theo dõi phần Meeting (việc chính SOS — PR-40)
    assert(await ma(() => gv.xemMeeting(P.cpManager, aid)) === 403, 'IDOR: Head CP đọc panel Meeting MB → 403');
    /* N91 (chủ SP 30/11): phần Meeting không chờ GVCN — Đưa lại (về Cần xử lý) GIỮ phần; chỉ Bỏ việc mới đóng phần. */
    ph.moLaiCoordination(gvcn, aid);
    const giu = hang('SELECT phan, trang_thai FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan', aid);
    assert(giu.find((r) => r.phan === 'ket_qua').trang_thai === 'xong' && giu.find((r) => r.phan === 'xep_lich').trang_thai === 'mo', `N91 Đưa lại giữ phần: ${JSON.stringify(giu)}`);
    ph.removeCoordination(ql, aid, { reasonCode: 'not_needed' });   // N170: việc hệ thống — Head bỏ thẳng
    const sau = hang('SELECT phan, trang_thai FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan', aid);
    assert(sau.find((r) => r.phan === 'ket_qua').trang_thai === 'xong' && sau.find((r) => r.phan === 'xep_lich').trang_thai === 'bo', JSON.stringify(sau));
    assert(!items(cx).some((x) => x.key === `meeting_xep_lich:${xep.id}`), 'phần đã đóng rời /my-work');
  })));

  await checkAsync('N67 + C-9 (mo-lai Xếp lịch khi Kết quả xong → 409) · Kết quả meeting xong → Xếp lịch meeting tự xong (lịch sử, rời /my-work); Hoàn tác Kết quả → về như trước; Xếp lịch người làm đã Hoàn thành giữ; mở lại Meeting', () => thu(async () => {
    const sid = moiEm();
    const { aid, xep, kq } = meeting(sid);
    const tt = () => mot('SELECT trang_thai, xong_boi, xong_luc, ngay_gio FROM meeting_phan WHERE id = ?', xep.id);
    const lan = () => hang(`SELECT truong FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ? ORDER BY id`, xep.id).map((r) => r.truong);
    const coDong = () => items(ql, { nguoi: 'tat-ca' }).some((x) => x.key === `meeting_xep_lich:${xep.id}`);
    assert(coDong(), 'trước: Xếp lịch meeting là việc ở /my-work');
    gv.xongPhanMeeting(cx, kq.id, { ketQua: 'Gia đình đồng ý' });
    assert(tt().trang_thai === 'xong' && tt().xong_boi == null && tt().xong_luc, `tự xong: ${JSON.stringify(tt())}`);
    assert(lan().join() === 'tu_xong', `lịch sử: ${lan()}`);
    assert(!coDong(), 'Xếp lịch tự xong rời /my-work');
    const k = gv.xemMeeting(ql, aid).phan.find((g: any) => g.id === xep.id);
    assert(k.meeting.trangThai === 'xong' && k.lichSu.some((l: any) => l.truong === 'tu_xong'), 'panel: Xếp lịch xong + lịch sử');
    gv.xongPhanMeeting(cx, kq.id, { ketQua: 'Sửa kết quả' });   // sửa Kết quả đã xong: không đụng Xếp lịch
    assert(lan().join() === 'tu_xong', `sửa Kết quả không ghi thêm: ${lan()}`);
    gv.moLaiPhanMeeting(cx, kq.id);
    assert(tt().trang_thai === 'mo' && tt().xong_luc == null && lan().join() === 'tu_xong,tu_mo_lai' && coDong(), `Hoàn tác Kết quả → Xếp lịch về như trước: ${JSON.stringify(tt())} ${lan()}`);
    /* Người làm đã Hoàn thành Xếp lịch (có ngày giờ) → Hoàn tác Kết quả không đụng. */
    gv.xongPhanMeeting(ql, xep.id, { ngayGio: `${TODAY} 15:00` });
    gv.xongPhanMeeting(cx, kq.id, { ketQua: 'Gia đình đồng ý' });
    gv.moLaiPhanMeeting(cx, kq.id);
    assert(tt().trang_thai === 'xong' && tt().xong_boi === ql.userId && tt().ngay_gio === `${TODAY} 15:00`, `Xếp lịch người làm giữ: ${JSON.stringify(tt())}`);
    /* Mở lại Meeting (Đưa lại → xác nhận lại) mà Kết quả vẫn xong → Xếp lịch tự xong. */
    gv.moLaiPhanMeeting(ql, xep.id);
    gv.xongPhanMeeting(cx, kq.id, { ketQua: 'Gia đình đồng ý' });
    assert(await ma(() => gv.moLaiPhanMeeting(ql, xep.id)) === 409 && tt().trang_thai === 'xong', 'C-9: Kết quả đã xong → mở lại Xếp lịch 409, Xếp lịch giữ xong (không hiện lại việc / quá hạn)');
    conn.prepare("UPDATE meeting_phan SET trang_thai = 'mo', xong_boi = NULL, xong_luc = NULL WHERE id = ?").run(xep.id);   // dựng 'chưa xong' để thử nhánh bỏ Meeting
    /* N91: Đưa lại không đóng phần — Bỏ việc Meeting đóng; Khôi phục → phần mở lại, Kết quả vẫn xong → Xếp lịch tự xong. */
    ph.removeCoordination(ql, aid, { reasonCode: 'not_needed' });   // N170: việc hệ thống — Head bỏ thẳng
    assert(tt().trang_thai === 'bo', 'bỏ Meeting → Xếp lịch đã bỏ');
    ph.moLaiCoordination(gvcn, aid);
    assert(tt().trang_thai === 'xong' && tt().xong_boi == null && lan().at(-1) === 'tu_xong', `khôi phục Meeting, Kết quả vẫn xong → tự xong: ${JSON.stringify(tt())} ${lan()}`);
  }));

  await checkAsync('GV1-7 · đổi TVV / đổi GVCN thật (luuPhanCong + Hoàn tác): theo dõi `tvv` / `gvcn` chuyển theo, `gv_ghi` giữ', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    giao(ql, 'bao_ph', id, admin.userId);   // Head giao → TVV (người theo luật trước) theo dõi nguồn `tvv`
    assert(theoDoi('bao_ph', id).some((r) => r.user_id === tvv.userId && r.nguon === 'tvv'), 'TVV trước = theo dõi tvv');
    students.updateStudent(P.admin, sid, { consultantUserId: tvv2.userId });
    const td = theoDoi('bao_ph', id).map((r) => r.user_id);
    assert(td.includes(tvv2.userId) && !td.includes(tvv.userId), `đổi TVV: ${JSON.stringify(td)}`);
    const slots = hang(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop)
      .map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const moi = slots.filter((s) => !s.isCore).concat([{ userId: P.w2Teacher.userId, skill: null, isCore: true }]);
    const r = pc.luuPhanCong(ql, { lop: [{ classId: lop, slots: moi }] });
    const td2 = theoDoi('bao_ph', id);
    assert(td2.some((x) => x.user_id === P.w2Teacher.userId && x.nguon === 'gvcn') && !td2.some((x) => x.user_id === gvcn.userId) && td2.some((x) => x.user_id === gvbm.userId && x.nguon === 'gv_ghi'),
      `đổi GVCN: ${JSON.stringify(td2)}`);
    pc.hoanTacLuu(ql, { lo: r.lo });
    assert(theoDoi('bao_ph', id).some((x) => x.user_id === gvcn.userId && x.nguon === 'gvcn'), 'Hoàn tác phân công → GVCN cũ theo dõi lại');
  }));

  await checkAsync('GV1-8 · xoá HV → khôi phục từ thùng rác: người theo dõi + lịch sử giao trở lại', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    giao(tvv, 'bao_ph', id, admin.userId);
    const truoc = { td: theoDoi('bao_ph', id).length, ls: hang(`SELECT 1 FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ?`, id).length };
    const ma2 = mot('SELECT student_code FROM students WHERE id = ?', sid).student_code;
    const x = xoaHV.xoaHocVien(P.admin, sid, { maXacNhan: ma2 });
    assert(!theoDoi('bao_ph', id).length, 'xoá HV: dọn theo dõi');
    rac.khoiPhucRac(P.admin, x.thungRacId);
    assert(theoDoi('bao_ph', id).length === truoc.td && hang(`SELECT 1 FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ?`, id).length === truoc.ls, 'khôi phục: theo dõi + lịch sử');
  }));

  await checkAsync('GV1-10 · BPXL thuần (N57: không việc theo luật) được giao một việc Trao đổi với PH → thấy ở /my-work, ghi được; Xếp lịch meeting ở chi nhánh có BPXL là của BPXL', () => thu(() => voiMeeting(async () => {
    const bpxl = taiKhoan('bpxl', 'scheduler');
    const sid = moiEm(); const id = baoPhViPham(sid);
    giao(tvv, 'bao_ph', id, bpxl.userId);
    const w = myWork(bpxl, {}) as any;
    assert(w.items.some((x: any) => x.key === `bao-ph:${id}` && x.mine) && w.summary.viec >= 1, `BPXL /my-work: ${JSON.stringify(w.items.map((x: any) => x.key))}`);
    bp.ghiKetQuaBaoPh(bpxl, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'BPXL đã gọi phụ huynh HV' });
    assert(mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'BPXL ghi được');
    /* VAI-0 (N74 / N77): Xếp lịch họp về MỘT người — CVXL nhận lớp (bộ demo MB đã có BPXL khác). */
    conn.prepare('INSERT OR REPLACE INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?, ?, ?)').run(lop, bpxl.userId, '2026-01-01');
    const { xep } = meeting(moiEm());
    xoaNho();
    assert(((myWork(bpxl, {}) as any).items as any[]).some((x) => x.key === `meeting_xep_lich:${xep.id}` && x.mine), 'BPXL có Xếp lịch meeting');
    assert(!items(tvv, { chiNhom: NHOM_VIEC_TVV }).some((x) => x.key === `meeting_xep_lich:${xep.id}`), 'có BPXL → TVV không giữ Xếp lịch meeting');
  })));

  const yc: any = await import('../duyet/yeuCau.ts');
  const snv: any = await import('../phanTich/soNghiaVu.ts');
  await checkAsync('GV1-11 · (A) Hoàn tác DUYỆT xoá việc Trao đổi với PH → dọn cả người theo dõi thêm tay + lịch sử (id dùng lại không rò)', () => thu(async () => {
    const sid = moiEm();
    const ids = [1, 2, 3].map((i) => viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `GV1-11 vi phạm ${i}`, occurredOn: addDays(TODAY, -i) }).violation.id);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: ids, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    (await import('../platform/attachments.ts') as any).addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    const ycId = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id;
    yc.duyetYeuCau(ql, ycId);
    const v = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', nhap.id);
    assert(v, 'duyệt sinh việc Trao đổi với PH');
    gv.themTheoDoi(ql, 'bao_ph', v.id, { userIds: [tvv2.userId] });
    yc.huyQuyetDinh(ql, ycId);
    assert(!mot('SELECT id FROM viec_bao_ph WHERE id = ?', v.id), 'Huỷ duyệt xoá việc');
    assert(!hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`, v.id).length && !hang(`SELECT 1 FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ?`, v.id).length,
      'dọn theo dõi thêm tay + lịch sử');
  }));

  await checkAsync('NHẸ HƠN PR-6 · /students/:id/phoi-hop-sos: hai phần Meeting (thanh chấm N58) — người được giao còn hiệu lực / người theo luật, đúng vai; giao cho người đã nghỉ → về người theo luật; câu / dòng ≤ trần', () => thu(async () => {
    const { soCauSql, soDongSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
    const { TRAN_PHOI_HOP_MEETING } = await import('./tocDoDuong.ts');
    const sid = moiEm();
    const { aid, xep } = meeting(sid);
    giao(ql, 'meeting', xep.id, admin.userId);   // Xếp lịch: giao cho Admin · Kết quả: chưa giao (người theo luật)
    const coBpxl = nguoiVaiCuaChiNhanh(mbId, 'scheduler').length > 0;
    const doc = () => { xoaNho(); let r: any; let cau = 0; let dong = 0;
      chayTrongRequest('GET', () => { const c0 = soCauSql(); const d0 = soDongSql(); r = ph.coordinationOfStudent(gvcn, sid); cau = soCauSql() - c0; dong = soDongSql() - d0; });
      const a = r.rows.flatMap((x: any) => x.actions).find((x: any) => x.id === aid);
      return { m: a.meeting, cau, dong };
    };
    const { m, cau, dong } = doc();
    assert(m && m.xepLich && m.ketQua, `thiếu phần: ${JSON.stringify(m)}`);
    assert(m.xepLich.nguoi === 'GIAOVIEC ADMIN' && m.xepLich.vai === (coBpxl ? 'CVXL' : 'TVV') && m.xepLich.trangThai === 'mo', `Xếp lịch: ${JSON.stringify(m.xepLich)}`);
    const luat = (phan: string) => gv.luatMeeting(phan, mbId, mot('SELECT nguoi_luat FROM meeting_phan WHERE phoi_hop_id = ? AND phan = ?', aid, phan)?.nguoi_luat, false)?.ten ?? null;   // VAI-0: một người
    assert(m.ketQua.nguoi === luat('ket_qua') && m.ketQua.nguoi && m.ketQua.vai === 'CX', `Kết quả: ${JSON.stringify(m.ketQua)}`);
    assert(cau <= TRAN_PHOI_HOP_MEETING.cau && dong <= TRAN_PHOI_HOP_MEETING.dong, `đường hồ sơ (1 Meeting): ${cau} câu / ${dong} dòng > trần ${TRAN_PHOI_HOP_MEETING.cau} / ${TRAN_PHOI_HOP_MEETING.dong}`);
    console.log(`    · đo /students/:id/phoi-hop-sos (1 Meeting đã xác nhận): ${cau} câu · ${dong} dòng`);
    /* N58: người được giao đã nghỉ → không hiện tên, về người theo luật (BPXL / TVV của em). */
    conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(admin.userId);
    const sau = doc().m.xepLich;
    assert(sau.nguoi !== 'GIAOVIEC ADMIN' && sau.nguoi === (coBpxl ? luat('xep_lich') : 'GIAOVIEC TVV'), `người nghỉ: ${JSON.stringify(sau)}`);
  }));

  await checkAsync('GV1-12 · (B) phần Meeting: người giữ vai đọc MỘT lần mỗi request, không câu con theo dòng; một HV → lọc ngay trong vế', () => thu(() => voiMeeting(async () => {
    for (let i = 0; i < 3; i++) meeting(moiEm());
    const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
    let n = 0;
    chayTrongRequest('GET', () => { const truoc = soCauSql(); gv.viecGiaoChoToi(ql, { today: TODAY }); n = soCauSql() - truoc; });
    /* N91 (30/11): phần Meeting hiện ngay khi lên SOS — phần chưa có CX của bộ demo lùi về MỘT Head đứng tên ("Tất cả" / sổ) → + danh sách giữ vai Head (một câu / request). */
    assert(n >= 1 && n <= 4, `viecGiaoChoToi (3 Meeting): ${n} câu (≤ 4: UNION + người giữ vai Meeting + giữ vai Head + bản Case & SOS — hạn Meeting, PR-63, một lần / request)`);
    const sid = moiEm(); const { kq } = meeting(sid);
    assert(gv.viecGiaoChoToi(cx, { today: TODAY, studentId: sid }).every((x: any) => x.studentId === sid) && gv.viecGiaoChoToi(cx, { today: TODAY, studentId: sid }).some((x: any) => x.key === `meeting_ket_qua:${kq.id}`), 'một HV');
  })));

  await checkAsync('GV1-13 · (C) HV đổi chi nhánh: phần Meeting còn mở theo chi nhánh mới; người được giao hết vai ở chi nhánh mới → về người theo luật', () => thu(() => voiMeeting(async () => {
    const sid = moiEm(); const { kq } = meeting(sid);
    const id = baoPhViPham(sid);
    giao(tvv, 'bao_ph', id, admin.userId);   // Admin chỉ có vai MB
    const lopCp = mot(`SELECT c.id, c.branch_id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'CP' AND c.status = 'active' LIMIT 1`);
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE student_id = ? AND status = 'active'`).run(sid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, lopCp.id, TODAY, new Date().toISOString());
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(lopCp.branch_id, sid);
    gv.sauDoiChiNhanhEm([sid], ql.userId);
    assert(mot('SELECT branch_id FROM meeting_phan WHERE id = ?', kq.id).branch_id === lopCp.branch_id, 'branch_id phần Meeting = chi nhánh mới');
    assert(mot('SELECT phu_trach_id FROM viec_bao_ph WHERE id = ?', id).phu_trach_id === null, 'Admin MB hết vai ở CP → về người theo luật');
  })));

  check('GV1-14 · (D) sổ nghĩa vụ: Phối hợp đã giao — MỘT khoá mở → xong', () => {
    assert(snv.khoaDonVi('phoi_hop_viec:77', { due: '2026-11-01' }) === snv.khoaDonVi('phoi-hop-giao-xong:77', { due: '2026-11-02', classId: 5 }), 'khoá mở = khoá xong');
    assert(snv.khoaDonVi('phoi-hop-xong:77', { due: '2026-11-01', classId: 5 }) !== snv.khoaDonVi('phoi_hop_viec:77', { due: '2026-11-01' }), 'việc theo luật giữ đơn vị lớp');
  });

  await checkAsync('GV1-15 · (E) Hoàn tác phân công không bị chặn bởi dòng theo dõi đổi sau; người theo dõi gvcn tính lại theo GVCN sau khi đảo', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    const slots = hang(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const r = pc.luuPhanCong(ql, { lop: [{ classId: lop, slots: slots.filter((s) => !s.isCore).concat([{ userId: P.w2Teacher.userId, skill: null, isCore: true }]) }] });
    gv.boTheoDoi(gvbm, 'bao_ph', id, gvbm.userId);   // một dòng theo dõi đổi sau lần lưu
    baoPhViPham(moiEm());   // việc mới của lớp (dòng theo dõi mới)
    pc.hoanTacLuu(ql, { lo: r.lo });
    assert(theoDoi('bao_ph', id).some((x) => x.user_id === gvcn.userId && x.nguon === 'gvcn') && !theoDoi('bao_ph', id).some((x) => x.user_id === P.w2Teacher.userId), 'gvcn về GVCN cũ');
  }));

  await checkAsync('GV1-HT · (rà Hoàn tác 25/11) tự bỏ theo dõi khi KHÔNG có quyền sửa theo dõi → Hoàn tác = tự thêm lại CHÍNH MÌNH, đúng việc vừa bỏ, trong cửa sổ Hoàn tác; không mở rộng quyền', () => thu(async () => {
    const { soCauSql } = await import('../platform/nguCanhRequest.ts');
    const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
    const id = baoPhViPham(moiEm()); const id2 = baoPhViPham(moiEm());
    const co = (vid: number) => theoDoi('bao_ph', vid).some((r) => r.user_id === gvbm.userId);
    assert(co(id) && co(id2) && gv.xemGiaoViec(gvbm, 'bao_ph', id).coTheSuaTheoDoi === false, 'GVBM theo dõi (gv_ghi), không có quyền sửa theo dõi');
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvbm.userId] })) === null && co(id), 'đang theo dõi mà "thêm lại mình" → xong, không đổi gì');
    gv.boTheoDoi(gvbm, 'bao_ph', id, gvbm.userId);
    assert(!co(id), 'tự bỏ được');
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvcn.userId] })) === 403, 'thêm người khác → 403');
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvbm.userId, tvv.userId] })) === 403, 'thêm mình kèm người khác → 403');
    const id3 = baoPhViPham(moiEm());
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`).run(id3, gvbm.userId);   // không theo dõi, không có lần tự bỏ
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id3, { userIds: [gvbm.userId] })) === 403, 'việc khác (không vừa bỏ) → 403');
    const c0 = soCauSql();
    gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvbm.userId] });
    const cau = soCauSql() - c0;
    console.log(`      đo: tự thêm lại theo dõi ${cau} câu`);
    assert(cau <= TRAN_GHI_LO.tuThemLaiTheoDoi, `tự thêm lại ${cau} câu > ${TRAN_GHI_LO.tuThemLaiTheoDoi}`);
    assert(theoDoi('bao_ph', id).some((r) => r.user_id === gvbm.userId && r.nguon === 'gv_ghi'), 'Hoàn tác: GVBM theo dõi lại, ĐÚNG nguồn cũ (gv_ghi, không thành tay)');
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvbm.userId] })) === null && co(id), 'bấm Hoàn tác lần hai: đang theo dõi rồi → xong, không 403');
    /* Quá cửa sổ Hoàn tác / người khác bỏ mình → không tự thêm lại được. */
    gv.boTheoDoi(gvbm, 'bao_ph', id, gvbm.userId);
    conn.prepare(`UPDATE viec_giao_lan SET luc = ? WHERE loai = 'bao_ph' AND ref_id = ? AND truong = 'theo_doi'`).run(new Date(Date.now() - 3_600_000).toISOString(), id);
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id, { userIds: [gvbm.userId] })) === 403 && !co(id), 'quá cửa sổ Hoàn tác → 403');
    /* PTA rà #2166 P1: tự bỏ → tự thêm → Head bỏ → tự thêm phải 403 (xét dòng lịch sử MỚI NHẤT, không "có lần tự bỏ nào"). */
    gv.boTheoDoi(gvbm, 'bao_ph', id2, gvbm.userId);
    gv.themTheoDoi(gvbm, 'bao_ph', id2, { userIds: [gvbm.userId] });
    gv.boTheoDoi(ql, 'bao_ph', id2, gvbm.userId);
    assert(await ma(() => gv.themTheoDoi(gvbm, 'bao_ph', id2, { userIds: [gvbm.userId] })) === 403 && !co(id2), 'tự bỏ → tự thêm → Head bỏ → tự thêm: 403');
    /* Head Hoàn tác lần bỏ của mình → GVBM về đúng nguồn gv_ghi. */
    gv.themTheoDoi(ql, 'bao_ph', id2, { userIds: [gvbm.userId] });
    assert(theoDoi('bao_ph', id2).some((r) => r.user_id === gvbm.userId && r.nguon === 'gv_ghi'), 'Head hoàn tác: đúng nguồn cũ');
    /* PTA rà #2166: Head thêm 20 người một lần — đọc lịch sử + bản chụp theo LÔ (không một câu mỗi người); Hoàn tác bỏ 20 người cũng vậy. */
    const nhieu = Array.from({ length: 20 }, (_, i) => taiKhoan(`td${i}`, 'consultant').userId as number);
    const c1 = soCauSql();
    gv.themTheoDoi(ql, 'bao_ph', id2, { userIds: nhieu });
    const cauThem20 = soCauSql() - c1;
    for (const u of nhieu) gv.boTheoDoi(ql, 'bao_ph', id2, u);
    const c2 = soCauSql();
    gv.themTheoDoi(ql, 'bao_ph', id2, { userIds: nhieu });
    const cauLai20 = soCauSql() - c2;
    console.log(`      đo: thêm 20 người theo dõi ${cauThem20} câu · Hoàn tác bỏ 20 người ${cauLai20} câu`);
    assert(nhieu.every((u) => theoDoi('bao_ph', id2).some((r) => r.user_id === u && r.nguon === 'tay')), 'thêm lại 20 người đủ');
    assert(cauThem20 <= TRAN_GHI_LO.themTheoDoi20 && cauLai20 <= TRAN_GHI_LO.themTheoDoi20, `thêm 20 người: ${cauThem20} / ${cauLai20} câu > ${TRAN_GHI_LO.themTheoDoi20}`);
  }));

  await checkAsync('GV1-16 · (F) người theo dõi đã hết mọi vai (N287: chuyển chi nhánh thì vẫn theo dõi): không thấy ở tab, không nhận tin, không đọc panel', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    const roi = taiKhoan('roi', 'consultant');
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [roi.userId] });
    voiXacNhan(() => accounts.setRoles(P.admin, roi.userId, [{ role: 'consultant', branches: ['CP'] }]));
    xoaNho();
    assert(gv.viecTheoDoi(loadPrincipal(roi.userId)).nhom.some((g: any) => g.mo.some((x: any) => x.refId === id)), 'N287: chuyển sang CP → vẫn theo dõi');
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(roi.userId);
    const p2 = loadPrincipal(roi.userId);
    xoaNho();
    assert(!gv.viecTheoDoi(p2).nhom.some((g: any) => g.mo.some((x: any) => x.refId === id)), 'tab Đang theo dõi bỏ việc');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV, mẹ hứa nhắc HV' });
    assert(!tin(`gv:bao_ph:${id}:ket_qua:`).includes(roi.userId), 'không nhận tin có kết quả');
    assert(await ma(() => bp.xemViecBaoPh(p2, id)) === 403, 'không đọc panel');
  }));

  await checkAsync('GV2-1 · Phối hợp giao cho Admin: cờ lamDuoc đúng TỪNG việc (việc khác của lượt không; canAct lượt vẫn chỉ người quản lý), người ngoài 403; Meeting: bối cảnh + SĐT PH chỉ người làm được; tab theo dõi ghi tên người theo luật; migrate sinh bù phần Meeting → có người theo dõi mặc định', () => thu(async () => {
    const { migratePrGiaoViec } = await import('../migrate/prGiaoViec.ts');
    const sid = moiEm(); const x = phoiHopViec(sid);
    const y = phoiHopViec(sid, 'talk_student');
    assert(!ph.coordinationOfStudent(admin, sid).rows.some((r: any) => r.canAct || r.actions.some((a: any) => a.lamDuoc)), 'Admin (không discipline.manage) chưa được giao → không làm được gì');
    giao(gvcn, 'phoi_hop', x, admin.userId);
    const the = ph.coordinationOfStudent(admin, sid);
    const ds = the.rows.flatMap((r: any) => r.actions);
    assert(ds.find((a: any) => a.id === x)?.lamDuoc === true, 'được giao → lamDuoc ở việc đó');
    assert(ds.find((a: any) => a.id === y)?.lamDuoc === false && !the.rows.some((r: any) => r.canAct), 'việc khác của HV / thêm việc: không');
    assert(ph.coordinationOfStudent(gvcn, sid).rows.flatMap((r: any) => r.actions).every((a: any) => a.lamDuoc), 'GVCN làm được mọi việc');
    assert(await ma(() => ph.coordinationOfStudent(ngoai, sid)) === 403, 'người ngoài vẫn 403');
    const mt = meeting(moiEm());
    const { aid } = mt;
    const bcCx = gv.xemMeeting(cx, aid).boiCanh;
    assert(bcCx.phuHuynh !== null && bcCx.gvcn, `CX (làm Kết quả meeting) thấy PH + GVCN: ${JSON.stringify(bcCx)}`);
    assert(gv.xemMeeting(gvbm, aid).boiCanh.phuHuynh === null, 'GVBM chỉ xem (không làm phần nào) → không SĐT PH');
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('meeting', ?, ?, 'tay', ?, ?)`).run(mt.kq.id, tvv.userId, tvv.userId, new Date().toISOString());   // N258: không tự theo dõi → TVV tự thêm
    xoaNho();
    const dTd = gv.viecTheoDoi(tvv).nhom.find((g: any) => g.loai === 'meeting')?.mo.find((d: any) => d.refId === mt.kq.id);
    assert(dTd && dTd.phuTrach && !/chi nhánh/.test(dTd.phuTrach), `tab theo dõi: tên người theo luật, không ghi vai: ${dTd?.phuTrach}`);
    const ids = hang('SELECT id FROM meeting_phan WHERE phoi_hop_id = ?', aid).map((r) => r.id);
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id IN (${ids.join(',')})`).run();
    conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(aid);
    const a: string[] = []; migratePrGiaoViec(conn, a);
    const moi = hang('SELECT id FROM meeting_phan WHERE phoi_hop_id = ?', aid).map((r) => r.id);
    assert(moi.length === 1 && moi.every((id) => !hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, id).length), `phần sinh bù (chỉ Xếp lịch — N206 Q2) không tự có người theo dõi (N258): ${a.join(' | ')}`);
    const b: string[] = []; migratePrGiaoViec(conn, b);
    assert(!b.length, `lần 2 không đổi: ${b.join(' | ')}`);
  }));

  await checkAsync('GV2-2 · (PTA rà quyền #1930) người được giao không xem được HV → thẻ Phối hợp CHỈ việc của mình · N287: ô giao việc hiện cả trường, ghi đúng chi nhánh từng người', () => thu(async () => {
    const tn: any = await import('../platform/timNguoi.ts');
    const gvk = taiKhoan('gvkhac', 'teacher');   // GV ở MB, không dạy lớp em → không student.view
    const sid = moiEm(); const x = phoiHopViec(sid); const y = phoiHopViec(sid, 'talk_student');
    assert(await ma(() => ph.coordinationOfStudent(gvk, sid)) === 403, 'chưa được giao → 403');
    giao(gvcn, 'phoi_hop', x, gvk.userId);
    const ds = ph.coordinationOfStudent(gvk, sid).rows.flatMap((r: any) => r.actions);
    assert(ds.length === 1 && ds[0].id === x && ds[0].lamDuoc, `chỉ việc được giao: ${ds.map((a: any) => a.id)} (y = ${y})`);
    for (const chiNhanh of [mbId, null]) {
      const r = (tn.timNguoi(ql, { moiVai: true, chiNhanh, q: 'GIAOVIEC' }) as any[]).find((y) => y.id === ngoai.userId);
      assert(r?.branches.join() === 'CP', `người CP, việc ở ${chiNhanh}: ${JSON.stringify(r)}`);
    }
  }));

  await checkAsync('GV2-3 · (chủ SP 22/11) hạn mặc định phần Meeting: Xếp lịch meeting Chủ nhật tuần giao (N430) · Kết quả meeting Chủ nhật tuần sau (N479); không ghi han_chon; /my-work + panel + tab theo dõi cùng hạn; Sửa hạn rồi Về mặc định', () => thu(async () => {
    const { xep, kq } = meeting(moiEm());
    const { hanChuNhat, hanChuNhatSau } = await import('../../../shared/domain/index.ts');
    const gx = gv.xemGiaoViec(ql, 'meeting', xep.id), gk = gv.xemGiaoViec(ql, 'meeting', kq.id);
    assert(gx.han === hanChuNhat(TODAY) && gx.hanMacDinh === gx.han && gx.hanChon === null, `Xếp lịch meeting: ${gx.han} ≠ ${hanChuNhat(TODAY)}`);
    const hanKq = hanChuNhatSau(TODAY);
    assert(gk.han === hanKq && gk.hanChon === null, `Kết quả meeting: ${gk.han} ≠ ${hanKq}`);
    assert(mot('SELECT han_chon FROM meeting_phan WHERE id = ?', kq.id).han_chon === null, 'hạn mặc định không ghi vào han_chon');
    xoaNho();
    assert(items(cx).find((x: any) => x.key === `meeting_ket_qua:${kq.id}`)?.due === gk.han, '/my-work của CX cùng hạn');
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES (?, ?, ?, 'tay', ?, ?)`).run('meeting', kq.id, tvv.userId, tvv.userId, new Date().toISOString());   // N258: TVV tự thêm
    xoaNho();
    const dTd = gv.viecTheoDoi(tvv).nhom.find((g: any) => g.loai === 'meeting')?.mo.find((d: any) => d.refId === kq.id);
    assert(dTd?.han === gk.han, `tab theo dõi cùng hạn: ${dTd?.han}`);
    const sua = gv.suaHan(ql, 'meeting', kq.id, { han: addDays(TODAY, 20), hanCu: null });
    assert(sua.han === addDays(TODAY, 20) && sua.hanChon === addDays(TODAY, 20) && sua.hanMacDinh === gk.han, 'Sửa hạn → han_chon');
    const ve = gv.suaHan(ql, 'meeting', kq.id, { han: null, hanCu: addDays(TODAY, 20) });
    assert(ve.han === gk.han && ve.hanChon === null, 'Về mặc định → han_chon NULL, hạn mặc định tính lại');
  }));

  /** N279 ③ (chủ SP 19/12): CX chỉ theo dõi Trao đổi với PH của lần xử lý có Meeting → đổi lần xử lý của việc thành bậc có Meeting rồi đồng bộ. */
  const coMeeting = (id: number) => {
    conn.prepare("UPDATE discipline_measures SET kind = 'meeting_cx' WHERE id = (SELECT measure_id FROM viec_bao_ph WHERE id = ?)").run(id);
    gv.theoDoiVaiBaoPh({ studentIds: [mot('SELECT student_id s FROM viec_bao_ph WHERE id = ?', id).s] });
    return id;
  };
  await checkAsync('TD-HEAD-CX · (chủ SP 21/11) Trao đổi với PH về vi phạm: Head + CX chi nhánh HV theo dõi mặc định (head / cx) trong MỘT câu · trừ người theo luật · đổi vai / đổi TVV / đổi chi nhánh chuyển theo · tự bỏ không bị thêm lại · migrate hai lần không đổi', () => thu(async () => {
    const { migratePrGiaoViec: mig } = await import('../migrate/prGiaoViec.ts');
    const cpId = mot(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
    const headMb = nguoiVaiCuaChiNhanh(mbId, 'manager').filter((u: number) => mot('SELECT branch_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND r.key = ? AND ur.status = ?', u, 'manager', 'active')?.branch_id === mbId);
    assert(headMb.includes(ql.userId), `Head MB: ${JSON.stringify(headMb)}`);
    const sid = moiEm();
    const { soCauSql, soDongSql } = await import('../platform/nguCanhRequest.ts');
    const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
    const c0 = soCauSql(), d0 = soDongSql();
    const { id } = xuLy(sid);
    const cau = soCauSql() - c0, dong = soDongSql() - d0;
    assert(cau <= TRAN_GHI_LO.xacNhanXuLy && dong <= TRAN_GHI_LO.xacNhanXuLyDong, `ghi + xác nhận xử lý: ${cau} câu / ${dong} dòng > trần ${TRAN_GHI_LO.xacNhanXuLy} / ${TRAN_GHI_LO.xacNhanXuLyDong}`);
    const td = () => theoDoi('bao_ph', id);
    const co = (u: number, nguon: string) => td().some((r) => r.user_id === u && r.nguon === nguon);
    assert(co(ql.userId, 'head') && !td().some((r) => r.user_id === cx.userId), `không Meeting: CX không theo dõi ${JSON.stringify(td())}`);
    coMeeting(id);
    assert(co(ql.userId, 'head') && co(cx.userId, 'cx') && co(gvcn.userId, 'gvcn') && co(gvbm.userId, 'gv_ghi') && !td().some((r) => r.user_id === tvv.userId), `mặc định: ${JSON.stringify(td())}`);
    assert(!td().some((r) => r.user_id === ngoai.userId), 'người chi nhánh khác không theo dõi');
    /* Head chỉ xem: không thành việc của Head, có ở tab Đang theo dõi. */
    assert(!items(ql).some((x) => x.key === `bao-ph:${id}` && x.mine), 'Head: không thành việc');
    xoaNho();
    assert(gv.viecTheoDoi(ql).nhom.find((g: any) => g.loai === 'bao_ph')?.mo.some((x: any) => x.refId === id), 'Head: tab Đang theo dõi');
    /* Em chưa có TVV → Head là người theo luật: không thêm Head; CX vẫn thêm. */
    const sid2 = moiEm(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid2);
    const id2 = coMeeting(xuLy(sid2).id);
    assert(!theoDoi('bao_ph', id2).some((r) => r.nguon === 'head') && theoDoi('bao_ph', id2).some((r) => r.user_id === cx.userId && r.nguon === 'cx'), `không TVV: ${JSON.stringify(theoDoi('bao_ph', id2))}`);
    /* Đổi TVV: gán TVV cho em 2 → Head thêm; bỏ TVV em 1 → Head thôi. */
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid2); gv.theoTvvHienTai(sid2);
    assert(theoDoi('bao_ph', id2).some((r) => r.user_id === ql.userId && r.nguon === 'head'), 'gán TVV → Head theo dõi');
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid); gv.theoTvvHienTai(sid);
    assert(!co(ql.userId, 'head'), 'bỏ TVV → Head là người theo luật, thôi theo dõi');
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, sid); gv.theoTvvHienTai(sid);
    /* Đổi vai: CX thôi vai → bỏ dòng; CX lại → thêm lại. Head mới tạo → theo dõi việc đang mở. */
    voiXacNhan(() => accounts.setRoles(P.admin, cx.userId, [{ role: 'consultant', branches: ['MB'] }]));
    assert(!td().some((r) => r.user_id === cx.userId), 'CX thôi vai → bỏ dòng cx');
    accounts.setRoles(P.admin, cx.userId, [{ role: 'cx', branches: ['MB'] }]);
    assert(co(cx.userId, 'cx'), 'CX lại → thêm lại');
    const head2 = taiKhoan('head2', 'manager');
    assert(co(head2.userId, 'head'), 'Head mới tạo → theo dõi Trao đổi với PH về vi phạm đang mở');
    const cxToan = taiKhoan('cxtoan', 'cx'); accounts.setRoles(P.admin, cxToan.userId, [{ role: 'cx', branches: [] }]);
    assert(co(cxToan.userId, 'cx'), 'CX toàn hệ thống cũng tính');
    /* Đổi chi nhánh em (MB → CP): Head / CX MB thôi, CX CP thêm, CX toàn hệ thống giữ. */
    const cxCp = taiKhoan('cxcp', 'cx', 'CP');
    conn.prepare("UPDATE enrollments SET status = 'ended' WHERE student_id = ? AND status = 'active'").run(sid);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(cpId, sid);
    gv.sauDoiChiNhanhEm([sid], P.admin.userId);
    assert(!co(ql.userId, 'head') && !co(cx.userId, 'cx') && co(cxCp.userId, 'cx') && co(cxToan.userId, 'cx'), `đổi chi nhánh: ${JSON.stringify(td())}`);
    /* Tự bỏ theo dõi → đồng bộ / migrate không thêm lại. */
    gv.boTheoDoi(cxCp, 'bao_ph', id, cxCp.userId);
    gv.theoDoiVaiBaoPh();
    assert(!td().some((r) => r.user_id === cxCp.userId), 'đã tự bỏ → không thêm lại');
    /* Migrate: dòng head / cx bị thiếu → thêm bù; chạy lần hai không đổi. */
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND nguon IN ('head', 'cx')`).run(id2);
    const a: string[] = []; mig(conn, a);
    const b: string[] = []; mig(conn, b);
    assert(a.some((x) => /TD-HEAD-CX/.test(x)) && !b.some((x) => /TD-HEAD-CX/.test(x)), `migrate: ${a.join(' | ')} ‖ ${b.join(' | ')}`);
    assert(theoDoi('bao_ph', id2).some((r) => r.user_id === ql.userId && r.nguon === 'head') && theoDoi('bao_ph', id2).some((r) => r.user_id === cx.userId && r.nguon === 'cx'), 'migrate thêm bù');
    /* Việc đã xong không bị thêm / bỏ. */
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [id2], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV' });
    const xong = JSON.stringify(theoDoi('bao_ph', id2));
    voiXacNhan(() => accounts.setRoles(P.admin, head2.userId, [{ role: 'teacher', branches: ['MB'] }]));
    assert(JSON.stringify(theoDoi('bao_ph', id2)) === xong, 'việc đã xong: dòng theo dõi giữ nguyên');
  }));

  await checkAsync('TD-HEAD-CX · tab Đang theo dõi của Head dài (≥ 30 việc Trao đổi với PH về vi phạm): số câu không tăng theo số việc (≤ trần đường), số dòng ~ số việc', () => thu(async () => {
    const { soCauSql, soDongSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
    const { TRAN } = await import('./tocDoDuong.ts');
    const doTab = () => chayTrongRequest('GET', () => { const c = soCauSql(), d = soDongSql(); const r = gv.viecTheoDoi(ql); return { cau: soCauSql() - c, dong: soDongSql() - d, n: r.nhom.reduce((a: number, g: any) => a + g.mo.length, 0) }; });
    const truoc = doTab();
    for (let i = 0; i < 30; i++) xuLy(moiEm());
    /* PR ① (N167): tab đọc phân công GV (GVBM theo dõi mặc định việc chính HV mới) — một lần cả bảng, không theo số việc; request có phiên nhớ theo tiến trình (0 dòng),
       request đo ở đây không phiên nên luôn đọc lại → trừ phần cố định này. */
    const pc = (await import('../permissions.ts')).phanCongDangHoatDong().length;
    const sau = doTab();
    assert(sau.n >= truoc.n + 30, `Head theo dõi thêm 30 việc: ${truoc.n} → ${sau.n}`);
    assert(sau.cau <= TRAN['QL /my-work/theo-doi'] && sau.cau <= truoc.cau + 1, `câu: ${truoc.cau} → ${sau.cau} (trần ${TRAN['QL /my-work/theo-doi']})`);
    assert(sau.dong <= truoc.dong + 30 * 2 + pc, `dòng: ${truoc.dong} → ${sau.dong} (phân công ${pc}) — mỗi việc thêm ≤ 2 dòng`);
  }));

  await checkAsync('TD-HEAD-CX (rà PTA) · (1) dòng Head tự thêm khi giao việc không bị đồng bộ / migrate xoá, Hoàn tác chạy · (2) Head kiêm CX là người theo luật → không theo dõi · (5) khôi phục tài khoản · tin "Cập nhật" tới Head / CX, không vào số việc · (4) dọn dòng việc đóng > 7 ngày', () => thu(async () => {
    const { migratePrGiaoViec: mig } = await import('../migrate/prGiaoViec.ts');
    /* (1) Em không TVV → Head MB là người theo luật; Head giao cho Admin → Head theo dõi (nguon head, them_boi = Head). */
    const sid = moiEm(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid);
    const { id } = xuLy(sid);
    giao(ql, 'bao_ph', id, admin.userId);
    const dongHead = () => mot(`SELECT nguon, them_boi FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, id, ql.userId);
    assert(dongHead()?.them_boi === ql.userId, `Head giao → theo dõi do Head thêm: ${JSON.stringify(dongHead())}`);
    gv.theoDoiVaiBaoPh(); mig(conn, []); gv.theoDoiVaiBaoPh({ userId: ql.userId }); gv.theoDoiVaiBaoPh({ studentIds: [sid] });
    assert(dongHead()?.them_boi === ql.userId, 'đồng bộ + migrate: dòng Head tự thêm còn nguyên');
    const k = gv.hoanTacGiao(ql, 'bao_ph', id);
    assert(!k.duocGiao, `Hoàn tác vẫn chạy: ${JSON.stringify(k.phuTrach)}`);
    /* (2) Head kiêm CX, em không TVV → không theo dõi (lúc sinh + lúc đồng bộ). */
    const hc = taiKhoan('headcx', 'manager');
    accounts.setRoles(P.admin, hc.userId, [{ role: 'manager', branches: ['MB'] }, { role: 'cx', branches: ['MB'] }]);
    const sid2 = moiEm(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid2);
    const id2 = coMeeting(xuLy(sid2).id);
    gv.theoDoiVaiBaoPh();
    assert(!theoDoi('bao_ph', id2).some((r) => r.user_id === hc.userId), `Head kiêm CX (người theo luật) không theo dõi: ${JSON.stringify(theoDoi('bao_ph', id2))}`);
    assert(theoDoi('bao_ph', id2).some((r) => r.user_id === cx.userId && r.nguon === 'cx'), 'CX thường vẫn theo dõi');
    /* (5) Khôi phục tài khoản: việc sinh trong lúc bị xoá được theo dõi sau khôi phục. */
    const cxXoa = taiKhoan('cxxoa', 'cx');
    xoaTK.xoaTaiKhoan(P.admin, cxXoa.userId);
    const sid3 = moiEm(); const id3 = coMeeting(xuLy(sid3).id);
    assert(!theoDoi('bao_ph', id3).some((r) => r.user_id === cxXoa.userId), 'đang bị xoá: không theo dõi');
    xoaTK.khoiPhucTaiKhoan(P.admin, cxXoa.userId);
    assert(theoDoi('bao_ph', id3).some((r) => r.user_id === cxXoa.userId && r.nguon === 'cx'), 'khôi phục → theo dõi việc sinh lúc bị xoá');
    /* Tin "Cập nhật" tới Head + CX; không thành việc, không vào số việc. */
    const soViec = (u: any) => items(u).filter((x) => x.mine).length;
    const truocQl = soViec(ql), truocCx = soViec(cx);
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [id3], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV' });
    const nhan = tin(`gv:bao_ph:${id3}:ket_qua:`);
    assert(nhan.includes(ql.userId) && nhan.includes(cx.userId), `tin Cập nhật: ${JSON.stringify(nhan)}`);
    assert(soViec(ql) === truocQl && soViec(cx) === truocCx && !items(ql).some((x) => x.key === `bao-ph:${id3}` && x.mine), 'Head / CX: không vào số việc');
    /* (4) Việc đóng quá 7 ngày: đồng bộ không đối số dọn dòng tự động; dòng người dùng thêm giữ. */
    conn.prepare("UPDATE viec_bao_ph_lan SET ghi_luc = '2020-01-01T00:00:00.000Z' WHERE viec_id = ?").run(id3);
    gv.theoDoiVaiBaoPh();
    assert(!theoDoi('bao_ph', id3).some((r) => r.nguon === 'head' || r.nguon === 'cx'), `dọn dòng tự động việc đóng > 7 ngày: ${JSON.stringify(theoDoi('bao_ph', id3))}`);
    assert(theoDoi('bao_ph', id3).some((r) => r.nguon === 'gvcn'), 'dòng nguồn khác giữ');
  }));

  await checkAsync('TD-HEAD-CX (rà PTA (3)) · sửa TVV cả lớp: đồng bộ Head / CX MỘT lần cho lô (≤ trần), đúng kết quả; đổi vai người không có vai Head / CX: 0 câu đồng bộ', () => thu(async () => {
    const suaCaLop: any = await import('../classes/suaCaLop.ts');
    const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
    const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
    const ems = [moiEm(), moiEm(), moiEm()]; const viec = ems.map((sid) => xuLy(sid).id);
    const tatCa = [...ems, ...(hang(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id NOT IN (${ems.join(',')}) ORDER BY student_id LIMIT 7`, lop) as any[]).map((r) => r.student_id as number)];   // tối đa 10 em một lần lưu
    const c0 = soCauSql();
    chayTrongRequest('PUT', () => suaCaLop.luuSuaCaLop(P.mbManager, lop, { rows: tatCa.map((studentId) => ({ studentId, consultantUserId: null })) }));   // như request thật (XM-2: chốt một lần mỗi chi nhánh / request)
    const cau = soCauSql() - c0;
    assert(cau <= TRAN_GHI_LO.suaTvvCaLop, `bỏ TVV ${tatCa.length} HV: ${cau} câu > trần ${TRAN_GHI_LO.suaTvvCaLop}`);
    assert(viec.every((v) => !theoDoi('bao_ph', v).some((r) => r.nguon === 'head')), 'bỏ TVV cả lớp → Head (người theo luật) thôi theo dõi');
    suaCaLop.luuSuaCaLop(P.mbManager, lop, { rows: ems.map((studentId) => ({ studentId, consultantUserId: tvv.userId })) });
    assert(viec.every((v) => theoDoi('bao_ph', v).some((r) => r.user_id === ql.userId && r.nguon === 'head')), 'gán lại TVV → Head theo dõi');
    const gvThuong = taiKhoan('gvthuong', 'teacher');
    const c1 = soCauSql();
    accounts.setRoles(P.admin, gvThuong.userId, [{ role: 'teacher', branches: ['MB', 'CP'] }]);
    const c2 = soCauSql();
    accounts.setRoles(P.admin, gvThuong.userId, [{ role: 'teacher', branches: ['MB'] }, { role: 'cx', branches: ['MB'] }]);
    const c3 = soCauSql();
    assert(c3 - c2 >= c2 - c1 + 2, `đổi vai không có Head / CX: bỏ qua đồng bộ (${c2 - c1} câu; có CX: ${c3 - c2} câu)`);
    assert(c2 - c1 <= TRAN_GHI_LO.luuVai && c3 - c2 <= TRAN_GHI_LO.luuVaiGo, `lưu vai: ${c2 - c1} câu > trần ${TRAN_GHI_LO.luuVai}, hoặc gỡ vai: ${c3 - c2} câu > trần ${TRAN_GHI_LO.luuVaiGo}`);
  }));

  await checkAsync('GV-3 (rà PTA) · việc về lại người theo luật (TVV): khối không liệt kê người phụ trách trong Theo dõi; giao đi lần nữa thì hiện lại', () => thu(async () => {
    const sid = moiEm(); const id = coMeeting(baoPhViPham(sid));
    giao(ql, 'bao_ph', id, admin.userId);
    assert(gv.xemGiaoViec(ql, 'bao_ph', id).theoDoi.some((x: any) => x.id === tvv.userId), 'TVV mất việc → theo dõi');
    /* PTA chốt: nhãn theo VAI ở chi nhánh việc, không theo nguồn — Head người giao (dòng người dùng / nguồn tay) vẫn là 'head'; CX 'cx'; GVCN; GV ghi; TVV. */
    const vaiCua = (u: number) => gv.xemGiaoViec(ql, 'bao_ph', id).theoDoi.find((x: any) => x.id === u)?.vai;
    assert(vaiCua(ql.userId) === 'head' && vaiCua(cx.userId) === 'cx' && vaiCua(gvcn.userId) === 'gvcn' && vaiCua(gvbm.userId) === 'gv_ghi' && vaiCua(tvv.userId) === 'tvv',
      'nhãn vai: ' + JSON.stringify(gv.xemGiaoViec(ql, 'bao_ph', id).theoDoi.map((x: any) => [x.ten, x.nguon, x.vai])));
    const k = gv.doiPhuTrach(ql, 'bao_ph', id, { userId: null, phuTrachCu: admin.userId });
    assert(!k.duocGiao && k.phuTrach.some((x: any) => x.id === tvv.userId), 'về mặc định → TVV phụ trách');
    assert(!k.theoDoi.some((x: any) => x.id === tvv.userId) && !gv.xemGiaoViec(tvv, 'bao_ph', id).toiTheoDoi, 'người phụ trách không hiện ở Theo dõi: ' + JSON.stringify(k.theoDoi));
    giao(ql, 'bao_ph', id, admin.userId);
    assert(gv.xemGiaoViec(ql, 'bao_ph', id).theoDoi.some((x: any) => x.id === tvv.userId) && !gv.xemGiaoViec(ql, 'bao_ph', id).theoDoi.some((x: any) => x.id === admin.userId), 'giao lại → TVV hiện lại, người được giao không ở Theo dõi');
  }));

  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const { migratePrGiaoViec } = await import('../migrate/prGiaoViec.ts');
  const { migratePrTraLai } = await import('../migrate/prTraLai.ts');
  const { migratePrTuyen0 } = await import('../migrate/prTuyen0.ts');
  const { themCotPrVaiMoi } = await import('../migrate/prVaiMoi.ts');
  const { migratePrN282 } = await import('../migrate/prN282.ts');
  await checkAsync('AU-2111 P0-01 (B1-01) · người giao hết mọi vai (N287: còn vai ở chi nhánh khác thì vẫn là người giao) → xem / sửa hạn / theo dõi / Hoàn tác / mô tả 403 và DB KHÔNG đổi (Trao đổi với PH · Phối hợp · đường riêng)', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid); const phId = phoiHopViec(sid);
    const cxRoi = taiKhoan('cxroi', 'manager');   // N203 (N52): Phối hợp là việc học thuật — người giao là Head (CX không giao được)
    giao(cxRoi, 'bao_ph', id, tvv2.userId);
    giao(cxRoi, 'phoi_hop', phId, admin.userId);
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(cxRoi.userId);
    xoaNho();
    const roi = loadPrincipal(cxRoi.userId);
    const anh = () => JSON.stringify([
      hang('SELECT han_chon, phu_trach_id, giao_boi FROM viec_bao_ph WHERE id = ?', id), hang('SELECT han_chon, phu_trach_id, giao_boi FROM sos_coordination_actions WHERE id = ?', phId),
      hang(`SELECT id FROM viec_han_lan WHERE (loai = 'bao_ph' AND viec_id = ?1) OR (loai = 'phoi_hop' AND viec_id = ?2)`, id, phId),
      hang(`SELECT id, user_id FROM viec_theo_doi WHERE (loai = 'bao_ph' AND ref_id = ?1) OR (loai = 'phoi_hop' AND ref_id = ?2) ORDER BY id`, id, phId),
      hang(`SELECT id FROM viec_giao_lan WHERE (loai = 'bao_ph' AND ref_id = ?1) OR (loai = 'phoi_hop' AND ref_id = ?2)`, id, phId),
      hang(`SELECT ref_id FROM viec_mo_ta WHERE loai IN ('bao_ph', 'phoi_hop') AND ref_id IN (?1, ?2)`, id, phId),
    ]);
    const truoc = anh();
    const han = addDays(TODAY, 9);
    const ds: [string, () => unknown][] = [
      ['xem Trao đổi với PH', () => gv.xemGiaoViec(roi, 'bao_ph', id)],
      ['sửa hạn Trao đổi với PH (giao việc)', () => gv.suaHan(roi, 'bao_ph', id, { han, hanCu: null })],
      ['sửa hạn Trao đổi với PH (đường riêng)', () => bp.suaHanBaoPh(roi, id, { han, hanCu: null })],
      ['sửa hạn Phối hợp (giao việc)', () => gv.suaHan(roi, 'phoi_hop', phId, { han, hanCu: null })],
      ['sửa hạn Phối hợp (đường riêng)', () => ph.suaHanPhoiHop(roi, phId, { han, hanCu: null })],
      ['thêm theo dõi', () => gv.themTheoDoi(roi, 'bao_ph', id, { userIds: [tvv.userId] })],
      ['bỏ theo dõi người khác', () => gv.boTheoDoi(roi, 'bao_ph', id, gvcn.userId)],
      ['Hoàn tác giao', () => gv.hoanTacGiao(roi, 'bao_ph', id)],
      ['Hoàn tác giao Phối hợp', () => gv.hoanTacGiao(roi, 'phoi_hop', phId)],
      ['mô tả', () => gv.suaMoTa(roi, 'bao_ph', id, { moTa: 'Người đã rời chi nhánh ghi thử', moTaCu: null })],
    ];
    for (const [ten, fn] of ds) {
      const m = await ma(fn);
      assert(m === 403, `${ten}: ${m}`);
      assert(anh() === truoc, `${ten}: DB đã đổi dù trả ${m}`);
    }
    /* Đối chứng: người giao CÒN vai (CX MB khác) vẫn sửa được hạn. */
    const cxCon = taiKhoan('cxcon', 'cx');
    giao(cxCon, 'bao_ph', id, admin.userId);
    gv.suaHan(cxCon, 'bao_ph', id, { han, hanCu: null });
    assert(mot('SELECT han_chon FROM viec_bao_ph WHERE id = ?', id).han_chon === han, 'người giao còn vai sửa hạn được');
  }));

  await checkAsync('AU-2111 R1 · TVV của HV đã đổi vai: Kết quả meeting (xong / mở lại) · sửa hạn meeting / tình hình → 403 và DB không đổi (quyền đọc kiểm TRƯỚC khi ghi)', () => thu(async () => {
    const cu = taiKhoan('tvvcu', 'consultant');
    const sid = moiEm();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(cu.userId, sid);
    const thId = th.guiTinhHinh(cu, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    const m = meeting(sid);
    const mo = m.kq;
    gv.xongPhanMeeting(ql, m.xep.id, { ngayGio: `${TODAY} 15:00` });   // phần đã xong để thử "mở lại"
    voiXacNhan(() => accounts.setRoles(P.admin, cu.userId, [{ role: 'consultant', branches: ['CP'] }]));
    const roi = loadPrincipal(cu.userId);
    const anh = () => JSON.stringify([
      hang('SELECT id, trang_thai, han_chon, ket_qua, xong_boi FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY id', m.aid), hang('SELECT han, trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', thId),
      hang(`SELECT id FROM viec_han_lan WHERE loai IN ('meeting', 'tinh_hinh') AND viec_id IN (?1, ?2, ?3)`, mo.id, m.xep.id, thId),
      hang(`SELECT id FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id IN (?1, ?2)`, mo.id, m.xep.id),
    ]);
    const truoc = anh();
    const hanTh = mot('SELECT han FROM tinh_hinh_hoc_tap WHERE id = ?', thId).han;
    const ds: [string, () => unknown][] = [
      ['Kết quả meeting', () => gv.xongPhanMeeting(roi, mo.id, { ketQua: 'TVV đã đổi vai nhập thử' })],
      ['mở lại phần đã xong', () => gv.moLaiPhanMeeting(roi, m.xep.id)],
      ['sửa hạn meeting', () => gv.suaHan(roi, 'meeting', mo.id, { han: addDays(TODAY, 9), hanCu: null })],
      ['sửa hạn tình hình', () => gv.suaHan(roi, 'tinh_hinh', thId, { han: addDays(TODAY, 9), hanCu: hanTh })],
    ];
    for (const [ten, fn] of ds) {
      const k = await ma(fn);
      assert(k === 403, `${ten}: ${k}`);
      assert(anh() === truoc, `${ten}: DB đã đổi dù trả ${k}`);
    }
  }));

  await checkAsync('N67 migrate · bù dữ liệu cũ: Kết quả meeting đã xong, Xếp lịch còn mở → tự xong (xong_luc của Kết quả, lịch sử tu_xong); chạy lặp không đổi; chưa có Kết quả không đụng', () => thu(async () => {
    const { migratePrGiaoViec } = await import('../migrate/prGiaoViec.ts');
    const m = meeting(moiEm());
    const m2 = meeting(moiEm());
    const lucKq = '2026-11-20T03:00:00.000Z';
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong', xong_boi = ?, xong_luc = ? WHERE id = ?`).run(cx.userId, lucKq, m.kq.id);   // dữ liệu trước N67
    const a: string[] = []; migratePrGiaoViec(conn, a);
    const x = mot('SELECT trang_thai, xong_boi, xong_luc FROM meeting_phan WHERE id = ?', m.xep.id);
    assert(x.trang_thai === 'xong' && x.xong_boi == null && x.xong_luc === lucKq, `bù: ${JSON.stringify(x)}`);
    assert(hang(`SELECT truong, boi FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ?`, m.xep.id).some((r) => r.truong === 'tu_xong' && r.boi == null), 'lịch sử tu_xong');
    assert(a.some((d) => /^N67: \d+ phần/.test(d)), `applied: ${a.join(' | ')}`);
    assert(mot('SELECT trang_thai FROM meeting_phan WHERE id = ?', m2.xep.id).trang_thai === 'mo', 'chưa có Kết quả: Xếp lịch giữ mở');
    const b: string[] = []; migratePrGiaoViec(conn, b);
    assert(!b.some((d) => d.startsWith('N67')), `chạy lại không đổi: ${b.join(' | ')}`);
  }));

  await checkAsync('N69 + E-4 + E-5 + E-7 (mất vai một chi nhánh · xem trước nói đúng · Khôi phục ≤ 15 phút trả lại) · xoá tài khoản / gỡ hết vai → Case / PA / tín hiệu / lần xử lý người nghỉ đứng tên về Head, Case chờ người theo luật (lịch sử); đổi vai còn vai không chuyển; HV không đang học: tín hiệu, lần xử lý vẫn về Head; Khôi phục không trả', () => thu(async () => {
    const NOW = new Date().toISOString();
    const { headCua } = await import('../worklist/nguoiNhan.ts');
    const gvL = mot(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND skill = 'listening' ORDER BY id LIMIT 1`, lop)?.user_id ?? null;
    const cn = mot(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 1 ORDER BY id LIMIT 1`, lop).user_id as number;
    const luat = gvL ?? cn, head = headCua(mot('SELECT branch_id b FROM classes WHERE id = ?', lop).b) as number;   // Đợt 76b (N581 câu 5): tín hiệu, lần xử lý về Head; Case vẫn chờ người theo luật nhận
    const tao = (nghi: number, sid: number) => {
      const caseId = Number(conn.prepare(`INSERT INTO sos_cases (student_id, topic, category, origin_kind, status, sos_level, title, detected_at, created_at, owner_user_id)
        VALUES (?, 'listening', 'listening', 'teacher_report', 'open', 1, 'N69', ?, ?, ?)`).run(sid, TODAY, NOW, nghi).lastInsertRowid);
      const paId = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, moc_quy_che, performer_user_id, created_at)
        VALUES (?, 'self_study', 'Tự học · 1 tháng', 'planned', 1, 'one_month', ?, ?)`).run(caseId, nghi, NOW).lastInsertRowid);
      const tinId = Number(conn.prepare(`INSERT INTO case_signals (student_id, category, detected_on, raised_on, verify_due, status, created_at, owner_user_id)
        VALUES (?, 'listening', ?, ?, ?, 'pending', ?, ?)`).run(sid, TODAY, TODAY, TODAY, NOW, nghi).lastInsertRowid);
      const xlId = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, kind, status, owner_user_id, created_by, created_at) VALUES (?, 'report_1', 'nhap', ?, ?, ?)`).run(sid, nghi, P.admin.userId, NOW).lastInsertRowid);
      return { caseId, paId, tinId, xlId };
    };
    const chu = (ids: ReturnType<typeof tao>) => [mot('SELECT owner_user_id o FROM sos_cases WHERE id = ?', ids.caseId).o, mot('SELECT performer_user_id o FROM case_interventions WHERE id = ?', ids.paId).o,
      mot('SELECT owner_user_id o FROM case_signals WHERE id = ?', ids.tinId).o, mot('SELECT owner_user_id o FROM discipline_measures WHERE id = ?', ids.xlId).o];
    /* N140 PR-A2 (sửa N69 phần Case): Case + PA ở lại người nghỉ, Case CHỜ người theo luật nhận (`cho_nhan`); tín hiệu / lần xử lý chuyển ngay như cũ. */
    const choNhan = (caseId: number) => mot(`SELECT nguoi_moi m FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, caseId)?.m ?? null;
    const dung = (ids: ReturnType<typeof tao>, nghi: number, ten: string) => {
      assert(JSON.stringify(chu(ids)) === JSON.stringify([nghi, nghi, head, head]) && choNhan(ids.caseId) === luat,
        `${ten}: ${JSON.stringify(chu(ids))} ≠ ${JSON.stringify([nghi, nghi, head, head])} · chờ nhận ${choNhan(ids.caseId)} ≠ ${luat}`);
      assert(hang(`SELECT action FROM audit_logs WHERE entity_type = 'case_signal' AND entity_id = ? AND action = 'signal.owner_assign'`, ids.tinId).length === 1, `${ten}: nhật ký tín hiệu`);
    };
    /* Xoá tài khoản. */
    const a = taiKhoan('nghi', 'teacher');
    const ia = tao(a.userId, moiEm());
    const xem: any = xoaTK.xemXoaTaiKhoan(P.admin, a.userId);
    assert(xem.viec.tong === myWork(loadPrincipal(a.userId)).summary.viec && !xem.canhBao.some((c: string) => /sau khi xoá/.test(c)), `Đợt 65b: số việc ở hộp xoá: ${JSON.stringify(xem)}`);
    const kqXoa: any = xoaTK.xoaTaiKhoan(P.admin, a.userId);
    assert(kqXoa.chuyen.soCaseGiu === 1 && kqXoa.chuyen.soCase === 0 && kqXoa.chuyen.soPa === 0 && kqXoa.chuyen.soTinHieu === 1 && kqXoa.chuyen.soXuLy === 1, `E-5: xoá phải trả số đã chuyển: ${JSON.stringify(kqXoa.chuyen)}`);
    dung(ia, a.userId, 'xoá tài khoản');
    xoaTK.khoiPhucTaiKhoan(P.admin, a.userId);
    /* E-7 (N69, chủ SP 25/11): Khôi phục TRONG 15 phút trả lại việc chưa ai sửa tiếp (Case, PA, tín hiệu, lần xử lý). */
    assert(chu(ia).every((x) => x === a.userId), `E-7: Khôi phục ≤ 15 phút phải trả lại: ${JSON.stringify(chu(ia))}`);
    assert(choNhan(ia.caseId) === null && !hang("SELECT 1 FROM sos_case_history WHERE case_id = ? AND field IN ('owner_user_id', 'pa_performer')", ia.caseId).length,
      'E-7: Case hết chờ nhận, không lịch sử đổi chủ (chưa từng đổi)');
    /* Đợt 79c: tin nhận việc chưa đọc thì rút, không thêm tin trả lại (ai đã đọc mới có một tin: 79c-4). */
    assert(!hang("SELECT 1 FROM notifications WHERE dedup_key LIKE ? OR dedup_key LIKE ?", `tra_lai_nguoi_nghi:${a.userId}:%`, `nguoi_nghi:${a.userId}:%`).length, 'E-7: tin nhận việc chưa đọc phải rút, không tin trả lại');
    assert((() => { try { xoaTK.khoiPhucTaiKhoan(P.admin, a.userId); return 200; } catch (e: any) { return e?.status; } })() === 400, 'E-7: Khôi phục lần hai (đã active) → 400 trong giao dịch');
    /* Gỡ hết vai. */
    const b = taiKhoan('nghi2', 'teacher');
    const ib = tao(b.userId, moiEm());
    const kqVai: any = voiXacNhan(() => accounts.setRoles(P.admin, b.userId, []));
    assert(kqVai.chuyen?.soCaseGiu === 1, `E-5: gỡ hết vai phải trả số đã chuyển: ${JSON.stringify(kqVai)}`);
    dung(ib, b.userId, 'gỡ hết vai');
    /* E-7: quá 15 phút → giữ nguyên + câu nói giữ cho ai; việc đã bị sửa tiếp (≤ 15 phút) cũng giữ nguyên. */
    const f = taiKhoan('nghi7', 'teacher');
    const iff = tao(f.userId, moiEm());
    const iff2 = tao(f.userId, moiEm());
    xoaTK.xoaTaiKhoan(P.admin, f.userId);
    conn.prepare('UPDATE sos_cases SET updated_at = ? WHERE id = ?').run('2099-01-01T00:00:00.000Z', iff2.caseId);   // có người sửa tiếp sau khi chuyển
    /* Tín hiệu / lần xử lý đã có thao tác SAU lần chuyển (nhật ký mới nhất không còn là lần chuyển) → giữ người mới. */
    conn.prepare('UPDATE case_signals SET updated_at = ? WHERE id = ?').run('2099-01-01T00:00:00.000Z', iff.tinId);
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run('2099-01-01T00:00:00.000Z', iff.xlId);
    const trongHan: any = xoaTK.khoiPhucTaiKhoan(P.admin, f.userId);
    assert(chu(iff)[0] === f.userId && chu(iff)[1] === f.userId && chu(iff)[2] === head && chu(iff)[3] === head && chu(iff2)[0] === f.userId && choNhan(iff2.caseId) === null, `E-7: việc chưa sửa trả lại, việc đã sửa giữ (Case chờ nhận chưa ai nhận — bỏ chờ): ${JSON.stringify([chu(iff), chu(iff2)])}`);
    assert(trongHan.canhBao.some((c: string) => /đã được sửa tiếp/.test(c)), `E-7: báo việc giữ nguyên: ${trongHan.canhBao.join(' | ')}`);
    const g = taiKhoan('nghi8', 'teacher');
    const ig = tao(g.userId, moiEm());
    xoaTK.xoaTaiKhoan(P.admin, g.userId);
    conn.prepare("UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?").run(new Date(Date.now() - 16 * 60_000).toISOString(), g.userId);
    const quaHan: any = xoaTK.khoiPhucTaiKhoan(P.admin, g.userId);
    assert(chu(ig)[0] === g.userId && choNhan(ig.caseId) === luat && quaHan.canhBao.some((c: string) => /đã chuyển cho .* giữ nguyên — đổi lại ở từng Case/.test(c)), `E-7: quá 15 phút giữ nguyên + báo: ${chu(ig)} ${quaHan.canhBao.join(' | ')}`);
    /* E-4 (N69): mất vai ở MỘT chi nhánh (còn vai chi nhánh khác) → việc của em chi nhánh đó chuyển; em chi nhánh còn vai giữ nguyên. */
    const h = taiKhoan('nghi9', 'teacher');
    accounts.setRoles(P.admin, h.userId, [{ role: 'teacher', branches: ['MB', 'CP'] }]);
    const emCp = mot("SELECT e.student_id AS id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = (SELECT id FROM branches WHERE code = 'CP') AND e.status = 'active' LIMIT 1").id as number;
    const ihMb = tao(h.userId, moiEm());
    const ihCp = tao(h.userId, emCp);
    /* E-4: có việc phải chuyển thì HỎI trước ("Đổi vai sẽ chuyển n Case / PA của em chi nhánh X…"), chưa đồng ý → 409, chưa ghi gì. */
    const hoi: any = (() => { try { accounts.setRoles(P.admin, h.userId, [{ role: 'teacher', branches: ['CP'] }]); return null; } catch (e: any) { return e; } })();
    assert(hoi?.status === 409 && hoi.details?.canXacNhan && hoi.message.includes('Đổi vai sẽ chuyển') && hoi.message.includes('Case / PA') && chu(ihMb).every((x) => x === h.userId), `E-4: phải hỏi trước: ${hoi?.status} ${hoi?.message}`);
    const kqH: any = voiXacNhan(() => accounts.setRoles(P.admin, h.userId, [{ role: 'teacher', branches: ['CP'] }]));
    dung(ihMb, h.userId, 'E-4 · bỏ vai chi nhánh MB, còn CP');
    /* E-4: Hoàn tác đổi vai (≤ 15 phút) cấp lại vai cũ VÀ trả việc đã chuyển mà chưa ai sửa tiếp. */
    const hoanTac: any = accounts.hoanTacDoiVai(P.admin, h.userId, kqH.nhatKyId);
    assert(hoanTac.traLai >= 3 && choNhan(ihMb.caseId) === null && chu(ihMb).every((x) => x === h.userId), `E-4: Hoàn tác phải trả việc: ${JSON.stringify([hoanTac, chu(ihMb)])}`);
    assert(mot("SELECT COUNT(*) n FROM user_roles ur JOIN branches b ON b.id = ur.branch_id WHERE ur.user_id = ? AND ur.status = 'active' AND b.code IN ('MB', 'CP')", h.userId).n === 2, 'E-4: vai cũ được cấp lại');
    assert((await ma(() => accounts.hoanTacDoiVai(P.admin, h.userId, kqH.nhatKyId))) === 400, 'E-4: Hoàn tác lần hai → 400');
    voiXacNhan(() => accounts.setRoles(P.admin, h.userId, [{ role: 'teacher', branches: ['CP'] }]));
    /* E-4: Hoàn tác đổi vai bị từ chối khi vai đã đổi tiếp sau lần đó (cấp lại vai cũ sẽ ghi đè lần mới hơn). */
    const k = taiKhoan('nghi11', 'teacher');
    const k1: any = accounts.setRoles(P.admin, k.userId, [{ role: 'teacher', branches: ['MB', 'CP'] }]);
    voiXacNhan(() => accounts.setRoles(P.admin, k.userId, [{ role: 'teacher', branches: ['MB'] }]));
    const loiMoi: any = (() => { try { accounts.hoanTacDoiVai(P.admin, k.userId, k1.nhatKyId); return null; } catch (e: any) { return e; } })();
    assert(loiMoi?.status === 409 && /đổi tiếp/.test(loiMoi.message), `E-4: vai đã đổi tiếp → Hoàn tác phải 409: ${loiMoi?.status} ${loiMoi?.message}`);
    /* E-4: nếu chính lần Hoàn tác lại chuyển việc (lần đổi đó đã THÊM chi nhánh CP) → trả `nhatKyIdMoi` + `chuyenMoi` để web nêu và cho Hoàn tác tiếp. */
    const m = taiKhoan('nghi12', 'teacher');
    const m1: any = accounts.setRoles(P.admin, m.userId, [{ role: 'teacher', branches: ['MB', 'CP'] }]);
    const iCp = tao(m.userId, emCp);
    const undo: any = accounts.hoanTacDoiVai(P.admin, m.userId, m1.nhatKyId);
    assert(undo.chuyenMoi?.soCaseGiu >= 1 && Number.isInteger(undo.nhatKyIdMoi), `E-4: Hoàn tác tự chuyển việc phải trả nhatKyIdMoi: ${JSON.stringify([undo.chuyenMoi, undo.nhatKyIdMoi])}`);
    assert(choNhan(iCp.caseId) !== null, 'E-4: Case chi nhánh CP chờ người nhận khi Hoàn tác bỏ vai CP');
    /* E-4: mất vai TOÀN HỆ THỐNG (không gắn chi nhánh) = mất mọi chi nhánh không còn vai. */
    const gl = taiKhoan('nghi10', 'cx');
    accounts.setRoles(P.admin, gl.userId, [{ role: 'cx', branches: [] }]);
    const igl = tao(gl.userId, moiEm());
    voiXacNhan(() => accounts.setRoles(P.admin, gl.userId, [{ role: 'cx', branches: ['CP'] }]));
    dung(igl, gl.userId, 'E-4 · mất vai toàn hệ thống, chỉ còn CP');
    assert(chu(ihCp).every((x) => x === h.userId), `E-4: HV chi nhánh còn vai phải giữ nguyên: ${JSON.stringify(chu(ihCp))}`);
    /* Đổi vai, vẫn còn vai → không chuyển. */
    const c = taiKhoan('nghi3', 'teacher');
    const ic = tao(c.userId, moiEm());
    voiXacNhan(() => accounts.setRoles(P.admin, c.userId, [{ role: 'consultant', branches: ['MB'] }]));
    assert(chu(ic).every((x) => x === c.userId), `còn vai: giữ ${JSON.stringify(chu(ic))}`);
    /* Em không đang học (không ghi danh active): không có người theo luật; Case, PA để nguyên, tín hiệu và lần xử lý về Head (Đợt 76b). */
    const d = taiKhoan('nghi4', 'teacher');
    const sid = moiEm();
    const id = tao(d.userId, sid);
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND status = 'active'`).run(sid);
    xoaTK.xoaTaiKhoan(P.admin, d.userId);
    assert(JSON.stringify(chu(id)) === JSON.stringify([d.userId, d.userId, head, head]), `HV nghỉ học: ${JSON.stringify(chu(id))}`);
  }));

  await checkAsync('E-3 (N69) · gỡ hết vai (phân công lớp chưa đóng): người nghỉ không còn được chọn làm chủ Case mới của lớp', () => thu(async () => {
    const { suggestCaseOwner } = await import('../cases/owner.ts');
    const { xoaNho } = await import('../platform/nguCanhRequest.ts');
    const e = taiKhoan('e3', 'teacher');
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND status = 'active'`).run(e.userId, lop);
    xoaNho();
    assert(suggestCaseOwner({ classId: lop, category: 'listening' }) === e.userId, 'tiền đề: còn vai thì được chọn');
    voiXacNhan(() => accounts.setRoles(P.admin, e.userId, []));
    xoaNho();
    assert(suggestCaseOwner({ classId: lop, category: 'listening' }) === null, 'đã gỡ hết vai mà vẫn được chọn làm chủ Case');
    /* Branch-aware: chỉ còn vai ở chi nhánh KHÁC chi nhánh của lớp → cũng không được chọn; có lại vai ở chi nhánh lớp → chọn được. */
    accounts.setRoles(P.admin, e.userId, [{ role: 'teacher', branches: ['CP'] }]);
    xoaNho();
    assert(suggestCaseOwner({ classId: lop, category: 'listening' }) === null, 'chỉ có vai ở CP mà vẫn được chọn làm chủ Case của lớp MB');
    accounts.setRoles(P.admin, e.userId, [{ role: 'teacher', branches: ['MB', 'CP'] }]);
    xoaNho();
    assert(suggestCaseOwner({ classId: lop, category: 'listening' }) === e.userId, 'có vai ở chi nhánh của lớp thì chọn được');
  }));

  const { catBaoPh0, catLpb0, catLpb1 } = await import('./catBaoPh0.ts');
  const { migratePrLpb1 } = await import('../migrate/prLpb1.ts');
  const { migratePrLpb0 } = await import('../migrate/prLpb0.ts');
  const { migratePrN159 } = await import('../migrate/prN159.ts');
  const { migratePrN301 } = await import('../migrate/prN301.ts');
  const { migratePrDot69 } = await import('../migrate/prDot69.ts');
  const { themCotPrBaoPh0 } = await import('../migrate/prBaoPh0.ts');
  const { themCotPrTepXuLy } = await import('../migrate/prTepXuLy.ts');
  const { migratePrTuyenChinh } = await import('../migrate/prTuyenChinh.ts');
  check('GV1-9 · migrate prGiaoViec: chạy hai lần không đổi; tự lành khi thiếu chỉ mục; DB cũ sau migrate có cột + bảng giống DB dựng từ schema.sql; DB mới không bị đổi', () => {
    const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
    const SCHEMA = fs.readFileSync(path.join(REPO, 'server/src/schema.sql'), 'utf8').replace(/\r\n/g, '\n');
    /* DB trước GV-1: cắt ba dòng cột giao việc + khối bảng GV-1 khỏi chữ schema.sql. */
    /* VAI-0: bỏ viec_bao_ph.nguoi_luat + chỉ mục (themCotPrVaiMoi thêm lại bên dưới) — bộ cắt cũ khớp dòng `tra_lai_id` cuối bảng. */
    const cat = catBaoPh0(catLpb0(catLpb1(SCHEMA)).replace(/\n {2}nguoi_luat INTEGER REFERENCES users\(id\) {3}-- VAI-0 \(N76b\)[^\n]*/, '').replace(/CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_luat[^\n]*\n/, ''))   // BAOPH-0: bước sau GV-1 — cắt trước, chạy lại themCotPrBaoPh0 trước khi so
      /* Đợt 3 · Việc 7 (migrate/prDot3ViecKhoa.ts), rồi N154 PR2 (migrate/prGhiDe.ts): bỏ cột tên / lớp / HV + người được giao của viec_khoa — không thuộc phép kiểm này. */
      .replace(/,\n {2}-- Đợt 3 · Việc 7[^\n]*\n {2}nhan TEXT[^\n]*\n\)/, '\n)')
      .replace(/,\n {2}-- N154 PR2[^\n]*\n {2}phu_trach_id[^\n]*\n {2}giao_boi[^\n]*\n\)/, '\n)').replace(/CREATE INDEX IF NOT EXISTS idx_viec_khoa_pt[^\n]*\n/, '')
      /* Đợt 32b (migrate/prDot32b.ts): bỏ bảng người viết Báo cáo PH — có cột `giao_boi`, không thuộc phép kiểm này. */
      .replace(/\/\* Đợt 32b \(N459\): NGƯỜI VIẾT[\s\S]*?idx_bcph_nguoi_user[^\n]*\n/, '')
      /* TUYEN-0 (sau TL-1): bỏ khối bảng bỏ theo dõi tuyến + chỉ mục người làm bước. */
      .replace(/-- TUYEN-0 \(N72 ①\)[\s\S]*?idx_tra_lai_xong_boi[^\n]*\n/, '')
      /* TL-1 (sau GV-1): bỏ viec_bao_ph.tra_lai_id + khối vi_pham_tra_lai trước — DB trước GV-1 cũng trước TL-1. */
      .replace(/,( +-- GV-1[^\n]*)\n {2}tra_lai_id INTEGER[^\n]*\n\)/, '$1\n)')
      .replace(/-- TL-1 \(N61, chủ SP 20\/11\): TRẢ LẠI VI PHẠM[\s\S]*?idx_tra_lai_xl[^\n]*\n/, '')
      .replace(/,( +--[^\n]*)?\n {2}phu_trach_id INTEGER REFERENCES users\(id\), giao_boi INTEGER[^\n]*\n\)/g, '$1\n)')
      .replace(/-- GV-1 \(N58, chủ SP 20\/11\): GIAO VIỆC[\s\S]*?idx_meeting_phan_giao[^\n]*\n/, '')
      /* N223 (sau GV-1): bỏ khối trigger mỗi em một việc (dùng cột giao việc) — phép kiểm so cột / chỉ mục, không so trigger. */
      .replace(/-- N223 \(chủ SP 15\/12\): mỗi em MỘT việc[\s\S]*?(?=-- TINH-HINH \(chủ SP 12\/11\))/, '');
    if (/giao_boi|viec_theo_doi|meeting_phan/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt của phép kiểm GV1-9');
    const cu = new SqliteDb(':memory:'); cu.exec(cat);
    const a: string[] = []; migratePrGiaoViec(cu, a);
    const b: string[] = []; migratePrGiaoViec(cu, b);
    assert(a.length >= 7 && b.length === 0, `${a.join(' | ')} ‖ ${b.join(' | ')}`);
    cu.exec('DROP INDEX uq_viec_theo_doi'); cu.exec('DROP INDEX idx_meeting_phan_mo');
    const c2: string[] = []; migratePrGiaoViec(cu, c2);
    assert(c2.length === 2, `tự lành: ${c2.join(' | ')}`);
    const c: string[] = []; migratePrGiaoViec(conn, c);
    assert(!c.some((x) => !/sinh \d+ phần Meeting/.test(x)), `DB dựng từ schema.sql vẫn bị đổi: ${c.join(' | ')}`);
    migratePrTraLai(cu, []);   // TL-1: DB cũ đi tiếp migrate sau → so cột / chỉ mục với schema.sql hiện tại
    themCotPrBaoPh0(cu, []);   // BAOPH-0
    themCotPrTepXuLy(cu, []);   // TEP-XU-LY (N116 ③): cột sau BAOPH-0
    migratePrTuyenChinh(cu, []);   // S3 D1: cột việc chính sau TEP-XU-LY
    migratePrTuyen0(cu, []);   // TUYEN-0: chỉ mục người làm bước (meeting_phan.xong_boi)
    themCotPrVaiMoi(cu, []);   // VAI-0: meeting_phan.nguoi_luat + lop_xep_lich
    migratePrN282(cu, []);   // N282: meeting_phan dựng lại — phoi_hop_id trống được + xu_ly_id / student_id (sau VAI-0 cột)
    migratePrLpb0(cu, []);   // LPB-0: viec_bao_ph.lenh_chuyen_id / lenh_mau
    migratePrN159(cu, []); migratePrN301(cu, []); migratePrDot69(cu, []);   // N159: viec_bao_ph.vi_pham_them (cột cuối, chạy sau LPB-0)
    migratePrLpb1(cu, []);   // LPB-1: bảng phụ khung việc + cột giao ban_giao_gv
    const moi = new SqliteDb(':memory:'); moi.exec(SCHEMA);
    const cot = (d: any, bang: string) => JSON.stringify((d.prepare(`PRAGMA table_info(${bang})`).all() as any[]).map((x) => `${x.name}:${x.type}:${x.notnull}`));
    const chiMuc = (d: any) => JSON.stringify((d.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'index' AND (name LIKE '%giao%' OR name LIKE '%theo_doi%' OR name LIKE '%meeting_phan%') ORDER BY name`).all() as any[]));
    for (const bang of ['viec_bao_ph', 'sos_coordination_actions', 'tinh_hinh_hoc_tap', 'viec_theo_doi', 'viec_giao_lan', 'meeting_phan']) {
      assert(cot(cu, bang) === cot(moi, bang), `${bang}: ${cot(cu, bang)} ≠ ${cot(moi, bang)}`);
    }
    assert(chiMuc(cu).replace(/\s+/g, ' ') === chiMuc(moi).replace(/\s+/g, ' '), `chỉ mục: ${chiMuc(cu)} ≠ ${chiMuc(moi)}`);
  });

  /* B2-13 (TURSO-5): lượt quét ngày dọn dòng theo dõi của việc ĐÃ ĐÓNG > 30 ngày; việc mở / đóng ≤ 30 ngày / chưa rõ lúc đóng giữ; chạy lại 0 dòng. */
  await checkAsync('B2-13 · donTheoDoiCu: việc đóng 31 ngày mất dòng theo dõi, đóng 29 ngày / còn mở giữ; lần hai 0 dòng; quetLopTrong gọi kèm', () => thu(() => {
    /* CHA-CON: việc không có con — cha xong còn con mở vẫn được theo dõi (không dọn). */
    const vh = hang(`SELECT id FROM tasks t WHERE NOT EXISTS (SELECT 1 FROM tasks c WHERE c.parent_task_id = t.id) ORDER BY id LIMIT 3`).map((r) => r.id as number);
    const bp2 = hang(`SELECT id FROM viec_bao_ph ORDER BY id LIMIT 3`).map((r) => r.id as number);
    assert(vh.length === 3 && bp2.length === 3, `seed thiếu việc: ${vh} · ${bp2}`);
    const ngay = (n: number) => `${addDays(TODAY, -n)}T03:00:00.000Z`;
    const upVh = conn.prepare(`UPDATE tasks SET progress = ?, updated_at = ? WHERE id = ?`);
    upVh.run('done', ngay(31), vh[0]); upVh.run('stopped', ngay(29), vh[1]); upVh.run('not_started', ngay(90), vh[2]);
    const upBp = conn.prepare(`UPDATE viec_bao_ph SET trang_thai = ?, bo_luc = ? WHERE id = ?`);
    upBp.run('bo', ngay(40), bp2[0]); upBp.run('mo', ngay(40), bp2[1]); upBp.run('bo', null, bp2[2]);
    conn.prepare(`DELETE FROM viec_bao_ph_lan WHERE viec_id = ?`).run(bp2[2]);   // đã bỏ, không rõ lúc đóng → giữ
    conn.prepare(`DELETE FROM viec_theo_doi WHERE (loai = 'van_hanh' AND ref_id IN (${vh})) OR (loai = 'bao_ph' AND ref_id IN (${bp2}))`).run();
    const them = conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES (?, ?, ?, 'tay', ?)`);
    for (const id of vh) them.run('van_hanh', id, ql.userId, ngay(100));
    for (const id of bp2) them.run('bao_ph', id, ql.userId, ngay(100));
    const con = () => hang(`SELECT loai || ':' || ref_id AS k FROM viec_theo_doi WHERE (loai = 'van_hanh' AND ref_id IN (${vh})) OR (loai = 'bao_ph' AND ref_id IN (${bp2})) ORDER BY k`).map((r) => r.k).join(',');
    const tong = mot(`SELECT COUNT(*) AS n FROM viec_theo_doi`).n as number;
    const n1 = gv.donTheoDoiCu(TODAY);
    const sau = con();
    assert(!sau.includes(`van_hanh:${vh[0]}`) && !sau.includes(`bao_ph:${bp2[0]}`), `việc đóng > 30 ngày còn dòng: ${sau}`);
    assert([`van_hanh:${vh[1]}`, `van_hanh:${vh[2]}`, `bao_ph:${bp2[1]}`, `bao_ph:${bp2[2]}`].every((k) => sau.includes(k)), `mất dòng phải giữ: ${sau}`);
    assert(n1 >= 2 && tong - (mot(`SELECT COUNT(*) AS n FROM viec_theo_doi`).n as number) === n1, `số dòng xoá ${n1}`);
    assert(gv.donTheoDoiCu(TODAY) === 0, 'lần hai còn xoá');
    assert(/donTheoDoiCu\(homNay\)/.test(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../server/src/classes/xoaKetThucLop.ts'), 'utf8')), 'quetLopTrong không gọi donTheoDoiCu');
  }));

  /* KHAN (N84, chủ SP 30/11): cờ Khẩn cấp — việc giao tay (`van_hanh`) + việc liên phòng ban N58. Bật / tắt: người giao + Head / Quản trị / CX / GĐCN của chi nhánh;
     người nhận chỉ thấy. Bật: người nhận một tin; tắt: không tin, gỡ tin khẩn chưa đọc. Lịch sử `viec_giao_lan` (khan). Dòng / panel / Đang theo dõi mang cờ. */
  const mg: any = await import('../worklist/mgmttasks.ts');
  const dk: any = await import('../../../shared/domain/index.ts');
  const lanKhan = (loai: string, id: number) => hang(`SELECT cu, moi, boi FROM viec_giao_lan WHERE loai = ? AND ref_id = ? AND truong = 'khan' ORDER BY id`, loai, id);
  const khan = (p: any, loai: string, id: number, bat: boolean) => gv.datKhan(p, loai, id, { khan: bat, khanCu: !bat });
  const gdcn = taiKhoan('gdcn', dk.VAI_GDCN);

  await checkAsync('KHAN-1 · N58 Trao đổi với PH: Head / người giao / GĐCN / người phụ trách (N167) bật-tắt, người ngoài 403; dòng "Của tôi" + Đang theo dõi + panel mang cờ; tin khi bật, gỡ khi tắt; lịch sử; 409; id dùng lại', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    assert(await ma(() => khan(gvbm, 'bao_ph', id, true)) === 403, 'người ngoài (GVBM) bật → 403');   // N167: người phụ trách (TVV) bật được — xem dưới
    const k = khan(ql, 'bao_ph', id, true);
    assert(k.khan === true && k.coTheKhan === true, `Head bật: ${k.khan} ${k.coTheKhan}`);
    assert(gv.xemGiaoViec(tvv, 'bao_ph', id).khan === true && gv.xemGiaoViec(tvv, 'bao_ph', id).coTheKhan === true, 'TVV thấy cờ + bật / tắt được (N167: người phụ trách việc của mình)');
    const dong = items(tvv, { chiNhom: NHOM_VIEC_TVV }).find((x) => x.key === `bao-ph:${id}`);
    assert(dong?.khan === true, `dòng luật của TVV mang cờ: ${JSON.stringify(dong?.khan)}`);
    assert(tin(`gv:bao_ph:${id}:khan:`).includes(tvv.userId), 'người nhận (theo luật) có MỘT tin khi bật');
    assert(tin(`gv:bao_ph:${id}:khan:`).filter((u) => u === tvv.userId).length === 1, 'đúng một tin');
    xoaNho();
    const td = gv.viecTheoDoi(gvcn).nhom.find((g: any) => g.loai === 'bao_ph')?.mo.find((x: any) => x.refId === id);
    assert(td?.khan === true, 'Đang theo dõi (GVCN theo dõi mặc định) mang cờ');
    assert(await ma(() => gv.datKhan(ql, 'bao_ph', id, { khan: false, khanCu: false })) === 409, 'khanCu lệch → 409');
    /* Rà #2373: bật → tắt ngay — không còn tin khẩn CHƯA ĐỌC cho cả người nhận (TVV) lẫn người theo dõi (GVCN). */
    const chuaDoc = () => hang(`SELECT user_id FROM notifications WHERE dedup_key LIKE ? AND read_at IS NULL`, `gv:bao_ph:${id}:khan:%`).map((r) => r.user_id as number);
    assert(chuaDoc().includes(tvv.userId) && !chuaDoc().includes(gvcn.userId), `bật: người nhận có tin, người theo dõi không (N273 c3): ${chuaDoc()}`);
    khan(ql, 'bao_ph', id, false);
    assert(!chuaDoc().length && !tin(`gv:bao_ph:${id}:khan:`).length, 'tắt: gỡ tin khẩn chưa đọc của người nhận lẫn người theo dõi, không gửi tin mới');
    assert(!items(tvv, { chiNhom: NHOM_VIEC_TVV }).find((x) => x.key === `bao-ph:${id}`)?.khan, 'tắt: dòng hết cờ');
    /* người giao (TVV giao cho Admin) bật được; người nhận (Admin) bật được (N167: người phụ trách việc của mình); GĐCN chi nhánh bật được */
    giao(tvv, 'bao_ph', id, admin.userId);
    assert(khan(admin, 'bao_ph', id, true).khan === true && khan(admin, 'bao_ph', id, false).khan === false, 'người được giao bật / tắt được (N167)');
    assert(khan(tvv, 'bao_ph', id, true).khan === true, 'người giao bật được');
    assert(items(admin).find((x) => x.key === `bao-ph:${id}`)?.khan === true, 'dòng giao cho Admin mang cờ');
    assert(khan(gdcn, 'bao_ph', id, false).khan === false, 'GĐCN chi nhánh tắt được');
    assert(JSON.stringify(lanKhan('bao_ph', id).map((l) => l.moi)) === JSON.stringify(['1', '0', '1', '0', '1', '0']), `lịch sử (Head · Admin được giao · người giao / GĐCN): ${JSON.stringify(lanKhan('bao_ph', id))}`);
    assert(gv.xemGiaoViec(ql, 'bao_ph', id).lichSu.some((l: any) => l.truong === 'khan'), 'lịch sử ở khối panel');
    khan(ql, 'bao_ph', id, true);
    gv.donViec('bao_ph', [id]);
    assert(!mot(`SELECT 1 AS c FROM viec_khan WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'id dùng lại: dọn cờ');
  }));

  await checkAsync('KHAN-HS · dòng hồ sơ: `dangO.khan` của tuyến theo cờ Khẩn cấp của việc ở bước đang làm (bật → true, tắt → không)', () => thu(async () => {
    const ty: any = await import('../yThuc/tuyen.ts');
    const sid = moiEm(); const id = baoPhViPham(sid);
    const dang = () => { xoaNho(); return ty.tomTat(ty.tuyenCuaViec(ql, 'bao_ph', id)).dangO; };
    assert(dang()?.viec?.id === id && !dang()?.khan, `chưa khẩn: ${JSON.stringify(dang())}`);
    khan(ql, 'bao_ph', id, true);
    assert(dang()?.khan === true, `bật: ${JSON.stringify(dang())}`);
    khan(ql, 'bao_ph', id, false);
    assert(!dang()?.khan, 'tắt: hết cờ');
  }));

  await checkAsync('KC-1 (N126 ⑨) · Khẩn KHÔNG đổi trạng thái (mo · Hoàn thành) và việc còn ở /my-work mang cờ; Bàn giao môn chưa giao vẫn mang cờ (id khung theo lớp × môn)', () => thu(async () => {
    const sid = moiEm(); const id = baoPhViPham(sid);
    const truoc = gv.xemGiaoViec(ql, 'bao_ph', id);
    khan(ql, 'bao_ph', id, true);
    const sau = gv.xemGiaoViec(ql, 'bao_ph', id);
    assert(sau.mo === truoc.mo && JSON.stringify(sau.hoanThanh) === JSON.stringify(truoc.hoanThanh), `trạng thái đổi: ${JSON.stringify([truoc.hoanThanh, sau.hoanThanh])}`);
    assert(items(tvv, { chiNhom: NHOM_VIEC_TVV }).find((x) => x.key === `bao-ph:${id}`)?.khan === true, 'việc còn ở "Của tôi" người nhận, mang cờ');
    if (!mot(`SELECT 1 AS c FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = 'reading'`, lop))
      conn.prepare(`INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, tao_luc) VALUES (?, 'reading', 'mo', ?)`).run(lop, `${TODAY}T00:00:00Z`);
    const kid = mot(`SELECT id FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = 'reading'`, lop).id as number;
    conn.prepare(`DELETE FROM viec_khan WHERE loai = 'ban_giao_mon' AND ref_id = ?`).run(kid);
    conn.prepare(`INSERT INTO viec_khan (loai, ref_id, boi, luc) VALUES ('ban_giao_mon', ?, ?, ?)`).run(kid, ql.userId, `${TODAY}T00:00:00Z`);
    const dong: any = { key: `ban_giao_mon:${lop}:reading,writing`, khungViec: { loai: 'ban_giao_mon', id: null } };
    gv.ganKhan([dong]);
    assert(dong.khan === true && dong.khungViec.id === kid, `Bàn giao môn: ${JSON.stringify(dong)}`);
  }));

  await checkAsync('KC-1b (N127) · Khẩn việc THEO LUẬT theo khoá dòng: Head bật → dòng mang cờ (0 câu thêm, cùng ganKhan), người giữ một tin, khanDuoc; GV 403; khanCu sai 409; khoá bịa 404; việc giao → 400; tắt → hết cờ + gỡ tin chưa đọc', () => thu(async () => {
    const kd: any = await import('../worklist/khanDong.ts');
    const x = items(ql, { nguoi: 'tat-ca' }).find((y) => !gv.giaoCuaDong(y) && y.ownerId && y.ownerId !== ql.userId);
    assert(!!x, 'có việc theo luật của người khác trong phạm vi Head');
    const dongHead = () => items(ql, { nguoi: 'tat-ca' }).find((y) => y.key === x.key);
    assert(!dongHead()?.khan, 'chưa khẩn');
    const ds = [{ ...x }]; kd.ganKhanDuoc(ql, ds); assert(ds[0].khanDuoc === true, 'Head: khanDuoc');
    const dsGv = [{ ...x }]; kd.ganKhanDuoc(gvbm, dsGv); assert(!dsGv[0].khanDuoc, 'GV: không khanDuoc');
    assert(await ma(() => kd.datKhanDong(gvbm, { khoa: x.key, nhom: x.group, khan: true, khanCu: false })) === 403, 'GV → 403');
    assert(await ma(() => kd.datKhanDong(ql, { khoa: 'score:999999|mt|p1|u1', nhom: 'score', khan: true, khanCu: false })) === 404, 'khoá bịa → 404');
    assert(await ma(() => kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: true, khanCu: true })) === 409, 'khanCu sai → 409');
    const giao = items(ql, { nguoi: 'tat-ca' }).find((y) => gv.giaoCuaDong(y));
    if (giao) assert(await ma(() => kd.datKhanDong(ql, { khoa: giao.key, nhom: giao.group, khan: true, khanCu: false })) === 400, 'việc giao → 400 (đi đường /giao-viec)');
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: true, khanCu: false });
    assert(dongHead()?.khan === true, 'bật: dòng mang cờ');
    const { khoaCoKhan } = await import('../../../shared/domain/index.ts');
    const tin = () => (conn.prepare(`SELECT user_id FROM notifications WHERE dedup_key = ? AND read_at IS NULL`).all(`khan-dong:${khoaCoKhan(x.key)}:${x.ownerId}`) as any[]).map((r) => r.user_id);
    assert(JSON.stringify(tin()) === JSON.stringify([x.ownerId]), `một tin cho người giữ: ${JSON.stringify(tin())}`);
    /* (4) bật lại không gửi lặp: vẫn MỘT tin. */
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: false, khanCu: true });
    assert(!dongHead()?.khan && tin().length === 0, 'tắt: hết cờ, gỡ tin chưa đọc');
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: true, khanCu: false });
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: false, khanCu: true });
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: true, khanCu: false });
    assert(tin().length === 1, `bật / tắt / bật: một tin (${tin().length})`);
    /* (1) cờ cũ không sống lại: việc phát sinh lại với hạn khác (giả: đổi hạn lưu kèm cờ) → dòng KHÔNG khẩn; bật lại ghi đè (khanCu false). */
    conn.prepare('UPDATE viec_khan_dong SET han = ? WHERE khoa = ?').run('2000-01-01', khoaCoKhan(x.key));
    assert(!dongHead()?.khan, 'cờ của việc cũ (hạn khác) không lên dòng');
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: true, khanCu: false });
    assert(dongHead()?.khan === true, 'bật lại trên cờ cũ: ghi đè, dòng khẩn');
    kd.datKhanDong(ql, { khoa: x.key, nhom: x.group, khan: false, khanCu: true });
    /* (2) khoá cờ không đổi khi quá hạn (|q) hay đổi người chấm (|u). */
    assert(khoaCoKhan('score:3|mock|2|2026-09-01|q|u7') === khoaCoKhan('score:3|mock|2|2026-09-01|u9') && khoaCoKhan('score:3|mock|p31|u7|cc') === 'score:3|mock|p31|cc'
      && khoaCoKhan('cause:12') === 'cause:12', 'khoaCoKhan bỏ |q · |u{người}');
  }));

  check('KC-2 (N88, N126 ⑬) · lamThayCua: Nhận thông tin · Trao đổi với PH (cả dòng gộp) · Bổ sung hồ sơ = quyền máy chủ khi lưu — Head chi nhánh / Quản trị true, Head chi nhánh khác / GV false', () => {
    const { lamThayCua } = mwMod;
    const mbCn = (conn.prepare(`SELECT branch_id AS b FROM classes WHERE id = ?`).get(lop) as any).b;
    const dong = (group: string, key: string) => ({ key, group, ownerId: 999999, classId: lop, cn: mbCn, caseId: null, studentId: null, mine: false } as any);
    for (const d of [dong('nhan_tin', 'nhan_tin:1'), dong('bao_ph_yt', 'bao-ph:1'), dong('phoi_hop_tvv', 'bao-ph:2'), dong('bo_sung_ho_so', 'bo-sung-ho-so:1')]) {
      assert(lamThayCua(ql, [d])(d) === true, `Head MB: ${d.group}`);
      assert(lamThayCua(P.admin, [d])(d) === true, `Quản trị: ${d.group}`);
      assert(lamThayCua(P.cpManager, [d])(d) === false, `Head CP: ${d.group}`);
      assert(lamThayCua(gvbm, [d])(d) === false, `GV: ${d.group}`);
    }
  });

  await checkAsync('KHAN-2 · việc giao tay: người giao / Head / người nhận (N167) bật, người ngoài 403; bảng + "Của tôi" + panel mang cờ, khẩn lên đầu; con của việc khẩn chỉ "cha khẩn", không vào lọc Khẩn cấp; xoá việc dọn cờ', () => thu(async () => {
    const cha = mg.createMgmtTask(ql, { title: 'KHAN việc tay', branchId: mbId, assigneeUserId: gvcn.userId, due: addDays(TODAY, 9) });
    const thuong = mg.createMgmtTask(ql, { title: 'KHAN việc thường', branchId: mbId, assigneeUserId: gvcn.userId, due: addDays(TODAY, 1) });
    const con = mg.createMgmtTask(ql, { title: 'KHAN việc con', parentTaskId: cha.id, assigneeUserId: gvbm.userId, due: addDays(TODAY, 3) });
    assert(await ma(() => khan(tvv, 'van_hanh', cha.id, true)) === 403, 'người ngoài bật → 403');
    const d = khan(ql, 'van_hanh', cha.id, true);
    assert(d.khan === true, 'người giao (Head) bật');
    assert(mg.mgmtTaskDetail(ql, cha.id).khan === true && mg.mgmtTaskDetail(ql, cha.id).viewer.canKhan === true, 'panel: cờ + quyền');
    assert(mg.mgmtTaskDetail(gvcn, cha.id).viewer.canKhan === false, 'N273 c15: Khẩn việc tay chỉ người giao / quản lý — người nhận không bật / tắt');
    const rows = mg.listMgmtTasks(ql, {}).rows;
    const i = rows.findIndex((r: any) => r.id === cha.id), j = rows.findIndex((r: any) => r.id === thuong.id);
    assert(rows[i].khan === true && i < j, `bảng: khẩn lên trước việc hạn sớm hơn (${i} < ${j})`);
    const viecGvcn = items(gvcn);
    const a = viecGvcn.find((x) => x.key === `mgmt:${cha.id}`), b = viecGvcn.find((x) => x.key === `mgmt:${thuong.id}`);
    assert(a?.khan === true && !b?.khan, '"Của tôi": cờ trên đúng việc');
    const c = items(gvbm).find((x) => x.key === `mgmt:${con.id}`);
    assert(c && !c.khan && c.chaKhan === true, `con: chỉ "cha khẩn": ${JSON.stringify({ khan: c?.khan, chaKhan: c?.chaKhan })}`);
    assert(dk.khopLocNhanh(a, 'khan', TODAY) && !dk.khopLocNhanh(c, 'khan', TODAY) && !dk.khopLocNhanh(b, 'khan', TODAY), 'lọc Khẩn cấp: chỉ việc khẩn');
    const muc = dk.chiaMucTab([b, a], false, TODAY).flatMap((m: any) => m.items.map((x: any) => x.key));
    assert(muc.indexOf(a.key) < muc.indexOf(b.key), `sắp: khẩn trước việc hạn sớm hơn: ${muc}`);
    assert(tin(`gv:van_hanh:${cha.id}:khan:`).includes(gvcn.userId), 'người nhận có tin khi bật');
    /* Rà #2373: cờ chỉ tính việc CÒN MỞ — việc đã khép giữ dòng viec_khan nhưng bảng / panel không khẩn, con không "việc chính khẩn". */
    mg.updateMgmtTask(gvcn, cha.id, { progress: 'done' });
    assert(mot(`SELECT 1 AS c FROM viec_khan WHERE loai = 'van_hanh' AND ref_id = ?`, cha.id), 'việc đã khép giữ dòng cờ');
    assert(!mg.listMgmtTasks(ql, {}).rows.find((r: any) => r.id === cha.id).khan && !mg.mgmtTaskDetail(ql, cha.id).khan, 'việc đã khép: không khẩn ở bảng / panel');
    assert(!items(gvbm).find((x) => x.key === `mgmt:${con.id}`)?.chaKhan, 'việc chính đã khép: con không còn "việc chính khẩn"');
    khan(ql, 'van_hanh', thuong.id, true);
    mg.xoaViec(ql, thuong.id);
    assert(!mot(`SELECT 1 AS c FROM viec_khan WHERE loai = 'van_hanh' AND ref_id = ?`, thuong.id), 'xoá việc: dọn cờ');
  }));
}
