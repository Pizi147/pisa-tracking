/**
 * PHÉP KIỂM ĐỢT 24c (N401 ① ⑧ ⑩ ⑪ — docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md).
 *  · D24c-1…: HV từ lớp thường lên FT → GVCN lớp thường cũ chỉ xem lần xử lý vi phạm; GVCN mới, Head vẫn sửa.
 */
export async function runPrDot24cTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { xemGiaoViec } = await import('../worklist/giaoViec.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const { khoiPhucDuoc, measureOwner } = await import('../yThuc/access.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const p = (u: number) => { xoaNho(); return loadPrincipal(u); };
  /** Mã lỗi của lệnh (200 = chạy được). */
  const ma = (fn: () => unknown): number => { xoaNho(); try { fn(); return 200; } catch (e: any) { if (!e?.status) throw e; return e.status; } };
  const NOW = new Date().toISOString();

  /* ------------------------------------------------------------------ ① GVCN lớp thường cũ chỉ xem */
  console.log('\nĐỢT 24c — ① GVCN lớp thường cũ chỉ xem lần xử lý');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB).map((r) => r.user_id as number);
  const HEAD = headCua(MB)!;
  const DAU = week.mondayOf(addDays(TODAY, -70)), T = addDays(TODAY, -5), VP = addDays(TODAY, -12);
  const lop = (code: string, ft: boolean, gv: number) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: ft ? 'FT' : 'BE', isFastTrack: ft, ...(ft ? { route: 'LT1' } : { programmeCode: 'BE' }), startDate: DAU, startPeriodId: week.ensurePeriod(DAU).id }).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,?,'active',?)`, gv, id, DAU, NOW);
    return id;
  };
  let so = 0;
  /** HV có một lần xử lý đã xong ở lớp X (GVCN A lập); `y` = lớp đã chuyển sang (null: còn ở X). */
  const dung = (x: number, y: number | null, status = 'done') => {
    const ten = `Thử D24C ${++so}`;
    const hv = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,'active',?)`, `PISA-D24C-${so}`, ten, util.normalizeName(ten), MB, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?,?,?,?,?)`, hv, x, y ? 'transferred' : 'active', DAU, y ? T : null, NOW);
    if (y) chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, hv, y, T, NOW);
    const vp = [1, 2].map(() => them(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, phan_hoi_ngay, han_xu_ly, created_at)
      VALUES (?,?,'homework',?,?,?,'',1,?,?,?)`, hv, x, VP, VP, A, VP, addDays(VP, 5), NOW));
    const lan = them(`INSERT INTO discipline_measures (student_id, class_id, kind, status, performed_on, performed_by, created_at, created_by) VALUES (?,?,'report_1',?,?,?,?,?)`, hv, x, status, VP, A, NOW, A);
    for (const v of vp) chay('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)', lan, v, A, NOW);
    const le = them(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at) VALUES (?,?,'homework',?,?,?,'',?)`, hv, x, VP, VP, A, NOW);
    return { hv, vp, lan, le };
  };
  const BANG = ['discipline_measures', 'measure_violations', 'violations', 'yeu_cau_duyet', 'viec_bao_ph', 'viec_xu_ly', 'viec_mo_ta', 'notifications', 'audit_logs', 'ghi_de_lan'].filter((b) => get(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`, b));
  const chup = () => JSON.stringify(BANG.map((b) => all(`SELECT * FROM ${b}`)));
  type Lan = ReturnType<typeof dung>;
  /** Mọi lệnh ghi lên lần đã xong. */
  const lenh: [string, (q: any, d: Lan) => unknown][] = [
    ['Bỏ vi phạm', (q, d) => xl.suaViPhamXuLy(q, d.lan, { bo: [d.vp[0]] })],
    ['Thêm vi phạm', (q, d) => xl.suaViPhamXuLy(q, d.lan, { them: [d.le] })],
    ['Sửa ngày / người', (q, d) => xl.suaXuLy(q, d.lan, { performedOn: addDays(VP, 1) })],
    ['Sửa mô tả', (q, d) => xl.suaMoTaLan(q, d.lan, { moTa: 'Mô tả thử của phép kiểm' })],
    ['Thêm / gỡ tệp', (q, d) => measureOwner(d.lan).requireEdit(q)],
    ['Bỏ tệp gộp', (q, d) => xl.suaTepBo(q, d.lan, { tepBo: [] })],
    ['Thu hồi', (q, d) => xl.thuHoiXuLy(q, d.lan, { lyDo: 'Ghi nhầm người' })],
  ];
  /** Từng lệnh trên bản riêng (mỗi lệnh lui lại). */
  const tung = (u: number, d: Lan) => lenh.map(([ten, fn]) => {
    const q = p(u);
    conn.exec('SAVEPOINT d24c');
    try { const truoc = chup(), kq = ma(() => fn(q, d)); return [ten, kq, kq === 200 || chup() === truoc] as const; } finally { conn.exec('ROLLBACK TO d24c'); conn.exec('RELEASE d24c'); }
  });
  const chiXem = (u: number, d: Lan, ai: string) => {
    for (const [ten, kq, yen] of tung(u, d)) assert(kq === 403 && yen, `${ai} · ${ten}: ${kq}${yen ? '' : ', có ghi'} (cần 403, không ghi gì)`);
    const v = xl.xemXuLy(p(u), d.lan);
    assert(!v.coTheSua && !v.coTheThuHoi && !v.canManage && !v.coTheKhoiPhuc && v.viPham.length === 2, `${ai} mở được lần, không nút ghi: ${JSON.stringify([v.coTheSua, v.coTheThuHoi, v.canManage, v.coTheKhoiPhuc])}`);
  };
  const suaDuoc = (u: number, d: Lan, ai: string) => {
    for (const [ten, kq] of tung(u, d)) assert(kq === 200, `${ai} · ${ten}: ${kq} (cần được)`);
    const v = xl.xemXuLy(p(u), d.lan);
    assert(v.coTheSua && v.coTheThuHoi && v.canManage, `${ai}: đủ nút sửa`);
  };

  check('D24c-1a · HV từ lớp thường lên FT: GVCN lớp cũ chỉ xem lần xử lý (mọi lệnh ghi 403, không ghi gì); GVCN mới, Head sửa được', thu(() => {
    const d = dung(lop('MB D24C-T', false, A), lop('MB D24C-F', true, B));
    chiXem(A, d, 'GVCN lớp cũ');
    suaDuoc(B, d, 'GVCN mới');
    suaDuoc(HEAD, d, 'Head');
    chay(`DELETE FROM violations WHERE id = ?`, d.le);   // còn vi phạm lẻ thì việc Xử lý đang mở, panel không nói về lần cũ
    const k = xemGiaoViec(p(A), 'xu_ly', d.hv);
    assert(k.lanMoTa === d.lan && !k.coTheSuaMoTa, `panel việc đã xong: Mô tả của lần chỉ đọc với GVCN cũ: ${k.lanMoTa} ${k.coTheSuaMoTa}`);
    assert(xemGiaoViec(p(B), 'xu_ly', d.hv).coTheSuaMoTa, 'GVCN mới sửa được Mô tả');
  }));

  check('D24c-1b · Lần đã thu hồi: GVCN lớp cũ không Khôi phục được (cả danh sách Lịch sử); GVCN mới được', thu(() => {
    const d = dung(lop('MB D24C-T', false, A), lop('MB D24C-F', true, B));
    xl.thuHoiXuLy(p(B), d.lan, { lyDo: 'Ghi nhầm người' });
    const v = xl.xemXuLy(p(A), d.lan);
    assert(!v.coTheKhoiPhuc && ma(() => xl.khoiPhucThuHoi(p(A), d.lan)) === 403 && get('SELECT status FROM discipline_measures WHERE id = ?', d.lan).status === 'thu_hoi', 'GVCN cũ: không nút, máy chủ 403');
    const lo = [{ id: d.lan, student_id: d.hv, created_by: A, giuXl: null, lop: get('SELECT class_id FROM violations WHERE id = ?', d.vp[0]).class_id, han: addDays(VP, 5) }];
    assert(!khoiPhucDuoc(p(A), lo).size && khoiPhucDuoc(p(B), lo).has(d.lan), 'cờ ở Lịch sử cùng luật');
    assert(ma(() => xl.khoiPhucThuHoi(p(B), d.lan)) === 200, 'GVCN mới khôi phục được');
  }));

  check('D24c-1c · Ngoài ca lớp thường → FT giữ như cũ: HV chưa lên FT, FT → FT, thường → thường, lên FT rồi quay lại lớp thường đó', thu(() => {
    const X = lop('MB D24C-T', false, A), X2 = lop('MB D24C-T2', false, B), F = lop('MB D24C-F', true, B), G = lop('MB D24C-G', true, A);
    suaDuoc(A, dung(X, null), 'HV còn ở lớp thường · GVCN');
    suaDuoc(A, dung(X, X2), 'thường → thường · GVCN cũ');
    suaDuoc(A, dung(G, F), 'FT → FT · GVCN cũ');
    const d = dung(X, F);
    chiXem(A, d, 'đang ở FT');
    chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`, TODAY, d.hv, F);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, d.hv, X, TODAY, NOW);
    suaDuoc(A, d, 'quay lại lớp thường · GVCN');
  }));

  check('D24c-1d · Không khoá việc đang mở: lần chờ Đã thực hiện giao tay, yêu cầu trả lại giao tay cho GVCN cũ, người được giao khác', thu(() => {
    const X = lop('MB D24C-T', false, A), F = lop('MB D24C-F', true, B);
    const d = dung(X, F, 'da_duyet');
    chay('UPDATE discipline_measures SET phu_trach_id = ? WHERE id = ?', A, d.lan);
    assert(ma(() => measureOwner(d.lan).requireEdit(p(A))) === 200, 'được giao "Đã thực hiện": kèm bằng chứng được');
    const e = dung(X, F);
    chay(`INSERT INTO vi_pham_tra_lai (student_id, measure_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, phu_trach_id) VALUES (?,?,'Thiếu bằng chứng',?,?,?,?,?)`, e.hv, e.lan, HEAD, NOW, TODAY, B, A);
    assert(ma(() => measureOwner(e.lan).requireEdit(p(A))) === 200, 'được giao tay "Lần xử lý bị trả lại": sửa được');
    chay(`UPDATE vi_pham_tra_lai SET trang_thai = 'xong' WHERE measure_id = ?`, e.lan);
    assert(ma(() => measureOwner(e.lan).requireEdit(p(A))) === 403, 'việc trả lại xong → lại chỉ xem');
    const g = dung(X, F);
    chay('UPDATE discipline_measures SET created_by = ? WHERE id = ?', C, g.lan);
    chay(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, phu_trach_id, giao_boi, tao_luc) VALUES (?,?,'xong',?,?,?)`, g.hv, g.hv, C, B, NOW);
    assert(ma(() => measureOwner(g.lan).requireEdit(p(C))) === 200, 'người được giao không phải GVCN cũ: như cũ');
  }));

  check('D24c-1e · GVCN cũ vẫn Hoàn tác lần chính mình vừa thu hồi, vừa lưu (HV chuyển lớp ngay sau đó)', thu(() => {
    const X = lop('MB D24C-T', false, A), F = lop('MB D24C-F', true, B);
    const len = (hv: number) => { chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`, TODAY, hv); chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, hv, F, TODAY, NOW); };
    const d = dung(X, null);
    xl.thuHoiXuLy(p(A), d.lan, { lyDo: 'Ghi nhầm người' });
    len(d.hv);
    assert(ma(() => xl.hoanTacThuHoi(p(A), d.lan)) === 200, 'Hoàn tác thu hồi');
    const e = dung(X, null);
    len(e.hv);
    assert(ma(() => xl.hoanTacXuLy(p(A), e.lan)) === 200, 'Hoàn tác Xác nhận xử lý');
  }));
}
