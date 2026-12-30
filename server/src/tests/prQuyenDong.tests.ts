/**
 * PHÉP KIỂM QUYỀN-DÒNG (chủ SP 02/12 — BPXL CP thấy "Xếp lịch họp CX/GĐCN" ở Công việc nhưng mở panel báo "Không có quyền"): BẤT BIẾN mọi vai.
 *  QD-1 · mọi người dùng mẫu của mỗi vai (Admin, Head, Quản trị, GVCN, GVBM, TVV, Lead TVV, BPXL, CX, GĐCN): MỌI dòng /my-work ("Của tôi" + "Tất cả") gắn khối
 *         giao việc → đọc được panel ĐÚNG đường web gọi (Meeting: `xemMeeting` + Tuyến; việc khác: `xemGiaoViec` + Tuyến / Nhận thông tin) — không 403.
 *         Dòng `mine` có nút trạng thái / phần Meeting → nút đó không bị chặn quyền (`hoanThanh.coThe`, `meeting.coTheLam`).
 *  QD-2 · tình huống chủ SP: BPXL chi nhánh CP được chốt Xếp lịch họp của HV lớp CP (Kết quả meeting của GĐCN / CX) → dòng mine, panel mở, Hoàn thành được,
 *         KHÔNG thấy phần Kết quả meeting / Ý thức (N57).
 */
