/**
 * PR-11 (rà toàn web 16/12 — `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md`): ghi đồng thời — so-và-đổi, không đè im lặng.
 * K10-01 Báo cáo PH · B4-05 Sửa cả lớp (+ Hoàn tác không xoá sửa của người khác) · B4-11 Khai bậc lô. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrRaPr11Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  const bc: any = await import('../classes/baoCaoPh.ts');
  const suaCaLop: any = await import('../classes/suaCaLop.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nc;
  const { TRAN_GHI_DONG_THOI } = await import('./tocDoDuong.ts');
  console.log('\nPR-11 · Ghi đồng thời: Báo cáo PH · Sửa cả lớp · Khai bậc lô — người sau lưu ô đã đổi → 409, không đè');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): { status: number | null; msg: string } => {
    try { fn(); return { status: null, msg: 'không ném' }; } catch (e: any) { return { status: e?.status ?? null, msg: String(e?.message ?? e) }; }
  };
  const ten = (p: any) => get('SELECT full_name FROM users WHERE id = ?', p.userId).full_name as string;
  const lop = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const emFt = (n: number): number[] => (conn.prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      WHERE e.class_id = ? AND s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT ?`).all(lop, n) as any[]).map((x) => x.id);

  check('PR11-1 · baoCaoPhHaiNguoiLuu (K10-01): người sau lưu ô đã bị đổi → 409 "<tên> vừa sửa, tải lại?", không đè; gửi lại với mốc mới thì lưu', () => thu(() => {
    const A = P.coreTeacher, B = P.mbManager;   // GVCN viết Chung · Head viết hộ
    const trang = bc.trangBaoCaoPh(A, lop, null);
    const sid = trang.em[0].id as number;
    const o = { dot: trang.dot, phan: 'chung', studentId: sid };
    const cu = get('SELECT sua_luc FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?', trang.dot, sid, 'chung')?.sua_luc ?? null;
    /* Hai người cùng mở ô (cùng mốc `cu`); A lưu trước. */
    const ra = bc.luuBaoCaoPh(A, lop, { ...o, muc: {}, chu: 'Chữ của GVCN', suaLuc: cu });
    xoaNho();
    const e = loi(() => bc.luuBaoCaoPh(B, lop, { ...o, muc: {}, chu: 'Chữ của Head', suaLuc: cu }));
    assert(e.status === 409 && e.msg === `${ten(A)} vừa sửa, tải lại?`, JSON.stringify(e));
    assert(get('SELECT chu FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?', trang.dot, sid, 'chung').chu === 'Chữ của GVCN', 'không đè chữ GVCN');
    /* Tự lưu nối tiếp của chính A (mốc vừa trả) không vướng; B tải lại (mốc mới) rồi lưu được. */
    xoaNho();
    const ra2 = bc.luuBaoCaoPh(A, lop, { ...o, muc: {}, chu: 'Chữ của GVCN 2', suaLuc: ra.suaLuc });
    xoaNho();
    bc.luuBaoCaoPh(B, lop, { ...o, muc: {}, chu: 'Chữ của Head', suaLuc: ra2.suaLuc });
    assert(get('SELECT chu FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?', trang.dot, sid, 'chung').chu === 'Chữ của Head', 'sau tải lại lưu được');
  }));

  check('PR11-2 · suaCaLopKhongDe (B4-05): ô người khác vừa đổi → xem trước báo tại ô, lưu 409, không đè; Hoàn tác giữ ô người khác sửa sau', () => thu(() => {
    const A = P.mbManager, B = P.admin;
    const [x, y, z] = emFt(3);
    const goc = new Map((suaCaLop.duLieuSuaCaLop(A, lop).rows as any[]).map((r) => [r.studentId, r]));
    const tenX = goc.get(x).fullName as string;
    xoaNho();
    suaCaLop.luuSuaCaLop(B, lop, { rows: [{ studentId: x, fullName: 'PR11 B đổi', cu: { fullName: tenX } }] });
    xoaNho();
    const rowsA = [{ studentId: x, fullName: 'PR11 A đổi', cu: { fullName: tenX } }];
    const xt = suaCaLop.xemTruocSuaCaLop(A, lop, { rows: rowsA });
    const vd = xt.rows[0].issues.find((i: any) => i.field === 'fullName');
    assert(vd?.muc === 'loi' && vd.message === `${ten(B)} vừa sửa, tải lại?` && vd.xungDot === true, JSON.stringify(xt.rows[0]));
    xoaNho();
    const e = loi(() => suaCaLop.luuSuaCaLop(A, lop, { rows: rowsA }));
    assert(e.status === 409 && e.msg.includes(`${ten(B)} vừa sửa, tải lại?`), JSON.stringify(e));
    assert(get('SELECT full_name FROM students WHERE id = ?', x).full_name === 'PR11 B đổi', 'không đè tên B đổi');

    /* Hoàn tác: A sửa y, z; B sửa y sau A; A Hoàn tác (gửi giá trị trước, `cu` = giá trị A đã lưu) → y giữ bản B, z về cũ. */
    const tenY = goc.get(y).fullName as string, tenZ = goc.get(z).fullName as string;
    xoaNho();
    suaCaLop.luuSuaCaLop(A, lop, { rows: [{ studentId: y, fullName: 'PR11 A y', cu: { fullName: tenY } }, { studentId: z, fullName: 'PR11 A z', cu: { fullName: tenZ } }] });
    xoaNho();
    suaCaLop.luuSuaCaLop(B, lop, { rows: [{ studentId: y, fullName: 'PR11 B sau A', cu: { fullName: 'PR11 A y' } }] });
    xoaNho();
    const ht = suaCaLop.luuSuaCaLop(A, lop, { hoanTac: true, rows: [
      { studentId: y, fullName: tenY, cu: { fullName: 'PR11 A y' } }, { studentId: z, fullName: tenZ, cu: { fullName: 'PR11 A z' } }] });
    assert(get('SELECT full_name FROM students WHERE id = ?', y).full_name === 'PR11 B sau A', 'Hoàn tác không xoá sửa của B');
    assert(get('SELECT full_name FROM students WHERE id = ?', z).full_name === tenZ, 'z về tên cũ');
    assert(ht.daSua === 1 && ht.giu === 1, JSON.stringify(ht));
  }));

  check('PR11-3 · khaiBacLoKhongDe (B4-11): em người khác vừa khai sau khi mở bảng → em đó 409 "<tên> vừa sửa, tải lại?", bậc giữ; em khác vẫn lưu', () => thu(() => {
    const A = P.mbManager, B = P.admin;
    const bang = lo.loYThucLop(A, lop);
    const chua = (bang.em as any[]).filter((e) => e.capBac.duoc && e.capBac.khai === null && !e.capBac.cho);
    assert(chua.length >= 2, 'cần hai em chưa khai');
    const [x, y] = chua;
    xoaNho();
    const rb = lo.loCapBac(B, lop, { em: [{ studentId: y.studentId, bac: 2, luc: null }] });
    assert(rb.em[0].ok, JSON.stringify(rb));
    xoaNho();
    const r = lo.loCapBac(A, lop, { em: [{ studentId: x.studentId, bac: 1, luc: x.capBac.luc }, { studentId: y.studentId, bac: 1, luc: y.capBac.luc }] });
    const kq = (sid: number) => r.em.find((e: any) => e.studentId === sid);
    assert(kq(x.studentId).ok, JSON.stringify(kq(x.studentId)));
    assert(!kq(y.studentId).ok && kq(y.studentId).ma === 409 && kq(y.studentId).loi.chu === `${ten(B)} vừa sửa, tải lại?`, JSON.stringify(kq(y.studentId)));
    assert(get('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?', y.studentId).bac === 2, 'bậc B khai giữ nguyên');
    /* Tải lại (mốc mới) rồi gửi lại → lưu được. */
    xoaNho();
    const moi = (lo.loYThucLop(A, lop).em as any[]).find((e) => e.studentId === y.studentId);
    xoaNho();
    const r2 = lo.loCapBac(A, lop, { em: [{ studentId: y.studentId, bac: 1, luc: moi.capBac.luc }] });
    assert(r2.em[0].ok && get('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?', y.studentId).bac === 1, JSON.stringify(r2));
  }));

  check('PR11-4 · tốc độ: so-và-đổi không thêm câu đọc ở đường lưu thường (tocDoDuong TRAN_GHI_DONG_THOI); câu tên người sửa chỉ khi xung đột', () => {
    const { soCauSql, soDongSql, trongBoNho } = nc;
    /* Mỗi lần đo trong giao dịch riêng rồi cuộn lại — cùng trạng thái đầu cho đường cũ (không mốc) và đường mới (có mốc). */
    const dem = (fn: () => unknown) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); const c0 = soCauSql(), d0 = soDongSql(); trongBoNho(fn); return { cau: soCauSql() - c0, dong: soDongSql() - d0 }; }
      finally { conn.exec('ROLLBACK'); xoaNho(); } };
    const A = P.coreTeacher, M = P.mbManager;
    const trang = bc.trangBaoCaoPh(A, lop, null); xoaNho();
    const sid = trang.em[0].id as number;
    const o = { dot: trang.dot, phan: 'chung', studentId: sid, muc: {}, chu: 'PR11 đo' };
    const moc = get('SELECT sua_luc FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?', trang.dot, sid, 'chung')?.sua_luc ?? null;
    const bcCu = dem(() => bc.luuBaoCaoPh(A, lop, o)), bcMoi = dem(() => bc.luuBaoCaoPh(A, lop, { ...o, suaLuc: moc }));
    const [x] = emFt(1);
    const tenX = (suaCaLop.duLieuSuaCaLop(M, lop).rows as any[]).find((r) => r.studentId === x).fullName as string; xoaNho();
    const scCu = dem(() => suaCaLop.luuSuaCaLop(M, lop, { rows: [{ studentId: x, fullName: 'PR11 đo' }] }));
    const scMoi = dem(() => suaCaLop.luuSuaCaLop(M, lop, { rows: [{ studentId: x, fullName: 'PR11 đo', cu: { fullName: tenX } }] }));
    const scXd = dem(() => suaCaLop.xemTruocSuaCaLop(M, lop, { rows: [{ studentId: x, fullName: 'PR11 đo', cu: { fullName: 'tên khác' } }] }));
    const em0 = (lo.loYThucLop(M, lop).em as any[]).find((e) => e.capBac.duoc && e.capBac.khai === null && !e.capBac.cho); xoaNho();
    const lbCu = dem(() => lo.loCapBac(M, lop, { em: [{ studentId: em0.studentId, bac: 1 }] }));
    const lbMoi = dem(() => lo.loCapBac(M, lop, { em: [{ studentId: em0.studentId, bac: 1, luc: em0.capBac.luc }] }));
    const kq = { bcCu, bcMoi, scCu, scMoi, scXd, lbCu, lbMoi };
    console.log(`      (đo: ${JSON.stringify(kq)})`);
    const T = TRAN_GHI_DONG_THOI;
    assert(bcMoi.cau <= bcCu.cau && scMoi.cau <= scCu.cau && lbMoi.cau <= lbCu.cau, `so-và-đổi thêm câu: ${JSON.stringify(kq)}`);
    assert(bcMoi.cau <= T.baoCaoPh.cau && bcMoi.dong <= T.baoCaoPh.dong && scMoi.cau <= T.suaCaLop.cau && scMoi.dong <= T.suaCaLop.dong
      && scXd.cau <= T.xemTruocXungDot.cau && scXd.dong <= T.xemTruocXungDot.dong && lbMoi.cau <= T.capBacLo.cau && lbMoi.dong <= T.capBacLo.dong,
      `vượt trần: ${JSON.stringify(kq)} > ${JSON.stringify(T)}`);
  });
}
