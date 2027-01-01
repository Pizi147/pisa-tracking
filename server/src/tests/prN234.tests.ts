/**
 * PHÉP KIỂM N234 PR-C (chủ SP 16/12, mockup v40-b) — Admin THEO DÕI Báo cáo PH ở Công việc: một dòng = (chi nhánh, tên báo cáo, hạn) gom cả đợt;
 * hạn sửa riêng → dòng riêng; "đủ" cùng luật tab Báo cáo; lớp không cần / không em → không vào dòng; không tính quá hạn, không vào sổ nghĩa vụ.
 */
export async function runPrN234Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const td: any = await import('../classes/theoDoiBcPh.ts');
  const bcDomain: any = await import('../../../shared/domain/baoCaoPh.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const tdv: any = await import('../worklist/theoDoiViec.ts');
  const vch: any = await import('../phanTich/viecCoHan.ts');
  const mwDaXong: any = await import('../phanTich/viecDaXong.ts');
  const tq: any = await import('../../../shared/domain/tongQuan.ts');
  const cfg: any = await import('../demoConfig.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  console.log('\nN234 PR-C — Admin theo dõi Báo cáo PH (dòng gom đợt)');
  /* Ngày thử 25/12: đợt tháng 12 đang mở (20 → 30), lớp liên tục KET / PET có đợt tháng từ 12/2026 (`MOC_BC_THANG_LIEN_TUC`). ROLLBACK trả lại. */
  const NGAY = '2026-12-25';
  const thu = <T>(fn: () => T, ngay = NGAY): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { cfg.setConfig('demo_date', ngay); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho(); return fn(); }
    finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  };
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const admin = loadPrincipal((conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.branch_id = ?
    ORDER BY ur.user_id LIMIT 1`).get(MB) as any).id);
  const dong = (ngay = NGAY) => (td.dongTheoDoiBcPh([MB], ngay) as any[]);
  const coLop = (r: any, id: number) => r?.lop.find((l: any) => l.id === id);
  /** Mọi em × mọi phần của lớp ở đợt → đủ (ghi thẳng bản ghi — phép kiểm luật gom, không kiểm ô nhập). */
  const duHet = (lop: number, dot: string, luc = `${NGAY}T03:00:00.000Z`) => {
    const tr = bc.trangBaoCaoPh(P.admin, lop, dot);
    const ghi = conn.prepare(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, du, sua_luc) VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT (dot, student_id, phan) DO UPDATE SET du = 1, sua_luc = excluded.sua_luc`);
    for (const e of tr.em) for (const ph of tr.phan) ghi.run(lop, dot, e.id, ph.khoa, luc);
    xoaNho();
    return tr.em.length as number;
  };
  const FT101 = classId('MB FT 101'), FT102 = classId('MB FT 102'), FOU12 = classId('MB FOU 12');
  const thang12 = (ds: any[]) => ds.find((r) => r.ten === 'Báo cáo tháng · Tháng 12' && !r.hanRieng);

  check('N551-TD · Đang theo dõi: dòng đợt Báo cáo PH cùng chữ với Công việc (thiếu, đủ hết); người không mở được panel đợt không nhận mã lớp', () => thu(() => {
    const t0 = thang12(dong()), k = t0.key, n = t0.lop.length;
    const gv = conn.prepare(`SELECT user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' ORDER BY user_id LIMIT 1`).get() as any;
    tdv.themTheoDoiKhoa(admin, 'bc_ph_dot', k, { userIds: [gv.id, P.mbManager.userId] });
    const cua = (p: any) => { xoaNho(); const g = (tdv.nhomTheoDoiViec(p) as any[]).find((x) => x.loai === 'bc_ph_dot'); return { mo: g?.mo.find((x: any) => x.khoa === k), xong: g?.vuaXong.find((x: any) => x.khoa === k) }; };
    const ql = cua(P.mbManager).mo, ng = cua(loadPrincipal(gv.id)).mo, cv = td.truongDongBc(t0);
    assert(ql?.tieuDe === 'Báo cáo tháng 12' && ql.dotBc.statusLabel === `Thiếu ${t0.thieu}/${n} lớp` && ql.dotBc.statusLabel === cv.statusLabel && ql.dotBc.studentName === cv.studentName && ql.dotBc.contextLabel === cv.contextLabel, 'Head: ' + JSON.stringify(ql));
    assert(ng?.dotBc.statusLabel === cv.statusLabel && ng.dotBc.contextLabel === null, 'GV theo dõi: ' + JSON.stringify(ng));
    for (const l of t0.lop) duHet(l.id, 'thang:2026-12');
    const x = cua(P.mbManager);
    assert(!x.mo && x.xong?.dotBc.statusLabel === `Đủ ${n}/${n} lớp` && x.xong.dotBc.contextLabel === null, 'đủ hết: ' + JSON.stringify(x));
  }));

  check('N234-C1 dongAdminGomDot · đợt tháng 12: lớp FT chung MỘT dòng (hạn 30/12, "thiếu" = số lớp chưa đủ); lớp liên tục KET / PET ("Checkpoint") dòng riêng — tên khác thì dòng khác', () => thu(() => {
    conn.prepare('UPDATE classes SET moc_lap = 1 WHERE id = ?').run(FOU12);   // lớp liên tục → "Báo cáo Checkpoint"
    xoaNho();
    let ds = dong();
    const ft = thang12(ds), cp = ds.find((r) => r.ten === 'Báo cáo Checkpoint · Tháng 12');
    assert(ft && ft.han === '2026-12-30' && ft.chiNhanh === MB && coLop(ft, FT101) && coLop(ft, FT102), 'dòng tháng FT: ' + JSON.stringify(ft));
    assert(cp && coLop(cp, FOU12) && !coLop(ft, FOU12), 'Checkpoint dòng riêng: ' + JSON.stringify(cp));
    assert(ft.thieu === ft.lop.filter((l: any) => !l.du).length && ft.xong === null && ft.key.startsWith(`bc-dot:${MB}:2026-12-30:`), 'thiếu / khoá');
    assert(ft.lop.findIndex((l: any) => l.du) === -1 || ft.lop.findIndex((l: any) => l.du) >= ft.thieu, 'lớp thiếu đứng trước');
    const truoc = ft.thieu;
    assert(duHet(FT101, 'thang:2026-12') > 0, 'MB FT 101 có em');
    ds = dong();
    assert(coLop(thang12(ds), FT101).du && thang12(ds).thieu === truoc - 1 && thang12(ds).key === ft.key, 'đủ một lớp → thiếu − 1, khoá giữ: ' + JSON.stringify(thang12(ds)));
    for (const l of thang12(ds).lop) duHet(l.id, 'thang:2026-12');
    const xong = thang12(dong());
    assert(xong.thieu === 0 && xong.xong === NGAY, 'đủ hết → tự xong ngày lớp cuối đủ: ' + JSON.stringify(xong));
  }));

  check('N234-C1 hanRiengTachDong · đợt QL thêm cho 2 lớp, sửa hạn lớp B → hai dòng; lớp B chỉ ở dòng hanRieng', () => thu(() => {
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [FT101, FT102], ten: 'Đợt N234', mo: '2026-12-21', han: '2026-12-27' });
    let ds = dong().filter((x) => x.ten === 'Đợt N234');
    assert(ds.length === 1 && !ds[0].hanRieng && ds[0].han === '2026-12-27' && coLop(ds[0], FT101) && coLop(ds[0], FT102), 'một dòng chung: ' + JSON.stringify(ds));
    const idB = r.dotIds[r.ma.findIndex((m: any) => m.classId === FT102)];
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: idB, ten: 'Đợt N234', mo: '2026-12-21', han: '2026-12-29' });
    xoaNho();
    ds = dong().filter((x) => x.ten === 'Đợt N234');
    const chung = ds.find((x) => !x.hanRieng), rieng = ds.find((x) => x.hanRieng);
    assert(ds.length === 2 && chung?.han === '2026-12-27' && rieng?.han === '2026-12-29' && chung.key !== rieng.key, 'hai dòng: ' + JSON.stringify(ds));
    assert(coLop(chung, FT101) && !coLop(chung, FT102) && coLop(rieng, FT102) && !coLop(rieng, FT101), 'lớp B chỉ ở dòng hạn riêng');
  }));

  check('N234-C1 lopThuongGomTuan · lớp thường: đợt cùng tuần, hạn khác nhau → MỘT dòng, hạn = ngày muộn nhất (không hanRieng)', () => thu(() => {
    const bcd: any = bcDomain;
    const thuong = (conn.prepare(`SELECT id, code, programme_code, kind, is_fast_track, moc_lap FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id`).all(MB) as any[])
      .filter((c) => bcd.kieuLopBc(c) === 'thuong' && bcd.boPhanBc(c.programme_code ?? c.kind) && (conn.prepare(`SELECT 1 FROM enrollments WHERE class_id = ? AND status = 'active' AND ended_at IS NULL`).get(c.id))).slice(0, 2);
    assert(thuong.length === 2, 'seed có 2 lớp thường có em + mẫu báo cáo');
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: thuong.map((c) => c.id), ten: 'Đợt thường N234', mo: '2026-12-21', han: '2026-12-27' });
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: r.dotIds[1], ten: 'Đợt thường N234', mo: '2026-12-21', han: '2026-12-29' });
    const ds = dong().filter((x) => x.ten === 'Đợt thường N234');
    assert(ds.length === 1 && !ds[0].hanRieng && ds[0].han === '2026-12-29' && ds[0].lop.length === 2, 'một dòng, hạn muộn nhất: ' + JSON.stringify(ds));
  }));

  check('N234-C1 dongAdminBoLopKhongCan · lớp chọn "Không báo cáo đợt này" / không còn em trong đợt → không có trong dòng', () => thu(() => {
    assert(coLop(thang12(dong()), FT102), 'trước: có MB FT 102');
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [FT102], ma: 'thang:2026-12' });
    xoaNho();
    assert(!coLop(thang12(dong()), FT102), 'bỏ đợt → không có');
    conn.prepare(`UPDATE enrollments SET status = 'withdrawn' WHERE class_id = ?`).run(FT101);
    xoaNho();
    assert(!coLop(thang12(dong()), FT101), 'không còn em → không có');
  }));

  check('N234-C1 dongAdminMoLaiKhiThemEm · lớp đủ → thêm em vào lớp → dòng thiếu lại lớp đó', () => thu(() => {
    duHet(FT101, 'thang:2026-12');
    assert(coLop(thang12(dong()), FT101)?.du, 'đủ');
    const em = conn.prepare(`SELECT e.student_id AS s FROM enrollments e WHERE e.class_id != ? AND e.status = 'active' AND e.ended_at IS NULL ORDER BY e.id LIMIT 1`).get(FT101) as any;
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', '2026-12-01', '2026-12-01')`).run(em.s, FT101);
    xoaNho();
    assert(coLop(thang12(dong()), FT101)?.du === false, 'thêm em → thiếu lại: ' + JSON.stringify(coLop(thang12(dong()), FT101)));
  }));

  check('N234-C1 dongAdmin · /my-work Admin: dòng đợt chưa tới hạn → group bc_ph_dot, hạn = hạn đợt', () => thu(() => {
    const r = mw.myWork(admin, {}) as any;
    const it = (r.items as any[]).filter((x) => x.group === 'bc_ph_dot');
    const t12 = it.find((x) => x.tieuDe === 'Báo cáo tháng 12');
    assert(t12 && t12.due === '2026-12-30' && t12.urgency === 'normal' && t12.mine && !t12.actionLabel, 'dòng Admin: ' + JSON.stringify(t12));
    /* N551: "Thiếu n / m lớp", mã lớp ở title (nhiều lớp) · "Thiếu báo cáo" (một lớp, mã ở ô lớp). */
    assert(t12.count > 1 ? /^Thiếu \d+\/\d+ lớp$/.test(t12.statusLabel) && t12.studentName === '' && /^(MB [^,]+)(, MB [^,]+)*$/.test(t12.contextLabel ?? '') : t12.statusLabel === 'Thiếu báo cáo' && t12.contextLabel === null, 'chữ: ' + t12.statusLabel + ' · ' + t12.contextLabel);
  }));

  check('D79b-1 · ngày 05/01: dòng đợt quá hạn còn thiếu TÍNH quá hạn (đầu trang = tổng các mục), dòng đỏ; chưa tới hạn thì không vàng', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      cfg.setConfig('demo_date', '2027-01-05'); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho();
      const x = mw.myWork(admin, {}) as any;
      const ds = (x.dong as any[]).filter((y) => y.group === 'bc_ph_dot');
      const tre = ds.filter((y) => y.due < '2027-01-05');
      assert(tre.length && tre.every((y) => y.urgency === 'overdue'), 'dòng trễ: ' + JSON.stringify(ds.map((y) => [y.tieuDe, y.due, y.urgency])));
      const d = tq.demDongViec(ds, '2027-01-05');
      assert(d.quaHan === tre.length && d.ganHan === 0 && d.n === ds.length, 'số: ' + JSON.stringify(d));
      assert(tre.every((y) => tq.mucHanDong(y, '2027-01-05') === 'qua'), 'màu dòng trễ: ' + tq.mucHanDong(tre[0], '2027-01-05'));
      const mai = { ...ds[0], due: '2027-01-06', urgency: 'normal' };
      assert(tq.demDongViec([mai], '2027-01-05').ganHan === 0 && tq.mucHanDong(mai, '2027-01-05') === 'xa', 'hạn mai không vàng');
      assert(!vch.VIEC_CO_HAN.has('bc_ph_dot'), 'không vào sổ nghĩa vụ (VIEC_CO_HAN)');
    } finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  });

  check('N234-C1 dongDuSangDaXong · mọi lớp đủ → dòng rời Công việc, vào Đã hoàn thành của Admin (tới hạn + 7); hạn + 8 thì hết', () => {
    const xd: any = mwDaXong;
    const lam = (ngay: string) => {
      const t12 = thang12(dong());
      for (const l of t12.lop) duHet(l.id, 'thang:2026-12');
      const r = mw.myWork(admin, {}) as any;
      assert(!(r.items as any[]).some((x) => x.key === t12.key), 'rời Công việc');
      return { key: t12.key, ds: (xd.daXongCua(admin, {}).ds as any[]).filter((v) => v.group === 'bc_ph_dot') };
    };
    const a = thu(() => lam(NGAY));
    const v = a.ds.find((x) => x.key === a.key);
    assert(v && v.xong === NGAY && v.dung && /^Đủ (\d+)\/\1 lớp$/.test(v.statusLabel), 'Đã hoàn thành: ' + JSON.stringify(v));
    const b = thu(() => lam('2027-01-07'), '2027-01-07');
    assert(!b.ds.some((x) => x.key === b.key), 'hạn + 8: rời Đã hoàn thành');
  });

  check('N234-C2 panelDot · lớp thiếu trước, "đủ n / m phần", phần thiếu có số HV + người giữ; một câu phân công (dòng đã nhớ)', () => thu(() => {
    const t12 = thang12(dong());
    xoaNho(); dong();   // dòng vào bộ nhớ như sau lượt /my-work
    const r = td.panelDotBc(admin, t12.key) as any;
    assert(r.ten === 'Báo cáo tháng 12' && r.han === t12.han && r.lop.length === t12.lop.length && r.chiNhanh, 'đầu panel: ' + JSON.stringify({ ...r, lop: r.lop.length }));
    const l0 = r.lop[0];
    assert(!l0.du && l0.thieu.length && l0.duPhan < l0.tongPhan && l0.thieu.every((x: any) => x.hv > 0 && x.ngan), 'lớp thiếu đầu: ' + JSON.stringify(l0));
    assert(r.lop.findIndex((l: any) => l.du) === -1 || r.lop.findIndex((l: any) => l.du) >= r.thieu, 'lớp thiếu trước');
    assert(r.lop.some((l: any) => l.gvcn) && r.lop.some((l: any) => l.thieu.some((x: any) => x.ai.length)), 'có GVCN / người giữ phần');
  }));

  check('N234-C2 chiTietLopChanNgoaiPhamVi · Admin chi nhánh khác / GV → 403; Admin đúng chi nhánh, Head → bảng phần × HV; lớp ngoài dòng → 404', () => thu(() => {
    const t12 = thang12(dong());
    const lop = t12.lop[0].id;
    const khac = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.branch_id IS NOT NULL AND ur.branch_id != ?
      AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get(MB) as any;
    assert(khac, 'seed có Admin chi nhánh khác');
    const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e.status ?? e.statusCode ?? 500; } };
    const adKhac = loadPrincipal(khac.id);
    assert(ma(() => td.chiTietLopDotBc(adKhac, t12.key, lop)) === 403 && ma(() => td.panelDotBc(adKhac, t12.key)) === 403, 'Admin chi nhánh khác 403');
    assert(ma(() => td.chiTietLopDotBc(P.w1Teacher, t12.key, lop)) === 403 && ma(() => td.panelDotBc(P.w1Teacher, t12.key)) === 403, 'GV 403');
    const r = td.chiTietLopDotBc(admin, t12.key, lop) as any;
    assert(r.dot === 'thang:2026-12' && r.phan.length && r.em.length && r.em.every((e: any) => e.ten && e.o), 'bảng phần × HV: ' + JSON.stringify({ dot: r.dot, phan: r.phan?.length, em: r.em?.length }));
    assert(ma(() => td.chiTietLopDotBc(P.mbManager, t12.key, lop)) === 200, 'Head chi nhánh 200');
    assert(ma(() => td.chiTietLopDotBc(admin, t12.key, 999999)) === 404, 'lớp ngoài dòng 404');
    assert(ma(() => td.panelDotBc(admin, 'bc-dot:' + MB + ':2026-12-30:khong-co')) === 404, 'khoá lạ 404');
  }));

  /* C3: tin chuông trong lượt đêm `doi-chieu-so` (mỗi chi nhánh một lần) — `tinTheoDoiBcPh(cn, homNay)`. */
  const adminMb = () => (conn.prepare(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE r.key = 'office_admin' AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND (ur.branch_id IS NULL OR ur.branch_id = ?)`).all(MB) as any[]).length;
  const tinCua = (khoa: string) => conn.prepare(`SELECT user_id, kind, title, body, duong, read_at FROM notifications WHERE dedup_key = ? ORDER BY user_id`).all(khoa) as any[];

  check('N234-C3 tinSangMotDongMotNgay · qua hạn còn thiếu → mỗi Admin MỘT tin / dòng / ngày ("{tên}: n lớp thiếu", thân ≤ 3 mã); chạy lại cùng ngày không thêm; chưa tới hạn không tin', () => thu(() => {
    const t12 = thang12(dong('2026-12-31'));
    assert(t12 && t12.thieu > 0, 'dòng tháng 12 còn thiếu');
    const khoa = `bc_ph_dot:${t12.key}:2026-12-31`;
    td.tinTheoDoiBcPh(MB, '2026-12-31');
    td.tinTheoDoiBcPh(MB, '2026-12-31');
    const ds = tinCua(khoa);
    assert(ds.length === adminMb() && ds.length > 0, `mỗi Admin một tin: ${ds.length} / ${adminMb()}`);
    const n = ds[0];
    assert(n.kind === 'bc_ph_dot' && n.title === `Báo cáo tháng 12: ${t12.thieu} lớp thiếu` && /^MB [^,]+(, MB [^,]+){0,2}( \+\d+ lớp)?$/.test(n.body ?? ''), 'chữ: ' + JSON.stringify(n));
    assert(n.duong === `/cong-viec?viec=${encodeURIComponent(t12.key)}`, 'mở đúng dòng: ' + n.duong);
    td.tinTheoDoiBcPh(MB, '2027-01-01');
    assert(tinCua(`bc_ph_dot:${t12.key}:2027-01-01`).length === adminMb() && tinCua(khoa).length === adminMb(), 'ngày sau: tin mới của ngày sau, tin cũ giữ');
    td.tinTheoDoiBcPh(MB, NGAY);
    assert(!tinCua(`bc_ph_dot:${t12.key}:${NGAY}`).length, 'chưa tới hạn: không tin sáng');
  }, '2026-12-31'));

  check('N234-C3 tinXongMotLan · dòng hết thiếu → MỘT tin "{tên}: đủ n / n lớp"; thiếu lại rồi đủ lại → không tin thứ hai (đã đọc giữ đã đọc)', () => thu(() => {
    const t12 = thang12(dong());
    for (const l of t12.lop) duHet(l.id, 'thang:2026-12');
    td.tinTheoDoiBcPh(MB, NGAY);
    const khoa = `bc_ph_dot:xong:${t12.key}`;
    let ds = tinCua(khoa);
    assert(ds.length === adminMb() && ds[0].title === `Báo cáo tháng 12: đủ ${t12.lop.length}/${t12.lop.length} lớp`, 'tin xong: ' + JSON.stringify(ds[0]));
    conn.prepare(`UPDATE notifications SET read_at = '2026-12-25T05:00:00Z' WHERE dedup_key = ?`).run(khoa);
    const em = conn.prepare(`SELECT e.student_id AS s FROM enrollments e WHERE e.class_id NOT IN (SELECT value FROM json_each(?)) AND e.status = 'active' AND e.ended_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM bao_cao_ph b WHERE b.student_id = e.student_id AND b.dot = 'thang:2026-12') ORDER BY e.id LIMIT 1`).get(JSON.stringify(t12.lop.map((l: any) => l.id))) as any;   // em chưa có bài đợt này (bản ghi theo em × đợt)
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', '2026-12-01', '2026-12-01')`).run(em.s, FT101);
    xoaNho();
    assert(thang12(dong()).thieu === 1, 'thiếu lại: ' + JSON.stringify(thang12(dong())?.lop?.map((l: any) => [l.ma, l.du])));
    td.tinTheoDoiBcPh(MB, NGAY);
    duHet(FT101, 'thang:2026-12');
    td.tinTheoDoiBcPh(MB, NGAY);
    ds = tinCua(khoa);
    assert(ds.length === adminMb() && ds.every((x) => x.read_at), 'không tin thứ hai, đã đọc giữ: ' + JSON.stringify(ds));
    assert(!(conn.prepare(`SELECT 1 FROM notifications WHERE dedup_key GLOB 'bc_ph_dot:*' AND dedup_key != ? AND dedup_key GLOB '*' || ? || '*'`).get(khoa, t12.key)), 'chưa tới hạn: không tin thiếu');
  }));

  check('N234-C1 · QT / Head chỉ thấy dòng đợt ở "Tất cả" (chủ = Admin); GV không có', () => thu(() => {
    const tatCa = (mw.myWork(P.mbManager, { nguoi: 'tat-ca', branchId: MB }) as any).items.filter((x: any) => x.group === 'bc_ph_dot');
    const cuaToi = (mw.myWork(P.mbManager, {}) as any).items.filter((x: any) => x.group === 'bc_ph_dot');
    const gv = (mw.myWork(P.w1Teacher, {}) as any).items.filter((x: any) => x.group === 'bc_ph_dot');
    assert(tatCa.length && tatCa.every((x: any) => x.ownerId === null && x.owner === 'Admin' && !x.mine), 'Head Tất cả: ' + JSON.stringify(tatCa.map((x: any) => [x.tieuDe, x.owner])));
    assert(!cuaToi.length && !gv.length, `Head Của tôi ${cuaToi.length} · GV ${gv.length}`);
  }));
}
