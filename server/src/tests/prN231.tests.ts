/**
 * PHÉP KIỂM N231 (chủ SP 15/12 đêm) — theo dõi GV làm Báo cáo PH muộn:
 *   ① sổ nghĩa vụ: mỗi (người nhập, lớp, đợt) một nghĩa vụ `bcph` — hạn = hạn đợt, xong = ngày phần của người đủ mọi em; Đúng hạn · Làm muộn · Chưa làm;
 *      em huỷ không tính · đổi GV giữa đợt (N83) · lớp đã kết thúc vẫn tính · đợt N124 (hạn < mốc bật) không tính.
 *   N234 (16/12, THAY N231 ② ③): mỗi phần Báo cáo PH là một việc trong cột Việc của Phân tích GV (+ panel ô Việc); Admin không còn việc
 *   "Báo cáo PH quá hạn" của Head (Head giữ).
 */
export async function runPrN231Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const xbc: any = await import('../classes/xuatBaoCaoPh.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const so: any = await import('../phanTich/soNghiaVu.ts');
  const dem: any = await import('../phanTich/demNghiaVu.ts');
  const gv: any = await import('../phanTich/giaoVien.ts');
  const cfg: any = await import('../demoConfig.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  const require_cb: any = await import('../migrate/prChuongTinBo.ts');
  const tb: any = await import('../platform/thongBao.ts');
  console.log('\nN231 — Báo cáo PH vào sổ nghĩa vụ · cột Phân tích GV · nhắc Admin');
  /* Mốc bật việc GV (N124) của seed có thể sau hạn đợt thử → đặt mốc trước đợt; ROLLBACK trả lại. */
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, d.addDaysIso(TODAY, -30)); xoaNho(); return fn(); }
    finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  };
  const nguoi = (vai: string, cn: string) => {
    const r = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? AND b.code = ? ORDER BY ur.user_id LIMIT 1`).get(vai, cn) as any;
    return r ? loadPrincipal(r.id) : null;
  };
  const lop = classId('MB FT 101');
  const cn = (conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(lop) as any).branch_id as number;
  const viet = (dot: string, em: { id: number }[], phan: { khoa: string }[]) => {
    const ks = (k: string) => (k === 'chung' ? ['i1', 'i2', 'i3', 'ii1', 'ii2', 'ii3', 'ii4'] : Array.from({ length: k === 'writing' ? 5 : 4 }, (_, i) => `c${i + 1}`));
    for (const e of em) for (const p of phan) bc.luuBaoCaoPh(P.mbManager, lop, { dot, phan: p.khoa, studentId: e.id, muc: Object.fromEntries(ks(p.khoa).map((k) => [k, 'kha'])), chu: 'Ổn' });
  };
  /** Đợt QL thêm (mở `mo`, hạn `han`) — người nhập phần = người giữ ở ngày mở (N83). */
  const dotMoi = (mo: string, han: string) => {
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt N231', mo, han }).ma[0].ma as string;
    xoaNho();
    return { ma, tr: bc.trangBaoCaoPh(P.mbManager, lop, ma) };
  };
  /** Mọi ô đã lưu của đợt: mốc đủ = `luc` (lịch sử + bản ghi) — ngày xong không theo đồng hồ máy. */
  const datLuc = (ma: string, luc: string) => {
    conn.prepare('UPDATE bao_cao_ph SET sua_luc = ? WHERE dot = ?').run(luc, ma);
    conn.prepare('UPDATE bao_cao_ph_ls SET luc = ? WHERE dot = ?').run(luc, ma);
    xoaNho();
  };
  const nv = (ma: string, homNay = TODAY, batTu = '') => (xbc.nghiaVuBcPh([cn], homNay, batTu) as any[]).filter((x) => x.classId === lop && x.dot === ma);
  const cua = (ds: any[], u: number) => ds.find((x) => x.userId === u);
  const tt = (x: any, homNay = TODAY) => dem.trangThai({ han: x.han, xongLuc: x.xong }, homNay);
  const mo = d.addDaysIso(TODAY, -10), han = d.addDaysIso(TODAY, -3);
  const W1 = (tr: any) => tr.phan.filter((x: any) => x.khoa === 'writing1');

  check('N231-1 · Chưa làm: đợt quá hạn, GV chưa viết đủ → nghĩa vụ không có ngày xong, trạng thái Chưa làm (cùng người với việc GV ở Công việc)', () => thu(() => {
    const { ma, tr } = dotMoi(mo, han);
    viet(ma, tr.em.slice(0, 1), W1(tr));
    const x = cua(nv(ma), P.w1Teacher.userId);
    assert(x && x.han === han && x.xong === null && tt(x) === 'chua', JSON.stringify(x));
    const viecGv = xbc.viecBaoCaoPhGv([{ userId: P.w1Teacher.userId, assignments: P.w1Teacher.assignments, lopCu: P.w1Teacher.lopPcHet }], TODAY).filter((v: any) => v.classId === lop && v.dot === ma);
    assert(viecGv.length === 1, 'việc GV ở Công việc cùng (người, lớp, đợt)');
  }));

  check('N231-2 · Đúng hạn / Làm muộn: xong = ngày ô cuối đủ (giờ VN) — trước hạn: Đúng hạn; sau hạn 2 ngày: Làm muộn 2 ngày; việc GV ở Công việc hết', () => thu(() => {
    const { ma, tr } = dotMoi(mo, han);
    viet(ma, tr.em, W1(tr));
    datLuc(ma, `${d.addDaysIso(han, -1)}T03:00:00.000Z`);
    let x = cua(nv(ma), P.w1Teacher.userId);
    assert(x?.xong === d.addDaysIso(han, -1) && tt(x) === 'dung', 'đúng hạn: ' + JSON.stringify(x));
    datLuc(ma, `${d.addDaysIso(han, 1)}T20:00:00.000Z`);   // 20:00 UTC = 03:00 hôm sau giờ VN → muộn 2 ngày
    x = cua(nv(ma), P.w1Teacher.userId);
    assert(x?.xong === d.addDaysIso(han, 2) && tt(x) === 'muon', 'làm muộn: ' + JSON.stringify(x));
    const xem = dem.xem({ han: x.han, han_goc: null, xong_luc: x.xong, khoa: 'k', loai: 'bcph', kieu: 'bao_cao_ph', chi_nhanh: cn, lop, hoc_vien: null, nguoi: x.userId,
      s_cheo: 0, pc_nhap_sau: 0, tuan: null, nguoi_lam: null }, 'muon', TODAY);
    assert(xem.soNgay === 2, 'muộn 2 ngày: ' + xem.soNgay);
    assert(!xbc.viecBaoCaoPhGv([{ userId: P.w1Teacher.userId, assignments: P.w1Teacher.assignments }], TODAY).some((v: any) => v.classId === lop && v.dot === ma),
      'đã xong: Công việc không còn báo chờ');
  }));

  check('N231-3 · Em huỷ (rời lớp) không tính: viết đủ mọi em còn lại → xong', () => thu(() => {
    const { ma, tr } = dotMoi(mo, han);
    assert(tr.em.length > 1, 'tiền đề: lớp có > 1 HV');
    viet(ma, tr.em.slice(0, -1), W1(tr));
    assert(cua(nv(ma), P.w1Teacher.userId)?.xong === null, 'còn một em → chưa xong');
    conn.prepare(`UPDATE enrollments SET status = 'withdrawn' WHERE class_id = ? AND student_id = ?`).run(lop, tr.em.at(-1).id);
    xoaNho();
    assert(cua(nv(ma), P.w1Teacher.userId)?.xong, 'em huỷ không tính → xong');
  }));

  check('N231-4 · Đổi GV giữa đợt (N83): nghĩa vụ của người giữ phần ở ngày mở đợt; GV mới (nhận sau ngày mở) không có', () => thu(() => {
    const pc = conn.prepare(`SELECT * FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill = 'writing1' AND status = 'active'`).get(lop, P.w1Teacher.userId) as any;
    assert(pc, 'tiền đề: GV W1 có phân công');
    /* GV mới: giáo viên MB không có phân công nào ở lớp. */
    const moi = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher'
      WHERE ur.branch_id = ? AND ur.status = 'active' AND ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) ORDER BY ur.user_id LIMIT 1`).get(cn, lop) as any)?.id as number;
    assert(moi, 'tiền đề: có GV MB ngoài lớp');
    conn.prepare('UPDATE teacher_assignments SET effective_to = ? WHERE id = ?').run(d.addDaysIso(mo, 2), pc.id);
    const cot = Object.keys(pc).filter((k) => k !== 'id');
    conn.prepare(`INSERT INTO teacher_assignments (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`)
      .run(...cot.map((k) => (k === 'user_id' ? moi : k === 'effective_from' ? d.addDaysIso(mo, 3) : k === 'effective_to' ? null : pc[k])));
    xoaNho();
    const { ma } = dotMoi(mo, han);
    const ds = nv(ma);
    assert(cua(ds, P.w1Teacher.userId), 'GV giữ ở ngày mở vẫn chịu nghĩa vụ: ' + JSON.stringify(ds));
    assert(!cua(ds, moi), 'GV mới (nhận sau ngày mở) không nhận phần W1 của đợt');
  }));

  check('N231-5 · Lớp đã kết thúc vẫn tính (tới khi xong); đợt N124 (hạn trước mốc bật) không tính', () => thu(() => {
    const { ma } = dotMoi(mo, han);
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(`${TODAY}T00:00:00.000Z`, lop);
    xoaNho();
    assert(cua(nv(ma), P.w1Teacher.userId), 'lớp đã kết thúc vẫn có nghĩa vụ');
    assert(!nv(ma, TODAY, d.addDaysIso(han, 1)).length && nv(ma, TODAY, han).length, 'mốc bật sau hạn → không tính; mốc = hạn → tính');
  }));

  /** Ghi sổ việc chi nhánh rồi đọc Phân tích GV (FT, 30 ngày gần nhất) — hàng của GV W1. */
  const fPt = () => ({ cn, ct: 'ft', tu: d.mondayOfDate(d.addDaysIso(TODAY, -30)), den: d.mondayOfDate(TODAY) });
  const hangW1 = () => { so.ghiSoViecChiNhanh(cn); xoaNho(); return gv.phanTichGiaoVien(P.mbManager, fPt()).hang.find((x: any) => x.id === P.w1Teacher.userId); };
  const so3 = (o: any) => (o?.k === 'so' ? { dung: o.dung, muon: o.muon, chua: o.chua } : { dung: 0, muon: 0, chua: 0 });

  check('N234 tenBaoCaoTheoLoaiLop · tên báo cáo theo loại lớp: FT tháng / tuần · Checkpoint (KET / PET) · Progress / Final; đợt thêm có tên giữ tên; tên tab', () => {
    const h = '2026-12-16';
    const thang = { loai: 'thang', mo: '2026-12-20' }, them = { loai: 'them', mo: '2026-12-14' };
    const got = [d.tenBaoCaoPh(thang, 'ft', h), d.tenBaoCaoPh(them, 'ft', h), d.tenBaoCaoPh({ ...them, ten: 'Thi thử' }, 'ft', h),
      d.tenBaoCaoPh(thang, 'checkpoint', h), d.tenBaoCaoPh({ loai: 'progress', mo: '2026-12-14' }, 'thuong', h)];
    const muon = ['Báo cáo tháng · Tháng 12', 'Báo cáo tuần · W3 DEC', 'Thi thử', 'Báo cáo Checkpoint · Tháng 12', 'Báo cáo Progress · W3 DEC'];
    assert(JSON.stringify(got) === JSON.stringify(muon), JSON.stringify(got));
    assert(['ft', 'thuong', 'checkpoint'].map(d.tenTabBaoCaoPh).join('|') === 'Báo cáo tháng/tuần|Báo cáo|Báo cáo Checkpoint', 'tên tab');
    assert(d.kieuLopBc({ programme_code: 'FT' }) === 'ft' && d.kieuLopBc({ programme_code: 'KET', moc_lap: 3 }) === 'checkpoint'
      && d.kieuLopBc({ programme_code: 'IELTS', is_fast_track: 0, moc_lap: null }) === 'thuong', 'loại lớp');
  });

  check('N234 bcphTinhVaoViec · Phân tích GV: phần Báo cáo PH xong muộn 2 ngày + phần chưa làm quá hạn → cột Việc muộn +1, chưa +1; không còn khoá riêng Báo cáo PH', () => thu(() => {
    const truoc = so3(hangW1()?.viecDungHan);
    const a = dotMoi(mo, han);
    dotMoi(mo, han);   // phần thứ hai: chưa viết, quá hạn
    viet(a.ma, a.tr.em, W1(a.tr));
    datLuc(a.ma, `${d.addDaysIso(han, 2)}T03:00:00.000Z`);
    const h = hangW1();
    const sau = so3(h?.viecDungHan);
    assert(sau.muon === truoc.muon + 1 && sau.chua === truoc.chua + 1 && sau.dung === truoc.dung, `trước ${JSON.stringify(truoc)} · sau ${JSON.stringify(sau)}`);
    assert(!('baoCaoPh' in h) && !(h.chiNhanh ?? []).some((c: any) => 'baoCaoPh' in c), 'không còn khoá baoCaoPh: ' + Object.keys(h));
    /* Sổ vẫn ghi `loai = 'bcph'` (việc quá hạn / tự đóng 30 ngày chỉ đọc `loai = 'viec'` — Báo cáo PH không tự đóng). */
    const r = conn.prepare(`SELECT loai, kieu, nguoi, han, xong_luc FROM nghia_vu WHERE khoa = ? AND khong_tinh IS NULL`).get(`viec:bc-ph:${P.w1Teacher.userId}:${lop}:${a.ma}`) as any;
    assert(r && r.loai === 'bcph' && r.kieu === 'bao_cao_ph' && r.han === han && r.xong_luc === d.addDaysIso(han, 2), JSON.stringify(r));
  }));

  check('N234 panelViecCoDongBaoCao · panel ô Việc của GV có dòng Báo cáo PH: tab Báo cáo PH, tên báo cáo, mở tab Báo cáo PH đúng đợt, Làm muộn 2 ngày; danh sách (Excel / Chưa làm) cùng dòng', () => thu(() => {
    const a = dotMoi(mo, han);
    viet(a.ma, a.tr.em, W1(a.tr));
    datLuc(a.ma, `${d.addDaysIso(han, 2)}T03:00:00.000Z`);
    so.ghiSoViecChiNhanh(cn); xoaNho();
    const o = gv.oChiSoGv(P.mbManager, { ...fPt(), gv: P.w1Teacher.userId, cot: 'viec-dung-han' });
    const href = `/hoc-vien/lop/${lop}?tab=bao-cao-ph&dot=${encodeURIComponent(a.ma)}`;
    const dong = o.rows.find((x: any) => x.dongViec?.href === href);
    assert(dong?.dongViec.trangThai === 'muon' && dong.dongViec.treNgay === 2 && dong.dongViec.ten === 'Đợt N231' && dong.dongViec.lop?.id === lop,
      'panel Việc: ' + JSON.stringify(dong?.dongViec));
    /* N234 [XM] (PTA 16/12): dòng báo cáo ở tab riêng "Báo cáo PH" (sau Trao đổi với PH, trước Khác), không ở Khác. */
    assert(dong.dongViec.tab === 'bc-ph', 'tab: ' + dong.dongViec.tab);
    assert(d.TAB_VIEC_HAN.indexOf('bc-ph' as any) === d.TAB_VIEC_HAN.indexOf('bao-ph') + 1 && d.TAB_VIEC_HAN.indexOf('khac') === d.TAB_VIEC_HAN.indexOf('bao-ph') + 2, 'thứ tự tab');
    /* K7-22: danh sách gọn (không href) — nhận dòng bằng tên đợt + lớp + tab. */
    assert(gv.danhSachSoGv(P.mbManager, fPt()).rows.some((x: any) => x.dongViec?.tab === 'bc-ph' && x.dongViec.ten === 'Đợt N231' && x.dongViec.lop?.id === lop), 'danh sách có dòng Báo cáo PH');
  }));

  check('N234 viecGvTenBaoCao · việc GV ở Công việc + panel Phân tích + tab HS lớp dùng tên theo loại lớp: lớp FT, đợt thêm không tên → "Báo cáo tuần · W…"', () => thu(() => {
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: '', mo, han }).ma[0].ma as string;
    xoaNho();
    const it = mw.myWork(P.w1Teacher).items.find((x: any) => x.key === `bc-ph:${P.w1Teacher.userId}:${lop}:${ma}`);
    assert(it && /^Báo cáo tuần · W\d/.test(it.contextLabel), 'việc GV: ' + JSON.stringify(it?.contextLabel));
    so.ghiSoViecChiNhanh(cn); xoaNho();
    const o = gv.oChiSoGv(P.mbManager, { ...fPt(), gv: P.w1Teacher.userId, cot: 'viec-dung-han' });
    const dong = o.rows.find((x: any) => x.dongViec?.href === `/hoc-vien/lop/${lop}?tab=bao-cao-ph&dot=${encodeURIComponent(ma)}`);
    assert(dong?.dongViec.ten === it.contextLabel, 'panel cùng tên: ' + JSON.stringify(dong?.dongViec.ten));
    assert(bc.chipBaoCaoPh(P.mbManager, lop)?.tab === 'Báo cáo tháng/tuần', 'tab HS lớp FT');
  }));

  check('N234 adminKhongThayViecHeadQuaHan · Báo cáo PH quá hạn > 7 ngày: Admin chi nhánh KHÔNG có dòng bc-ph-qh (N231 ③ bỏ); Head vẫn có (N49 / N74)', () => thu(() => {
    const { ma } = dotMoi(mo, han);
    const admin = nguoi('office_admin', 'MB');
    assert(admin, 'tiền đề: seed có Admin MB');
    const nhac = (p: any, ngay: string) => { cfg.setConfig('demo_date', ngay); xoaNho(); return mw.myWork(p).items.filter((x: any) => x.group === 'bc_ph_qua_han' || String(x.key).startsWith('bc-ph-qh:')); };
    assert(!nhac(admin, d.addDaysIso(han, 8)).length, 'Admin không có bc-ph-qh');
    const h = nhac(P.mbManager, d.addDaysIso(han, 8)).filter((x: any) => x.classId === lop && x.key.endsWith(`:${ma}`));
    assert(h.length === 1 && h[0].mine, 'Head vẫn có: ' + JSON.stringify(h));
  }));

  check('N234 tinBcPhDuCuDaDoc · tin bc_ph_du cũ chưa đọc → migrate đánh dấu đã đọc, chuông không hiện; chạy lại không đổi', () => {
    const { migratePrChuongTinBo } = require_cb;
    const u = P.w1Teacher.userId;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'bc_ph_du', 'Báo cáo PH đủ · X', 'bc_ph_du:n234', ?)`).run(u, `${TODAY}T01:00:00.000Z`);
      const a: string[] = [], b: string[] = [];
      migratePrChuongTinBo(conn, a);
      const r = conn.prepare(`SELECT read_at FROM notifications WHERE dedup_key = 'bc_ph_du:n234'`).get() as any;
      migratePrChuongTinBo(conn, b);
      assert(r.read_at && a.some((x) => x.includes('bc_ph_du')) && !b.length, JSON.stringify({ r, a, b }));
      xoaNho();
      assert(!JSON.stringify(tb.thongBaoCua(u)).includes('bc_ph_du:n234'), 'chuông không hiện tin bc_ph_du cũ');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
