/**
 * PHÉP KIỂM VAI-0 (N74–N77, chủ SP 26/11 — đặc tả `docs/superpowers/specs/2026-11-26-vai-gdcn-lead-tvv-bpxl/thiet-ke.md`):
 *  VM-1 migrate prVaiMoi · VM-2 GĐCN = quyền Head, không giữ việc Head; Lead TVV như CX · VM-3 nguoiNhanTuDong (ít việc nhất, hoà, toàn hệ thống loại, CVXL lớp)
 *  · VM-4 phần Meeting một người (GĐCN → CX → Head; người lưu hết vai → người gán sớm nhất) · VM-5 em chưa có TVV → Lead TVV · VM-6 BPXL lịch mọi chi nhánh
 *  · VM-7 Nhận lớp / nhận lại / gán hộ / Hoàn tác.
 */
export async function runPrVaiMoiTests(t: any) {
  const { check, assert, conn, P, classId } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const { migratePrVaiMoi } = await import('../migrate/prVaiMoi.ts');
  const { loadPrincipal, can, scopeFor, qlDiem, duocSuaLichLop, cnMacDinhBpxl, scopeXemLuotCham, scopeLichTest } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { viecCuaHocVien } = await import('../students/viecHocVien.ts');
  const cases: any = await import('../cases/cases.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const bpMod: any = await import('../yThuc/baoPhTvv.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const { giuViecQl, leadTvvCua } = await import('../worklist/viecTvv.ts');
  const { quanLyCuaChiNhanh } = await import('../platform/audit.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const xl: any = await import('../classes/xepLichLop.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { demoToday } = await import('../demoConfig.ts');
  console.log('\nVAI-0 · GĐCN · Lead TVV · BPXL theo lớp · một việc một người (N74–N77)');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  let seq = 0;
  const tao = (role: string, branches: string[]) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `vai0.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-vai0', fullName: `Thử VAI0 ${seq}`, roles: [{ role, branches }] }).userId as number;
  };
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'); const CP = cn('CP');
  const MB_FT = classId('MB FT 101'); const CP_FT = classId('CP FT 110');
  const emCua = (lop: number) => one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL ORDER BY e.student_id LIMIT 1`, lop)?.id as number;
  const emMb = emCua(MB_FT);

  /* Người thử: tạo theo thứ tự (gán sớm → muộn). */
  const gdcnMb = tao('branch_director', ['MB']);
  const leadMb = tao('lead_consultant', ['MB']);
  /* Chi nhánh chưa có BPXL nào (seed có BPXL ở MB) — nhóm thử chỉ gồm A, B. */
  const X = one(`SELECT b.id, b.code FROM branches b WHERE NOT EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.branch_id = b.id)
      AND EXISTS (SELECT 1 FROM classes c WHERE c.branch_id = b.id AND c.status = 'active') AND b.id != ? ORDER BY b.id LIMIT 1`, cn('MB'));
  const bpA = tao('scheduler', [X.code]);
  const bpB = tao('scheduler', [X.code]);
  const bpLead = tao('scheduler', []);
  const bpCp = tao('scheduler', ['CP']);
  /* Các tài khoản tạo cùng mili-giây có thể trùng `created_at` — thứ tự hoà theo id (tạo trước = id nhỏ). */

  check('VM-1 · migrate prVaiMoi: DB chưa có vai → 2 vai, quyền = Head / CX trong DB; bảng lop_xep_lich; lần hai không đổi', () => thu(() => {
    conn.prepare(`DELETE FROM user_roles WHERE role_id IN (SELECT id FROM roles WHERE key IN ('branch_director', 'lead_consultant'))`).run();
    conn.prepare(`DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE key IN ('branch_director', 'lead_consultant'))`).run();
    conn.prepare(`DELETE FROM roles WHERE key IN ('branch_director', 'lead_consultant')`).run();
    conn.exec('DROP TABLE lop_xep_lich');
    const lan1: string[] = [];
    migratePrVaiMoi(conn, lan1);
    const q = (k: string) => all(`SELECT p.key FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id WHERE r.key = ? ORDER BY 1`, k).map((x) => x.key).join();
    assert(lan1.length === 1 && /GĐCN/.test(lan1[0]) && /Lead TVV/.test(lan1[0]) && /lop_xep_lich/.test(lan1[0]), lan1.join(' | '));
    assert(q('branch_director') === q('manager') && q('lead_consultant') === q('cx'), `${q('branch_director')} / ${q('lead_consultant')}`);
    const lan2: string[] = [];
    migratePrVaiMoi(conn, lan2);
    assert(!lan2.length, lan2.join(' | '));
  }));

  check('VM-2 · GĐCN mang quyền Head ở chi nhánh mình (không chi nhánh khác), KHÔNG giữ việc của Head; Lead TVV như CX', () => {
    xoaNho();
    const g = loadPrincipal(gdcnMb);
    assert(g.roleKeys.includes('manager') && g.grants.every((x: any) => x.roleKey !== 'manager' || x.vaiThat === 'branch_director'), JSON.stringify(g.grants.map((x: any) => [x.roleKey, x.vaiThat])));
    assert(can(g, PERMISSIONS.CLASS_ASSIGN, { classId: MB_FT }) && !can(g, PERMISSIONS.CLASS_ASSIGN, { classId: CP_FT }), 'quyền Head theo chi nhánh');
    assert(!giuViecQl(g)(MB), 'GĐCN không giữ việc Head');
    assert(giuViecQl(P.mbManager)(MB), 'Head vẫn giữ');
    assert(!quanLyCuaChiNhanh(MB).includes(gdcnMb), 'GĐCN không vào người nhận việc Head');
    const l = loadPrincipal(leadMb);
    assert(l.roleKeys.includes('cx') && can(l, PERMISSIONS.STUDENT_EDIT_MORE, { classId: MB_FT }) && !can(l, PERMISSIONS.SCORE_OVERRIDE, { classId: MB_FT }), 'Lead TVV như CX');
  });

  /* Một hành động Meeting CX mới cho em MB (lượt bất kỳ của em) → hai phần. */
  const taoMeeting = () => {
    const a = one(`SELECT id FROM assessment_attempts WHERE student_id = ? ORDER BY id LIMIT 1`, emMb);
    const id = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at, performed_on) VALUES (?, ?, 'cx_meeting_student', 'done', ?, ?)`)
      .run(a.id, emMb, new Date().toISOString(), demoToday()).lastInsertRowid);
    gv.moPhanMeeting(id, emMb, null);
    gv.sinhKetQuaMeeting(id, emMb);   // N206 Q2: Kết quả sinh khi Xếp lịch xong — dựng thẳng
    xoaNho();
    return { ket: one(`SELECT * FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, id), xep: one(`SELECT * FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, id) };
  };

  check('VM-3 · nguoiNhanTuDong: ít việc mở nhất; hoà → gán sớm; BPXL toàn hệ thống không nhận; CVXL đã nhận lớp thắng (kể cả chi nhánh khác)', () => thu(() => {
    assert(nn.nhomVaiCn('scheduler', X.id).join() === [bpA, bpB].join(), `nhóm ${nn.nhomVaiCn('scheduler', X.id)}`);
    assert(nn.nguoiNhanTuDong('scheduler', X.id) === bpA, 'hoà → gán sớm');
    const mp = taoMeeting().xep;
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'mo', phu_trach_id = NULL, nguoi_luat = ? WHERE id = ?`).run(bpA, mp.id);
    xoaNho();
    assert(nn.nguoiNhanTuDong('scheduler', X.id) === bpB, 'A có 1 việc → B');
    assert(nn.nguoiNhanTuDong('scheduler', null) === null && !nn.nhomVaiCn('scheduler', MB).includes(bpLead), 'toàn hệ thống không nhận');
    conn.prepare(`INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?, ?, ?)`).run(MB_FT, bpCp, '2026-01-01');
    assert(nn.nguoiNhanTuDong('scheduler', MB, { lopId: MB_FT }) === bpCp, 'CVXL nhận lớp thắng');
  }));

  check('VM-4 · phần Meeting một người: Kết quả → GĐCN; Xếp lịch → BPXL ít việc; /my-work chỉ người đó; GĐCN gỡ vai → CX / Head gán sớm nhất', () => thu(() => {
    const { ket, xep } = taoMeeting();
    assert(ket.nguoi_luat === gdcnMb, `kết quả ${ket.nguoi_luat}`);
    const nhomMb = nn.nhomVaiCn('scheduler', MB);
    assert(nhomMb.includes(xep.nguoi_luat), `xếp lịch ${xep.nguoi_luat} / ${nhomMb}`);
    assert(gv.docViec('meeting', ket.id).macDinh.join() === String(gdcnMb), 'macDinh = GĐCN');
    const cua = (uid: number) => gv.viecGiaoChoToi(loadPrincipal(uid), { today: demoToday() }).filter((i: any) => i.mine && i.key.includes(String(ket.id)));
    assert(cua(gdcnMb).length === 1, 'GĐCN có việc');
    const cxMb = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.branch_id = ? AND ur.status = 'active' ORDER BY ur.created_at, ur.id LIMIT 1`, MB)?.u;
    if (cxMb) assert(!cua(cxMb).length, 'CX không còn thấy việc nhóm');
    for (const khac of [bpA, bpB, bpLead, ...nhomMb.filter((u: number) => u !== xep.nguoi_luat)]) {
      assert(!gv.viecGiaoChoToi(loadPrincipal(khac), { today: demoToday() }).some((i: any) => i.mine && i.key.includes(String(xep.id))), `BPXL ${khac} không có`);
    }
    assert(gv.viecGiaoChoToi(loadPrincipal(xep.nguoi_luat), { today: demoToday() }).some((i: any) => i.mine && i.key.includes(String(xep.id))), 'người nhận có');
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(gdcnMb);
    xoaNho();
    const sau = gv.docViec('meeting', ket.id).macDinh;
    assert(sau.length === 1 && sau[0] !== gdcnMb, `sau gỡ: ${sau}`);
  }));

  check('VM-5 · HV chưa có TVV → Lead TVV chi nhánh giữ việc Trao đổi với PH (Head chỉ thấy ở Tất cả); Lead TVV theo dõi Trao đổi với PH HV có TVV', () => thu(() => {
    const v = one(`SELECT v.id, v.student_id FROM viec_bao_ph v JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND c.branch_id = ?
          AND NOT EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai = 'bao_ph' AND t.ref_id = v.id AND t.them_boi IS NOT NULL)   -- không ai tự thêm (người tạo việc tay)
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id AND x.kind != 'bao_ph_tvv') ORDER BY v.id LIMIT 1`, MB);   // N258: bước con SOS không tự theo dõi
    assert(v, 'seed cần việc Trao đổi với PH mở ở MB');
    conn.prepare(`UPDATE students SET consultant_user_id = NULL WHERE id = ?`).run(v.student_id);
    xoaNho();
    assert(leadTvvCua(MB) === leadMb, 'Lead TVV MB');
    /* (rà PTA P1-1) việc sinh TRƯỚC khi chốt (nguoi_luat NULL) giữ ở Head — có Lead TVV mới không làm việc cũ nhảy. */
    assert(gv.docViec('bao_ph', v.id).macDinh.join() === String(nn.headCua(MB)), 'việc cũ giữ một Head');
    bp.chotLeadBaoPh([v.id]);   // như lúc sinh việc mới
    xoaNho();
    assert(gv.docViec('bao_ph', v.id).macDinh.join() === String(leadMb), 'macDinh Lead TVV');
    const cua = (pp: any, tatCa: boolean) => bp.viecBaoPhCuaToi(pp, { today: demoToday(), tatCa, branchId: null, studentId: v.student_id }).filter((i: any) => i.key.includes(String(v.id)));
    const l = cua(loadPrincipal(leadMb), false);
    assert(l.length === 1 && l[0].mine, `Lead TVV: ${JSON.stringify(l)}`);
    assert(!cua(P.mbManager, false).length, 'Head không còn ở Của tôi');
    const h = cua(P.mbManager, true);
    assert(h.length === 1 && h[0].ownerId === leadMb, `Head Tất cả: ${JSON.stringify(h)}`);
    /* em có TVV → Lead TVV vào người theo dõi (nguồn cx) khi đồng bộ */
    conn.prepare(`UPDATE students SET consultant_user_id = (SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.branch_id = ? LIMIT 1) WHERE id = ?`).run(MB, v.student_id);
    gv.theoDoiVaiBaoPh({ studentIds: [v.student_id] });
    assert(one(`SELECT nguon FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, v.id, leadMb)?.nguon === 'cx', 'Lead TVV theo dõi');
  }));

  check('VM-6 · BPXL gán chi nhánh X xem / xếp lịch lớp CP (không sửa điểm); phạm vi lịch mọi chi nhánh; màn mặc định = X; quyền khác theo chi nhánh', () => {
    xoaNho();
    const a = loadPrincipal(bpA);
    assert(can(a, PERMISSIONS.PLAN_WEEK, { classId: CP_FT }) && can(a, PERMISSIONS.SCHEDULE_MOVE, { classId: CP_FT }), 'lịch CP');
    assert(!qlDiem(a, { classId: CP_FT }) && !qlDiem(a, { classId: MB_FT }), 'không sửa điểm');
    assert(scopeFor(a, PERMISSIONS.PLAN_WEEK).all && !scopeFor(a, PERMISSIONS.STUDENT_VIEW).all, 'phạm vi');
    const lopX = one(`SELECT id FROM classes WHERE branch_id = ? AND status = 'active' LIMIT 1`, X.id).id;
    assert(!can(a, PERMISSIONS.STUDENT_VIEW, { classId: CP_FT }) && can(a, PERMISSIONS.STUDENT_VIEW, { classId: lopX }), 'HV & Lớp theo chi nhánh gán');
    assert(cnMacDinhBpxl(a) === X.id && cnMacDinhBpxl(loadPrincipal(bpLead)) === null && cnMacDinhBpxl(P.mbManager) === null, 'mặc định');
    const thuong = one(`SELECT c.id FROM classes c JOIN programmes pg ON pg.code = c.programme_code WHERE c.branch_id = ? AND c.status = 'active' AND pg.scoring_mode = 'ratio' LIMIT 1`, CP)?.id;
    if (thuong) assert(duocSuaLichLop(a, thuong), 'lịch lớp thường CP');
  });

  check('VM-7 · Nhận lớp: tự nhận chuyển Xếp lịch meeting mở; nhận lại → tin người cũ; GV gán hộ 403; Head gán hộ được; Hoàn tác trả người cũ; bỏ nhận', () => thu(() => {
    const { xep } = taoMeeting();
    const a = loadPrincipal(bpA); const b = loadPrincipal(bpB);
    const r1 = xl.ganXepLich(a, MB_FT, { userId: bpA, cu: null });
    assert(r1.xepLich?.userId === bpA && r1.hoanTac, JSON.stringify(r1));
    assert(one('SELECT nguoi_luat FROM meeting_phan WHERE id = ?', xep.id).nguoi_luat === bpA, 'việc chuyển A');
    assert(ma(() => xl.ganXepLich(b, MB_FT, { userId: bpB, cu: null })) === 409, 'cu sai → 409');
    xl.ganXepLich(b, MB_FT, { userId: bpB, cu: bpA });
    assert(one('SELECT nguoi_luat FROM meeting_phan WHERE id = ?', xep.id).nguoi_luat === bpB, 'việc chuyển B');
    assert(one(`SELECT 1 x FROM notifications WHERE user_id = ? AND entity_type = 'classes' AND entity_id = ?`, bpA, MB_FT), 'tin cho A');
    assert(ma(() => xl.ganXepLich(P.coreTeacher, MB_FT, { userId: bpA, cu: bpB })) === 403, 'GV 403');
    assert(ma(() => xl.ganXepLich(a, MB_FT, { userId: bpCp, cu: bpB })) === 403, 'BPXL không gán hộ người khác');
    xl.hoanTacXepLich(b, MB_FT);
    assert(xl.xemXepLich(MB_FT)?.userId === bpA && one('SELECT nguoi_luat FROM meeting_phan WHERE id = ?', xep.id).nguoi_luat === bpA, 'Hoàn tác về A');
    xl.ganXepLich(P.mbManager, MB_FT, { userId: bpB, cu: bpA });
    assert(xl.xemXepLich(MB_FT)?.userId === bpB, 'Head gán hộ');
    xl.ganXepLich(b, MB_FT, { userId: null, cu: bpB });
    assert(xl.xemXepLich(MB_FT) === null, 'bỏ nhận');
    xl.hoanTacXepLich(b, MB_FT);
    assert(xl.xemXepLich(MB_FT)?.userId === bpB, 'Hoàn tác bỏ nhận');
    assert(ma(() => xl.ganXepLich(P.admin, MB_FT, { userId: P.coreTeacher.userId, cu: bpB })) === 400, 'người không BPXL → 400');
  }));

  check('VM-8 · (rà C1) Lead TVV thấy việc HV chưa có TVV ở /my-work THẬT (Của tôi + Tất cả); Head "Của tôi" không còn', () => thu(() => {
    const v = one(`SELECT v.id, v.student_id FROM viec_bao_ph v JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND c.branch_id = ?
          AND NOT EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai = 'bao_ph' AND t.ref_id = v.id AND t.them_boi IS NOT NULL)   -- không ai tự thêm (người tạo việc tay)
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id AND x.kind != 'bao_ph_tvv') ORDER BY v.id LIMIT 1`, MB);   // N258: bước con SOS không tự theo dõi
    conn.prepare(`UPDATE students SET consultant_user_id = NULL WHERE id = ?`).run(v.student_id);
    bp.chotLeadBaoPh([v.id]);
    xoaNho();
    const co = (pp: any, nguoi?: 'tat-ca') => ((myWork(pp, { nguoi }) as any).items as any[]).filter((i) => i.key === `bao-ph:${v.id}` && i.mine);
    assert(co(loadPrincipal(leadMb)).length === 1, 'Lead Của tôi');
    assert(co(loadPrincipal(leadMb), 'tat-ca').length === 1, 'Lead Tất cả');
    assert(!co(P.mbManager).length, 'Head Của tôi không còn');
    /* (rà PTA P1-2) hồ sơ HV: việc của Lead TVV là "của bạn"; (P1-3) người giữ Trao đổi với PH cùng nguồn. */
    const lp = loadPrincipal(leadMb);
    const lopEm = one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, v.student_id).c;
    const kq = viecCuaHocVien(lp, v.student_id, cases.skillSupportBoard(lp, v.student_id), { trangThaiEm: 'active', lopId: lopEm, chuongTrinh: null, yThuc: null, miniTest: null, dai: null } as any);
    const hs = [...kq.cuaBan, ...kq.nguoiKhac].filter((x: any) => x.key === `bao-ph:${v.id}`);
    assert(hs.length === 1 && hs[0].cuaBan, `hồ sơ: ${JSON.stringify(hs)}`);
    assert(bp.nguoiGiuBaoPh(v.student_id, leadMb).join() === String(leadMb), 'nguoiGiuBaoPh cùng nguồn');
    /* VAI-1 XM-2 (mockup v29 V4): dòng mang lý do — chưa có TVV / TVV không còn vai TVV ở chi nhánh em (đã nghỉ). */
    assert(co(lp)[0].khongTvv === 'chua_co', `chua_co: ${co(lp)[0].khongTvv}`);
    conn.prepare(`UPDATE students SET consultant_user_id = ? WHERE id = ?`).run(P.mbManager.userId, v.student_id);
    xoaNho();
    assert(co(loadPrincipal(leadMb))[0]?.khongTvv === 'da_nghi', 'da_nghi');
  }));

  check('VM-9 · (rà C2) CVXL chi nhánh X nhận lớp MB → phần Xếp lịch meeting của HV lớp đó ở /my-work của CVXL', () => thu(() => {
    xl.ganXepLich(loadPrincipal(bpA), MB_FT, { userId: bpA, cu: null });
    const { xep } = taoMeeting();
    assert(xep.nguoi_luat === bpA, `nguoi_luat ${xep.nguoi_luat}`);
    xoaNho();
    const it = ((myWork(loadPrincipal(bpA)) as any).items as any[]).filter((i) => i.key.includes(String(xep.id)) && i.mine);
    assert(it.length === 1, JSON.stringify(it));
  }));

  check('VM-10 · (rà I1) BPXL: Lịch Test tuần mọi chi nhánh, nhưng KHÔNG xem hồ sơ lượt / Danh sách học sinh chi nhánh khác', () => {
    xoaNho();
    const a = loadPrincipal(bpA);
    assert(scopeLichTest(a).all && !scopeXemLuotCham(a).all, 'Lịch Test tuần mọi chi nhánh; Điểm theo lớp (bảng 403 CN khác) không liệt kê');
    assert(!scopeFor(a, PERMISSIONS.ATTEMPT_VIEW).all && !can(a, PERMISSIONS.ATTEMPT_VIEW, { classId: CP_FT }), 'không mở attempt.view');
  });

  check('VM-11 · (rà PTA P2) phần Meeting chưa chốt (nguoi_luat NULL) không nhảy sang BPXL mới; Head lùi MỘT người', () => thu(() => {
    const { xep } = taoMeeting();
    conn.prepare('UPDATE meeting_phan SET nguoi_luat = NULL WHERE id = ?').run(xep.id);
    xoaNho();
    const md = gv.docViec('meeting', xep.id).macDinh;
    assert(md.length === 1 && !nn.nhomVaiCn('scheduler', MB).includes(md[0]), `NULL → TVV / Head, không BPXL: ${md}`);
    assert(gv.ql(MB).length === 1 && gv.ql(MB)[0] === nn.headCua(MB), 'ql một Head');
  }));

  check('VM-12 · (rà PTA) GĐCN không có việc Head trên /my-work thật; GĐCN / Lead TVV toàn hệ thống không nhận việc', () => thu(() => {
    xoaNho();
    const g = myWork(loadPrincipal(gdcnMb)) as any;
    const h = myWork(P.mbManager) as any;
    const head = new Set((h.items as any[]).filter((i) => i.mine).map((i) => i.key));
    const trung = (g.items as any[]).filter((i) => i.mine && head.has(i.key));
    assert(!trung.length, `GĐCN có việc Head: ${trung.map((i) => i.key).slice(0, 5)}`);
    const gToan = tao('branch_director', []); const lToan = tao('lead_consultant', []);
    xoaNho();
    assert(!nn.nhomVaiCn('branch_director', MB).includes(gToan) && !nn.nhomVaiCn('lead_consultant', MB).includes(lToan) && leadTvvCua(MB) !== lToan, 'toàn hệ thống không vào nhóm nhận');
    assert(!((myWork(loadPrincipal(lToan)) as any).items as any[]).some((i) => i.mine), 'Lead TVV toàn HT không có việc');
  }));

  await t.checkAsync('VM-13 · (rà PTA) HTTP: /classes/:id/xep-lich — TVV, CX, Head chi nhánh khác 403; người ngoài Hoàn tác 403; BPXL CN khác xem được; Lead TVV sửa HV CN khác 403', async () => {
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    const goi = async (method: string, url: string, cookie: string, body?: unknown) => {
      const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
      return res.status;
    };
    const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
      .headers.get('set-cookie')?.split(';')[0] ?? '';
    try {
      const tvvMb = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.branch_id = ? AND ur.status = 'active' LIMIT 1`, MB).u;
      const cxMb = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active' LIMIT 1`).u;
      const sai: string[] = [];
      for (const [ten, uid] of [['TVV', tvvMb], ['CX', cxMb], ['Head CP', P.cpManager.userId]] as const) {
        const st = await goi('POST', `/classes/${MB_FT}/xep-lich`, await vao(uid), { userId: bpA, cu: null });
        if (st !== 403) sai.push(`${ten} gán: ${st}`);
      }
      const ckA = await vao(bpA);
      if (await goi('GET', `/classes/${CP_FT}/xep-lich`, ckA) !== 200) sai.push('BPXL xem lớp CN khác');
      if (await goi('POST', `/classes/${CP_FT}/xep-lich`, ckA, { userId: bpA, cu: null }) !== 200) sai.push('BPXL nhận lớp CN khác');
      if (await goi('POST', `/classes/${CP_FT}/xep-lich/hoan-tac`, await vao(tvvMb)) !== 403) sai.push('TVV hoàn tác');
      if (await goi('POST', `/classes/${CP_FT}/xep-lich/hoan-tac`, ckA) !== 200) sai.push('BPXL hoàn tác của mình');
      if (await goi('GET', `/classes/${MB_FT}/xep-lich`, await vao(P.cpManager.userId)) !== 403) sai.push('Head CP xem lớp MB phải 403');
      /* VM-14 qua HTTP: BPXL CN X xem Kế hoạch Test lớp CN khác — không trường điểm (FT + lớp thường), lịch S Ex giữ. */
      const docJson = async (url: string, ck: string): Promise<any> => (await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie: ck } })).json();
      const ft = JSON.stringify((await docJson(`/ke-hoach-test/ft/${CP_FT}`, ckA)).hang ?? 'loi');
      if (/"(diem|ovr|kyVong|nhanXet)":/.test(ft) || ft === '"loi"') sai.push(`HTTP FT CN khác còn điểm / lỗi: ${ft.slice(0, 200)}`);
      const thuong = one(`SELECT c.id FROM classes c JOIN programmes pg ON pg.code = c.programme_code WHERE c.branch_id != ? AND c.status = 'active' AND pg.scoring_mode = 'ratio' ORDER BY c.id LIMIT 1`, X.id)?.id;
      if (thuong) {
        const th = JSON.stringify((await docJson(`/ke-hoach-test/thuong/${thuong}`, ckA)).hang ?? 'loi');
        if (/"(diem|ovr|kyVong|nhanXet)":/.test(th) || th === '"loi"') sai.push(`HTTP lớp thường CN khác còn điểm / lỗi: ${th.slice(0, 200)}`);
      }
      const emCp = emCua(CP_FT);
      const stL = await goi('PATCH', `/students/${emCp}`, await vao(leadMb), { phone: '0900000000' });
      if (stL !== 403 && stL !== 404) sai.push(`Lead TVV MB sửa HV CP: ${stL}`);
      assert(!sai.length, sai.join(' | '));
    } finally { may.close(); xoaNho(); }
  });

  check('VM-14 · (chủ SP 26/11 "Ẩn điểm, chỉ lịch") BPXL xem Kế hoạch Test lớp CN khác: API không có trường điểm; người xem được lượt (Head) vẫn có', () => {
    xoaNho();
    const a = loadPrincipal(bpA);
    const bpx = JSON.stringify(kh.chiLich(a, CP_FT, kh.luoiFT(a, CP_FT)).hang);
    assert(!/"(diem|ovr|kyVong|nhanXet)":/.test(bpx) && /"sEx":/.test(bpx), `BPXL CN khác còn điểm: ${bpx.slice(0, 300)}`);
    const head = JSON.stringify(kh.chiLich(P.cpManager, CP_FT, kh.luoiFT(P.cpManager, CP_FT)).hang);
    assert(/"(diem|ovr)":/.test(head), 'Head CP vẫn thấy điểm (seed CP FT 110 cần lượt có điểm)');
  });

  check('VM-15 · (rà PTA) CVXL đã nhận lớp mất vai BPXL → lớp như chưa ai nhận; người khác nhận được (không 409 kẹt); Hoàn tác trả dòng cũ', () => thu(() => {
    const cuNguoi = tao('scheduler', [X.code]);
    xl.ganXepLich(loadPrincipal(cuNguoi), MB_FT, { userId: cuNguoi, cu: null });
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(cuNguoi);
    xoaNho();
    assert(xl.xemXepLich(MB_FT) === null, 'ẩn người mất vai');
    const r = xl.ganXepLich(loadPrincipal(bpB), MB_FT, { userId: bpB, cu: null });
    assert(r.xepLich?.userId === bpB, JSON.stringify(r));
    xl.hoanTacXepLich(loadPrincipal(bpB), MB_FT);
    assert(one('SELECT user_id FROM lop_xep_lich WHERE class_id = ?', MB_FT)?.user_id === cuNguoi, 'Hoàn tác trả dòng cũ');
    /* Head gán hộ cũng được khi người cũ mất vai. */
    xl.ganXepLich(P.mbManager, MB_FT, { userId: bpA, cu: null });
    assert(xl.xemXepLich(MB_FT)?.userId === bpA, 'Head gán hộ');
  }));

  check('VM-16 · (rà PTA) Trao đổi với PH sinh qua đường nghiệp vụ THẬT (Trao đổi gia đình → dongBoViecTvvLuot) khi HV chưa có TVV / TVV hết vai → chốt Lead TVV CN HV', () => thu(() => {
    const bp: any = bpMod;
    const tvvCu = tao('consultant', ['MB']);
    const thu1 = (tvv: number | null) => {
      const att = one(`SELECT a.id, a.student_id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
          WHERE c.branch_id = ? AND a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
          AND NOT EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = a.student_id AND v.trang_thai = 'mo') ORDER BY a.id DESC LIMIT 1`, MB);
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, att.student_id);
      conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'talk_family', 1, 'pending', ?)`)
        .run(att.id, att.student_id, new Date().toISOString());
      xoaNho();
      bp.dongBoViecTvvLuot([att.id]);
      return one('SELECT nguoi_luat FROM viec_bao_ph WHERE student_id = ? AND trang_thai = ? ORDER BY id DESC LIMIT 1', att.student_id, 'mo')?.nguoi_luat;
    };
    assert(thu1(null) === leadMb, 'HV chưa có TVV → Lead TVV');
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(tvvCu);
    assert(thu1(tvvCu) === leadMb, 'TVV hết vai → Lead TVV');
    const tvvCon = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.branch_id = ? AND ur.status = 'active' LIMIT 1`, MB).u;
    assert(thu1(tvvCon) == null, 'HV có TVV → không chốt');
  }));

  /* ---------------------------------------------------------------- LOI-2 (RA-2711, PTA rà #2290) */
  const tu: any = await import('../yThuc/tuyen.ts');
  check('L2-8 · lamTruocKetThuc: cùng ngày so GIỜ thật (duyệt sáng < xác nhận chiều); bước kết thúc không tính; không giờ → thứ tự bước; ngày trước luôn tính', () => {
    const a = { ngay: '2026-11-20', luc: null }, s = { ngay: '2026-11-27', luc: '2026-11-27T02:00:00.000Z' }, c = { ngay: '2026-11-27', luc: '2026-11-27T09:00:00.000Z' };
    const ds = [a, c, s];   // bước kết thúc (c) đứng trước s trong mảng — vẫn so theo giờ
    assert(tu.lamTruocKetThuc(ds, '2026-11-27', s), 'duyệt sáng phải là "trước kết thúc"');
    assert(!tu.lamTruocKetThuc(ds, '2026-11-27', c), 'bước kết thúc không tính');
    assert(tu.lamTruocKetThuc(ds, '2026-11-27', a), 'ngày trước');
    const x = { ngay: '2026-11-27', luc: null }, y = { ngay: '2026-11-27', luc: null };
    assert(tu.lamTruocKetThuc([x, y], '2026-11-27', x) && !tu.lamTruocKetThuc([x, y], '2026-11-27', y), 'không giờ → thứ tự bước');
  });

  check('L2-6 · bước ○ Meeting ghi VAI ở chi nhánh HV: Kết quả = GĐCN (mọi GĐCN gán CN) · Xếp lịch = BPXL gán CN (không BPXL toàn hệ thống); chưa ai → null', () => {
    xoaNho();
    const kq = gv.vaiMeetingXemTruoc('ket_qua', MB, false);
    assert(kq?.ten === 'GĐCN' && kq.ids.includes(gdcnMb), JSON.stringify(kq));
    const xl0 = gv.vaiMeetingXemTruoc('xep_lich', X.id, false);
    assert(xl0?.ten === 'CVXL' && xl0.ids.includes(bpA) && xl0.ids.includes(bpB) && !xl0.ids.includes(bpLead), JSON.stringify(xl0));
    assert(gv.vaiMeetingXemTruoc('ket_qua', null, false) === null, 'không chi nhánh');
  });

  check('L2-7 · Head theo dõi Trao đổi với PH theo NGƯỜI GIỮ: Lead TVV đã chốt → Head theo dõi · không TVV / Lead (Head giữ) → không · đã giao người khác → theo dõi', () => thu(() => {
    const v = one(`SELECT v.id, v.student_id FROM viec_bao_ph v JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND c.branch_id = ?
          AND NOT EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai = 'bao_ph' AND t.ref_id = v.id AND t.them_boi IS NOT NULL)   -- không ai tự thêm (người tạo việc tay)
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.id = v.phoi_hop_id AND x.kind != 'bao_ph_tvv') ORDER BY v.id LIMIT 1`, MB);   // N258: bước con SOS không tự theo dõi
    assert(v, 'seed cần việc Trao đổi với PH mở ở MB');
    const head = P.mbManager.userId;
    const coHead = () => { gv.theoDoiVaiBaoPh({ studentIds: [v.student_id] }); return !!one(`SELECT 1 c FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ? AND them_boi IS NULL`, v.id, head); };
    conn.prepare(`UPDATE students SET consultant_user_id = NULL WHERE id = ?`).run(v.student_id);
    conn.prepare(`UPDATE viec_bao_ph SET nguoi_luat = ? WHERE id = ?`).run(leadMb, v.id);
    xoaNho();
    assert(coHead(), 'Lead TVV giữ mà Head không theo dõi');
    conn.prepare(`UPDATE viec_bao_ph SET nguoi_luat = NULL WHERE id = ?`).run(v.id);
    xoaNho();
    assert(!coHead(), 'Head đang giữ việc mà vẫn ở người theo dõi');
    const gvKhac = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ? LIMIT 1`, MB, head).u;
    conn.prepare(`UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?`).run(gvKhac, v.id);
    xoaNho();
    assert(coHead(), 'việc đã giao người khác mà Head không theo dõi');
  }));

  check('L2-5 · TVV hết vai ở chi nhánh HV → bước Trao đổi với PH của Tuyến không còn ghi TVV cũ (cùng luật Công việc)', () => thu(() => {
    const v = one(`SELECT v.id, v.measure_id mid, s.consultant_user_id tvv, u.full_name ten FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN users u ON u.id = s.consultant_user_id
        JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND v.measure_id IS NOT NULL AND c.branch_id = ? ORDER BY v.id LIMIT 1`, MB);
    assert(v, 'seed cần Trao đổi với PH về vi phạm mở ở MB, HV có TVV');
    const nguoiBp = () => { xoaNho(); return (tu.dungTuyen(P.mbManager, { loai: 'vi_pham', khoa: String(v.mid) }).buoc as any[]).find((b) => b.khoa === 'bao_ph' && b.trangThai === 'dang')?.nguoi; };
    assert(nguoiBp() === v.ten, `trước: ${nguoiBp()}`);
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'consultant')`).run(v.tvv);
    assert(nguoiBp() !== v.ten, 'TVV hết vai vẫn đứng tên bước Trao đổi với PH');
  }));

  check('VM-17 · (F15 rà soát 06/12) Head gán MỌI chi nhánh (grant riêng, gán sớm hơn) không giữ việc Head của CN có Head riêng — Chốt lộ trình về Head riêng; CN chỉ còn Head nhiều CN vẫn có người nhận', () => thu(() => {
    const moi = tao('manager', all('SELECT code FROM branches').map((b) => b.code as string));
    conn.prepare(`UPDATE user_roles SET created_at = '2000-01-01T00:00:00.000Z' WHERE user_id = ?`).run(moi);
    xoaNho();
    const rieng = nn.headCua(MB);
    assert(rieng !== moi && rieng === P.mbManager.userId, `MB về Head riêng, không Head mọi CN: ${rieng}`);
    const lop = classId('MB FOU 12');
    const chot = (uid: number) => { xoaNho(); return ((myWork(loadPrincipal(uid)) as any).items as any[]).some((i) => i.key === `chotft:${lop}` && i.mine); };
    assert(chot(rieng) && !chot(moi), 'Chốt lộ trình ở "Của tôi" Head riêng, không ở Head mọi CN');
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ? AND branch_id = ?`).run(rieng, MB);
    xoaNho();
    assert(nn.headCua(MB) === moi && chot(moi), `CN chỉ còn Head nhiều CN → người đó nhận: ${nn.headCua(MB)}`);
  }));

  await t.checkAsync('L2-1 · HTTP /y-thuc/bao-ph-lo: CX (toàn hệ thống) · Lead TVV MB nhận nội dung việc Trao đổi với PH của "Tất cả" (trước {}) · Lead TVV CP không (đúng phạm vi)', async () => {
    const vMb = one(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE v.trang_thai = 'mo' AND v.phoi_hop_id IS NOT NULL AND c.branch_id = ? ORDER BY v.id LIMIT 1`, MB);
    assert(vMb, 'seed cần Trao đổi với PH từ Phối hợp mở ở MB');
    const leadCp = tao('lead_consultant', ['CP']);
    const cx = tao('cx', []);
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    try {
      const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
        .headers.get('set-cookie')?.split(';')[0] ?? '';
      const lo = async (userId: number) => (await (await fetch(`http://127.0.0.1:${cong}/api/y-thuc/bao-ph-lo?ids=${vMb.id}`, { headers: { cookie: await vao(userId) } })).json()) as Record<string, unknown>;
      const co = async (u: number) => Object.keys(await lo(u)).map(Number).includes(vMb.id);
      assert(await co(cx), 'CX: panel nhiều HV rỗng');
      assert(await co(leadMb), 'Lead TVV MB: panel nhiều HV rỗng');
      assert(!(await co(leadCp)), 'Lead TVV CP đọc được việc MB');
      /* N171: mỗi em có trạng thái + quyền ghi + mô tả (câu đầu, dòng nhãn) trong CÙNG lượt GET — panel lô không gọi từng việc. */
      const e = (await lo(leadMb))[vMb.id] as any;
      assert(e.trangThai === 'mo' && typeof e.coThe === 'boolean' && 'ketQua' in e && e.ngayBao === null, `thiếu trạng thái / quyền: ${JSON.stringify(e)}`);
      assert(e.moTa == null || (typeof e.moTa.cauDau === 'string' && Array.isArray(e.moTa.dong) && typeof e.moTa.luot === 'string' && typeof e.moTa.chuaDat === 'boolean'), `mô tả sai dạng: ${JSON.stringify(e.moTa)}`);
      /* N171 r1: GVCN lớp em (chỉ xem) mở panel lẻ → có khối em, không quyền ghi (trước: {} → khối xoay mãi). */
      const cn = one(`SELECT ta.user_id u FROM teacher_assignments ta JOIN enrollments e ON e.class_id = ta.class_id AND e.status = 'active' JOIN viec_bao_ph v ON v.student_id = e.student_id
          WHERE v.id = ? AND ta.is_core = 1 AND ta.status = 'active' LIMIT 1`, vMb.id);
      if (cn) { const g = (await lo(cn.u))[vMb.id] as any; assert(g && g.coThe === false, `GVCN không đọc được khối em chỉ xem: ${JSON.stringify(g)}`); }
    } finally { may.close(); }
  });
}

