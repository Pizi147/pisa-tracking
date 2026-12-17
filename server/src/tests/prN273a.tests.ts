/**
 * PR-53 · N273 c1 + c13 (chủ SP 18/12): HV Tạm dừng → Case vào Thùng rác (Hoàn tác khôi phục) · Tạm dừng KHÔNG huỷ quyết định chuyển lớp, máy quét giữ lệnh
 * của HV tạm dừng, Quay lại học thì vào lớp đích nếu lệnh đã tới tuần (Kết thúc học vẫn huỷ) · "Hoàn tác chuyển lớp" ở dòng Đã chuyển (lệnh Chuyển ngay) ·
 * Hoàn tác Tạm dừng / Kết thúc học mà phải mở lại lớp đã kết thúc → hỏi trước. Mỗi ca trong giao dịch rồi cuộn lại.
 */
export async function runPrN273aTests(t: any) {
  const { check, assert, conn, P, classId, TODAY } = t;
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const { mondayOf } = await import('../platform/week.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  console.log('\nN273 a · HV tạm dừng và chuyển lớp (PR-53)');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const QL = P.mbManager;
  const FT1 = classId('MB FT 101'), FT2 = classId('MB FT 102');
  let seq = 0;
  const emMoi = (lop = FT1) => {
    const ten = `N273a HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n273a-${seq}` });
    xoaNho();
    return one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const themLenh = (sid: number, tuan: string) => {
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, muc_tieu, ly_do, nguoi_ra_lenh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, ?, 'chuyen_lop', 'giua-khoa', ?, 6.5, 'Thử N273', ?, ?, ?)`).run(sid, FT1, FT2, tuan, QL.userId, TODAY, new Date().toISOString());
    xoaNho();
    return one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid).id as number;
  };
  const lenhCua = (id: number) => one('SELECT trang_thai, loi, thu_ngay, ly_do_huy FROM lenh_chuyen_lop WHERE id = ?', id);
  const tuanSau = (n: number) => mondayOf(new Date(Date.parse(TODAY) + n * 7 * 864e5).toISOString().slice(0, 10));
  const tamDung = (sid: number) => { thv.doiTrangThai(QL, sid, { status: 'inactive', date: TODAY }); xoaNho(); };

  check('N273a-1 · c1: Tạm dừng → Case còn mở vào Thùng rác (không đóng `luu_tru`); Hoàn tác Tạm dừng → Case về như cũ', () => thu(() => {
    const c = one(`SELECT sc.id, sc.student_id, sc.status FROM sos_cases sc JOIN students s ON s.id = sc.student_id
      WHERE sc.status != 'done' AND s.status = 'active' AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active')
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY sc.id LIMIT 1`);
    assert(c, 'tiền đề: có HV đang học với Case còn mở');
    const xt = thv.xemTruocTrangThai(QL, c.student_id, false);
    assert(xt.dong.some((d: string) => /Thùng rác/.test(d)), `xem trước phải nói Case vào Thùng rác: ${JSON.stringify(xt.dong)}`);
    tamDung(c.student_id);
    assert(!one('SELECT 1 FROM sos_cases WHERE id = ?', c.id), 'Case phải rời bảng (vào Thùng rác), không đóng luu_tru');
    assert(one(`SELECT 1 FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ?`, c.id), 'Case phải có mục Thùng rác');
    students.hoanTacTamDung(QL, c.student_id);
    xoaNho();
    const sau = one('SELECT status FROM sos_cases WHERE id = ?', c.id);
    assert(sau?.status === c.status, `Hoàn tác Tạm dừng phải khôi phục Case: ${JSON.stringify(sau)}`);
  }));

  check('N273a-2 · c1: Tạm dừng KHÔNG huỷ quyết định chuyển lớp chờ — xem trước không có dòng "Huỷ quyết định", không hỏi; hàng loạt cũng vậy', () => thu(() => {
    const a = emMoi(), b = emMoi();
    const la = themLenh(a, tuanSau(3)), lb = themLenh(b, tuanSau(3));
    const xt = thv.xemTruocTrangThai(QL, a, false);
    assert(!xt.huyLenh && !xt.dong.some((d: string) => /Huỷ quyết định/.test(d)), `xem trước: ${JSON.stringify(xt)}`);
    const e = loiCua(() => tamDung(a));
    assert(!e, `Tạm dừng không được hỏi / chặn: ${e?.status} ${e?.message}`);
    assert(lenhCua(la).trang_thai === 'cho', `lệnh phải giữ: ${JSON.stringify(lenhCua(la))}`);
    const xb = hl.xemTruoc(QL, { viec: 'tam-dung', studentIds: [b] });
    assert(!xb.tong.lenhHuy, `hàng loạt xem trước không huỷ lệnh: ${JSON.stringify(xb.tong)}`);
    const kq = hl.chay(QL, { viec: 'tam-dung', studentIds: [b] });
    assert(kq.ok.includes(b) && lenhCua(lb).trang_thai === 'cho', `hàng loạt: ${JSON.stringify(kq)} ${JSON.stringify(lenhCua(lb))}`);
  }));

  check('N273a-3 · Kết thúc học VẪN huỷ quyết định chờ (hỏi trước như cũ)', () => thu(() => {
    const a = emMoi();
    const la = themLenh(a, tuanSau(3));
    const e = loiCua(() => thv.doiTrangThai(QL, a, { status: 'finished', date: TODAY }));
    assert(e?.status === 409 && e.details?.canXacNhan, `Kết thúc học phải hỏi huỷ quyết định: ${e?.status} ${e?.message}`);
    thv.doiTrangThai(QL, a, { status: 'finished', date: TODAY, huyLenh: true });
    assert(lenhCua(la).trang_thai === 'huy', 'Kết thúc học huỷ lệnh');
  }));

  check('N273a-4 · c1: máy quét giữ lệnh tới tuần của HV tạm dừng (không huỷ, không lỗi); Quay lại học → vào lớp đích, lệnh đã chuyển', () => thu(() => {
    const a = emMoi();
    tamDung(a);
    const la = themLenh(a, mondayOf(TODAY));
    lenh.thiHanhLenhDenHan(TODAY);
    xoaNho();
    const l = lenhCua(la);
    assert(l.trang_thai === 'cho' && !l.loi, `máy quét phải giữ lệnh: ${JSON.stringify(l)}`);
    const tt = thv.thongTinQuayLai(QL, a);
    assert(tt.hocTiep.duoc, `Học tiếp phải làm được: ${JSON.stringify(tt.hocTiep)}`);
    thv.quayLaiHoc(QL, a, { cach: 'hoc_tiep' });
    xoaNho();
    assert(lenhCua(la).trang_thai === 'da_chuyen', `lệnh phải thi hành: ${JSON.stringify(lenhCua(la))}`);
    const e = one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a);
    assert(e?.class_id === FT2, `HV phải học lớp đích: ${JSON.stringify(e)}`);
    assert(one('SELECT status FROM students WHERE id = ?', a).status === 'active', 'HV đang học');
  }));

  check('N273a-5 · c1: Quay lại học khi lệnh CHƯA tới tuần → về lớp cũ, lệnh vẫn chờ', () => thu(() => {
    const a = emMoi();
    tamDung(a);
    const la = themLenh(a, tuanSau(2));
    thv.quayLaiHoc(QL, a, { cach: 'hoc_tiep' });
    xoaNho();
    assert(lenhCua(la).trang_thai === 'cho', 'lệnh chưa tới tuần giữ chờ');
    assert(one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a)?.class_id === FT1, 'về lớp cũ');
  }));

  check('N273a-6 · c13: dòng Đã chuyển (Chuyển ngay) có nút "Hoàn tác chuyển lớp" + `dao` cho QL; GV không có; Hoàn tác rồi thì hết nút', () => thu(() => {
    const sid = emMoi();
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(FT2, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    const r = htcn.chuyenNgayCoHoanTac(QL, sid, [enr.class_id, dich.id], () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: TODAY,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử chuyển ngay', mucTieu: 6.5 })] }), (x: any) => x.daChuyen.includes(sid));
    assert(r.dao, 'tiền đề: có bản ghi Hoàn tác');
    xoaNho();
    const d = dai.daiHocVien(QL, sid);
    assert(d?.loai === 'da' && d.nut.includes('hoan-tac-chuyen') && d.dao === r.dao, `QL: ${JSON.stringify(d)}`);
    const gv = one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 0 ORDER BY user_id LIMIT 1`, FT1);
    if (gv) assert(!dai.daiHocVien(loadPrincipal(gv.user_id), sid)?.nut.includes('hoan-tac-chuyen'), 'GV không có nút Hoàn tác chuyển lớp');
    htcn.hoanTacChuyenNgay(QL, sid, r.dao);
    xoaNho();
    assert(!dai.daiHocVien(QL, sid)?.nut?.includes('hoan-tac-chuyen'), 'đã hoàn tác thì hết nút');
  }));

  check('N273a-7 · c13: lệnh theo tuần (máy thi hành) không có nút Hoàn tác chuyển lớp', () => thu(() => {
    const a = emMoi();
    themLenh(a, mondayOf(TODAY));
    lenh.thiHanhLenhDenHan(TODAY);
    xoaNho();
    const d = dai.daiHocVien(QL, a);
    assert(d?.loai === 'da' && !d.nut.includes('hoan-tac-chuyen'), JSON.stringify(d));
  }));

  for (const [ten, status, hoanTac, viec] of [
    ['Tạm dừng', 'inactive', 'hoanTacTamDung', 'hoan-tac-tam-dung'],
    ['Kết thúc học', 'finished', 'hoanTacKetThuc', 'hoan-tac-ket-thuc'],
  ] as const) {
    check(`N273a-8 · c13: Hoàn tác ${ten} phải mở lại lớp đã kết thúc → hỏi trước (một em + hàng loạt); đồng ý → lớp mở lại, HV về`, () => thu(() => {
      const a = emMoi(), b = emMoi();
      for (const s of [a, b]) { thv.doiTrangThai(QL, s, { status, date: TODAY }); xoaNho(); }
      conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(FT1);
      xoaNho();
      const e = loiCua(() => students[hoanTac](QL, a));
      assert(e?.status === 409 && e.details?.canXacNhan, `một em phải hỏi: ${e?.status} ${e?.message}`);
      const eh = loiCua(() => hl.chay(QL, { viec, studentIds: [b] }));
      assert(eh?.status === 409 && eh.details?.canXacNhan, `hàng loạt phải hỏi trước vòng lặp: ${eh?.status} ${eh?.message} ${JSON.stringify(eh ? null : 'không lỗi')}`);
      assert(eh.details.ma === e.details.ma, `một lớp: hàng loạt hỏi cùng câu với một em (K6): ${eh.details.ma}`);
      voiXacNhan(() => students[hoanTac](QL, a));
      xoaNho();
      assert(one('SELECT status FROM classes WHERE id = ?', FT1).status !== 'finished', 'lớp phải mở lại');
      assert(one('SELECT status FROM students WHERE id = ?', a).status === 'active', 'HV về đang học');
      conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(FT1);
      xoaNho();
      const kq = voiXacNhan(() => hl.chay(QL, { viec, studentIds: [b] }));
      assert(kq.ok.includes(b) && one('SELECT status FROM students WHERE id = ?', b).status === 'active', `hàng loạt đồng ý: ${JSON.stringify(kq)}`);
    }));
  }

  check('N273a-9 · c1 (PTA 18/12): HV Tạm dừng giữ quyết định chờ — hạn Bàn giao dừng: dải hồ sơ HV và dải lớp không báo hạn (không "⚠ quá hạn"); Hoàn tác thì hạn hiện lại', () => thu(() => {
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_nguon_id = ? AND trang_thai = 'cho'`).run(FT1);
    const a = emMoi();
    const la = themLenh(a, tuanSau(2));
    const qua = new Date(Date.parse(TODAY) - 3 * 864e5).toISOString().slice(0, 10);
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(qua, qua, la);
    xoaNho();
    const pr = { phase: 'running', finalWeekStart: null, startWeekStart: one('SELECT start_date FROM classes WHERE id = ?', FT1).start_date, totalWeeks: 8 };
    const hanLop = () => { xoaNho(); return dai.daiLop(QL, FT1, { pr, ft: true, ct: one('SELECT programme_code FROM classes WHERE id = ?', FT1).programme_code }).banGiao?.hanGvcn ?? null; };
    assert(dai.daiHocVien(QL, a)?.banGiao?.hanGvcn === qua && hanLop() === qua, `tiền đề: hạn quá ${qua} hiện: ${JSON.stringify(dai.daiHocVien(QL, a)?.banGiao)} · lớp ${hanLop()}`);
    tamDung(a);
    const hv = dai.daiHocVien(QL, a);
    assert(hv?.loai === 'sap' && hv.banGiao && hv.banGiao.hanGvcn === null, `dải HV: hạn phải dừng: ${JSON.stringify(hv?.banGiao)}`);
    assert(hanLop() === null, `dải lớp: hạn phải dừng: ${hanLop()}`);
    students.hoanTacTamDung(QL, a);
    xoaNho();
    assert(dai.daiHocVien(QL, a)?.banGiao?.hanGvcn === qua && hanLop() === qua, 'Hoàn tác Tạm dừng → hạn hiện lại');
  }));

  check('N276 · Quay lại học (Học tiếp) → Case vào Thùng rác lúc Tạm dừng TỰ về; Hoàn tác Quay lại học → Case lại vào Thùng rác; quay lại lần nữa → Case về', () => thu(() => {
    const c = one(`SELECT sc.id, sc.student_id, sc.status FROM sos_cases sc JOIN students s ON s.id = sc.student_id
      WHERE sc.status != 'done' AND s.status = 'active' AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM enrollments e JOIN classes k ON k.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' AND k.status = 'active')
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY sc.id LIMIT 1`);
    assert(c, 'tiền đề: có HV đang học với Case còn mở');
    const soMo = () => one(`SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND status != 'done'`, c.student_id).n as number;
    const truoc = soMo();
    tamDung(c.student_id);
    assert(soMo() === 0, 'Tạm dừng: Case vào Thùng rác');
    thv.quayLaiHoc(QL, c.student_id, { cach: 'hoc_tiep' });
    xoaNho();
    assert(one('SELECT status FROM students WHERE id = ?', c.student_id).status === 'active', 'HV đang học lại');
    assert(soMo() === truoc && one('SELECT status FROM sos_cases WHERE id = ?', c.id)?.status === c.status, `N276: Case phải tự về khi Quay lại học: ${soMo()}/${truoc}`);
    students.hoanTacQuayLai(QL, c.student_id);
    xoaNho();
    assert(soMo() === 0, 'Hoàn tác Quay lại học → Case lại vào Thùng rác');
    thv.quayLaiHoc(QL, c.student_id, { cach: 'hoc_tiep' });
    xoaNho();
    assert(soMo() === truoc, 'Quay lại học lần nữa (sau Hoàn tác) → Case về');
  }));
}
