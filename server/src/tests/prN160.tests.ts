/**
 * PHÉP KIỂM N160 (chủ SP 09/12, sửa N91 "việc con hiện ngay"): SOS chốt → chỉ việc chính + bước GVCN "Chọn phối hợp" (hạn 5 ngày); xác nhận danh sách mới sinh việc
 * con của phương án được chọn (+ hai phần Meeting, việc TVV), hạn tính từ lúc xác nhận; phương án bỏ = "Không chọn" (không phải bước, máy không hồi); bỏ hết = việc chính
 * tự xong; "Thêm phương án" / Khôi phục thêm lại; trước xác nhận người sau không dòng / hạn; SOS về tạm thì bước chọn bỏ theo cách sẵn có; lượt trước N160 giữ nguyên.
 * Bộ kiểm cũ chạy với `TU_CHON.bat = true` (run.ts) — ở đây tắt tại chỗ.
 */
export async function runPrN160Tests(t: any) {
  const { check, assert, conn, TODAY, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const ph: any = await import('../yThuc/phoiHop.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const { resultOf, kckCuaLuot } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { TRAN_CHON } = await import('./tocDoDuong.ts') as any;
  const giao: any = await import('../worklist/giaoViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const n166: any = await import('../migrate/prN166.ts');
  console.log('\nN160 · SOS chốt → bước GVCN "Chọn phối hợp"');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => {
    conn.exec('BEGIN IMMEDIATE'); ph.TU_CHON.bat = false;
    try { xoaNho(); fn(); } finally { ph.TU_CHON.bat = true; conn.exec('ROLLBACK'); xoaNho(); }
  };
  const ma = (fn: () => unknown): number => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };

  /* Lượt Mock FT có SOS thật (theo điểm, không KCK), em có GVCN + TVV, danh sách có Trao đổi gia đình + Meeting CX — chọn MỘT lần, dùng lại. */
  const ung = all(`SELECT a.* , e.class_id AS lop,
      (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
     JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
      AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id`);
  const luot = ung.find((a) => {
    const r = resultOf(a);
    if (!r.sosLevel || r.kckDuoi || kckCuaLuot(a)) return false;
    const ds = d.sosCoordinationFor(a.attempt_no, r.sosLevel, null, undefined) as string[];
    return ds.includes('talk_family') && ds.some(d.laMeetingCx) && ds.length >= 3;
  });
  assert(luot, 'seed: cần lượt Mock FT SOS có Trao đổi gia đình + Meeting CX');
  const gv = loadPrincipal(luot.gvcn);

  /** Xoá việc phối hợp cũ của lượt rồi đồng bộ như lúc SOS chốt (máy thật: cờ tắt). */
  const lenSos = (muc = resultOf(luot).sosLevel) => {
    for (const x of all('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', luot.id)) {
      conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(x.id);
      conn.prepare('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?').run(x.id);
    }
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(luot.id);
    conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(luot.id);
    xoaNho();
    ph.syncSosCoordination(luot, muc);
    xoaNho();
    return get(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?`, luot.id, d.KIND_CHON_PHOI_HOP);
  };
  const dong = () => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', luot.id);
  const conCua = () => dong().filter((x) => !d.laChonPhoiHop(x.kind));
  const soViecSau = () => get(`SELECT (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ?1 AND mp.trang_thai = 'mo')
      + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ?1 AND v.trang_thai = 'mo') n`, luot.id).n as number;

  check('N160-1 · SOS chốt: CHỈ bước "Chọn phối hợp" (GVCN, hạn 5 ngày) — không việc con, không phần Meeting / việc TVV; Công việc GVCN có bước dưới việc chính', () => thu(() => {
    const c = lenSos();
    assert(c?.status === 'pending' && c.preset === 1, `bước chọn: ${JSON.stringify(c)}`);
    assert(!conCua().length, `đã có việc con trước xác nhận: ${JSON.stringify(conCua().map((x) => x.kind))}`);
    assert(soViecSau() === 0, 'người sau (TVV / BPXL / CX) đã có việc trước xác nhận');
    const han = d.hanPhoiHop(c.kind, c.created_at, null, c.pb_moc);
    assert(han === d.addDaysIso(d.ngayTheoGioVN(c.created_at), d.HAN_SOS_CON_NGAY - 1), `hạn bước chọn: ${han}`);
    const cv = cha.chaCuaLuot([luot.id]).get(luot.id);
    assert(cv?.trangThai === 'mo' && cv.han === han, `việc chính: ${JSON.stringify({ tt: cv?.trangThai, han: cv?.han })}`);
    xoaNho();
    const it = ((myWork(gv, {}) as any).items ?? []).find((i: any) => i.key === `phoi_hop_viec:${c.id}`);
    assert(it && it.chaSos === luot.id && /^Chọn phối hợp/.test(it.tieuDe), `Công việc GVCN: ${JSON.stringify(it)}`);
  }));

  check('N160-2 · GVCN xác nhận cả danh sách: việc con pending (hạn từ lúc xác nhận) + hai phần Meeting + việc TVV; bước chọn xong; lịch sử việc chính', () => thu(() => {
    const c = lenSos();
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run(`${d.addDaysIso(TODAY, -3)}T03:00:00.000Z`, c.id);   // chọn sau 3 ngày
    xoaNho();
    const xem = ph.xemChonPhoiHop(gv, c.id);
    const ds = xem.phuongAn.map((x: any) => x.kind);
    assert(ds.length >= 3 && xem.phuongAn.every((x: any) => x.ten && x.buoc.length), `phương án: ${JSON.stringify(xem.phuongAn)}`);
    ph.chonPhoiHop(gv, c.id, { chon: ds, updatedAt: c.updated_at ?? null });
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', c.id).status === 'done', 'bước chọn chưa xong');
    const con = conCua();
    assert(con.length === ds.length && con.every((x) => x.status === 'pending' && x.preset === 1), `việc con: ${JSON.stringify(con.map((x) => [x.kind, x.status]))}`);
    assert(soViecSau() >= 3, `phần Meeting + việc TVV chưa sinh: ${soViecSau()}`);
    const cv = cha.chaCuaLuot([luot.id]).get(luot.id);
    const hanCon = d.hanPhoiHop(con[0].kind, con[0].created_at, null, con[0].pb_moc);
    assert(cv.han === d.addDaysIso(d.ngayTheoGioVN(con[0].created_at), d.HAN_SOS_CON_NGAY - 1) && hanCon >= cv.han, `hạn việc chính theo lúc xác nhận (L03): ${cv.han} · con ${hanCon}`);
    assert(cv.lichSu.some((l: any) => l.truong === 'chon_phoi_hop' && !l.cu && l.moi), `lịch sử: ${JSON.stringify(cv.lichSu)}`);
  }));

  check('N160-3 · bỏ một phương án: dòng "Không chọn" (không bước Tuyến, không phần sau); "Thêm phương án" / Khôi phục thêm lại với hạn mới + bước phụ thuộc', () => thu(() => {
    const c = lenSos();
    const ds = ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind) as string[];
    const cx = ds.find(d.laMeetingCx)!;
    ph.chonPhoiHop(gv, c.id, { chon: ds.filter((k) => k !== cx && k !== 'talk_family') });
    xoaNho();
    const bo = conCua().filter((x) => x.status === 'removed');
    assert(bo.length === 2 && bo.every((x) => x.remove_reason_code === d.LY_DO_KHONG_CHON), `bỏ: ${JSON.stringify(bo)}`);
    assert(soViecSau() === 0, 'phương án bỏ vẫn sinh việc sau');
    const buoc = tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[];
    assert(!buoc.some((b) => b.trangThai === 'bo' || /Không chọn/.test(JSON.stringify(b))), `Tuyến còn bước bỏ lúc chọn: ${JSON.stringify(buoc.map((b) => [b.ten, b.trangThai]))}`);
    assert(buoc[0] && /chọn phối hợp/i.test(buoc[0].ten), `bước đầu Tuyến: ${buoc[0]?.ten}`);
    const cxRow = bo.find((x) => x.kind === cx)!;
    ph.addCoordination(gv, luot.id, { kind: cx });
    xoaNho();
    const hoi = get('SELECT * FROM sos_coordination_actions WHERE id = ?', cxRow.id);
    assert(hoi.status === 'pending' && !hoi.remove_reason_code, `Thêm phương án chưa hồi: ${JSON.stringify(hoi)}`);
    assert(all("SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'", cxRow.id).length === 2, 'Thêm Meeting CX chưa sinh hai phần');
    const tf = bo.find((x) => x.kind === 'talk_family')!;
    ph.moLaiCoordination(gv, tf.id);
    xoaNho();
    assert(get("SELECT trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ?", tf.id)?.trang_thai === 'mo', 'Khôi phục Trao đổi gia đình chưa sinh việc TVV');
    assert(all("SELECT 1 FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'them_phuong_an'", luot.id).length === 2, 'thiếu lịch sử thêm lại');
  }));

  check('N160-4 · bỏ hết = việc chính tự xong (không dòng Công việc), có lịch sử', () => thu(() => {
    const c = lenSos();
    ph.chonPhoiHop(gv, c.id, { chon: [] });
    xoaNho();
    assert(conCua().every((x) => x.status === 'removed' && x.remove_reason_code === d.LY_DO_KHONG_CHON), 'còn việc con chưa bỏ');
    const cv = cha.chaCuaLuot([luot.id]).get(luot.id);
    assert(cv?.trangThai === 'tu_xong', `việc chính: ${cv?.trangThai}`);
    assert(!cha.dongChaCongViec([luot.lop], true).some((x: any) => x.attemptId === luot.id), 'việc chính còn ở Công việc');
    assert(cv.lichSu.some((l: any) => l.truong === 'chon_phoi_hop' && l.cu && !l.moi), 'thiếu lịch sử "bỏ hết"');
  }));

  check('N160-5 · chặn: thêm việc trước khi chọn · xác nhận / bỏ / mở lại bước chọn · chọn hai lần · mã lạ · bản cũ · người không quyền', () => thu(() => {
    const c = lenSos();
    assert(ma(() => ph.addCoordination(gv, luot.id, { kind: 'talk_family' })) === 400, 'thêm việc trước khi chọn không bị chặn');
    assert(ma(() => ph.confirmCoordination(gv, c.id, { performedOn: TODAY, note: 'x'.repeat(40) })) === 400, 'xác nhận tay bước chọn');
    assert(ma(() => ph.removeCoordination(gv, c.id, { reasonCode: 'not_needed' })) === 400, 'bỏ bước chọn');
    assert(ma(() => ph.chonPhoiHop(gv, c.id, { chon: ['khong_co'] })) === 409, 'mã lạ');
    assert(ma(() => ph.chonPhoiHop(gv, c.id, { chon: 'talk_family' })) === 400, 'chon không phải mảng');
    assert(ma(() => ph.chonPhoiHop(gv, c.id, { chon: [], updatedAt: 'cu' })) === 409, 'bản cũ');
    const tvv = loadPrincipal(get('SELECT consultant_user_id u FROM students WHERE id = ?', luot.student_id).u);
    assert(ma(() => ph.chonPhoiHop(tvv, c.id, { chon: [] })) === 403, 'TVV chọn được');
    ph.chonPhoiHop(gv, c.id, { chon: [] });
    assert(ma(() => ph.chonPhoiHop(gv, c.id, { chon: [] })) === 409, 'chọn lần hai');
    assert(ma(() => ph.moLaiCoordination(gv, c.id)) === 400, 'mở lại bước chọn');
  }));

  check('N160-6 · SOS về tạm khi chưa chọn → bước chọn bỏ (hệ thống); SOS lại → bước hồi, hạn tính lại; chưa sinh việc con', () => thu(() => {
    const c = lenSos();
    ph.syncSosCoordination(luot, 0);
    xoaNho();
    const bo = get('SELECT * FROM sos_coordination_actions WHERE id = ?', c.id);
    assert(bo.status === 'removed' && bo.remove_reason_code === 'system_sos_changed', `SOS hết: ${JSON.stringify(bo)}`);
    assert(!cha.chaCuaLuot([luot.id]).has(luot.id), 'SOS tạm vẫn có việc chính');
    ph.syncSosCoordination(luot, resultOf(luot).sosLevel);
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', c.id).status === 'pending' && !conCua().length, 'SOS lại: bước chọn chưa hồi / sinh việc con');
  }));

  check('N160-7 · lượt chốt TRƯỚC N160 (đã có việc con, không bước chọn): đồng bộ như cũ — không thêm bước chọn', () => thu(() => {
    ph.TU_CHON.bat = true;
    lenSos();
    ph.TU_CHON.bat = false;
    const truoc = dong().length;
    ph.syncSosCoordination(luot, resultOf(luot).sosLevel);
    xoaNho();
    assert(!dong().some((x) => d.laChonPhoiHop(x.kind)) && dong().length === truoc, 'lượt cũ bị thêm bước chọn');
  }));

  check('N160-9 · L07 Hoàn tác ngắn sau Xác nhận: xoá việc con / phần Meeting / việc TVV vừa sinh, bước về "chờ chọn" (hạn cũ); người khác / quá giờ / đã có người làm → 409, giữ nguyên', () => thu(() => {
    const c = lenSos();
    const moCoi = () => get(`SELECT COUNT(*) n FROM viec_theo_doi WHERE (loai = 'meeting' AND ref_id NOT IN (SELECT id FROM meeting_phan)) OR (loai = 'bao_ph' AND ref_id NOT IN (SELECT id FROM viec_bao_ph))`).n;
    const moCoiTruoc = moCoi();
    const ds = ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind) as string[];
    const kq = ph.chonPhoiHop(gv, c.id, { chon: ds.slice(1) });
    assert(kq.hoanTacGiay === d.HOAN_TAC_CHON_GIAY && kq.chon === ds.length - 1 && kq.bo === 1, `trả về: ${JSON.stringify(kq)}`);
    xoaNho();
    assert(ma(() => ph.hoanTacChonPhoiHop(P.admin, c.id)) === 409, 'người khác hoàn tác được');
    ph.hoanTacChonPhoiHop(gv, c.id);
    xoaNho();
    const sau = get('SELECT * FROM sos_coordination_actions WHERE id = ?', c.id);
    assert(sau.status === 'pending' && sau.created_at === c.created_at && sau.updated_at === c.updated_at && !sau.performed_by, `bước chọn chưa về chờ: ${JSON.stringify(sau)}`);
    assert(!conCua().length && soViecSau() === 0, 'còn việc con / việc sau');
    assert(!all(`SELECT 1 FROM meeting_phan WHERE phoi_hop_id NOT IN (SELECT id FROM sos_coordination_actions)`).length, 'phần Meeting mồ côi');
    const ls = all("SELECT truong FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?", luot.id).map((x) => x.truong);
    assert(ls.includes('hoan_tac_chon') && ls.includes('chon_phoi_hop'), `lịch sử: ${ls}`);
    assert(moCoi() === moCoiTruoc, `người theo dõi mồ côi: ${moCoiTruoc} → ${moCoi()}`);
    assert(ma(() => ph.hoanTacChonPhoiHop(gv, c.id)) === 409, 'hoàn tác hai lần');
    /* chọn lại được ngay; quá giờ → 409 */
    ph.chonPhoiHop(gv, c.id, { chon: ds, updatedAt: c.updated_at ?? null });
    conn.prepare("UPDATE ghi_dao SET luc = ? WHERE loai = 'chon_phoi_hop' AND doi_tuong_id = ? AND dao_luc IS NULL").run(new Date(Date.now() - 120_000).toISOString(), c.id);
    assert(ma(() => ph.hoanTacChonPhoiHop(gv, c.id)) === 409, 'quá giờ vẫn hoàn tác');
  }));

  check('N160-10 · Hoàn tác khi đã có người làm việc con (BPXL nhận Xếp lịch họp) → 409 nói lý do, không xoá gì', () => thu(() => {
    const c = lenSos();
    const ds = ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind) as string[];
    ph.chonPhoiHop(gv, c.id, { chon: ds });
    const truoc = dong().length, sauTruoc = soViecSau();
    conn.prepare(`UPDATE meeting_phan SET ngay_gio = ? WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?) AND phan = 'xep_lich'`).run(`${TODAY}T09:00`, luot.id);
    xoaNho();
    let loi = '';
    try { ph.hoanTacChonPhoiHop(gv, c.id); } catch (e: any) { loi = `${e?.status} ${e?.message}`; }
    assert(/^409 .*có người làm/.test(loi), `lỗi: ${loi}`);
    assert(dong().length === truoc && soViecSau() === sauTruoc && get('SELECT status FROM sos_coordination_actions WHERE id = ?', c.id).status === 'done', 'hoàn tác nửa chừng');
  }));

  /* ---------------------------------------------------------------- N164 ① ③ · N165 · N166 (chủ SP 08/12 tối) */
  const cn = get('SELECT b.code, b.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?', luot.lop);
  let soTk = 0;
  const taiKhoan = (role: string, code = cn.code) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n164.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n164-${role}-${soTk}`, fullName: `N164 ${role} ${soTk}`, roles: [{ role, branches: [code] }],
  }).userId as number);
  const chonHet = () => {
    const c = lenSos();
    const ds = ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind) as string[];
    ph.chonPhoiHop(gv, c.id, { chon: ds });
    xoaNho();
    return c;
  };

  check('N164-1 · Tuyến: KHÔNG dòng khung Meeting CX/GĐCN; bước Meeting không thụt, cùng lúc; bước Kết quả "GĐCN/CX ghi kết quả họp" (Head khi chi nhánh không ai); phương án ghi "Ghi kết quả họp · GĐCN/CX"', () => thu(() => {
    const c = lenSos();
    const pa = ph.xemChonPhoiHop(gv, c.id).phuongAn.find((x: any) => d.laMeetingCx(x.kind));
    assert(pa.buoc.at(-1).ten === 'Ghi kết quả họp' && pa.buoc.at(-1).vai === 'GĐCN/CX', `phương án Meeting: ${JSON.stringify(pa.buoc)}`);
    ph.chonPhoiHop(gv, c.id, { chon: ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind) });
    xoaNho();
    const cx = conCua().find((x) => d.laMeetingCx(x.kind))!;
    const buoc = tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[];
    assert(!buoc.some((b) => b.viec?.loai === 'phoi_hop' && b.viec.id === cx.id), `còn dòng khung Meeting: ${JSON.stringify(buoc.map((b) => b.ten))}`);
    const mt = buoc.filter((b) => b.viec?.loai === 'meeting');
    assert(mt.length === 2 && mt.every((b) => !b.cha && b.cungLuc), `bước Meeting: ${JSON.stringify(mt.map((b) => [b.ten, b.cha, b.cungLuc]))}`);
    assert(/^(GĐCN\/CX|Head) ghi kết quả họp$/.test(mt[1].ten), `tên bước Kết quả: ${mt[1].ten}`);
    /* có GĐCN chi nhánh (người theo luật chốt lúc phần sinh) → bước mang vai GĐCN/CX */
    taiKhoan(d.VAI_GDCN);
    chonHet();
    const b2 = (tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[]).filter((b) => b.viec?.loai === 'meeting');
    assert(b2[1].ten === 'GĐCN/CX ghi kết quả họp', `có GĐCN: ${b2[1].ten}`);
  }));

  check('N164-2 · đổi người ghi kết quả họp: CHỈ GĐCN / Head / Quản trị của chi nhánh, CHỈ sang GĐCN / CX cùng chi nhánh; Xếp lịch họp giữ luật chung', () => thu(() => {
    chonHet();
    const cx = conCua().find((x) => d.laMeetingCx(x.kind))!;
    const kq = get(`SELECT id, phu_trach_id pt FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, cx.id);
    const gd = taiKhoan(d.VAI_GDCN), cxU = taiKhoan('cx'), ql = taiKhoan('manager'), gdKhac = taiKhoan(d.VAI_GDCN, cn.code === 'MB' ? 'CP' : 'MB');
    const doi = (p: any, u: number) => ma(() => { xoaNho(); giao.doiPhuTrach(p, 'meeting', kq.id, { userId: u, phuTrachCu: get('SELECT phu_trach_id pt FROM meeting_phan WHERE id = ?', kq.id).pt }); });
    assert(doi(gv, cxU.userId) === 403, 'GVCN đổi được người ghi kết quả họp');
    assert(doi(cxU, gd.userId) === 403, 'CX đổi được');
    assert(doi(gdKhac, cxU.userId) === 403, 'GĐCN chi nhánh khác đổi được');
    assert(doi(ql, gv.userId) === 400, 'Head giao Kết quả họp cho GVCN được');
    assert(doi(ql, gdKhac.userId) === 400, 'giao cho GĐCN chi nhánh khác được');
    assert(doi(ql, cxU.userId) === 0 && get('SELECT phu_trach_id pt FROM meeting_phan WHERE id = ?', kq.id).pt === cxU.userId, 'Head → CX');
    assert(doi(gd, gd.userId) === 0, 'GĐCN → GĐCN');
    assert(doi(P.admin, cxU.userId) === 0, 'Quản trị → CX');
    const xl = get(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, cx.id).id;
    assert(ma(() => { xoaNho(); giao.doiPhuTrach(ql, 'meeting', xl, { userId: gv.userId, phuTrachCu: get('SELECT phu_trach_id pt FROM meeting_phan WHERE id = ?', xl).pt }); }) === 0, 'Xếp lịch họp: luật chung đổi sang GVCN');
  }));

  check('N165 · Chọn phối hợp: thi thật ≤ 21 ngày sau SOS → Meeting CX/GĐCN BỎ tích sẵn; xa / chưa có ngày / "Không thi" / thi đã qua → tích sẵn; phương án khác luôn tích', () => thu(() => {
    assert(d.meetingTichSan('2026-12-01', null) && d.meetingTichSan('2026-12-01', '2026-12-23') && !d.meetingTichSan('2026-12-01', '2026-12-22')
      && !d.meetingTichSan('2026-12-01', '2026-12-01') && d.meetingTichSan('2026-12-01', '2026-11-30'), 'meetingTichSan ranh giới 21 ngày');
    const c = lenSos();
    const ngaySos = d.ngayTheoGioVN(c.created_at);
    const tich = () => { xoaNho(); return ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => [d.laMeetingCx(x.kind), x.tichSan]) as [boolean, boolean][]; };
    const datThi = (ngay: string | null, khongThi = 0) => conn.prepare('UPDATE learning_cycles SET exam_date = ?, exam_period_id = NULL, thi_that_khong_thi = ? WHERE id = ?').run(ngay, khongThi, luot.cycle_id);
    datThi(d.addDaysIso(ngaySos, 14));
    let t = tich();
    assert(t.some(([m]) => m) && t.every(([m, v]) => v === !m), `thi sau 14 ngày: ${JSON.stringify(t)}`);
    datThi(d.addDaysIso(ngaySos, 40));
    assert(tich().every(([, v]) => v), 'thi sau 40 ngày: Meeting phải tích');
    datThi(d.addDaysIso(ngaySos, 14), 1);
    assert(tich().every(([, v]) => v), '"Không thi": Meeting phải tích');
    datThi(null);
    assert(tich().every(([, v]) => v), 'chưa có ngày thi: Meeting phải tích');
  }));

  check('N166 · migrate xoá tuyến Phối hợp SOS cũ (việc tạo trước 01/12/2026 giờ VN): việc / phần Meeting / việc TVV / việc chính / theo dõi / chuông đi; lượt, Case giữ; lượt mới không đụng; chạy một lần', () => thu(() => {
    const c = chonHet();
    const X = dong().map((x) => x.id);
    const M = all(`SELECT id FROM meeting_phan WHERE phoi_hop_id IN (SELECT value FROM json_each(?))`, JSON.stringify(X)).map((r) => r.id);
    const B = all(`SELECT id FROM viec_bao_ph WHERE phoi_hop_id IN (SELECT value FROM json_each(?))`, JSON.stringify(X)).map((r) => r.id);
    assert(M.length === 2 && B.length >= 1, `seed: ${M.length} phần Meeting · ${B.length} việc TVV`);
    const nhac = (k: string) => conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at) VALUES (?, 'giao_viec', 't', 'b', ?, ?)`).run(gv.userId, k, `${TODAY}T01:00:00.000Z`);
    nhac(`gv:meeting:${M[0]}:giao:1`); nhac(`gv:bao_ph:${B[0]}:han:2`); nhac(`gv:phoi_hop:${c.id}:giao:3`); nhac(`bao-ph-dong:${B[0]}`); nhac(`nhac:sos_cha:${luot.id}:${TODAY}`);
    nhac(`gv:meeting:${M[0]}0:giao:9`);   // id khác (tiền tố số trùng) — giữ
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('meeting', ?, ?, 'tay', ?)`).run(M[0], P.admin.userId, TODAY);
    const soCase = get('SELECT COUNT(*) n FROM sos_cases WHERE attempt_id = ?', luot.id).n;
    /* mốc: lượt có việc tạo SAU 01/12 → không thuộc N166 */
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE attempt_id = ?').run('2026-11-30T17:00:00.000Z', luot.id);
    assert(!n166.luotN166(conn).includes(luot.id), '00:00 01/12 giờ VN vẫn bị xoá');
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run('2026-11-30T16:59:59.000Z', X[0]);
    assert(n166.luotN166(conn).includes(luot.id), 'lượt có việc 23:59 30/11 giờ VN không bị xoá');
    const dem = n166.xoaPhoiHopCu(conn, [luot.id]);
    xoaNho();
    assert(dem.phoiHop === X.length && dem.meeting === 2 && dem.tvv === B.length && dem.chuong === 5, `đếm: ${JSON.stringify(dem)}`);
    assert(!dong().length && !all(`SELECT 1 FROM meeting_phan WHERE id IN (SELECT value FROM json_each(?))`, JSON.stringify(M)).length
      && !all(`SELECT 1 FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?))`, JSON.stringify(B)).length, 'còn dòng việc');
    assert(!all(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, M[0]).length && !all("SELECT 1 FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?", luot.id).length, 'còn theo dõi / lịch sử');
    assert(all(`SELECT 1 FROM notifications WHERE dedup_key = ?`, `gv:meeting:${M[0]}0:giao:9`).length === 1, 'xoá nhầm chuông id khác');
    assert(get('SELECT 1 x FROM assessment_attempts WHERE id = ?', luot.id) && get('SELECT COUNT(*) n FROM sos_cases WHERE attempt_id = ?', luot.id).n === soCase, 'mất lượt / Case');
    assert(!cha.chaCuaLuot([luot.id]).has(luot.id), 'còn việc chính SOS');
    /* migrate: khoá một lần */
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(n166.KHOA_N166);
    const ap: string[] = [];
    n166.migratePrN166(conn, ap);
    assert(get('SELECT 1 x FROM demo_config WHERE key = ?', n166.KHOA_N166) && n166.migratePrN166(conn, []) === null, 'khoá một lần');
  }));

  check('N160-8 · tốc độ (trần `TRAN_CHON`): GET chọn · POST chọn (một câu INSERT cho cả lô; phần Meeting + việc TVV = hàm sẵn có, dời từ lúc lưu điểm)', () => thu(() => {
    const c = lenSos();
    let nXem = 0, nChon = 0;
    xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); ph.xemChonPhoiHop(gv, c.id); nXem = soCauSql() - c0; });
    const ds = ph.xemChonPhoiHop(gv, c.id).phuongAn.map((x: any) => x.kind);
    xoaNho(); chayTrongRequest('POST', () => { const c0 = soCauSql(); ph.chonPhoiHop(gv, c.id, { chon: ds }); nChon = soCauSql() - c0; });
    let nHoan = 0;
    xoaNho(); chayTrongRequest('POST', () => { const c0 = soCauSql(); ph.hoanTacChonPhoiHop(gv, c.id); nHoan = soCauSql() - c0; });
    /* Đường lưu điểm (SOS chốt → đồng bộ việc phối hợp): trước N160 sinh hết việc con + Meeting + TVV ngay; nay chỉ bước chọn. */
    const doSync = (tuChon: boolean) => {
      lenSos(); conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(luot.id); xoaNho();
      ph.TU_CHON.bat = tuChon;
      try { return chayTrongRequest('POST', () => { const c0 = soCauSql(); ph.syncSosCoordination(luot, resultOf(luot).sosLevel); return soCauSql() - c0; }); } finally { ph.TU_CHON.bat = false; }
    };
    console.log(`    đo: GET chọn ${nXem} câu · POST chọn ${nChon} câu (${ds.length} phương án) · Hoàn tác ${nHoan} câu · đồng bộ lúc SOS chốt: trước N160 ${doSync(true)} câu → nay ${doSync(false)} câu`);
    assert(nXem <= TRAN_CHON.xem.cau && nChon <= TRAN_CHON.chon.cau && nHoan <= TRAN_CHON.hoanTac.cau, `GET ${nXem} · POST ${nChon} · Hoàn tác ${nHoan}`);
  }));
}
