/**
 * PHÉP KIỂM N231 (chủ SP 15/12 đêm) — theo dõi GV làm Báo cáo PH muộn:
 *   ① sổ nghĩa vụ: mỗi (người nhập, lớp, đợt) một nghĩa vụ `bcph` — hạn = hạn đợt, xong = ngày phần của người đủ mọi em; Đúng hạn · Làm muộn · Chưa làm;
 *      em huỷ không tính · đổi GV giữa đợt (N83) · lớp đã kết thúc vẫn tính · đợt N124 (hạn < mốc bật) không tính.
 *   ② Phân tích › Giáo viên: cột Báo cáo PH (3 số) + panel `cot=bao-cao-ph` cùng tập.
 *   ③ Việc "Báo cáo PH quá hạn" (> 7 ngày) hiện thêm ở Công việc của Admin; Head vẫn có.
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

  check('N231-6 · Sổ: ghi sổ việc chi nhánh → dòng `bcph` (khoá bc-ph:người:lớp:đợt, chịu = người, vai GV); không vào số Việc; Phân tích GV cột Báo cáo PH + panel cùng tập', () => thu(() => {
    const { ma, tr } = dotMoi(mo, han);
    viet(ma, tr.em, W1(tr));
    datLuc(ma, `${d.addDaysIso(han, 1)}T03:00:00.000Z`);
    so.ghiSoViecChiNhanh(cn);
    xoaNho();
    const khoa = `viec:bc-ph:${P.w1Teacher.userId}:${lop}:${ma}`;
    const r = conn.prepare(`SELECT loai, kieu, nguoi, han, xong_luc FROM nghia_vu WHERE khoa = ? AND khong_tinh IS NULL`).get(khoa) as any;
    assert(r && r.loai === 'bcph' && r.kieu === 'bao_cao_ph' && r.nguoi === P.w1Teacher.userId && r.han === han && r.xong_luc === d.addDaysIso(han, 1), JSON.stringify(r));
    const f = { cn, ct: 'ft', tu: d.mondayOfDate(d.addDaysIso(TODAY, -30)), den: d.mondayOfDate(TODAY) };
    const kq = gv.phanTichGiaoVien(P.mbManager, f);
    const h = kq.hang.find((x: any) => x.id === P.w1Teacher.userId);
    assert(h?.baoCaoPh?.k === 'so' && h.baoCaoPh.muon >= 1, 'cột Báo cáo PH: ' + JSON.stringify(h?.baoCaoPh));
    const o = gv.oChiSoGv(P.mbManager, { ...f, gv: P.w1Teacher.userId, cot: 'bao-cao-ph' });
    const dong = o.rows.find((x: any) => x.dongViec?.href === `/hoc-vien/lop/${lop}?tab=bao-cao-ph&dot=${encodeURIComponent(ma)}`);
    assert(o.n === h.baoCaoPh.tong && dong?.dongViec.trangThai === 'muon' && dong.dongViec.treNgay === 1, 'panel cùng tập: ' + JSON.stringify(o.rows.map((x: any) => x.dongViec)));
    assert(!o.rows.some((x: any) => x.dongViec?.tab === 'cham'), 'không lẫn Chấm Test');
    const v = gv.oChiSoGv(P.mbManager, { ...f, gv: P.w1Teacher.userId, cot: 'viec-dung-han' });
    assert(!v.rows.some((x: any) => /bao-cao-ph/.test(x.dongViec?.href ?? '')), 'Báo cáo PH không vào số Việc');
    /* Danh sách (Excel + panel Chưa làm): dòng Báo cáo PH có cờ `bcph` — panel Chưa làm (dải bài + việc) bỏ qua. */
    const dsRow = gv.danhSachSoGv(P.mbManager, f).rows.find((x: any) => x.dongViec?.href === dong.dongViec.href);
    assert(dsRow?.dongViec.bcph === true && !o.rows.some((x: any) => !x.dongViec?.bcph), 'cờ bcph: ' + JSON.stringify(dsRow?.dongViec));
    /* Việc quá hạn / tự đóng 30 ngày chỉ đọc `loai = 'viec'` — dòng bcph không vào. */
    const qh = conn.prepare(`SELECT COUNT(*) n FROM nghia_vu WHERE loai = 'viec' AND khoa = ?`).get(khoa) as any;
    assert(qh.n === 0, 'không ghi thành loai viec');
  }));

  check('N231-7 · Báo cáo PH quá hạn > 7 ngày: Admin chi nhánh thấy ở Công việc (của mình); Head vẫn thấy; ≤ 7 ngày chưa nhắc', () => thu(() => {
    const { ma } = dotMoi(mo, han);
    const admin = nguoi('office_admin', 'MB');
    assert(admin, 'tiền đề: seed có Admin MB');
    const nhac = (p: any, ngay: string) => { cfg.setConfig('demo_date', ngay); xoaNho(); return mw.myWork(p).items.filter((x: any) => x.group === 'bc_ph_qua_han' && x.classId === lop && x.key.endsWith(`:${ma}`)); };
    assert(!nhac(admin, d.addDaysIso(han, 7)).length, '7 ngày chưa nhắc Admin');
    const a = nhac(admin, d.addDaysIso(han, 8));
    assert(a.length === 1 && a[0].mine && a[0].urgency === 'overdue', 'Admin: ' + JSON.stringify(a));
    const h = nhac(P.mbManager, d.addDaysIso(han, 8));
    assert(h.length === 1 && h[0].mine, 'Head vẫn có: ' + JSON.stringify(h));
    /* Admin chi nhánh khác không thấy lớp MB. */
    const khac = conn.prepare(`SELECT code FROM branches WHERE id != ? ORDER BY id LIMIT 1`).get(cn) as any;
    const adminKhac = khac ? nguoi('office_admin', khac.code) : null;
    if (adminKhac && !adminKhac.grants.some((g: any) => g.branchId === cn || g.branchId === null)) assert(!nhac(adminKhac, d.addDaysIso(han, 8)).length, 'Admin chi nhánh khác không thấy');
  }));
}
