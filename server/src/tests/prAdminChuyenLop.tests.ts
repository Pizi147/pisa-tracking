/**
 * N143 (chủ SP 06/12, F11 · F12): Admin vận hành chi nhánh — Chuyển lớp (ra / sửa / huỷ quyết định) và Tạm dừng / Kết thúc học (một em + hàng loạt) TRONG chi nhánh
 * mình, quyền hẹp suy từ vai (không `class.edit` / `cycle.edit`): không chốt lộ trình, không Quay lại học, không Xoá HV. Chủ SP 07/12: lớp đích chi nhánh khác ĐƯỢC
 * (gợi ý cùng chi nhánh trước), Huỷ chuyển lớp (lẻ + hàng loạt) ĐƯỢC.
 * Admin chi nhánh khác: 403 ở mọi đường. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrAdminChuyenLopTests(t: any) {
  const { check, assert, conn, P } = t;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const qcl: any = await import('../classes/quyenChuyenLop.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const tt: any = await import('../students/trangThaiHv.ts');
  const classes: any = await import('../classes/classes.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN143 ADMIN CHI NHÁNH · Chuyển lớp + Tạm dừng / Kết thúc trong chi nhánh · khác chi nhánh 403');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e.status ?? 500; } };
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const emCua = (code: string, n = 1) => all(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active'
    AND s.status = 'active' AND s.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')
    ORDER BY e.student_id LIMIT ?`, lop(code), n).map((r) => r.id as number);
  const adMb = () => loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'office_admin' AND b.code = 'MB' AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).id);
  const adKhac = () => loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'office_admin' AND b.code != 'MB' AND ur.user_id NOT IN (SELECT ur2.user_id FROM user_roles ur2 JOIN branches b2 ON b2.id = ur2.branch_id WHERE b2.code = 'MB')
    ORDER BY ur.user_id LIMIT 1`).id);
  const raMot = (p: any, sid: number, den: string) => {
    const nguon = llt.lopHienTaiCua(sid).class_id as number;
    const tuan = llt.xemChuyenLop(P.mbManager, sid).tuanChon[1];
    return lenh.raLenh(p, { lopNguonId: nguon, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop(den), lyDo: 'Thử Admin' })] });
  };
  const lenhCho = (sid: number) => one(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);

  check('ADCL-1 · Admin MB chuyển lớp MB FT 101 → MB FT 102: xem trước, ra, sửa, huỷ được; ô lớp đích: lớp MB trước, chi nhánh khác sau', () => thu(() => {
    const ad = adMb();
    const [a] = emCua('MB FT 101');
    assert(llt.xemChuyenLop(ad, a), 'Admin MB xem trước chuyển lớp');
    const ds = llt.lopDichChoChuyen(ad, a).lop as any[];
    const mb = one(`SELECT id FROM branches WHERE code = 'MB'`).id;
    const laMb = ds.map((l) => l.chiNhanhId === mb);
    assert(laMb.includes(true) && laMb.includes(false) && laMb.indexOf(false) > laMb.lastIndexOf(true), `MB trước, CN khác sau: ${JSON.stringify(ds.map((l) => l.code))}`);
    const r = raMot(ad, a, 'MB FT 102');
    assert(r.ok.includes(a) && !r.failed.length, `ra lệnh: ${JSON.stringify(r)}`);
    const l = lenhCho(a);
    assert(l && l.lop_dich_id === lop('MB FT 102'), 'lệnh chờ đúng lớp đích');
    lenh.suaLenh(ad, l.id, { lyDo: 'Sửa lý do' });
    lenh.huyLenh(ad, l.id);
    assert(!lenhCho(a), 'Admin MB huỷ được quyết định mình ra');
  }));

  check('ADCL-2 · Admin MB chuyển HV MB sang lớp chi nhánh khác (chủ SP 07/12): được', () => thu(() => {
    const [a] = emCua('MB FT 101');
    const r = raMot(adMb(), a, 'CP FT 110');
    assert(r.ok.includes(a) && !r.failed.length && lenhCho(a)?.lop_dich_id === lop('CP FT 110'), JSON.stringify(r));
  }));

  check('ADCL-3 · Admin chi nhánh khác: 403 ở xem trước, ô lớp đích, ra / sửa / huỷ quyết định, route chuyển (duocChuyenLop)', () => thu(() => {
    const ak = adKhac();
    const [a] = emCua('MB FT 101');
    assert(ma(() => llt.xemChuyenLop(ak, a)) === 403, 'xem trước 403');
    assert(ma(() => raMot(ak, a, 'MB FT 102')) === 403, 'ra lệnh 403');
    assert(!qcl.duocChuyenLop(ak, lop('MB FT 101')), 'route /students/:id/transfer dùng duocChuyenLop');
    raMot(P.mbManager, a, 'MB FT 102');
    const l = lenhCho(a);
    assert(ma(() => lenh.suaLenh(ak, l.id, { lyDo: 'x' })) === 403, 'sửa 403');
    assert(ma(() => lenh.huyLenh(ak, l.id)) === 403, 'huỷ 403');
    assert(!!lenhCho(a), 'lệnh còn chờ');
  }));

  check('ADCL-4 · Admin MB không có quyền Head: không class.edit / cycle.edit, không chốt lộ trình; cờ lớp coTheChuyenLop + coTheTamDung bật, coTheChuyenTiep tắt', () => thu(() => {
    const ad = adMb();
    const ft = lop('MB FT 101');
    assert(!can(ad, PERMISSIONS.CLASS_EDIT, { classId: ft }) && !can(ad, PERMISSIONS.CYCLE_EDIT, { classId: ft }), 'không class.edit / cycle.edit');
    assert(!qcl.coTheChotLoTrinh(ad, ft) && !qcl.coTheRaLenh(ad, ft), 'không chốt lộ trình, không quyền Head bàn giao');
    const v = classes.classOverview(ad, ft).viewer;
    assert(v.coTheChuyenLop === true && v.coTheTamDung === true && v.coTheChuyenTiep === false, JSON.stringify(v));
    const vk = classes.classOverview(P.mbManager, lop('MB FOU 12')).viewer;
    assert(vk.coTheTamDung === true, 'Head: coTheTamDung');
  }));

  check('ADCL-5 · Admin MB Tạm dừng / Kết thúc / Huỷ chuyển lớp hàng loạt (lớp FT + lớp thường) + Hoàn tác; Xoá / Lưu trữ / Học lại vẫn ngoài phạm vi', () => thu(() => {
    const ad = adMb();
    const [a, b] = emCua('MB FT 101', 2);
    const [c] = emCua('MB FOU 12');
    const xt = hl.xemTruoc(ad, { viec: 'tam-dung', studentIds: [a, b] });
    assert(xt.tong.duoc === 2, `xem trước: ${JSON.stringify(xt.rows)}`);
    const k1 = hl.chay(ad, { viec: 'tam-dung', studentIds: [a, b] });
    assert(k1.ok.length === 2 && !k1.failed.length, JSON.stringify(k1));
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'inactive', 'em a tạm dừng');
    const h1 = hl.chay(ad, { viec: 'hoan-tac-tam-dung', studentIds: [a, b] });
    assert(h1.ok.length === 2, `hoàn tác tạm dừng: ${JSON.stringify(h1)}`);
    const k2 = hl.chay(ad, { viec: 'ket-thuc', studentIds: [c] });
    assert(k2.ok.length === 1 && one('SELECT status FROM students WHERE id = ?', c).status === 'finished', `kết thúc lớp thường: ${JSON.stringify(k2)}`);
    const h2 = hl.chay(ad, { viec: 'hoan-tac-ket-thuc', studentIds: [c] });
    assert(h2.ok.length === 1 && one('SELECT status FROM students WHERE id = ?', c).status === 'active', `hoàn tác kết thúc: ${JSON.stringify(h2)}`);
    raMot(P.mbManager, a, 'MB FT 102');   // chủ SP 07/12: Admin Huỷ chuyển lớp được (quyết định giữa khoá của Head)
    const hu = hl.chay(ad, { viec: 'huy-lenh', studentIds: [a], lyDo: 'Đổi ý' });
    assert(hu.ok.length === 1 && !lenhCho(a), `huỷ chuyển lớp: ${JSON.stringify(hu)}`);
    const kp = hl.chay(ad, { viec: 'khoi-phuc-lenh', studentIds: [a] });
    assert(kp.ok.length === 1 && !!lenhCho(a), `khôi phục: ${JSON.stringify(kp)}`);
    for (const viec of ['xoa', 'luu-tru', 'hoc-lai']) {
      assert(ma(() => hl.xemTruoc(ad, { viec, studentIds: [a] })) === 403, `${viec}: xem trước 403`);
    }
  }));

  check('ADCL-6 · Admin MB Tạm dừng một em (hồ sơ / ⋯ dòng) được; Quay lại học thì không; em có quyết định chuyển lớp chờ của Head → huỷ cùng lúc', () => thu(() => {
    const ad = adMb();
    const [a, b] = emCua('MB FT 101', 2);
    tt.doiTrangThai(ad, a, { status: 'inactive', reason: 'Thử' });
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'inactive', 'tạm dừng một em');
    assert(ma(() => tt.doiTrangThai(ad, a, { status: 'active' })) === 403, 'Quay lại học: 403');
    raMot(P.mbManager, b, 'MB FT 102');
    const k = hl.chay(ad, { viec: 'tam-dung', studentIds: [b], huyLenh: true });
    assert(k.ok.length === 1 && !lenhCho(b), `huỷ lệnh cùng lúc: ${JSON.stringify(k)}`);
  }));

  check('ADCL-7 · Admin chi nhánh khác: Tạm dừng / Kết thúc một em + hàng loạt 403, em MB không đổi', () => thu(() => {
    const ak = adKhac();
    const [a] = emCua('MB FT 101');
    assert(ma(() => hl.xemTruoc(ak, { viec: 'tam-dung', studentIds: [a] })) === 403, 'xem trước 403');
    assert(ma(() => hl.chay(ak, { viec: 'ket-thuc', studentIds: [a] })) === 403, 'hàng loạt 403');
    assert(ma(() => tt.doiTrangThai(ak, a, { status: 'inactive' })) === 403, 'một em 403');
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'active', 'em không đổi');
  }));
}
