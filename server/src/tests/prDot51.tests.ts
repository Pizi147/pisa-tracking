/**
 * PHÉP KIỂM Đợt 51 (N509, chủ SP 26/12): mỗi việc ghi rõ ai làm gì với ai — họp SOS luôn gặp HV; họp vi phạm gặp PH, ưu tiên CX.
 * Mọi ca ghi chạy trong một giao dịch rồi cuộn lại.
 */
export async function runPrDot51Tests(t: any) {
  const { check, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const ch: any = await import('../platform/cauHinhCaseSos.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const { resultOf, kckCuaLuot, routeCuaLuot } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { chayHenNgay, tx } = await import('../db.ts');
  console.log('\nĐợt 51 · N509: mỗi việc ghi rõ ai làm gì với ai');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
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
}
