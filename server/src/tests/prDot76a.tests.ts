/**
 * PHÉP KIỂM ĐỢT 76a (`docs/superpowers/specs/2026-12-31-dot-76/ke-hoach.md` mục 1, 2): bảng TVV đã từng phụ trách HV (N582; quyền xem qua API ở `prDot75c`) · GV mới đọc HV đã xác nhận của
 * phiếu bàn giao đổi GV còn dở (N581 câu 16) · Rút đề xuất xử lý vi phạm có Hoàn tác · Huỷ quyết định "Ngay hôm nay" khi TVV đã báo PH. Tên trong ca là tên giả.
 */
export async function runPrDot76aTests({ check, checkAsync, assert, conn, P, TODAY, addDays }: any) {
  console.log('\nĐợt 76a · Quyền xem của TVV cũ và GV mới, Hoàn tác Rút đề xuất');
  const accounts: any = await import('../platform/accounts.ts'), intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts');
  const hvSvc: any = await import('../students/students.ts'), xoa: any = await import('../students/xoaHocVien.ts'), rac: any = await import('../platform/khoiPhucRac.ts'), xoaTk: any = await import('../platform/xoaTaiKhoan.ts');
  const gv: any = await import('../classes/banGiaoGv.ts'), pc: any = await import('../classes/phanCongGv.ts'), lenh: any = await import('../classes/lenhChuyen.ts');
  const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), tt: any = await import('../yThuc/trangThai.ts'), bp: any = await import('../yThuc/baoPhTvv.ts');
  const yc: any = await import('../duyet/yeuCau.ts'), { donGhiDao }: any = await import('../platform/ghiDao.ts');
  const { khoTepHienTai, choViecNenKhoTep }: any = await import('../platform/khoTep.ts'), { uploadsDir }: any = await import('../platform/attachments.ts');
  const { migratePrDot76a, LUI_DOT76A }: any = await import('../migrate/prDot76a.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, soCauSql }: any = await import('../platform/nguCanhRequest.ts');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { lam(fn); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const thuA = (fn: () => Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager;
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d76a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d76a', fullName: `Người D76A ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = (gan: Record<string, number> = {}) => {
    const id = lam(() => intake.createClass(P.admin, { code: `MB D76A-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number;
    for (const [k, u] of Object.entries(gan)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    xoaNho(); return id;
  };
  const em = (l: number, tvv: number | null = null) => {
    const t = `Học viên D76A ${++so}`, bd = addDays(T2, -70);
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D76A-${so}`, t, t.toLowerCase(), MB, tvv, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };

  // ---------------------------------------------------------------- N582: bảng TVV đã từng phụ trách
  const giu = (sid: number) => all('SELECT user_id u FROM hv_tvv_da_giu WHERE student_id = ? ORDER BY user_id', sid).map((r) => r.u as number);
  const xep = (...u: number[]) => [...u].sort((a, b) => a - b);
  check('76a-1 · N582: gán, đổi, gỡ TVV bằng đường nào cũng nhớ mọi TVV đã từng phụ trách; mỗi cặp một dòng; HV chưa có TVV thì không dòng nào', thu(() => {
    const l = lop({ gvcn: nguoi('teacher') }), [a, b, c] = [nguoi('consultant'), nguoi('consultant'), nguoi('consultant')], sid = em(l, a), trong = em(l);
    bang([giu(sid), giu(trong)], [[a], []], 'thêm HV');
    const doi = (tvv: number | null) => lam(() => hvSvc.updateStudent(HEAD, sid, { consultantUserId: tvv }));
    doi(b); bang(giu(sid), xep(a, b), 'đổi'); doi(null); bang(giu(sid), xep(a, b), 'gỡ'); doi(a); bang(giu(sid), xep(a, b), 'gán lại');
    /* Dòng của người cũ chưa có (dữ liệu trước migrate): lần đổi kế ghi cả người cũ. */
    chay('DELETE FROM hv_tvv_da_giu WHERE student_id = ?', sid); doi(c); bang(giu(sid), xep(a, c), 'ghi cả người cũ');
    lam(() => hvSvc.updateStudent(HEAD, sid, { fullName: 'Học viên D76A đổi tên' })); bang(giu(sid), xep(a, c), 'sửa trường khác');
    lam(() => xoaTk.xoaTaiKhoan(P.admin, c)); bang([giu(sid), one('SELECT consultant_user_id t FROM students WHERE id = ?', sid).t], [xep(a, c), null], 'xoá tài khoản TVV');
    lam(() => xoaTk.khoiPhucTaiKhoan(P.admin, c)); bang([giu(sid), one('SELECT consultant_user_id t FROM students WHERE id = ?', sid).t], [xep(a, c), c], 'khôi phục tài khoản');
  }));
  check('76a-2 · N582: xoá HV thì dòng của HV mất theo, HV khác nhận lại số cũ không dính; khôi phục từ Thùng rác thì TVV cũ và TVV đang phụ trách trở lại đủ', thu(() => {
    const l = lop({ gvcn: nguoi('teacher') }), [a, b] = [nguoi('consultant'), nguoi('consultant')], sid = em(l, a); chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', b, sid); xoaNho();
    const r = lam(() => xoa.xoaHocVien(P.admin, sid, {})); bang(giu(sid), [], 'đã xoá');
    lam(() => rac.khoiPhucRac(P.admin, r.thungRacId)); bang(giu(sid), xep(a, b), 'khôi phục');
    const r2 = lam(() => xoa.xoaHocVien(P.admin, sid, {})), moi = em(l); bang([moi, giu(moi)], [sid, []], 'HV mới nhận số cũ');
    const kp = lam(() => rac.khoiPhucRac(P.admin, r2.thungRacId)).doiTuongId as number; assert(kp !== sid, 'dựng: khôi phục với số mới'); bang([giu(kp), giu(moi)], [xep(a, b), []], 'khôi phục với số mới');
  }));
  const DOI_TUONG = `SELECT type, name, sql FROM sqlite_master WHERE tbl_name = 'hv_tvv_da_giu' OR name LIKE 'trg_hv_tvv%' ORDER BY type, name`;
  const gonSql = () => all(DOI_TUONG).map((x) => [x.type, x.name, String(x.sql ?? '').replace(/--[^\n]*/g, '').replace(/IF NOT EXISTS /g, '').replace(/\s+/g, ' ').trim()]);
  check('76a-3 · N582 migrate: bản cũ lên bản mới giống hệt schema; bù từ TVV hiện tại, nhật ký HV, nhật ký xoá tài khoản, việc Trao đổi với PH; chạy lần hai không đổi gì', thu(() => {
    const goc = gonSql(); assert(goc.length >= 5, `schema thiếu: ${JSON.stringify(goc)}`);
    const l = lop({ gvcn: nguoi('teacher') }), [a, b, c, d, e, f] = Array.from({ length: 6 }, () => nguoi('consultant')), s = Array.from({ length: 5 }, () => em(l));
    conn.exec(LUI_DOT76A); assert(!all(DOI_TUONG).length, 'lùi bản sạch');
    const maHv = (sid: number) => one('SELECT student_code m FROM students WHERE id = ?', sid).m as string;
    const nk = (action: string, loai: string, id: number, nhan: string | null, truoc: unknown, sau: unknown, luc = NOW) => chay('INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at) VALUES (?,?,?,?,?,?,?,?)', P.admin.userId, action, loai, id, nhan, truoc && JSON.stringify(truoc), sau && JSON.stringify(sau), luc);
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', a, s[0]);
    nk('student.create', 'student', s[1], maHv(s[1]), null, { consultant_user_id: b }); nk('student.update', 'student', s[1], maHv(s[1]), { consultant_user_id: b }, { consultant_user_id: c });
    nk('user.delete', 'users', d, 'x', { hvTvv: [s[2], 99999999] }, {}, '2099-01-01T00:00:00.000Z');
    chay(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phu_trach_id) VALUES (?, 'RP 1.1', ?, 'xong', ?, ?)`, s[3], TODAY, NOW, e);
    chay(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phu_trach_id, giao_boi) VALUES (?, 'RP 1.1', ?, 'xong', ?, ?, ?)`, s[4], TODAY, NOW, f, HEAD.userId);   // giao tay: chưa từng phụ trách
    /* Nhật ký của HV đã xoá mà số HV nay của người khác: không tính. */
    nk('student.create', 'student', s[4], 'PISA-DA-XOA', null, { consultant_user_id: b }); nk('user.delete', 'users', d, 'x', { hvTvv: [s[4]] }, {}, '2000-01-01T00:00:00.000Z');
    const ra: string[] = []; migratePrDot76a(conn, ra);
    bang(s.map(giu), [[a], xep(b, c), [d], [e], []], 'bù'); bang(gonSql(), goc, 'giống schema'); assert(ra.length === 1 && /TVV/.test(ra[0]), `báo cáo: ${ra}`);
    const truoc = JSON.stringify(all('SELECT * FROM hv_tvv_da_giu ORDER BY student_id, user_id')), ra2: string[] = []; migratePrDot76a(conn, ra2);
    bang([ra2, JSON.stringify(all('SELECT * FROM hv_tvv_da_giu ORDER BY student_id, user_id')) === truoc], [[], true], 'lần hai');
  }));

  // ---------------------------------------------------------------- N581 câu 16: GV mới đọc HV đã xác nhận khi phiếu còn dở
  const dungGv = (co: boolean[], hieuLuc?: string) => {
    const [a, b, k] = [nguoi('teacher'), nguoi('teacher'), nguoi('teacher')], A = loadPrincipal(a), X = lop({ gvcn: a, listening: a, reading: a, writing: k }), sid = co.map(() => em(X));
    lam(() => pc.luuPhanCong(HEAD, { ...(hieuLuc ? { hieuLuc } : {}), lop: [{ classId: X, slots: [{ userId: a, skill: null, isCore: true }, { userId: a, skill: 'reading', isCore: false }, { userId: k, skill: 'writing', isCore: false }, { userId: b, skill: 'listening', isCore: false }] }] }));
    const id = one('SELECT id FROM ban_giao_gv WHERE class_id = ?', X).id as number;
    const gop = (s: number) => lam(() => gv.ghiGopYGv(A, id, { studentId: s, mon: 'listening', noiDung: `Nhận xét riêng HV ${s}` })); co.forEach((c, i) => { if (c) gop(sid[i]); });
    const doc = (u: number) => lam(() => gv.phieuBanGiaoGv(loadPrincipal(u), id));
    return { a, b, k, A, X, sid, id, gop, doc };
  };
  check('76a-4 · câu 16: phiếu còn dở, GV mới đọc đúng các HV đã xác nhận; HV chưa xác nhận và nhận xét chung cả lớp không lộ; không sửa được gì; phiếu xong thì đọc đủ', thu(() => {
    const x = dungGv([true, true, false]); lam(() => gv.ghiNhanXetChungGv(x.A, x.id, 'Nhận xét chung còn đang viết'));
    bang(ma(() => gv.phieuBanGiaoGv(loadPrincipal(x.b), x.id)), 403, 'chưa HV nào xác nhận');
    lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] }));
    const p = x.doc(x.b), chu = JSON.stringify(p);
    bang([p.em.map((e: any) => e.studentId), p.trangThai, p.nhanXetChung, p.em[0].gopY.listening.noiDung], [[x.sid[0]], 'mo', null, `Nhận xét riêng HV ${x.sid[0]}`], 'phiếu GV mới đọc');
    for (const s of x.sid.slice(1)) assert(!chu.includes(`Nhận xét riêng HV ${s}`) && !chu.includes(one('SELECT full_name n FROM students WHERE id = ?', s).n), 'lộ HV chưa xác nhận');
    bang([p.nguoiXem.viet, p.nguoiXem.xacNhan, p.nguoiXem.moLai, p.nguoiXem.lamThay], [false, false, false, null], 'cờ sửa');
    const B = loadPrincipal(x.b); bang([() => gv.ghiGopYGv(B, x.id, { studentId: x.sid[0], mon: 'listening', noiDung: 'x' }), () => gv.ghiNhanXetChungGv(B, x.id, 'x'), () => gv.xacNhanHvGv(B, x.id, { ids: [x.sid[1]] }), () => gv.xacNhanBanGiaoGv(B, x.id),
      () => gv.goGopYVuaChen(B, x.id, { studentId: x.sid[0], mon: 'listening', noiDung: 'x' })].map(ma), [403, 403, 403, 403, 403], 'đường ghi');
    bang(x.doc(x.a).em.length, 3, 'GV cũ vẫn thấy đủ'); bang(x.doc(HEAD.userId).nhanXetChung, 'Nhận xét chung còn đang viết', 'Head');
    x.gop(x.sid[2]); lam(() => gv.xacNhanBanGiaoGv(x.A, x.id)); const q = x.doc(x.b); bang([q.trangThai, q.em.length, q.nhanXetChung], ['xong', 3, 'Nhận xét chung còn đang viết'], 'phiếu xong');
  }));
  check('76a-5 · câu 16: GV khác trong lớp không nhận môn nào của phiếu, GV ngoài lớp: vẫn 403; Hoàn tác xác nhận hoặc gỡ góp ý thì GV mới hết đọc HV đó; GV mới thôi dạy lớp thì hết đọc', thu(() => {
    const x = dungGv([true, true]), r = lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] })), mb = (u: number) => ma(() => gv.phieuBanGiaoGv(loadPrincipal(u), x.id));
    bang([mb(x.b), mb(x.k), mb(nguoi('teacher')), mb(nguoi('scheduler'))], [200, 403, 403, 403], 'ai đọc được');
    const doc = () => lam(() => gv.tinhTrangBanGiaoGv(loadPrincipal(x.b), [x.id]).get(x.id).doc); bang([doc(), lam(() => gv.tinhTrangBanGiaoGv(loadPrincipal(x.k), [x.id]).get(x.id).doc)], [true, false], 'mốc Đổi GV ở Hành trình');
    lam(() => gv.hoanTacXacNhanHvGv(x.A, x.id, { ids: r.xacNhan, luc: r.luc })); bang([mb(x.b), doc()], [403, false], 'Hoàn tác xác nhận');
    lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: [x.sid[0]] })); chay('DELETE FROM ban_giao_gv_em WHERE ban_giao_id = ? AND student_id = ?', x.id, x.sid[0]); bang(mb(x.b), 403, 'góp ý đã mất');
    x.gop(x.sid[0]); bang(mb(x.b), 200, 'góp ý viết lại'); chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ?`, addDays(TODAY, -1), x.b, x.X); bang(mb(x.b), 403, 'GV mới đã thôi dạy');
  }));
  check('76a-6 · câu 16: số câu đọc phiếu của GV mới không theo số HV', thu(() => {
    const it = dungGv([true, true]), nhieu = dungGv(Array.from({ length: 9 }, () => true)), dem = (x: any) => { lam(() => gv.xacNhanHvGv(x.A, x.id, { ids: x.sid.slice(0, -1) })); const B = loadPrincipal(x.b); xoaNho(); const d = soCauSql(); chayTrongRequest('GET', () => gv.phieuBanGiaoGv(B, x.id)); return soCauSql() - d; };
    const [n2, n9] = [dem(it), dem(nhieu)]; console.log(`      (phiếu bàn giao đổi GV, GV mới đọc: ${n2} câu)`); bang(n9, n2, 'số câu');
  }));

  // ---------------------------------------------------------------- Rút đề xuất xử lý vi phạm có Hoàn tác
  const ghi = (sid: number) => lam(() => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: `Không làm bài D76A ${++so}`, occurredOn: addDays(TODAY, -1 - one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', sid).n) })).violation.id as number;
  const the = (m: number) => one(`SELECT * FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, m);
  const dungDx = () => {
    const gvcn = nguoi('teacher'), tvv = nguoi('consultant'), l = lop({ gvcn }), sid = em(l, tvv), g = loadPrincipal(gvcn), vp = [ghi(sid), ghi(sid)];
    const m = lam(() => xu.deXuat(g, sid, { kind: 'report_4_meeting', violationIds: vp, note: 'Vi phạm nặng, xin vượt bậc', taoMoi: true })).id as number;
    chay(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'file', ?, 'don.png', 'image/png', 3, ?, ?)`, m, `d76a-${m}.png`, gvcn, NOW);
    lam(() => xu.guiDeXuat(g, m, { taoMoi: true })); return { gvcn, tvv, l, sid, g, vp, m, id: the(m).id as number, tep: `d76a-${m}.png` };
  };
  /** Mọi dòng của HV liên quan đề xuất, để so trước / sau. */
  const chup = (x: { sid: number; m: number }) => JSON.stringify([all('SELECT * FROM discipline_measures WHERE student_id = ? ORDER BY id', x.sid), all('SELECT * FROM violations WHERE student_id = ? ORDER BY id', x.sid), all('SELECT * FROM measure_violations WHERE violation_id IN (SELECT id FROM violations WHERE student_id = ?) ORDER BY 1, 2', x.sid),
    all('SELECT * FROM violation_history WHERE violation_id IN (SELECT id FROM violations WHERE student_id = ?) ORDER BY id', x.sid), all('SELECT * FROM viec_bao_ph WHERE student_id = ? ORDER BY id', x.sid), all('SELECT * FROM viec_xu_ly WHERE id = ?', x.sid), all('SELECT * FROM yeu_cau_duyet WHERE hoc_vien_id = ? ORDER BY id', x.sid),
    all(`SELECT * FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id IN (SELECT id FROM discipline_measures WHERE student_id = ?) ORDER BY id`, x.sid), all('SELECT * FROM meeting_phan WHERE student_id = ? ORDER BY id', x.sid), lam(() => [...tt.trangThaiYThuc([x.sid]).get(x.sid).viPham])]);
  await checkAsync('76a-7 · Rút đề xuất xử lý vi phạm rồi Hoàn tác: lần xử lý, vi phạm, hạn, tệp, thẻ chờ Head y như trước; tệp trong kho còn; Head duyệt tiếp được', thuA(async () => {
    const x = dungDx(), kho = khoTepHienTai(uploadsDir()), truoc = chup(x); await kho.ghi(x.tep, Buffer.from('abc'), 'image/png');
    const r = lam(() => yc.rutYeuCau(x.g, x.id)); await choViecNenKhoTep(); bang([r.coTheHoanTac, one('SELECT COUNT(*) n FROM discipline_measures WHERE id = ?', x.m).n, the(x.m).trang_thai], [true, 0, 'tu_dong'], 'đã rút');
    bang(lam(() => [...tt.trangThaiYThuc([x.sid]).get(x.sid).viPham.values()].map((v: any) => v.t)).includes('cho_duyet'), false, 'vi phạm về Cần xử lý');
    assert(await kho.doc(x.tep), 'tệp bị xoá khỏi kho khi còn Hoàn tác được');
    lam(() => yc.boRutYeuCau(x.g, x.id)); bang(chup(x) === truoc, true, 'y như trước khi rút');
    const vuot = lam(() => yc.duyetYeuCau(HEAD, x.id)); bang([vuot.trangThai, one('SELECT status s FROM discipline_measures WHERE id = ?', x.m).s], ['duyet', 'done'], 'Head duyệt');
    await kho.xoa(x.tep);
  }));
  await checkAsync('76a-8 · tệp của đề xuất đã rút: quá 30 ngày thì dọn khỏi kho cùng bản ghi hoàn tác; đã Hoàn tác, hoặc còn hạn thì giữ', thuA(async () => {
    const [cu, giu1, moi] = [dungDx(), dungDx(), dungDx()], kho = khoTepHienTai(uploadsDir()); for (const x of [cu, giu1, moi]) { await kho.ghi(x.tep, Buffer.from('abc'), 'image/png'); lam(() => yc.rutYeuCau(x.g, x.id)); if (x === giu1) lam(() => yc.boRutYeuCau(x.g, x.id)); }
    for (const x of [cu, giu1]) chay(`UPDATE ghi_dao SET luc = '2020-01-01T00:00:00.000Z' WHERE loai = 'rut' AND doi_tuong_id = ?`, x.id);
    lam(() => donGhiDao()); await choViecNenKhoTep(); const co: boolean[] = []; for (const x of [cu, giu1, moi]) { co.push(!!(await kho.doc(x.tep))); await kho.xoa(x.tep); }
    bang(co, [false, true, true], 'tệp còn trong kho');
  }));
  check('76a-9 · Hoàn tác Rút bị chặn đúng lúc, không để lại gì: người khác bấm, GVCN đã rời lớp, vi phạm đã nằm trong lần xử lý mới, đã gửi đề xuất mới', thu(() => {
    const x = dungDx(); lam(() => yc.rutYeuCau(x.g, x.id)); bang([ma(() => yc.boRutYeuCau(HEAD, x.id)), ma(() => yc.boRutYeuCau(P.coreTeacher, x.id))], [403, 403], 'người khác');
    const truoc = chup(x); chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ?`, addDays(TODAY, -1), x.gvcn, x.l); bang(ma(() => yc.boRutYeuCau(loadPrincipal(x.gvcn), x.id)), 403, 'GVCN đã rời lớp'); assert(chup(x) === truoc, 'có ghi');
    const y = dungDx(); lam(() => yc.rutYeuCau(y.g, y.id)); lam(() => xu.xacNhanXuLy(y.g, y.sid, { violationIds: y.vp, performedOn: TODAY, taoMoi: true })); const ty = chup(y); bang([ma(() => yc.boRutYeuCau(y.g, y.id)), chup(y) === ty], [409, true], 'đã có lần xử lý mới');
    const z = dungDx(); lam(() => yc.rutYeuCau(z.g, z.id)); const m2 = lam(() => xu.deXuat(z.g, z.sid, { kind: 'report_4_meeting', violationIds: z.vp, note: 'Gửi lại đề xuất vượt bậc', taoMoi: true })).id; lam(() => xu.guiDeXuat(z.g, m2, { taoMoi: true })); const tz = chup(z); bang([ma(() => yc.boRutYeuCau(z.g, z.id)), chup(z) === tz], [409, true], 'đã gửi đề xuất mới');
    const k = dungDx(); lam(() => yc.rutYeuCau(k.g, k.id)); lam(() => viol.deleteViolation(P.admin, k.vp[0])); const tk = chup(k); bang([ma(() => yc.boRutYeuCau(k.g, k.id)), chup(k) === tk], [409, true], 'vi phạm đã xoá');
  }));
  check('76a-14 · sau khi rút đề xuất có tệp, người khác tải tệp lên (nhận đúng số vừa trống): Hoàn tác vẫn chạy, tệp của đề xuất về với số mới, thẻ trỏ đúng tệp, tệp của người kia giữ nguyên', thu(() => {
    const x = dungDx(), them = (loai: string, id: number, url: string) => chay(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at) VALUES (?, ?, 'file', ?, 'khac.png', 'image/png', 3, ?, ?)`, loai, id, url, HEAD.userId, NOW);
    them('discipline_measure', x.m, `d76a-${x.m}-hai.png`); lam(() => yc.suaYeuCau(x.g, x.id, { note: 'Vi phạm nặng, xin vượt bậc, thêm đơn' }));
    const tep = () => all(`SELECT id, url, display_name, uploaded_by, created_at FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ? ORDER BY id`, x.m) as any[], bc = () => JSON.parse(the(x.m).bang_chung) as number[], bo = (ds: any[]) => ds.map(({ id: _i, ...d }) => d);
    const cu = tep(); bang([cu.length, bc()], [2, cu.map((d) => d.id)], 'dựng: thẻ kể hai tệp'); lam(() => yc.rutYeuCau(x.g, x.id));
    const v2 = ghi(em(x.l)), la = them('violation', v2, 'd76a-cua-nguoi-khac.png'); bang(cu.some((d) => d.id === la), true, 'dựng: số bị dùng lại');
    bang(ma(() => yc.boRutYeuCau(x.g, x.id)), 200, 'Hoàn tác'); const nay = tep();
    bang([bo(nay), bc().slice().sort((a, b) => a - b), nay.some((d) => d.id === la)], [bo(cu), nay.map((d) => d.id), false], 'tệp và thẻ'); bang(one('SELECT owner_type o, owner_id i, url u FROM attachments WHERE id = ?', la), { o: 'violation', i: v2, u: 'd76a-cua-nguoi-khac.png' }, 'tệp của người kia');
    bang(lam(() => yc.duyetYeuCau(HEAD, x.id)).trangThai, 'duyet', 'Head duyệt tiếp');
  }));
  check('76a-10 · Rút đề xuất ĐỔI BẬC rồi Hoàn tác: lần cũ, tệp, vi phạm của đề xuất y như trước', thu(() => {
    const gvcn = nguoi('teacher'), l = lop({ gvcn }), sid = em(l, nguoi('consultant')), g = loadPrincipal(gvcn), v = ghi(sid), lan = lam(() => xu.xacNhanXuLy(g, sid, { violationIds: [v], performedOn: TODAY, taoMoi: true })).id as number;
    const doi = (note: string) => lam(() => xu.suaLanXuLy(g, lan, { kind: 'report_4_meeting', violationIds: [v], note, capNhatLuc: one('SELECT COALESCE(updated_at, created_at) l FROM discipline_measures WHERE id = ?', lan).l })); doi('Đổi sang RP 2.1 vì tái phạm');
    const m = one('SELECT id FROM discipline_measures WHERE thay_cho = ?', lan)?.id as number; assert(m, 'dựng: có đề xuất đổi bậc'); const x = { sid, m }, truoc = chup(x), id = the(m).id;
    chay(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'https://vi.du/a', 'Thư', ?, ?)`, m, gvcn, NOW); const co = chup(x); assert(co !== truoc, 'dựng: tệp');
    bang(lam(() => yc.rutYeuCau(g, id)).coTheHoanTac, true, 'có Hoàn tác'); assert(chup(x) !== co, 'đã rút'); lam(() => yc.boRutYeuCau(g, id)); assert(chup(x) === co, 'chưa về như trước');
    /* Rút, gửi đổi bậc khác cho đúng lần đó, rồi Hoàn tác lần rút cũ: câu chặn rõ, không vỡ chỉ mục mỗi lần một đề xuất. */
    lam(() => yc.rutYeuCau(g, id)); doi('Đổi bậc lần hai vì tái phạm'); const hai = chup(x); bang([ma(() => yc.boRutYeuCau(g, id)), chup(x) === hai], [409, true], 'đã gửi đổi bậc khác');
  }));

  // ---------------------------------------------------------------- Duyệt "Ngay hôm nay" rồi Huỷ quyết định khi TVV đã báo PH
  check('76a-11 · duyệt đề xuất chuyển lớp Ngay hôm nay, TVV đã báo PH, Head huỷ quyết định: HV về lớp cũ, thẻ về chờ, lần báo của TVV còn, TVV có đúng một việc báo lại; Hoàn tác huỷ trả đúng', thu(() => {
    const gA = nguoi('teacher'), tvv = nguoi('consultant'), A = lop({ gvcn: gA }), B = lop({ gvcn: nguoi('teacher') }), sid = em(A, tvv);
    /* PH đã nghe "sang B" rồi Head huỷ (việc "Báo lại · Huỷ" mở) → HV sang C Ngay hôm nay mới có việc báo lại (N73: Ngay hôm nay mà PH chưa nghe gì thì không việc). */
    const C = lop({ gvcn: nguoi('teacher') }), mo = () => viec().filter((x) => x.t === 'mo'), bao = () => { const v = mo(); bang(v.length, 1, 'dựng: một việc để báo'); lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(tvv), { viecIds: [v[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); return v[0].id as number; };
    const lopNay = () => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c as number, viec = () => all('SELECT id, nhan, trang_thai t FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid);
    const r = lam(() => lenh.raLenh(HEAD, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: B, tuan: addDays(T2, 14), lyDo: 'Thử' }] })); bang(r.ok.length, 1, 'dựng: quyết định sang B'); bao();
    lam(() => lenh.huyLenh(HEAD, one('SELECT MAX(id) id FROM lenh_chuyen_lop WHERE student_id = ?', sid).id, null));
    const id = lam(() => lenh.guiDeXuatChuyenLop(loadPrincipal(gA), sid, { toClassId: C, tuan: TODAY, lyDo: 'Hợp trình độ' })).id as number; lam(() => yc.duyetYeuCau(HEAD, id, { duLieu: { lopDichId: C, tuan: TODAY } }));
    bang([lopNay(), mo().map((x) => x.nhan)], [C, ['Báo lại · Chuyển lớp']], 'dựng: đã chuyển'); const v = bao(), truoc = JSON.stringify([lopNay(), viec(), all('SELECT * FROM lenh_chuyen_lop WHERE student_id = ?', sid)]);
    bang(ma(() => yc.huyQuyetDinh(HEAD, id)), 200, 'huỷ quyết định');
    bang([lopNay(), one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t, viec().find((x) => x.id === v)?.t, one('SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?', v).n, mo().map((x) => x.nhan)], [A, 'cho', 'xong', 1, ['Báo lại · Huỷ chuyển lớp']], 'sau khi huỷ');
    lam(() => yc.boHuyQuyetDinh(HEAD, id)); bang(JSON.stringify([lopNay(), viec(), all('SELECT * FROM lenh_chuyen_lop WHERE student_id = ?', sid)]), truoc, 'Hoàn tác huỷ');
  }));
  /** HV ở lớp A, TVV riêng. `truoc`: đã có quyết định sang B, TVV báo PH rồi Head huỷ. */
  const dungHuy = (truoc: boolean) => {
    const gA = nguoi('teacher'), tvv = nguoi('consultant'), A = lop({ gvcn: gA }), B = lop({ gvcn: nguoi('teacher') }), C = lop({ gvcn: nguoi('teacher') }), sid = em(A, tvv), HAI = addDays(T2, 14);
    const mo = () => all(`SELECT id, nhan FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo' ORDER BY id`, sid) as { id: number; nhan: string }[], ten = () => mo().map((v) => v.nhan);
    const bao = () => { const v = mo(); bang(v.length, 1, 'dựng: một việc để báo'); lam(() => bp.ghiKetQuaBaoPh(loadPrincipal(tvv), { viecIds: [v[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo PH' })); return v[0].id; };
    const cuoi = () => one('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);
    const ra = (l: number, tuan = HAI) => bang(lam(() => lenh.raLenh(HEAD, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: l, tuan, lyDo: 'Thử' }] })).ok.length, 1, 'dựng: ra quyết định');
    const gui = (tuan: string) => { const id = lam(() => lenh.guiDeXuatChuyenLop(loadPrincipal(gA), sid, { toClassId: C, tuan, lyDo: 'Hợp trình độ' })).id as number; const duyet = () => lam(() => yc.duyetYeuCau(HEAD, id, { duLieu: { lopDichId: C, tuan } })); duyet(); return { id, duyet }; };
    const lopNay = () => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c as number;
    const chup = () => JSON.stringify([lopNay(), all('SELECT * FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid), all('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id', sid), all(`SELECT * FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN (SELECT id FROM lenh_chuyen_lop WHERE student_id = ?) ORDER BY id`, sid)]);
    if (truoc) { ra(B); bao(); lam(() => lenh.huyLenh(HEAD, cuoi().id, null)); }
    return { sid, A, C, HAI, mo, ten, bao, cuoi, ra, gui, lopNay, chup };
  };
  const BAO_HUY = 'Báo lại · Huỷ chuyển lớp';
  check('76a-12 · Huỷ quyết định chuyển lớp, TVV đã báo PH, bốn ca (Từ tuần sau, Ngay hôm nay × quyết định đầu tiên, đã có quyết định trước): quyết định giữ ở "đã huỷ", lần báo còn gắn vào nó, đúng một việc báo lại như Huỷ ở lớp; Hoàn tác huỷ trả đúng', thu(() => {
    for (const truoc of [false, true]) for (const ngay of [false, true]) {
      const ca = `${ngay ? 'Ngay hôm nay' : 'Từ tuần sau'}, ${truoc ? 'đã có quyết định trước' : 'quyết định đầu tiên'}`, x = dungHuy(truoc), { id } = x.gui(ngay ? TODAY : x.HAI), l = x.cuoi(); bang(x.lopNay(), ngay ? x.C : x.A, `${ca}: dựng lớp`);
      if (ngay && !truoc) {   // N73: PH chưa nghe gì thì Ngay hôm nay không sinh việc, không có lần báo nào để giữ → quyết định gỡ hẳn như trước
        bang(x.ten(), [], `${ca}: dựng`); lam(() => yc.huyQuyetDinh(HEAD, id)); bang([x.lopNay(), x.ten(), x.cuoi() ?? null], [x.A, [], null], ca); continue;
      }
      const v = x.bao(), cu = x.chup(); bang(ma(() => yc.huyQuyetDinh(HEAD, id)), 200, `${ca}: huỷ`);
      const q = one('SELECT trang_thai t, lop_dich_id d, thi_hanh_luc th, huy_boi b FROM lenh_chuyen_lop WHERE id = ?', l.id), w = one('SELECT trang_thai t, lenh_chuyen_id l, lenh_mau m FROM viec_bao_ph WHERE id = ?', v);
      bang([x.lopNay(), one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t, q, w, x.ten()], [x.A, 'cho', { t: 'huy', d: x.C, th: null, b: HEAD.userId }, { t: 'xong', l: l.id, m: `${x.C}|${l.tuan_bat_dau}` }, [BAO_HUY]], `${ca}: sau khi huỷ`);
      lam(() => yc.boHuyQuyetDinh(HEAD, id)); bang(x.chup() === cu, true, `${ca}: Hoàn tác huỷ`);
      if (!ngay) { const y = dungHuy(truoc); y.ra(y.C); y.bao(); lam(() => lenh.huyLenh(HEAD, y.cuoi().id, null)); bang(y.ten(), [BAO_HUY], `${ca}: huỷ ở lớp ra cùng kết quả`); }
    }
  }));
  check('76a-13 · Huỷ quyết định rồi duyệt lại đúng lớp đó: PH đang tin đúng thì không việc nào; TVV đã báo "không chuyển nữa" thì đúng một việc; huỷ lần nữa vẫn đúng một việc báo lại', thu(() => {
    for (const truoc of [false, true]) {
      const x = dungHuy(truoc), { id, duyet } = x.gui(x.HAI); x.bao(); lam(() => yc.huyQuyetDinh(HEAD, id)); bang(x.ten(), [BAO_HUY], 'huỷ'); duyet(); bang(x.ten(), [], 'duyệt lại, PH vẫn tin sang lớp C');
      lam(() => yc.huyQuyetDinh(HEAD, id)); bang(x.ten(), [BAO_HUY], 'huỷ lần nữa'); x.bao(); bang(x.ten(), [], 'đã báo không chuyển nữa'); duyet(); bang(x.ten().length, 1, 'duyệt lại sau khi PH nghe đã huỷ'); x.bao(); lam(() => yc.huyQuyetDinh(HEAD, id)); bang(x.ten(), [BAO_HUY], 'huỷ lần ba');
    }
  }));
}
