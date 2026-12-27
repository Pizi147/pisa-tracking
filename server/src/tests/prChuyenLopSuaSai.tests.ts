/**
 * PHÉP KIỂM #8 bản rà 11/11 — Chuyển lớp sửa sai một bấm, bàn giao một phiếu (chủ SP "Theo hết 10 đề xuất"; G4-05…G4-08, G4-14):
 * Huỷ quyết định không cần lý do · "Ngay hôm nay" có Hoàn tác (em về y như trước — so CẢ DB) · một người nhiều môn = một việc bàn giao, môn của mình ghi "Viết" ·
 * ô "Lớp chuyển đến" cùng chi nhánh / cùng loại trước. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrChuyenLopSuaSaiTests(t: any) {
  const { check, assert, conn, P } = t;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const closeSys: any = await import('../cases/systemClose.ts');
  const banGiao: any = await import('../classes/banGiao.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const xbg: any = await import('../classes/xoaBanGiao.ts');
  const giaoViecSvc: any = await import('../worklist/giaoViec.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const { xepLopDich } = await import('../../../shared/domain/chuyenLop.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { TRAN_GHI_LO, TRAN_XOA_BAN_GIAO } = await import('./tocDoDuong.ts');
  const { xoaNho, soCauSql, soDongSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  console.log('\n#8 CHUYỂN LỚP SỬA SAI · Huỷ một bấm · Hoàn tác "Ngay hôm nay" · bàn giao một phiếu · xếp lớp chuyển đến');

  const thuLong = <T>(fn: () => T): T => { conn.exec('SAVEPOINT do_khong'); try { return fn(); } finally { conn.exec('ROLLBACK TO do_khong'); conn.exec('RELEASE do_khong'); xoaNho(); } };
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e.status ?? 500; } };
  const today = demoToday();
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const emCua = (code: string) => one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active'
    AND s.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho') ORDER BY e.student_id LIMIT 1`, lop(code)).id as number;
  /** Như POST /students/:id/transfer với tuần = hôm nay (cùng ghép hàm của route). */
  const chuyenNgay = (p: any, sid: number, den: string) => {
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(lop(den), enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, today, llt.tuCuoiKhoaCua(enr, today, undefined));
    const raLenh = () => lenh.raLenh(p, { lopNguonId: enr.class_id, boiCanh, tuanChung: today,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử chuyển ngay', mucTieu: 6.5 })] });
    return htcn.chuyenNgayCoHoanTac(p, sid, [enr.class_id, dich.id], raLenh, (x: any) => x.daChuyen.includes(sid));
  };
  const BO = new Set(['audit_logs', 'ghi_dao', 'notifications']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
  const khac = (a: Map<string, string>, b: Map<string, string>) => bang.filter((x) => a.get(x) !== b.get(x));

  check('CLSS-1 · Huỷ quyết định (G4-08): không lý do vẫn huỷ (ly_do_huy trống), hàng loạt cũng vậy; Khôi phục (Hoàn tác) trả lệnh về chờ', () => thu(() => {
    const ft = lop('MB FT 101');
    const [a, b] = all(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 2`, ft).map((r) => r.id as number);
    const tuan = llt.xemChuyenLop(P.mbManager, a).tuanChon[1];
    lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [a, b].map((s) => lenh.dongTuBody({ studentId: s, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử' })) });
    const id = (s: number) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, s)?.id as number | undefined;
    const la = id(a)!;
    lenh.huyLenh(P.mbManager, la);
    const l = one('SELECT trang_thai, ly_do_huy FROM lenh_chuyen_lop WHERE id = ?', la);
    assert(l.trang_thai === 'huy' && l.ly_do_huy === null, JSON.stringify(l));
    const kq = hl.chay(P.mbManager, { viec: 'khoi-phuc-lenh', studentIds: [a] });
    assert(kq.ok.length === 1 && id(a) === la, `Khôi phục: ${JSON.stringify(kq)}`);
    const k2 = hl.chay(P.mbManager, { viec: 'huy-lenh', studentIds: [b] });
    assert(k2.ok.length === 1 && !id(b), `hàng loạt không lý do: ${JSON.stringify(k2)}`);
  }));

  check('B3-11 · PR-08: mở lại lệnh chuyển lớp có sẵn — "việc tự giao" ghi BPXL đang giữ việc thật (giao lại), Bàn giao đã xác nhận nói rõ', () => thu(() => {
    const ft = lop('MB FT 101'), den = lop('MB FT 102');
    const a = one(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1`, ft).id as number;
    const tuan = llt.xemChuyenLop(P.mbManager, a).tuanChon[1];
    lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [lenh.dongTuBody({ studentId: a, huong: 'chuyen_lop', toClassId: den, lyDo: 'Thử' })] });
    const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, a);
    const v = one(`SELECT v.id, COALESCE(v.phu_trach_id, v.nguoi_luat) giu FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = ?`, l.id);
    assert(v, 'lệnh có việc Nhận thông tin');
    const khac = one(`SELECT id, full_name FROM users WHERE id != ? AND status = 'active' ORDER BY id LIMIT 1`, v.giu);
    conn.prepare('UPDATE viec_nhan_tin SET phu_trach_id = ? WHERE id = ?').run(khac.id, v.id);   // Head giao lại cho người khác
    conn.prepare('UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = ? WHERE id = ?').run(new Date().toISOString(), P.mbManager.userId, l.id);
    const g = llt.xemChuyenLop(P.mbManager, a, den).seGiao;
    assert(g.nhanTin === khac.full_name && g.banGiaoXong === true, JSON.stringify(g));
    assert(llt.xemChuyenLop(P.mbManager, a, lop('MB FT RF 12')).seGiao.banGiaoXong === false, 'lớp đích khác lệnh → tính như lệnh mới');
  }));
  for (const [ten, tu, den] of [['FT → FT', 'MB FT 101', 'MB FT 102'], ['FT → RF', 'MB FT 101', 'MB FT RF 12'], ['thường → thường', 'MB BE 03', 'MB BE 04'],
    ['thường → FT', 'MB BE 03', 'MB FT 101'], ['FT → thường', 'MB FT 102', 'MB BE 04']] as const) {
    check(`CLSS-2 · "Ngay hôm nay" ${ten} → Hoàn tác: HV về y như trước (so mọi bảng trừ nhật ký / chuông), chuông của HV gỡ; lần hai 409`, () => thu(() => {
      const sid = emCua(tu);
      const chuong0 = one(`SELECT COUNT(*) n FROM notifications WHERE entity_type = 'student' AND entity_id = ?`, sid).n;
      const truoc = chup();
      const r = chuyenNgay(P.mbManager, sid, den);
      assert(r.daChuyen.includes(sid) && r.dao, JSON.stringify(r));
      assert(one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).class_id === lop(den), 'đã sang lớp mới');
      xoaNho();
      htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao);
      const d = khac(truoc, chup());
      assert(!d.length, `còn khác sau Hoàn tác: ${d.join(', ')}`);
      assert(one(`SELECT COUNT(*) n FROM notifications WHERE entity_type = 'student' AND entity_id = ?`, sid).n === chuong0, 'chuông của HV');
      assert(ma(() => htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao)) === 409, 'Hoàn tác lần hai phải 409');
    }));
  }

  check('B-1 (N24 ③) · "Ngay hôm nay" đóng việc Phối hợp SOS chờ (Kết thúc lộ trình) → Hoàn tác trả việc về chờ, so cả bảng', () => thu(() => {
    const sid = emCua('MB FT 101');
    const luot = one('SELECT id, cycle_id FROM assessment_attempts WHERE student_id = ? AND cycle_id IS NOT NULL ORDER BY id LIMIT 1', sid);
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?, ?, 'b1_thu', 'pending', '2026-09-01T00:00:00Z')`).run(luot.id, sid);
    const pc = () => one("SELECT status, remove_reason_code FROM sos_coordination_actions WHERE kind = 'b1_thu' AND student_id = ?", sid);
    const truoc = chup();
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(lop('MB FT 102'), enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, today, llt.tuCuoiKhoaCua(enr, today, undefined));
    const r = htcn.chuyenNgayCoHoanTac(P.mbManager, sid, [enr.class_id, dich.id], () => {
      const kq = lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: today, dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử', mucTieu: 6.5 })] });
      closeSys.dongPhoiHopLoTrinh([luot.cycle_id], today);   // như `dongPhoiHopLoTrinh` của Lộ trình mới / Cuối khoá (luatLoTrinh)
      return kq;
    }, (x: any) => x.daChuyen.includes(sid));
    assert(pc().status === 'removed', 'tiền đề: việc Phối hợp đã đóng');
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao);
    assert(pc().status === 'pending' && pc().remove_reason_code === null, `Hoàn tác phải trả việc về chờ: ${JSON.stringify(pc())}`);
    const d = khac(truoc, chup());
    assert(!d.length, `còn khác sau Hoàn tác: ${d.join(', ')}`);
  }));

  check('CLSS-3 · Hoàn tác chuyển ngay: GVCN / QL chi nhánh khác 403; đã có thay đổi sau (đổi lớp lượt) → 409, không đảo nửa chừng; tuần sau không có `dao`', () => thu(() => {
    const sid = emCua('MB FT 101');
    const r = chuyenNgay(P.mbManager, sid, 'MB FT 102');
    assert(ma(() => htcn.hoanTacChuyenNgay(P.coreTeacher, sid, r.dao)) === 403, 'GVCN 403');
    assert(ma(() => htcn.hoanTacChuyenNgay(P.cpManager, sid, r.dao)) === 403, 'QL chi nhánh khác 403');
    assert(ma(() => htcn.hoanTacChuyenNgay(P.mbManager, sid + 1, r.dao)) === 404, 'HV khác 404');
    const luot = one(`SELECT id, class_id FROM assessment_attempts WHERE student_id = ? AND status = 'planned' AND class_id = ? LIMIT 1`, sid, lop('MB FT 102'));
    assert(luot, 'tiền đề: có lượt chưa thi đi theo HV');
    conn.prepare('UPDATE assessment_attempts SET updated_at = ? WHERE id = ?').run('2099-01-01T00:00:00Z', luot.id);
    assert(ma(() => htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao)) === 409, 'đã đổi sau → 409');
    assert(one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).class_id === lop('MB FT 102'), 'không đảo nửa chừng');
    const s2 = emCua('MB FT 101');
    const tuan = llt.xemChuyenLop(P.mbManager, s2).tuanChon[1];
    const enr = llt.lopHienTaiCua(s2);
    const r2 = htcn.chuyenNgayCoHoanTac(P.mbManager, s2, [enr.class_id, lop('MB FT 102')], () => lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh: 'giua-khoa', tuanChung: tuan,
      dongs: [lenh.dongTuBody({ studentId: s2, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Tuần sau' })] }), (x: any) => x.daChuyen.includes(s2));
    assert(!r2.dao && !one(`SELECT 1 x FROM ghi_dao WHERE loai = 'lenh.chuyen_ngay' AND doi_tuong_id = ?`, s2), 'lệnh tuần sau không chụp');
  }));

  check('CLSS-4 · bàn giao (G4-06, G4-07): GVCN dạy luôn môn → chỉ MỘT việc "Bàn giao" (không thêm "Bàn giao môn"); GVBM hai môn → MỘT việc "L · R"; phiếu ghi "Viết" cho môn của mình', () => thu(() => {
    const ft = lop('MB FT 101');
    const gvcn = one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, ft).id as number;
    const gv2 = one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND skill = 'speaking' AND status = 'active'`, ft).id as number;
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill IN ('listening', 'reading') AND status = 'active'`).run(gvcn, ft);
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill IN ('writing1', 'writing2') AND status = 'active'`).run(gv2, ft);
    xoaNho();
    const sid = emCua('MB FT 101');
    const tuan = llt.xemChuyenLop(P.mbManager, sid).tuanChon[1];
    lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử' })] });
    xoaNho();
    const vc = banGiao.viecBanGiao(gvcn).filter((v: any) => v.lopId === ft);
    assert(vc.length === 1 && vc[0].loai === 'gvcn', `GVCN: ${JSON.stringify(vc.map((v: any) => [v.loai, v.mon]))}`);
    const v2 = banGiao.viecBanGiao(gv2).filter((v: any) => v.lopId === ft);
    /* gv2 dạy W1 · W2 · S ở lớp nguồn (S có thể cùng GV ở lớp mới → không cần bàn giao): một việc gom mọi môn còn cần. */
    assert(v2.length === 1 && v2[0].tung?.length >= 2 && v2[0].mon === v2[0].tung.map((x: any) => x.mon).join(',') && v2[0].monNgan === v2[0].tung.map((x: any) => x.monNgan).join(' · '), `GV nhiều môn: ${JSON.stringify(v2)}`);
    /* Dải hồ sơ lớp + hồ sơ HV cùng luật: GVCN không có dải / nút "Bàn giao môn"; GV nhiều môn một dải, một nút mở mọi môn. */
    const pr = { phase: 'running', finalWeekStart: null, startWeekStart: null, totalWeeks: 16 };
    const dc = dai.daiLop(loadPrincipal(gvcn), ft, { pr, ft: true, ct: 'FT' });
    assert(dc.banGiao && dc.banGiaoMon.length === 0, `dải GVCN: ${JSON.stringify(dc.banGiaoMon)}`);
    const d2 = dai.daiLop(loadPrincipal(gv2), ft, { pr, ft: true, ct: 'FT' });
    assert(d2.banGiaoMon.length === 1 && d2.banGiaoMon[0].mon === v2[0].mon, `dải GV nhiều môn: ${JSON.stringify(d2.banGiaoMon)}`);
    const hc = dai.daiHocVien(loadPrincipal(gvcn), sid);
    assert(hc.nut.includes('ban-giao') && !hc.nut.includes('ban-giao-mon'), `hồ sơ HV GVCN: ${hc.nut}`);
    const h2 = dai.daiHocVien(loadPrincipal(gv2), sid);
    assert(h2.nut.includes('ban-giao-mon') && h2.mon.ma === v2[0].mon, `hồ sơ HV GV nhiều môn: ${JSON.stringify(h2.mon)}`);
    const ph = banGiao.phieuBanGiao(loadPrincipal(gvcn), { lopNguonId: ft });
    assert(JSON.stringify(ph.nguoiXem.monDay) === '["listening","reading"]' && ph.nguoiXem.monGhi.length === 5, JSON.stringify(ph.nguoiXem));
  }));

  check('CLSS-5 · "Lớp chuyển đến" (G4-05): cùng chi nhánh → cùng loại (FT cùng lộ trình) → mã theo số; không bỏ lớp nào', () => thu(() => {
    const x = (code: string, cn: number, ft: boolean, route: string | null, maCt: string | null = ft ? 'FT' : 'BE') => ({ code, chiNhanhId: cn, ft, route, ma: maCt });
    const ds = [x('CP FT 101', 2, true, 'LT1'), x('MB BE 03', 1, false, null), x('MB FT RF 12', 1, true, 'RF'), x('MB FT 110', 1, true, 'LT1'), x('MB FT 102', 1, true, 'LT1')];
    const xep = xepLopDich(ds, { chiNhanhId: 1, ft: true, route: 'LT1', ma: 'FT' }).map((l) => l.code);
    assert(xep.join() === 'MB FT 102,MB FT 110,MB FT RF 12,MB BE 03,CP FT 101', xep.join());
    const sid = emCua('MB FT 101');
    const lopDs = llt.lopDichChoChuyen(P.mbManager, sid).lop;
    const cn = one('SELECT branch_id b FROM classes WHERE id = ?', lop('MB FT 101')).b;
    const dauKhac = lopDs.findIndex((l: any) => l.chiNhanhId !== cn);
    assert(dauKhac === -1 || lopDs.slice(dauKhac).every((l: any) => l.chiNhanhId !== cn), 'cùng chi nhánh phải lên trước');
    assert(lopDs[0].ft && lopDs[0].route === 'LT1', JSON.stringify(lopDs[0]));
  }));

  check('CLSS-6 · đo câu SQL: chuyển ngay KHÔNG chụp vs CÓ chụp (FT → FT) · Hoàn tác', () => thu(() => {
    const sid = emCua('MB FT 101');
    xoaNho(); let s0 = soCauSql(); let d0 = soDongSql();
    const r = chayTrongRequest('POST', () => chuyenNgay(P.mbManager, sid, 'MB FT 102'));   // như lúc chạy thật: trong một request câu lặp không đọc lại
    const n = soCauSql() - s0, dong = soDongSql() - d0;
    xoaNho(); s0 = soCauSql(); d0 = soDongSql();
    htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao);
    const h = soCauSql() - s0, dh = soDongSql() - d0;
    const khong = thuLong(() => { const s2 = emCua('MB FT 101'); const enr = llt.lopHienTaiCua(s2); const dich = llt.lopDichHopLe(lop('MB FT 102'), enr.class_id);
      const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, today, llt.tuCuoiKhoaCua(enr, today, undefined));
      xoaNho(); const c0 = soCauSql(); const r0 = soDongSql();
      lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: today, dongs: [lenh.dongTuBody({ studentId: s2, huong, toClassId: dich.id, lyDo: 'Đo', mucTieu: 6.5 })] });
      return `${soCauSql() - c0} câu ${soDongSql() - r0} dòng`; });
    console.log(`    (đo: chuyển ngay KHÔNG chụp ${khong} · CÓ chụp ${n} câu ${dong} dòng · Hoàn tác ${h} câu ${dh} dòng)`);
    assert(n <= TRAN_GHI_LO.chuyenNgay && h <= TRAN_GHI_LO.hoanTacChuyenNgay, `${n} / ${h}`);
    assert(dong <= 2000 && dh <= 2000, `dòng ${dong} / ${dh} — vượt ngưỡng cảnh báo CLAUDE.md`);
  }));

  for (const [ten, tuanCua] of [['Ngay hôm nay', () => today], ['tuần sau', (sid: number) => llt.xemChuyenLop(P.mbManager, sid).tuanChon[1]]] as const) {
    check(`CLSS-7 · Duyệt đề xuất chuyển lớp (${ten}) → "Huỷ quyết định" của thẻ: thẻ về Chờ duyệt, HV + lệnh y như trước (so mọi bảng trừ nhật ký / chuông)`, () => thu(() => {
      const sid = emCua('MB FT 101');
      const tuan = (tuanCua as any)(sid);
      const gvcn = loadPrincipal(one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, lop('MB FT 101')).id);
      const { id } = lenh.guiDeXuatChuyenLop(gvcn, sid, { toClassId: lop('MB FT 102'), tuan, lyDo: 'Đổi lịch học' });
      xoaNho();
      const truoc = chup();
      yeuCau.duyetYeuCau(P.mbManager, id, { duLieu: { lopDichId: lop('MB FT 102'), tuan, lyDo: 'Đổi lịch học' } });
      const daSang = one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).class_id === lop('MB FT 102');
      assert(daSang === (ten === 'Ngay hôm nay'), `chuyển ngay: ${daSang}`);
      xoaNho();
      yeuCau.huyQuyetDinh(P.mbManager, id);
      /* N334 (PTA 23/12): dấu "Head đã huỷ" là khác duy nhất so với trước. */
      assert(one('SELECT loi_tu_duyet l FROM yeu_cau_duyet WHERE id = ?', id).l === 'Head đã huỷ', 'thẻ có dấu Head đã huỷ');
      const sau = chup();
      sau.set('yeu_cau_duyet', sau.get('yeu_cau_duyet')!.replace('"loi_tu_duyet":"Head đã huỷ"', '"loi_tu_duyet":null'));
      const d = khac(truoc, sau);
      assert(!d.length, `còn khác sau Huỷ quyết định: ${d.join(', ')}`);
    }));
  }

  check('CLSS-N153 · ô "Tạo Bàn giao" (chủ SP 07/12): tắt → lệnh không phiếu (hạn rỗng, không việc / dải Bàn giao, ghi môn 400); sửa không gửi cờ giữ tắt; bật lại có hạn; mặc định bật; vẫn cần quyền ra lệnh', () => thu(() => {
    const ft = lop('MB FT 101');
    const sid = emCua('MB FT 101');
    const tuan = llt.xemChuyenLop(P.mbManager, sid).tuanChon[1];
    const ra = (banGiao?: boolean, p = P.mbManager) => lenh.raLenh(p, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: tuan,
      dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử', ...(banGiao === undefined ? {} : { banGiao }) })] });
    const l = () => one(`SELECT id, han_gvcn, han_gvbm FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
    const viec = () => banGiao.viecBanGiao(null, null, [ft]).filter((v: any) => v.emIds.includes(sid)).length;
    /* Không quyền ra lệnh (GV lớp) → như cũ: không ghi được, có cờ hay không. */
    const gv = loadPrincipal(one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND is_core = 0 AND status = 'active'`, ft).id);
    assert(ma(() => ra(false, gv)) === 403, `GV không ra lệnh được: ${ma(() => ra(false, gv))}`);
    ra(false);
    const tat = l();
    assert(tat && tat.han_gvcn === null && tat.han_gvbm === null, `tắt → hạn rỗng: ${JSON.stringify(tat)}`);
    assert(viec() === 0, 'tắt → không việc Bàn giao');
    xoaNho();
    assert(dai.daiHocVien(P.mbManager, sid)?.banGiao === null, 'tắt → dải hồ sơ HV không phiếu');
    assert(ma(() => banGiao.ghiMon(P.mbManager, tat.id, 'reading', 'Thử ghi môn')) === 400, 'tắt → ghi môn 400');
    xoaNho();
    ra(undefined);   // sửa lệnh (vd trang khác) không gửi cờ → giữ tắt
    assert(l().han_gvcn === null, 'sửa không cờ giữ tắt');
    xoaNho();
    ra(true);
    assert(!!l().han_gvcn && !!l().han_gvbm, `bật lại → có hạn: ${JSON.stringify(l())}`);
    assert(viec() > 0, 'bật → có việc Bàn giao');
    xoaNho();
    lenh.huyLenh(P.mbManager, l().id);
    xoaNho();
    ra(undefined);   // lệnh mới không cờ → mặc định bật (như trước N153)
    assert(!!l().han_gvcn, 'mặc định bật');
  }));

  check('S3-L30 · bỏ tích "Cần bàn giao" (chủ SP 07/12): không tuyến việc — việc TVV đóng (system_khong_ban_giao), dòng Nhận thông tin rời bảng, chuông cho GVCN / TVV / BPXL; bật lại → việc mở lại', () => thu(() => {
    const ft = lop('MB FT 101');
    const sid = emCua('MB FT 101');
    const tuan = llt.xemChuyenLop(P.mbManager, sid).tuanChon[1];
    const ra = (bg: boolean) => { xoaNho(); lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: tuan,
      dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử', banGiao: bg })] }); xoaNho(); };
    const id = () => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid).id as number;
    const tvv = () => all(`SELECT trang_thai, bo_ly_do FROM viec_bao_ph WHERE lenh_chuyen_id = ?`, id());
    const nt = () => all(`SELECT d.mau FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = ? AND v.trang_thai = 'mo' AND (d.mau IS NULL OR d.mau <> 'x')`, id()).length;
    const chuong = () => all(`SELECT user_id, body FROM notifications WHERE dedup_key = ?`, `cl-khong-bg:${id()}`);
    ra(false);
    assert(tvv().length === 0 && nt() === 0, `tắt từ đầu → không việc: ${JSON.stringify(tvv())} · nt ${nt()}`);
    const c = chuong();
    assert(c.length >= 2 && c.every((x) => x.body.includes('không cần bàn giao')), `tắt → chuông GVCN / TVV / BPXL: ${JSON.stringify(c)}`);
    assert(!c.some((x) => x.user_id === P.mbManager.id), 'người ra lệnh không tự nhận chuông');
    ra(true);
    assert(tvv().some((v) => v.trang_thai === 'mo') && nt() > 0, `bật → có việc TVV + Nhận thông tin: ${JSON.stringify(tvv())} · nt ${nt()}`);
    ra(false);
    assert(tvv().every((v) => v.trang_thai === 'bo' && v.bo_ly_do === 'system_khong_ban_giao'), `tắt lại → việc TVV đóng: ${JSON.stringify(tvv())}`);
    assert(nt() === 0, 'tắt lại → rời bảng Nhận thông tin');
    assert(chuong().length === c.length, 'chuông không nhân bản khi sửa lệnh');
    ra(true);
    assert(tvv().some((v) => v.trang_thai === 'mo'), `bật lại → việc TVV mở lại: ${JSON.stringify(tvv())}`);
  }));

  check('CLSS-N153 ③ · Xoá việc Bàn giao (chủ SP 07/12): chuyển lớp → lệnh chưa xác nhận về không phiếu, Hoàn tác (Thùng rác) trả lại; đổi GV → huỷ phiếu, khôi phục; chỉ Head / QT; sửa sau khi xoá → không khôi phục', () => thu(() => {
    const ft = lop('MB FT 101');
    const sid = emCua('MB FT 101');
    lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: llt.xemChuyenLop(P.mbManager, sid).tuanChon[1],
      dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử' })] });
    const l = () => one(`SELECT id, han_gvcn FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
    const viec = () => { xoaNho(); return banGiao.viecBanGiao(null, null, [ft]).filter((v: any) => v.emIds.includes(sid)).length; };
    const han = l().han_gvcn;
    assert(!!han && viec() > 0, 'có việc trước khi xoá');
    const gv = loadPrincipal(one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND is_core = 0 AND status = 'active'`, ft).id);
    assert(ma(() => xbg.xoaBanGiao(gv, 'ban_giao', ft)) === 403, 'GV không xoá được');
    xoaNho(); let c0 = soCauSql();
    const { thungRacId } = xbg.xoaBanGiao(P.mbManager, 'ban_giao', ft);
    const cauXoa = soCauSql() - c0;
    assert(l().han_gvcn === null && viec() === 0, `xoá → không phiếu, không việc: ${JSON.stringify(l())}`);
    assert(ma(() => xbg.xoaBanGiao(P.mbManager, 'ban_giao', ft)) === 400, 'xoá lần hai → 400');
    assert(ma(() => rac.khoiPhucRac(gv, thungRacId)) === 403, 'GV không khôi phục được');
    xoaNho(); c0 = soCauSql();
    rac.khoiPhucRac(P.mbManager, thungRacId);
    const cauKp = soCauSql() - c0;
    console.log(`    đo N153 ③: xoá ${cauXoa} câu · khôi phục ${cauKp} câu`);
    assert(cauXoa <= TRAN_XOA_BAN_GIAO.xoa && cauKp <= TRAN_XOA_BAN_GIAO.khoiPhuc, `xoá ${cauXoa} · khôi phục ${cauKp} câu > trần`);
    assert(l().han_gvcn === han && viec() > 0, `Hoàn tác → phiếu + việc trở lại: ${JSON.stringify(l())}`);
    /* Xoá rồi bật lại "Tạo Bàn giao" ở quyết định → mục Thùng rác không ghi đè. */
    const t2 = xbg.xoaBanGiao(P.admin, 'ban_giao', ft).thungRacId;
    conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = ?, sua_luc = ? WHERE id = ?`).run(han, '2099-01-01', l().id);
    assert(ma(() => rac.khoiPhucRac(P.mbManager, t2)) === 409, 'đã sửa sau khi xoá → 409');
    /* Đổi GV: phiếu 'mo' → 'huy' → khôi phục 'mo'. */
    const gvcn = one(`SELECT user_id id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, ft).id;
    const bgId = Number(conn.prepare(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?,?,?,?,?, 'mo', ?, ?)`)
      .run(ft, gvcn, gvcn, '2026-09-14', '2026-09-20', '2026-09-14T00:00:00Z', 1).lastInsertRowid);
    const tt = () => one('SELECT trang_thai FROM ban_giao_gv WHERE id = ?', bgId).trang_thai;
    const t3 = xbg.xoaBanGiao(P.mbManager, 'ban_giao_gv', bgId).thungRacId;
    assert(tt() === 'huy', 'đổi GV: xoá → huy');
    rac.khoiPhucRac(P.mbManager, t3);
    assert(tt() === 'mo', 'đổi GV: khôi phục → mo');
  }));

  check('CLSS-N189 · Xoá việc Bàn giao môn (chủ SP 10/12): bỏ các môn của việc khỏi phiếu em chưa ghi (việc GVCN giữ), chỉ Head / QT, Hoàn tác trả lại, sửa sau khi xoá → 409', () => thu(() => {
    const ft = lop('MB FT 101');
    const sid = emCua('MB FT 101');
    lenh.raLenh(P.mbManager, { lopNguonId: ft, boiCanh: 'giua-khoa', tuanChung: llt.xemChuyenLop(P.mbManager, sid).tuanChon[1],
      dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: lop('MB FT 102'), lyDo: 'Thử' })] });
    const ds = () => { xoaNho(); return banGiao.viecBanGiao(null, null, [ft]).filter((v: any) => v.emIds.includes(sid)); };
    const mon = () => ds().filter((v: any) => v.loai === 'gvbm');
    const v0 = mon()[0];
    assert(!!v0 && ds().some((v: any) => v.loai === 'gvcn'), `có việc GVBM + GVCN trước khi xoá: ${JSON.stringify(ds())}`);
    const m0 = v0.mon.split(',')[0];
    const khung = giaoViecSvc.moBanGiaoMon(P.mbManager, { lopId: ft, mon: m0 }).id as number;
    const gv = loadPrincipal(v0.userId);
    assert(ma(() => xbg.xoaBanGiao(gv, 'ban_giao_mon', khung)) === 403, 'GV không xoá được');
    const conMon = mon().filter((v: any) => !v.mon.split(',').includes(m0)).length;
    xoaNho(); const c0 = soCauSql();
    const { thungRacId } = xbg.xoaBanGiao(P.mbManager, 'ban_giao_mon', khung);
    const cauXoa = soCauSql() - c0;
    console.log(`    đo N189: xoá Bàn giao môn ${cauXoa} câu`);
    assert(cauXoa <= TRAN_XOA_BAN_GIAO.xoaMon, `xoá Bàn giao môn ${cauXoa} câu > trần`);
    assert(mon().length === conMon && ds().some((v: any) => v.loai === 'gvcn'), `xoá → hết việc môn ${v0.mon}, GVCN còn: ${JSON.stringify(ds())}`);
    assert(ma(() => xbg.xoaBanGiao(P.mbManager, 'ban_giao_mon', khung)) === 400, 'xoá lần hai → 400');
    rac.khoiPhucRac(P.mbManager, thungRacId);
    assert(mon().some((v: any) => v.mon === v0.mon), `Hoàn tác → việc môn trở lại: ${JSON.stringify(mon())}`);
    const t2 = xbg.xoaBanGiao(P.admin, 'ban_giao_mon', khung).thungRacId;
    conn.prepare(`UPDATE lenh_chuyen_lop SET sua_luc = ? WHERE student_id = ? AND trang_thai = 'cho'`).run('2099-01-01', sid);
    assert(ma(() => rac.khoiPhucRac(P.mbManager, t2)) === 409, 'đã sửa phiếu sau khi xoá → 409');
  }));
}
