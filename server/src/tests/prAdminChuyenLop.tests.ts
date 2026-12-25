/**
 * N143 (chủ SP 06/12, F11 · F12): Admin vận hành chi nhánh — Chuyển lớp (ra / sửa / huỷ quyết định) và Tạm dừng / Kết thúc học (một em + hàng loạt) TRONG chi nhánh
 * mình, quyền hẹp suy từ vai (không `class.edit` / `cycle.edit`): không chốt lộ trình, không Quay lại học, không Xoá HV. Chủ SP 07/12: lớp đích chi nhánh khác ĐƯỢC
 * (gợi ý cùng chi nhánh trước), Huỷ chuyển lớp (lẻ + hàng loạt) ĐƯỢC.
 * Admin chi nhánh khác: 403 ở mọi đường. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrAdminChuyenLopTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const qcl: any = await import('../classes/quyenChuyenLop.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const tt: any = await import('../students/trangThaiHv.ts');
  const classes: any = await import('../classes/classes.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const profile: any = await import('../students/profile.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const students: any = await import('../students/students.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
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

  /** POST thật qua máy chủ (phiên demo theo người dùng, mẫu prCl / prOv8b) — chỉ dùng cho đường bị 403 (không ghi gì). */
  const postThat = async (userId: number, url: string, body: unknown) => {
    const may = createApp().listen(0);
    try {
      const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
      const cookie = (s.headers.get('set-cookie') ?? '').split(';')[0];
      return (await fetch(`${goc}${url}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) })).status;
    } finally { may.close(); }
  };

  await checkAsync('ADCL-3 · Admin chi nhánh khác: 403 ở xem trước, ô lớp đích, ra / sửa / huỷ quyết định, POST /students/:id/transfer (gọi thật, không ghi)', async () => {
    const ak = adKhac();
    const [a] = emCua('MB FT 101');
    assert(ma(() => llt.xemChuyenLop(ak, a)) === 403, 'xem trước 403');
    assert(ma(() => raMot(ak, a, 'MB FT 102')) === 403, 'ra lệnh 403');
    const st = await postThat(ak.userId, `/students/${a}/transfer`, { toClassId: lop('MB FT 102'), lyDo: 'Thử Admin khác' });
    assert(st === 403 && !lenhCho(a), `route transfer: ${st}`);
    thu(() => {
      raMot(P.mbManager, a, 'MB FT 102');
      const l = lenhCho(a);
      assert(ma(() => lenh.suaLenh(ak, l.id, { lyDo: 'x' })) === 403, 'sửa 403');
      assert(ma(() => lenh.huyLenh(ak, l.id)) === 403, 'huỷ 403');
      assert(!!lenhCho(a), 'lệnh còn chờ');
    });
  });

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

  check('ADCL-5 · Admin MB Tạm dừng / Kết thúc / Huỷ chuyển lớp hàng loạt (lớp FT + lớp thường) + Hoàn tác; Xoá / Lưu trữ vẫn ngoài phạm vi (N224: Học lại được)', () => thu(() => {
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
    /* N224 (chủ SP 15/12): Admin chi nhánh thuộc nhóm xử lý Lưu trữ — Học lại hàng loạt được (trước: 403); Xoá / Lưu trữ vẫn ngoài phạm vi. */
    assert(ma(() => hl.xemTruoc(ad, { viec: 'hoc-lai', studentIds: [a] })) === null, 'hoc-lai: xem trước được (N224)');
    for (const viec of ['xoa', 'luu-tru']) {
      assert(ma(() => hl.xemTruoc(ad, { viec, studentIds: [a] })) === 403, `${viec}: xem trước 403`);
    }
  }));

  check('ADCL-6 · Admin MB Tạm dừng một em (hồ sơ / ⋯ dòng) được; N224: Quay lại học cũng được; em có quyết định chuyển lớp chờ của Head: Tạm dừng giữ (N273 c1), Kết thúc học huỷ cùng lúc', () => thu(() => {
    const ad = adMb();
    const [a, b, c] = emCua('MB FT 101', 3);
    tt.doiTrangThai(ad, a, { status: 'inactive', reason: 'Thử' });
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'inactive', 'tạm dừng một em');
    /* N224 (thay N143 "Admin không Quay lại học"): Admin chi nhánh thuộc nhóm xử lý Lưu trữ — Quay lại học được. */
    tt.doiTrangThai(ad, a, { status: 'active' });
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'active', 'Quay lại học (N224)');
    raMot(P.mbManager, b, 'MB FT 102');
    const k = hl.chay(ad, { viec: 'tam-dung', studentIds: [b] });
    assert(k.ok.length === 1 && lenhCho(b), `Tạm dừng giữ lệnh: ${JSON.stringify(k)}`);
    raMot(P.mbManager, c, 'MB FT 102');
    const kc = hl.chay(ad, { viec: 'ket-thuc', studentIds: [c], huyLenh: true, lyDo: 'Thử' });
    assert(kc.ok.length === 1 && !lenhCho(c), `Kết thúc học huỷ lệnh cùng lúc: ${JSON.stringify(kc)}`);
  }));

  check('ADCL-7 · Admin chi nhánh khác: Tạm dừng / Kết thúc một em + hàng loạt 403, em MB không đổi', () => thu(() => {
    const ak = adKhac();
    const [a] = emCua('MB FT 101');
    assert(ma(() => hl.xemTruoc(ak, { viec: 'tam-dung', studentIds: [a] })) === 403, 'xem trước 403');
    assert(ma(() => hl.chay(ak, { viec: 'ket-thuc', studentIds: [a] })) === 403, 'hàng loạt 403');
    assert(ma(() => tt.doiTrangThai(ak, a, { status: 'inactive' })) === 403, 'một em 403');
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'active', 'em không đổi');
  }));

  /* ⋯ dòng HV dựng như web (`TabHocVienLop` → `useThaoTacDongHocVien` → `mucQuanLyDong`) từ cờ lớp; ⋯ hồ sơ HV như `StudentDetailPage` (`mucQuanLyHocVien`). */
  const dongCua = (vw: any, em: { status: string; ft: boolean }) => dm.mucQuanLyDong({
    suaHocVien: !!vw.coTheSuaHocVien, chuyenTiep: !!vw.coTheChuyenTiep, suaThongTin: !!vw.coTheSuaThongTin, suaThem: !!vw.coTheSuaThem, suaLoTrinh: !!vw.coTheSuaLoTrinh,
    gvLop: !!vw.laGvLop, nhapThiThat: !!vw.coTheNhapThiThat, chuyenLop: !!vw.coTheChuyenLop, tamDung: !!vw.coTheTamDung,
  }, em).map((m: any) => m.key) as string[];
  const hoSoCua = (p: any, sid: number) => {
    const pr = profile.studentProfile(p, sid);
    return dm.mucQuanLyHocVien({ canEdit: pr.viewer.canEdit, suaThongTin: !!pr.viewer.coTheSuaThongTin, suaThem: !!pr.viewer.coTheSuaThem, nhapThiThat: !!pr.viewer.coTheNhapThiThat,
      lopHoc: pr.lopHoc ?? null, cycle: pr.cycle, status: pr.status, coTheXoa: !!pr.viewer.coTheXoa, deXuatSua: !!pr.viewer.coTheDeXuatSua, buocTiep: false }).map((m: any) => m.key) as string[];
  };

  check('ADCL-8 · ⋯ dòng HV của Admin MB (một nguồn `mucQuanLyDong` = ⋯ hồ sơ): Chuyển lớp… (Huỷ quyết định ở panel) + Tạm dừng / Kết thúc; KHÔNG Xoá, KHÔNG Cuối khoá; N224: em tạm dừng có Quay lại học', () => thu(() => {
    const ad = adMb();
    const [a] = emCua('MB FT 101');
    const [c] = emCua('MB FOU 12');
    const ft = classes.classOverview(ad, lop('MB FT 101')).viewer;
    const th = classes.classOverview(ad, lop('MB FOU 12')).viewer;
    const kFt = dongCua(ft, { status: 'active', ft: true });
    const kTh = dongCua(th, { status: 'active', ft: false });
    for (const [ten, k] of [['FT', kFt], ['thường', kTh]] as const) {
      assert(k.includes('chuyen-lop') && k.includes('tam-dung-ket-thuc'), `${ten}: thiếu Chuyển lớp / Tạm dừng — ${k}`);
      assert(!k.includes('xoa-hoc-vien') && !k.includes('quay-lai') && !k.includes('lo-trinh-tiep') && !k.includes('de-xuat-chuyen-lop'), `${ten}: thừa mục — ${k}`);
    }
    assert(kFt.join() === hoSoCua(ad, a).join(), `FT: dòng [${kFt}] ≠ hồ sơ [${hoSoCua(ad, a)}]`);
    assert(kTh.join() === hoSoCua(ad, c).join(), `thường: dòng [${kTh}] ≠ hồ sơ [${hoSoCua(ad, c)}]`);
    /* Trang Học viên & Lớp: cờ `/hoc-vien-lop` cho cùng menu. */
    xoaNho();
    const r = hvl.danhSachHocVienLop(ad, { q: 'MB FT 101', branchId: one(`SELECT id FROM branches WHERE code = 'MB'`).id }).rows.find((x: any) => x.id === lop('MB FT 101'));
    assert(r && dongCua(r.viewer, { status: 'active', ft: true }).join() === kFt.join(), `Danh sách học sinh: ${r && dongCua(r.viewer, { status: 'active', ft: true })}`);
    /* Em tạm dừng: còn Kết thúc học (cùng mục) + (N224) Quay lại học — như hồ sơ. */
    tt.doiTrangThai(ad, a, { status: 'inactive', reason: 'Thử' });
    xoaNho();
    const kTd = dongCua(ft, { status: 'inactive', ft: true });
    assert(kTd.includes('tam-dung-ket-thuc') && kTd.includes('quay-lai') && !kTd.includes('chuyen-lop'), `tạm dừng: ${kTd}`);
    assert(kTd.join() === hoSoCua(ad, a).join(), `tạm dừng: dòng [${kTd}] ≠ hồ sơ [${hoSoCua(ad, a)}]`);
    /* Head giữ Xoá + Quay lại học; GVCN chỉ Đề xuất chuyển lớp. */
    const kHead = dongCua(classes.classOverview(P.mbManager, lop('MB FT 101')).viewer, { status: 'active', ft: true });
    assert(kHead.includes('chuyen-lop') && kHead.includes('xoa-hoc-vien'), `Head: ${kHead}`);
    const kGvcn = dm.mucQuanLyDong({ suaHocVien: true, chuyenTiep: false, suaThongTin: false, suaThem: false, suaLoTrinh: false, gvLop: true }, { status: 'active', ft: true }).map((m: any) => m.key);
    assert(!kGvcn.includes('chuyen-lop') && kGvcn.includes('de-xuat-chuyen-lop'), `GVCN: ${kGvcn}`);
  }));
  /** Như POST /students/:id/transfer với tuần = hôm nay (cùng ghép hàm của route — mẫu prChuyenLopSuaSai). */
  const chuyenNgay = (p: any, sid: number, den: string) => {
    const homNay = demoToday();
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(lop(den), enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, homNay, llt.tuCuoiKhoaCua(enr, homNay, undefined));
    const ra = () => lenh.raLenh(p, { lopNguonId: enr.class_id, boiCanh, tuanChung: homNay,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử Admin chuyển ngay', mucTieu: 6.5 })] });
    return htcn.chuyenNgayCoHoanTac(p, sid, [enr.class_id, dich.id], ra, (x: any) => x.daChuyen.includes(sid));
  };
  const lopCua = (sid: number) => one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.class_id as number | undefined;

  check('ADCL-9 · "Ngay hôm nay" → Hoàn tác (toast panel Chuyển lớp): Admin MB được ở chi nhánh mình; Admin chi nhánh khác 403, em vẫn ở lớp mới', () => {
    thu(() => {
      const ad = adMb();
      const [a] = emCua('MB FT 101');
      const r = chuyenNgay(ad, a, 'MB FT 102');
      assert(r.daChuyen.includes(a) && r.dao && lopCua(a) === lop('MB FT 102'), `Admin MB chuyển ngay: ${JSON.stringify(r)}`);
      xoaNho();
      htcn.hoanTacChuyenNgay(ad, a, r.dao);
      assert(lopCua(a) === lop('MB FT 101'), 'Hoàn tác: em về lớp cũ');
    });
    thu(() => {
      const [a] = emCua('MB FT 101');
      const r = chuyenNgay(P.mbManager, a, 'MB FT 102');
      xoaNho();
      assert(ma(() => htcn.hoanTacChuyenNgay(adKhac(), a, r.dao)) === 403, 'Admin chi nhánh khác: 403');
      assert(lopCua(a) === lop('MB FT 102'), 'em không đổi');
    });
  });

  check('ADCL-10 · Admin chi nhánh khác 403: Huỷ chuyển lớp hàng loạt, Kết thúc → Tạm dừng, Hoàn tác Tạm dừng / Kết thúc; em MB không đổi', () => thu(() => {
    const ak = adKhac();
    const [a, b, c] = emCua('MB FT 101', 3);
    raMot(P.mbManager, a, 'MB FT 102');
    assert(ma(() => hl.chay(ak, { viec: 'huy-lenh', studentIds: [a], lyDo: 'x' })) === 403 && !!lenhCho(a), 'huỷ chuyển lớp hàng loạt 403');
    const homNay = demoToday();
    students.setStudentStatus(P.mbManager, b, 'finished', homNay, 'Thử');
    students.setStudentStatus(P.mbManager, c, 'inactive', homNay, 'Thử');
    xoaNho();
    assert(ma(() => students.ketThucSangTamDung(ak, b, homNay, 'x')) === 403, 'Kết thúc → Tạm dừng 403');
    assert(ma(() => students.hoanTacKetThuc(ak, b)) === 403, 'Hoàn tác Kết thúc 403');
    assert(ma(() => students.hoanTacTamDung(ak, c)) === 403, 'Hoàn tác Tạm dừng 403');
    assert(one('SELECT status FROM students WHERE id = ?', b).status === 'finished' && one('SELECT status FROM students WHERE id = ?', c).status === 'inactive', 'em không đổi');
  }));

  check('ADCL-11 · CX: N224 lệch 12 — Tạm dừng / Kết thúc hàng loạt = hàm một em (được); cờ lớp coTheTamDung (Chọn nhiều) vẫn tắt; chuyển lớp lẻ vẫn được (N52)', () => thu(() => {
    const idCx = accounts.createAccount(P.admin, { email: `adcl.cx${accounts.EMAIL_SUFFIX}`, password: 'matkhau-adcl', fullName: 'Thử ADCL CX', roles: [{ role: 'cx', branches: [] }] }).userId;
    const cx = loadPrincipal(idCx);
    const [a, b] = emCua('MB FT 101', 2);
    /* N224 lệch 12 (chủ SP 15/12): hàng loạt dùng ĐÚNG hàm một em (`quyenTrangThai`) — CX Tạm dừng một em được nên hàng loạt cũng được (trước: 403). */
    assert(hl.xemTruoc(cx, { viec: 'tam-dung', studentIds: [a] }).tong.duoc === 1, 'CX xem trước Tạm dừng hàng loạt được');
    const k = hl.chay(cx, { viec: 'ket-thuc', studentIds: [a], lyDo: 'Thử' });
    assert(k.ok.length === 1 && one('SELECT status FROM students WHERE id = ?', a).status === 'finished', `CX Kết thúc hàng loạt: ${JSON.stringify(k)}`);
    const v = classes.classOverview(cx, lop('MB FT 101')).viewer;
    assert(v.coTheTamDung === false && v.coTheChuyenLop === true, `cờ lớp CX: ${JSON.stringify(v)}`);
    const r = raMot(cx, b, 'MB FT 102');
    assert(r.ok.includes(b) && lenhCho(b)?.lop_dich_id === lop('MB FT 102'), `CX chuyển lớp lẻ: ${JSON.stringify(r)}`);
  }));
}
