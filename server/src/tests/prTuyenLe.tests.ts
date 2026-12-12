/**
 * PHÉP KIỂM S3 L32 / L34 (`docs/chuyen-giao-lms/luat-cong-viec.md`, PTA 09/12 D3): ô "Tạo việc" của thao tác đổi HV / lớp (`worklist/tuyenLe.ts`).
 * Tích → việc chính + việc con GVCN · BPXL nhận thông tin (hạn L33); không tích → chuông; Hoàn tác → Dừng hẳn. Mọi ca chạy trong giao dịch cuộn lại, qua đường nghiệp vụ thật.
 */
export async function runPrTuyenLeTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { TRAN_TUYEN_LE } = await import('./tocDoDuong.ts');
  const students: any = await import('../students/students.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const khoiPhuc: any = await import('../platform/khoiPhucRac.ts');
  const xoaHv: any = await import('../students/xoaHocVien.ts');
  const tuyenChinh: any = await import('../worklist/tuyenChinh.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const quyen: any = await import('../permissions.ts');
  console.log('\nS3 L32 / L34 · Ô "Tạo việc" khi đổi HV / lớp');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).u as number;
  const HAN = d.hanChuNhat(demoToday());
  let seq = 0;
  const lop = () => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -21));
    const id = intake.createClass(P.admin, { code: `MB-TLE${seq}`, branchId: MB, kind: 'FOU', isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-01-01', 'active', ?)`).run(GV, id, new Date().toISOString());
    xoaNho();
    return id;
  };
  const them = (l: number, ten: string[], taoViec?: boolean) => intake.commitIntake(P.mbManager, {
    classId: l, rows: ten.map((x) => ({ fullName: x, email: emailThu(), dob: '2010-01-01', target: 6.5 })), ...(taoViec === undefined ? {} : { taoViec }),
  });
  const chinh = (loai: string, khoa: number) => get(`SELECT * FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa = ?`, loai, khoa);
  const con = (cha: number) => all(`SELECT * FROM tasks WHERE parent_task_id = ? ORDER BY id`, cha);
  const chuong = (u: number, tieuDe: string) => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'giao_viec' AND title = ?`, u, tieuDe).n as number;

  check('TLE-1 · L32 mặc định BẬT: thêm 2 HV → MỘT việc chính "HV mới" (khoá = nhật ký lô) + việc con GVCN · BPXL hạn L33, nối 2 HV; mô tả có tên từng em', () => thu(() => {
    const L = lop();
    const r = them(L, ['Tle An', 'Tle Binh']);
    const c = chinh('hv_moi', r.nhap);
    const code = get('SELECT code FROM classes WHERE id = ?', L).code;
    assert(c && c.title === `HV mới · ${code} · 2 HV` && c.note.includes('**Tle An**') && c.note.includes('**Tle Binh**') && c.progress !== 'stopped', JSON.stringify(c));
    const ds = con(c.id);
    assert(ds.length >= 1 && ds.some((x) => x.assignee_user_id === GV && x.title.startsWith('GVCN nhận thông tin')) && ds.every((x) => x.due_date === HAN && x.class_id === L),
      JSON.stringify(ds.map((x) => [x.title, x.assignee_user_id, x.due_date])));
    assert(ds.every((x) => x.assignee_user_id !== P.mbManager.userId), 'người bấm không nhận việc con');
    const hv = all(`SELECT DISTINCT student_id FROM task_students WHERE task_id IN (${ds.map((x) => x.id).join()})`).map((x) => x.student_id).sort();
    assert(JSON.stringify(hv) === JSON.stringify([...r.studentIds].sort()), `task_students: ${JSON.stringify(hv)}`);
  }));

  check('TLE-2 · L32 bỏ tích: không việc, GVCN nhận chuông "HV mới · …" (một lần)', () => thu(() => {
    const L = lop();
    const r = them(L, ['Tle Chi'], false);
    assert(!chinh('hv_moi', r.nhap), 'không tạo việc chính');
    assert(chuong(GV, 'HV mới · Tle Chi') === 1, 'chuông GVCN');
  }));

  check('TLE-3 · Hoàn tác thêm HV (cả lô) → việc chính + việc con Dừng hẳn', () => thu(() => {
    const L = lop();
    const r = them(L, ['Tle Dung']);
    const k = intake.hoanTacNhap(P.mbManager, r.nhap);
    assert(k.ok.length === 1 && !k.failed.length, JSON.stringify(k));
    const c = chinh('hv_moi', r.nhap);
    assert(c.progress === 'stopped' && con(c.id).every((x) => x.progress === 'stopped'), JSON.stringify([c.progress, con(c.id).map((x) => x.progress)]));
  }));

  check('TLE-4 · L34 mặc định TẮT: Tạm dừng → chỉ chuông; tích "Tạo việc" khi Quay lại học → việc chính "Quay lại học" (khoá = HV)', () => thu(() => {
    const L = lop();
    const sid = them(L, ['Tle Em'], false).studentIds[0];
    thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: TODAY, huyLenh: true, reason: 'Thử' });
    assert(!chinh('tam_dung', sid) && chuong(GV, 'Tạm dừng · Tle Em') === 1, 'tạm dừng: chỉ chuông');
    xoaNho();
    thv.quayLaiHoc(P.mbManager, sid, { taoViec: true });
    const c = chinh('quay_lai', sid);
    assert(c && c.title === 'Quay lại học · Tle Em' && con(c.id).some((x) => x.assignee_user_id === GV), JSON.stringify(c));
  }));

  check('TLE-5 · L34 tạo lớp: mặc định không việc; tích → việc chính "Lớp mới" (khoá = lớp) + việc GVCN lớp', () => thu(() => {
    const dong = (so: string) => ({ branchId: MB, chuongTrinh: 'FT', loTrinh: 'LT1', so, slots: [{ userId: GV, skill: null, isCore: true }, { userId: GV, skill: 'reading', isCore: false }] });
    const a = intake.taoLopHangLoat(P.mbManager, { rows: [dong('9781')], idempotencyKey: 'tle5-a' });
    assert(a.ok, JSON.stringify(a));
    assert(!chinh('lop_moi', a.lop[0].id), 'mặc định tắt');
    const b = intake.taoLopHangLoat(P.mbManager, { rows: [dong('9782')], idempotencyKey: 'tle5-b', taoViec: true });
    const c = chinh('lop_moi', b.lop[0].id);
    assert(c && c.title === `Lớp mới · ${b.lop[0].code}` && con(c.id).some((x) => x.assignee_user_id === GV), JSON.stringify(c));
  }));

  check('TLE-7 · khoá theo HV dùng lại: lần Tạm dừng sau trùng việc đang mở → chuông; Hoàn tác lần sau KHÔNG dừng việc lần trước', () => thu(() => {
    const L = lop();
    const sid = them(L, ['Tle Gia'], false).studentIds[0];
    thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: TODAY, huyLenh: true, reason: 'Lần 1', taoViec: true });
    const c = chinh('tam_dung', sid);
    assert(c && c.progress === 'not_started', JSON.stringify(c));
    xoaNho();
    thv.quayLaiHoc(P.mbManager, sid, {});
    xoaNho();
    thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: TODAY, huyLenh: true, reason: 'Lần 2', taoViec: true });
    assert(all(`SELECT id FROM tasks WHERE tuyen_loai = 'tam_dung' AND tuyen_khoa = ?`, sid).length === 1 && chuong(GV, 'Tạm dừng · Tle Gia') === 1, 'lần 2: không việc thứ hai, có chuông');
    xoaNho();
    students.hoanTacTamDung(P.mbManager, sid);
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'not_started', 'việc lần 1 còn mở');
  }));

  check('TLE-8 · xoá việc con: xoá hết → việc chính GIỮ mở (cả lưới đêm); còn việc con đã xong → tự xong; khôi phục → mở lại', () => thu(() => {
    const L = lop();
    const r = them(L, ['Tle Hoa']);
    const c = chinh('hv_moi', r.nhap);
    const ds = con(c.id);
    const p0 = get('SELECT progress FROM tasks WHERE id = ?', c.id).progress;
    if (ds.length >= 2) {   // GVCN + BPXL: một xong, xoá cái kia → tự xong
      conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(ds[0].id);
      const rac = mgmt.xoaViec(P.mbManager, ds[1].id).thungRacId;
      assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'còn việc con đã xong → tự xong');
      xoaNho();
      khoiPhuc.khoiPhucRac(P.mbManager, rac);
      assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'not_started', 'khôi phục việc con → mở lại');
      conn.prepare(`UPDATE tasks SET progress = 'not_started' WHERE id = ?`).run(ds[0].id);
    }
    for (const x of con(c.id)) mgmt.xoaViec(P.mbManager, x.id);
    tuyenChinh.quetViecChinh();
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === p0, 'xoá hết việc con: việc chính giữ mở');
  }));

  check('TLE-P3a · rà PTA #2777 (1): mã việc lấy MAX theo SỐ — có CV-9999 và CV-10000…CV-10060 thì mã mới CV-10061 (cũ: "Không cấp được mã việc", cuộn cả thao tác)', () => thu(() => {
    /* chép một việc sẵn có thành 62 việc mã CV-9999…CV-10060 (thứ tự chữ: CV-9999 lớn nhất) */
    const cot = all(`SELECT name FROM pragma_table_info('tasks') WHERE name NOT IN ('id', 'code')`).map((c) => c.name).join(', ');
    conn.prepare(`INSERT INTO tasks (code, ${cot}) SELECT 'CV-' || (9999 + v.value), ${cot} FROM json_each(?) v, (SELECT * FROM tasks ORDER BY id LIMIT 1)`)
      .run(JSON.stringify(Array.from({ length: 62 }, (_, i) => i)));
    assert(tuyenChinh.maMoi(2).join() === 'CV-10061,CV-10062', tuyenChinh.maMoi(2).join());
    const c = chinh('hv_moi', them(lop(), ['Tle Ma']).nhap);
    assert(c && Number(c.code.slice(3)) >= 10061, `việc chính: ${c?.code}`);
  }));

  check('TLE-P3b · rà PTA #2777 (2): xoá HV có lệnh chuyển lớp → việc chính Dừng hẳn + gỡ khoá tuyến (lưới đêm không "tự xong", lệnh mới dùng lại id không mở lại việc cũ); khôi phục HV → khoá về', () => thu(() => {
    const v = get(`SELECT t.id, l.id AS lenh, l.student_id AS sid FROM tasks t JOIN lenh_chuyen_lop l ON l.id = t.tuyen_khoa
      WHERE t.tuyen_loai = 'chuyen_lop' AND t.progress NOT IN ('done', 'stopped')
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.lop_nguon_id = l.lop_nguon_id AND x.ngay_ra_lenh = l.ngay_ra_lenh AND x.id != l.id) ORDER BY t.id LIMIT 1`);   // N204 H1: khung một em (lô nhiều em: dời neo — prN204c)
    assert(v, 'seed: không có việc chính Chuyển lớp một em đang mở');
    const rac = xoaHv.xoaHocVien(P.admin, v.sid).thungRacId;
    const t1 = get('SELECT progress, tuyen_loai, tuyen_khoa FROM tasks WHERE id = ?', v.id);
    assert(t1.progress === 'stopped' && t1.tuyen_loai === null && t1.tuyen_khoa === null, JSON.stringify(t1));
    tuyenChinh.quetViecChinh();
    assert(get('SELECT progress FROM tasks WHERE id = ?', v.id).progress === 'stopped' && !tuyenChinh.docViecChinh('chuyen_lop', [v.lenh]).size, 'lưới đêm / khoá lệnh cũ');
    xoaNho();
    khoiPhuc.khoiPhucRac(P.admin, rac);
    const t2 = get('SELECT progress, tuyen_loai, tuyen_khoa FROM tasks WHERE id = ?', v.id);
    assert(t2.tuyen_loai === 'chuyen_lop' && t2.tuyen_khoa === v.lenh && t2.progress === 'stopped', `khôi phục: ${JSON.stringify(t2)}`);
  }));

  check('TLE-P3c · rà PTA #2777 (3): người mở lại việc chính đã tự xong → giữ mở (đồng bộ + lưới đêm không đóng lại)', () => thu(() => {
    const c = chinh('hv_moi', them(lop(), ['Tle Mo']).nhap);
    for (const x of con(c.id)) conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(x.id);
    tuyenChinh.quetViecChinh();
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'tự xong');
    xoaNho();
    mgmt.updateMgmtTask(P.mbManager, c.id, { progress: 'doing' });
    tuyenChinh.quetViecChinh();
    tuyenChinh.dongBoViecChinh({ cha: [c.id] });
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'doing', 'mở tay: giữ mở');
  }));


  check('TLE-9 · việc chính Chuyển lớp / Đổi GV không xoá được (xoá thì máy tạo lại) — Dừng hẳn; việc chính tuyến lẻ vẫn xoá được', () => thu(() => {
    const L = lop();
    const c = chinh('hv_moi', them(L, ['Tle Ich']).nhap);
    for (const x of con(c.id)) mgmt.xoaViec(P.mbManager, x.id);
    assert(mgmt.chanXoaViec(get('SELECT * FROM tasks WHERE id = ?', c.id)) === null, 'tuyến lẻ: xoá được');
    conn.prepare(`UPDATE tasks SET tuyen_loai = 'chuyen_lop' WHERE id = ?`).run(c.id);
    assert(/Dừng hẳn/.test(mgmt.chanXoaViec(get('SELECT * FROM tasks WHERE id = ?', c.id)) ?? ''), 'chuyển lớp: chặn xoá');
  }));

  check('TLE-10 · PR ① (N167, N173): việc chính KHÔNG ghi dòng theo dõi lúc tạo — Head · Admin chi nhánh · GV lớp · người giữ việc con theo dõi MẶC ĐỊNH (tính khi đọc); '
    + 'bỏ = một dòng lịch sử (không dòng theo dõi), thêm lại được; tab Đang theo dõi của GV theo cùng hàm', () => thu(() => {
    const L = lop();
    /* Admin chi nhánh MB: gán vai `office_admin` cho một người khác Head / GV (trong giao dịch cuộn lại). */
    const ad = get(`SELECT u.id FROM users u WHERE u.status = 'active' AND u.deleted_at IS NULL AND u.id NOT IN (?, ?) ORDER BY u.id LIMIT 1`, GV, P.mbManager.userId).id as number;
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'office_admin'`).run(ad, MB, new Date().toISOString());
    xoaNho();
    const c = chinh('hv_moi', them(L, ['Tle Td']).nhap);
    assert(!get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, c.id), 'không dòng theo dõi lúc tạo');
    const td = () => { xoaNho(); return mgmt.mgmtTaskDetail(P.mbManager, c.id).theoDoi as { id: number; nguon: string; vai: string | null }[]; };
    const a = td();
    const vai = (u: number) => a.find((x) => x.id === u)?.vai;
    assert(vai(ad) === 'admin' && vai(GV) === 'gv' && a.every((x) => x.nguon === 'mac_dinh') && !a.some((x) => x.id === P.mbManager.userId), JSON.stringify(a));
    const tab = () => { xoaNho(); return (gv.viecTheoDoi(quyen.loadPrincipal(GV)).nhom as any[]).flatMap((n) => [...n.mo, ...n.vuaXong]).some((x) => x.loai === 'van_hanh' && x.refId === c.id); };
    assert(tab(), 'tab Đang theo dõi của GV có việc chính');
    const sua = (ids: number[]) => { xoaNho(); mgmt.editMgmtTask(P.mbManager, c.id, { theoDoiIds: ids, phienBan: get('SELECT updated_at FROM tasks WHERE id = ?', c.id).updated_at }); };
    sua(a.map((x) => x.id).filter((u) => u !== GV));
    assert(!td().some((x) => x.id === GV) && !tab() && !get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, c.id), 'bỏ GV: chỉ lịch sử');
    assert(get(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'van_hanh' AND ref_id = ? AND truong = 'theo_doi' AND cu = ? AND moi IS NULL`, c.id, String(GV)).n === 1, 'một dòng "bỏ"');
    sua(a.map((x) => x.id));
    assert(td().some((x) => x.id === GV && x.nguon === 'mac_dinh') && tab() && !get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, c.id), 'thêm lại: mặc định, không dòng');
  }));

  check('TLE-11 · N177 Kết thúc học giữa chừng (chưa thi thật): mặc định chỉ chuông; tích → việc "Kết thúc học" + TVV báo PH · BPXL gỡ lịch MT (không thêm chuông Kết thúc học); '
    + 'Hoàn tác → Dừng hẳn; đã thi thật → không ô, không việc', () => thu(() => {
    const L = lop();
    const sid = them(L, ['Tle Dung'], false).studentIds[0];
    const TVV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).u as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    const ktChuong = (u: number, tu: number) => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'ket_thuc_hoc' AND id > ?`, u, tu).n as number;
    const moc = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
    assert(thv.xemTruocTrangThai(P.mbManager, sid, true).giuaChung === true && !thv.xemTruocTrangThai(P.mbManager, sid, false).giuaChung, 'xem trước: ô Tạo việc chỉ khi kết thúc giữa chừng');
    let m = moc();
    thv.doiTrangThai(P.mbManager, sid, { status: 'finished', date: TODAY, reason: 'Nghỉ', huyLenh: true });
    assert(!chinh('dung_hoc', sid) && ktChuong(TVV, m) === 1 && ktChuong(GV, m) === 1, 'mặc định: chỉ chuông Kết thúc học');
    xoaNho();
    students.hoanTacKetThuc(P.mbManager, sid);
    xoaNho();
    m = moc();
    thv.doiTrangThai(P.mbManager, sid, { status: 'finished', date: TODAY, reason: 'Nghỉ', huyLenh: true, taoViec: true });
    const c = chinh('dung_hoc', sid);
    const ds = c ? con(c.id) : [];
    assert(c && c.title === 'Kết thúc học · Tle Dung' && /- Lý do: Nghỉ/.test(c.note ?? '') && ds.length === 2
      && ds.some((x) => x.assignee_user_id === TVV && x.title === 'TVV báo PH · Tle Dung') && ds.some((x) => x.title === 'BPXL gỡ lịch MT còn lại · Tle Dung'), JSON.stringify({ c, ds }));
    assert(ktChuong(TVV, m) === 0 && ktChuong(GV, m) === 1, 'TVV nhận việc thì không thêm chuông; GVCN vẫn chuông');
    xoaNho();
    students.hoanTacKetThuc(P.mbManager, sid);
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'stopped' && ds.every((x) => get('SELECT progress FROM tasks WHERE id = ?', x.id).progress === 'stopped'), 'Hoàn tác: Dừng hẳn');
    xoaNho();
    const sid2 = them(L, ['Tle Thi'], false).studentIds[0];
    conn.prepare(`UPDATE learning_cycles SET thi_that_khong_thi = 1 WHERE student_id = ?`).run(sid2);
    assert(!thv.xemTruocTrangThai(P.mbManager, sid2, true).giuaChung, 'đã thi thật: không ô');
    thv.doiTrangThai(P.mbManager, sid2, { status: 'finished', date: TODAY, huyLenh: true, taoViec: true });
    assert(!chinh('dung_hoc', sid2), 'đã thi thật: không việc');
  }));

  check('TLE-6 · tốc độ: thêm 1 HV có tích so với bỏ tích — số câu thêm ≤ trần', () => {
    const do_ = (tao: boolean) => {
      let n = 0;
      thu(() => { const L = lop(); xoaNho(); const s0 = soCauSql(); chayTrongRequest('POST', () => them(L, [`Tle Toc ${tao}`], tao)); n = soCauSql() - s0; });
      return n;
    };
    const khong = do_(false), co = do_(true);
    console.log(`    đo: thêm 1 HV bỏ tích ${khong} câu · có tích ${co} câu`);
    assert(co - khong <= TRAN_TUYEN_LE.tao && khong <= TRAN_TUYEN_LE.nhap1, `có ${co} · không ${khong}`);
  });
}
