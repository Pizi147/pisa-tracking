/**
 * N287 (chủ SP 20/12): giao việc / thêm người theo dõi cho BẤT KÌ AI (không xét chi nhánh, vai); người phụ trách việc con tự theo dõi việc chính; lọc "Đã giao".
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN287Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN287 · giao việc, theo dõi: bất kì ai · việc đã giao');
  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const ma = async (fn: () => unknown): Promise<number> => { try { await fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const intake: any = await import('../classes/intake.ts'); const { moViecTheoKhoa } = await import('../worklist/moViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const vh: any = await import('../worklist/mgmttasks.ts');
  const tn: any = await import('../platform/timNguoi.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const ac: any = await import('../yThuc/access.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const { giaoCuaDong, mondayOfDate, tuanChonDuoc } = await import('../../../shared/domain/index.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const ql = P.mbManager; const gvcn = P.coreTeacher; const lop = classId('MB FT 101');
  const MB = mot('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const CP = mot("SELECT id FROM branches WHERE code = 'CP'").id as number;
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n287.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n287-${ten}`, fullName: `NHDN ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant', 'MB');
  const xaGv = taiKhoan('xagv', 'teacher', 'CP'); const xaBpxl = taiKhoan('xabpxl', 'scheduler', 'CP'); const xaTvv = taiKhoan('xatvv', 'consultant', 'CP');
  const em = (): number => {
    const ten = `NHDN HV ${++so}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n287-${so}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const ghiVp = (sid: number): number => viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
  const baoPh = (sid: number, vid = ghiVp(sid)): number => {
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    return mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;
  };
  const BANG: Record<string, string> = { bao_ph: 'viec_bao_ph', phoi_hop: 'sos_coordination_actions', tra_lai: 'vi_pham_tra_lai', bo_sung_ho_so: 'viec_bo_sung_ho_so', chot_lo_trinh: 'viec_chot_lo_trinh' };
  const giao = (p: any, loai: string, id: number, uid: number | null) => gv.doiPhuTrach(p, loai, id, { userId: uid, phuTrachCu: mot(`SELECT phu_trach_id AS x FROM ${BANG[loai]} WHERE id = ?`, id)?.x ?? null });
  const coTheoDoi = (loai: string, id: number, uid: number) => !!mot('SELECT 1 AS x FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?', loai, id, uid);
  const dong = (p: any, loai: string, id: number) => { xoaNho(); const g = gv.viecTheoDoi(p).nhom.find((x: any) => x.loai === loai); return [...(g?.mo ?? []), ...(g?.vuaXong ?? [])].find((x: any) => x.refId === id); };

  await checkAsync('N287-1 · giao Trao đổi với PH cho GV chi nhánh khác: nhận, thấy ở Công việc, ghi kết quả được', () => thu(() => {
    const id = baoPh(em());
    const k = giao(tvv, 'bao_ph', id, xaGv.userId);
    assert(k.phuTrach[0].id === xaGv.userId, JSON.stringify(k.phuTrach));
    assert(coTheoDoi('bao_ph', id, tvv.userId), 'người giao tự vào theo dõi');
    xoaNho();
    assert(myWork(xaGv).items.some((x: any) => x.key === `bao-ph:${id}`), 'người nhận thấy ở Công việc');
    bp.ghiKetQuaBaoPh(xaGv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH hứa nhắc HV' });
    assert(mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'ghi xong');
  }));
  await checkAsync('N287-2 · thêm theo dõi người chi nhánh khác, mọi vai (kể cả BPXL): thấy ở Đang theo dõi, không ghi được', () => thu(async () => {
    const id = baoPh(em());
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaBpxl.userId, xaTvv.userId] });
    assert(coTheoDoi('bao_ph', id, xaBpxl.userId) && coTheoDoi('bao_ph', id, xaTvv.userId), 'đã thêm');
    gv.xemGiaoViec(xaTvv, 'bao_ph', id);
    assert(await ma(() => bp.ghiKetQuaBaoPh(xaTvv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Không được ghi' })) === 403, 'theo dõi chỉ xem');
    assert(dong(xaBpxl, 'bao_ph', id) && dong(xaTvv, 'bao_ph', id), 'thấy ở Đang theo dõi');
  }));
  await checkAsync('N287-3 · tài khoản khoá → 400; người được giao bị khoá → việc về người theo luật', () => thu(async () => {
    const id = baoPh(em());
    giao(tvv, 'bao_ph', id, xaGv.userId);
    conn.prepare("UPDATE users SET status = 'locked' WHERE id IN (?, ?)").run(xaGv.userId, xaTvv.userId);
    assert(await ma(() => gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaTvv.userId] })) === 400, 'tài khoản khoá');
    gv.donGiaoHetHieuLuc({ userId: xaGv.userId }, P.admin.userId);
    assert(mot('SELECT phu_trach_id AS x FROM viec_bao_ph WHERE id = ?', id).x === null, 'về theo luật');
  }));
  await checkAsync('N287-4 · theo dõi THEO VAI mà không có vai ở chi nhánh: không thấy như cũ; thêm tay: thấy', () => thu(() => {
    const id = baoPh(em());
    conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tvv', NULL, ?)").run(id, xaTvv.userId, new Date().toISOString());
    assert(!dong(xaTvv, 'bao_ph', id), 'nguồn theo vai: xét chi nhánh');
    conn.prepare("UPDATE viec_theo_doi SET nguon = 'tay' WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?").run(id, xaTvv.userId);
    assert(dong(xaTvv, 'bao_ph', id), 'thêm tay: thấy');
  }));
  await checkAsync('N287-15 · HV đổi lớp: cùng chi nhánh → người chọn tay giữ việc; sang chi nhánh người đó không có vai → về người theo luật', () => thu(() => {
    const sid = em(); const id = baoPh(sid);
    giao(tvv, 'bao_ph', id, xaGv.userId);   // GV chỉ có vai CP, HV ở MB
    const pt = () => mot('SELECT phu_trach_id AS x FROM viec_bao_ph WHERE id = ?', id).x;
    gv.sauDoiChiNhanhEm([sid], ql.userId, []);
    assert(pt() === xaGv.userId, 'đổi lớp cùng chi nhánh: giữ việc');
    gv.sauDoiChiNhanhEm([sid], ql.userId, [sid]);
    assert(pt() === null, 'đổi chi nhánh: về người theo luật');
  }));
  await checkAsync('N287-16 · "Vi phạm bị trả lại" giao cho người chi nhánh khác: sửa được đúng vi phạm đó; người trả đã rời chi nhánh vẫn không hoàn tác được', () => thu(async () => {
    const sid = em(); baoPh(sid);
    const vp = mot('SELECT id FROM violations WHERE student_id = ? ORDER BY id LIMIT 1', sid).id as number;
    const khac = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Đi muộn', occurredOn: addDays(TODAY, -2) }).violation.id as number;
    const id = tl.traLai(tvv, { violationId: vp, lyDo: 'Ghi rõ HV nói chuyện lúc nào trong giờ' }).id as number;
    giao(P.w1Teacher, 'tra_lai', id, xaGv.userId);
    const v = (x: number) => mot('SELECT id, student_id, reported_by FROM violations WHERE id = ?', x);
    assert(ac.canEditViolation(xaGv, v(vp)), 'người được giao sửa được vi phạm bị trả lại');
    assert(!ac.canEditViolation(xaGv, v(khac)), 'vi phạm khác của cùng HV: không');
    const tep = (x: number, k: 'requireView' | 'requireEdit') => ma(() => ac.violationOwner(x)[k](xaGv));
    assert(await tep(vp, 'requireView') === 200 && await tep(vp, 'requireEdit') === 200, 'đính kèm được bằng chứng của vi phạm đang sửa');
    assert(await tep(khac, 'requireView') === 403 && await tep(khac, 'requireEdit') === 403, 'tệp của vi phạm khác: không');
    conn.prepare('UPDATE user_roles SET branch_id = ? WHERE user_id = ?').run(CP, tvv.userId);
    xoaNho();
    assert(await ma(() => tl.hoanTacTraLai(loadPrincipal(tvv.userId), id)) === 403, 'người trả đã rời chi nhánh (AU-2111 R1)');
  }));
  await checkAsync('N287-28 · việc Vi phạm giao cho người không xem được HV: mở được panel có nút làm, xử lý xong vẫn mở; không thấy Tình hình / SOS; thôi giao thì hết', () => thu(async () => {
    const sid = em(), khac = em();
    const ghi = (x: number) => viol.recordViolation(P.w1Teacher, { studentId: x, category: 'conduct', ten: 'Nói chuyện riêng', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    const vp = ghi(sid); ghi(khac);
    const { tuyenCuaEm } = await import('../yThuc/tuyen.ts');
    const doc = (x: number) => ma(() => xu.yThucHocVien(xaTvv, x));
    const tep = (x: number) => ma(() => ac.violationOwner(x).requireView(xaTvv));
    assert(await doc(sid) === 403, 'tiền đề: chưa giao thì không đọc');
    gv.doiPhuTrach(gvcn, 'xu_ly', sid, { userId: xaTvv.userId, phuTrachCu: null }); xoaNho();
    const v = xu.yThucHocVien(xaTvv, sid, { phamVi: 'tat-ca' });
    assert(v.canManage && v.viPham.some((x: any) => x.id === vp) && v.phamVi === 'chuoi' && v.tinhHinh.length === 0, 'panel: có nút, chỉ đợt này, không Tình hình');
    assert(!v.coTheKhai && !v.qlApThang && !v.moHopDuyet, 'không có quyền khai bậc / duyệt');
    assert(tuyenCuaEm(xaTvv, sid).chuoiTuyen.every((t: any) => t.loai === 'vi_pham'), 'chỉ tuyến Vi phạm');
    assert(await tep(vp) === 200 && await ma(() => xu.tepViPham(xaTvv, sid, [vp])) === 200, 'xem được tệp bằng chứng');
    assert(await doc(khac) === 403, 'HV khác: không');
    /* PR-D: bảng "Vi phạm đang chờ" + số tab Tình hình của lớp, "Việc cần làm" của HV không mở thêm cho người được giao một việc. */
    const { bangYThucLop } = await import('../yThuc/board.ts'); const { coordinationOfStudent } = await import('../yThuc/phoiHop.ts');
    const lopCua = mot(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c;
    assert(await ma(() => bangYThucLop(xaTvv, lopCua)) === 403 && await ma(() => coordinationOfStudent(xaTvv, sid)) === 403, 'bảng Ý thức của lớp, Phối hợp SOS của HV: không');
    assert(v.dongThoiGian.every((x: any) => x.studentId === sid) && v.dongThoiGian.some((x: any) => x.loai === 'vi-pham' && x.id === vp), 'dòng thời gian: chỉ HV này, đủ vi phạm được giao');
    const han = (p: any, x: number) => (myWork(p).items as any[]).find((y) => y.key === `yt_xu_ly:${x}`)?.due;
    assert(han(xaTvv, sid) && han(xaTvv, sid) === han(gvcn, khac), `dòng có hạn như dòng theo luật: ${han(xaTvv, sid)} / ${han(gvcn, khac)}`);
    gv.doiPhuTrach(gvcn, 'xu_ly', sid, { userId: null, phuTrachCu: xaTvv.userId }); xoaNho();
    assert(await doc(sid) === 403 && await tep(vp) === 403, 'thôi giao: hết quyền đọc');
    gv.doiPhuTrach(gvcn, 'xu_ly', sid, { userId: xaTvv.userId, phuTrachCu: null }); xoaNho();
    xu.xacNhanXuLy(xaTvv, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' }); xoaNho();
    assert(await doc(sid) === 200, 'vừa lưu xong: panel vẫn mở');
    const lui = (b: string, c: string, x: number) => { conn.prepare(`UPDATE ${b} SET ${c} = ? WHERE student_id = ?`).run(new Date(Date.now() - 8 * 86_400_000).toISOString(), x); xoaNho(); };
    lui('discipline_measures', 'created_at', sid);
    assert(await doc(sid) === 403 && await tep(vp) === 403, 'xong quá 7 ngày: hết quyền xem');
    const s2 = em(); ghi(s2); gv.doiPhuTrach(gvcn, 'xu_ly', s2, { userId: xaTvv.userId, phuTrachCu: null }); xoaNho();
    xu.chiGhiNhan(xaTvv, s2); xoaNho();
    assert(await doc(s2) === 200, 'vừa Chỉ ghi nhận: panel vẫn mở');
    assert(await ma(() => xu.hoanTacGhiNhan(xaTvv, s2)) === 200, 'Hoàn tác Chỉ ghi nhận'); xoaNho();
    assert(xu.yThucHocVien(xaTvv, s2).canManage && gv.docViec('xu_ly', s2).pt === xaTvv.userId, 'Hoàn tác xong: vẫn là việc của mình');
    xu.chiGhiNhan(xaTvv, s2); lui('violations', 'ghi_nhan_luc', s2);
    assert(await doc(s2) === 403, 'ghi nhận quá 7 ngày: hết quyền xem');
  }));
  await checkAsync('N287-40 · việc xong rồi đổi người: người được CHỌN TAY vẫn mở lại được dù khác chi nhánh; người mặc định theo luật đã rời chi nhánh thì không', () => thu(async () => {
    const roiMb = taiKhoan('tvvroi', 'consultant', 'MB');
    for (const tay of [true, false]) {
      const sid = em(); if (!tay) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(roiMb.userId, sid);
      const id = baoPh(sid); const uid = (tay ? xaGv : roiMb).userId as number;
      if (tay) giao(P.admin, 'bao_ph', id, uid);
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?").run(id);
      conn.prepare('INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, ?)').run(`bao-ph:${id}`, uid, TODAY, MB);
      giao(P.admin, 'bao_ph', id, xaBpxl.userId); xoaNho();
      if (!tay) { accounts.setRoles(P.admin, uid, [{ role: 'consultant', branches: ['CP'] }]); xoaNho(); }
      const kq = await ma(() => bp.moLaiBaoPh(loadPrincipal(uid), id, { traVe: false }));
      assert(kq === (tay ? 200 : 403), `${tay ? 'chọn tay' : 'mặc định'}: ${kq}`);
    }
  }));
  await checkAsync('N287-5 · việc tay MB giao cho người chỉ có vai ở CP: tạo được, chi nhánh việc = của người giao, người nhận thấy', () => thu(() => {
    const v = vh.createMgmtTask(ql, { title: 'NHDN chuẩn bị phòng', assigneeUserId: xaGv.userId, due: addDays(TODAY, 3), theoDoiIds: [xaBpxl.userId] });
    const r = mot('SELECT branch_id, assignee_user_id FROM tasks WHERE id = ?', v.id);
    assert(r.branch_id === MB && r.assignee_user_id === xaGv.userId, JSON.stringify(r));
    assert(coTheoDoi('van_hanh', v.id, ql.userId) && coTheoDoi('van_hanh', v.id, xaBpxl.userId), 'người giao + người thêm tay theo dõi');
    assert(vh.coQuyenTheoViec(xaGv, v.id), 'người nhận mở được');
    xoaNho();
    assert(myWork(xaGv).items.some((x: any) => String(x.key).endsWith(`:${v.id}`)), 'người nhận thấy ở Công việc');
  }));
  await checkAsync('N287-6 · đổi chi nhánh việc tay không gỡ người phụ trách; người mở việc gốc vẫn phải có vai ở chi nhánh việc', () => thu(async () => {
    const v = vh.createMgmtTask(P.admin, { title: 'NHDN đổi chi nhánh', branchId: MB, assigneeUserId: tvv.userId, due: addDays(TODAY, 3) });
    vh.editMgmtTask(P.admin, v.id, { branchId: CP });
    assert(mot('SELECT assignee_user_id AS x FROM tasks WHERE id = ?', v.id).x === tvv.userId, 'giữ người phụ trách');
    assert(await ma(() => vh.createMgmtTask(xaGv, { title: 'NHDN chi nhánh lạ', branchId: MB, assigneeUserId: xaGv.userId, due: addDays(TODAY, 3) })) === 403, 'N226: không mở việc gốc ở chi nhánh mình không có vai');
  }));
  /* Mỗi loại việc có khối giao → id một việc đang mở. Loại tính lúc đọc lấy từ "Tất cả" của Quản trị. */
  const viecMo = (loai: string): number | undefined => {
    const lucNay = new Date().toISOString();
    const phoiHop = (sid: number, kind: string) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at)
        SELECT a.id, ?, ?, 1, 'pending', ? FROM assessment_attempts a WHERE a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND a.student_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = ?) AND NOT ${LUOT_SAU_THI_SQL('a')} LIMIT 1`).run(sid, kind, lucNay, kind).lastInsertRowid);
    switch (loai) {
      case 'bao_ph': return baoPh(em());
      case 'phoi_hop': return phoiHop(em(), 'gvcn_meeting');
      case 'meeting': {
        const aid = phoiHop(em(), 'cx_meeting_student');
        ph.confirmCoordination(gvcn, aid, { performedOn: TODAY, note: 'Cần họp CX với HV' });
        return mot("SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'", aid).id;
      }
      case 'meeting_vi_pham': {   // N282: họp của lần xử lý vi phạm (Report 4 + Meeting) — không có dòng phối hợp
        const sid = em(); const vid = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
        xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho();
        const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn họp phụ huynh' });
        return mot("SELECT id FROM meeting_phan WHERE xu_ly_id = ? AND phan = 'xep_lich'", m.id).id;
      }
      case 'tinh_hinh': return th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [em()], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
      case 'tra_lai': {
        const sid = em(); baoPh(sid);
        return tl.traLai(tvv, { violationId: mot('SELECT id FROM violations WHERE student_id = ?', sid).id, lyDo: 'Ghi rõ HV nói chuyện lúc nào trong giờ' }).id;
      }
      case 'da_thuc_hien': {   // N278 ②: không sinh mới; chỉ còn dòng cũ chưa migrate
        const mid = mot('SELECT measure_id AS id FROM viec_bao_ph WHERE id = ?', baoPh(em())).id as number;
        conn.prepare("UPDATE discipline_measures SET status = 'da_duyet', performed_on = NULL, performed_by = NULL WHERE id = ?").run(mid);
        return mid;
      }
      case 'bo_sung_ho_so': { const sid = em(); conn.prepare('UPDATE students SET dob = NULL WHERE id = ?').run(sid); return sid; }
      case 'ban_giao_gv': {
        em();   // N273 c12: lớp phải còn HV
        const bg = Number(conn.prepare(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?, ?, ?, ?, ?, 'mo', ?, ?)`)
          .run(lop, gvcn.userId, gvcn.userId, TODAY, addDays(TODAY, 7), lucNay, ql.userId).lastInsertRowid);
        const doi = Number(conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_ban_giao, tao_boi, tao_luc) VALUES (?, 'listening', ?, ?, ?, 'da_ap', 1, ?, ?)`)
          .run(lop, gvcn.userId, P.w1Teacher.userId, TODAY, ql.userId, lucNay).lastInsertRowid);
        conn.prepare(`INSERT INTO ban_giao_gv_mon (ban_giao_id, mon, nguoi_moi, doi_id, trang_thai) VALUES (?, 'listening', ?, ?, 'mo')`).run(bg, P.w1Teacher.userId, doi);
        return bg;
      }
      case 'thi_that': case 'buoc_tiep': {   // ngày thi thật đã qua; có kết quả (không thi) → Chọn bước tiếp
        const cy = mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", em()).id as number; const thi = addDays(TODAY, -3);
        conn.prepare('UPDATE learning_cycles SET exam_date = ?, exam_month = ?, exam_period_id = ? WHERE id = ?').run(thi, thi.slice(0, 7), week.ensurePeriod(mondayOfDate(thi)).id, cy);
        xoaNho();
        if (loai === 'buoc_tiep') { thiThat.datKetQuaThiThat(P.admin, cy, { khongThi: true }); xoaNho(); }
        return cy;
      }
      case 'ban_giao_mon': {   // HV có lệnh chuyển lớp, lớp nguồn có GV môn Nghe
        const bat = mondayOfDate(addDays(TODAY, -49));
        const tao = (code: string, kind: string) => intake.createClass(P.admin, { code, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
        const nguon = tao('MB-N287-A', 'FOU'); const dich = tao('MB-N287-B', 'BE'); const sid = em();
        conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, '2026-01-01', 'active', ?)`).run(P.w1Teacher.userId, nguon, lucNay);
        conn.prepare("UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'").run(nguon, sid);
        conn.prepare("UPDATE learning_cycles SET programme_code = 'FOU', route = NULL WHERE student_id = ? AND status = 'active'").run(sid);
        xoaNho();
        const r = lenh.raLenh(ql, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: dich, tuan: tuanChonDuoc(TODAY)[0] }] });
        assert(r.ok.length === 1, JSON.stringify(r.failed));
        xoaNho();
        return gv.moBanGiaoMon(P.w1Teacher, { lopId: nguon, mon: 'listening' }).id;
      }
      case 'xep_lich_mt':   // PA theo quy chế đang chạy, chưa có lịch MT kế
        conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, moc_quy_che, created_at)
            SELECT sc.id, 'self_study', 'Tự học đến MT sau', 'started', 1, 'until_next_mt', ? FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
             WHERE sc.status != 'done' AND COALESCE(a.kind, 'mock') = 'mock'`).run(lucNay);
      /* falls through */
      default: {   // MB: người nhận (chỉ có vai CP) phải ở NGOÀI chi nhánh của việc
        xoaNho();
        const ds = myWork(P.admin, { nguoi: 'tat-ca', branchId: MB }).items as any[];
        return ds.map((x) => giaoCuaDong(x)).find((x) => x?.[0] === loai)?.[1] ?? undefined;
      }
    }
  };
  await checkAsync('N287-7 · "@" người chi nhánh khác trong bình luận → vào theo dõi, đọc được việc; người liên quan đứng đầu danh sách gợi ý', () => thu(() => {
    const id = baoPh(em());
    const ds = bl.nguoiNhac(gvcn, 'bao_ph', id).map((x: any) => x.id);
    const lq = new Set(gv.docViecBinhLuan(null, 'bao_ph', id).them().filter((u: number) => u !== gvcn.userId));
    assert(lq.has(tvv.userId) && ds.slice(0, lq.size).every((u: number) => lq.has(u)) && ds.includes(xaTvv.userId), `người liên quan đứng trước người ngoài việc: ${ds.slice(0, 8).join()} | ${[...lq].join()}`);
    bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'Nhờ bạn xem giúp', nhac: [xaTvv.userId] });
    assert(coTheoDoi('bao_ph', id, xaTvv.userId), 'được nhắc → theo dõi');
    gv.xemGiaoViec(xaTvv, 'bao_ph', id);
    assert(dong(xaTvv, 'bao_ph', id), 'thấy ở Đang theo dõi');
  }));
  await checkAsync('N287-8 · việc khung giao cho người chi nhánh khác: người nhận mở được, người giao còn thấy ở Đang theo dõi', () => thu(() => {
    const id = viecMo('bo_sung_ho_so')!; xoaNho();
    gv.doiPhuTrach(tvv, 'bo_sung_ho_so', id, { userId: xaGv.userId, phuTrachCu: null });
    xoaNho();
    gv.xemGiaoViec(xaGv, 'bo_sung_ho_so', id);
    assert(dong(tvv, 'bo_sung_ho_so', id), 'người giao thấy');
    gv.themTheoDoi(P.admin, 'bo_sung_ho_so', id, { userIds: [xaTvv.userId] });
    assert(dong(xaTvv, 'bo_sung_ho_so', id), 'người chi nhánh khác được thêm theo dõi: thấy');
  }));
  await checkAsync('N287-14 · Head tutor: được giao việc tay → thấy ở Công việc; menu Tutor · Công việc, trang đầu vẫn Tutor; không có quyền khu Công việc', () => thu(async () => {
    const ht = taiKhoan('headtutor', 'head_tutor', 'MB');
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc của Head tutor', assigneeUserId: ht.userId, due: addDays(TODAY, 3) });
    xoaNho();
    const { NHOM_VIEC_TVV } = await import('../worklist/mywork.ts') as any;
    assert(myWork(ht, { chiNhom: NHOM_VIEC_TVV }).items.some((x: any) => String(x.key).endsWith(`:${v.id}`)), 'thấy việc');
    const { can } = await import('../permissions.ts');
    assert(!can(ht, 'work.view', { anyScope: true }), 'không cấp work.view');
    const { navOf } = await import('../platform/nav.ts');
    const { khuVucHienThi } = await import('../../../shared/domain/dieuHuong.ts');
    const nav = navOf(ht);
    assert(khuVucHienThi(nav as any).map((k) => k.key).join() === 'tutor,cong-viec' && !nav.overview, khuVucHienThi(nav as any).map((k) => k.key).join());
  }));
  await checkAsync('N287-9 · giao việc con tay → người nhận theo dõi việc chính; đổi người + Hoàn tác gỡ theo', () => thu(() => {
    const cha = vh.createMgmtTask(ql, { title: 'NHDN việc chính', due: addDays(TODAY, 5), assigneeUserId: ql.userId });
    const con = vh.createMgmtTask(ql, { title: 'NHDN việc con', due: addDays(TODAY, 4), parentTaskId: cha.id, assigneeUserId: xaGv.userId });
    assert(coTheoDoi('van_hanh', cha.id, xaGv.userId), 'tạo việc con: theo dõi việc chính');
    vh.editMgmtTask(ql, con.id, { assigneeUserId: xaTvv.userId });
    assert(coTheoDoi('van_hanh', cha.id, xaTvv.userId), 'đổi người: người mới theo dõi việc chính');
    vh.editMgmtTask(ql, con.id, { hoanTacGiao: true });
    assert(!coTheoDoi('van_hanh', cha.id, xaTvv.userId) && coTheoDoi('van_hanh', cha.id, xaGv.userId), 'Hoàn tác: gỡ người mới, giữ người cũ');
    vh.createMgmtTask(ql, { title: 'NHDN việc con tự làm', due: addDays(TODAY, 4), parentTaskId: cha.id, assigneeUserId: ql.userId });
    assert(mot("SELECT COUNT(*) AS n FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?", cha.id, ql.userId).n === 0, 'người đang phụ trách việc chính: không thêm dòng theo dõi');
  }));
  await checkAsync('N287-10 · giao bước của SOS → người nhận theo dõi việc chính SOS; Hoàn tác gỡ', () => thu(() => {
    const id = viecMo('phoi_hop')!; const luot = mot('SELECT attempt_id AS x FROM sos_coordination_actions WHERE id = ?', id).x as number;
    giao(P.admin, 'phoi_hop', id, xaGv.userId);
    assert(coTheoDoi('sos', luot, xaGv.userId), 'theo dõi việc chính SOS');
    gv.hoanTacGiao(P.admin, 'phoi_hop', id);
    assert(!coTheoDoi('sos', luot, xaGv.userId), 'Hoàn tác gỡ theo');
  }));
  await checkAsync('N287-11 · ô chọn người: cả trường; liên quan → cùng chi nhánh → chi nhánh khác; người khoá không hiện', () => thu(() => {
    const goi = (q: string, them: object = {}) => tn.timNguoi(gvcn, { q, moiVai: true, chiNhanh: MB, ...them }) as any[];
    const ds = goi('NHDN');
    assert([tvv, xaGv, xaBpxl, xaTvv].every((x) => ds.some((r) => r.id === x.userId)), `thiếu người: ${ds.map((r) => r.name).join(', ')}`);
    assert(ds[0].cungCn && ds.findIndex((r) => r.id === tvv.userId) < ds.findIndex((r) => r.id === xaBpxl.userId), 'cùng chi nhánh đứng trước');
    assert(goi('NHDN', { uuTien: [xaBpxl.userId] })[0].id === xaBpxl.userId, 'người liên quan lên đầu');
    assert(ds.find((r) => r.id === xaGv.userId).branches.join() === 'CP', 'ghi đúng chi nhánh của người đó');
    assert(Object.keys(ds[0]).every((k) => ['id', 'name', 'role', 'branches', 'toanHt', 'cungLop', 'monDay', 'cungCn', 'lopMa', 'cnMa'].includes(k)), `không lộ trường khác: ${Object.keys(ds[0])}`);
    conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(xaGv.userId);
    assert(!goi('NHDN').some((r) => r.id === xaGv.userId), 'người khoá không hiện');
  }));
  await checkAsync('N287-12 · cờ toiGiao: chỉ người giao có; việc có khối giao và việc tay', () => thu(() => {
    const id = baoPh(em());
    giao(tvv, 'bao_ph', id, xaGv.userId);
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaBpxl.userId] });
    assert(dong(tvv, 'bao_ph', id).toiGiao === true, 'người giao: có cờ');
    assert(!dong(xaBpxl, 'bao_ph', id).toiGiao, 'người theo dõi khác: không cờ');
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc giao', assigneeUserId: xaGv.userId, due: addDays(TODAY, 2) });
    assert(dong(ql, 'van_hanh', v.id).toiGiao === true, 'việc tay: người tạo có cờ');
  }));
  await checkAsync('N287-13 · giao Chốt lộ trình cho GV chi nhánh khác: nhận được việc, không được quyền chốt', () => thu(async () => {
    const { coTheChotLoTrinh } = await import('../classes/quyenChuyenLop.ts');
    const id = viecMo('chot_lo_trinh')!;   // khoá việc = id lớp
    gv.doiPhuTrach(P.admin, 'chot_lo_trinh', id, { userId: xaGv.userId, phuTrachCu: null });   // dòng việc chỉ ghi khi giao lần đầu
    xoaNho();
    gv.xemGiaoViec(xaGv, 'chot_lo_trinh', id);
    assert(!coTheChotLoTrinh(loadPrincipal(xaGv.userId), id), 'giao việc không cấp quyền chốt');
    /* N295 ⑯ (Đợt 3): người được giao đọc được trang Chốt lộ trình của đúng lớp — không nút chốt, có tên Head sẽ chốt. */
    const { transitionPlan } = await import('../classes/transition.ts');
    const tp = transitionPlan(loadPrincipal(xaGv.userId), id);
    assert(tp.coTheRaLenh === false && typeof tp.nguoiChot === 'string' && tp.nguoiChot.length > 0, `nguoiChot: ${tp.nguoiChot}`);
  }));
  await checkAsync('Dot3-6 · Chốt lộ trình giao cho người không chốt được: Head nhận MỘT tin; giao lại cho Head / Hoàn tác gỡ tin chưa đọc; người không liên quan vẫn 403', () => thu(async () => {
    const { transitionPlan } = await import('../classes/transition.ts');
    const { headCua } = await import('../worklist/nguoiNhan.ts');
    const id = viecMo('chot_lo_trinh')!;
    const head = headCua(mot('SELECT branch_id AS b FROM classes WHERE id = ?', id).b)!;
    const tin = () => (conn.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ? AND read_at IS NULL").get(head, `chot-ho:${id}`) as any).n as number;
    const bt = taiKhoan('dot3cl', 'teacher', 'CP');
    assert(await ma(() => transitionPlan(loadPrincipal(bt.userId), id)) === 403, 'chưa được giao: 403');
    gv.doiPhuTrach(P.admin, 'chot_lo_trinh', id, { userId: xaGv.userId, phuTrachCu: null }); xoaNho();
    assert(tin() === 1, `Head nhận một tin: ${tin()}`);
    gv.doiPhuTrach(P.admin, 'chot_lo_trinh', id, { userId: bt.userId, phuTrachCu: xaGv.userId }); xoaNho();
    assert(tin() === 1, 'giao tiếp cho người khác không chốt được: vẫn một tin');
    gv.hoanTacGiao(P.admin, 'chot_lo_trinh', id); xoaNho();
    assert(tin() === 1, 'Hoàn tác về người không chốt được: còn tin');
    gv.doiPhuTrach(P.admin, 'chot_lo_trinh', id, { userId: head, phuTrachCu: xaGv.userId }); xoaNho();
    assert(tin() === 0, 'giao cho Head: gỡ tin chưa đọc');
    gv.hoanTacGiao(P.admin, 'chot_lo_trinh', id); xoaNho();
    assert(tin() === 1, 'Hoàn tác về người không chốt được: tin trở lại');
    assert(await ma(() => transitionPlan(loadPrincipal(bt.userId), id)) === 403, 'người giao trước (đã mất việc): 403');
  }));
  await checkAsync('N287-36 · Bổ sung hồ sơ giao cho người chi nhánh khác: đọc đúng ô còn thiếu (không kèm hồ sơ), điền được, Hoàn tác được; người sửa được HV dùng hồ sơ đầy đủ', () => thu(async () => {
    const st: any = await import('../students/students.ts'); const cy: any = await import('../fasttrack/cycles.ts');
    const id = viecMo('bo_sung_ho_so')!; conn.prepare('UPDATE students SET email = NULL WHERE id = ?').run(id);
    conn.prepare("UPDATE learning_cycles SET target_score = NULL, khong_cam_ket = 0, start_period_id = NULL WHERE student_id = ? AND status = 'active'").run(id);
    const ft = mot("SELECT c.is_fast_track AS ft FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1", id).ft;
    const doc = (p: any) => { xoaNho(); return st.hoSoChiThieu(p, id); };
    assert(doc(ql) === null, 'Head sửa được HV → hồ sơ đầy đủ');
    assert(doc(xaGv).viewer.chiO.length === 0 && doc(xaGv).cycle === null, 'chưa được giao: không ô nào');
    giao(tvv, 'bo_sung_ho_so', id, xaGv.userId);
    const d = doc(xaGv);
    assert(d.viewer.chiO.join() === ['ngay-sinh', 'email', 'tuan', ...(ft ? ['target'] : [])].join(), `ô: ${d.viewer.chiO}`);
    assert(!('phone' in d) && !('lienHe' in d) && !('attempts' in d), 'không kèm gì khác của hồ sơ');
    st.updateStudent(xaGv, id, { dob: '2010-05-04' });
    assert(doc(xaGv).dob === '2010-05-04' && doc(xaGv).viewer.chiO.includes('ngay-sinh'), 'ô vừa điền còn sửa được');
    st.updateStudent(xaGv, id, { dob: '' }); assert(!mot('SELECT dob FROM students WHERE id = ?', id).dob, 'Hoàn tác');
    st.updateStudent(xaGv, id, { dob: '2010-05-04', email: 'nhdn.thieu@example.test' });
    if (ft) cy.updateCycle(xaGv, d.cycle.id, { targetScore: 6.5, lyDo: 'Bổ sung hồ sơ' });
    xoaNho(); const { dao } = cy.updateCycleCoHoanTac(xaGv, d.cycle.id, { startWeek: TODAY });   // ô cuối: việc tự xong
    xoaNho(); gv.xemGiaoViec(xaGv, 'bo_sung_ho_so', id);
    assert(await ma(() => st.updateStudent(xaGv, id, { fullName: 'Tên khác' })) === 403, 'ô khác: 403');
    /* Việc tự xong ở ô cuối: vẫn Hoàn tác được từng ô. */
    const khungConMo = (l: string, i: number) => { xoaNho(); return gv.docViec(l, i).mo as boolean; };
    assert(!khungConMo('bo_sung_ho_so', id), 'tiền đề: hết ô thiếu');
    assert(doc(xaGv).viewer.chiO.length >= 3, `việc vừa xong vẫn mở đúng các ô: ${doc(xaGv).viewer.chiO}`);
    st.updateStudent(xaGv, id, { email: '' }); xoaNho(); st.updateStudent(xaGv, id, { email: 'nhdn.thieu@example.test' });
    assert(dao && !khungConMo('bo_sung_ho_so', id), 'lại hết ô thiếu');
    cy.hoanTacTuanBatDau(xaGv, d.cycle.id, dao);
    assert(khungConMo('bo_sung_ho_so', id) && doc(xaGv).viewer.chiO.includes('tuan'), 'Hoàn tác ô cuối: việc mở lại');
  }));
  await checkAsync('N287-18 · GĐCN máy tự thêm vào việc tay: chuyển sang chi nhánh khác → thôi theo dõi; người được thêm TAY chuyển chi nhánh → vẫn theo dõi', () => thu(() => {
    const gd = taiKhoan('gdcn', 'branch_director', 'MB');
    xoaNho();
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc giao', assigneeUserId: xaGv.userId, branchId: MB, due: addDays(TODAY, 2), theoDoiIds: [tvv.userId] });
    assert(dong(gd, 'van_hanh', v.id) && dong(tvv, 'van_hanh', v.id), 'cả hai đang theo dõi');
    accounts.setRoles(P.admin, gd.userId, [{ role: 'branch_director', branches: ['CP'] }]);
    accounts.setRoles(P.admin, tvv.userId, [{ role: 'consultant', branches: ['CP'] }]);
    assert(!dong(loadPrincipal(gd.userId), 'van_hanh', v.id), 'GĐCN đã chuyển: thôi theo dõi');
    assert(dong(loadPrincipal(tvv.userId), 'van_hanh', v.id), 'người thêm tay: vẫn thấy');
  }));
  await checkAsync('N287-19 · theo dõi THEO VAI (máy thêm) đã chuyển chi nhánh → không còn đọc tuyến, bình luận; người thêm TAY đã chuyển → vẫn đọc', () => thu(async () => {
    const tuyen: any = await import('../yThuc/tuyen.ts');
    const id = viecMo('phoi_hop'); const luot = mot('SELECT attempt_id AS a FROM sos_coordination_actions WHERE id = ?', id).a as number;
    const vai = taiKhoan('gdvai', 'branch_director', 'MB'); const tay = taiKhoan('tvvtay', 'consultant', 'MB');
    for (const [u, nguon] of [[vai, 'head'], [tay, 'tay']] as const) {
      conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('phoi_hop', ?, ?, ?, NULL, ?)").run(id, u.userId, nguon, `${TODAY}T08:00:00.000Z`);
      accounts.setRoles(P.admin, u.userId, [{ role: u === vai ? 'branch_director' : 'consultant', branches: ['CP'] }]);
    }
    xoaNho();
    const doc = (u: any) => { const p = loadPrincipal(u.userId); return Promise.all([ma(() => tuyen.kiemXemTuyen(p, { loai: 'phoi_hop', khoa: String(luot) })), ma(() => bl.congBinhLuan(p, 'sos', luot))]); };
    assert((await doc(tay)).join() === '200,200', `thêm tay: ${await doc(tay)}`);
    const v = await doc(vai);
    assert(v.every((x) => x === 403 || x === 404), `theo vai đã chuyển: ${v}`);
  }));
  const { can } = await import('../permissions.ts') as any; const { PERMISSIONS } = await import('../../../shared/domain/index.ts') as any;
  await checkAsync('N287-21 · lớp có đợt chuyển cũ đã xong: người nhận Bàn giao môn chỉ theo dõi việc chính còn mở', () => thu(() => {
    const id = viecMo('ban_giao_mon')!; const khung = gv.khungCuaViec('ban_giao_mon', id) as number[];
    assert(khung.length === 1, `khung: ${khung}`);
    const cu = { ...mot('SELECT * FROM tasks WHERE id = ?', khung[0]), progress: 'done', code: 'NHDN-CU' } as any; delete cu.id;
    const lenhCu = { ...mot('SELECT l.* FROM lenh_chuyen_lop l JOIN tasks t ON t.tuyen_khoa = l.id WHERE t.id = ?', khung[0]), trang_thai: 'da_thi_hanh' } as any; delete lenhCu.id;
    const chep = (bang: string, r: any) => Number(conn.prepare(`INSERT INTO ${bang} (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(() => '?').join(',')})`).run(...Object.values(r) as any[]).lastInsertRowid);
    const xong = chep('tasks', { ...cu, tuyen_khoa: chep('lenh_chuyen_lop', lenhCu) }); xoaNho();
    assert((gv.khungCuaViec('ban_giao_mon', id) as number[]).includes(xong), 'bình luận vẫn tính đợt cũ');
    gv.doiPhuTrach(P.admin, 'ban_giao_mon', id, { userId: xaTvv.userId, phuTrachCu: null });
    assert(coTheoDoi('van_hanh', khung[0], xaTvv.userId), 'theo dõi việc chính còn mở');
    assert(!coTheoDoi('van_hanh', xong, xaTvv.userId), 'không theo dõi đợt chuyển đã xong');
  }));
  await checkAsync('N287-22 · chuông quá hạn việc tay: theo dõi theo vai mà không còn vai ở chi nhánh → không báo; được thêm tay → báo', () => thu(() => {
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc quá hạn', due: addDays(TODAY, 2), assigneeUserId: tvv.userId });
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -1), v.id);
    const them = conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('van_hanh', ?, ?, ?, '2026-01-01T00:00:00Z')");
    them.run(v.id, xaGv.userId, 'head'); them.run(v.id, xaTvv.userId, 'tay');
    xoaNho(); vh.baoQuaHanViecTay(TODAY);
    const co = (u: number) => !!mot("SELECT 1 AS x FROM notifications WHERE user_id = ? AND dedup_key LIKE ?", u, `qua-han-vh:${v.id}:%`);
    assert(co(tvv.userId) && co(xaTvv.userId), 'người nhận + người được thêm tay có chuông');
    assert(!co(xaGv.userId), 'theo dõi theo vai, khác chi nhánh: không chuông');
  }));
  await checkAsync('N287-20 · người chi nhánh khác theo dõi một việc Trao đổi với PH: không thấy việc Trao đổi với PH khác của HV', () => thu(() => {
    const sid = em(), vp2 = ghiVp(sid); const a = baoPh(sid); const b = baoPh(sid, vp2);   // N384: ghi trước lần đầu, không thì tự vào lần đó
    gv.themTheoDoiDong('bao_ph', a, [xaTvv.userId], 'tay', P.admin.userId, null);
    const nd = (p: any) => { xoaNho(); return bp.xemViecBaoPh(p, a).noiDung.map((x: any) => x.id); };
    assert(nd(tvv).includes(b), 'TVV của HV vẫn thấy đủ nội dung');
    assert(!nd(xaTvv).includes(b), `người ngoài thấy việc khác: ${nd(xaTvv)}`);
  }));
  const sos: any = await import('../yThuc/sosCha.ts'); const ty: any = await import('../yThuc/tuyen.ts');
  const chaSos = (luot: number) => { xoaNho(); return sos.chaCuaLuot([luot], P.admin).get(luot) as any; };
  const luotSos = () => { const id = viecMo('phoi_hop')!; return { id, luot: mot('SELECT attempt_id AS x FROM sos_coordination_actions WHERE id = ?', id).x as number }; };
  const dongSosCua = (p: any, luot: number) => { xoaNho(); return ty.voiTuyen(p, gv.viecTheoDoi(p)).tuyen.find((x: any) => x.loai === 'phoi_hop' && x.khoa === String(luot)); };
  await checkAsync('N287-23 · giao bước của SOS cho người đang giữ / đang theo dõi mặc định việc chính: không thêm theo dõi lần hai', () => thu(() => {
    const { id, luot } = luotSos(); const c = chaSos(luot);
    giao(P.admin, 'phoi_hop', id, xaGv.userId); giao(P.admin, 'phoi_hop', id, c.phuTrach.id);
    assert(!coTheoDoi('sos', luot, c.phuTrach.id), 'người giữ việc chính không theo dõi chính việc đó');
    const md = c.theoDoi.find((x: any) => x.nguon === 'mac_dinh'); assert(md, 'có người theo dõi mặc định');
    const lan = () => mot("SELECT COUNT(*) AS n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'theo_doi' AND moi = ?", luot, String(md.id)).n;
    const truoc = lan(); giao(P.admin, 'phoi_hop', id, md.id);
    assert(lan() === truoc && !coTheoDoi('sos', luot, md.id), 'đang theo dõi mặc định: không ghi thêm');
  }));
  await checkAsync('N287-24 · đổi người phụ trách việc chính SOS: người giao theo dõi + có ở "Đã giao"; Hoàn tác gỡ', () => thu(() => {
    const { luot } = luotSos();
    sos.doiPhuTrachCha(P.admin, luot, { userId: xaTvv.userId, phuTrachCu: null });
    assert(coTheoDoi('sos', luot, P.admin.userId), 'người giao theo dõi');
    assert(dongSosCua(P.admin, luot)?.toiGiao === true, 'người giao: có cờ');
    const md = chaSos(luot).theoDoi.find((x: any) => x.nguon === 'mac_dinh');
    assert(!dongSosCua(loadPrincipal(md.id), luot)?.toiGiao, 'người theo dõi khác: không cờ');
    sos.hoanTacPhuTrachCha(P.admin, luot);
    assert(!coTheoDoi('sos', luot, P.admin.userId), 'Hoàn tác gỡ theo dõi');
    assert(!dongSosCua(P.admin, luot)?.toiGiao, 'Hoàn tác: hết cờ');
  }));
  await checkAsync('N287-27 · người được giao việc chính SOS mở được tuyến SOS đó; Hoàn tác thì không', () => thu(() => {
    const { luot } = luotSos(); const k = { loai: 'phoi_hop', khoa: String(luot) } as any;
    const mo = () => { xoaNho(); try { ty.dungTuyen(xaTvv, k); return 200; } catch (e: any) { return e.status; } };
    assert(mo() === 404, 'chưa giao: không xem được');
    sos.doiPhuTrachCha(P.admin, luot, { userId: xaTvv.userId, phuTrachCu: null });
    assert(mo() === 200, 'được giao: xem được');
    sos.hoanTacPhuTrachCha(P.admin, luot);
    assert(mo() === 404, 'Hoàn tác: hết xem');
  }));
  await checkAsync('N287-25 · giao lại việc tay do người khác tạo: người giao lại và người tạo đều thấy ở "Đã giao"', () => thu(() => {
    const v = vh.createMgmtTask(P.admin, { title: 'NHDN việc giao lại', due: addDays(TODAY, 2), assigneeUserId: tvv.userId, branchId: MB });
    vh.editMgmtTask(ql, v.id, { assigneeUserId: xaGv.userId });
    assert(dong(ql, 'van_hanh', v.id).toiGiao === true, 'người giao lại: có cờ');
    assert(dong(P.admin, 'van_hanh', v.id).toiGiao === true, 'người tạo: có cờ');
    assert(!dong(tvv, 'van_hanh', v.id)?.toiGiao, 'người phụ trách trước: không cờ');
  }));
  /* PTA 20/12: mở chi nhánh chỉ cho người được CHỌN TAY; người từng làm bước rồi rời chi nhánh giữ như trước PR. */
  const docViet = (uid: number, luot: number) => { xoaNho(); const p = loadPrincipal(uid); const k = { loai: 'phoi_hop', khoa: String(luot) } as any;
    return Promise.all([ma(() => ty.dungTuyen(p, k)), ma(() => bl.congBinhLuan(p, 'sos', luot)), ma(() => bl.vietBinhLuan(p, 'sos', luot, { noiDung: 'NHDN thử' }))]); };
  const roiMB = (uid: number, role: string) => accounts.setRoles(P.admin, uid, [{ role, branches: ['CP'] }]);
  const lamXong = (id: number, uid: number) => conn.prepare("UPDATE sos_coordination_actions SET status = 'done', performed_by = ?, performed_on = ?, updated_at = ? WHERE id = ?").run(uid, TODAY, `${TODAY}T08:00:00.000Z`, id);
  await checkAsync('N287-29 · người từng làm bước (không được giao tay) đã rời chi nhánh: không đọc tuyến, không đọc / viết bình luận; còn ở chi nhánh: đọc, viết được', () => thu(async () => {
    const { id, luot } = luotSos(); const cu = taiKhoan('tunglam', 'consultant', 'MB');
    lamXong(id, cu.userId);
    assert((await docViet(cu.userId, luot)).join() === '200,200,200', `còn ở MB: ${await docViet(cu.userId, luot)}`);
    roiMB(cu.userId, 'consultant');
    const v = await docViet(cu.userId, luot);
    assert(v.every((x) => x === 403 || x === 404), `đã rời MB: ${v}`);
  }));
  await checkAsync('N287-30 · người được giao tay ở chi nhánh khác: đọc tuyến, đọc + viết bình luận được, cả khi bước đã xong', () => thu(async () => {
    const { id, luot } = luotSos();
    giao(P.admin, 'phoi_hop', id, xaTvv.userId);
    conn.prepare("DELETE FROM viec_theo_doi WHERE user_id = ?").run(xaTvv.userId);   // chỉ còn tư cách người phụ trách bước, không nhờ dòng theo dõi
    assert((await docViet(xaTvv.userId, luot)).join() === '200,200,200', `đang làm: ${await docViet(xaTvv.userId, luot)}`);
    lamXong(id, gvcn.userId);
    assert((await docViet(xaTvv.userId, luot)).join() === '200,200,200', `đã xong: ${await docViet(xaTvv.userId, luot)}`);
  }));
  await checkAsync('N287-31 · bình luận việc anh em cùng việc chính: người được giao tay ở chi nhánh khác đọc, viết được; người tạo việc con đã rời chi nhánh thì không', () => thu(async () => {
    const tao = taiKhoan('taocon', 'cx', 'MB');
    const chinh = vh.createMgmtTask(ql, { title: 'NHDN việc chính', branchId: MB, due: addDays(TODAY, 3) });
    vh.createMgmtTask(tao, { title: 'NHDN con A', parentTaskId: chinh.id, assigneeUserId: xaTvv.userId });
    const anhEm = vh.createMgmtTask(ql, { title: 'NHDN con B', parentTaskId: chinh.id, assigneeUserId: tvv.userId });
    conn.prepare('DELETE FROM viec_theo_doi WHERE user_id = ?').run(xaTvv.userId);   // chỉ nhờ được giao tay, không nhờ theo dõi việc chính
    const dv = (uid: number) => { xoaNho(); const p = loadPrincipal(uid); return Promise.all([ma(() => bl.congBinhLuan(p, 'van_hanh', anhEm.id)), ma(() => bl.vietBinhLuan(p, 'van_hanh', anhEm.id, { noiDung: 'NHDN thử' }))]); };
    assert((await dv(xaTvv.userId)).join() === '200,200', `giao tay, chi nhánh khác: ${await dv(xaTvv.userId)}`);
    assert((await dv(tao.userId)).join() === '200,200', `người tạo, còn ở MB: ${await dv(tao.userId)}`);
    roiMB(tao.userId, 'cx'); conn.prepare('DELETE FROM viec_theo_doi WHERE user_id = ?').run(tao.userId);   // người tạo tự theo dõi 'tay' → bỏ, chỉ còn tư cách người tạo
    const v = await dv(tao.userId); assert(v.every((x) => x === 403 || x === 404), `người tạo đã rời MB: ${v}`);
  }));
  await checkAsync('N287-32 · bình luận việc KHÁC của cùng lượt SOS: người được giao tay một bước, ở chi nhánh khác đọc, viết được; người từng làm bước đã rời chi nhánh thì không', () => thu(async () => {
    const { id, luot } = luotSos(); const cu = taiKhoan('tunglamb', 'teacher', 'MB'); const lucNay = new Date().toISOString();
    const buoc = (kind: string) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at)
        SELECT attempt_id, student_id, ?, 1, 'pending', ? FROM sos_coordination_actions WHERE id = ?`).run(kind, lucNay, id).lastInsertRowid);
    const anhEm = buoc('talk_student'); const daLam = buoc('review_homework'); lamXong(daLam, cu.userId);
    giao(P.admin, 'phoi_hop', id, xaTvv.userId);
    conn.prepare('DELETE FROM viec_theo_doi WHERE user_id = ?').run(xaTvv.userId);
    const dv = (uid: number) => { xoaNho(); const p = loadPrincipal(uid); return Promise.all([ma(() => gv.docViecBinhLuan(p, 'phoi_hop', anhEm)), ma(() => bl.congBinhLuan(p, 'phoi_hop', anhEm)), ma(() => bl.vietBinhLuan(p, 'phoi_hop', anhEm, { noiDung: 'NHDN thử' }))]); };
    assert((await dv(xaTvv.userId)).join() === '403,200,200', `giao tay, chi nhánh khác (việc không mở được, chỉ qua hệ): ${await dv(xaTvv.userId)}`);
    roiMB(cu.userId, 'teacher');
    const v = await dv(cu.userId); assert(v.every((x) => x === 403 || x === 404), `từng làm bước, đã rời MB: ${v}`);
  }));
  const hs: any = await import('../students/students.ts');
  await checkAsync('N287-33 · việc khung làm xong: người làm vẫn mở xem được, giữ người giao / người nhận / giờ xong; không ghi thêm được; thiếu lại = đợt mới, đọc như chưa giao', () => thu(async () => {
    const id = viecMo('bo_sung_ho_so')!; const doc = (p: any) => { xoaNho(); return gv.xemGiaoViec(p, 'bo_sung_ho_so', id); };
    giao(tvv, 'bo_sung_ho_so', id, xaGv.userId);
    xoaNho(); hs.updateStudent(xaGv, id, { dob: '2010-02-03' });
    assert(!gv.docViecBinhLuan(null, 'bo_sung_ho_so', id).mo, 'tiền đề: đã đủ hồ sơ');
    assert(doc(xaGv).phuTrach[0]?.id === xaGv.userId, 'vừa xong, chưa quét: người làm mở được, còn tên mình');
    assert(dong(tvv, 'bo_sung_ho_so', id)?.toiGiao, 'vừa xong: người giao còn thấy ở "Đã giao"');
    xoaNho(); gv.dongKhungHetViec();
    const k = doc(xaGv); const d = dong(tvv, 'bo_sung_ho_so', id);
    assert(k.phuTrach[0]?.id === xaGv.userId, 'đã đóng: người làm vẫn mở được, còn tên mình');
    assert(d?.toiGiao && d.trangThai === 'xong' && d.xongLuc && d.phuTrach?.includes('XAGV'), `đã đóng: người giao thấy người nhận + giờ xong: ${JSON.stringify(d)}`);
    assert(await ma(() => { xoaNho(); hs.updateStudent(xaGv, id, { dob: '2010-02-04' }); }) === 403, 'đã đóng: không ghi thêm được');
    conn.prepare('UPDATE students SET dob = NULL WHERE id = ?').run(id);
    assert(await ma(() => doc(xaGv)) === 403, 'đợt mới: người của đợt trước không còn mở được');
    const m = doc(tvv); assert(!m.phuTrach.some((x: any) => x.id === xaGv.userId) && !dong(tvv, 'bo_sung_ho_so', id)?.toiGiao, 'đợt mới: đọc như chưa giao');
  }));
  await checkAsync('N287-34 · Xử lý vi phạm: dòng tuyến có cờ "Đã giao" chỉ với người giao; làm xong còn tên người nhận; đợt mới đọc như chưa giao', () => thu(() => {
    const sid = em(); const ghi = () => viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    const vp = ghi();
    gv.doiPhuTrach(gvcn, 'xu_ly', sid, { userId: xaGv.userId, phuTrachCu: null });
    gv.themTheoDoi(P.admin, 'xu_ly', sid, { userIds: [tvv.userId] });
    const tuyen = (p: any) => { xoaNho(); return ty.voiTuyen(p, gv.viecTheoDoi(p)).tuyen.find((x: any) => x.viec.includes(`xu_ly:${sid}`)); };
    assert(tuyen(gvcn)?.toiGiao === true, 'người giao: có cờ');
    assert(tuyen(tvv) && !tuyen(tvv).toiGiao, 'người theo dõi khác: thấy, không cờ'); xoaNho();
    xu.xacNhanXuLy(xaGv, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    const nguoi = (p: any) => { xoaNho(); return gv.xemGiaoViec(p, 'xu_ly', sid).phuTrach.map((x: any) => x.id); };
    assert(nguoi(xaGv).includes(xaGv.userId) && nguoi(gvcn).includes(xaGv.userId), 'làm xong: còn tên người nhận, người nhận mở được');
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [mot("SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'", sid).id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' });   // N384: lần trước xong hẳn thì mục mới mới thành đợt mới
    ghi(); xoaNho();
    assert(!nguoi(gvcn).includes(xaGv.userId), 'đợt mới: như chưa giao');
  }));
  const { NHOM_VIEC_TVV: nhomTvv } = await import('../worklist/mywork.ts') as any;
  const nguoiKhac = [xaTvv, xaBpxl, taiKhoan('xacx', 'cx', 'CP'), taiKhoan('xaht', 'head_tutor', 'CP'), taiKhoan('xaadmin', 'office_admin', 'CP'), taiKhoan('xahead', 'manager', 'CP'), taiKhoan('xagdcn', 'branch_director', 'CP')];
  const xemDuoc = (p: any) => can(p, PERMISSIONS.WORK_VIEW, { anyScope: true });
  await checkAsync('N287-35 · xoá việc con: người nhận thôi theo dõi việc chính, Khôi phục trả lại; còn việc con khác / được thêm tay từ trước thì vẫn theo dõi', () => thu(async () => {
    const rac: any = await import('../platform/khoiPhucRac.ts'); const { luot } = luotSos();
    const tao = (p: any, uid: number, o: object) => vh.createMgmtTask(p, { title: 'NHDN việc con', assigneeUserId: uid, due: addDays(TODAY, 2), ...o }).id as number;
    const me = tao(ql, gvcn.userId, { branchId: MB });
    for (const [ten, loai, ref, cha, p] of [['việc tay', 'van_hanh', me, { parentTaskId: me }, ql], ['SOS', 'sos', luot, { chaLoai: 'sos', chaId: luot }, P.admin]] as const) {
      const a = tao(p, xaGv.userId, cha); const b = tao(p, xaGv.userId, cha);
      assert(coTheoDoi(loai, ref, xaGv.userId), `${ten}: giao việc con → theo dõi việc chính`);
      vh.xoaViec(p, b); assert(coTheoDoi(loai, ref, xaGv.userId), `${ten}: còn việc con khác → vẫn theo dõi`);
      const x = vh.xoaViec(p, a); assert(!coTheoDoi(loai, ref, xaGv.userId), `${ten}: hết việc con → thôi theo dõi`);
      rac.khoiPhucRac(P.admin, x.thungRacId); assert(coTheoDoi(loai, ref, xaGv.userId), `${ten}: Khôi phục → theo dõi lại`);
    }
    const me2 = vh.createMgmtTask(ql, { title: 'NHDN việc 2', assigneeUserId: gvcn.userId, branchId: MB, due: addDays(TODAY, 2), theoDoiIds: [xaGv.userId] }).id;
    vh.xoaViec(ql, tao(ql, xaGv.userId, { parentTaskId: me2 })); assert(coTheoDoi('van_hanh', me2, xaGv.userId), 'được thêm tay từ trước → giữ');
  }));
  await checkAsync('N287-37 · Meeting SOS giao cho người chi nhánh khác: làm xong vẫn mở lại được, đủ tên việc, HV, lớp; chỉ thấy đúng việc của mình', () => thu(async () => {
    const id = viecMo('phoi_hop')!; const sid = mot('SELECT student_id AS s FROM sos_coordination_actions WHERE id = ?', id).s as number;
    giao(P.admin, 'phoi_hop', id, xaGv.userId); lamXong(id, xaGv.userId); xoaNho();
    const r = ph.coordinationOfStudent(xaGv, sid);
    assert(r.chiViec === true && r.rows.flatMap((t: any) => t.actions).every((a: any) => a.id === id), `chỉ việc của mình: ${JSON.stringify(r.rows.map((t: any) => t.actions.map((a: any) => a.id)))}`);
    const m = viecMo('meeting')!; const kq = mot("SELECT m2.id FROM meeting_phan m1 JOIN meeting_phan m2 ON m2.phoi_hop_id = m1.phoi_hop_id WHERE m1.id = ? AND m2.phan = 'ket_qua'", m)?.id;
    for (const [loai, vid, khoa] of [['phoi_hop', id, `phoi_hop_viec:${id}`], ['meeting', m, `meeting_xep_lich:${m}`], ...(kq ? [['meeting', kq, `meeting_ket_qua:${kq}`]] : [])] as [string, number, string][]) {
      if (loai === 'meeting') { gv.doiPhuTrach(P.admin, 'meeting', vid, { userId: xaGv.userId, phuTrachCu: mot('SELECT phu_trach_id AS u FROM meeting_phan WHERE id = ?', vid).u ?? null }); gv.xongPhanMeeting(xaGv, vid, khoa.includes('xep') ? { ngayGio: `${TODAY} 15:00` } : { ketQua: 'Đã họp' }); }
      xoaNho(); const d = moViecTheoKhoa(xaGv, khoa);
      assert(d.studentName && d.classCode && (loai !== 'meeting' || d.phoiHopId) && (loai !== 'phoi_hop' || d.tieuDe), `${khoa}: ${JSON.stringify(d)}`);
    }
  }));
  for (const kieu of ['meeting', 'meeting_vi_pham']) await checkAsync(`N287-39 · ${kieu}: người chi nhánh khác được giao bấm Hoàn thành rồi vẫn đọc được, mở lại được`, () => thu(async () => {
    const m = viecMo(kieu)!; const bp = mot('SELECT b.id FROM viec_bao_ph b JOIN meeting_phan mp ON mp.xu_ly_id = b.measure_id WHERE mp.id = ?', m)?.id;
    if (bp) giao(P.admin, 'bao_ph', bp, xaGv.userId);   // việc khác của cùng HV
    gv.doiPhuTrach(P.admin, 'meeting', m, { userId: xaGv.userId, phuTrachCu: mot('SELECT phu_trach_id AS u FROM meeting_phan WHERE id = ?', m).u ?? null }); xoaNho();
    gv.xongPhanMeeting(xaGv, m, { ngayGio: `${TODAY} 15:00` }); xoaNho();
    assert(await ma(() => gv.xemGiaoViec(xaGv, 'meeting', m)) === 200, `đọc sau khi xong: ${JSON.stringify(mot('SELECT phu_trach_id, trang_thai, branch_id FROM meeting_phan WHERE id = ?', m))}`); xoaNho();
    assert(await ma(() => gv.moLaiPhanMeeting(xaGv, m)) === 200, 'mở lại'); xoaNho();
    assert(await ma(() => gv.xemGiaoViec(xaGv, 'meeting', m)) === 200, 'đọc sau khi mở lại');
    if (bp) assert(mot('SELECT phu_trach_id AS u FROM viec_bao_ph WHERE id = ?', bp).u === xaGv.userId, 'mở lại họp không gỡ người ở việc khác của HV');
    if (bp) {   // người được giao bị khoá lúc việc đã xong → mở lại thì về người theo luật
      gv.xongPhanMeeting(xaGv, m, { ngayGio: `${TODAY} 15:00` }); conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(xaGv.userId); xoaNho();
      gv.moLaiPhanMeeting(P.admin, m); assert(mot('SELECT phu_trach_id AS u FROM meeting_phan WHERE id = ?', m).u === null, 'hết vai: về người theo luật');
    }
  }));
  await checkAsync('N287-38 · Bàn giao môn: người được giao mở đúng bảng môn đó và ghi được; không ghi môn khác, không xác nhận; thôi giao thì hết', () => thu(async () => {
    const bg: any = await import('../classes/banGiao.ts'); const id = viecMo('ban_giao_mon')!; const { lop, mon } = mot('SELECT lop_id AS lop, mon FROM viec_ban_giao_mon WHERE id = ?', id);
    gv.doiPhuTrach(P.admin, 'ban_giao_mon', id, { userId: xaGv.userId, phuTrachCu: null }); xoaNho();
    const r = bg.phieuBanGiao(xaGv, { lopNguonId: lop, mon });
    assert(r.nguoiXem.monGhi.join() === mon && !r.nguoiXem.xacNhan && !r.nguoiXem.gvcn, JSON.stringify(r.nguoiXem));
    const e = r.ds.find((x: any) => x.mon.some((m: any) => m.ma === mon && !m.noiDung))!; const khac = r.lop.mon.find((m: any) => m.ma !== mon)!.ma;
    assert(await ma(() => bg.ghiMon(xaGv, e.lenhId, khac, 'Câu thử')) === 403, 'ghi môn khác');
    gv.doiPhuTrach(P.admin, 'ban_giao_mon', id, { userId: gvcn.userId, phuTrachCu: xaGv.userId }); xoaNho();
    assert(await ma(() => bg.phieuBanGiao(xaGv, { lopNguonId: lop, mon })) === 403, 'thôi giao vẫn đọc được');
    gv.doiPhuTrach(P.admin, 'ban_giao_mon', id, { userId: xaGv.userId, phuTrachCu: gvcn.userId }); xoaNho();
    bg.ghiMon(xaGv, e.lenhId, mon, 'Câu thử'); xoaNho();
    bg.ghiMon(xaGv, e.lenhId, mon, 'Câu thử sửa'); xoaNho();   // ghi xong vẫn sửa lại được
    assert(bg.phieuBanGiao(xaGv, { lopNguonId: lop, mon }).nguoiXem.monGhi.join() === mon, 'ghi xong vẫn mở được bảng môn');
  }));
  const coDong = (p: any, loai: string, id: number, f: object = {}) => (myWork(p, xemDuoc(p) ? f : { chiNhom: nhomTvv }).items as any[])
    .filter((x) => { const g = giaoCuaDong(x); return x.mine && ((g?.[0] === loai && g[1] === id) || (loai === 'bo_sung_ho_so' && x.group === loai && x.emIds?.includes(id))); }).length === 1;
  await checkAsync('N287-26 · việc chính SOS giao cho người chi nhánh khác, mọi vai: thấy đúng một dòng ở Công việc (Của tôi và Tất cả)', () => thu(() => {
    const { luot } = luotSos(); const thieu: string[] = []; let cu: number | null = null;
    for (const n of [xaGv, ...nguoiKhac]) {
      xoaNho(); sos.doiPhuTrachCha(P.admin, luot, { userId: n.userId, phuTrachCu: cu }); cu = n.userId;
      for (const f of xemDuoc(n) ? [{}, { nguoi: 'tat-ca' }] : [{ chiNhom: nhomTvv }]) {
        xoaNho(); const ds = (myWork(n, f).items as any[]).filter((x) => x.key === `sos_cha:${luot}`);
        if (ds.length !== 1 || !ds[0].mine) thieu.push(`${n.roleKeys.join('+')} ${JSON.stringify(Object.keys(f))} ${ds.length}`);
      }
    }
    assert(!thieu.length, `thiếu: ${thieu.join(' | ')}`);
  }));
  /* Gộp PR-84: HV sang chi nhánh khác "Ngay hôm nay" gỡ người giao tay không có vai ở đó (N58); Hoàn tác trả mọi loại việc theo HV, không riêng Trao đổi với PH / họp. */
  const hcn: any = await import('../classes/hoanTacChuyenNgay.ts'); const llt: any = await import('../classes/luatLoTrinh.ts'); const ycs: any = await import('../duyet/yeuCau.ts');
  const xa3 = taiKhoan('hdgv', 'teacher', 'HD'); const lopCp = classId('CP FT 110');
  const giaoNgoai = (loai: string, id: number) => { gv.doiPhuTrach(P.admin, loai, id, { userId: xa3.userId, phuTrachCu: ptCua(loai, id) }); xoaNho(); };
  const ptCua = (loai: string, id: number): number | null => mot(`SELECT phu_trach_id AS x FROM ${gv.BANG_VIEC_MO(loai).bang} WHERE id = ?`, id)?.x ?? null;
  const anhGiao = (loai: string, id: number, rieng = false) => JSON.stringify([mot(`SELECT * FROM ${gv.BANG_VIEC_MO(loai).bang} WHERE id = ?`, id),
    ...['viec_theo_doi', 'viec_giao_lan'].map((b) => (conn.prepare(`SELECT * FROM ${b} ORDER BY id`).all() as any[]).filter((x) => (rieng ? x.loai === loai && x.ref_id === id : x.loai !== 'van_hanh')).map((x) => JSON.stringify(x)))]);
  const khac = (a: string, b: string) => { const [x, y] = [JSON.parse(a).flat(), JSON.parse(b).flat()].map((l) => l.map((z: any) => JSON.stringify(z))); return `mất ${x.filter((z: string) => !y.includes(z))} · thừa ${y.filter((z: string) => !x.includes(z))}`; };
  const lopCuaEm = (sid: number) => mot("SELECT class_id AS x FROM enrollments WHERE student_id = ? AND status = 'active'", sid).x as number;
  const raLenhCho = (sid: number, tuan: string) => {
    const enr = llt.lopHienTaiCua(sid); const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(lopCp, enr.class_id), TODAY, llt.tuCuoiKhoaCua(enr, TODAY));
    return lenh.raLenh(P.admin, { lopNguonId: enr.class_id, boiCanh, tuanChung: tuan, dongs: [{ studentId: sid, huong, toClassId: lopCp, lyDo: 'Chuyển nhà' }] });
  };
  for (const kieu of ['bao_ph', 'phoi_hop', 'tinh_hinh', 'meeting', 'meeting_vi_pham', 'tra_lai', 'xu_ly', 'da_thuc_hien', 'buoc_tiep', 'thi_that', 'bo_sung_ho_so', 'xep_lich_mt']) {
    const loai = kieu === 'meeting_vi_pham' ? 'meeting' : kieu;
    await checkAsync(`N287-41 · ${kieu}: HV sang chi nhánh khác "Ngay hôm nay" rồi Hoàn tác: người được giao tay, người theo dõi, lịch sử, quyền mở về đúng như trước`, () => thu(async () => {
      const id = viecMo(kieu)!; xoaNho(); const sid = gv.docViecBinhLuan(null, loai, id).studentId as number; const nguon = lopCuaEm(sid);
      giaoNgoai(loai, id); gv.themTheoDoi(P.admin, loai, id, { userIds: [xaBpxl.userId] }); xoaNho();
      const truoc = anhGiao(loai, id);
      const r = hcn.chuyenNgayCoHoanTac(P.admin, sid, [nguon, lopCp], () => raLenhCho(sid, TODAY), (x: any) => x.daChuyen.includes(sid)); xoaNho();
      assert(lopCuaEm(sid) === lopCp && r.dao, `đã chuyển: ${JSON.stringify(r)}`);
      /* PR-84 (N291 B1): riêng Trao đổi với PH về TVV của HV làm nốt. */
      assert(ptCua(loai, id) === (loai === 'bao_ph' ? tvv.userId : null) && await ma(() => gv.xemGiaoViec(xa3, loai, id)) === 403, `sang chi nhánh khác: về người theo luật, hết quyền (${ptCua(loai, id)})`); xoaNho();
      hcn.hoanTacChuyenNgay(P.admin, sid, r.dao); xoaNho();
      const sau = anhGiao(loai, id); assert(lopCuaEm(sid) === nguon && sau === truoc, `Hoàn tác khác trước: ${khac(truoc, sau)}`);
      assert(await ma(() => gv.xemGiaoViec(xa3, loai, id)) === 200, 'mở lại được việc');
    }));
  }
  await checkAsync('N287-42 · duyệt đề xuất chuyển "Ngay hôm nay" rồi Huỷ quyết định; quyết định từ tuần sau rồi Huỷ: người giao tay về / giữ đúng như trước', () => thu(async () => {
    const id = viecMo('tinh_hinh')!; xoaNho(); const sid = gv.docViecBinhLuan(null, 'tinh_hinh', id).studentId as number;
    giaoNgoai('tinh_hinh', id); const truoc = anhGiao('tinh_hinh', id, true);
    raLenhCho(sid, tuanChonDuoc(TODAY).find((x: string) => x > TODAY)); xoaNho();
    assert(anhGiao('tinh_hinh', id, true) === truoc, `quyết định chờ tuần sau: chưa gỡ ai ${khac(truoc, anhGiao('tinh_hinh', id, true))}`);
    lenh.huyLenh(P.admin, mot("SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'", sid).id); xoaNho();
    assert(anhGiao('tinh_hinh', id, true) === truoc, 'huỷ: không đổi');
    const yc = lenh.guiDeXuatChuyenLop(gvcn, sid, { toClassId: lopCp, tuan: TODAY, lyDo: 'Chuyển nhà' }).id; xoaNho();
    ycs.duyetYeuCau(P.admin, yc, { ghiChu: null, duLieu: { lopDichId: lopCp, tuan: TODAY } }); xoaNho();
    assert(lopCuaEm(sid) === lopCp && ptCua('tinh_hinh', id) === null, 'duyệt: đã chuyển, việc về người theo luật');
    ycs.huyQuyetDinh(P.admin, yc); xoaNho();
    const sau = anhGiao('tinh_hinh', id, true); assert(sau === truoc, `Huỷ quyết định khác trước: ${khac(truoc, sau)}`);
  }));
  await checkAsync('N287-43 · HV đổi TVV: người chi nhánh khác được giao tay vẫn giữ việc Trao đổi với PH (chỉ TVV cũ máy đặt làm nốt mới rời)', () => thu(async () => {
    const id = baoPh(em()); const sid = mot('SELECT student_id AS s FROM viec_bao_ph WHERE id = ?', id).s as number;
    giaoNgoai('bao_ph', id); const khac = taiKhoan('tvvmoi', 'consultant', 'MB'); xoaNho();
    const sv: any = await import('../students/students.ts'); sv.updateStudent(P.admin, sid, { consultantUserId: khac.userId }); xoaNho();
    assert(ptCua('bao_ph', id) === xa3.userId && await ma(() => gv.xemGiaoViec(xa3, 'bao_ph', id)) === 200, `người giao tay: ${ptCua('bao_ph', id)}`);
  }));
  await checkAsync('N287-44 · HV đã kết thúc học lại, HV tạm dừng xếp lớp, sang chi nhánh khác: người giao tay rời việc, KHÔNG tự gán TVV cũ làm nốt, không tin cho Lead mới (chỉ Chuyển lớp mới có N291 B1)', () => thu(async () => {
    const sv: any = await import('../students/students.ts');
    for (const duong of ['hoc_lai', 'xep_lop'] as const) {
      const sid = em(), id = baoPh(sid);
      if (duong === 'hoc_lai') sv.setStudentStatus(P.admin, sid, 'finished', TODAY, 'Kết thúc');
      else conn.prepare("UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND status = 'active'").run(sid);
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ?").run(id); xoaNho(); giaoNgoai('bao_ph', id);   // việc báo PH còn mở khi HV vào lớp mới
      if (duong === 'hoc_lai') sv.hocLai(P.admin, sid, { lopMoiId: lopCp, lyDo: 'Học lại' });
      else llt.apDungMotDong(P.admin, { sid, toClassId: lopCp, ngay: TODAY, lyDo: 'Xếp lớp', luuY: null });
      xoaNho();
      assert(lopCuaEm(sid) === lopCp && ptCua('bao_ph', id) === null, `${duong}: việc về người theo luật (${ptCua('bao_ph', id)})`);
      assert(!mot("SELECT COUNT(*) AS n FROM notifications WHERE kind = 'tvv_lam_not' AND entity_id = ?", sid).n, `${duong}: không tin làm nốt`);
    }
  }));
  for (const kieu of [...gv.LOAI_GIAO as string[], 'meeting_vi_pham']) {
    const loai = kieu === 'meeting_vi_pham' ? 'meeting' : kieu;
    await checkAsync(`N287-17 · ${kieu}: giao cho người chi nhánh khác → nhận, thấy ở Công việc, mở được panel`, () => thu(async () => {
      const id = viecMo(kieu)!; const thieu: string[] = [];
      assert(id, 'chưa có việc mở để thử — dựng thêm, không bỏ qua');
      xoaNho();
      gv.doiPhuTrach(P.admin, loai, id, { userId: xaGv.userId, phuTrachCu: mot(`SELECT phu_trach_id AS x FROM ${gv.BANG_VIEC_MO(loai).bang} WHERE id = ?`, id)?.x ?? null });
      xoaNho();
      gv.xemGiaoViec(xaGv, loai, id);
      if (loai === 'da_thuc_hien') return;   // N278 ②: không còn dòng ở Công việc
      xoaNho();
      const keys = (myWork(xaGv).items as any[]).filter((x) => { const g = giaoCuaDong(x); return (g?.[0] === loai && g[1] === id) || (loai === 'bo_sung_ho_so' && x.group === loai && x.emIds?.includes(id)); });
      assert(keys.length === 1, `người nhận không thấy việc: ${JSON.stringify((myWork(xaGv).items as any[]).map((x) => x.key))}`);
      /* Tin "Việc về lại bạn": bấm vào ra ĐÚNG dòng việc ở Công việc, và mở được theo khoá (F5). */
      const tin = mot(`SELECT duong AS x FROM notifications WHERE user_id = ? AND dedup_key LIKE ? ORDER BY id DESC LIMIT 1`, xaGv.userId, `gv:${loai}:${id}:giao:%`)?.x;
      assert(tin === (loai === 'meeting' ? `/cong-viec?theo-doi=meeting:${id}` : `/cong-viec?viec=${keys[0].key}`), `link tin: ${tin} ≠ khoá dòng ${keys[0].key}`);
      xoaNho(); assert(moViecTheoKhoa(xaGv, keys[0].key), 'mở theo khoá');
      if (kieu === 'meeting_vi_pham') {   // panel mở theo LẦN XỬ LÝ, tuyến Vi phạm: người được giao đọc được; người không liên quan thì không
        const tuyen: any = await import('../yThuc/tuyen.ts'); const mid = mot('SELECT xu_ly_id AS x FROM meeting_phan WHERE id = ?', id).x;
        xoaNho(); assert(gv.xemMeeting(xaGv, mid, 'xu_ly_id').phan.some((g: any) => g.meeting?.xuLyId === mid), 'mở panel Meeting theo lần xử lý');
        xoaNho(); assert(tuyen.tuyenCuaViec(xaGv, 'meeting', id)?.buoc.some((b: any) => b.viec?.loai === 'meeting' && b.viec.id === id && b.laToi && !b.khongQuyen), 'tuyến Vi phạm có bước của mình');
        assert(await ma(() => { xoaNho(); return gv.xemMeeting(xaTvv, mid, 'xu_ly_id'); }) === 403, 'người chi nhánh khác không được giao: 403');
        xoaNho(); gv.hoanTacGiao(P.admin, 'meeting', id); xoaNho();
        assert(mot('SELECT phu_trach_id AS x FROM meeting_phan WHERE id = ?', id).x === null && await ma(() => gv.xemGiaoViec(xaGv, 'meeting', id)) === 403, 'Hoàn tác giao: về người theo luật, hết quyền đọc');
      }
      for (const n of nguoiKhac) {   // mọi vai, không riêng GV
        xoaNho();
        gv.doiPhuTrach(P.admin, loai, id, { userId: n.userId, phuTrachCu: mot(`SELECT phu_trach_id AS x FROM ${gv.BANG_VIEC_MO(loai).bang} WHERE id = ?`, id)?.x ?? null });
        xoaNho(); gv.xemGiaoViec(n, loai, id); xoaNho();
        if (!coDong(n, loai, id)) thieu.push(n.roleKeys.join('+'));
        if (xemDuoc(n)) { xoaNho(); if (!coDong(n, loai, id, { nguoi: 'tat-ca' })) thieu.push(`${n.roleKeys.join('+')} (Tất cả)`); }
      }
      assert(!thieu.length, `vai được giao mà không thấy việc ở Công việc: ${thieu.join(', ')}`);
    }));
  }
}