export async function runPrQuyenDongTests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nQUYỀN-DÒNG · mọi dòng Công việc mở được, việc của mình làm được (mọi vai)');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork, viecDoiBpxl, NHOM_VIEC_TVV } = await import('../worklist/mywork.ts');
  const { navOf } = await import('../platform/nav.ts');
  const { phamViXemViec } = await import('../worklist/xemViec.ts');
  const { can } = await import('../permissions.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const vaiMoi: any = await import('../migrate/prVaiMoi.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const cases: any = await import('../cases/cases.ts');
  const profile: any = await import('../students/profile.ts');
  const classes: any = await import('../classes/classes.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  /** Đúng các đường panel web gọi (routes `/phoi-hop-sos/:id/meeting` · `/y-thuc/xu-ly/:id/meeting`, `/giao-viec/:loai/:id`). */
  const moPanel = (p: any, it: any): any[] => {
    const g = gv.giaoCuaDong(it) as [string, number] | null;
    if (!g || g[0] === 'van_hanh') return [];   // Vận hành: panel việc tay (`mgmttasks`), người nhận = chính mình
    if (g[0] === 'meeting') {
      if (it.xuLyId) { const m = gv.xemMeeting(p, it.xuLyId, 'xu_ly_id'); tuyen.tuyenCuaViec(p, 'meeting', m.phan[0].id); return m.phan; }   // N282: route `/y-thuc/xu-ly/:id/meeting`
      const m = gv.xemMeeting(p, it.phoiHopId);
      tuyen.tuyenCuaViec(p, 'phoi_hop', it.phoiHopId);
      return m.phan;
    }
    const k = gv.xemGiaoViec(p, g[0], g[1]);
    if (g[0] === 'nhan_tin') { const nt = lpb.xemNhanTin(p, k.id); void nt; tuyen.tuyenCuaViec(p, 'nhan_tin', k.id); }
    else if (g[0] === 'tinh_hinh' || g[0] === 'xu_ly' || g[0] === 'da_thuc_hien') tuyen.tuyenCuaViec(p, g[0], k.id);
    return [k];
  };
  /**
   * Mục 5 (PTA 02/12): dòng KHÔNG có khối giao việc mở trang / panel khác — đọc ĐÍCH bằng hàm route của trang đó: Case (`GET /cases/:id`) · hồ sơ HV
   * (`GET /students/:id`) · việc của lớp (Báo cáo PH, Bàn giao, Phối hợp lớp, Chấm điểm, Thiếu điểm — `GET /classes/:id/ho-so?phan=overview`) · Vận hành
   * (`GET /mgmt-tasks/:id`). Trả tên đích đã đọc, null = dòng không có đích theo id (danh sách chung, vd "Bổ sung hồ sơ").
   */
  const moDich = (p: any, it: any): string | null => {
    const vh = /^mgmt:(\d+)$/.exec(it.key);
    if (vh) { mgmt.mgmtTaskDetail(p, Number(vh[1])); return 'mgmt'; }
    if (it.caseId) { cases.caseDetail(p, it.caseId); return 'case'; }
    const hv = /^\/hoc-vien\/(\d+)/.exec(it.href ?? '');
    if (hv) { profile.studentProfile(p, Number(hv[1])); return 'hv'; }
    if (it.classId) { classes.classOverview(p, it.classId); return 'lop'; }
    return null;
  };
  /** Đúng như route `GET /my-work` (`viecCuaToi` · `?nguoi=tat-ca`): không `work.view` → chỉ việc TVV của mình; "Tất cả" chỉ khi `phamViXemViec`. null = route 403. */
  const dsViec = (p: any, nguoi: 'toi' | 'tat-ca'): any[] | null => {
    const xem = can(p, PERMISSIONS.WORK_VIEW, { anyScope: true });
    if (nguoi === 'tat-ca') {
      const lead = !phamViXemViec(p) && gv.laLeadBpxl(p);   // N560 ⑤: Lead BPXL — mọi việc của đội
      return xem && (phamViXemViec(p) || lead) ? ((lead ? viecDoiBpxl(p) : myWork(p, { nguoi, tachCuaToi: true })) as any).items ?? [] : null;
    }
    return (myWork(p, xem ? {} : { chiNhom: NHOM_VIEC_TVV }) as any).items ?? [];
  };
  /** Lệch của một người: "loại · khoá · lỗi". Số dòng đã mở panel theo nhóm — in ra để thấy phép kiểm phủ loại việc nào. */
  const daMo = new Map<string, number>();
  const soi = (p: any): string[] => {
    const lech: string[] = [];
    const dong = new Map<string, any>();
    for (const nguoi of ['toi', 'tat-ca'] as const) {
      xoaNho();
      for (const it of dsViec(p, nguoi) ?? []) for (const x of [it, ...(it.con ?? [])]) if (!dong.has(x.key) || x.mine) dong.set(x.key, x);
    }
    for (const it of dong.values()) {
      xoaNho();
      let khoi: any[];
      try { khoi = moPanel(p, it); } catch (e: any) { lech.push(`${it.group} · ${it.key} · mở panel ${e?.status ?? e} ${e?.message ?? ''}`); continue; }
      if (!khoi.length) {
        try { if (moDich(p, it)) daMo.set(`→${it.group}`, (daMo.get(`→${it.group}`) ?? 0) + 1); }
        catch (e: any) { lech.push(`${it.group} · ${it.key} · mở đích ${e?.status ?? e} ${e?.message ?? ''}`); }
        continue;
      }
      daMo.set(it.group, (daMo.get(it.group) ?? 0) + 1);
      if (!it.mine) continue;
      const cua = khoi.find((k) => `${k.loai}:${k.id}` === `${gv.giaoCuaDong(it)?.join(':')}`) ?? khoi[0];
      if (!cua) { lech.push(`${it.group} · ${it.key} · panel không có phần của dòng`); continue; }
      if (cua.hoanThanh && !cua.hoanThanh.xong && !cua.hoanThanh.coThe) lech.push(`${it.group} · ${it.key} · việc của tôi nhưng Hoàn thành bị chặn`);
      if (cua.meeting && cua.meeting.trangThai === 'mo' && !cua.meeting.coTheLam) lech.push(`${it.group} · ${it.key} · việc của tôi nhưng không làm được phần Meeting`);
    }
    return lech;
  };
  /** Người mẫu mỗi vai: tối đa 3 người / vai (khác chi nhánh trước) + GVCN / GVBM sẵn có của bộ kiểm. */
  const VAI = ['system_admin', 'manager', 'office_admin', 'consultant', 'lead_consultant', 'scheduler', 'cx', 'branch_director'];
  const mau = (): { ten: string; p: any }[] => {
    const ds: { ten: string; p: any }[] = [];
    for (const vai of VAI) {
      const u = all(`SELECT ur.user_id AS u, MIN(ur.branch_id) AS b FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users uu ON uu.id = ur.user_id
          WHERE r.key = ? AND ur.status = 'active' AND uu.status = 'active' AND uu.deleted_at IS NULL GROUP BY ur.user_id ORDER BY b, ur.user_id`, vai);
      const chon: any[] = []; const cn = new Set<unknown>();
      for (const x of u) if (!cn.has(x.b) && chon.length < 3) { cn.add(x.b); chon.push(x); }
      for (const x of u) if (chon.length < 3 && !chon.includes(x)) chon.push(x);
      for (const x of u.filter((y) => y.b === null)) if (!chon.includes(x)) chon.push(x);   // lead (toàn hệ thống) luôn vào mẫu
      for (const x of chon) ds.push({ ten: `${vai}#${x.u}`, p: loadPrincipal(x.u) });
    }
    ds.push({ ten: 'GVCN', p: P.coreTeacher }, { ten: 'GVBM', p: P.subjectTeacher }, { ten: 'GVCN thường', p: P.normalCoreTeacher });
    return ds;
  };

  check('QD-1 · mọi vai: mọi dòng Công việc (Của tôi + Tất cả) mở được panel, việc của tôi không bị chặn quyền', () => thu(() => {
    /* Seed thiếu vai nào thì thêm: BPXL từng chi nhánh + lead BPXL (toàn hệ thống), GĐCN, Lead TVV — rồi chốt lại người theo luật của phần Meeting (như migrate VAI-0). */
    let i = 0;
    const tao = (role: string, branches: string[]) => accounts.createAccount(P.admin, { email: `qd.${role}.${++i}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-qd-1234',
      fullName: `QD ${role} ${i}`, roles: [{ role, branches }] });
    for (const cn of all('SELECT code FROM branches ORDER BY id').map((r) => r.code as string)) { tao('scheduler', [cn]); tao('branch_director', [cn]); tao('lead_consultant', [cn]); }
    tao('scheduler', []);
    conn.prepare(`UPDATE meeting_phan SET nguoi_luat = NULL WHERE trang_thai = 'mo'`).run();
    xoaNho();
    gv.chotNguoiLuatMeeting();
    const lech: string[] = [];
    let soDong = 0;
    const tong = () => [...daMo.values()].reduce((a, b) => a + b, 0);
    const theoVai = new Map<string, number>();
    for (const { ten, p } of mau()) {
      const t0 = tong(); const l = soi(p); soDong++;
      const vai = ten.split('#')[0]; theoVai.set(vai, (theoVai.get(vai) ?? 0) + tong() - t0);
      for (const x of l) lech.push(`${ten}: ${x}`);
    }
    assert(soDong > 10, `ít người mẫu (${soDong})`);
    console.log(`    (${soDong} người · dòng mở panel theo nhóm: ${[...daMo].map(([k, n]) => `${k} ${n}`).join(', ')} · theo vai: ${[...theoVai].map(([k, n]) => `${k} ${n}`).join(', ')})`);
    /* Phép kiểm phải chạm việc của BPXL (Xếp lịch họp) — không thì không nhạy với lỗi 02/12. */
    assert((theoVai.get('scheduler') ?? 0) > 0 && (daMo.get('meeting_xep_lich') ?? 0) > 0, 'không dòng Xếp lịch họp nào của BPXL được soi');
    assert(!lech.length, `${lech.length} dòng lệch:\n  ${lech.slice(0, 30).join('\n  ')}`);
  }));

  check('QD-2 · BPXL CP giữ Xếp lịch họp (HV lớp CP): dòng của tôi → panel mở, Hoàn thành được; không đọc phần Kết quả meeting', () => thu(() => {
    const cp = one(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
    const bp = loadPrincipal(accounts.createAccount(P.admin, { email: `qd.bpxl.cp${accounts.EMAIL_SUFFIX}`, password: 'matkhau-qd-bpxl', fullName: 'QD BPXL CP',
      roles: [{ role: 'scheduler', branches: ['CP'] }] }).userId as number);
    /* Em lớp CP có lượt Mock + Phối hợp Meeting CX đã xác nhận → hai phần Meeting; Xếp lịch chốt cho BPXL CP. */
    const em = one(`SELECT e.student_id AS sid, a.id AS aid FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN assessment_attempts a ON a.student_id = e.student_id
        WHERE e.status = 'active' AND c.branch_id = ? AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, cp);
    assert(em, 'seed thiếu HV lớp CP có lượt');
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 1, 'done', '2026-11-20')`)
      .run(em.aid, em.sid).lastInsertRowid);
    conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, nguoi_luat, student_id) VALUES (?1, 'xep_lich', ?2, 'mo', '2026-11-20', ?3, ?4), (?1, 'ket_qua', ?2, 'mo', '2026-11-20', NULL, ?4)`)
      .run(x, cp, bp.userId, em.sid);
    xoaNho();
    const dong = ((myWork(bp, {}) as any).items as any[]).filter((i) => i.phoiHopId === x);
    assert(dong.length === 1 && dong[0].mine && dong[0].group === 'meeting_xep_lich', `dòng BPXL: ${JSON.stringify(dong.map((i) => [i.key, i.mine]))}`);
    const m = gv.xemMeeting(bp, x);
    assert(m.phan.length === 1 && m.phan[0].meeting.phan === 'xep_lich' && m.phan[0].meeting.coTheLam && m.phan[0].hoanThanh?.coThe, `panel: ${JSON.stringify(m.phan.map((k: any) => [k.meeting?.phan, k.meeting?.coTheLam]))}`);
    assert(m.boiCanh.ghiChu === null, 'BPXL không đọc ghi chú Ý thức của GVCN (N57)');
    assert(!soi(bp).length, soi(bp).join('\n'));
  }));

  check('QD-3 · Xếp lịch họp chưa có BPXL, TVV của HV đã hết vai (N74: = chưa có TVV) → MỘT người giữ (Head) ở cả Công việc lẫn panel; TVV cũ không giữ', () => thu(() => {
    const em = one(`SELECT s.id AS sid, s.consultant_user_id AS tvv, c.branch_id AS cn, a.id AS aid FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        JOIN classes c ON c.id = e.class_id JOIN assessment_attempts a ON a.student_id = s.id AND a.status != 'cancelled'
       WHERE s.consultant_user_id IS NOT NULL ORDER BY a.id LIMIT 1`);
    assert(em, 'seed thiếu HV có TVV + lượt');
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 1, 'done', '2026-11-20')`)
      .run(em.aid, em.sid).lastInsertRowid);
    const id = Number(conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, nguoi_luat, student_id) VALUES (?, 'xep_lich', ?, 'mo', '2026-11-20', NULL, ?)`)
      .run(x, em.cn, em.sid).lastInsertRowid);
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'consultant')`).run(em.tvv);
    xoaNho();
    const head = gv.ql(em.cn)[0] as number;
    assert(head && head !== em.tvv, `cần Head chi nhánh ${em.cn}`);
    const giu = (uid: number) => { xoaNho(); return (dsViec(loadPrincipal(uid), 'toi') ?? []).some((i) => i.key === `meeting_xep_lich:${id}` && i.mine); };
    xoaNho();
    const k = gv.xemGiaoViec(loadPrincipal(head), 'meeting', id);
    assert(k.phuTrach.map((n: any) => n.id).join() === String(head), `panel Phụ trách ${JSON.stringify(k.phuTrach)} ≠ Head ${head}`);
    assert(giu(head), 'Công việc của Head không có Xếp lịch họp (việc không ai giữ)');
    assert(!giu(em.tvv), 'TVV đã hết vai vẫn giữ việc');
  }));

  /* ---- PTA 02/12 (rà luật #2470): mục 2 · 3 · 4 ---- */
  const cnId = (code: string) => one(`SELECT id FROM branches WHERE code = ?`, code).id as number;
  let soTk = 0;
  const taiKhoan = (role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `qd2.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`,
    password: 'matkhau-qd2-1234', fullName: `QD2 ${role} ${soTk}`, roles: [{ role, branches: [cn] }] }).userId as number);
  /** Một Meeting (hai phần) của HV đang học lớp ở chi nhánh `cn` — trả id phần Xếp lịch, Kết quả + id phối hợp. */
  const taoMeeting = (cn: number, o: { cnPhan?: number; luatXep?: number | null; luatKq?: number | null } = {}) => {
    const em = one(`SELECT e.student_id AS sid, a.id AS aid FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN assessment_attempts a ON a.student_id = e.student_id
        WHERE e.status = 'active' AND c.branch_id = ? AND a.status != 'cancelled'
          AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions y WHERE y.attempt_id = a.id AND y.kind = 'cx_meeting_student') ORDER BY a.id LIMIT 1`, cn);
    assert(em, `seed thiếu HV chi nhánh ${cn} có lượt`);
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 1, 'done', '2026-11-20')`)
      .run(em.aid, em.sid).lastInsertRowid);
    const them = conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, nguoi_luat, student_id) VALUES (?, ?, ?, 'mo', '2026-11-20', ?, ?)`);
    const xep = Number(them.run(x, 'xep_lich', o.cnPhan ?? cn, o.luatXep ?? null, em.sid).lastInsertRowid);
    const kq = Number(them.run(x, 'ket_qua', o.cnPhan ?? cn, o.luatKq ?? null, em.sid).lastInsertRowid);
    xoaNho();
    return { x, xep, kq, sid: em.sid as number };
  };
  const cuaToi = (p: any, key: string) => { xoaNho(); return (dsViec(p, 'toi') ?? []).some((i) => i.key === key && i.mine); };

  check('QD-4 · Xếp lịch họp giao tay cho BPXL khác: N287 người đó chuyển chi nhánh → giữ việc; hết mọi vai → giao tay hết hiệu lực (có lịch sử), việc về người theo luật; người cũ không còn dòng', () => thu(() => {
    const cp = cnId('CP');
    const a = taiKhoan('scheduler', 'CP'); const b = taiKhoan('scheduler', 'CP');
    const m = taoMeeting(cp, { luatXep: a.userId });
    gv.doiPhuTrach(loadPrincipal(gv.ql(cp)[0]), 'meeting', m.xep, { userId: b.userId, phuTrachCu: null });
    const key = `meeting_xep_lich:${m.xep}`;
    assert(cuaToi(b, key) && !cuaToi(a, key), 'sau giao tay: dòng ở người được giao');
    accounts.setRoles(P.admin, b.userId, [{ role: 'scheduler', branches: ['MB'] }]);
    xoaNho();
    assert(cuaToi(loadPrincipal(b.userId), key) && !cuaToi(a, key), 'N287: chuyển sang MB → vẫn giữ việc');
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(b.userId);
    gv.donGiaoHetHieuLuc({ userId: b.userId }, P.admin.userId);
    xoaNho();
    const sau = loadPrincipal(b.userId);
    assert(!cuaToi(sau, key), 'người hết mọi vai vẫn còn dòng (Công việc hiện mà panel 403)');
    assert(cuaToi(a, key), 'việc không về người theo luật');
    xoaNho();
    const k = gv.xemGiaoViec(a, 'meeting', m.xep);
    assert(!k.duocGiao && k.phuTrach.map((n: any) => n.id).join() === String(a.userId), `panel: ${JSON.stringify(k.phuTrach)}`);
    assert(k.lichSu.some((l: any) => l.truong === 'phu_trach' && l.cu === String(b.userId) && l.moi == null), 'thiếu lịch sử bỏ giao');
    assert(!soi(sau).length && !soi(a).length, [...soi(sau), ...soi(a)].join('\n'));
  }));

  check('QD-5 · migrate prVaiMoi chốt bù `nguoi_luat` MỘT lần (N74 "không nhảy người"): lần sau phần mới chưa chốt giữ nguyên', () => thu(() => {
    const cp = cnId('CP');
    taiKhoan('scheduler', 'CP');
    const m1 = taoMeeting(cp);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(vaiMoi.KHOA_CHOT_MEETING);
    vaiMoi.migratePrVaiMoi(conn, []);
    xoaNho();
    const luat = (id: number) => one('SELECT nguoi_luat AS u FROM meeting_phan WHERE id = ?', id).u;
    assert(luat(m1.xep) != null, 'lần đầu phải chốt bù phần cũ');
    assert(one('SELECT 1 AS c FROM demo_config WHERE key = ?', vaiMoi.KHOA_CHOT_MEETING), 'thiếu khoá đã chạy');
    const m2 = taoMeeting(cp);
    const ap: string[] = [];
    vaiMoi.migratePrVaiMoi(conn, ap);
    assert(luat(m2.xep) == null && luat(m2.kq) == null, `deploy sau vẫn chốt lại (${luat(m2.xep)}) — việc nhảy người`);
    assert(!ap.some((x) => /phần Meeting/.test(x)), ap.join(' | '));
  }));

  check('QD-6 · HV đổi chi nhánh (MB → CP): luật + người lùi của phần Meeting theo MỘT chi nhánh — CN hiện tại của HV — ở Công việc, panel và Tuyến cùng một người', () => thu(() => {
    const cp = cnId('CP'); const mb = cnId('MB');
    const gdMb = taiKhoan('branch_director', 'MB'); const gdCp = taiKhoan('branch_director', 'CP');
    const m = taoMeeting(mb, { luatKq: gdMb.userId });
    const key = `meeting_ket_qua:${m.kq}`;
    assert(cuaToi(gdMb, key), 'trước khi đổi CN: Kết quả meeting ở GĐCN MB');
    const lopCp = one(`SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id LIMIT 1`, cp).id;
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(lopCp, m.sid);
    gv.sauDoiChiNhanhEm([m.sid], null);
    xoaNho();
    const k = gv.xemGiaoViec(P.admin, 'meeting', m.kq);
    assert(k.phuTrach.map((n: any) => n.id).join() === String(gdCp.userId), `panel giữ ${JSON.stringify(k.phuTrach)} — phải GĐCN CP ${gdCp.userId}`);
    assert(cuaToi(gdCp, key) && !cuaToi(gdMb, key), `Công việc khác panel (CP ${cuaToi(gdCp, key)} · MB ${cuaToi(gdMb, key)})`);
    xoaNho();
    const b = tuyen.tuyenCuaViec(gdCp, 'phoi_hop', m.x)?.buoc?.find((y: any) => y.khoa?.endsWith(':ket_qua'));
    assert(b?.laToi, `Tuyến: bước Kết quả meeting không ở GĐCN CP (${JSON.stringify(b && { nguoi: b.nguoi, laToi: b.laToi })})`);
  }));

  check('QD-7 · N118 lead BPXL: "Tất cả" = Xếp lịch họp của mọi BPXL (không Kết quả meeting, không nhóm khác); mở là làm, có SĐT PH, lịch sử ghi lead; BPXL chi nhánh không có "Tất cả"', () => thu(() => {
    const cp = cnId('CP');
    const bp = taiKhoan('scheduler', 'CP');
    const lead = loadPrincipal(accounts.createAccount(P.admin, { email: `qd2.lead.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-qd2-lead',
      fullName: 'QD2 lead BPXL', roles: [{ role: 'scheduler', branches: [] }] }).userId as number);
    const m = taoMeeting(cp, { luatXep: bp.userId });
    assert(navOf(lead).workLeadBpxl && !navOf(bp).workLeadBpxl, 'cờ nav workLeadBpxl');
    assert(dsViec(bp, 'tat-ca') === null, 'BPXL chi nhánh không có "Tất cả"');
    xoaNho();
    const tc = dsViec(lead, 'tat-ca')!;
    const dong = tc.filter((i) => i.phoiHopId === m.x);
    assert(dong.length === 1 && dong[0].key === `meeting_xep_lich:${m.xep}` && !dong[0].mine && dong[0].ownerId === bp.userId, `dòng lead: ${JSON.stringify(dong.map((i) => [i.key, i.mine, i.ownerId]))}`);
    const doi = new Set((conn.prepare("SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.status = 'active'").all() as any[]).map((r) => r.u));
    assert(tc.every((i) => i.mine || doi.has(i.ownerId) || ['meeting_xep_lich', 'nhan_tin'].includes(i.group)), `việc ngoài đội: ${[...new Set(tc.map((i) => i.group))].join(', ')}`);
    xoaNho();
    const pm = gv.xemMeeting(lead, m.x);
    const k = pm.phan[0];
    assert(pm.phan.length === 1 && k.meeting.phan === 'xep_lich' && k.meeting.coTheLam && k.hoanThanh?.coThe && k.coTheDoiNguoi, `panel lead: ${JSON.stringify(pm.phan.map((x: any) => [x.meeting?.phan, x.meeting?.coTheLam, x.coTheDoiNguoi]))}`);
    assert(pm.boiCanh.ghiChu === null && pm.boiCanh.phuHuynh !== null, `bối cảnh: ghi chú ${pm.boiCanh.ghiChu} · PH ${JSON.stringify(pm.boiCanh.phuHuynh)}`);
    let ma = 0; try { gv.xemGiaoViec(lead, 'meeting', m.kq); } catch (e: any) { ma = e?.status; }
    assert(ma === 403, `lead đọc được Kết quả meeting (${ma}) — N57`);
    xoaNho();
    gv.xongPhanMeeting(lead, m.xep, { ngayGio: null, ketQua: null });
    assert(one('SELECT xong_boi AS u FROM meeting_phan WHERE id = ?', m.xep).u === lead.userId, 'lịch sử phải ghi người làm thật (lead)');
    assert(!soi(lead).length, soi(lead).join(' | '));
  }));
}
