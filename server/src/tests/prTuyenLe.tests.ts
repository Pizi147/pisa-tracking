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
  const lpb: any = await import('../classes/lienPhongBan.ts');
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
    assert(!chinh('tam_dung', sid) && chuong(GV, `Tạm dừng · Tle Em · ${get('SELECT code FROM classes WHERE id = ?', L).code}`) === 1, 'tạm dừng: chỉ chuông');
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
    assert(all(`SELECT id FROM tasks WHERE tuyen_loai = 'tam_dung' AND tuyen_khoa = ?`, sid).length === 1 && chuong(GV, `Tạm dừng · Tle Gia · ${get('SELECT code FROM classes WHERE id = ?', L).code}`) === 1, 'lần 2: không việc thứ hai, có chuông');
    xoaNho();
    students.hoanTacTamDung(P.mbManager, sid);
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'not_started', 'việc lần 1 còn mở');
  }));

  check('TLE-8 · xoá việc con: xoá hết → việc chính GIỮ mở; xoá việc con mở cuối → việc chính giữ nguyên trạng thái, khôi phục cũng vậy (N284, PTA 20/12)', () => thu(() => {
    const L = lop();
    const r = them(L, ['Tle Hoa']);
    const c = chinh('hv_moi', r.nhap);
    const ds = con(c.id);
    const p0 = get('SELECT progress FROM tasks WHERE id = ?', c.id).progress;
    if (ds.length >= 2) {   // GVCN + BPXL: một xong, xoá cái kia → không phải "vừa xong"
      conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(ds[0].id);
      const rac = mgmt.xoaViec(P.mbManager, ds[1].id).thungRacId;
      assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === p0, 'xoá việc con mở cuối: việc chính giữ nguyên');
      xoaNho();
      khoiPhuc.khoiPhucRac(P.mbManager, rac);
      assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === p0, 'khôi phục việc con: việc chính giữ nguyên');
      conn.prepare(`UPDATE tasks SET progress = 'not_started' WHERE id = ?`).run(c.id);
      conn.prepare(`UPDATE tasks SET progress = 'not_started' WHERE id = ?`).run(ds[0].id);
    }
    for (const x of con(c.id)) mgmt.xoaViec(P.mbManager, x.id);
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

  check('TLE-P3b · rà PTA #2777 (2): xoá HV có lệnh chuyển lớp → việc chính Dừng hẳn + gỡ khoá tuyến (không "tự xong", lệnh mới dùng lại id không mở lại việc cũ); khôi phục HV → khoá về', () => thu(() => {
    const v = get(`SELECT t.id, l.id AS lenh, l.student_id AS sid FROM tasks t JOIN lenh_chuyen_lop l ON l.id = t.tuyen_khoa
      WHERE t.tuyen_loai = 'chuyen_lop' AND t.progress NOT IN ('done', 'stopped')
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.lop_nguon_id = l.lop_nguon_id AND x.ngay_ra_lenh = l.ngay_ra_lenh AND x.id != l.id) ORDER BY t.id LIMIT 1`);   // N204 H1: khung một em (lô nhiều em: dời neo — prN204c)
    assert(v, 'seed: không có việc chính Chuyển lớp một em đang mở');
    const rac = xoaHv.xoaHocVien(P.admin, v.sid).thungRacId;
    const t1 = get('SELECT progress, tuyen_loai, tuyen_khoa FROM tasks WHERE id = ?', v.id);
    assert(t1.progress === 'stopped' && t1.tuyen_loai === null && t1.tuyen_khoa === null, JSON.stringify(t1));
    assert(!tuyenChinh.docViecChinh('chuyen_lop', [v.lenh]).size, 'khoá lệnh cũ');
    xoaNho();
    khoiPhuc.khoiPhucRac(P.admin, rac);
    const t2 = get('SELECT progress, tuyen_loai, tuyen_khoa FROM tasks WHERE id = ?', v.id);
    assert(t2.tuyen_loai === 'chuyen_lop' && t2.tuyen_khoa === v.lenh && t2.progress === 'stopped', `khôi phục: ${JSON.stringify(t2)}`);
  }));

  check('TLE-P3c · rà PTA #2777 (3): người mở lại việc chính đã tự xong → giữ mở khi chỉ dựng lại tuyến; có việc con VỪA xong thì tự xong (N284)', () => thu(() => {
    const c = chinh('hv_moi', them(lop(), ['Tle Mo']).nhap);
    for (const x of con(c.id)) conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(x.id);
    const task = [con(c.id)[0].id];
    tuyenChinh.dongBoViecChinh({ task });
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'tự xong');
    xoaNho();
    mgmt.updateMgmtTask(P.mbManager, c.id, { progress: 'doing' });
    tuyenChinh.dongBoViecChinh({ task, dungLai: true });
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'doing', 'mở tay: giữ mở');
    tuyenChinh.dongBoViecChinh({ task });
    assert(get('SELECT progress FROM tasks WHERE id = ?', c.id).progress === 'done', 'có việc con vừa xong: tự xong');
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

  check('TLE-11 · N177 Kết thúc học giữa chừng (chưa thi thật): mặc định chỉ chuông; tích → việc "Kết thúc học" + Trao đổi với PH · Gỡ lịch MT (không thêm chuông Kết thúc học); '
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
      && ds.some((x) => x.assignee_user_id === TVV && x.title === 'Trao đổi với PH · Tle Dung') && ds.some((x) => x.title === 'Gỡ lịch MT · Tle Dung'), JSON.stringify({ c, ds }));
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

  /* ---------------------------------------------------------------- N227 (chủ SP duyệt 17/12): mô tả việc Lộ trình mới đủ trường · chuyển lớp nối một dòng · migrate */
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const tl: any = await import('../worklist/tuyenLe.ts');
  const { migratePrN227 } = await import('../migrate/prN227.ts');
  const ma = (l: number) => get('SELECT code FROM classes WHERE id = ?', l).code as string;
  const TUAN = d.tuanLich(TODAY, demoToday()).replace(' ', '\u00a0');   // mã tuần dính (NBSP)
  /** Em ở lớp L1 Kết thúc học → Học lại sang L2 (lộ trình mới, ô Tạo việc mặc định bật) → việc chính Lộ trình mới + việc con GVCN. */
  const emLtm = (ten: string) => {
    const L1 = lop(), L2 = lop();
    const sid = them(L1, [ten], false).studentIds[0] as number;
    students.setStudentStatus(P.mbManager, sid, 'finished', TODAY, 'Thử N227');
    xoaNho();
    students.hocLai(P.mbManager, sid, { lopMoiId: L2 });
    const cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`, sid).id as number;
    const c = chinh('lo_trinh_moi', cy);
    return { L1, L2, sid, cy, c };
  };
  const viecEm = (cha: number) => all(`SELECT id, note, class_id, progress FROM tasks WHERE id = ? OR parent_task_id = ? ORDER BY id`, cha, cha);
  const chuyen = (sid: number, den: number) => { xoaNho(); llt.apDungMotDong(P.mbManager, { sid, toClassId: den, ngay: TODAY, lyDo: 'Thử N227', boiCanh: 'giua-khoa' }); xoaNho(); };
  const soDong = (note: string, dong: string) => note.split('\n').filter((x) => x === dong).length;
  /** Chuông / việc liên quan tuyến (không được tăng khi em chuyển lớp). */
  const demTuyen = (cha: number) => ({
    viec: get(`SELECT COUNT(*) n FROM tasks WHERE tuyen_loai IN ('lo_trinh_moi', 'quay_lai') OR parent_task_id = ?`, cha).n,
    chuong: get(`SELECT COUNT(*) n FROM notifications WHERE title LIKE 'Lộ trình mới ·%' OR (entity_type = 'task' AND entity_id IN (SELECT id FROM tasks WHERE id = ? OR parent_task_id = ?))`, cha, cha).n,
  });

  check('N227-1 · Học lại sang lớp mới → mô tả việc Lộ trình mới ghi lộ trình · Target · Từ lớp · tuần bắt đầu bằng MÃ TUẦN (không còn "Bắt đầu từ dd/mm")', () => thu(() => {
    const { L1, L2, c } = emLtm('Tle Ltm Mot');
    assert(c && con(c.id).some((x) => x.assignee_user_id === GV), `có việc: ${JSON.stringify(c)}`);
    const dong = c.note.split('\n');
    assert(dong[0] === '**Tle Ltm Mot**' && dong.some((x: string) => /^- Lộ trình mới: \S+/.test(x)) && dong.includes(`- Lớp: ${ma(L1)} → ${ma(L2)} · bắt đầu ${TUAN}`)
      && !/Bắt đầu từ \d/.test(c.note), c.note);
    assert(con(c.id).every((x) => x.note === c.note), 'việc con cùng mô tả');
  }));

  check('N227-2 · dongLoTrinh: "Lộ trình mới: RF (trước: LT1)" · Target · KCK · Quay lại học "Học lại từ W…"', () => thu(() => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-N227', 'Tle Ltm Hai', 'tle ltm hai', ?, 'active', ?)`).run(MB, new Date().toISOString()).lastInsertRowid);
    const cy = (s: number, route: string, tg: number | null, kck = 0) => Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, khong_cam_ket, started_at, status, created_at)
      VALUES (?,?,?,'FT',?,?,?, 'active', ?)`).run(sid, s, route, tg, kck, TODAY, new Date().toISOString()).lastInsertRowid);
    cy(1, 'LT1', 6.5);
    const rf = cy(2, 'RF', 5.5);
    const ds = tl.dongLoTrinh(conn, 'lo_trinh_moi', rf, { ngay: TODAY, lyDo: 'Sau thi' });
    assert(JSON.stringify(ds) === JSON.stringify(['- Lộ trình mới: RF (trước: LT1)', '- Target: 5.5', `- Bắt đầu: ${TUAN}`, '- Lý do: Sau thi']), JSON.stringify(ds));
    const rf2 = cy(3, 'RF', null, 1);
    assert(JSON.stringify(tl.dongLoTrinh(conn, 'lo_trinh_moi', rf2, { ngay: TODAY })) === JSON.stringify(['- Lộ trình mới: RF 2 (trước: RF)', `- Target: ${d.hienTargetKck(null, true)}`, `- Bắt đầu: ${TUAN}`]), 'RF lần 2 + KCK');
    assert(JSON.stringify(tl.dongLoTrinh(conn, 'quay_lai', rf, { ngay: TODAY })) === JSON.stringify(['- Lộ trình: RF', '- Target: 5.5', `- Học lại từ ${TUAN}`]), 'quay lại: không "trước"');
    assert(tl.dongLoTrinh(conn, 'lo_trinh_moi', rf, { ngay: TODAY, lop: 'B', tuLop: 'A' })[2] === `- Lớp: A → B · bắt đầu ${TUAN}`, 'lớp trước → lớp');
    assert(tl.dongLoTrinh(conn, 'quay_lai', rf, { ngay: TODAY, lop: 'B', tuLop: 'B' })[2] === `- Lớp: B · học lại từ ${TUAN}`, 'cùng lớp: không mũi tên');
  }));

  check('N227-3 · em chuyển lớp khi việc còn mở → việc chính + việc con thêm ĐÚNG MỘT dòng "Chuyển sang … từ W…" + Liên quan lớp mới; không thêm việc, không chuông; '
    + 'chuyển lần hai thêm dòng thứ hai; việc con đã xong giữ nguyên; gọi lại không đổi', () => thu(() => {
    const { sid, c } = emLtm('Tle Ltm Ba');
    const L3 = lop(), L4 = lop();
    const truoc = demTuyen(c.id);
    chuyen(sid, L3);
    const d3 = tl.dongChuyenLop(ma(L3), TODAY);
    assert(d3 === `- Chuyển sang ${ma(L3)} từ ${TUAN}`, d3);
    const v1 = viecEm(c.id);
    assert(v1.every((x) => soDong(x.note, d3) === 1 && x.note === `${c.note}\n${d3}` && x.class_id === L3), JSON.stringify(v1));
    assert(JSON.stringify(demTuyen(c.id)) === JSON.stringify(truoc), `không việc / chuông thêm: ${JSON.stringify([truoc, demTuyen(c.id)])}`);
    /* việc con đã xong → không đụng; chuyển lần hai */
    const xong = v1.find((x) => x.id !== c.id)!;
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(xong.id);
    chuyen(sid, L4);
    const d4 = tl.dongChuyenLop(ma(L4), TODAY);
    const v2 = viecEm(c.id);
    const chinh2 = v2.find((x) => x.id === c.id)!;
    assert(chinh2.note === `${c.note}\n${d3}\n${d4}` && chinh2.class_id === L4, chinh2.note);
    const xong2 = v2.find((x) => x.id === xong.id)!;
    assert(xong2.note === `${c.note}\n${d3}` && xong2.class_id === L3, 'việc con đã xong giữ nguyên');
    tl.noiChuyenLopTuyenLe([sid]);
    assert(JSON.stringify(viecEm(c.id)) === JSON.stringify(v2), 'gọi lại không đổi');
  }));

  check('N227-4 · mô tả đã sửa tay → chỉ nối dòng, không ghi đè; việc đã Xong không đổi', () => thu(() => {
    const { sid, c } = emLtm('Tle Ltm Bon');
    conn.prepare(`UPDATE tasks SET note = 'GV ghi tay: gọi PH thứ 6' WHERE id = ?`).run(c.id);
    const L3 = lop();
    chuyen(sid, L3);
    assert(get('SELECT note FROM tasks WHERE id = ?', c.id).note === `GV ghi tay: gọi PH thứ 6\n${tl.dongChuyenLop(ma(L3), TODAY)}`, 'nối dòng');
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ? OR parent_task_id = ?`).run(c.id, c.id);
    const truoc = viecEm(c.id);
    chuyen(sid, lop());
    assert(JSON.stringify(viecEm(c.id)) === JSON.stringify(truoc), 'việc đã xong: không đổi');
  }));

  check('N227-5 · Chuyển lớp "Ngay hôm nay" có Hoàn tác → mô tả + Liên quan của việc Lộ trình mới về như cũ', () => thu(() => {
    const { sid, c } = emLtm('Tle Ltm Nam');
    const truoc = viecEm(c.id);
    const L3 = lop();
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(L3, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    xoaNho();
    const kq = htcn.chuyenNgayCoHoanTac(P.mbManager, sid, [enr.class_id, dich.id], () => lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: TODAY,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử N227' })] }), (x: any) => x.daChuyen.includes(sid));
    assert(kq.dao && viecEm(c.id).every((x) => x.class_id === L3), `đã chuyển: ${JSON.stringify(viecEm(c.id))}`);
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, sid, kq.dao);
    assert(JSON.stringify(viecEm(c.id)) === JSON.stringify(truoc), `Hoàn tác: ${JSON.stringify(viecEm(c.id))}`);
  }));

  check('N227-6 · migrate prN227: mô tả chữ cũ → viết lại đủ trường + dòng chuyển lớp + Liên quan lớp đang học + việc con GVCN sang GVCN lớp đang học; sửa tay → chỉ nối; chạy lần hai không đổi gì', () => thu(() => {
    const { L2, sid, cy, c } = emLtm('Tle Ltm Sau');
    const L3 = lop();
    chuyen(sid, L3);
    const cu = `**Tle Ltm Sau** · ${ma(L2)}\n- Bắt đầu từ ${TODAY.split('-').reverse().join('/')}\n- Lý do: Học lại cũ`;
    conn.prepare(`UPDATE tasks SET note = ?, class_id = ? WHERE id = ? OR parent_task_id = ?`).run(cu, L2, c.id, c.id);
    const tay = con(c.id)[0];
    conn.prepare(`UPDATE tasks SET note = 'GV ghi tay' WHERE id = ?`).run(tay.id);
    const GV2 = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`, MB, GV).u as number;
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1`).run(GV2, L3);
    const gvcnId = get(`SELECT id FROM tasks WHERE parent_task_id = ? AND title LIKE 'GVCN nhận thông tin%'`, c.id).id as number;
    conn.prepare(`UPDATE tasks SET assignee_user_id = ? WHERE id = ?`).run(GV, gvcnId);
    const a1: string[] = [];
    migratePrN227(conn, a1);
    assert(get(`SELECT assignee_user_id u FROM tasks WHERE id = ?`, gvcnId).u === GV2, 'migrate: việc con GVCN sang GVCN lớp đang học');
    const moi = ['**Tle Ltm Sau**', ...tl.dongLoTrinh(conn, 'lo_trinh_moi', cy, { ngay: TODAY, lyDo: 'Học lại cũ', lop: ma(L2) }), tl.dongChuyenLop(ma(L3), TODAY)].join('\n');
    assert(moi.includes(`- Lớp: ${ma(L2)} · bắt đầu ${TUAN}`), moi);
    const v = viecEm(c.id);
    assert(v.find((x) => x.id === c.id)!.note === moi && v.every((x) => x.class_id === L3), JSON.stringify(v));
    assert(v.find((x) => x.id === tay.id)!.note === `GV ghi tay\n${tl.dongChuyenLop(ma(L3), TODAY)}`, 'sửa tay: chỉ nối');
    assert(a1.length === 1 && /N227/.test(a1[0]), JSON.stringify(a1));
    const a2: string[] = [];
    migratePrN227(conn, a2);
    assert(!a2.length && JSON.stringify(viecEm(c.id)) === JSON.stringify(v), `lần hai: ${JSON.stringify(a2)}`);
  }));

  check('N227-7 · PTA 17/12: em chuyển lớp → việc con "GVCN nhận thông tin" còn mở sang GVCN lớp mới (+ một chuông giao), GVCN cũ ra khỏi việc; việc con đã xong giữ; '
    + 'lớp mới chưa có GVCN → Head (như lúc tạo việc); Hoàn tác "Ngay hôm nay" trả Phụ trách + thu chuông', () => thu(() => {
    const GV2 = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`, MB, GV).u as number;
    const lopGv = (u: number | null) => {
      const L = lop();
      conn.prepare(`DELETE FROM teacher_assignments WHERE class_id = ?`).run(L);
      if (u) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-01-01', 'active', ?)`).run(u, L, new Date().toISOString());
      xoaNho();
      return L;
    };
    const gvcnViec = (cha: number) => all(`SELECT id, assignee_user_id u, progress FROM tasks WHERE parent_task_id = ? AND title LIKE 'GVCN nhận thông tin%'`, cha)[0];
    const chuongGv2 = (id: number) => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, GV2, `gv:van_hanh:${id}:giao:n227-gvcn-*`).n as number;
    /* a) chuyển thường → GVCN mới + chuông */
    const a = emLtm('Tle Ltm Bay');
    const g = gvcnViec(a.c.id);
    assert(g && g.u === GV, JSON.stringify(g));
    chuyen(a.sid, lopGv(GV2));
    assert(gvcnViec(a.c.id).u === GV2 && chuongGv2(g.id) === 1, `GVCN mới: ${JSON.stringify(gvcnViec(a.c.id))} · chuông ${chuongGv2(g.id)}`);
    const viecGvCu = all(`SELECT id FROM tasks WHERE (id = ? OR parent_task_id = ?) AND assignee_user_id = ?`, a.c.id, a.c.id, GV);
    assert(!viecGvCu.length, `GVCN cũ không còn giữ việc: ${JSON.stringify(viecGvCu)}`);
    /* b) lớp mới chưa có GVCN → Head chi nhánh lớp (cùng `phuTrachChinh` lúc tạo việc) */
    const L0 = lopGv(null);
    const head = lpb.phuTrachChinh([L0]).get(L0);
    chuyen(a.sid, L0);
    assert(head && !head.gvcn && gvcnViec(a.c.id).u === head.id, `không GVCN → Head: ${JSON.stringify([head, gvcnViec(a.c.id)])}`);
    /* c) việc con đã xong → không đổi người */
    const b = emLtm('Tle Ltm Tam');
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(gvcnViec(b.c.id).id);
    chuyen(b.sid, lopGv(GV2));
    assert(gvcnViec(b.c.id).u === GV, 'đã xong: giữ');
    /* d) Hoàn tác "Ngay hôm nay" */
    const d0 = emLtm('Tle Ltm Chin');
    const truoc = all(`SELECT id, note, class_id, assignee_user_id FROM tasks WHERE id = ? OR parent_task_id = ? ORDER BY id`, d0.c.id, d0.c.id);
    const L3 = lopGv(GV2);
    const enr = llt.lopHienTaiCua(d0.sid);
    const dich = llt.lopDichHopLe(L3, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    xoaNho();
    const kq = htcn.chuyenNgayCoHoanTac(P.mbManager, d0.sid, [enr.class_id, dich.id], () => lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: TODAY,
      dongs: [lenh.dongTuBody({ studentId: d0.sid, huong, toClassId: dich.id, lyDo: 'Thử N227' })] }), (x: any) => x.daChuyen.includes(d0.sid));
    const gd = gvcnViec(d0.c.id);
    assert(kq.dao && gd.u === GV2 && chuongGv2(gd.id) === 1, `đã chuyển: ${JSON.stringify(gd)}`);
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, d0.sid, kq.dao);
    assert(JSON.stringify(all(`SELECT id, note, class_id, assignee_user_id FROM tasks WHERE id = ? OR parent_task_id = ? ORDER BY id`, d0.c.id, d0.c.id)) === JSON.stringify(truoc)
      && chuongGv2(gd.id) === 0, 'Hoàn tác: Phụ trách + chuông về như cũ');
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
