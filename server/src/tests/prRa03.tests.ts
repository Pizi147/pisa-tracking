/**
 * PHÉP KIỂM PR-03 (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-03): việc tay —
 *  K3-01 người giao duyệt / từ chối đề nghị hạn, Hoàn tác duyệt (thẻ về chờ, hạn về cũ; hạn đã đổi sau duyệt → 409) · K3-04 tên người duyệt (`choTen`) ·
 *  K3-02 sửa hạn tay → thẻ đóng + chuông rời · K3-06 dòng "Duyệt hạn" có tên việc + người đề nghị, không vào số việc đang làm ·
 *  K3-11 người giao có "Dừng việc" · K3-10 người giao thấy việc đã xoá ở Lưu trữ › Đã xoá (một danh sách nhiều loại) · K3-22 việc đã xoá → 404 đúng chữ.
 * Mọi ca chạy trong giao dịch cuộn lại.
 */
export async function runPrRa03Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const dn: any = await import('../worklist/deNghiHan.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { demDongViec } = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-03 · việc tay: đề nghị hạn trọn vòng, Dừng việc của người giao, Đã xoá');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown) => { try { xoaNho(); fn(); return ''; } catch (e: any) { return String(e.message); } finally { xoaNho(); } };
  let soTk = 0;
  const tk = (ten: string, role = 'consultant', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `ra03.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-ra03-${ten}`, fullName: `RA03 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const ai = (u: any) => { xoaNho(); return loadPrincipal(u.userId); };
  const han = (id: number) => mot('SELECT due_date FROM tasks WHERE id = ?', id).due_date as string | null;
  const theCho = (id: number) => mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_loai = 'viec:van_hanh' AND doi_tuong_id = ? AND trang_thai = 'cho'`, id);
  /** Việc tay TVV giao TVV + một đề nghị hạn đang chờ người giao. */
  const viecCoDeNghi = (k: string) => {
    const giao = tk(`${k}g`); const a = tk(`${k}a`);
    const v = mg.createMgmtTask(giao, { title: `Việc ${k}`, assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    dn.deNghiHan(ai(a), 'van_hanh', v.id, { han: addDays(TODAY, 8), lyDo: 'Chờ PH' });
    return { giao, a, v, the: theCho(v.id) };
  };

  check('RA03-1 · K3-01 + K3-04: chi tiết việc cho người giao cờ Duyệt + tên người duyệt (`choTen`); người giao duyệt, người ngoài 403; Hoàn tác duyệt → hạn cũ, thẻ về chờ', () => thu(() => {
    const { giao, a, v, the } = viecCoDeNghi('d');
    const ngoai = tk('dn');
    assert(the, 'có thẻ đang chờ');
    const ct = mg.mgmtTaskDetail(ai(a), v.id);
    assert(ct.viewer.hanDeNghi?.choTen === 'RA03 DG', `người đề nghị thấy tên người duyệt: ${JSON.stringify(ct.viewer.hanDeNghi)}`);
    assert(mg.mgmtTaskDetail(ai(giao), v.id).viewer.canDuyetHan === true, 'người giao có cờ Duyệt hạn');
    assert(ma(() => yc.duyetYeuCau(ai(ngoai), the.id)) === 403, 'người ngoài duyệt → 403');
    yc.duyetYeuCau(ai(giao), the.id);
    assert(han(v.id) === addDays(TODAY, 8), 'duyệt → hạn đổi');
    yc.huyQuyetDinh(ai(giao), the.id);
    assert(han(v.id) === addDays(TODAY, 4), `Hoàn tác duyệt → hạn cũ: ${han(v.id)}`);
    assert(theCho(v.id)?.id === the.id, 'Hoàn tác duyệt → thẻ về chờ');
    /* Từ chối rồi Hoàn tác: hạn không đổi, thẻ về chờ. */
    yc.tuChoiYeuCau(ai(giao), the.id, 'Giữ hạn cũ');
    assert(han(v.id) === addDays(TODAY, 4) && !theCho(v.id), 'từ chối → hạn giữ, thẻ rời chờ');
    yc.huyQuyetDinh(ai(giao), the.id);
    assert(theCho(v.id)?.id === the.id, 'Hoàn tác từ chối → thẻ về chờ');
  }));

  check('RA03-2 · K3-01: hạn đã đổi sau khi duyệt → Hoàn tác 409, hạn mới giữ nguyên', () => thu(() => {
    const { giao, v, the } = viecCoDeNghi('h');
    yc.duyetYeuCau(ai(giao), the.id);
    mg.editMgmtTask(ai(giao), v.id, { due: addDays(TODAY, 12) });
    assert(ma(() => yc.huyQuyetDinh(ai(giao), the.id)) === 409, 'hạn đã đổi → 409');
    assert(loiCua(() => yc.huyQuyetDinh(ai(giao), the.id)).includes('Hạn đã đổi sau khi duyệt'), 'câu 409 nói bước tiếp');
    assert(han(v.id) === addDays(TODAY, 12), 'hạn mới giữ nguyên');
  }));

  check('RA03-3 · K3-02: người giao sửa hạn tay khi có đề nghị chờ → thẻ đóng (tu_dong) + chuông đề nghị rời; duyệt qua hộp không tự đóng nhầm', () => thu(() => {
    const { giao, v, the } = viecCoDeNghi('s');
    assert(mot(`SELECT COUNT(*) AS n FROM notifications WHERE dedup_key = ? AND read_at IS NULL`, `de-nghi-han:${the.id}`).n === 1, 'có chuông đề nghị');
    mg.editMgmtTask(ai(giao), v.id, { due: addDays(TODAY, 6) });
    const sau = mot('SELECT trang_thai, ly_do_dong FROM yeu_cau_duyet WHERE id = ?', the.id);
    assert(sau.trang_thai === 'tu_dong' && sau.ly_do_dong === 'Hạn đã được sửa trực tiếp', `thẻ đóng: ${JSON.stringify(sau)}`);
    assert(mot(`SELECT COUNT(*) AS n FROM notifications WHERE dedup_key = ? AND read_at IS NULL`, `de-nghi-han:${the.id}`).n === 0, 'chuông đề nghị rời');
    assert(!gv.viecGiaoChoToi(ai(giao), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v.id}`), 'hết dòng "Duyệt hạn"');
    assert(mg.mgmtTaskDetail(ai(giao), v.id).viewer.hanDeNghi == null, 'panel hết dòng đề nghị');
    /* Duyệt qua hộp (sửa hạn từ thẻ) không đóng thẻ thành tu_dong. */
    const b = viecCoDeNghi('s2');
    yc.duyetYeuCau(ai(b.giao), b.the.id);
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', b.the.id).trang_thai === 'duyet', 'duyệt qua hộp: thẻ "duyet"');
  }));

  check('RA03-4 · K3-06: dòng "Duyệt hạn" — tên việc ở tiêu đề (không bị gọt như tên HV), dòng phụ "{người đề nghị} đề nghị hạn dd/mm"; không vào số việc đang làm', () => thu(() => {
    const { giao, v } = viecCoDeNghi('c');
    const ds = gv.viecGiaoChoToi(ai(giao), { today: TODAY, vanHanh: true });
    const d = ds.find((it: any) => it.key === `mgmt-han:${v.id}`);
    assert(d && d.studentName === '' && d.tieuDe.includes('Việc c'), `tiêu đề có tên việc, không tên HV: ${JSON.stringify(d && { s: d.studentName, t: d.tieuDe })}`);
    assert(d.contextLabel.startsWith('RA03 CA đề nghị hạn'), `dòng phụ có người đề nghị: ${d.contextLabel}`);
    const dem = demDongViec([d, { ...d, key: 'mgmt:1', urgency: 'normal' }] as any);
    assert(dem.n === 1, `dòng Duyệt hạn không vào số việc: ${JSON.stringify(dem)}`);
  }));

  /* N273 c15: việc tay không còn Dừng hẳn — người giao giao nhầm thì Xoá (Hoàn tác + khôi phục). */
  check('RA03-5 · K3-11 → N273 c15: việc tay (TVV giao) không có "Dừng việc"; người giao Xoá được; người ngoài 403', () => thu(() => {
    const giao = tk('kg'); const a = tk('ka'); const ngoai = tk('kn');
    const v = mg.createMgmtTask(giao, { title: 'Gửi phiếu', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const vw = mg.mgmtTaskDetail(ai(giao), v.id).viewer;
    assert(vw.canDung === false && vw.canUpdate === false && vw.canXoa === true, `người giao: canDung ${vw.canDung}, canUpdate ${vw.canUpdate}, canXoa ${vw.canXoa}`);
    assert(mg.mgmtTaskDetail(ai(a), v.id).viewer.canDung === false, 'người phụ trách không còn Dừng hẳn');
    assert(ma(() => mg.mgmtTaskDetail(ai(ngoai), v.id)) === 403, 'người ngoài không mở được việc');
    assert(ma(() => mg.updateMgmtTask(ai(ngoai), v.id, { progress: 'stopped', reason: 'x' })) === 403, 'người ngoài Dừng → 403');
    assert(ma(() => mg.updateMgmtTask(ai(giao), v.id, { progress: 'stopped', reason: 'Giao nhầm người' })) === 400, 'người giao Dừng hẳn → 400');
    assert(mot('SELECT progress FROM tasks WHERE id = ?', v.id).progress !== 'stopped', 'việc không bị dừng');
  }));

  check('RA03-6 · K3-10 + K3-22: người giao (TVV) thấy việc đã xoá ở Lưu trữ › Đã xoá (một danh sách học viên + việc, số tab cùng tập); GET việc đã xoá → 404 "Việc đã xoá"', () => thu(() => {
    const giao = tk('xg'); const a = tk('xa');
    const v = mg.createMgmtTask(giao, { title: 'Việc xoá nhầm', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const { thungRacId } = mg.xoaViec(ai(giao), v.id);
    const ds = rac.danhSachRac(ai(giao), ['hoc_vien', 'viec']);
    assert(ds.find((m: any) => m.id === thungRacId)?.khoiPhucDuoc === true, 'người giao thấy + khôi phục được việc đã xoá');
    assert(rac.demRac(ai(giao), ['hoc_vien', 'viec']).n === ds.length, 'số tab = số dòng');
    assert(rac.demRac(P.admin, ['hoc_vien', 'viec']).n >= rac.demRac(P.admin, 'hoc_vien').n + 1, 'Quản trị: đếm cả việc');
    assert(!rac.danhSachRac(ai(a), ['viec']).some((m: any) => m.id === thungRacId), 'người phụ trách (không phải người giao) không thấy');
    assert(ma(() => mg.mgmtTaskDetail(ai(giao), v.id)) === 404 && loiCua(() => mg.mgmtTaskDetail(ai(giao), v.id)) === 'Việc đã xoá — xem ở Đã xoá.', 'việc đã xoá → 404 đúng chữ');
    assert(loiCua(() => mg.mgmtTaskDetail(ai(giao), 99999999)) === 'Không tìm thấy công việc.', 'id không có → câu cũ');
    /* Cổng khu Công việc (TVV không có quyền khu): chỉ người đã xoá được GET qua để thấy câu 404 — người khác vẫn 403 vai. */
    assert(mg.toiDaXoaViec(ai(giao), v.id) === true && mg.toiDaXoaViec(ai(a), v.id) === false && mg.toiDaXoaViec(ai(giao), 99999999) === false, 'cổng: chỉ người xoá qua');
  }));

  check('RA03-7 · PTA rà #2982: mã việc không dùng lại mã trong Đã xoá — xoá A → tạo B → khôi phục A: cả hai còn, mã khác nhau; mã cũ đã bị chiếm (dữ liệu cũ) → khôi phục cấp mã mới + báo', () => thu(() => {
    const giao = tk('mg'); const a = tk('ma');
    const maCua = (id: number) => mot('SELECT code FROM tasks WHERE id = ?', id)?.code as string | undefined;
    const A = mg.createMgmtTask(giao, { title: 'Việc A', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const maA = maCua(A.id)!;
    const { thungRacId } = mg.xoaViec(ai(giao), A.id);
    const B = mg.createMgmtTask(giao, { title: 'Việc B', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    assert(maCua(B.id) !== maA, `việc mới không nhận lại mã ${maA} của việc trong Đã xoá`);
    const kq = rac.khoiPhucRac(ai(giao), thungRacId);
    assert(maCua(kq.doiTuongId) === maA && maCua(B.id) !== maA && kq.maMoi === undefined, 'khôi phục A: giữ mã cũ, B còn nguyên, không báo mã mới');
    /* Dữ liệu cũ (xoá trước bản sửa): mã của việc đã xoá đã bị việc khác chiếm → khôi phục cấp mã mới, không 409. */
    const C = mg.createMgmtTask(giao, { title: 'Việc C', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const maC = maCua(C.id)!;
    const xoaC = mg.xoaViec(ai(giao), C.id).thungRacId;
    conn.prepare('UPDATE tasks SET code = ? WHERE id = ?').run(maC, B.id);
    const kqC = rac.khoiPhucRac(ai(giao), xoaC);
    assert(maCua(B.id) === maC && maCua(kqC.doiTuongId) !== maC && kqC.maMoi === maCua(kqC.doiTuongId), 'mã bị chiếm → việc về với mã mới, trả maMoi');
  }));
}
