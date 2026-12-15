/**
 * PHÉP KIỂM N170 (chủ SP 08/12 tối — bỏ bước GVCN "Chọn phối hợp" N160): SOS chốt → việc con + hai phần Meeting + việc TVV sinh NGAY (như N91); việc hệ thống sinh
 * chỉ Head / Quản trị bỏ thẳng, GVCN gửi "Đề nghị bỏ" (thẻ Chờ duyệt `bo_phoi_hop`, hạn 3 ngày — quá hạn: chuông như bị từ chối, bước vẫn làm); việc GVCN tự thêm
 * bỏ thẳng. N165: thi thật ≤ 21 ngày → Meeting CX/GĐCN sinh sẵn "Đã bỏ · Thi thật trong 21 ngày", Khôi phục = thêm tay. Kèm N164 ① ③ · N166 (cùng PR).
 */
export async function runPrN170Tests(t: any) {
  const { check, assert, conn, TODAY, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const ph: any = await import('../yThuc/phoiHop.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const dnb: any = await import('../yThuc/deNghiBo.ts');
  const { resultOf, kckCuaLuot, refreshOutcome } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { TRAN_DE_NGHI_BO } = await import('./tocDoDuong.ts') as any;
  const giao: any = await import('../worklist/giaoViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const n166: any = await import('../migrate/prN166.ts');
  const n170: any = await import('../migrate/prN170.ts');
  const { timNguoi } = await import('../platform/timNguoi.ts') as any;
  console.log('\nN170 · SOS chốt → việc Phối hợp sinh ngay; GVCN "Đề nghị bỏ" việc hệ thống');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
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
  const cn = get('SELECT b.code, b.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?', luot.lop);
  let soTk = 0;
  const taiKhoan = (role: string, code = cn.code) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n170.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n170-${role}-${soTk}`, fullName: `N170 ${role} ${soTk}`, roles: [{ role, branches: [code] }],
  }).userId as number);

  const datThi = (ngay: string | null, khongThi = 0) => conn.prepare('UPDATE learning_cycles SET exam_date = ?, exam_period_id = NULL, thi_that_khong_thi = ? WHERE id = ?').run(ngay, khongThi, luot.cycle_id);
  /** Xoá việc phối hợp cũ của lượt rồi đồng bộ như lúc SOS chốt. Mặc định chưa có ngày thi (Meeting sinh thường). */
  const xoaViec = () => {
    for (const x of all('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', luot.id)) {
      conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(x.id);
      conn.prepare('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?').run(x.id);
    }
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(luot.id);
    conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(luot.id);
    xoaNho();
  };
  const lenSos = (thi: string | null = null, muc = resultOf(luot).sosLevel) => {
    datThi(thi);
    xoaViec();
    ph.syncSosCoordination(luot, muc);
    xoaNho();
  };
  const dong = () => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', luot.id);
  const meetingCx = () => dong().find((x) => d.laMeetingCx(x.kind))!;
  const coKetQua = () => giao.sinhKetQuaMeeting(meetingCx().id, luot.student_id);   // N206 Q2: Kết quả sinh khi Xếp lịch xong — dựng thẳng
  /** Việc hệ thống sinh, không phải việc TVV (TVV có đường riêng) — mục tiêu của Đề nghị bỏ. */
  const viecHeThong = () => dong().find((x) => x.preset === 1 && !d.laViecTvvBaoPh(x.kind) && x.status === 'pending')!;
  const soViecSau = () => get(`SELECT (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ?1 AND mp.trang_thai = 'mo')
      + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ?1 AND v.trang_thai = 'mo') n`, luot.id).n as number;
  const theCho = (id: number) => get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, id);
  const BO = { reasonCode: 'not_needed' };

  check('N170-1 · SOS chốt: việc con pending + hai phần Meeting + việc TVV sinh NGAY, không bước "Chọn phối hợp"; việc chính mở', () => thu(() => {
    lenSos();
    const ds = d.sosCoordinationFor(luot.attempt_no, resultOf(luot).sosLevel, null, undefined) as string[];
    const con = dong();
    assert(con.length === ds.length && con.every((x) => x.status === 'pending' && x.preset === 1 && ds.includes(x.kind)), `việc con: ${JSON.stringify(con.map((x) => [x.kind, x.status]))}`);
    assert(!con.some((x) => x.kind === 'chon_phoi_hop'), 'còn bước Chọn phối hợp');
    assert(all("SELECT phan FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'", meetingCx().id).map((r) => r.phan).join() === 'xep_lich', 'Meeting CX chưa có phần Xếp lịch (Kết quả sinh sau — N206 Q2)');
    assert(soViecSau() >= 2, `phần Xếp lịch + việc TVV: ${soViecSau()}`);
    assert(cha.chaCuaLuot([luot.id]).get(luot.id)?.trangThai === 'mo', 'việc chính chưa mở');
  }));

  check('N170-2 · Bỏ thẳng: GVCN bỏ việc hệ thống → 403 (view boThang = false); việc GVCN tự thêm → bỏ thẳng; Head / Quản trị bỏ thẳng việc hệ thống', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    assert(ma(() => ph.removeCoordination(gv, v.id, BO)) === 403, 'GVCN bỏ thẳng việc hệ thống được');
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'việc đổi sau 403');
    xoaNho();
    assert(ph.boThang(gv, v) === false && ph.boThang(P.admin, v) === true, 'boThang GVCN / QT');
    const tu = ph.addCoordination(gv, luot.id, { kind: 'other', customName: 'Gặp riêng em sau giờ học để nhắc bài' });
    xoaNho();
    const tuId = tu.id ?? dong().find((x) => x.kind === 'other').id;
    assert(ma(() => ph.removeCoordination(gv, tuId, BO)) === 0 && get('SELECT status FROM sos_coordination_actions WHERE id = ?', tuId).status === 'removed', 'GVCN chưa bỏ thẳng được việc tự thêm');
    const ql = taiKhoan('manager');
    xoaNho();
    assert(ma(() => ph.removeCoordination(ql, v.id, BO)) === 0 && get('SELECT status, removed_by FROM sos_coordination_actions WHERE id = ?', v.id).removed_by === ql.userId, 'Head chưa bỏ thẳng được');
    xoaNho();
    ph.moLaiCoordination(gv, v.id);
    xoaNho();
    assert(ma(() => ph.removeCoordination(P.admin, v.id, BO)) === 0, 'Quản trị chưa bỏ thẳng được');
  }));

  check('N170-3 · Đề nghị bỏ: thẻ Chờ duyệt (hạn 3 ngày), việc GIỮ nguyên; gửi lần hai 409 · lý do sai 400 · Head 400 (bỏ thẳng được) · TVV không quyền; Head duyệt → "Đã bỏ" (người bỏ = Head), GVCN Khôi phục được', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    const ql = taiKhoan('manager');
    assert(ma(() => dnb.deNghiBo(gv, v.id, { reasonCode: 'system_sos_changed' })) === 400, 'lý do hệ thống được chọn');
    assert(ma(() => dnb.deNghiBo(gv, v.id, { reasonCode: 'other', reasonText: '' })) === 400, '"Khác" không chữ');
    assert(ma(() => dnb.deNghiBo(ql, v.id, BO)) === 400, 'Head gửi đề nghị (đáng ra bỏ thẳng)');
    const tvv = loadPrincipal(get('SELECT consultant_user_id u FROM students WHERE id = ?', luot.student_id).u);
    assert([403, 400].includes(ma(() => dnb.deNghiBo(tvv, v.id, BO))), 'TVV gửi đề nghị bỏ việc của GVCN');
    xoaNho();
    const view = dnb.deNghiBo(gv, v.id, { reasonCode: 'other', reasonText: 'Gia đình đã gặp GVCN tuần trước' });
    xoaNho();
    const the = theCho(v.id);
    assert(the?.trang_thai === 'cho' && the.han_duyet > TODAY, `thẻ: ${JSON.stringify(the)}`);
    assert(the.nguoi_xin === gv.userId && /Gia đình đã gặp/.test(the.ly_do) && view.deNghiBo?.id === the.id && view.boThang === false, `view: ${JSON.stringify({ dn: view.deNghiBo, bt: view.boThang })}`);
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'việc đổi khi mới đề nghị');
    assert(ma(() => dnb.deNghiBo(gv, v.id, BO)) === 409, 'gửi lần hai');
    const bDn = (tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[]).find((b) => b.viec?.loai === 'phoi_hop' && b.viec.id === v.id);
    assert(bDn?.trangThai === 'tam_dung' && bDn.chiTiet === 'Chờ Head duyệt bỏ' && bDn.han === null, `Tuyến khi chờ: ${JSON.stringify(bDn)}`);   // N179 ①: bước tạm dừng, không hạn tạm
    yc.duyetYeuCau(ql, the.id);
    xoaNho();
    const sau = get('SELECT * FROM sos_coordination_actions WHERE id = ?', v.id);
    assert(sau.status === 'removed' && sau.remove_reason_code === 'other' && sau.removed_by === ql.userId && /Gia đình đã gặp/.test(sau.remove_reason_text), `sau duyệt: ${JSON.stringify(sau)}`);
    assert(theCho(v.id).trang_thai === 'duyet', 'thẻ chưa duyệt');
    ph.moLaiCoordination(gv, v.id);
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'GVCN Khôi phục không được');
  }));

  check('N170-4 · Từ chối → việc giữ, chuông "duyet_tu_choi" cho GVCN; Rút → việc giữ, gửi lại được', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    const ql = taiKhoan('manager');
    dnb.deNghiBo(gv, v.id, BO);
    xoaNho();
    yc.tuChoiYeuCau(ql, theCho(v.id).id, 'Vẫn cần họp với gia đình');
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'từ chối mà việc đổi');
    assert(get("SELECT 1 x FROM notifications WHERE user_id = ? AND kind = 'duyet_tu_choi' AND entity_id = ?", gv.userId, theCho(v.id).id), 'thiếu chuông từ chối');
    dnb.deNghiBo(gv, v.id, BO);
    xoaNho();
    yc.rutYeuCau(gv, theCho(v.id).id);
    xoaNho();
    assert(theCho(v.id).trang_thai !== 'cho' && get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'rút: thẻ còn chờ / việc đổi');
    assert(ma(() => dnb.deNghiBo(gv, v.id, BO)) === 0, 'rút rồi không gửi lại được');
  }));

  check('N170-5 · quá 3 ngày chưa duyệt: view hết đề nghị NGAY (chưa quét); quét → tự đóng "Hết hạn duyệt, bước vẫn phải làm" + chuông như từ chối; việc giữ', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    dnb.deNghiBo(gv, v.id, BO);
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(d.addDaysIso(TODAY, -1), theCho(v.id).id);
    xoaNho();
    const viewViec = () => ph.coordinationOfStudent(gv, luot.student_id).rows.flatMap((t: any) => t.actions).find((x: any) => x.id === v.id);
    assert(viewViec() && viewViec().deNghiBo === null, `view còn đề nghị quá hạn: ${JSON.stringify(viewViec()?.deNghiBo)}`);
    yc.quetYeuCau(TODAY);
    xoaNho();
    const the = theCho(v.id);
    assert(the.trang_thai === 'tu_dong' && the.ly_do_dong === d.LY_DO_HET_HAN_BO, `thẻ: ${JSON.stringify(the)}`);
    assert(get("SELECT 1 x FROM notifications WHERE user_id = ? AND kind = 'duyet_tu_choi' AND entity_id = ?", gv.userId, the.id), 'thiếu chuông hết hạn');
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending', 'hết hạn mà việc đổi');
  }));

  check('N170-6 · thẻ chết: việc bị bỏ bằng đường khác (Head bỏ thẳng) → quét đóng thẻ "Việc đã đổi"', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    dnb.deNghiBo(gv, v.id, BO);
    xoaNho();
    ph.removeCoordination(P.admin, v.id, BO);
    xoaNho();
    yc.quetYeuCau(TODAY);
    xoaNho();
    const the = theCho(v.id);
    assert(the.trang_thai === 'tu_dong' && the.ly_do_dong === 'Việc đã đổi', `thẻ: ${JSON.stringify(the)}`);
    /* Rà #2779 P3-2: việc đã XONG trong lúc chờ duyệt → thẻ chết: bấm Duyệt đóng thẻ "Việc đã đổi" (400 "đã được xử lý"), việc giữ "xong" */
    ph.moLaiCoordination(P.admin, v.id);
    xoaNho();
    dnb.deNghiBo(gv, v.id, BO);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`).run(TODAY, v.id);
    xoaNho();
    const the2 = theCho(v.id);
    const kqDuyet = ma(() => yc.duyetYeuCau(taiKhoan('manager'), the2.id));
    xoaNho();
    assert(kqDuyet === 400 && get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'done', `duyệt bỏ việc đã xong: ${kqDuyet}`);
    assert(theCho(v.id).ly_do_dong === 'Việc đã đổi', `thẻ việc xong: ${JSON.stringify(theCho(v.id))}`);
  }));

  check('N179-1 · Đề nghị bỏ = TẠM DỪNG: hạn đẩy qua hạn duyệt (không quá hạn lúc chờ); từ chối / quá hạn duyệt → chạy lại, hạn = hạn gốc + số ngày dừng; rút cùng ngày → hạn cũ y nguyên, Hoàn tác rút dừng lại; Head duyệt → bỏ với hạn gốc, Khôi phục không mang hạn tạm; người đổi hạn lúc dừng → giữ', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    const ql = taiKhoan('manager');
    const hc = () => get('SELECT han_chon FROM sos_coordination_actions WHERE id = ?', v.id).han_chon as string | null;
    const goc = d.hanPhoiHop(v.kind, v.created_at, v.han_chon, v.pb_moc ?? null) as string;
    assert(goc && v.han_chon == null, `seed: việc hệ thống có hạn mặc định: ${goc} · ${v.han_chon}`);
    const dung = (lui = 0) => {   // gửi đề nghị; `lui` = số ngày đã dừng (lùi ngày gửi trong thẻ)
      dnb.deNghiBo(gv, v.id, BO); xoaNho();
      const the = theCho(v.id), dl = JSON.parse(the.du_lieu);
      assert(dl.dung && dl.hanGoc === goc && hc() === dl.hanDung && dl.hanDung > the.han_duyet && dl.hanDung > TODAY, `dừng: ${hc()} · ${the.du_lieu} · ${the.han_duyet}`);
      if (lui) conn.prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(JSON.stringify({ ...dl, ngayDung: d.addDaysIso(TODAY, -lui) }), the.id);
      return the;
    };
    /* từ chối cùng ngày → hạn cũ (NULL = mặc định) */
    yc.tuChoiYeuCau(ql, dung().id, 'Vẫn cần bước này'); xoaNho();
    assert(hc() === null, `từ chối cùng ngày: ${hc()}`);
    /* từ chối sau 2 ngày dừng → hạn gốc + 2 */
    yc.tuChoiYeuCau(ql, dung(2).id, 'Vẫn cần bước này'); xoaNho();
    assert(hc() === d.addDaysIso(goc, 2), `từ chối sau 2 ngày: ${hc()} (gốc ${goc})`);
    conn.prepare('UPDATE sos_coordination_actions SET han_chon = NULL WHERE id = ?').run(v.id);
    /* rút cùng ngày → hạn cũ; Hoàn tác rút → dừng lại (hạn tạm), thẻ chờ */
    const t3 = dung();
    yc.rutYeuCau(gv, t3.id); xoaNho();
    assert(hc() === null, `rút: ${hc()}`);
    yc.boRutYeuCau(gv, t3.id); xoaNho();
    assert(theCho(v.id).trang_thai === 'cho' && hc() === JSON.parse(t3.du_lieu).hanDung, `hoàn tác rút: ${hc()} · ${theCho(v.id).trang_thai}`);
    /* quá hạn duyệt (dừng 3 ngày) → quét: chạy lại, hạn gốc + 3 */
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ?, du_lieu = ? WHERE id = ?').run(d.addDaysIso(TODAY, -1), JSON.stringify({ ...JSON.parse(t3.du_lieu), ngayDung: d.addDaysIso(TODAY, -3) }), t3.id);
    yc.quetYeuCau(TODAY); xoaNho();
    assert(theCho(v.id).ly_do_dong === d.LY_DO_HET_HAN_BO && hc() === d.addDaysIso(goc, 3), `hết hạn duyệt: ${hc()} · ${theCho(v.id).ly_do_dong}`);
    conn.prepare('UPDATE sos_coordination_actions SET han_chon = NULL WHERE id = ?').run(v.id);
    /* người đổi hạn trong lúc dừng → thẻ đóng không ghi đè */
    const t4 = dung(2);
    conn.prepare('UPDATE sos_coordination_actions SET han_chon = ? WHERE id = ?').run(d.addDaysIso(TODAY, 9), v.id);
    yc.tuChoiYeuCau(ql, t4.id, 'Vẫn cần bước này'); xoaNho();
    assert(hc() === d.addDaysIso(TODAY, 9), `đổi hạn lúc dừng bị ghi đè: ${hc()}`);
    conn.prepare('UPDATE sos_coordination_actions SET han_chon = NULL WHERE id = ?').run(v.id);
    /* Head duyệt → bỏ, hạn gốc; Khôi phục → chạy với hạn cũ */
    yc.duyetYeuCau(ql, dung(1).id); xoaNho();
    const bo = get('SELECT status, han_chon FROM sos_coordination_actions WHERE id = ?', v.id);
    assert(bo.status === 'removed' && bo.han_chon === null, `duyệt: ${JSON.stringify(bo)}`);
    ph.moLaiCoordination(gv, v.id); xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'pending' && hc() === null, `khôi phục: ${hc()}`);
  }));

  check('N165 · thi thật ≤ 21 ngày → Meeting CX/GĐCN sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" (không phần Meeting), việc khác thường; đồng bộ lại không hồi; Khôi phục = thêm tay đủ hai phần; xa / "Không thi" / chưa ngày → sinh thường', () => thu(() => {
    assert(!d.thiGanBoMeeting('2026-12-01', null) && d.thiGanBoMeeting('2026-12-01', '2026-12-22') && !d.thiGanBoMeeting('2026-12-01', '2026-12-23')
      && d.thiGanBoMeeting('2026-12-01', '2026-12-01') && !d.thiGanBoMeeting('2026-12-01', '2026-11-30'), 'thiGanBoMeeting ranh giới 21 ngày');
    lenSos(d.addDaysIso(TODAY, 14));
    let m = meetingCx();
    assert(m.status === 'removed' && m.remove_reason_code === d.LY_DO_THI_GAN && !all('SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?', m.id).length, `Meeting thi gần: ${JSON.stringify(m)}`);
    assert(dong().filter((x) => !d.laMeetingCx(x.kind)).every((x) => x.status === 'pending'), 'việc khác bị bỏ theo');
    /* Rà #2779 P3-4: Tuyến có MỘT bước ✕ của Meeting (mở panel → Khôi phục) */
    const bm = (tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[]).filter((b) => b.viec?.loai === 'phoi_hop' && b.viec.id === m.id);
    assert(bm.length === 1 && bm[0].trangThai === 'bo' && /Thi thật trong 21 ngày/.test(bm[0].chiTiet ?? ''), `bước Meeting thi gần: ${JSON.stringify(bm)}`);
    assert(d.COORDINATION_REMOVE_REASON_LABEL[d.LY_DO_THI_GAN] === 'Thi thật trong 21 ngày', 'nhãn lý do');
    ph.syncSosCoordination(luot, resultOf(luot).sosLevel);
    xoaNho();
    assert(meetingCx().status === 'removed', 'đồng bộ lại tự hồi Meeting thi gần');
    xoaNho();
    ph.moLaiCoordination(gv, m.id);
    xoaNho();
    m = meetingCx();
    assert(m.status === 'pending' && d.ngayTheoGioVN(m.created_at) === TODAY && all("SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'", m.id).length === 1, `Khôi phục (Xếp lịch — N206 Q2): ${JSON.stringify(m)}`);
    for (const [thi, kt, ten] of [[d.addDaysIso(TODAY, 40), 0, 'thi xa'], [d.addDaysIso(TODAY, 14), 1, '"Không thi"'], [null, 0, 'chưa ngày thi'], [d.addDaysIso(TODAY, -3), 0, 'thi đã qua']] as const) {
      lenSos(thi);
      if (kt) { datThi(thi, 1); xoaViec(); ph.syncSosCoordination(luot, resultOf(luot).sosLevel); xoaNho(); }
      assert(meetingCx().status === 'pending', `${ten}: Meeting phải sinh thường`);
    }
  }));

  check('N164-1 · Tuyến: KHÔNG dòng khung Meeting CX/GĐCN; bước Meeting không thụt, cùng lúc; bước Kết quả "GĐCN/CX ghi kết quả họp"; có GĐCN chi nhánh → Kết quả giao GĐCN (N58: GĐCN → CX → Head)', () => thu(() => {
    lenSos(); coKetQua();
    const cx = meetingCx();
    const buoc = tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[];
    assert(!buoc.some((b) => b.viec?.loai === 'phoi_hop' && b.viec.id === cx.id), `còn dòng khung Meeting: ${JSON.stringify(buoc.map((b) => b.ten))}`);
    assert(!buoc.some((b) => /chọn phối hợp/i.test(b.ten ?? '')), 'còn bước Chọn phối hợp');
    const mt = buoc.filter((b) => b.viec?.loai === 'meeting');
    assert(mt.length === 2 && mt.every((b) => !b.cha && b.cungLuc), `bước Meeting: ${JSON.stringify(mt.map((b) => [b.ten, b.cha, b.cungLuc]))}`);
    assert(/^GĐCN\/CX ghi kết quả họp$/.test(mt[1].ten), `tên bước Kết quả: ${mt[1].ten}`);
    const gd = taiKhoan(d.VAI_GDCN);
    taiKhoan('cx');
    lenSos(); coKetQua();
    const b2 = (tuyen.dungTuyen(gv, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[]).filter((b) => b.viec?.loai === 'meeting');
    assert(b2[1].ten === 'GĐCN/CX ghi kết quả họp', `có GĐCN: ${b2[1].ten}`);
    const kq = get(`SELECT phu_trach_id pt, nguoi_luat nl FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, meetingCx().id);
    const laGd = (u: number) => !!get(`SELECT 1 x FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND r.key = ? AND ur.status = 'active'`, u, d.VAI_GDCN);
    assert(laGd(kq.nl ?? kq.pt) && gd.userId, `Kết quả họp mặc định chưa là GĐCN: ${JSON.stringify(kq)}`);
  }));

  check('N164-2 · đổi người ghi kết quả họp: CHỈ GĐCN / Head / Quản trị của chi nhánh, CHỈ sang GĐCN / CX cùng chi nhánh; Xếp lịch họp giữ luật chung', () => thu(() => {
    lenSos(); coKetQua();
    const cx = meetingCx();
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
    /* N164 ③ giao diện: ô chọn người Kết quả họp (`/ref/nguoi?quyen=kq_hop`) chỉ đưa GĐCN / CX của chi nhánh — cùng luật máy chủ chặn. */
    const ds = (timNguoi(ql, { q: '', moiVai: true, chiNhanh: cn.id, quyen: 'kq_hop' }) as any[]).map((x) => x.id as number);
    assert(ds.includes(gd.userId) && ds.includes(cxU.userId) && !ds.includes(gv.userId) && !ds.includes(ql.userId) && !ds.includes(gdKhac.userId), `ô chọn Kết quả họp: ${ds}`);
  }));

  check('N170-mig · migrate: lượt có bước "Chọn phối hợp" (N160) → xoá bước, phương án "Không chọn" hồi, sinh đủ việc + hai phần Meeting; lượt khác không đụng; chạy một lần', () => thu(() => {
    lenSos();
    const cx = meetingCx();
    /* dựng lại trạng thái N160: một dòng bước chọn + Meeting "Không chọn" (chưa có phần) */
    conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(cx.id);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'khong_chon', removed_at = ? WHERE id = ?`).run(`${TODAY}T01:00:00.000Z`, cx.id);
    const chon = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'chon_phoi_hop', 1, 'done', ?)`)
      .run(luot.id, luot.student_id, `${TODAY}T01:00:00.000Z`).lastInsertRowid);
    conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'giao_viec', 't', 'b', 'sos_coordination_action', ?, ?, ?)`)
      .run(gv.userId, chon, `n170:${chon}`, `${TODAY}T01:00:00.000Z`);
    const khac = get(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id != ?`, luot.id).n;
    conn.prepare(`INSERT INTO ghi_dao (loai, bang, doi_tuong_id, du_lieu, nguoi, luc) VALUES ('chon_phoi_hop', 'sos_coordination_actions', ?, '[]', ?, ?)`).run(chon, gv.userId, TODAY);
    for (const tr of ['chon_phoi_hop', 'hoan_tac_chon', 'them_phuong_an', 'han']) {
      conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, boi, luc) VALUES ('sos', ?, ?, ?, ?)`).run(luot.id, tr, gv.userId, TODAY);
    }
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(n170.KHOA_N170);
    xoaNho();
    const ap: string[] = [];
    const kq = n170.migratePrN170(conn, ap);
    xoaNho();
    assert(kq?.luot === 1 && kq.hoi === 1 && ap.length === 1, `đếm: ${JSON.stringify(kq)} · ${ap}`);
    assert(!get('SELECT 1 x FROM sos_coordination_actions WHERE id = ?', chon) && !get(`SELECT 1 x FROM notifications WHERE dedup_key = ?`, `n170:${chon}`), 'còn bước chọn / chuông');
    const m = get('SELECT * FROM sos_coordination_actions WHERE id = ?', cx.id);
    assert(m.status === 'pending' && all("SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'", cx.id).length === 1, `Meeting chưa hồi (Xếp lịch — N206 Q2): ${JSON.stringify(m)}`);
    assert(get(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id != ?`, luot.id).n === khac, 'đụng lượt khác');
    assert(!get(`SELECT 1 x FROM ghi_dao WHERE loai = 'chon_phoi_hop'`), 'còn ghi_dao lần chọn (rà #2779 P3-6)');
    const ls = all(`SELECT truong FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?`, luot.id).map((r) => r.truong as string);
    assert(ls.includes('han') && !ls.some((x) => ['chon_phoi_hop', 'hoan_tac_chon', 'them_phuong_an'].includes(x)), `lịch sử chọn còn / xoá nhầm (rà #2779 P3-6): ${ls}`);
    assert(n170.migratePrN170(conn, []) === null, 'chạy lần hai');
  }));

  check('N166 · migrate xoá tuyến Phối hợp SOS cũ (việc tạo trước 01/12/2026 giờ VN): việc / phần Meeting / việc TVV / việc chính / theo dõi / chuông đi; lượt, Case giữ; lượt mới không đụng; chạy một lần', () => thu(() => {
    lenSos(); coKetQua();
    const X = dong().map((x) => x.id);
    const c = dong()[0];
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
    /* Rà #2779 P2-1: lượt đã xoá tính lại (sửa điểm / đổi môn / vắng…) → KHÔNG sinh lại tuyến; lượt khác vẫn đồng bộ như thường. */
    refreshOutcome(gv, luot.id); ph.syncSosCoordination(luot, resultOf(luot).sosLevel);
    xoaNho();
    assert(!dong().length && !cha.chaCuaLuot([luot.id]).has(luot.id), `lượt N166 sinh lại ${dong().length} việc`);
    /* migrate: khoá một lần */
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(n166.KHOA_N166);
    const ap: string[] = [];
    n166.migratePrN166(conn, ap);
    assert(get('SELECT 1 x FROM demo_config WHERE key = ?', n166.KHOA_N166) && n166.migratePrN166(conn, []) === null, 'khoá một lần');
  }));

  check('N170-7 · tốc độ (trần `TRAN_DE_NGHI_BO`): POST đề nghị bỏ · đồng bộ lúc SOS chốt (sinh đủ việc ngay, như trước N160)', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    let nDe = 0;
    xoaNho(); chayTrongRequest('POST', () => { const c0 = soCauSql(); dnb.deNghiBo(gv, v.id, BO); nDe = soCauSql() - c0; });
    xoaViec();
    const nSync = chayTrongRequest('POST', () => { const c0 = soCauSql(); ph.syncSosCoordination(luot, resultOf(luot).sosLevel); return soCauSql() - c0; });
    console.log(`    đo: POST đề nghị bỏ ${nDe} câu · đồng bộ lúc SOS chốt ${nSync} câu (N160: 9 · trước N160: 29)`);
    assert(nDe <= TRAN_DE_NGHI_BO.cau && nSync <= TRAN_DE_NGHI_BO.sync, `đề nghị ${nDe} · đồng bộ ${nSync}`);
  }));
  /* PR-10 (B1-10): Duyệt / Từ chối "Bỏ bước" có Hoàn tác ngắn (Huỷ quyết định — mẫu thẻ duyệt sẵn có): thẻ về Chờ duyệt, bước về TẠM DỪNG như trước quyết định. */
  check('N170-8 · Huỷ quyết định "Bỏ bước": Duyệt → bước về đang chờ (hạn tạm như trước), thẻ về Chờ duyệt, duyệt lại được; Từ chối → bước dừng lại (hạn tạm)', () => thu(() => {
    lenSos();
    const v = viecHeThong();
    const ql = taiKhoan('manager');
    dnb.deNghiBo(gv, v.id, BO);
    xoaNho();
    const dung = get('SELECT han_chon FROM sos_coordination_actions WHERE id = ?', v.id).han_chon;
    const id = theCho(v.id).id;
    assert(yc.duyetYeuCau(ql, id).coTheHuy === true, 'Duyệt "Bỏ bước" không trả cờ Hoàn tác (toast)');
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'removed', 'duyệt chưa bỏ bước');
    assert(ma(() => yc.huyQuyetDinh(ql, id)) === 0, 'Huỷ quyết định Duyệt "Bỏ bước" không được');
    xoaNho();
    const r = get('SELECT status, han_chon, removed_by FROM sos_coordination_actions WHERE id = ?', v.id);
    assert(r.status === 'pending' && r.han_chon === dung && r.removed_by == null, `bước sau Huỷ duyệt: ${JSON.stringify(r)} (hạn tạm ${dung})`);
    assert(theCho(v.id).id === id && theCho(v.id).trang_thai === 'cho', `thẻ sau Huỷ duyệt: ${JSON.stringify(theCho(v.id))}`);
    assert(ma(() => yc.huyQuyetDinh(ql, id)) === 409, 'huỷ lần hai');
    yc.tuChoiYeuCau(ql, id, 'Vẫn cần bước này');
    xoaNho();
    assert(get('SELECT han_chon FROM sos_coordination_actions WHERE id = ?', v.id).han_chon !== dung, 'từ chối không chạy lại hạn');
    assert(ma(() => yc.huyQuyetDinh(ql, id)) === 0, 'Huỷ quyết định Từ chối "Bỏ bước" không được');
    xoaNho();
    const r2 = get('SELECT status, han_chon FROM sos_coordination_actions WHERE id = ?', v.id);
    assert(r2.status === 'pending' && r2.han_chon === dung && theCho(v.id).trang_thai === 'cho', `sau Huỷ từ chối: ${JSON.stringify(r2)} · thẻ ${theCho(v.id).trang_thai}`);
    yc.duyetYeuCau(ql, id);
    xoaNho();
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', v.id).status === 'removed', 'duyệt lại sau Huỷ không bỏ bước');
  }));
}
