/**
 * PHÉP KIỂM P7 SV-LO-TRINH (plan.md 1.6 N11, N12, N22 ⑤; thiết kế 24/10 mục 3.1–3.3, E1–E3, E9, E10):
 *  · một nút "Tạm dừng / Kết thúc học" mọi nơi, cả hai vào Lưu trữ, Quay lại học từ Lưu trữ;
 *  · Bước tiếp sau thi còn 2 hướng; Lộ trình mới LT1 / LT2 / RF / Khác, đầu vào = KQ thi thật, Case / PA cũ đóng "Kết thúc lộ trình".
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrSvLoTrinhTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number; addDays: any }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { migratePrSvLoTrinh } = await import('../migrate/prSvLoTrinh.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  console.log('\nP7 SV-LO-TRINH — một nút Tạm dừng / Kết thúc học, Quay lại học, Bước tiếp 2 hướng, Lộ trình mới');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  /** Chạy trong giao dịch rồi cuộn lại — phép kiểm không để dấu trên DB chung. */
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const keys = (ds: any[]) => ds.map((m) => m.key).join();

  // ------------------------------------------------------------------ Task 1: luật thuần
  const QUYEN_QL = { ghiLoTrinhTiep: false, chuyenLop: true, tamDung: true, quayLai: true, ketThuc: true, luuTru: true, boLuuTru: false, hocLai: true };
  check('SV-1 · menu ⋯: MỘT mục "Tạm dừng / Kết thúc học" (đang học / tạm dừng); Quay lại học cho HV tạm dừng hoặc đã kết thúc; không còn Lưu trữ / Bỏ lưu trữ / Học lại', () => {
    const dang = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: QUYEN_QL }, cycle: { ratio: false }, status: 'active' });
    assert(dang.slice(0, 3).map((m: any) => m.key).join() === 'info,chuyen-lop,tam-dung-ket-thuc', keys(dang));
    assert(dang.find((m: any) => m.key === 'tam-dung-ket-thuc').nhan === 'Tạm dừng / Kết thúc học', 'đúng chữ chủ SP');
    for (const k of ['luu-tru', 'bo-luu-tru', 'hoc-lai', 'tam-dung-thoi-hoc']) assert(!keys(dang).split(',').includes(k), `còn ${k}`);
    assert(!keys(dang).includes('quay-lai'), 'đang học: không Quay lại học');
    const dung = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { chiXem: true, quyen: QUYEN_QL }, cycle: { ratio: false }, status: 'inactive' });
    assert(keys(dung).includes('tam-dung-ket-thuc') && keys(dung).includes('quay-lai'), `tạm dừng: ${keys(dung)}`);
    /* [ĐX] em tạm dừng (Lưu trữ) vẫn Sửa thông tin liên hệ — TVV gọi mời học lại. */
    /* RKC (mở Q-B1): hồ sơ Lưu trữ có cả Lộ trình; Chuyển lớp đi qua Quay lại học. */
    assert(keys(dung).split(',')[0] === 'info' && keys(dung).split(',').includes('lo-trinh') && !keys(dung).includes('outcome') && !keys(dung).includes('chuyen-lop'), `tạm dừng: ${keys(dung)}`);
    const xong = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { chiXem: true, quyen: { ...QUYEN_QL, tamDung: false, ketThuc: false } }, cycle: { ratio: false }, status: 'finished' });
    assert(keys(xong) === 'info,lo-trinh,quay-lai,lich-su-sua', `kết thúc + lưu trữ: ${keys(xong)}`);   // RKC: em Kết thúc học sửa cả Lộ trình
    assert(d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: { ...QUYEN_QL, hocLai: false } }, cycle: null, status: 'finished' }).every((m: any) => m.key !== 'quay-lai'), 'không quyền Học lại → không Quay lại học');
    assert(d.NHAN_VIEC_QUAN_LY['quay-lai'] === 'Quay lại học', 'nhãn Quay lại học');
    const vai = (status: string) => keys(d.mucQuanLyDong({ suaHocVien: false, chuyenTiep: false, suaThongTin: true, suaThem: true, suaLoTrinh: false, gvLop: false }, { ft: true, status }));
    assert(vai('active') === 'info,tam-dung-ket-thuc,outcome,lich-su-sua', `⋯ theo vai (F14 = hồ sơ): ${vai('active')}`);
    assert(d.coTheTamDungKetThuc(QUYEN_QL, 'active').tamDung && d.coTheTamDungKetThuc(QUYEN_QL, 'active').ketThuc, 'đang học: cả hai');
    assert(!d.coTheTamDungKetThuc(QUYEN_QL, 'inactive').tamDung && d.coTheTamDungKetThuc(QUYEN_QL, 'inactive').ketThuc, 'tạm dừng: chỉ Kết thúc học');
    assert(!d.coTheTamDungKetThuc(QUYEN_QL, 'finished').ketThuc, 'đã kết thúc: không');
  });

  check('SV-2 · Bước tiếp (N51: 3 hướng — HT-1): goiYSauThi Đạt → "dung", chưa đạt / Không thi → Lộ trình mới, không Target → null; không trả hoc_lai (E9)', () => {
    assert(d.goiYSauThi({ khongThi: false, ketLuan: 'reached' }) === 'dung', 'Đạt');
    assert(d.goiYSauThi({ khongThi: false, ketLuan: 'not_reached' }) === 'lo_trinh_moi', 'Chưa đạt');
    assert(d.goiYSauThi({ khongThi: true, ketLuan: 'unknown' }) === 'lo_trinh_moi', 'Không thi');
    assert(d.goiYSauThi({ khongThi: false, ketLuan: 'unknown' }) === null, 'không Target');
    assert(d.NHAN_HUONG_SAU_THI.dung === 'Tạm dừng / Kết thúc học' && d.NHAN_SAU_THI.ket_thuc === 'Kết thúc học', 'nhãn');
    /* dữ liệu cũ vẫn đọc được */
    assert(['hoc_tiep', 'hoc_lai', 'tam_dung', 'ket_thuc', 'lo_trinh_moi'].every((k) => typeof d.NHAN_SAU_THI[k] === 'string'), 'đủ nhãn dữ liệu cũ');
  });

  check('SV-3a · route Khác: ROUTES + ROUTE_NAME, tên hiển thị dùng route_ten; lý do đóng Case "Kết thúc lộ trình"', () => {
    assert(d.ROUTES.includes('KHAC') && d.ROUTE_NAME.KHAC === 'Khác', 'route KHAC');
    assert(d.tenRoute({ route: 'KHAC', route_ten: 'Luyện Speaking 1–1' }) === 'Luyện Speaking 1–1' && d.tenRoute({ route: 'KHAC' }) === 'Khác' && d.tenRoute({ route: 'LT2' }) === 'LT2', 'tên');
    assert(d.SYSTEM_CLOSE_REASON_LABEL.ket_thuc_lo_trinh === 'Kết thúc lộ trình', 'lý do Case');
  });

  check('SV-3b · migrate prSvLoTrinh: HV Tạm dừng cũ → archived_at = ngày pause gần nhất (không có → updated_at / hôm nay); chạy hai lần không đổi thêm; cột route_ten, route KHAC (ngừng — không mở lớp)', () => thu(() => {
    const sid = get(`SELECT s.id FROM students s WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`).id;
    const sid2 = get(`SELECT s.id FROM students s WHERE s.status = 'active' AND s.archived_at IS NULL AND s.id != ? ORDER BY s.id LIMIT 1`, sid).id;
    conn.prepare(`UPDATE students SET status = 'inactive', archived_at = NULL WHERE id IN (?, ?)`).run(sid, sid2);
    conn.prepare(`INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'pause', '2026-08-03', 'Tạm dừng học', ?), (?, 'pause', '2026-09-01', 'Tạm dừng học', ?)`)
      .run(sid, TODAY, sid, TODAY);
    conn.prepare(`DELETE FROM journey_events WHERE student_id = ? AND event_type = 'pause'`).run(sid2);
    const lan1: string[] = [];
    migratePrSvLoTrinh(conn, lan1);
    assert(get('SELECT archived_at FROM students WHERE id = ?', sid).archived_at === '2026-09-01', 'ngày pause gần nhất');
    const a2 = get('SELECT archived_at FROM students WHERE id = ?', sid2).archived_at as string | null;
    assert(!!a2 && /^\d{4}-\d{2}-\d{2}$/.test(a2), `không có pause → có ngày: ${a2}`);
    assert(lan1.some((x) => /Tạm dừng/.test(x)), `lần 1 in dòng: ${lan1.join(' | ')}`);
    assert((conn.prepare('SELECT name FROM pragma_table_info(?)').all('learning_cycles') as any[]).some((c) => c.name === 'route_ten'), 'cột route_ten');
    const khac = get(`SELECT status FROM routes WHERE code = 'KHAC'`);
    assert(khac?.status === 'inactive', 'route KHAC ngừng (không chọn khi mở lớp)');
    const truoc = JSON.stringify(conn.prepare(`SELECT id, archived_at FROM students ORDER BY id`).all());
    const lan2: string[] = [];
    migratePrSvLoTrinh(conn, lan2);
    assert(lan2.length === 0 && JSON.stringify(conn.prepare(`SELECT id, archived_at FROM students ORDER BY id`).all()) === truoc, `lần 2 không đổi: ${lan2.join(' | ')}`);
  }));

  // ------------------------------------------------------------------ Task 2: máy chủ — trạng thái, Quay lại học, Lưu trữ
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const hangLoat: any = await import('../students/hangLoat.ts');
  const profile: any = await import('../students/profile.ts');
  const luuTru: any = await import('../classes/luuTru.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const mdk: any = await import('../fasttrack/monDangKy.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const lenhSvc: any = await import('../classes/lenhChuyen.ts'), veSvc: any = await import('../loTrinh/veLoTrinhCu.ts');
  const schedule: any = await import('../classes/schedule.ts');
  const { ngungHocCua } = await import('../fasttrack/attempts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  let seq = 0;
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const nguoi = (role: string, branches: string[]) => {
    seq += 1;
    return loadPrincipal(accounts.createAccount(P.admin, { email: `p7sv.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-p7sv', fullName: `Thử P7 ${seq}`, roles: [{ role, branches }] }).userId);
  };
  const lop = (route = 'LT1', tuanTruoc = 10) => {
    seq += 1;
    const start = t.addDays(T2, -7 * tuanTruoc);
    return intake.createClass(P.admin, { code: `MB P7-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route, startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
  };
  /** Em đang học lớp FT, lộ trình `route` Target 6.5 bắt đầu 10 tuần trước, MT1 có điểm L (điểm cũ phải ở lại lộ trình cũ). */
  const em = (classId: number, route = 'LT1') => {
    seq += 1;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-P7-${seq}`, `Học viên P7 ${seq}`, `hoc vien p7 ${seq}`, MB, NOW).lastInsertRowid);
    const bd = t.addDays(T2, -7 * 10);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, exam_month, start_period_id, started_at, status, created_at) VALUES (?,1,?,'FT',6.5,'2026-08',?,?, 'active', ?)`)
      .run(sid, route, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    const a = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`)
      .run(cy, sid, classId, week.ensurePeriod(t.addDays(T2, -7 * 4)).id, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(a, NOW);
    return { sid, cy, mt1: a };
  };
  const hs = (sid: number) => get('SELECT * FROM students WHERE id = ?', sid);
  const QL = P.mbManager;

  check('SV-4a · Tạm dừng → Lưu trữ (giữ lớp, ghi danh paused, lộ trình đứng yên); Hoàn tác xoá archived_at (E10); Kết thúc học → Lưu trữ', () => thu(() => {
    const L = lop(); const { sid, cy } = em(L);
    students.setStudentStatus(QL, sid, 'inactive', TODAY, 'Nghỉ hè');
    assert(hs(sid).status === 'inactive' && hs(sid).archived_at === TODAY, `tạm dừng vào Lưu trữ: ${JSON.stringify(hs(sid))}`);
    assert(get(`SELECT status FROM enrollments WHERE student_id = ?`, sid).status === 'paused' && get('SELECT status FROM learning_cycles WHERE id = ?', cy).status === 'active', 'giữ lớp + lộ trình');
    students.hoanTacTamDung(QL, sid);
    assert(hs(sid).status === 'active' && hs(sid).archived_at === null, 'Hoàn tác: hết lưu trữ (E10)');
    /* em tạm dừng (Lưu trữ) → Kết thúc học được, vẫn ở Lưu trữ */
    students.setStudentStatus(QL, sid, 'inactive', TODAY);
    students.setStudentStatus(QL, sid, 'finished', TODAY, 'Thôi hẳn');
    assert(hs(sid).status === 'finished' && !!hs(sid).archived_at, `tạm dừng → kết thúc vẫn lưu trữ: ${JSON.stringify(hs(sid))}`);
  }));

  check('SV-4b · hồ sơ HV tạm dừng (Lưu trữ): chỉ xem trừ Quay lại học · Kết thúc học · Sửa thông tin liên hệ ([ĐX]); lưới FT vẫn nhập bù', () => thu(() => {
    const L = lop(); const { sid } = em(L);
    students.setStudentStatus(QL, sid, 'inactive', TODAY);
    students.updateStudent(QL, sid, { phone: '0912345678', parentName: 'Mẹ Lan' });
    assert(hs(sid).phone === '0912345678', 'sửa liên hệ HV tạm dừng');
    assert(loi(() => students.updateStudent(QL, sid, { dauVao: null })) === null, 'RKC: sửa trường lộ trình HV tạm dừng được');
    const h = profile.studentProfile(QL, sid);
    assert(h.lopHoc.chiXem && h.lopHoc.quyen.quayLai && h.lopHoc.quyen.ketThuc && !h.lopHoc.quyen.tamDung && !h.lopHoc.quyen.chuyenLop, `cờ quyền: ${JSON.stringify(h.lopHoc)}`);
    assert(JSON.stringify(ngungHocCua('inactive', TODAY)) === '{"nhan":"Tạm dừng"}', 'lưới FT: HV tạm dừng hàng mờ, không khoá');
    assert(JSON.stringify(ngungHocCua('finished', TODAY)) === '{"nhan":"Lưu trữ"}', 'RKC: HV kết thúc + lưu trữ hàng mờ, vẫn sửa điểm');
  }));

  check('SV-4c · "Khi lưu, web sẽ" do máy chủ tính: tạm dừng (Lưu trữ · giữ chỗ · đóng Case — N539 ①) / kết thúc (rời lớp · đóng Case); RKC: lệnh chuyển lớp chờ → Kết thúc học có dòng "Huỷ quyết định…", lưu = huỷ luôn (API khác: hỏi); Tạm dừng giữ lệnh', () => thu(() => {
    const L = lop(); const { sid, cy } = em(L);
    conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, created_at, updated_at) VALUES (?,?,'reading','reading','Case P7','open',?,?)`).run(sid, cy, NOW, NOW);
    const td = thv.xemTruocTrangThai(QL, sid, false);
    assert(td.chan === null && td.dong[0] === 'Đưa HV vào Lưu trữ · Tạm dừng' && td.dong.some((x: string) => /Giữ chỗ ở MB P7-\d+ · lộ trình LT1 đứng yên/.test(x))
      && td.dong.some((x: string) => x === 'Đóng 1 Case'), JSON.stringify(td));
    const kt = thv.xemTruocTrangThai(QL, sid, true);
    assert(kt.dong.some((x: string) => /Rời MB P7-\d+ · kết thúc lộ trình LT1/.test(x)) && kt.dong.some((x: string) => /^Đóng 1 Case/.test(x)), JSON.stringify(kt));
    const L2 = lop();
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc) VALUES (?,?,?,'chuyen_lop','giua-khoa',?,?,?,?)`)
      .run(sid, L, L2, t.addDays(T2, 14), QL.userId, TODAY, NOW);
    const xtd = thv.xemTruocTrangThai(QL, sid, false);
    assert(xtd.chan === null && !xtd.huyLenh && !xtd.dong.some((x: string) => /^Huỷ quyết định/.test(x)), `N273 c1: Tạm dừng giữ lệnh: ${JSON.stringify(xtd)}`);
    const xt = thv.xemTruocTrangThai(QL, sid, true);
    assert(xt.chan === null && xt.huyLenh === true && xt.dong.some((x: string) => /^Huỷ quyết định chuyển lớp chờ W\d [A-Z]{3}/.test(x)), JSON.stringify(xt));
    const hoi = loi(() => thv.doiTrangThai(QL, sid, { status: 'finished', date: TODAY, reason: 'Thôi' }));
    assert(hoi?.status === 409 && hoi.details?.canXacNhan, `không cờ huyLenh → hỏi: ${hoi?.status} ${hoi?.message}`);
    thv.doiTrangThai(QL, sid, { status: 'finished', date: TODAY, reason: 'Thôi', huyLenh: true });
    assert(conn.prepare(`SELECT trang_thai FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`).get(sid).trang_thai !== 'cho', 'quyết định phải bị huỷ');
    assert(conn.prepare('SELECT status FROM students WHERE id = ?').get(sid).status === 'finished', 'HV phải Kết thúc học');
  }));

  check('SV-5a · Quay lại học: lớp cũ còn chạy → một bấm (hết lưu trữ, đang học, mốc resume) + Hoàn tác về Lưu trữ', () => thu(() => {
    const L = lop(); const { sid } = em(L);
    students.setStudentStatus(QL, sid, 'inactive', t.addDays(TODAY, -7));
    const tt = thv.thongTinQuayLai(QL, sid);
    assert(tt.hocTiep.duoc && tt.loTrinhMoi.duoc && !tt.chonLop && !tt.cycleId && tt.lopCu.id === L, JSON.stringify(tt));   // N224 ⑥: hai cách
    thv.quayLaiHoc(QL, sid, {});
    assert(hs(sid).status === 'active' && hs(sid).archived_at === null && get(`SELECT status FROM enrollments WHERE student_id = ?`, sid).status === 'active', 'đang học lại');
    assert(get(`SELECT COUNT(*) n FROM journey_events WHERE student_id = ? AND event_type = 'resume'`, sid).n === 1, 'mốc resume');
    thv.hoanTacQuayLai(QL, sid);
    assert(hs(sid).status === 'inactive' && !!hs(sid).archived_at, 'Hoàn tác → về Lưu trữ');
  }));

  check('SV-5b · Quay lại học: lớp cũ đã kết thúc → gợi ý lớp đang chạy cùng chương trình cùng chi nhánh (N22 ⑤), đổi được, Bắt đầu; N224: TVV xếp lớp mới được', () => thu(() => {
    const L = lop(); const { sid } = em(L);
    students.setStudentStatus(QL, sid, 'inactive', t.addDays(TODAY, -7));
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, L);
    const L2 = lop();
    const tt = thv.thongTinQuayLai(QL, sid);
    assert(tt.chonLop && tt.lopCu.daKetThuc && tt.goiYId !== null, JSON.stringify({ ...tt, lop: tt.lop.length }));
    const goiY = tt.lop.find((l: any) => l.id === tt.goiYId);
    assert(goiY.chiNhanhId === MB && goiY.ft && !tt.lop.some((l: any) => l.id === L), 'gợi ý cùng chi nhánh, FT, không lớp cũ');
    const TVV = nguoi('consultant', ['MB']);
    /* N224: sĩ số cho người xếp được lớp = nhóm xử lý (có TVV; trước: chỉ Quản lý). */
    assert(tt.lop.every((l: any) => l.siSo !== undefined) && thv.thongTinQuayLai(TVV, sid).lop.every((l: any) => l.siSo !== undefined), 'sĩ số cho nhóm xử lý');
    /* N224 (chủ SP 15/12): nhóm xử lý Lưu trữ (có TVV) Quay lại học MỌI hướng — TVV xếp lớp mới được (trước: 403 'TVV không xếp lớp mới'). */
    thv.quayLaiHoc(TVV, sid, { lopMoiId: L2 });
    assert(hs(sid).status === 'active' && hs(sid).archived_at === null && get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).class_id === L2, 'TVV: đang học lớp mới');
  }));

  check('SV-5c · Quay lại học: lộ trình đã đóng (tạm dừng sau thi) / HV kết thúc có KQ thi thật → mở panel Lộ trình mới; HV kết thúc giữa khoá → đường Học lại', () => thu(() => {
    const L = lop(); const a = em(L); const b = em(L); const c = em(L);
    conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id IN (?, ?)`).run(t.addDays(TODAY, -3), a.cy, b.cy);
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung' });
    const ta = thv.thongTinQuayLai(QL, a.sid);
    assert(ta.cycleId === a.cy && ta.duoc, JSON.stringify(ta));
    bt.chonBuocTiep(QL, b.cy, { chon: 'ket_thuc' });
    const tb = thv.thongTinQuayLai(QL, b.sid);
    assert(hs(b.sid).archived_at && tb.cycleId === b.cy, JSON.stringify(tb));
    students.setStudentStatus(QL, c.sid, 'finished', TODAY, 'Thôi');
    const tc = thv.thongTinQuayLai(QL, c.sid);
    assert(!tc.cycleId && tc.hocTiep.duoc && tc.loTrinhMoi.duoc, 'kết thúc giữa khoá → hộp hai cách (N224 ⑥: Học lại gộp vào)');
  }));

  check('SV-6 · hàng loạt "tam-dung": 3 HV, 1 HV có lệnh chuyển lớp chờ → N273 c1: không hỏi, lưu cả 3, lệnh vẫn chờ; Hoàn tác hàng loạt giữ nguyên lệnh', () => thu(() => {
    const L = lop(); const ds = [em(L), em(L), em(L)];
    const L2 = lop();
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc) VALUES (?,?,?,'chuyen_lop','giua-khoa',?,?,?,?)`)
      .run(ds[2].sid, L, L2, t.addDays(T2, 14), QL.userId, TODAY, NOW);
    const ids = ds.map((x) => x.sid);
    const xem = hangLoat.xemTruoc(QL, { viec: 'tam-dung', studentIds: ids });
    assert(xem.tong.duoc === 3 && xem.tong.lenhHuy === 0 && xem.tong.tomTat?.[0] === 'Đưa 3 HV vào Lưu trữ · Tạm dừng'
      && !xem.tong.tomTat?.some((x: string) => /quyết định/.test(x)), JSON.stringify(xem.tong));
    const kq = hangLoat.chay(QL, { viec: 'tam-dung', studentIds: ids, date: TODAY });
    assert(kq.ok.length === 3 && kq.failed.length === 0, JSON.stringify(kq));
    assert(ids.every((id) => hs(id).archived_at === TODAY), 'ba HV vào Lưu trữ');
    const lenh = () => get(`SELECT trang_thai, ly_do_huy FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, ds[2].sid);
    assert(lenh().trang_thai === 'cho', `N273 c1: quyết định giữ nguyên: ${JSON.stringify(lenh())}`);
    const nguoc = hangLoat.chay(QL, { viec: d.VIEC_NGUOC['tam-dung'], studentIds: kq.ok });
    assert(nguoc.ok.length === 3 && ids.every((id) => hs(id).status === 'active' && !hs(id).archived_at), 'Hoàn tác hàng loạt');
    assert(lenh().trang_thai === 'cho', `Hoàn tác giữ nguyên quyết định: ${JSON.stringify(lenh())}`);
  }));

  check('SV-6b · trang Lưu trữ: HV tạm dừng có nhãn "Tạm dừng · Có thể quay lại" + lớp giữ chỗ; HV kết thúc "Kết thúc học"; một cờ Quay lại học', () => thu(() => {
    const L = lop(); const a = em(L); const b = em(L);
    students.setStudentStatus(QL, a.sid, 'inactive', TODAY);
    students.setStudentStatus(QL, b.sid, 'finished', TODAY, 'Thôi');
    const r = luuTru.danhSachLuuTru(QL, {});
    const ra = r.hocVien.find((x: any) => x.id === a.sid); const rb = r.hocVien.find((x: any) => x.id === b.sid);
    assert(ra?.trangThai === 'tam-dung' && /^MB P7-\d+$/.test(ra.lopCuoi) && ra.coTheQuayLai, JSON.stringify(ra ?? r.hocVien.length));
    assert(rb?.trangThai === 'ket-thuc' && rb.coTheQuayLai, JSON.stringify(rb ?? 'không có HV kết thúc'));
  }));

  // ------------------------------------------------------------------ Task 3: máy chủ — Bước tiếp + Lộ trình mới
  /** Em có KQ thi thật (L 7 R 7 W 6.5 S 6.5 → OVR 7.0), một Case S mở + PA đang chạy của lộ trình đó. */
  const emThiXong = (classId: number, o: { khongThi?: boolean } = {}) => {
    const x = em(classId);
    if (o.khongThi) conn.prepare(`UPDATE learning_cycles SET thi_that_khong_thi = 1 WHERE id = ?`).run(x.cy);
    else conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`).run(t.addDays(TODAY, -3), x.cy);
    const caseId = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, created_at, updated_at) VALUES (?,?,'speaking','speaking','Case S P7','open',?,?)`)
      .run(x.sid, x.cy, NOW, NOW).lastInsertRowid);
    const paId = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, created_at, updated_at) VALUES (?, 'tutor', 'started', ?, ?)`).run(caseId, NOW, NOW).lastInsertRowid);
    return { ...x, caseId, paId };
  };
  const cyMoi = (sid: number) => get(`SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`, sid);
  const soMt = (cy: number) => get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled'`, cy).n as number;

  check('SV-7a · Lộ trình mới LT2 (Giữ lớp, LT1 xong → LT2 chọn sẵn): MT1–MT3, không ngày thi cũ (E1), đầu vào = KQ thi thật (E3), Case / PA cũ đóng "Kết thúc lộ trình"; Hoàn tác mở lại', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    const xem = bt.xemTruocLoTrinhMoi(QL, a.cy, {});
    assert(xem.routeGoiY === 'LT2' && xem.loi === null, JSON.stringify(xem));
    assert(xem.dong.some((x: string) => /^Tạo MT1–MT3: W\d [A-Z]{3} · W\d [A-Z]{3} · W\d [A-Z]{3}$/.test(x)), `tóm tắt MT: ${xem.dong.join(' | ')}`);
    assert(xem.dong.some((x: string) => /^Đầu vào = KQ thi \d\d\/\d\d\/\d{2}: L 7\.0 · R 7\.0 · W 6\.5 · S 6\.5$/.test(x)), `tóm tắt đầu vào: ${xem.dong.join(' | ')}`);
    assert(xem.dong.some((x: string) => /^Kết thúc LT1 · đóng 1 Case \(S\) — Kết thúc lộ trình$/.test(x)) && xem.dong.some((x: string) => x === 'Dừng 1 PA — Dừng · kết thúc lộ trình'), `tóm tắt Case: ${xem.dong.join(' | ')}`);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    const m = cyMoi(a.sid);
    assert(m.seq === 2 && m.route === 'LT2' && m.status === 'active', `lộ trình mới: ${JSON.stringify(m)}`);
    assert(m.exam_month === null && m.exam_date === null && m.exam_period_id === null, 'E1: không chép ngày thi');
    assert(m.baseline_listening === 7 && m.baseline_reading === 7 && m.baseline_writing === 6.5 && m.baseline_speaking === 6.5 && m.baseline_score === 7 && /KQ thi thật/.test(m.baseline_note ?? ''), `E3 đầu vào: ${JSON.stringify(m)}`);
    assert(soMt(m.id) === 3 && get('SELECT cycle_id FROM assessment_attempts WHERE id = ?', a.mt1).cycle_id === a.cy, 'MT1–MT3 mới, điểm cũ ở lại');
    const c = get('SELECT status, system_close_reason FROM sos_cases WHERE id = ?', a.caseId);
    const pa = get('SELECT status, closed_reason FROM case_interventions WHERE id = ?', a.paId);
    assert(c.status === 'done' && c.system_close_reason === 'ket_thuc_lo_trinh' && pa.status === 'cancelled' && pa.closed_reason === 'ket_thuc_lo_trinh', `Case / PA: ${JSON.stringify({ c, pa })}`);
    bt.boChonBuocTiep(QL, a.cy);
    assert(get('SELECT status FROM sos_cases WHERE id = ?', a.caseId).status !== 'done' && get('SELECT status FROM case_interventions WHERE id = ?', a.paId).status === 'started', 'Hoàn tác mở lại Case + PA');
  }));

  const n182: any = await import('../migrate/prN182.ts');
  const sosM: any = await import('../cases/sos.ts');
  check('N182 · lộ trình đã kết thúc: Mock lộ trình cũ nhập muộn không sinh Case; migrate đóng Case còn mở của lộ trình completed (PA "Kết thúc lộ trình"), Case lộ trình đang chạy (N140) giữ; chạy lại không đổi', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    const truoc = get('SELECT COUNT(*) n FROM sos_cases WHERE student_id = ?', a.sid).n;
    const mt = get('SELECT * FROM assessment_attempts WHERE id = ?', a.mt1);
    assert(sosM.raiseSignalsForResult(QL, mt, { sosLevel: 3, kckDuoi: false, expectation: 6, skills: [] }) === null
      && get('SELECT COUNT(*) n FROM sos_cases WHERE student_id = ?', a.sid).n === truoc, '(2) lượt của lộ trình đã đóng: không tín hiệu / Case');
    /* (1) dữ liệu cũ: Case kẹt ở lộ trình completed (không qua Bước tiếp) · Case của lộ trình đang chạy (chuyển lớp trong lộ trình — N140) giữ. */
    const b = emThiXong(L), c = emThiXong(L);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, b.cy);
    const dong = n182.dongCaseLoTrinhCu(conn);
    assert(dong.includes(b.caseId) && !dong.includes(c.caseId), `đóng: ${JSON.stringify(dong)}`);
    const cb = get('SELECT status, system_close_reason FROM sos_cases WHERE id = ?', b.caseId), pb = get('SELECT status, closed_reason FROM case_interventions WHERE id = ?', b.paId);
    assert(cb.status === 'done' && cb.system_close_reason === 'ket_thuc_lo_trinh' && pb.status === 'cancelled' && pb.closed_reason === 'ket_thuc_lo_trinh', JSON.stringify({ cb, pb }));
    assert(get('SELECT status FROM sos_cases WHERE id = ?', c.caseId).status === 'open' && get('SELECT status FROM case_interventions WHERE id = ?', c.paId).status === 'started', 'N140: lộ trình đang chạy giữ Case + PA');
    assert(n182.dongCaseLoTrinhCu(conn).length === 0, 'chạy lại không đổi');
  }));

  const n182b: any = await import('../migrate/prN182b.ts');
  const lich: any = await import('../fasttrack/skillSchedule.ts');
  check('N182 mở rộng · ca HV 479: Lộ trình mới → MT chưa điểm của lộ trình cũ huỷ "Kết thúc lộ trình", MT1 mới vào tuần MT2 cũ không bị N130 chặn (MT cũ có điểm cũng không chặn); Hoàn tác mở lại; migrate dữ liệu cũ, chạy lại 0', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    const W = t.addDays(T2, 7);
    const mtCu = (no: number, coDiem: boolean) => {
      const id = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,?,'mock',?,?,'planned',?)`)
        .run(a.cy, a.sid, no, L, week.ensurePeriod(W).id, NOW).lastInsertRowid);
      lich.ensureSkillRows(id);
      if (coDiem) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`).run(id, NOW);
      return id;
    };
    const mt2 = mtCu(2, false), mt3 = mtCu(3, true);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    const h2 = get('SELECT status, cancel_reason FROM assessment_attempts WHERE id = ?', mt2);
    assert(h2.status === 'cancelled' && h2.cancel_reason === 'Kết thúc lộ trình', `MT2 cũ chưa điểm: ${JSON.stringify(h2)}`);
    assert(get('SELECT status FROM assessment_attempts WHERE id = ?', mt3).status === 'planned', 'MT cũ đã có điểm giữ');
    const m = cyMoi(a.sid);
    const moi1 = get(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = 1`, m.id).id;
    lich.ensureSkillRows(moi1);
    const chan = lich.checkSkillWeekMove({ attemptId: moi1, skill: 'listening', newWeekStart: W }).blockers;
    assert(chan.length === 0, `N130 chỉ tính lộ trình đang chạy: ${JSON.stringify(chan)}`);
    assert(lich.mtKhacCungTuan(m.id, moi1, W).length === 0, 'mtKhacCungTuan bỏ lộ trình đã kết thúc');
    bt.boChonBuocTiep(QL, a.cy);
    const h2b = get('SELECT status, cancel_reason FROM assessment_attempts WHERE id = ?', mt2);
    assert(h2b.status === 'planned' && h2b.cancel_reason === null, `Hoàn tác mở lại MT: ${JSON.stringify(h2b)}`);
    /* Dữ liệu cũ (lộ trình đóng trước luật): migrate huỷ một lần; lộ trình đang chạy (vừa Hoàn tác) giữ. */
    const b = emThiXong(L);
    const mtB = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,2,'mock',?,?,'planned',?)`)
      .run(b.cy, b.sid, L, week.ensurePeriod(W).id, NOW).lastInsertRowid);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, b.cy);
    const huy = n182b.huyMtLoTrinhCu(conn);
    assert(huy.includes(mtB) && !huy.includes(mt2), `migrate: ${JSON.stringify(huy)}`);
    assert(n182b.huyMtLoTrinhCu(conn).length === 0, 'chạy lại không đổi');
  }));

  check('SV-7b · Lộ trình mới RF ở lớp RF (HV đang học → đường Chuyển lớp "Ngay bây giờ"): MT1–MT2, không ngày thi cũ, đầu vào thi thật, Case đóng "Kết thúc lộ trình"', () => thu(() => {
    const L = lop(); const RF = lop('RF'); const a = emThiXong(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'RF', lopMoiId: RF });
    const m = cyMoi(a.sid);
    assert(m.route === 'RF' && soMt(m.id) === 2 && m.exam_month === null && m.baseline_score === 7, `RF: ${JSON.stringify(m)} · MT ${soMt(m.id)}`);
    assert(get('SELECT system_close_reason FROM sos_cases WHERE id = ?', a.caseId).system_close_reason === 'ket_thuc_lo_trinh', 'Case cũ đóng Kết thúc lộ trình');
  }));

  check('SV-7c · Lộ trình "Khác": ô Tên bắt buộc (400 tại ô), Bỏ Target → không Target, 0 MT (không nhắc xếp MT), tên hiện ở lộ trình', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    assert(/tên lộ trình/i.test(loi(() => bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'KHAC', routeTen: '  ' }))?.message ?? ''), 'thiếu tên → 400');
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'KHAC', routeTen: 'Speaking 1-1', boTarget: true });
    const m = cyMoi(a.sid);
    assert(m.route === 'KHAC' && m.route_ten === 'Speaking 1-1' && m.target_score === null && !m.khong_cam_ket && soMt(m.id) === 0, `Khác: ${JSON.stringify(m)}`);
    assert(schedule.lichMtCua({ route: 'LT1', lich_mt: '[6,12,16]' }, 'KHAC').length === 0, 'lịch MT của lộ trình Khác rỗng → không nhắc xếp MT');
  }));

  check('SV-7d · không có KQ thi thật (Không thi) → đầu vào = MT có Overall gần nhất, ghi nguồn; không ghép điểm nhiều lần thi', () => thu(() => {
    const L = lop(); const a = emThiXong(L, { khongThi: true });
    for (const [k, b] of [['reading', 6.5], ['writing1', 6], ['writing2', 6], ['speaking', 6]] as const) {
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)`).run(a.mt1, k, b, NOW);
    }
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT1' });
    const m = cyMoi(a.sid);
    assert(m.baseline_attempt_id === a.mt1 && /MT1/.test(m.baseline_note ?? '') && m.baseline_listening === null, `đầu vào MT: ${JSON.stringify(m)}`);
  }));

  /* N153 ④ (chủ SP 07/12, HV Đỗ Thùy Dương CP FT 138 → CP FT RF 01): MỌI đường mở lộ trình mới có đầu vào — trước chỉ Bước tiếp P7. */
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const classesMod: any = await import('../classes/classes.ts');
  const duMt1 = (mt1: number) => {
    for (const [k, b] of [['reading', 6.5], ['writing1', 6], ['writing2', 6], ['speaking', 6]] as const) {
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)`).run(mt1, k, b, NOW);
    }
  };
  const chuyen = (sid: number, toClassId: number) => llt.apDungMotDong(P.admin, { sid, toClassId, ngay: TODAY, lyDo: 'Chuyển lớp', boiCanh: 'giua-khoa' });

  /** Bước tiếp "Lộ trình mới" ghi trước khi có panel P7 (JSON không có `loTrinhMoi`) — lệnh chuyển lớp thi hành sau vẫn đóng-mở. */
  const btCu = (cy: number) => conn.prepare(`UPDATE learning_cycles SET buoc_tiep = 'lo_trinh_moi', buoc_tiep_json = '{}' WHERE id = ?`).run(cy);

  check('N153-1 · Bước tiếp Lộ trình mới ghi trước (thiếu lựa chọn panel) → Chuyển lớp sang RF: đầu vào = KQ thi thật, hồ sơ HV hiện', () => thu(() => {
    const L = lop(); const RF = lop('RF'); const a = emThiXong(L);
    btCu(a.cy); chuyen(a.sid, RF);
    const m = cyMoi(a.sid);
    assert(m.id !== a.cy && m.baseline_score === 7 && m.baseline_listening === 7 && m.baseline_speaking === 6.5
      && m.baseline_source === 'previous_cycle' && /KQ thi thật/.test(m.baseline_note ?? ''), JSON.stringify(m));
    const b = profile.studentProfile(QL, a.sid).cycle?.baseline;
    assert(b?.score === 7 && b.bands?.listening === 7, `hồ sơ HV hiện đầu vào: ${JSON.stringify(b)}`);
  }));

  check('N153-2 · như trên, Không thi: đầu vào = MT có Overall gần nhất; không MT nào đủ Overall → giữ đầu vào cũ (FT → FT, cả W1 / W2 / Grammar)', () => thu(() => {
    const L = lop(); const L2 = lop(); const a = emThiXong(L, { khongThi: true }); duMt1(a.mt1);
    btCu(a.cy); chuyen(a.sid, L2);
    const m = cyMoi(a.sid);
    assert(m.id !== a.cy && m.baseline_attempt_id === a.mt1 && m.baseline_score === null && /MT1/.test(m.baseline_note ?? ''), `MT: ${JSON.stringify(m)}`);
    assert(profile.studentProfile(QL, a.sid).cycle?.baseline?.attemptId === a.mt1, 'hồ sơ HV hiện đầu vào MT1');
    const dv = classesMod.classRoster(QL, L2).find((x: any) => x.id === a.sid)?.dauVao;
    assert(dv?.reading === 6.5 && dv.speaking === 6 && dv.writing1 === 6 && dv.overall === 6, `danh sách lớp có hàng Đầu vào từ MT1: ${JSON.stringify(dv)}`);
    const b = emThiXong(L, { khongThi: true });
    conn.prepare(`UPDATE learning_cycles SET baseline_score = 5.5, baseline_listening = 5, baseline_writing1 = 5.5, baseline_grammar = 6, baseline_source = 'entrance' WHERE id = ?`).run(b.cy);
    btCu(b.cy); chuyen(b.sid, L2);
    const n = cyMoi(b.sid);
    assert(n.id !== b.cy && n.baseline_score === 5.5 && n.baseline_listening === 5 && n.baseline_writing1 === 5.5 && String(n.baseline_grammar) === '6' && n.baseline_source === 'entrance', `giữ đầu vào cũ: ${JSON.stringify(n)}`);
  }));

  check('N153-3 · Chuyển lớp FT → FT giữa lộ trình (LO-TRINH-THEO-HV): không mở lộ trình mới, đầu vào giữ nguyên', () => thu(() => {
    const L = lop(); const RF = lop('RF'); const a = em(L);
    conn.prepare(`UPDATE learning_cycles SET baseline_score = 5, baseline_source = 'entrance' WHERE id = ?`).run(a.cy);
    assert(chuyen(a.sid, RF).luat?.khoa === 'giu', 'FT → FT giữ lộ trình');
    const m = cyMoi(a.sid);
    assert(m.id === a.cy && m.baseline_score === 5, JSON.stringify(m));
  }));

  check('N153-4 · Học lại (HV kết thúc giữa khoá → lớp mới) và mở lộ trình tay: đầu vào từ lộ trình trước', () => thu(() => {
    const L = lop(); const a = em(L); duMt1(a.mt1);
    students.setStudentStatus(QL, a.sid, 'finished', TODAY, 'Thôi');
    const L2 = lop();
    students.hocLai(QL, a.sid, { date: TODAY, lyDo: 'Học lại', lopMoiId: L2 });
    const m = cyMoi(a.sid);
    assert(m.id !== a.cy && m.status === 'active' && m.baseline_attempt_id === a.mt1, `Học lại: ${JSON.stringify(m)}`);
    const b = em(L);
    conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 5.5, thi_that_s = 5.5 WHERE id = ?`).run(b.cy);
    cyc.createCycle(P.admin, { studentId: b.sid, route: 'LT2', startedAt: TODAY });
    const n = cyMoi(b.sid);
    assert(n.id !== b.cy && n.baseline_score === 6 && n.baseline_writing === 5.5 && /KQ thi thật/.test(n.baseline_note ?? ''), `lộ trình tay: ${JSON.stringify(n)}`);
  }));

  check('N153-5 · luật thuần: thi thật > MT; khác thang (FT → KET) không mang điểm; lớp thường → FT không giữ đầu vào cũ (MT0 lo)', () => {
    const tt = { programme_code: 'FT', route: 'LT1', thi_that_l: 5, thi_that_r: 4.5, thi_that_w: 6, thi_that_s: 4, thi_that_ngay: '2026-11-28' };
    assert(llt.dauVaoThiThat(tt)?.score === 5 && llt.dauVaoThiThat(tt).note === 'KQ thi thật 28/11/26', JSON.stringify(llt.dauVaoThiThat(tt)));
    assert(llt.dauVaoThiThat({ ...tt, thi_that_khong_thi: 1 }) === null && llt.dauVaoThiThat({ ...tt, thi_that_s: null }) === null, 'Không thi / thiếu kỹ năng → null');
    assert(llt.dauVaoLoTrinhMoi(tt, { ft: false, ma: 'KET' }, true) === null, 'FT → KET: khác thang');
    assert(llt.dauVaoLoTrinhMoi(tt, { ft: false, ma: 'BE' }) === null && llt.dauVaoLoTrinhMoi(tt, { ft: false, ma: 'BE' }, true)?.score === 5, 'đích lớp thường: chỉ đường sau thi');
    assert(llt.dauVaoLoTrinhMoi({ id: -1, programme_code: 'FOU', route: null, baseline_score: 5 }, { ft: true, ma: 'FT' }) === null, 'lớp thường → FT: không giữ đầu vào cũ');
  });

  check('SV-8 · lộ trình theo HV (LO-TRINH-THEO-HV): RF giữ lớp LT hợp lệ, LT2 vào lớp RF hợp lệ; Giữ lớp đã kết thúc → máy chủ tự mở lại lớp (E2)', () => thu(() => {
    const L = lop(); const RF = lop('RF'); const a = emThiXong(L);
    assert(!bt.xemTruocLoTrinhMoi(QL, a.cy, { route: 'RF' }).loi, 'RF giữ lớp LT: không lỗi');
    assert(!bt.xemTruocLoTrinhMoi(QL, a.cy, { route: 'LT2', lopMoiId: RF }).loi, 'LT2 vào lớp RF: không lỗi');
    void loi;
    /* E2: tạm dừng sau thi → lớp kết thúc → Lộ trình mới "Giữ lớp" */
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung' });
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT2' });
    assert(get('SELECT status FROM classes WHERE id = ?', L).status === 'active' && cyMoi(a.sid).route === 'LT2' && hs(a.sid).status === 'active', 'E2: mở lại lớp, không 400');
  }));

  check('SV-9 · Bước tiếp "Tạm dừng / Kết thúc học" trong panel: ô tắt → ket_thuc + Lưu trữ, ô bật → tam_dung + Lưu trữ; ngày + lý do của hộp được ghi; Hoàn tác', () => thu(() => {
    const L = lop(); const a = emThiXong(L); const b = emThiXong(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'ket_thuc', lyDo: 'Đi du học' });
    assert(hs(a.sid).status === 'finished' && !!hs(a.sid).archived_at, 'Kết thúc học + Lưu trữ');
    assert(get(`SELECT detail FROM journey_events WHERE student_id = ? AND event_type = 'finish' ORDER BY id DESC LIMIT 1`, a.sid)?.detail === 'Đi du học', 'lý do của hộp');
    bt.chonBuocTiep(QL, b.cy, { chon: 'tam_dung' });
    assert(hs(b.sid).status === 'inactive' && !!hs(b.sid).archived_at, 'Tạm dừng + Lưu trữ');
    bt.boChonBuocTiep(QL, b.cy);
    assert(hs(b.sid).status === 'active' && !hs(b.sid).archived_at, 'Hoàn tác');
  }));

  check('SV-9b · trần câu SQL đường mới (không theo số học viên): xem trước Lộ trình mới ≤ 20 · Quay lại học (Lộ trình mới ≤ 20 / chọn lớp ≤ 26) · xem trước Tạm dừng ≤ 12', () => thu(() => {
    const L = lop(); const a = emThiXong(L); const b = em(L);
    /* Như một GET thật (`chayTrongRequest`: nhớ trong request, nạp trước phạm vi) — cùng cách đo `tocDo.run.ts`. */
    const do_ = (fn: () => unknown) => { xoaNho(); const s0 = soCauSql(); chayTrongRequest('GET', fn); return soCauSql() - s0; };
    const ltm = do_(() => bt.xemTruocLoTrinhMoi(QL, a.cy, { route: 'RF' }));
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung' });
    const qlLtm = do_(() => thv.thongTinQuayLai(QL, a.sid));
    students.setStudentStatus(QL, b.sid, 'inactive', t.addDays(TODAY, -7));
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(L);
    const qlLop = do_(() => thv.thongTinQuayLai(QL, b.sid));
    const td = do_(() => thv.xemTruocTrangThai(QL, a.sid, true));
    console.log(`      (đo: xem trước Lộ trình mới ${ltm} · Quay lại học → Lộ trình mới ${qlLtm} · → chọn lớp ${qlLop} · xem trước Tạm dừng ${td} câu)`);
    assert(ltm <= 20 && qlLtm <= 20 && qlLop <= 26 && td <= 12, `vượt trần: ${ltm} / ${qlLtm} / ${qlLop} / ${td}`);
  }));

  // ------------------------------------------------------------------ Rà sâu PTA Plan #582
  const fs = await import('node:fs');
  check('SV-10 · (rà 1) Hoàn tác Tạm dừng MỘT HV: TVV (student.edit_more) hoàn tác được qua /hoan-tac-tam-dung; N224 lệch 12: hàng loạt cùng hàm một em (TVV được); web một HV gọi đường riêng', () => thu(() => {
    const L = lop(); const { sid } = em(L); const b = em(L);
    const TVV = nguoi('consultant', ['MB']);
    students.setStudentStatus(TVV, sid, 'inactive', TODAY);
    students.hoanTacTamDung(TVV, sid);
    assert(hs(sid).status === 'active' && hs(sid).archived_at === null, 'TVV hoàn tác một HV');
    students.setStudentStatus(QL, b.sid, 'inactive', TODAY);
    /* N224 lệch 12 (chủ SP 15/12): hàng loạt dùng ĐÚNG hàm quyền của một em — TVV hoàn tác được như ở hồ sơ (trước: hàng loạt giữ cycle.edit, TVV 403). */
    const hl = hangLoat.chay(TVV, { viec: 'hoan-tac-tam-dung', studentIds: [b.sid] });
    assert(hl.ok.join() === String(b.sid) && hs(b.sid).status === 'active', `hàng loạt: TVV được (N224) ${JSON.stringify(hl)}`);
    const web = fs.readFileSync('web/src/modules/students/HopTamDungKetThuc.tsx', 'utf8');
    assert(/mot && !ketThuc[\s\S]{0,200}\/hoan-tac-tam-dung`/.test(web), 'web một HV Tạm dừng → POST /students/:id/hoan-tac-tam-dung');
  }));

  check('SV-11 · (rà 2) Hoàn tác Kết thúc học của HV đang Tạm dừng → về Tạm dừng, giữ ngày Lưu trữ cũ (không NULL); HV đang học → hết Lưu trữ', () => thu(() => {
    const L = lop(); const { sid } = em(L);
    const ngayDung = t.addDays(TODAY, -9);
    students.setStudentStatus(QL, sid, 'inactive', ngayDung);
    students.setStudentStatus(QL, sid, 'finished', TODAY, 'Thôi hẳn');
    students.hoanTacKetThuc(QL, sid);
    assert(hs(sid).status === 'inactive' && hs(sid).archived_at === ngayDung, `về Tạm dừng, Lưu trữ ${ngayDung}: ${JSON.stringify(hs(sid))}`);
    const b = em(lop());
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(b.cy);
    students.setStudentStatus(QL, b.sid, 'finished', TODAY, 'Thôi');
    students.hoanTacKetThuc(QL, b.sid);
    assert(hs(b.sid).status === 'active' && hs(b.sid).archived_at === null, 'đang học → ra khỏi Lưu trữ');
  }));

  /* Chủ SP 26/11 (thay P7 rà 3): em trong Lưu trữ (Tạm dừng / Kết thúc học) không còn việc "Chọn bước tiếp" — đã có Quay lại học. */
  check('SV-12 · HV Tạm dừng (Lưu trữ) có KQ thi thật KHÔNG còn việc "Chọn bước tiếp"; HV Tạm dừng chưa lưu trữ (trước P7) còn; HV Kết thúc học đã lưu trữ thì không', () => thu(() => {
    const L = lop(); const a = emThiXong(L); const b = emThiXong(L); const c = emThiXong(L);
    students.setStudentStatus(QL, a.sid, 'inactive', TODAY);
    xoaNho();
    assert(hs(a.sid).archived_at && bt.choBuocTiep(a.sid).length === 0, 'tạm dừng (Lưu trữ) → còn việc');
    /* em tạm dừng TRƯỚC P7 (chưa lưu trữ) → migrate lưu trữ → việc còn */
    conn.prepare(`UPDATE students SET status = 'inactive', archived_at = NULL WHERE id = ?`).run(b.sid);
    xoaNho();
    assert(bt.choBuocTiep(b.sid).length === 1, 'trước migrate có việc');
    migratePrSvLoTrinh(conn, []);
    xoaNho();
    assert(hs(b.sid).archived_at && bt.choBuocTiep(b.sid).length === 0, 'sau migrate (vào Lưu trữ) còn việc');
    conn.prepare(`UPDATE students SET status = 'finished', archived_at = ? WHERE id = ?`).run(TODAY, c.sid);
    xoaNho();
    assert(bt.choBuocTiep(c.sid).length === 0, 'kết thúc + lưu trữ → không việc');
  }));

  check('SV-12b · (rà #2219 P1-1) Lộ trình mới khi HV VẪN đang học: Kết thúc + Học lại nối liền KHÔNG đóng việc Lưu trữ (Trao đổi với PH đang mở vẫn mở)', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    const bp = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc) VALUES (?, 'thử', ?, 'mo', ?)`).run(a.sid, TODAY, new Date().toISOString()).lastInsertRowid);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT2' });
    assert(get('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', bp).t === 'mo', 'Lộ trình mới đóng Trao đổi với PH của HV đang học');
  }));

  check('SV-13 · (rà 4) hướng tiếp theo lộ trình đã chọn: LT2 Giữ lớp (lớp LT) → "Lên LT2" ở Tổng kết', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT2' });
    const h = get(`SELECT huong_tiep FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1`, a.cy)?.huong_tiep;
    assert(h === 'len_lt2', `hướng: ${h}`);
  }));

  check('SV-14 · (rà 5) Lộ trình mới khi HV Tạm dừng → Hoàn tác trả Tạm dừng đúng ngày cũ (không hôm nay)', () => thu(() => {
    const L = lop(); const a = emThiXong(L);
    const ngayDung = t.addDays(TODAY, -5);
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung', date: ngayDung });
    assert(hs(a.sid).archived_at === ngayDung, `tạm dừng ${ngayDung}: ${hs(a.sid).archived_at}`);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    assert(hs(a.sid).status === 'active' && !hs(a.sid).archived_at, 'Lộ trình mới: đang học');
    bt.boChonBuocTiep(QL, a.cy);
    assert(hs(a.sid).status === 'inactive' && hs(a.sid).archived_at === ngayDung, `Hoàn tác: ${JSON.stringify({ s: hs(a.sid).status, a: hs(a.sid).archived_at })}`);
  }));

  check('SV-15 · (rà 6, 7, 8) câu báo theo trạng thái thật (NGHI-HOC-LUU-TRU: HV FT còn lộ trình chạy cũng vào Lưu trữ); xem trước Lộ trình mới: lớp ngoài phạm vi 403, tuần sai 400; xem trước Tạm dừng chỉ đếm Case của HV được tính', () => thu(() => {
    const L = lop(); const a = em(L);
    const r = thv.doiTrangThai(QL, a.sid, { status: 'finished', date: TODAY, reason: 'Thôi' });
    assert(r.archived_at === TODAY && r.thongBao === 'Đã vào Lưu trữ · Kết thúc học', `NGHI-HOC-LUU-TRU: ${r.thongBao}`);
    const b = em(L);
    assert(thv.doiTrangThai(QL, b.sid, { status: 'inactive', date: TODAY }).thongBao === 'Đã vào Lưu trữ · Tạm dừng', 'tạm dừng');
    const x = emThiXong(lop());
    const cnKhac = get(`SELECT id, code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`);
    const start = t.addDays(T2, -70);
    const lopHn = intake.createClass(P.admin, { code: `${cnKhac.code} P7-${++seq}`, branchId: cnKhac.id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id;
    assert(loi(() => bt.xemTruocLoTrinhMoi(QL, x.cy, { lopMoiId: lopHn }))?.status === 403, 'lớp chi nhánh khác → 403');
    assert(loi(() => bt.xemTruocLoTrinhMoi(QL, x.cy, { batDau: 'abc' }))?.status === 400, 'tuần sai → 400');
    /* Case của em đã tạm dừng không tính vào "Đóng n Case" khi tạm dừng cả lô */
    const c = emThiXong(lop());
    students.setStudentStatus(QL, c.sid, 'inactive', TODAY);
    const d2 = emThiXong(lop());
    const tt = thv.tomTatTrangThai([c.sid, d2.sid], false);
    assert(tt.soCase === 1 && tt.dong.includes('Đóng 1 Case'), JSON.stringify(tt));
  }));

  // ------------------------------------------------------------------ HOC-TIEP (N51, chủ SP 18/11): hướng thứ ba "Học tiếp"
  const ts: any = await import('../students/tamDung.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const kqThi: any = await import('../phanTich/ketQuaThi.ts');
  const { migratePrHocTiep } = await import('../migrate/prHocTiep.ts');
  /** Một điều kiện N46 (`CASE_SAU_THI_SQL`) cho Case của em — true = việc Case / PA ẩn khỏi Công việc. */
  const anViecCase = (caseId: number) => !!get(`SELECT ${ts.CASE_SAU_THI_SQL('sc', 'sc.student_id')} AS x FROM sos_cases sc WHERE sc.id = ?`, caseId).x;
  const luotConKeHoach = (cy: number) => get(`SELECT COUNT(*) n FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status = 'planned' AND ${ts.LUOT_CON_KE_HOACH_SQL('a')}`, cy).n as number;
  const choChon = (sid: number) => bt.choBuocTiep(sid).map((x: any) => x.id);
  const thiKhoang = (sid: number) => { xoaNho(); return kqThi.thiThatTrongKhoang(null, { branchId: null, tu: t.addDays(TODAY, -60), den: TODAY }, { boQuyen: true }).filter((x: any) => x.dong.studentId === sid).map((x: any) => x.dong); };
  /** Em thi xong (KQ L7 R7 W6.5 S6.5 · 3 ngày trước) có MT2 chưa làm, ngày thi dự kiến + ghi chú lịch thi (phải về "chưa thi" khi Học tiếp). */
  const emHocTiep = (L: number) => {
    const a = emThiXong(L);
    conn.prepare(`UPDATE learning_cycles SET exam_date = ?, exam_month = ?, lich_thi_ghi_chu = 'họp 1', outcome = 'reached', outcome_score = 7 WHERE id = ?`).run(t.addDays(TODAY, -3), t.addDays(TODAY, -3).slice(0, 7), a.cy);
    const mt2 = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,2,'mock',?,?,'planned',?)`)
      .run(a.cy, a.sid, L, week.ensurePeriod(t.addDays(T2, 14)).id, NOW).lastInsertRowid);
    return { ...a, mt2 };
  };

  check('HT-1 · Bước tiếp 3 hướng: Tạm dừng / Kết thúc học · Học tiếp · Lộ trình mới; `hoc_tiep` không thuộc nhóm "kết thúc lộ trình đã thi" (DA_THI_THAT)', () => {
    assert(d.HUONG_SAU_THI.join() === 'dung,hoc_tiep,lo_trinh_moi', d.HUONG_SAU_THI.join());
    assert(d.NHAN_HUONG_SAU_THI.hoc_tiep === 'Học tiếp' && d.NHAN_SAU_THI.hoc_tiep === 'Học tiếp', 'nhãn');
    assert(!d.LUA_CHON_SAU_THI.includes('hoc_tiep'), 'hoc_tiep ngoài LUA_CHON_SAU_THI (N46 ngoại lệ, MT giữ)');
  });

  check('HT-2 · Học tiếp mặc định: cùng lộ trình (lớp, Target, Case / PA, MT) · KQ vào lịch sử · lộ trình về "chưa thi" · việc Case / MT hiện lại (N46) · Phân tích giữ KQ · Hoàn tác trả nguyên', () => thu(() => {
    const L = lop(); const a = emHocTiep(L);
    const truoc = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(anViecCase(a.caseId) && luotConKeHoach(a.cy) === 0 && choChon(a.sid).includes(a.cy), 'trước: N46 ẩn việc, MT2 không còn kế hoạch, chờ chọn bước tiếp');
    const kq = bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep' });
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(kq.chon === 'hoc_tiep' && kq.hoanTacDuoc && /OVR 7\.0/.test(kq.daXong) && kq.ngayThi === truoc.thi_that_ngay, `trạng thái: ${JSON.stringify(kq)}`);
    assert(c.status === 'active' && c.seq === truoc.seq && c.target_score === 6.5 && cyMoi(a.sid).id === a.cy, 'cùng lộ trình, Target giữ, không lộ trình mới');
    assert(get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id === L, 'lớp cũ');
    assert(c.thi_that_l === null && c.thi_that_s === null && c.outcome_score === null && c.exam_date === null && c.exam_month === null && c.lich_thi_ghi_chu === null, `về chưa thi: ${JSON.stringify(c)}`);
    assert(d.trangThaiSauThi(c, TODAY).giaiDoan === 'chua_thi', 'Lịch thi / Công việc: chờ thi lần sau');
    assert(get('SELECT status FROM sos_cases WHERE id = ?', a.caseId).status === 'open' && get('SELECT status FROM case_interventions WHERE id = ?', a.paId).status === 'started', 'Case / PA giữ');
    assert(!anViecCase(a.caseId) && luotConKeHoach(a.cy) === 1 && !choChon(a.sid).length, 'N51: việc Case / MT2 hiện lại, hết việc Chọn bước tiếp');
    const h = get('SELECT * FROM thi_that_lich_su WHERE cycle_id = ?', a.cy);
    assert(h && h.thi_that_l === 7 && h.thi_that_s === 6.5 && h.outcome_score === 7 && h.class_id === L && h.ngay_thi === truoc.thi_that_ngay && h.chon_boi === QL.userId, `lịch sử: ${JSON.stringify(h)}`);
    const pt = thiKhoang(a.sid);
    assert(pt.length === 1 && pt[0].buocTiep === 'hoc_tiep' && pt[0].ovr === 7 && pt[0].lop && pt[0].ngayThi === truoc.thi_that_ngay, `Phân tích giữ KQ: ${JSON.stringify(pt)}`);
    /* Bấm lại đúng lựa chọn → không làm lại (một dòng lịch sử). */
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep' });
    assert(get('SELECT COUNT(*) n FROM thi_that_lich_su WHERE cycle_id = ?', a.cy).n === 1, 'bấm đúp không chép hai lần');
    bt.boChonBuocTiep(QL, a.cy);
    const sau = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    const cot = ['thi_that_ngay', 'thi_that_l', 'thi_that_r', 'thi_that_w', 'thi_that_s', 'outcome', 'outcome_score', 'exam_date', 'exam_month', 'lich_thi_ghi_chu', 'target_score'];
    assert(cot.every((k) => sau[k] === truoc[k]) && sau.buoc_tiep === null, `Hoàn tác trả nguyên: ${JSON.stringify(cot.map((k) => [k, truoc[k], sau[k]]))}`);
    assert(!get('SELECT 1 x FROM thi_that_lich_su WHERE cycle_id = ?', a.cy) && anViecCase(a.caseId) && choChon(a.sid).includes(a.cy), 'Hoàn tác: hết lịch sử, N46 ẩn lại, việc Chọn bước tiếp về');
  }));

  check('VH3-⑫ · Học tiếp ghi "Thi tiếp" (tháng HOẶC ngày — N121) vào lịch thi + kỹ năng học; sai dạng / quá khứ → 400; Hoàn tác trả nguyên (lịch do chính lần chọn đặt không bị coi là lần thi sau)', () => thu(() => {
    const L = lop(); const a = emHocTiep(L);
    const truoc = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(loi(() => bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', thiTiep: '2020-01' }))?.status === 400, 'tháng quá khứ → 400');
    assert(loi(() => bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', thiTiep: 'tháng ba' }))?.status === 400, 'sai dạng → 400');
    assert(get('SELECT thi_that_l FROM learning_cycles WHERE id = ?', a.cy).thi_that_l === 7, '400 không đổi gì');
    const thang = `${Number(TODAY.slice(0, 4)) + 1}-03`;
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', thiTiep: thang, monDangKy: ['listening', 'reading', 'speaking'] });
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.exam_month === thang && c.exam_date === null && JSON.parse(c.mon_dang_ky ?? 'null')?.join() === 'listening,reading,speaking', `lịch thi tháng + môn: ${c.exam_month} ${c.exam_date} · ${c.mon_dang_ky}`);
    assert(!(bt.trangThaiBuocTiep(QL, a.cy)?.lanSauGiu ?? []).length, 'lịch do lần chọn đặt — không "dữ liệu lần thi sau"');
    bt.boChonBuocTiep(QL, a.cy);
    const sau = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(sau.exam_date === truoc.exam_date && sau.exam_month === truoc.exam_month && (sau.mon_dang_ky ?? null) === (truoc.mon_dang_ky ?? null) && sau.thi_that_l === 7, `Hoàn tác trả lịch + môn: ${sau.exam_date} · ${sau.mon_dang_ky}`);
    const ngayTiep = `${Number(TODAY.slice(0, 4)) + 1}-03-15`;
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', thiTiep: ngayTiep });
    assert(get('SELECT exam_date FROM learning_cycles WHERE id = ?', a.cy).exam_date === ngayTiep, 'ngày thi tiếp');
  }));

  check('VH3-⑫ (rà #2552) · docThiTiep chung bộ đọc Lịch thi (2027-13 / 2027-02-30 / ngoài ±3 năm → 400) · Lộ trình mới 3 đường đều ghi lịch đúng cột: Ngay (Lớp này) · lệnh lớp khác (ngày đủ → exam_date, không ghi thô vào exam_month) · Hẹn → bắt đầu', () => thu(() => {
    const nam = Number(TODAY.slice(0, 4)) + 1;
    for (const sai of [`${nam}-13`, `${nam}-02-30`, `${nam + 9}-01`]) assert(loi(() => bt.docThiTiep(sai, TODAY))?.status === 400, `${sai} → 400`);
    assert(bt.docThiTiep(`${nam}-03`, TODAY) === `${nam}-03` && bt.docThiTiep(`15/03/${nam}`, TODAY) === `${nam}-03-15`, 'tháng / ngày dd/mm/yyyy hợp lệ');
    /* Ngay · Lớp này */
    const L = lop(); const a = emThiXong(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi', thiTiep: `${nam}-04-10` });
    const m = cyMoi(a.sid);
    assert(m.id !== a.cy && m.exam_date === `${nam}-04-10` && m.exam_month === `${nam}-04`, `Ngay: ${m.exam_month} · ${m.exam_date}`);
    /* Lệnh lớp khác (HV đang học → Chuyển lớp "Ngay bây giờ") — ngày đủ */
    const L2 = lop(); const RF = lop('RF'); const b = emThiXong(L2);
    bt.chonBuocTiep(QL, b.cy, { chon: 'lo_trinh_moi', route: 'RF', lopMoiId: RF, thiTiep: `${nam}-05-20` });
    const mb = cyMoi(b.sid);
    assert(mb.route === 'RF' && mb.exam_date === `${nam}-05-20` && mb.exam_month === `${nam}-05`, `lệnh lớp khác: ${mb.exam_month} · ${mb.exam_date}`);
    /* Hẹn bắt đầu → tới tuần đó (cron) */
    const L3 = lop(); const c = emThiXong(L3);
    const hen = (d.tuanChonDuoc(TODAY) as string[])[0];
    bt.chonBuocTiep(QL, c.cy, { chon: 'lo_trinh_moi', batDau: hen, thiTiep: `${nam}-06` });
    assert(cyMoi(c.sid).id === c.cy, 'Hẹn: chưa mở lộ trình mới');
    const cuNgay = dcfg.getConfig('demo_date');
    try { dcfg.setConfig('demo_date', hen); bt.batDauHenDenHan(hen); } finally { dcfg.setConfig('demo_date', cuNgay); }
    const mc = cyMoi(c.sid);
    assert(mc.id !== c.cy && mc.exam_month === `${nam}-06` && mc.exam_date === null && get('SELECT buoc_tiep FROM learning_cycles WHERE id = ?', c.cy).buoc_tiep === 'lo_trinh_moi', `Hẹn → bắt đầu: ${JSON.stringify(mc)}`);
  }));

  check('VH3-⑫ (rà #2552 ③ ④) · Hoàn tác Học tiếp: môn đã bị người khác đổi giữa chừng → GIỮ; môn còn đúng → trả + Case môn bỏ đóng lần này mở lại', () => thu(() => {
    const L = lop(); const a = emHocTiep(L);
    const kn = get('SELECT topic FROM sos_cases WHERE id = ?', a.caseId).topic as string;
    const con = ['listening', 'reading', 'writing1', 'writing2', 'speaking'].filter((k) => !k.startsWith(kn === 'writing' ? 'writing' : kn));
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', monDangKy: con });
    const dong = get('SELECT status, system_close_reason FROM sos_cases WHERE id = ?', a.caseId);
    assert(dong.status === 'done' && dong.system_close_reason === 'khong_con_hoc_mon', `bỏ môn → Case đóng: ${JSON.stringify(dong)}`);
    bt.boChonBuocTiep(QL, a.cy);
    assert(get('SELECT status FROM sos_cases WHERE id = ?', a.caseId).status !== 'done' && get('SELECT mon_dang_ky FROM learning_cycles WHERE id = ?', a.cy).mon_dang_ky === null, 'Hoàn tác: môn đủ lại + Case mở lại');
    /* Người khác đổi môn sau Học tiếp → Hoàn tác không đè. */
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', monDangKy: ['listening', 'reading', 'writing1', 'writing2'] });
    mdk.apMonDangKy(QL, a.cy, ['listening', 'reading']);
    bt.boChonBuocTiep(QL, a.cy);
    assert(get('SELECT mon_dang_ky FROM learning_cycles WHERE id = ?', a.cy).mon_dang_ky === JSON.stringify(['listening', 'reading']), 'môn người khác vừa sửa được giữ');
  }));

  check('HT-3 · Học tiếp đổi Target + lớp (đúng đường Chuyển lớp, FT → FT giữ lộ trình) · lớp không FT → 400 · Đổi sang Tạm dừng trả KQ + Target', () => thu(() => {
    const L = lop(); const L2 = lop(); const a = emHocTiep(L);
    const lopTh = get(`SELECT id FROM classes WHERE is_fast_track = 0 AND status = 'active' AND branch_id = ? LIMIT 1`, MB)?.id;
    if (lopTh) assert(loi(() => bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', lopMoiId: lopTh }))?.status === 400 && get('SELECT thi_that_l FROM learning_cycles WHERE id = ?', a.cy).thi_that_l === 7, 'lớp thường → 400, không đổi gì');
    const kq = bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', mucTieu: '7.0', lopMoiId: L2 });
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.status === 'active' && c.target_score === 7 && cyMoi(a.sid).id === a.cy, `cùng lộ trình, Target 7: ${JSON.stringify(c)}`);
    assert(get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id === L2, 'đã chuyển lớp');
    assert(get('SELECT class_id, cycle_id FROM assessment_attempts WHERE id = ?', a.mt2).class_id === L2 && get('SELECT cycle_id FROM assessment_attempts WHERE id = ?', a.mt1).cycle_id === a.cy, 'MT chưa làm theo HV, điểm cũ cùng lộ trình');
    assert(get(`SELECT COUNT(*) n FROM cycle_target_revisions WHERE cycle_id = ?`, a.cy).n >= 1, 'Sửa Target có lịch sử');
    assert(!kq.hoanTacDuoc, 'đã chuyển lớp → web ẩn Hoàn tác (Đổi vẫn được)');
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung' });
    const s2 = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(s2.thi_that_l === 7 && s2.outcome_score === 7 && s2.target_score === 6.5 && s2.buoc_tiep === 'tam_dung' && s2.status === 'completed', `Đổi → Tạm dừng: ${JSON.stringify(s2)}`);
    assert(!get('SELECT 1 x FROM thi_that_lich_su WHERE cycle_id = ?', a.cy) && hs(a.sid).status === 'inactive', 'lịch sử gỡ, HV Tạm dừng');
  }));

  check('HT-3b · R2 C6: Học tiếp đổi lớp có `dao` → Hoàn tác: HV về lớp cũ, lựa chọn về chờ chọn, DB y như trước (trừ nhật ký / chuông); lần hai 404/409; GV 403', () => thu(() => {
    const L = lop(); const L2 = lop(); const a = emHocTiep(L);
    const BO = new Set(['audit_logs', 'ghi_dao', 'notifications', 'demo_config']);
    const bang = (conn.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all() as any[]).map((r) => r.name as string).filter((b) => !BO.has(b));
    const chup = () => new Map(bang.map((b) => [b, JSON.stringify(conn.prepare(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).all())]));
    const truoc = chup();
    const kq = bt.chonBuocTiepCoHoanTac(QL, a.cy, { chon: 'hoc_tiep', mucTieu: '7.0', lopMoiId: L2 });
    assert(kq.dao && get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id === L2, `đã chuyển, có dao: ${kq.dao}`);
    assert(loi(() => bt.hoanTacHocTiepDoiLop(P.lrTeacher, a.cy, kq.dao))?.status === 403, 'GV 403');
    conn.prepare("UPDATE ghi_dao SET luc = ? WHERE id = ?").run(new Date(Date.now() - 16 * 60_000).toISOString(), kq.dao);
    assert(loi(() => bt.hoanTacHocTiepDoiLop(QL, a.cy, kq.dao))?.status === 409, 'quá 15 phút → 409 (PTA rà #2026)');
    conn.prepare("UPDATE ghi_dao SET luc = ? WHERE id = ?").run(new Date().toISOString(), kq.dao);
    xoaNho();
    const s = bt.hoanTacHocTiepDoiLop(QL, a.cy, kq.dao);
    const sau = chup();
    const khac = bang.filter((b) => truoc.get(b) !== sau.get(b));
    assert(!khac.length && !s.chon, `còn khác: ${khac.join(', ')}`);
    assert([404, 409].includes(loi(() => bt.hoanTacHocTiepDoiLop(QL, a.cy, kq.dao))?.status), 'lần hai');
    assert(!bt.chonBuocTiepCoHoanTac(QL, a.cy, { chon: 'hoc_tiep' }).dao, 'không đổi lớp → không chụp');
  }));

  check('HT-3c · VH3 (#2): Lộ trình mới · lớp khác · ngay có `dao` → Hoàn tác: HV về lớp + lộ trình cũ, lựa chọn về chờ chọn, DB y như trước; Lộ trình mới hẹn → lúc đặt chưa chụp, tới tuần chạy thì chụp và về được (N558)', () => thu(() => {
    const L = lop(); const L2 = lop(); const a = emHocTiep(L);
    const BO = new Set(['audit_logs', 'ghi_dao', 'notifications', 'demo_config']);
    const bang = (conn.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all() as any[]).map((r) => r.name as string).filter((b) => !BO.has(b));
    const chup = () => new Map(bang.map((b) => [b, JSON.stringify(conn.prepare(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).all())]));
    const truoc = chup();
    const kq = bt.chonBuocTiepCoHoanTac(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: 'ngay', lopMoiId: L2 });
    assert(kq.dao && get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id === L2 && cyMoi(a.sid).id !== a.cy, `đã mở lộ trình mới ở lớp khác, có dao: ${kq.dao}`);
    xoaNho();
    const s = bt.hoanTacHocTiepDoiLop(QL, a.cy, kq.dao);
    const khac = bang.filter((b) => truoc.get(b) !== chup().get(b));
    assert(!khac.length && !s.chon, `còn khác: ${khac.join(', ')}`);
    const hen = bt.chonBuocTiepCoHoanTac(QL, a.cy, { chon: 'lo_trinh_moi', route: 'LT2', batDau: t.addDays(T2, 7), lopMoiId: L2 });
    assert(!hen.dao, 'hẹn bắt đầu tuần sau → chưa chụp (Huỷ hẹn gỡ được)');
    const tuan = t.addDays(T2, 7), cuNgay = dcfg.getConfig('demo_date'), coDao = () => get(`SELECT id FROM ghi_dao WHERE loai = 'buoc_tiep.doi_lop' AND doi_tuong_id = ? AND dao_luc IS NULL`, a.cy);
    assert(!coDao(), 'hẹn: chưa có bản chụp');
    try {
      dcfg.setConfig('demo_date', tuan); xoaNho();
      lenhSvc.thiHanhLenhDenHan(tuan); bt.batDauHenDenHan(tuan); xoaNho();
      assert(cyMoi(a.sid).id !== a.cy && coDao(), 'tới tuần: đã sang lộ trình mới, có bản chụp');
      veSvc.veLoTrinhCu(QL, a.cy, {}); xoaNho();
      assert(cyMoi(a.sid).id === a.cy && get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id === L, 'về lại lộ trình, lớp cũ');
    } finally { dcfg.setConfig('demo_date', cuNgay); }
  }));

  check('HT-4 · Lần thi sau: KQ mới ghi như thường → hết Học tiếp, việc Chọn bước tiếp lần 2 · "điểm lần trước" = lần thi trước của CHÍNH lộ trình · Phân tích có cả hai lần · N46 ẩn lại', () => thu(() => {
    const L = lop(); const a = emHocTiep(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep' });
    const truoc = thiThat.thiTruocCua(get('SELECT * FROM learning_cycles WHERE id = ?', a.cy));
    assert(truoc && truoc.cycleId === a.cy && truoc.l === 7 && truoc.w === 6.5, `điểm lần trước: ${JSON.stringify(truoc)}`);
    thiThat.datKetQuaThiThat(QL, a.cy, { ngayThi: TODAY, l: 7.5, r: 7 });
    assert(get('SELECT buoc_tiep FROM learning_cycles WHERE id = ?', a.cy).buoc_tiep === 'hoc_tiep', 'lưu dở (2 kỹ năng) → Học tiếp còn');
    thiThat.datKetQuaThiThat(QL, a.cy, { ngayThi: TODAY, l: 7.5, r: 7, w: 7, s: 7 });
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.buoc_tiep === null && c.thi_that_l === 7.5 && c.outcome_score === 7.0 && c.status === 'active', `KQ lần 2: ${JSON.stringify(c)}`);
    assert(choChon(a.sid).includes(a.cy) && anViecCase(a.caseId), 'việc Chọn bước tiếp lần 2 · N46 ẩn lại');
    const bt2 = bt.trangThaiBuocTiep(QL, a.cy);
    assert(!bt2.chon && bt2.han >= TODAY && /OVR 7\.0/.test(bt2.daXong), `Bước tiếp lần 2: ${JSON.stringify(bt2)}`);
    const pt = thiKhoang(a.sid);
    assert(pt.length === 2 && pt.some((x: any) => x.buocTiep === 'hoc_tiep' && x.l === 7) && pt.some((x: any) => !x.buocTiep && x.l === 7.5), `Phân tích hai lần: ${JSON.stringify(pt)}`);
    bt.chonBuocTiep(QL, a.cy, { chon: 'tam_dung' });
    assert(get('SELECT COUNT(*) n FROM thi_that_lich_su WHERE cycle_id = ?', a.cy).n === 1 && thiKhoang(a.sid).length === 2, 'Tạm dừng lần 2: lần thi trước vẫn còn');
  }));

  check('HT-5 · Đổi Học tiếp → Lộ trình mới: đầu vào = KQ lần đó, Case cũ đóng "Kết thúc lộ trình"; Hoàn tác về đúng Học tiếp · N224: HV đã nghỉ (không qua Bước tiếp) → Học tiếp = Học lại lớp cũ, Hoàn tác về Kết thúc học', () => thu(() => {
    const L = lop(); const a = emHocTiep(L);
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep' });
    const xem = bt.xemTruocLoTrinhMoi(QL, a.cy, {});
    assert(xem.dong.some((x: string) => /^Đầu vào = KQ thi \d\d\/\d\d\/\d{2}: L 7\.0/.test(x)), `xem trước dùng KQ lần đó: ${xem.dong.join(' | ')}`);
    bt.chonBuocTiep(QL, a.cy, { chon: 'lo_trinh_moi' });
    const m = cyMoi(a.sid);
    assert(m.id !== a.cy && m.baseline_listening === 7 && get('SELECT system_close_reason FROM sos_cases WHERE id = ?', a.caseId).system_close_reason === 'ket_thuc_lo_trinh', `Lộ trình mới: ${JSON.stringify(m)}`);
    bt.boChonBuocTiep(QL, a.cy);
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.buoc_tiep === 'hoc_tiep' && c.thi_that_l === null && c.status === 'active' && cyMoi(a.sid).id === a.cy && get('SELECT COUNT(*) n FROM thi_that_lich_su WHERE cycle_id = ?', a.cy).n === 1, `Hoàn tác về Học tiếp: ${JSON.stringify(c)}`);
    assert(get('SELECT status FROM sos_cases WHERE id = ?', a.caseId).status !== 'done' && !anViecCase(a.caseId), 'Case mở lại, việc hiện');
    const b = emThiXong(L);
    students.setStudentStatus(QL, b.sid, 'finished', TODAY, 'nghỉ');
    /* N224 ② (chủ SP 15/12): em Kết thúc học không qua Bước tiếp — bước hiện tại = Kết thúc, Đổi được; Học tiếp = Quay lại học (Học lại lớp cũ) trước, có Hoàn tác
       (trước: 400 "chọn Lộ trình mới"). */
    const tb = bt.trangThaiBuocTiep(QL, b.cy);
    assert(tb.chon === 'ket_thuc' && tb.coTheChon && !tb.hoanTacDuoc && tb.hocTiepDuoc && bt.trangThaiBuocTiep(QL, a.cy).hocTiepDuoc === true, `KT sẵn: ${JSON.stringify(tb).slice(0, 200)}`);
    bt.chonBuocTiep(QL, b.cy, { chon: 'hoc_tiep' });
    assert(hs(b.sid).status === 'active' && !hs(b.sid).archived_at && get('SELECT status FROM learning_cycles WHERE id = ?', b.cy).status === 'active', `Học tiếp từ KT: ${JSON.stringify(hs(b.sid))}`);
    bt.boChonBuocTiep(QL, b.cy);
    assert(hs(b.sid).status === 'finished' && !!hs(b.sid).archived_at && bt.trangThaiBuocTiep(QL, b.cy).chon === 'ket_thuc', 'Hoàn tác về Kết thúc học, chọn lại được');
    const c2 = emThiXong(L);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, c2.cy);   // lộ trình đã đóng (dữ liệu cũ), em vẫn học
    assert(!bt.trangThaiBuocTiep(QL, c2.cy).hocTiepDuoc && loi(() => bt.chonBuocTiep(QL, c2.cy, { chon: 'hoc_tiep' }))?.status === 400, 'lộ trình đã đóng → Học tiếp tắt + 400');
  }));

  check('HT-6 · TVV chi nhánh chọn Học tiếp được (như hai hướng kia); GVCN 403 · migrate prHocTiep chạy lặp không làm gì · trần câu SQL', () => thu(() => {
    const L = lop(); const a = emHocTiep(L); const b = emHocTiep(L);
    const TVV = nguoi('consultant', ['MB']);
    assert(loi(() => bt.chonBuocTiep(P.coreTeacher, a.cy, { chon: 'hoc_tiep' }))?.status === 403, 'GVCN 403');
    bt.chonBuocTiep(TVV, a.cy, { chon: 'hoc_tiep' });
    assert(get('SELECT buoc_tiep FROM learning_cycles WHERE id = ?', a.cy).buoc_tiep === 'hoc_tiep', 'TVV chọn được');
    const ap: string[] = [];
    migratePrHocTiep(conn, ap); migratePrHocTiep(conn, ap);
    assert(!ap.length, `schema đã có bảng — migrate không làm gì: ${ap}`);
    const ke = (conn.prepare(`EXPLAIN QUERY PLAN ${kqThi.SQL_THI_THAT}`).all(TODAY, TODAY, TODAY, TODAY, TODAY, TODAY) as any[]).map((r) => r.detail).join(' | ');
    assert(/idx_ttls_ngay/.test(ke) && !/SCAN h\b/.test(ke), `Phân tích đọc lịch sử qua chỉ mục: ${ke}`);
    const do_ = (fn: () => unknown, kieu = 'GET') => { xoaNho(); const s0 = soCauSql(); chayTrongRequest(kieu, fn); return soCauSql() - s0; };
    const chon = do_(() => bt.chonBuocTiep(QL, b.cy, { chon: 'hoc_tiep' }), 'POST');
    const doc = do_(() => bt.trangThaiBuocTiep(QL, b.cy));
    const hoan = do_(() => bt.boChonBuocTiep(QL, b.cy), 'POST');
    console.log(`      (đo: chọn Học tiếp ${chon} · đọc Bước tiếp ${doc} · Hoàn tác ${hoan} câu)`);
    assert(chon <= 40 && doc <= 12 && hoan <= 40, `vượt trần: ${chon} / ${doc} / ${hoan}`);
  }));

  check('HT-7 · (rà PTA #1839) Hoàn tác / Đổi Học tiếp KHÔNG xoá dữ liệu lần thi sau: nhóm đã có dữ liệu mới (lịch thi · KQ một phần · hạn) giữ, nhóm còn trống trả lại; KQ không trộn hai lần; Target đã Sửa sau giữ', () => thu(() => {
    const L = lop(); const a = emHocTiep(L); const b = emHocTiep(L);
    const ngayMoi = t.addDays(TODAY, 30);
    /* a: lần sau đã Chốt ngày thi + nhập L (một phần) + gia hạn + Target Sửa sau đó */
    bt.chonBuocTiep(QL, a.cy, { chon: 'hoc_tiep', mucTieu: '7.0' });
    conn.prepare(`UPDATE learning_cycles SET exam_date = ?, exam_month = ?, han_sau_thi = ?, target_score = 7.5 WHERE id = ?`).run(ngayMoi, ngayMoi.slice(0, 7), ngayMoi, a.cy);
    thiThat.datKetQuaThiThat(QL, a.cy, { l: 8 });
    const s0 = bt.trangThaiBuocTiep(QL, a.cy);
    assert(s0.chon === 'hoc_tiep' && ['KQ thi', 'lịch thi', 'hạn sau thi'].every((x) => s0.lanSauGiu.includes(x)), `nhắc giữ: ${JSON.stringify(s0.lanSauGiu)}`);
    bt.boChonBuocTiep(QL, a.cy);
    const c = get('SELECT * FROM learning_cycles WHERE id = ?', a.cy);
    assert(c.buoc_tiep === null && c.exam_date === ngayMoi && c.han_sau_thi === ngayMoi && c.thi_that_l === 8 && c.thi_that_r === null && c.thi_that_s === null && c.target_score === 7.5,
      `giữ lần sau, không trộn KQ: ${JSON.stringify(c)}`);
    assert(get('SELECT thi_that_l FROM thi_that_lich_su WHERE cycle_id = ?', a.cy)?.thi_that_l === 7, 'KQ lần trước ở lại lịch sử');
    assert((conn.prepare(`SELECT after_json FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.buoc_tiep'`).all(a.cy) as any[]).some((r) => /giữ dữ liệu lần thi sau/.test(r.after_json ?? '')), 'nhật ký ghi phần giữ');
    /* b: lần sau chỉ Chốt ngày thi → KQ lần trước trả lại, ngày thi mới giữ, lịch sử gỡ */
    bt.chonBuocTiep(QL, b.cy, { chon: 'hoc_tiep' });
    conn.prepare(`UPDATE learning_cycles SET exam_date = ?, exam_month = ? WHERE id = ?`).run(ngayMoi, ngayMoi.slice(0, 7), b.cy);
    assert(bt.trangThaiBuocTiep(QL, b.cy).lanSauGiu.join() === 'lịch thi', 'chỉ lịch thi');
    bt.chonBuocTiep(QL, b.cy, { chon: 'tam_dung' });   // Đổi cũng đi cùng đường
    const d2 = get('SELECT * FROM learning_cycles WHERE id = ?', b.cy);
    assert(d2.thi_that_l === 7 && d2.thi_that_s === 6.5 && d2.exam_date === ngayMoi && d2.buoc_tiep === 'tam_dung' && !get('SELECT 1 x FROM thi_that_lich_su WHERE cycle_id = ?', b.cy),
      `Đổi: KQ trả, ngày thi mới giữ: ${JSON.stringify(d2)}`);
  }));
}
