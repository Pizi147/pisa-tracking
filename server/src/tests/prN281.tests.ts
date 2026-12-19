/**
 * PHÉP KIỂM N281 (chủ SP 19/12) — Báo cáo PH: ① lớp đủ → không quá hạn ở việc GV / chip tab / dòng theo dõi Admin; ② Head · GĐCN · Admin · QT sửa hạn đợt tính
 * theo lớp (lưu ngay, Về mặc định / Hoàn tác, nhật ký, 409 khi người khác vừa sửa); hạn mới áp tab, việc GV, dòng Admin (N234 ④: hạn dòng = hạn đợt, sửa → dòng riêng);
 * GV / TVV / Head chi nhánh khác 403; migrate chỉ thêm, chạy lặp được.
 */
export async function runPrN281Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const td: any = await import('../classes/theoDoiBcPh.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const sch: any = await import('../classes/schedule.ts');
  const cfg: any = await import('../demoConfig.ts');
  const mg: any = await import('../migrate/prBaoCaoPhDot.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = nc;
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  console.log('\nN281 — Báo cáo PH: hạn không đỏ khi lớp đủ + Head / GĐCN / Admin / QT sửa hạn đợt');
  /* Ngày thử 25/12: đợt tháng 12 đang mở (20 → 30). ROLLBACK trả lại. */
  const NGAY = '2026-12-25';
  const thu = <T>(fn: () => T, ngay = NGAY): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { cfg.setConfig('demo_date', ngay); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho(); return fn(); }
    finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  };
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const nguoi = (vai: string, cn: string) => {
    const r = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? AND b.code = ? ORDER BY ur.user_id LIMIT 1`).get(vai, cn) as any;
    if (r) return loadPrincipal(r.id);
    /* Bộ mẫu không có vai này ở chi nhánh → gán cho Head CP trong giao dịch thử (quyền ở MB chỉ đến từ vai vừa gán). */
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, r.id, b.id, 'active', '2026-01-01T00:00:00Z' FROM roles r, branches b WHERE r.key = ? AND b.code = ?`)
      .run(P.cpManager.userId, vai, cn);
    return loadPrincipal(P.cpManager.userId);
  };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e.status ?? e.statusCode ?? 500; } };
  const FT101 = classId('MB FT 101');
  const DOT = 'thang:2026-12';
  const dotTab = () => bc.trangBaoCaoPh(P.mbManager, FT101, DOT).dsDot.find((x: any) => x.ma === DOT);
  const duHet = (lop: number, dot: string) => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, dot);
    const ghi = conn.prepare(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, du, sua_luc) VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT (dot, student_id, phan) DO UPDATE SET du = 1, sua_luc = excluded.sua_luc`);
    for (const e of tr.em) for (const ph of tr.phan) ghi.run(lop, dot, e.id, ph.khoa, `${NGAY}T03:00:00.000Z`);
    xoaNho();
    return tr.em.length as number;
  };
  const viecGv = (p: any) => ((mw.myWork(p, {}) as any).items as any[]).filter((x) => x.group === 'bao_cao_ph' && x.key.includes(`:${FT101}:${DOT}`));
  const dongAdmin = () => (td.dongTheoDoiBcPh([MB], NGAY) as any[]).filter((r) => r.ten === 'Báo cáo tháng · Tháng 12');
  const goi = (p: any, body: any) => dq.doiDotBaoCaoPh(p, { viec: 'han', classId: FT101, ma: DOT, ...body });

  check('N281-② quyenSuaHan · Head, GĐCN, Admin, QT sửa được hạn đợt tính; GV, TVV, Head chi nhánh khác 403; đợt thêm / mã lạ / hạn trước ngày mở → 400', () => thu(() => {
    const gdcn = nguoi('branch_director', 'MB'), admin = nguoi('office_admin', 'MB'), tvv = nguoi('consultant', 'MB');
    assert(gdcn && admin && tvv, 'seed có GĐCN / Admin / TVV MB');
    for (const [ten, p, h] of [['Head', P.mbManager, '2027-01-02'], ['GĐCN', gdcn, '2027-01-03'], ['Admin', admin, '2027-01-04'], ['QT', P.admin, '2027-01-05']] as const) {
      xoaNho();
      const hanCu = dotTab().hanGoc ? dotTab().han : null;
      assert(ma(() => goi(p, { han: h, hanCu })) === 200, `${ten} sửa được`);
      xoaNho();
      assert(dotTab().han === h, `${ten}: hạn mới ${h} — ${JSON.stringify(dotTab())}`);
    }
    for (const [ten, p] of [['GV', P.lrTeacher], ['GVCN', P.coreTeacher], ['TVV', tvv], ['Head CP', P.cpManager]] as const) {
      assert(ma(() => goi(p, { han: '2027-01-09' })) === 403, `${ten} → 403`);
    }
    assert(bc.trangBaoCaoPh(P.lrTeacher, FT101, DOT).quyetDot === false && bc.trangBaoCaoPh(gdcn, FT101, DOT).quyetDot === true, 'cờ web: GV không, GĐCN có');
    assert(ma(() => goi(P.mbManager, { ma: 'them:1', han: '2027-01-09' })) === 400, 'đợt thêm dùng Sửa đợt');
    assert(ma(() => goi(P.mbManager, { ma: 'thang:2099-01', han: '2099-02-01' })) === 400, 'đợt không có ở lớp');
    assert(ma(() => goi(P.mbManager, { han: '2026-12-19' })) === 400, 'hạn trước ngày mở 20/12');
    assert(ma(() => goi(P.mbManager, { han: 'x' })) === 400, 'ngày lạ');
  }));

  check('N281-② hanApMoiNoi · sửa hạn MB FT 101 tháng 12 → 03/01: tab (hạn + hạn gốc), việc GV, chip tab, dòng Admin riêng; ngày mở giữ; nhật ký cũ → mới', () => thu(() => {
    const truocGv = viecGv(P.lrTeacher);
    assert(truocGv.length && truocGv.every((x) => x.due === '2026-12-30'), 'trước: việc GV hạn 30/12 — ' + JSON.stringify(truocGv.map((x) => [x.key, x.due])));
    assert(dongAdmin().some((r) => !r.hanRieng && r.lop.some((l: any) => l.id === FT101)), 'trước: FT 101 ở dòng chung');
    xoaNho();
    const c0 = nc.soCauSql();
    const r = goi(P.mbManager, { han: '2027-01-03', hanCu: null });
    const cau = nc.soCauSql() - c0;
    console.log(`    đo sửa hạn đợt: ${cau} câu`);
    assert(cau <= TRAN_GHI_LO.suaHanDotBaoCaoPh, `${cau} câu > ${TRAN_GHI_LO.suaHanDotBaoCaoPh}`);
    assert(r.han === '2027-01-03' && r.hanGoc === '2026-12-30', JSON.stringify(r));
    xoaNho();
    const d = dotTab();
    assert(d.han === '2027-01-03' && d.hanGoc === '2026-12-30' && d.mo === '2026-12-20', 'tab: ' + JSON.stringify(d));
    const gv = viecGv(P.lrTeacher);
    assert(gv.length === truocGv.length && gv.every((x) => x.due === '2027-01-03'), 'việc GV theo hạn mới: ' + JSON.stringify(gv.map((x) => x.due)));
    const chip = bc.chipBaoCaoPh(P.mbManager, FT101);
    assert(chip?.dot === DOT && chip.han === '2027-01-03' && chip.quaHan === 0, 'chip: ' + JSON.stringify(chip));
    const ds = dongAdmin();
    const rieng = ds.find((x) => x.han === '2027-01-03');
    assert(rieng?.hanRieng && rieng.lop.some((l: any) => l.id === FT101) && !ds.some((x) => x !== rieng && x.lop.some((l: any) => l.id === FT101)),
      'Admin: FT 101 ở dòng hạn riêng 03/01 (N234 ④): ' + JSON.stringify(ds.map((x) => [x.han, x.hanRieng, x.lop.map((l: any) => l.id)])));
    const nk = conn.prepare(`SELECT before_json AS b, after_json AS a FROM audit_logs WHERE action = 'bao_cao_ph.dot_han' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(FT101) as any;
    assert(nk && JSON.parse(nk.b).han === '2026-12-30' && JSON.parse(nk.a).han === '2027-01-03', 'nhật ký cũ → mới: ' + JSON.stringify(nk));
  }));

  check('N281-② nhanHanRieng · sửa hạn GẦN HẾT lớp (dòng đã sửa đông hơn) → nhãn "hạn sửa riêng" ở dòng đã sửa, lớp chưa sửa không mang nhãn', () => thu(() => {
    const lop = dongAdmin().find((r) => r.lop.some((l: any) => l.id === FT101))!.lop.map((l: any) => l.id) as number[];
    assert(lop.length >= 3, 'seed: dòng tháng 12 có từ 3 lớp: ' + lop.length);
    const giu = lop.find((id) => id !== FT101)!;
    for (const id of lop) if (id !== giu) dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: id, ma: DOT, han: '2027-01-03', hanCu: null });
    xoaNho();
    const ds = dongAdmin();
    assert(ds.find((r) => r.lop.some((l: any) => l.id === FT101))?.hanRieng === true && ds.find((r) => r.lop.some((l: any) => l.id === giu))?.hanRieng === false,
      JSON.stringify(ds.map((x) => [x.han, x.hanRieng, x.lop.length])));
  }));

  check('N281-② hoanTac · Hoàn tác (hạn trước = null) → về hạn tính, xoá dòng; hanCu lệch → 409; sửa đúng bằng hạn tính = về mặc định', () => thu(() => {
    goi(P.mbManager, { han: '2027-01-03', hanCu: null });
    xoaNho();
    assert(ma(() => goi(P.mbManager, { han: '2027-01-06', hanCu: null })) === 409, 'người khác vừa sửa → 409');
    goi(P.mbManager, { han: null, hanCu: '2027-01-03' });
    xoaNho();
    const d = dotTab();
    assert(d.han === '2026-12-30' && d.hanGoc === null, 'về hạn tính: ' + JSON.stringify(d));
    assert(!(conn.prepare('SELECT 1 FROM bao_cao_ph_han WHERE class_id = ?').get(FT101)), 'không còn dòng hạn sửa');
    assert(viecGv(P.lrTeacher).every((x) => x.due === '2026-12-30'), 'việc GV về 30/12');
    goi(P.mbManager, { han: '2027-01-03', hanCu: null });
    goi(P.mbManager, { han: '2026-12-30', hanCu: '2027-01-03' });
    assert(!(conn.prepare('SELECT 1 FROM bao_cao_ph_han WHERE class_id = ?').get(FT101)), 'chọn đúng hạn tính = về mặc định (không lưu dòng thừa)');
    const n = (conn.prepare(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.dot_han' AND entity_id = ?`).get(FT101) as any).n;
    assert(n === 4, `mỗi lần lưu một nhật ký (4): ${n}`);
  }));

  check('N281-① lopDuKhongQuaHan · 05/01, tháng 12 quá hạn: lớp chưa đủ → việc GV + chip quá hạn; cả lớp đủ → không việc GV, chip không báo tháng 12, dòng Admin lớp đủ', () => thu(() => {
    assert(viecGv(P.lrTeacher).length > 0, 'chưa đủ: GV còn việc');
    const chip0 = bc.chipBaoCaoPh(P.mbManager, FT101);
    assert(chip0?.dot === DOT && chip0.quaHan > 0, 'chưa đủ: chip quá hạn ' + JSON.stringify(chip0));
    duHet(FT101, DOT);
    assert(!viecGv(P.lrTeacher).length && !viecGv(P.coreTeacher).length, 'đủ: không việc GV');
    const chip = bc.chipBaoCaoPh(P.mbManager, FT101);
    assert(!chip || chip.dot !== DOT, 'đủ: chip không báo tháng 12 — ' + JSON.stringify(chip));
    const l = (td.dongTheoDoiBcPh([MB], '2027-01-05') as any[]).flatMap((r) => r.lop).find((x: any) => x.id === FT101);
    assert(!l || l.du, 'Admin: lớp đủ');
  }, '2027-01-05'));

  check('N281-② emCuaDot · kéo dài / rút ngắn hạn không đổi danh sách HV của đợt (mốc = hạn tính)', () => thu(() => {
    const em = () => { xoaNho(); return bc.trangBaoCaoPh(P.mbManager, FT101, DOT).em.map((e: any) => e.id as number); };
    const truoc = em();
    assert(truoc.length > 1, 'có em');
    /* Một em vào lớp 01/01 (sau hạn tính 30/12, trước hạn mới) — không thuộc đợt tháng 12 dù hạn kéo tới 08/01. */
    conn.prepare(`UPDATE enrollments SET started_at = '2027-01-01' WHERE class_id = ? AND student_id = ?`).run(FT101, truoc[0]);
    const goc = em();
    assert(!goc.includes(truoc[0]), 'hạn tính: em vào sau không thuộc đợt');
    goi(P.mbManager, { han: '2027-01-08' });
    assert(em().join() === goc.join(), 'kéo dài hạn: danh sách như cũ');
    goi(P.mbManager, { han: '2026-12-22' });
    assert(em().join() === goc.join(), 'rút ngắn hạn: danh sách như cũ');
  }, '2027-01-05'));

  check('N281-② doiTuanThi · lớp thường: sửa hạn → dòng Admin riêng; dời tuần thi → hạn đã sửa theo đợt mới, dời cùng số ngày', () => {
    const sch0 = (conn.prepare(`SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id`).all(MB) as any[]).map((r) => r.id as number);
    conn.exec('BEGIN IMMEDIATE');
    try {
      xoaNho();
      const lop = sch0.find((id) => { const x = sch.classProgress(id); const c = bc.docLop(id); return c.programme_code !== 'FT' && !c.is_fast_track && !c.moc_lap && bc.dotCuaLop(c, TODAY) && x?.progressWeek > 1 && x.finalWeek - x.progressWeek > 1; })!;
      assert(lop, 'seed có lớp thường đủ mốc');
      const a = sch.classProgress(lop);
      const t2 = a.progressWeekStart as string;
      cfg.setConfig('demo_date', t2); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2025-01-01'); xoaNho();
      const maCu = `progress:${t2}`, cong = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10);
      const hanMoi = cong(t2, 12);
      dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: lop, ma: maCu, han: hanMoi, hanCu: null });
      xoaNho();
      const dong = (td.dongTheoDoiBcPh([MB], t2) as any[]).filter((r) => r.lop.some((l: any) => l.id === lop && l.dot.ma === maCu));
      assert(dong.length === 1 && dong[0].han === hanMoi && dong[0].lop.every((l: any) => l.dot.han === hanMoi), 'dòng riêng của lớp sửa hạn: ' + JSON.stringify(dong.map((r) => [r.han, r.lop.map((l: any) => l.dot.han)])));
      /* Xuất Báo cáo PH theo tháng: kéo hạn sang tháng khác không làm báo cáo của lớp đổi tháng (lọc theo hạn tính). */
      const ids = (conn.prepare('SELECT student_id AS id FROM enrollments WHERE class_id = ?').all(lop) as any[]).map((r) => r.id as number);
      const dem = () => { xoaNho(); return JSON.stringify(xb.xuatBaoCaoPhNhieu(P.mbManager, { ids, thang: cong(t2, 8).slice(0, 7), xemTruoc: true })); };
      const xuat0 = dem();
      dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: lop, ma: maCu, han: cong(t2, 60), hanCu: hanMoi });
      assert(dem() === xuat0, 'xuất theo tháng không đổi khi sửa hạn: ' + xuat0);
      xoaNho();
      dq.doiDotBaoCaoPh(P.mbManager, { viec: 'han', classId: lop, ma: maCu, han: hanMoi, hanCu: cong(t2, 60) });
      xoaNho();
      sch.setClassProgress(P.mbManager, lop, { progressWeek: a.progressWeek - 1 });
      xoaNho();
      const b = sch.classProgress(lop).progressWeekStart as string;
      const h = conn.prepare('SELECT ma, han FROM bao_cao_ph_han WHERE class_id = ?').all(lop) as any[];
      assert(b < t2 && h.length === 1 && h[0].ma === `progress:${b}` && h[0].han === cong(b, 12), 'hạn đi theo đợt: ' + JSON.stringify([t2, b, h]));
      const d = bc.dotCuaLop(bc.docLop(lop), t2).ds.find((x: any) => x.ma === `progress:${b}`);
      assert(d?.han === cong(b, 12) && d.hanGoc === cong(b, 8), 'đợt mới đọc hạn đã sửa: ' + JSON.stringify(d));
    } finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  });

  check('N281 migrate · bao_cao_ph_han chạy hai lần không lỗi, lần hai không làm gì; khớp schema.sql (cột + khoá)', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.exec('DROP TABLE bao_cao_ph_han');
      const a: string[] = [];
      mg.migratePrBaoCaoPhHan(conn, a);
      mg.migratePrBaoCaoPhHan(conn, a);
      assert(a.length === 1, 'một lần ghi: ' + JSON.stringify(a));
      const cot = (conn.prepare(`PRAGMA table_info(bao_cao_ph_han)`).all() as any[]).map((c) => `${c.name}:${c.pk}`).join();
      assert(cot === 'class_id:1,ma:2,han:0,luc:0', cot);
    } finally { conn.exec('ROLLBACK'); }
  });
}
