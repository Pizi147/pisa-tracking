/**
 * PHÉP KIỂM Đợt 51 (N509, chủ SP 26/12): mỗi việc ghi rõ ai làm gì với ai — họp SOS luôn gặp HV; họp vi phạm gặp PH, ưu tiên CX.
 * Mọi ca ghi chạy trong một giao dịch rồi cuộn lại.
 */
export async function runPrDot51Tests(t: any) {
  const { check, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  const ch: any = await import('../platform/cauHinhCaseSos.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const { resultOf, kckCuaLuot, routeCuaLuot } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { chayHenNgay, tx } = await import('../db.ts');
  console.log('\nĐợt 51 · N509: mỗi việc ghi rõ ai làm gì với ai');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  /** Số câu SQL đo trên main trước Đợt 51 (cùng ca 51-7). */
  const TRAN_CAU = { viec: 9, xep: 14, kq: 23, bao: 23, sos: 6, tuyen: 8 };
  const TRA_LAI = new Error('trả lại');
  const don = () => { ch.quenNhoCauHinh(); xoaNho(); };
  const thu = (fn: () => void) => () => { don(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; don(); } };
  const CU = 'cx_meeting_family', HV = 'cx_meeting_student';
  const TEN_HOP = 'Meeting CX/GĐCN (sau Mock) · HV';

  /** Bản Mốc SOS như Quản trị đã lưu trước Đợt 51: MỌI ô họp dùng mã cũ. */
  const luuBanCu = () => {
    const goc = JSON.parse(JSON.stringify(d.cauHinhGoc().moc_sos), (k, v) => (k === 'viec' && Array.isArray(v) && typeof v[0] === 'string' ? v.map((x: string) => (x === HV ? CU : x)) : v));
    goc.viec = goc.viec.map((v: any) => { const { an: _an, ...x } = v; return x; });
    const id = Number(conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('moc_sos', ?, '2026-12-20T03:00:00.000Z')`).run(JSON.stringify(goc)).lastInsertRowid);
    don();
    return id;
  };

  // ---------------------------------------------------------------- Việc 1: họp SOS chỉ gặp HV
  check('51-1a · MT1 đến MT5 và RF, mọi mức SOS: việc họp mới đều gặp HV, kể cả khi bản cấu hình đã lưu còn mã họp cũ', thu(() => {
    const soat = (pb?: number) => {
      let hop = 0;
      for (const [no, route] of [[1], [2], [3], [4], [5], [3, 'rf']] as [number, string?][]) for (const muc of [1, 2, 3]) {
        const ds = d.sosCoordinationFor(no, muc, route, pb) as string[];
        assert(!ds.includes(CU), `MT${no} ${route ?? ''} SOS${muc} bản ${pb ?? 'đang dùng'}: còn "HV / PH" (${ds})`);
        assert(new Set(ds).size === ds.length, `MT${no} SOS${muc}: trùng việc (${ds})`);
        hop += ds.filter((k) => k === HV).length;
      }
      assert(hop >= 3, `bảng mất việc họp (${hop})`);
      return hop;
    };
    const goc = soat();
    const pb = luuBanCu();
    assert(soat() === goc && soat(pb) === goc, 'bản đã lưu ra số việc họp khác bản gốc');
    const x = ch.xemCauHinh(P.admin).moc_sos.du_lieu;
    assert(!JSON.stringify([x.ft, x.thuong]).includes(CU), 'màn Quản trị còn ô mốc dùng mã họp cũ');
    assert(x.viec.filter((v: any) => d.laMeetingCx(v.ma) && !v.an).length === 1, `Quản trị còn hơn một lựa chọn họp: ${JSON.stringify(x.viec.filter((v: any) => d.laMeetingCx(v.ma)))}`);
  }));

  check('51-1b · "+ Thêm việc" còn một lựa chọn họp; mã cũ hiện tên như họp với HV', () => {
    assert(d.LOAI_VIEC_CHON.filter(d.laMeetingCx).join() === HV, `lựa chọn họp: ${d.LOAI_VIEC_CHON}`);
    for (const k of [HV, CU]) assert(d.tenViec(k) === TEN_HOP && d.COORDINATION_KIND_LABEL[k] === TEN_HOP, `${k}: ${d.tenViec(k)} · ${d.COORDINATION_KIND_LABEL[k]}`);
  });

  const luot = all(`SELECT a.*, e.class_id AS lop, s.consultant_user_id AS tvv, c.branch_id AS cn,
      (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
     JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
      AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id`)
    .find((a) => { const r = resultOf(a); return r.sosLevel === 3 && !r.kckDuoi && !kckCuaLuot(a) && d.sosCoordinationFor(a.attempt_no, 3, routeCuaLuot(a)).includes(HV); });
  assert(luot, 'seed: cần lượt Mock FT SOS 3 có họp');
  const gvcn = loadPrincipal(luot.gvcn);
  const dong = () => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', luot.id);
  const hop = () => dong().filter((x) => d.laMeetingCx(x.kind));
  const dongBo = (muc: number) => { xoaNho(); ph.syncSosCoordination(luot, muc); xoaNho(); };
  const xoaViec = () => {
    const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(luot.id)}`;
    for (const sql of [`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec})`, `DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec})`, `DELETE FROM sos_coordination_actions WHERE attempt_id = ${Number(luot.id)}`,
      `DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ${Number(luot.id)}`, `DELETE FROM viec_sos_cha WHERE attempt_id = ${Number(luot.id)}`]) conn.prepare(sql).run();
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL WHERE id = ?').run(luot.cycle_id);
  };
  /** Lượt sinh TRƯỚC Đợt 51: đủ bước SOS 3, việc họp mang mã cũ. */
  const luotCu = () => {
    xoaViec(); dongBo(3);
    const h = hop();
    assert(h.length === 1 && h[0].kind === HV, `lên SOS 3 ra việc họp: ${JSON.stringify(h.map((x) => x.kind))}`);
    conn.prepare('UPDATE sos_coordination_actions SET kind = ? WHERE id = ?').run(CU, h[0].id);
    xoaNho();
    return h[0].id as number;
  };
  const phanMo = (id: number) => all(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, id).length;

  check('51-2a · dòng họp mã cũ đang mở / đã xong / đã bỏ: đồng bộ lại điểm, đổi mức SOS đi rồi về không sinh buổi họp thứ hai, không đụng dòng đang mở', thu(() => {
    for (const tt of ['pending', 'done', 'removed']) {
      const id = luotCu();
      if (tt === 'done') conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`).run(TODAY, id);
      if (tt === 'removed') conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'not_needed', removed_at = ?, removed_by = ? WHERE id = ?`).run(`${TODAY}T03:00:00.000Z`, P.admin.userId, id);
      const phan = phanMo(id);
      const truoc = JSON.stringify(dong());
      dongBo(3);
      assert(JSON.stringify(dong()) === truoc, `${tt}: đồng bộ lại cùng mức mà dòng đổi: ${JSON.stringify(dong().map((x) => [x.kind, x.status]))}`);
      for (const muc of [2, 3, 1, 3]) dongBo(muc);
      const h = hop();
      assert(h.length === 1 && h[0].id === id && h[0].status === tt, `${tt}: ${JSON.stringify(h.map((x) => [x.id, x.kind, x.status, x.remove_reason_code]))}`);
      assert(phanMo(id) === phan, `${tt}: phần họp mở ${phan} → ${phanMo(id)}`);
    }
  }));

  check('51-2b · bước họp mã cũ bị máy bỏ vì mức SOS giảm thì mức cũ trở lại hồi đúng dòng đó; Bỏ rồi Khôi phục tay cũng giữ một dòng', thu(() => {
    const id = luotCu();
    dongBo(2);
    if (d.sosCoordinationFor(luot.attempt_no, 2, routeCuaLuot(luot)).every((k: string) => !d.laMeetingCx(k))) assert(hop()[0].status === 'removed' && !phanMo(id), 'mức 2 không họp mà việc họp còn mở');
    dongBo(3);
    assert(hop().length === 1 && hop()[0].status === 'pending' && phanMo(id) === 2, `hồi: ${JSON.stringify(hop().map((x) => [x.kind, x.status]))} · ${phanMo(id)} phần`);
    ph.removeCoordination(P.admin, id, { reasonCode: 'not_needed' });
    xoaNho();
    const v = ph.moLaiCoordination(P.admin, id);
    assert(v.label === TEN_HOP || v.ten === TEN_HOP || JSON.stringify(v).includes(TEN_HOP), `tên: ${JSON.stringify(v).slice(0, 300)}`);
    assert(!JSON.stringify(v).includes('HV / PH'), 'dòng khôi phục còn "HV / PH"');
    dongBo(3);
    assert(hop().length === 1 && hop()[0].status === 'pending', `khôi phục: ${JSON.stringify(hop().map((x) => [x.kind, x.status]))}`);
  }));

  check('51-2c · Thêm việc họp khi lượt đã có dòng mã cũ: báo đã có, không thêm; trang cũ còn gửi mã cũ thì lưu là họp với HV', thu(() => {
    luotCu();
    for (const kind of [HV, CU]) {
      let loi = '';
      try { xoaNho(); ph.addCoordination(gvcn, luot.id, { kind }); } catch (e: any) { loi = e.message; }
      assert(/đã có/.test(loi) && hop().length === 1, `${kind}: ${loi || 'thêm được'}`);
    }
    xoaViec(); dongBo(1);
    assert(!hop().length, 'SOS 1 có họp');
    xoaNho(); ph.addCoordination(gvcn, luot.id, { kind: CU }); xoaNho();
    assert(hop().length === 1 && hop()[0].kind === HV, `thêm bằng mã cũ: ${hop().map((x) => x.kind)}`);
  }));

  check('51-2d · GVCN chọn bước phối hợp: một bước họp, tên "HV"; lượt có dòng họp mã cũ thì không thêm dòng thứ hai', thu(() => {
    ph.TU_CHON.bat = false;
    xoaViec(); dongBo(3);
    const chon = dong().find((x) => d.laChonBuoc(x.kind));
    const x = cb.xemChon(gvcn, chon.id);
    const b = x.buoc.filter((y: any) => d.laMeetingCx(y.kind));
    assert(b.length === 1 && b[0].kind === HV && b[0].ten === TEN_HOP, `bước chọn: ${JSON.stringify(x.buoc.map((y: any) => [y.kind, y.ten]))}`);
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at, updated_at) VALUES (?, ?, ?, 0, 'pending', ?, ?)`)
      .run(luot.id, luot.student_id, CU, `${TODAY}T03:00:00.000Z`, `${TODAY}T03:00:00.000Z`);
    xoaNho();
    cb.moTuyen(gvcn, chon.id, { updatedAt: chon.updated_at, bo: [] }); chayHenNgay(); xoaNho();
    assert(hop().length === 1, `mở tuyến: ${JSON.stringify(hop().map((y) => [y.kind, y.status]))}`);
  }));

  // ---------------------------------------------------------------- Việc 2: họp vi phạm ưu tiên CX
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const dx: any = await import('../phanTich/viecDaXong.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const cnId = (ma: string) => get('SELECT id FROM branches WHERE code = ?', ma).id as number;
  const MB = cnId('MB');
  let seq = 0;
  const tao = (role: string, branches: string[]) => { seq += 1;
    return accounts.createAccount(P.admin, { email: `dot51.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot51', fullName: `Thử D51 ${seq}`, roles: [{ role, branches }] }).userId as number; };
  /** Gỡ mọi người giữ vai ở MB (cả gán toàn hệ thống) — dựng "chi nhánh không có vai này". */
  const goVai = (vai: string) => { conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE role_id = (SELECT id FROM roles WHERE key = ?) AND (branch_id IS NULL OR branch_id = ?)`).run(vai, MB); xoaNho(); };
  /** HV mới ở MB FT 101 đã qua WL 1, `n` vi phạm chờ xử lý → GVCN xử lý RP 2.1 + M (có họp). */
  const emVp = (n = 1) => {
    seq += 1;
    const ten = `D51 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: t.classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d51-${ten}` });
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = get(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id`, MB).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = Array.from({ length: n }, (_x, i) => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: `Không làm bài ${i + 1}`, occurredOn: t.addDays(TODAY, -1) }).violation.id as number);
    xoaNho();
    return { sid, ten, tvv, vp };
  };
  const lanHop = (n = 1) => {
    const e = emVp(n);
    xu.khaiBac(P.coreTeacher, e.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho();
    const m = xu.xacNhanXuLy(P.coreTeacher, e.sid, { violationIds: e.vp, performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn họp phụ huynh' }); chayHenNgay(); xoaNho();
    const [xep, kq] = all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', m.id);
    assert(xep?.phan === 'xep_lich' && kq?.phan === 'ket_qua', 'lần xử lý chưa sinh hai phần họp');
    return { ...e, mid: m.id as number, xep, kq };
  };
  const giuKhoi = (id: number) => { xoaNho(); const v = gv.docViec('meeting', id); xoaNho(); return v.phuTrach as number[]; };
  const buocTuyen = (khoa: { loai: string; khoa: string }, k: string) => { xoaNho(); const b = (tuyen.dungTuyen(P.admin, khoa).buoc as any[]).find((x) => x.khoa === k); xoaNho(); return b; };
  const tuyenVp = (mid: number) => ({ loai: 'vi_pham', khoa: String(mid) });
  const dongCua = (uid: number) => { xoaNho(); const ds = (mw.myWork(loadPrincipal(uid), {}).items ?? []) as any[]; xoaNho(); return ds; };
  const theoDoiCua = (uid: number) => { xoaNho(); const ds = (gv.viecTheoDoi(loadPrincipal(uid)).nhom as any[]).flatMap((n) => n.mo); xoaNho(); return ds; };

  check('51-3a · RP 2.1 + M, chi nhánh có cả CX và GĐCN: CX nhận Kết quả họp, có việc + một tin, không đồng thời ở Đang theo dõi; họp SOS vẫn GĐCN trước', thu(() => {
    goVai('cx'); goVai('branch_director');
    const gd = tao('branch_director', ['MB']), cx = tao('cx', ['MB']); xoaNho();
    const x = lanHop();
    assert(x.kq.nguoi_luat === cx && giuKhoi(x.kq.id).join() === String(cx), `Kết quả: ${x.kq.nguoi_luat} (CX ${cx}, GĐCN ${gd})`);
    const b = buocTuyen(tuyenVp(x.mid), 'meeting:ket_qua');
    assert(b.nguoi === get('SELECT full_name t FROM users WHERE id = ?', cx).t, `Tuyến: ${JSON.stringify([b.ten, b.nguoi])}`);
    assert(dongCua(cx).some((i) => i.key === `meeting_ket_qua:${x.kq.id}`), 'CX không thấy việc');
    assert(!dongCua(gd).some((i) => i.key === `meeting_ket_qua:${x.kq.id}` && i.mine), 'GĐCN cũng giữ việc');
    const tin = all(`SELECT user_id u, title FROM notifications WHERE dedup_key LIKE ? OR dedup_key LIKE ?`, `hop-moi:${x.xep.id}:%`, `hop-moi:${x.kq.id}:%`);
    assert(tin.filter((r) => r.u === cx).length === 1 && !tin.some((r) => r.u === gd), `tin: ${JSON.stringify(tin)}`);
    const td = theoDoiCua(cx).filter((r) => r.loai === 'meeting').map((r) => r.refId);
    assert(!td.includes(x.kq.id) && td.includes(x.xep.id), `Đang theo dõi của CX: ${td} (kết quả ${x.kq.id}, xếp lịch ${x.xep.id})`);
    xoaNho();
    const pn = gv.xemGiaoViec(loadPrincipal(cx), 'meeting', x.kq.id).theoDoi.map((r: any) => r.id);
    assert(!pn.includes(cx), 'panel: CX vừa giữ vừa theo dõi');
    if (luot.cn === MB) {
      xoaViec(); dongBo(3);
      const h = get(`SELECT nguoi_luat u FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, hop()[0].id);
      assert(h.u === gd, `họp SOS: ${h.u}, phải là GĐCN ${gd}`);
    }
  }));

  check('51-3b · chi nhánh chỉ có GĐCN thì GĐCN; không ai thì Head; bước chưa sinh ghi vai theo cùng thứ tự', thu(() => {
    goVai('cx'); goVai('branch_director');
    const y = lanHop();
    const head = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.status = 'active' AND ur.user_id = ?`, giuKhoi(y.kq.id)[0]);
    assert(y.kq.nguoi_luat == null && head, `không CX, không GĐCN: ${giuKhoi(y.kq.id)}`);
    const gd = tao('branch_director', ['MB']); xoaNho();
    const x = lanHop();
    assert(x.kq.nguoi_luat === gd && giuKhoi(x.kq.id).join() === String(gd), `chỉ GĐCN: ${x.kq.nguoi_luat}`);
    assert(giuKhoi(y.kq.id)[0] !== gd, 'việc Head đang giữ nhảy sang GĐCN mới (N74)');
    assert(gv.vaiMeetingXemTruoc('ket_qua', true, MB)?.ten === 'GĐCN', 'xem trước khi chỉ có GĐCN');
    tao('cx', ['MB']); xoaNho();
    assert(gv.vaiMeetingXemTruoc('ket_qua', true, MB)?.ten === 'CX' && gv.vaiMeetingXemTruoc('ket_qua', false, MB)?.ten === 'GĐCN', 'xem trước: vi phạm CX, SOS GĐCN');
  }));

  check('51-3c · việc GĐCN đang giữ không nhảy sang CX vào sau; GĐCN hết vai thì về CX', thu(() => {
    goVai('cx'); goVai('branch_director');
    const gd = tao('branch_director', ['MB']); xoaNho();
    const x = lanHop();
    const cx = tao('cx', ['MB']); xoaNho();
    assert(giuKhoi(x.kq.id).join() === String(gd), `đang mở: ${giuKhoi(x.kq.id)}`);
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(gd);
    const gd2 = tao('branch_director', ['MB']); xoaNho();
    assert(giuKhoi(x.kq.id).join() === String(cx), `GĐCN hết vai: ${giuKhoi(x.kq.id)}, phải là CX ${cx} (GĐCN mới ${gd2})`);
  }));

  // ---------------------------------------------------------------- Việc 3: tên việc họp có "với ai"
  check('51-4 · danh sách, panel, Tuyến, chuông, Đang theo dõi, Đã hoàn thành của cùng một việc họp: cùng tên "… với HV" / "… với PH", cùng người giữ', thu(() => {
    goVai('cx'); goVai('branch_director');
    const cx = tao('cx', ['MB']), theo = tao('cx', ['MB']); xoaNho();
    const cap: [string, any, { loai: string; khoa: string }, string][] = [];
    const x = lanHop();
    for (const m of [x.xep, x.kq]) cap.push(['PH', m, tuyenVp(x.mid), x.ten]);
    xoaViec(); dongBo(3);
    const tenHv = get('SELECT full_name t FROM students WHERE id = ?', luot.student_id).t as string;
    for (const m of all('SELECT * FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan DESC', hop()[0].id)) cap.push(['HV', m, { loai: 'phoi_hop', khoa: String(luot.id) }, tenHv]);
    assert(cap.length === 4, 'thiếu ca');
    for (const [voi, m, khoa, hv] of cap) {
      const ten = `${m.phan === 'xep_lich' ? 'Xếp lịch họp' : 'Kết quả họp'} với ${voi}`, nhom = `meeting_${m.phan}`;
      assert(d.tenHop(m.phan, voi === 'PH') === ten, `hàm chung: ${d.tenHop(m.phan, voi === 'PH')}`);
      const giu = giuKhoi(m.id)[0];
      const dg = dongCua(giu).find((i) => i.key === `${nhom}:${m.id}`);
      assert((dg?.ten ?? ten) === ten && d.tenNganViec(dg) === ten && dg.tieuDe === `${ten} · ${hv}` && dg.mine, `danh sách: ${JSON.stringify([dg?.ten, dg?.tieuDe, dg?.mine])} ≠ ${ten}`);
      xoaNho();
      const k = gv.xemGiaoViec(loadPrincipal(giu), 'meeting', m.id);
      assert(k.tieuDe === `${ten} · ${hv}` && k.meeting.ten === ten && k.phuTrach[0].id === giu, `panel: ${k.tieuDe} · ${k.meeting.ten}`);
      xoaNho();
      const b = (tuyen.dungTuyen(P.admin, khoa).buoc as any[]).find((y) => y.viec?.loai === 'meeting' && y.viec.id === m.id);
      assert(b?.ten === ten && b.nguoi === k.phuTrach[0].ten, `Tuyến: ${JSON.stringify([b?.ten, b?.nguoi])} ≠ ${ten} · ${k.phuTrach[0].ten}`);
      gv.themTheoDoi(P.admin, 'meeting', m.id, { userIds: [giu === theo ? cx : theo] });
      const td = theoDoiCua(giu === theo ? cx : theo).find((r) => r.loai === 'meeting' && r.refId === m.id);
      assert(td?.tieuDe === `${ten} · ${hv}`, `Đang theo dõi: ${td?.tieuDe}`);
    }
    const tin = all(`SELECT title FROM notifications WHERE dedup_key LIKE ? OR dedup_key LIKE ?`, `hop-moi:${x.xep.id}:%`, `hop-moi:${x.kq.id}:%`).map((r) => r.title as string).sort();
    assert(tin.join() === [`Việc mới · Kết quả họp với PH · ${x.ten}`, `Việc mới · Xếp lịch họp với PH · ${x.ten}`].join(), `chuông: ${tin.join(' | ')}`);
    /* `xepTin` dò chữ "Xếp lịch họp" để chia loại tin sửa kết quả. */
    for (const [phan, loai] of [['xep_lich', 'hop_doi'], ['ket_qua', 'hop_kq']]) for (const vp of [true, false]) {
      const r = d.xepTin({ dedupKey: 'gv:meeting:1:doi_ket_qua:2', kind: 'giao_viec', nhom: null, title: `Sửa · ${d.tenHop(phan, vp)} · Lan` });
      assert(r.loai === loai, `xepTin ${phan}: ${r.loai}`);
    }
    xoaNho(); gv.xongPhanMeeting(loadPrincipal(x.kq.nguoi_luat), x.kq.id, { ketQua: 'PH đồng ý theo sát việc nộp bài' }); xoaNho();
    conn.prepare('UPDATE meeting_phan SET xong_luc = ? WHERE id = ?').run(`${TODAY}T03:00:00.000Z`, x.kq.id); xoaNho();
    const { vuaXongCuaToi } = dx;
    const v = (vuaXongCuaToi(loadPrincipal(x.kq.nguoi_luat)) as any[]).find((i) => i.key === `meeting_ket_qua:${x.kq.id}`);
    assert(v?.tieuDe?.startsWith('Kết quả họp với PH'), `Đã hoàn thành: ${JSON.stringify(v?.tieuDe)}`);
  }));

  // ---------------------------------------------------------------- Việc 4: Mô tả "ai làm gì với ai, về chuyện gì"
  const { dongMacDinh } = await import('../worklist/dongMacDinh.ts') as any;
  check('51-5a · mỗi dòng bảng Mô tả: câu máy mở đầu bằng người làm, nói gặp ai và về chuyện gì', () => {
    const sos = { sos: 3, attemptNo: 2 };
    const cau = (loai: string, row: any, o: any = {}) => dongMacDinh({ loai, id: 0, row, tieuDe: '', tenEm: '', ai: 'AI', ...o });
    for (const [co, dung] of [
      [cau('meeting', { phan: 'xep_lich', kind: CU }, { sos }), 'AI xếp lịch để GĐCN/CX gặp HV về SOS sau MT2.'],
      [cau('meeting', { phan: 'ket_qua', kind: CU }, { sos }), 'AI gặp HV về SOS 3 sau MT2, ghi kết quả họp.'],
      [cau('meeting', { phan: 'xep_lich', xu_ly_id: 1 }, { soVp: 3, bac: 'RP 2.1 + M' }), 'AI xếp lịch để CX/GĐCN gặp PH về vi phạm.'],
      [cau('meeting', { phan: 'ket_qua', xu_ly_id: 1 }, { soVp: 3, bac: 'RP 2.1 + M' }), 'AI gặp PH về 3 vi phạm, xử lý RP 2.1 + M, ghi kết quả họp.'],
      [cau('meeting', { phan: 'ket_qua', xu_ly_id: 1 }), 'AI gặp PH về vi phạm, ghi kết quả họp.'],
      [cau('phoi_hop', { kind: 'gvcn_meeting' }, { sos }), 'AI gặp HV về SOS 3 sau MT2.'],
      [cau('phoi_hop', { kind: 'talk_student' }, { sos: { sos: 1, attemptNo: 2 } }), 'AI trao đổi ngắn với HV về SOS 1 sau MT2.'],
      [cau('phoi_hop', { kind: 'other', custom_name: 'Soát vở từ vựng' }, { sos }), 'AI: Soát vở từ vựng về SOS 3 sau MT2.'],
      [cau('bao_ph', { phoi_hop_id: 1, ph_kind: 'talk_family' }, { sos }), 'AI trao đổi với PH về SOS 3 sau MT2.'],
      [cau('bao_ph', { measure_id: 1 }, { soVp: 2, bac: 'RP 1.1' }), 'AI trao đổi với PH về 2 vi phạm, xử lý RP 1.1.'],
      [cau('bao_ph', { vi_pham_them: '[1]', bao_lai_cua: 1 }), 'AI trao đổi với PH về vi phạm bổ sung.'],
      [cau('bao_ph', { tinh_hinh_id: 1 }), 'AI trao đổi với PH về tình hình học tập.'],
      [cau('bao_ph', { nhac_nho_id: 1 }), 'AI trao đổi với PH về nhắc nhở.'],
      [cau('bao_ph', { lenh_chuyen_id: 1 }), 'AI trao đổi với PH về chuyển lớp.'],
      [cau('bao_ph', { phoi_hop_id: 1, ph_kind: 'bao_ph_tvv', nhan: 'Kết quả Final' }), 'AI trao đổi với PH về kết quả Final.'],
      [cau('bao_ph', { bao_lai_cua: 1, nhan: 'RP 1.1 đã thu hồi' }), 'AI báo lại PH: xử lý RP 1.1 đã thu hồi.'],
      [cau('tra_lai', { violation_id: 1, vai_tra: 'GVCN' }), 'AI sửa vi phạm bị trả lại, gửi lại GVCN.'],
      [cau('tra_lai', { measure_id: 1, vai_tra: 'TVV' }), 'AI sửa lần xử lý bị trả lại, gửi lại TVV.'],
      [cau('ban_giao', {}, { tenEm: 'A' }), 'AI bàn giao HV lớp A cho GVCN lớp mới.'],
      [cau('ban_giao_mon', { mon: 'reading', class_id: 0 }, { tenEm: 'A' }), 'AI bàn giao phần Reading lớp A cho GV lớp mới.'],
      [cau('ban_giao_gv', {}, { tenEm: 'A' }), 'AI bàn giao lớp A cho GV mới.'],
      [cau('thi_that', {}), 'AI ghi kết quả thi thật của HV.'], [cau('buoc_tiep', {}), 'AI chốt bước tiếp với HV sau thi thật.'],
      [cau('chot_lo_trinh', {}, { tenEm: 'A' }), 'AI chốt lộ trình lớp A.'], [cau('xep_lich_mt', {}, { tieuDe: 'Xếp lịch MT1 · Lan' }), 'AI xếp lịch MT1 cho HV.'],
      [cau('bo_sung_ho_so', {}), 'AI bổ sung thông tin còn thiếu của HV.'],
    ]) assert(co === dung, `"${co}" ≠ "${dung}"`);
  });

  const VAI = /^(Head|GĐCN\/CX|GVCN|GĐCN|CX|BPXL|TVV|Lead TVV|GV( [A-Z][\w +&-]*)?)(:| [a-zà-ỹđ])/;
  check('51-5b · mọi việc tự giao đang có: câu Mô tả mở đầu bằng vai đang giữ việc, hoặc tên người đang giữ', () => {
    const mau = new Map<string, string>();
    for (const [b, loai] of Object.entries(gv.LOAI_CUA_BANG) as [string, string][]) {
      if (['van_hanh', 'xu_ly', 'da_thuc_hien', 'tinh_hinh'].includes(loai)) continue;
      for (const r of all(`SELECT id FROM ${b} ORDER BY id DESC LIMIT 40`)) {
        xoaNho(); let k: any; try { k = gv.xemGiaoViec(P.admin, loai, r.id); } catch { continue; }
        if (!k.moTaTuDong) continue;
        const ten = k.phuTrach[0]?.ten;
        assert(VAI.test(k.moTaTuDong) || (ten && k.moTaTuDong.startsWith(`${ten} `)), `${loai}:${r.id} (${ten}): ${k.moTaTuDong}`);
        if (loai !== 'ban_giao_gv' && !k.duocGiao) assert(VAI.test(k.moTaTuDong), `${loai}:${r.id} theo luật mà không ghi vai: ${k.moTaTuDong}`);
        mau.set(`${loai} · ${k.moTaTuDong.split(' ').slice(0, 4).join(' ')}`, k.moTaTuDong);
      }
    }
    xoaNho();
    console.log([...mau].map(([, c]) => `      ${c}`).join('\n'));
  });

  check('51-5c · giao tay: người cùng vai thì ghi vai, người khác vai thì ghi tên; mô tả người gõ giữ nguyên', thu(() => {
    goVai('cx'); goVai('branch_director');
    const cx = tao('cx', ['MB']); xoaNho();
    const x = lanHop(2);
    const cau = (id: number) => { xoaNho(); const k = gv.xemGiaoViec(P.admin, 'meeting', id); xoaNho(); return k; };
    const duoi = 'gặp PH về 2 vi phạm, xử lý RP 2.1 + M, ghi kết quả họp.';
    assert(cau(x.kq.id).moTaTuDong === `CX ${duoi}`, cau(x.kq.id).moTaTuDong);
    const giao = (u: number, cu: number | null) => { xoaNho(); gv.doiPhuTrach(P.admin, 'meeting', x.kq.id, { userId: u, phuTrachCu: cu }); xoaNho(); };
    const gd = tao('branch_director', ['MB']); giao(gd, null);
    assert(cau(x.kq.id).moTaTuDong === `GĐCN ${duoi}`, `giao GĐCN: ${cau(x.kq.id).moTaTuDong}`);
    giao(P.subjectTeacher.userId, gd);
    const ten = get('SELECT full_name t FROM users WHERE id = ?', P.subjectTeacher.userId).t;
    assert(cau(x.kq.id).moTaTuDong === `${ten} ${duoi}`, `giao GV: ${cau(x.kq.id).moTaTuDong}`);
    gv.suaMoTa(P.admin, 'meeting', x.kq.id, { moTa: 'Gọi PH trước 18h', moTaCu: '' });
    assert(cau(x.kq.id).moTa?.noiDung === 'Gọi PH trước 18h', 'chữ người gõ bị câu máy thay');
  }));

  check('51-5e · N504: vi phạm bị trả lại ghi "gửi lại" đúng vai người đã trả (GVCN, TVV, CX, Head)', thu(() => {
    const e = emVp(1), cx = tao('cx', ['MB']); xoaNho();
    const gvcnLop = P.coreTeacher.userId, head = P.mbManager.userId;
    const id = Number(conn.prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, trang_thai) VALUES (?, ?, 'Ghi rõ buổi nào', ?, ?, ?, ?, 'mo')`)
      .run(e.sid, e.vp[0], e.tvv, new Date().toISOString(), t.addDays(TODAY, 3), P.subjectTeacher.userId).lastInsertRowid);
    for (const [u, vai] of [[e.tvv, 'TVV'], [cx, 'CX'], [head, 'Head'], [gvcnLop, 'GVCN']] as const) {
      conn.prepare('UPDATE vi_pham_tra_lai SET nguoi_tra = ? WHERE id = ?').run(u, id); xoaNho();
      const c = gv.xemGiaoViec(P.admin, 'tra_lai', id).moTaTuDong; xoaNho();
      assert(c === `GV sửa vi phạm bị trả lại, gửi lại ${vai}.`, `${vai}: ${c}`);
    }
  }));

  check('51-5d · việc chính SOS: mỗi vai một dòng, có BPXL, chỉ vai có việc; việc chính vi phạm: bậc có họp đủ bốn vai, bậc khác hai vai, không ghi vào dữ liệu', thu(() => {
    xoaViec(); dongBo(3);
    const cau = (id: number) => { xoaNho(); return ph.moTaSosTuDong([id]).get(id) as string; };
    const vai = (s: string) => s.split('\n').filter((l) => /^- \*\*(GVCN|TVV|BPXL|GĐCN\/CX|CX\/GĐCN):\*\*/.test(l));
    const s = cau(luot.id);
    const kind = new Set(dong().filter((x) => x.status !== 'removed').map((x) => x.kind));
    assert(vai(s).join('\n') === [kind.has('gvcn_meeting') && `- **GVCN:** gặp HV về kết quả MT${luot.attempt_no}.`, kind.has('talk_family') && '- **TVV:** trao đổi với PH.', '- **BPXL:** xếp lịch để GĐCN/CX gặp HV.',
      '- **GĐCN/CX:** gặp HV để nắm nguyện vọng, khó khăn và thống nhất định hướng hỗ trợ, ghi kết quả họp.'].filter(Boolean).join('\n'), `SOS 3: ${s}`);
    const HAI = ['- **GVCN:** xử lý vi phạm với HV.', '- **TVV:** trao đổi với PH.'], BON = [...HAI, '- **BPXL:** xếp lịch để CX/GĐCN gặp PH.', '- **CX/GĐCN:** gặp PH, ghi kết quả họp.'];
    const e = emVp(1);
    const moKhoi = (sid: number) => { xoaNho(); const k = gv.xemGiaoViec(P.coreTeacher, 'xu_ly', sid); xoaNho(); return k; };
    assert(vai(moKhoi(e.sid).moTaTuDong).join() === HAI.join(), `bậc kế không họp: ${moKhoi(e.sid).moTaTuDong}`);
    xu.khaiBac(P.coreTeacher, e.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    const mo = moKhoi(e.sid).moTaTuDong as string;
    assert(vai(mo).join() === BON.join(), `bậc kế có họp: ${mo}`);
    /* Web (theo ô đang tích) ra cùng câu với máy chủ. */
    const ngay = all('SELECT occurred_on n FROM violations WHERE student_id = ?', e.sid).map((r) => r.n as string);
    assert(d.moTaDangTich(ngay, /^\*\*(.+?)\*\*/.exec(mo)![1], 'report_4_meeting') === mo, `web khác máy chủ: ${d.moTaDangTich(ngay, 'x', 'report_4_meeting')} | ${mo}`);
    xoaNho(); const m = xu.xacNhanXuLy(P.coreTeacher, e.sid, { violationIds: e.vp, performedOn: TODAY, performerName: null, note: '' }); chayHenNgay(); xoaNho();
    assert(!/BPXL|gặp PH/.test(get('SELECT note FROM discipline_measures WHERE id = ?', m.id).note ?? ''), 'dòng vai lọt vào note');
    const kq = get(`SELECT id FROM meeting_phan WHERE xu_ly_id = ? AND phan = 'ket_qua'`, m.id).id;
    const vc = gv.xemGiaoViec(P.admin, 'meeting', kq).viecChinh; xoaNho();
    assert(vc.tuDong && vai(vc.moTa).join() === BON.join(), `việc chính ở việc họp: ${JSON.stringify(vc)}`);
    assert(vai(moKhoi(e.sid).moTaTuDong).join() === BON.join() && xu.xemXuLy(P.coreTeacher, m.id).moTaMay === vc.moTa, 'việc đã xong khác câu');
  }));

  check('51-6 · BPXL và Lead BPXL đọc việc họp vi phạm (danh sách, panel, Tuyến, chuông, Đang theo dõi): không bậc, không số vi phạm, không mô tả việc chính', thu(() => {
    const x = lanHop(3);
    const lead = tao('scheduler', []), bp = tao('scheduler', ['MB']); xoaNho();
    conn.prepare('UPDATE meeting_phan SET phu_trach_id = ? WHERE id = ?').run(bp, x.xep.id);
    gv.themTheoDoi(P.admin, 'meeting', x.xep.id, { userIds: [lead] });
    for (const [ai, u] of [['BPXL', bp], ['Lead BPXL', lead]] as const) {
      xoaNho(); const p = loadPrincipal(u);
      const k = gv.xemGiaoViec(p, 'meeting', x.xep.id); xoaNho();
      assert(k.viecChinh === null && k.moTaTuDong === 'BPXL xếp lịch để CX/GĐCN gặp PH về vi phạm.', `${ai}: ${k.moTaTuDong}`);
      const cho: [string, unknown][] = [['panel', k], ['Tuyến', tuyen.dungTuyen(p, tuyenVp(x.mid))], ['danh sách', dongCua(u).filter((i) => i.key?.endsWith(`:${x.xep.id}`))],
        ['Đang theo dõi', theoDoiCua(u)], ['chuông', all('SELECT title, body FROM notifications WHERE user_id = ?', u)]];
      for (const [o, v] of cho) { const lo = /RP 2\.1|Report 4|\d+ vi phạm|Không làm bài|Nhắc nhở và hẹn/.exec(JSON.stringify(v)); assert(!lo, `${ai} · ${o} lộ "${lo?.[0]}"`); }
    }
  }));

  check('51-7 · số câu SQL của /my-work, panel việc họp, Tuyến không tăng so với trước Đợt 51', thu(() => {
    goVai('cx'); goVai('branch_director');
    const cx = tao('cx', ['MB']); xoaNho();
    const x = lanHop(2);
    const dem = (fn: () => unknown): number => { xoaNho(); const n = chayTrongRequest('GET', () => { const a = soCauSql(); fn(); return soCauSql() - a; }) as number; xoaNho(); return n; };
    const p = loadPrincipal(cx);
    const so = { viec: dem(() => mw.myWork(p, {})), xep: dem(() => gv.xemGiaoViec(P.admin, 'meeting', x.xep.id)), kq: dem(() => gv.xemGiaoViec(p, 'meeting', x.kq.id)), bao: dem(() => gv.xemGiaoViec(P.admin, 'bao_ph', get('SELECT id FROM viec_bao_ph WHERE measure_id = ?', x.mid).id)),
      sos: dem(() => ph.moTaSosTuDong([luot.id])), tuyen: dem(() => tuyen.dungTuyen(P.admin, tuyenVp(x.mid))) };
    console.log(`      (đo: ${JSON.stringify(so)})`);
    for (const [k, tran] of Object.entries(TRAN_CAU)) assert((so as any)[k] <= tran, `${k}: ${(so as any)[k]} câu, trước Đợt 51 là ${tran}`);
  }));

  // ---------------------------------------------------------------- Việc 5: chữ còn lại
  const fs = await import('node:fs');
  check('51-8 · không còn chữ nào ghi họp gặp "HV và PH", CX ghi kết quả họp SOS, hay lời gợi ý mời PH vào họp SOS; hướng dẫn CX nói đúng hai thứ tự', () => {
    const tep = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(tests|migrate|seed|en)$/.test(e.name) ? [] : tep(`${dir}/${e.name}`)) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    const CU_CHU = /gặp HV và PH|với HV và PH|họp[^'`]{0,20}HV \/ PH|xếp lịch · CX ghi kết quả|mời ai họp|HV, PH nói gì/;
    const sai = ['shared', 'server/src', 'web/src'].flatMap(tep).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l: string, i: number) => [`${f}:${i + 1}`, l] as const))
      .filter(([, l]) => !/^\s*(\*|\/\/|\/\*)/.test(l) && CU_CHU.test(l.replace(/\/\*.*?\*\/|\/\/ .*$/g, '')));
    assert(!sai.length, sai.map(([o, l]) => `${o} ${l.trim().slice(0, 120)}`).join('\n'));
    const cx = fs.readFileSync('shared/huongDan/cx.ts', 'utf8');
    assert(/với HV \(SOS\) mặc định GĐCN, rồi CX, Head; với PH \(vi phạm\)[^']*mặc định CX, rồi GĐCN, Head/.test(cx), 'hướng dẫn CX');
  });
}
