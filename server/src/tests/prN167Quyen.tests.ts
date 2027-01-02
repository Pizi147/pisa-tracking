/**
 * PHÉP KIỂM N167 PR ① (PTA chốt 08/12, ban-giao-tuyen-viec 7.2 / 7.4): MỘT khung quyền cho mọi việc của tuyến —
 * người giao · người giữ việc chính · Head / Quản trị / CX / GĐCN (+ người phụ trách trên việc của mình) sửa mô tả, hạn, phụ trách, theo dõi, Khẩn; vai khác 403.
 * Việc lưu sẵn (`giaoViec.quyenTuyen`) và việc vận hành / việc chính (`mgmttasks`). Mọi ca chạy trong giao dịch cuộn lại.
 */
export async function runPrN167QuyenTests(t: any) {
  const { check, assert, conn, P } = t;
  const gv: any = await import('../worklist/giaoViec.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN167 PR ① · khung quyền tuyến (người giao · người giữ việc chính · QL · người phụ trách)');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const nguoi = (uid: number) => { xoaNho(); return loadPrincipal(uid); };
  const khoi = (uid: number, loai: string, id: number) => { xoaNho(); return gv.xemGiaoViec(nguoi(uid), loai, id); };
  /** GV thường (chỉ vai teacher) còn hoạt động ở chi nhánh — không là QL, không vai khác. */
  const gvThuong = (cn: number, tru: number[]) => all(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users us ON us.id = ur.user_id
      WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND us.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM user_roles u2 JOIN roles r2 ON r2.id = u2.role_id WHERE u2.user_id = ur.user_id AND u2.status = 'active' AND r2.key != 'teacher')
      ORDER BY ur.user_id`, cn).map((r) => r.u as number).filter((u) => !tru.includes(u));

  check('N167-1 · người giữ việc chính Chuyển lớp (GV thường) sửa mô tả · Khẩn · đổi người trên việc con của tuyến; GV khác 403', () => thu(() => {
    const r = get(`SELECT v.id, t.id AS tid FROM viec_bao_ph v
        JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = v.lenh_chuyen_id AND t.progress NOT IN ('done', 'stopped')
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần Trao đổi với PH của Chuyển lớp đang mở, việc chính còn mở');
    const g0 = gv.xemGiaoViec(P.admin, 'bao_ph', r.id);
    const ds = gvThuong(g0.branchId, [...g0.phuTrach.map((x: any) => x.id), ...g0.theoDoi.filter((x: any) => x.nguon !== 'viec_chinh').map((x: any) => x.id)]);
    assert(ds.length >= 2, `seed: cần 2 GV thường ở chi nhánh ${g0.branchId}`);
    const [gc, ngoai] = ds;
    conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(gc, r.tid);
    const k = khoi(gc, 'bao_ph', r.id);
    assert(k.coTheSuaMoTa && k.coTheKhan && k.coTheDoiNguoi && k.coTheSuaTheoDoi && k.coTheSuaHan, `cờ người giữ việc chính: ${JSON.stringify([k.coTheSuaMoTa, k.coTheKhan, k.coTheDoiNguoi, k.coTheSuaTheoDoi, k.coTheSuaHan])}`);
    gv.suaMoTa(nguoi(gc), 'bao_ph', r.id, { moTa: 'Nhắc PH lịch lớp mới', moTaCu: k.moTa?.noiDung ?? null });
    gv.datKhan(nguoi(gc), 'bao_ph', r.id, { khan: true, khanCu: false });
    const sau = gv.xemGiaoViec(P.admin, 'bao_ph', r.id);
    assert(sau.moTa?.noiDung === 'Nhắc PH lịch lớp mới' && sau.khan, `đã ghi: ${JSON.stringify([sau.moTa, sau.khan])}`);
    assert(sau.lichSu.some((l: any) => l.truong === 'mo_ta') && sau.lichSu.some((l: any) => l.truong === 'khan'), 'lịch sử mô tả + Khẩn');
    /* N637 (Đợt 96) thay "việc chính đã dừng thì hết quyền": người phụ trách việc chính sửa được ở mọi tiến độ. */
    conn.prepare(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`).run(r.tid);
    assert(khoi(gc, 'bao_ph', r.id).coTheSuaMoTa, 'việc chính đã dừng: người phụ trách việc chính vẫn sửa được');
    conn.prepare(`UPDATE tasks SET progress = 'doing' WHERE id = ?`).run(r.tid);
    const kn = khoi(ngoai, 'bao_ph', r.id);
    assert(!kn.coTheSuaMoTa && !kn.coTheKhan && !kn.coTheDoiNguoi, `GV khác: ${JSON.stringify([kn.coTheSuaMoTa, kn.coTheKhan, kn.coTheDoiNguoi])}`);
    assert(ma(() => gv.suaMoTa(nguoi(ngoai), 'bao_ph', r.id, { moTa: 'x', moTaCu: 'Nhắc PH lịch lớp mới' })) === 403, 'GV khác sửa mô tả: 403');
    assert(ma(() => gv.datKhan(nguoi(ngoai), 'bao_ph', r.id, { khan: false, khanCu: true })) === 403, 'GV khác tắt Khẩn: 403');
  }));

  check('N167-2 · người phụ trách theo luật (TVV) bật Khẩn việc của mình; Hoàn tác = tắt lại', () => thu(() => {
    const r = get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL
      AND s.consultant_user_id IS NOT NULL AND v.phoi_hop_id IS NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần Trao đổi với PH đang mở, em có TVV');
    const tvv = gv.xemGiaoViec(P.admin, 'bao_ph', r.id).phuTrach[0].id;
    assert(khoi(tvv, 'bao_ph', r.id).coTheKhan, 'TVV thấy nút Khẩn');
    assert(gv.datKhan(nguoi(tvv), 'bao_ph', r.id, { khan: true, khanCu: false }).khan === true, 'TVV bật Khẩn');
    assert(gv.datKhan(nguoi(tvv), 'bao_ph', r.id, { khan: false, khanCu: true }).khan === false, 'Hoàn tác (tắt lại)');
  }));

  check('N167-3 · việc của lượt SOS: GVCN (giữ việc chính) sửa mô tả + Khẩn phần Meeting; việc máy sinh: BPXL theo luật sửa hạn thẳng (PTA 08/12, thay N119 ②)', () => thu(() => {
    const r = get(`SELECT mp.id, x.student_id AS sid FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id
      WHERE mp.phan = 'xep_lich' AND mp.trang_thai = 'mo' AND x.attempt_id IS NOT NULL ORDER BY mp.id LIMIT 1`);
    assert(r, 'seed: cần phần Xếp lịch họp đang mở của lượt SOS');
    const gvcn = get(`SELECT ta.user_id AS u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
      WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`, r.sid)?.u;
    assert(gvcn, 'seed: em cần GVCN');
    const k = khoi(gvcn, 'meeting', r.id);
    assert(k.coTheSuaMoTa && k.coTheKhan && k.coTheDoiNguoi && k.coTheSuaHan && !k.deNghiHan, `GVCN: ${JSON.stringify([k.coTheSuaMoTa, k.coTheKhan, k.coTheDoiNguoi, k.coTheSuaHan, k.deNghiHan])}`);
    const bpxl = gv.xemGiaoViec(P.admin, 'meeting', r.id).macDinh[0]?.id;
    if (bpxl) {
      const b = khoi(bpxl, 'meeting', r.id);
      assert(b.coTheKhan && b.coTheSuaHan && !b.deNghiHan, `BPXL: Khẩn ${b.coTheKhan} · sửa hạn ${b.coTheSuaHan} · đề nghị ${b.deNghiHan}`);
    }
  }));

  check('N167-4 · việc vận hành: người phụ trách sửa tên / mô tả + Khẩn; người giao sửa tên + đổi người; trường quản lý 403; người ngoài 403', () => thu(() => {
    const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const [ng, pt, ngoai] = gvThuong(MB, []);
    assert(ngoai, 'seed: cần 3 GV thường ở MB');
    const id = mgmt.createMgmtTask(P.mbManager, { title: 'N167 việc thử', branchId: MB, assigneeUserId: pt }).id as number;
    conn.prepare('UPDATE tasks SET created_by = ? WHERE id = ?').run(ng, id);
    xoaNho();
    const vPt = mgmt.mgmtTaskDetail(nguoi(pt), id).viewer;
    assert(vPt.canSuaTen && !vPt.canKhan && !vPt.canEdit, `cờ người phụ trách: ${JSON.stringify(vPt)}`);   // N273 c15: Khẩn việc tay chỉ người giao / quản lý
    mgmt.editMgmtTask(nguoi(pt), id, { title: 'N167 đổi tên (PT)', note: 'mô tả của PT' });
    assert(ma(() => mgmt.editMgmtTask(nguoi(pt), id, { taskType: 'in_period' })) === 403, 'PT đổi loại: 403');
    assert(ma(() => mgmt.datKhanVh(nguoi(pt), id, true, false)) === 403, 'N273 c15: người phụ trách bật Khẩn: 403');
    mgmt.datKhanVh(nguoi(ng), id, true, false);
    const vNg = mgmt.mgmtTaskDetail(nguoi(ng), id).viewer;
    assert(vNg.canSuaTen && vNg.canDoiNguoi && vNg.canKhan, `cờ người giao: ${JSON.stringify(vNg)}`);
    mgmt.editMgmtTask(nguoi(ng), id, { title: 'N167 đổi tên (NG)', assigneeUserId: ngoai });
    assert(ma(() => mgmt.editMgmtTask(nguoi(ng), id, { taskType: 'in_period' })) === 200, 'N226: người giao sửa như quản lý (taskType bỏ qua)');
    const t1 = get('SELECT title, note, assignee_user_id AS a FROM tasks WHERE id = ?', id);
    assert(t1.title === 'N167 đổi tên (NG)' && t1.note === 'mô tả của PT' && t1.a === ngoai, `đã ghi: ${JSON.stringify(t1)}`);
    assert(mgmt.mgmtTaskDetail(P.mbManager, id).khan === true, 'Khẩn PT bật đã lưu');
    /* Người phụ trách cũ (đã chuyển đi) — không còn quyền sửa tên. */
    assert(ma(() => mgmt.editMgmtTask(nguoi(pt), id, { title: 'x' })) === 403, 'người phụ trách cũ sửa tên: 403');
    const khac = gvThuong(MB, [ng, pt, ngoai])[0];
    if (khac) assert(ma(() => mgmt.datKhanVh(nguoi(khac), id, false, true)) === 403, 'người ngoài tắt Khẩn: 403');
  }));
  check('N167-5 · rà #2792 P2: GĐCN (quyền tuyến) không đọc được em → mô tả / Khẩn / đổi người / theo dõi / Hoàn tác 403 TRƯỚC khi ghi, không dòng ghi', () => thu(() => {
    const ds = all(`SELECT v.id FROM viec_bao_ph v WHERE v.trang_thai = 'mo' ORDER BY v.id LIMIT 20`);
    let hit: { id: number; u: number; cn: number } | null = null;
    for (const r of ds) {
      const g0 = gv.xemGiaoViec(P.admin, 'bao_ph', r.id);
      for (const u of gvThuong(g0.branchId, [...g0.phuTrach.map((x: any) => x.id), ...g0.theoDoi.map((x: any) => x.id)])) {
        if (ma(() => khoi(u, 'bao_ph', r.id)) === 403) { hit = { id: r.id, u, cn: g0.branchId }; break; }
      }
      if (hit) break;
    }
    assert(hit, 'seed: cần GV thường không đọc được một Trao đổi với PH đang mở');
    const { id, u, cn } = hit!;
    /* GĐCN của chi nhánh việc (`quanKhanCn` → `quyenTuyen`), không quyền xem em: grant tổng hợp không quyền. */
    const gd = () => { const p = nguoi(u); p.grants.push({ id: -1, roleKey: 'branch_director', roleName: 'GĐCN', branchId: cn, branchName: null, permissions: new Set() }); return p; };
    const dem = () => ['viec_mo_ta', 'viec_khan', 'viec_theo_doi', 'viec_giao_lan']
      .map((b) => get(`SELECT count(*) AS n FROM ${b} WHERE loai = 'bao_ph' AND ref_id = ?`, id).n as number).join(',');
    const truoc = dem();
    const k = gv.xemGiaoViec(P.admin, 'bao_ph', id);
    const khac = gvThuong(cn, [u])[0];
    const goi: [string, () => unknown][] = [
      ['mô tả', () => gv.suaMoTa(gd(), 'bao_ph', id, { moTa: 'x', moTaCu: k.moTa?.noiDung ?? null })],
      ['Khẩn', () => gv.datKhan(gd(), 'bao_ph', id, { khan: !k.khan, khanCu: !!k.khan })],
      ['đổi người', () => gv.doiPhuTrach(gd(), 'bao_ph', id, { userId: khac, phuTrachCu: k.phuTrach[0]?.id ?? null })],
      ['thêm theo dõi', () => gv.themTheoDoi(gd(), 'bao_ph', id, { userIds: [khac] })],
      ['Hoàn tác', () => gv.hoanTacGiao(gd(), 'bao_ph', id)],
    ];
    for (const [ten, f] of goi) assert(ma(f) === 403, `${ten}: ${ma(f)}`);
    if (k.theoDoi[0]) assert(ma(() => gv.boTheoDoi(gd(), 'bao_ph', id, k.theoDoi[0].id)) === 403, 'bỏ theo dõi người khác: 403');
    assert(dem() === truoc, `không dòng ghi: ${truoc} → ${dem()}`);
  }));

  check('N167-6 → N226 (mục 8): người giao = người TẠO, cố định — A tạo, giao B, B chuyển C: A vẫn là người giao; B (người chuyển) đổi người được, không đổi hạn', () => thu(() => {
    const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const [a, b, c, d] = gvThuong(MB, []);
    assert(d, 'seed: cần 4 GV thường ở MB');
    const id = mgmt.createMgmtTask(P.mbManager, { title: 'N167 chuyển tiếp', branchId: MB, assigneeUserId: b }).id as number;
    conn.prepare('UPDATE tasks SET created_by = ? WHERE id = ?').run(a, id);
    xoaNho();
    assert(mgmt.mgmtTaskDetail(nguoi(a), id).viewer.canDoiNguoi, 'trước chuyển: A (người tạo, chưa đổi lần nào) là người giao');
    mgmt.editMgmtTask(nguoi(b), id, { assigneeUserId: c });   // B chuyển việc cho C (N119 ①)
    const vA = mgmt.mgmtTaskDetail(nguoi(a), id).viewer;
    assert(vA.canDoiNguoi && vA.canKhan && vA.canSuaHan, `cờ A (người giao cố định): ${JSON.stringify([vA.canDoiNguoi, vA.canKhan, vA.canSuaHan])}`);
    const vB = mgmt.mgmtTaskDetail(nguoi(b), id).viewer;
    assert(!vB.canSuaHan, `cờ B (người chuyển): ${JSON.stringify(vB)}`);
    assert(ma(() => mgmt.editMgmtTask(nguoi(b), id, { due: '2026-12-30' })) === 403, 'B (người chuyển) đổi hạn: 403');
    mgmt.editMgmtTask(nguoi(b), id, { assigneeUserId: d });
    assert(get('SELECT assignee_user_id AS u FROM tasks WHERE id = ?', id).u === d, 'B (người chuyển) đổi người được');
    mgmt.editMgmtTask(nguoi(a), id, { assigneeUserId: c });
    assert(get('SELECT assignee_user_id AS u FROM tasks WHERE id = ?', id).u === c, 'A (người giao) đổi người được');
    assert(ma(() => mgmt.datKhanVh(nguoi(a), id, true, false)) === 200, 'A bật Khẩn: 200');
  }));

  check('N167-7 · rà #2792 P3 → N273 c15: việc Vận hành đã DỪNG (dữ liệu cũ) — người giao sửa hạn được; quản lý Vận hành vẫn sửa được (đã xong: sửa được — chủ SP 09/12 chiều)', () => thu(() => {
    const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const [a, b] = gvThuong(MB, []);
    const id = mgmt.createMgmtTask(P.mbManager, { title: 'N167 đã khép', branchId: MB, assigneeUserId: b }).id as number;
    conn.prepare(`UPDATE tasks SET created_by = ?, progress = 'done' WHERE id = ?`).run(a, id);
    xoaNho();
    assert(ma(() => mgmt.editMgmtTask(nguoi(a), id, { due: '2026-12-30' })) === 200, 'người giao sửa hạn việc đã xong: 200');
    conn.prepare(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`).run(id);
    xoaNho();
    assert(ma(() => mgmt.editMgmtTask(nguoi(a), id, { due: '2026-12-31' })) === 200, 'N273 c15: người giao sửa hạn việc đã dừng (dữ liệu cũ): 200');
    assert(ma(() => mgmt.editMgmtTask(P.mbManager, id, { due: '2026-12-31' })) === 200, 'quản lý Vận hành sửa hạn việc đã khép: 200');
  }));
}
