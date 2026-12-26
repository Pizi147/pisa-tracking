/**
 * PHÉP KIỂM N119 (chủ SP 02/12 — đổi người / đổi hạn việc được giao):
 *  · người NHẬN qua giao tay sửa hạn → 403 (gợi ý "Đề nghị hạn mới"); khối trả `coTheSuaHan` false + `deNghiHan` true.
 *  · đề nghị → thẻ Chờ duyệt "Đề nghị đổi hạn" (một thẻ đang chờ mỗi việc) → Head duyệt → hạn đổi + lịch sử + tin; từ chối → hạn giữ, báo người đề nghị; người đề nghị rút.
 *  · người giao / người giữ theo luật / Head đổi thẳng 200 · người nhận vẫn chuyển việc (đổi Phụ trách) 200.
 *  · Vận hành: người được giao (không phải người tạo) đổi hạn 403 → đề nghị → Head duyệt; người tạo / người giữ việc cha đổi thẳng.
 *  · việc kết thúc → thẻ tự đóng.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN119Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN119 · người nhận việc giao tay đề nghị hạn mới, Head duyệt');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const dn: any = await import('../worklist/deNghiHan.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = async (fn: () => unknown) => { try { xoaNho(); await fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown) => { try { xoaNho(); fn(); return ''; } catch (e: any) { return String(e.message); } finally { xoaNho(); } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const lop = classId('MB FT 101');
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let soTk = 0;
  const taiKhoan = (ten: string, role: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n119.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n119-${ten}`, fullName: `N119 ${ten.toUpperCase()}`, roles: [{ role, branches: ['MB'] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant'); const admin = taiKhoan('admin', 'office_admin'); const admin2 = taiKhoan('admin2', 'office_admin');
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N119 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n119-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  /** Trao đổi với PH về vi phạm (người theo luật = TVV của em). */
  const baoPh = (sid: number): number => {
    const vid = viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    return mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;
  };
  const hanChon = (id: number) => mot('SELECT han_chon FROM viec_bao_ph WHERE id = ?', id).han_chon as string | null;
  const theCho = (loai: string, id: number) => mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_loai = ? AND doi_tuong_id = ? AND trang_thai = 'cho'`, `viec:${loai}`, id);
  const theMoi = (loai: string, id: number) => mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_loai = ? AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, `viec:${loai}`, id);
  const tin = (uid: number, like: string) => mot(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND title LIKE ?`, uid, like).n as number;

  await checkAsync('N119-1 · người nhận giao tay: sửa hạn 403 → đề nghị → thẻ → Head duyệt → hạn đổi; chuyển việc vẫn được', () => thu(async () => {
    const sid = moiEm(); const id = baoPh(sid);
    gv.doiPhuTrach(tvv, 'bao_ph', id, { userId: admin.userId, phuTrachCu: null });   // TVV (người theo luật) giao cho Admin
    const k = gv.xemGiaoViec(admin, 'bao_ph', id);
    assert(k.coTheSuaHan === false && k.deNghiHan === true && k.hanDeNghi === null, `khối người nhận: chỉ đề nghị (${k.coTheSuaHan}, ${k.deNghiHan})`);
    const h1 = addDays(TODAY, 6);
    assert(await ma(() => gv.suaHan(admin, 'bao_ph', id, { han: h1, hanCu: null })) === 403, 'người nhận sửa hạn → 403');
    assert(/Đề nghị hạn mới/.test(loiCua(() => gv.suaHan(admin, 'bao_ph', id, { han: h1, hanCu: null }))), 'lỗi có gợi ý "Đề nghị hạn mới"');
    assert(await ma(() => gv.chanDeNghiHan(admin, 'bao_ph', id)) === 403, 'đường cũ /y-thuc/bao-ph/:id/han cũng chặn');
    assert(hanChon(id) === null, 'hạn chưa đổi');
    /* Đề nghị: thiếu lý do 400 · trùng hạn hiện tại 400 · đúng → thẻ. */
    assert(await ma(() => dn.deNghiHan(admin, 'bao_ph', id, { han: h1, lyDo: '' })) === 400, 'thiếu lý do → 400');
    assert(await ma(() => dn.deNghiHan(admin, 'bao_ph', id, { han: k.han, lyDo: 'Trùng' })) === 400, 'trùng hạn hiện tại → 400');
    const k2 = dn.deNghiHan(admin, 'bao_ph', id, { han: h1, lyDo: 'PH đi công tác, hẹn gọi tuần sau' });
    assert(k2.hanDeNghi?.han === h1 && k2.hanDeNghi?.cuaToi === true, 'khối hiện hạn đề nghị đang chờ');
    const the = theCho('bao_ph', id);
    assert(the && the.nguoi_xin === admin.userId && the.phan_loai === 'cong-viec' && the.hoc_vien_id === sid, 'thẻ Chờ duyệt đúng người, đúng em');
    assert(await ma(() => dn.deNghiHan(admin, 'bao_ph', id, { han: addDays(TODAY, 7), lyDo: 'Lần hai' })) === 409, 'đã có thẻ chờ → 409');
    assert(tin(ql.userId, `Việc mới · Duyệt đề nghị đổi hạn · ${JSON.parse(the.du_lieu).tieuDe}`) === 1, 'N508: Head một tin cho đề nghị đổi hạn');
    const theHop = yc.hopChoDuyet(ql, {}).the.find((x: any) => x.id === the.id);
    assert(theHop && /Đổi hạn/.test(theHop.tieuDe) && theHop.coTheDuyet !== false, 'thẻ ở hộp của Head');
    assert(!yc.hopChoDuyet(P.cpManager, {}).the.some((x: any) => x.id === the.id), 'Head chi nhánh khác không thấy thẻ');
    /* Head duyệt → hạn đổi + lịch sử; PR-TB2: người theo dõi (TVV) không tin. */
    yc.duyetYeuCau(ql, the.id);
    assert(hanChon(id) === h1, `Head duyệt → hạn đổi (${hanChon(id)})`);
    assert(theMoi('bao_ph', id).trang_thai === 'duyet', 'thẻ đã duyệt');
    assert(gv.xemGiaoViec(admin, 'bao_ph', id).lichSu.some((l: any) => l.truong === 'han' && l.moi === h1), 'lịch sử hạn');
    assert(tin(tvv.userId, 'Đổi hạn · %') === 0, 'PR-TB2 (N209 4.4): đổi hạn là nhật ký với người theo dõi (TVV)');
    assert(tin(admin.userId, '%Đề nghị đổi hạn%Đã duyệt%') === 1, 'người đề nghị nhận kết quả');
    /* Người nhận vẫn chuyển việc cho người khác (N119 ①). */
    assert(await ma(() => gv.doiPhuTrach(admin, 'bao_ph', id, { userId: admin2.userId, phuTrachCu: admin.userId })) === 200, 'người nhận chuyển việc → 200');
  }));

  await checkAsync('N119-2 · từ chối giữ hạn + báo người đề nghị · rút · việc xong → thẻ tự đóng', () => thu(async () => {
    const sid = moiEm(); const id = baoPh(sid);
    gv.doiPhuTrach(ql, 'bao_ph', id, { userId: admin.userId, phuTrachCu: null });
    dn.deNghiHan(admin, 'bao_ph', id, { han: addDays(TODAY, 8), lyDo: 'Chờ PH trả lời' });
    yc.tuChoiYeuCau(ql, theCho('bao_ph', id).id, 'Gọi lại trong tuần này');
    assert(hanChon(id) === null && theMoi('bao_ph', id).trang_thai === 'tu_choi', 'từ chối: hạn giữ');
    assert(tin(admin.userId, '%Đề nghị đổi hạn%Bị từ chối%') === 1, 'người đề nghị nhận lý do từ chối');
    assert(gv.xemGiaoViec(admin, 'bao_ph', id).hanDeNghi === null, 'không còn thẻ chờ trên khối');
    /* Rút. */
    dn.deNghiHan(admin, 'bao_ph', id, { han: addDays(TODAY, 9), lyDo: 'Lần hai' });
    yc.rutYeuCau(admin, theCho('bao_ph', id).id);
    assert(!theCho('bao_ph', id) && hanChon(id) === null, 'rút: thẻ đóng, hạn giữ');
    /* Việc kết thúc → thẻ tự đóng khi quét. */
    dn.deNghiHan(admin, 'bao_ph', id, { han: addDays(TODAY, 9), lyDo: 'Lần ba' });
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`).run(id);
    conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`).run();
    xoaNho();
    yc.quetYeuCau(TODAY);
    xoaNho();
    const sau = theMoi('bao_ph', id);
    assert(sau.trang_thai === 'tu_dong' && sau.ly_do_dong === 'Việc đã kết thúc', `việc xong → thẻ tự đóng (${sau.trang_thai})`);
  }));

  await checkAsync('N119-3 · người giao / người theo luật / Head đổi hạn thẳng 200', () => thu(async () => {
    const sid = moiEm(); const id = baoPh(sid);
    gv.doiPhuTrach(tvv, 'bao_ph', id, { userId: admin.userId, phuTrachCu: null });
    assert(gv.xemGiaoViec(tvv, 'bao_ph', id).coTheSuaHan === true, 'người giao: sửa thẳng');
    gv.suaHan(tvv, 'bao_ph', id, { han: addDays(TODAY, 4), hanCu: null });
    assert(hanChon(id) === addDays(TODAY, 4), 'người giao (TVV) đổi thẳng');
    gv.suaHan(ql, 'bao_ph', id, { han: addDays(TODAY, 5), hanCu: addDays(TODAY, 4) });
    assert(hanChon(id) === addDays(TODAY, 5), 'Head đổi thẳng');
    /* Việc không giao tay: người giữ theo luật (TVV) đổi thẳng như cũ. */
    const id2 = baoPh(moiEm());
    gv.suaHan(tvv, 'bao_ph', id2, { han: addDays(TODAY, 3), hanCu: null });
    assert(hanChon(id2) === addDays(TODAY, 3) && gv.xemGiaoViec(tvv, 'bao_ph', id2).deNghiHan === false, 'người giữ theo luật: đổi thẳng, không đề nghị');
    assert(await ma(() => dn.deNghiHan(tvv, 'bao_ph', id2, { han: addDays(TODAY, 4), lyDo: 'Thử' })) === 403, 'người đổi thẳng được không gửi đề nghị (403)');
  }));

  await checkAsync('N119-4 · Vận hành: người được giao đề nghị, người tạo / người giữ việc cha / Head đổi thẳng', () => thu(async () => {
    const a = taiKhoan('vha', 'consultant'); const b = taiKhoan('vhb', 'consultant');
    const cha = mg.createMgmtTask(ql, { title: 'N119 việc VH', branchId: MB, assigneeUserId: a.userId, due: addDays(TODAY, 5) });
    const d0 = mg.mgmtTaskDetail(a, cha.id);
    assert(d0.viewer.canSuaHan === false && d0.viewer.deNghiHan === true, 'người được giao: chỉ đề nghị');
    assert(await ma(() => mg.editMgmtTask(a, cha.id, { due: addDays(TODAY, 9) })) === 403, 'người được giao đổi hạn → 403');
    mg.editMgmtTask(a, cha.id, { theoDoiIds: [] });   // trường khác của người được giao giữ như cũ
    dn.deNghiHan(a, 'van_hanh', cha.id, { han: addDays(TODAY, 9), lyDo: 'Chờ nhà cung cấp' });
    assert(mg.mgmtTaskDetail(a, cha.id).viewer.hanDeNghi?.han === addDays(TODAY, 9), 'chi tiết hiện hạn đề nghị');
    yc.duyetYeuCau(ql, theCho('van_hanh', cha.id).id);
    assert(mot('SELECT due_date FROM tasks WHERE id = ?', cha.id).due_date === addDays(TODAY, 9), 'Head duyệt → hạn VH đổi');
    mg.editMgmtTask(ql, cha.id, { due: addDays(TODAY, 10) });
    /* Việc con: người giữ việc cha (a) chia cho b — b đề nghị, a đổi thẳng. */
    const con = mg.createMgmtTask(a, { title: 'N119 việc con', parentTaskId: cha.id, assigneeUserId: b.userId, due: addDays(TODAY, 3) });
    assert(await ma(() => mg.editMgmtTask(b, con.id, { due: addDays(TODAY, 4) })) === 403, 'người nhận việc con đổi hạn → 403');
    mg.editMgmtTask(a, con.id, { due: addDays(TODAY, 4) });
    assert(mot('SELECT due_date FROM tasks WHERE id = ?', con.id).due_date === addDays(TODAY, 4), 'người giữ việc cha đổi thẳng');
  }));

  await checkAsync('N119-5 · Vận hành: người được giao chuyển việc (người nhận hợp lệ) → theo dõi tiếp, lịch sử, Hoàn tác; không đổi trường khác', () => thu(async () => {
    const a = taiKhoan('cva', 'consultant'); const b = taiKhoan('cvb', 'consultant'); const c = taiKhoan('cvc', 'consultant');
    const v = mg.createMgmtTask(ql, { title: 'N119 chuyển việc VH', branchId: MB, assigneeUserId: a.userId, due: addDays(TODAY, 5) });
    assert(mg.mgmtTaskDetail(a, v.id).viewer.canDoiNguoi === true, 'người được giao: cờ đổi người');
    assert(await ma(() => mg.editMgmtTask(a, v.id, { assigneeUserId: null })) === 400, 'chuyển cho "chưa giao" → 400');
    const khoa = taiKhoan('cvkhoa', 'consultant'); conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(khoa.userId);
    assert(await ma(() => mg.editMgmtTask(a, v.id, { assigneeUserId: khoa.userId })) === 400, 'N287: người nhận bị khoá → 400 (chi nhánh khác thì được, N287-2)');
    assert(await ma(() => mg.editMgmtTask(a, v.id, { assigneeUserId: b.userId, taskType: 'in_period' })) === 403, 'kèm trường quản lý → 403 (N167: tên / mô tả người phụ trách sửa được)');
    const d = mg.editMgmtTask(a, v.id, { assigneeUserId: b.userId });
    assert(mot('SELECT assignee_user_id FROM tasks WHERE id = ?', v.id).assignee_user_id === b.userId, 'người được giao chuyển việc → 200');
    assert(d.theoDoi.some((x: any) => x.id === a.userId), 'người chuyển việc vào theo dõi');
    assert(!!mot(`SELECT 1 FROM task_history WHERE task_id = ? AND field = 'assignee_user_id' AND new_value = ?`, v.id, String(b.userId)), 'lịch sử đổi người');
    assert(await ma(() => mg.editMgmtTask(c, v.id, { assigneeUserId: c.userId })) === 403, 'người không liên quan đổi → 403');
    mg.editMgmtTask(a, v.id, { hoanTacGiao: true });
    assert(mot('SELECT assignee_user_id FROM tasks WHERE id = ?', v.id).assignee_user_id === a.userId, 'Hoàn tác về người cũ');
  }));
}
