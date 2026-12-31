/**
 * PHÉP KIỂM N91 (chủ SP 30/11, plan.md 1.6 N91 — sửa N78 riêng cho Phối hợp SOS): một lần lên SOS = MỘT việc chính "SOS · {HV}" (GVCN phụ trách, mô tả lập sẵn,
 * GVCN sửa / gia hạn / Hoàn thành; tự xong khi mọi việc con xong / bỏ); mọi việc phối hợp là việc con hiện NGAY (TVV Trao đổi gia đình, hai phần Meeting),
 * hạn 5 ngày từ lúc lên SOS (cấu hình riêng thắng); cha không cộng thêm việc khi người xem đã có việc con; lượt đang chạy chuyển đổi không mất / không nhân đôi.
 */
export async function runPrN91Tests(t: any) {
  const { check, checkAsync, assert, conn, TODAY, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const sv: any = await import('../classes/hocVienSos.ts');
  const { TRAN_TUYEN } = await import('./tocDoDuong.ts') as any;
  const ph: any = await import('../yThuc/phoiHop.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const nodeFsN139: any = await import('node:fs');
  const casesMod: any = await import('../cases/cases.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const caseLop: any = await import('../cases/caseLop.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { viecCuaHocVien } = await import('../students/viecHocVien.ts');
  const { migratePrN91 } = await import('../migrate/prN91.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const require_viecDaXong: any = await import('../phanTich/viecDaXong.ts');
  const khoTep: any = await import('../platform/khoTep.ts');
  console.log('\nN91 · Phối hợp SOS = việc chính, việc con hiện ngay');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const items = (p: any, f: Record<string, unknown> = {}) => { xoaNho(); return ((myWork(p, f) as any).items ?? []) as any[]; };
  /** Lượt Mock FT của em đang học lớp có GVCN + TVV — xoá việc phối hợp cũ, lên SOS 3 như MT2 (Trao đổi gia đình · GVCN meeting · Meeting CX HV). */
  const lenSos = () => {
    const a = get(`SELECT a.id, a.student_id, a.cycle_id, e.class_id, s.full_name,
        (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
       FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
       JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id LIMIT 1`);
    assert(a, 'seed: cần lượt Mock FT');
    for (const x of all('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', a.id)) {
      conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(x.id);
      conn.prepare('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?').run(x.id);
    }
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(a.id);
    xoaNho();
    ph.syncSosCoordination({ id: a.id, student_id: a.student_id, attempt_no: 2, cycle_id: a.cycle_id }, 3);
    xoaNho();
    const x = (kind: string) => get('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', a.id, kind);
    return { ...a, tf: x('talk_family'), gm: x('gvcn_meeting'), cx: x('cx_meeting_student') };
  };

  check('N91-1 · lên SOS: mọi việc con hiện NGAY — TVV Trao đổi gia đình mở dù GVCN chưa xác nhận; hai phần Meeting (Xếp lịch · Kết quả) mở; mọi việc con có hạn', () => thu(() => {
    const l = lenSos();
    assert(l.tf && l.gm && l.cx, 'lượt thiếu việc');
    const tvv = get('SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ?', l.tf.id);
    assert(tvv?.trang_thai === 'mo', `TVV chưa có việc / chưa mở: ${JSON.stringify(tvv)}`);
    const phan = all('SELECT phan, trang_thai FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan', l.cx.id);
    assert(phan.map((r) => `${r.phan}:${r.trang_thai}`).join() === 'ket_qua:mo,xep_lich:mo', `phần Meeting (N273 c4: hai phần cùng lúc): ${JSON.stringify(phan)}`);
    const sos = d.ngayTheoGioVN(l.gm.created_at);
    assert(d.hanPhoiHop('gvcn_meeting', l.gm.created_at, null, l.gm.pb_moc) === d.hanChuNhat(sos, 4), 'GVCN meeting: hạn Chủ nhật tối thiểu 4 ngày từ ngày lên SOS (N479)');
    const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).buoc;
    assert(!b.some((x: any) => x.trangThai === 'cho'), `Tuyến còn bước ○ chờ (N273 c4): ${JSON.stringify(b.filter((x: any) => x.trangThai === 'cho').map((x: any) => x.ten))}`);
    const bpxl = items(P.admin, { nguoi: 'tat-ca' }).some((i) => i.group === 'meeting_xep_lich' && i.phoiHopId === l.cx.id);
    assert(bpxl, 'Xếp lịch họp chưa ở Công việc khi GVCN chưa xác nhận');
  }));

  check('N91-2 · GVCN xác nhận rồi Hoàn tác Meeting: hai phần Meeting và việc TVV GIỮ nguyên (không chờ GVCN); GVCN bỏ Meeting → phần đóng', () => thu(() => {
    const l = lenSos();
    ph.confirmCoordination(P.admin, l.cx.id, { performedOn: TODAY, note: 'Cần họp CX với em' });
    ph.moLaiCoordination(P.admin, l.cx.id);
    xoaNho();
    assert(all('SELECT trang_thai FROM meeting_phan WHERE phoi_hop_id = ?', l.cx.id).every((r) => r.trang_thai === 'mo'), 'Hoàn tác GVCN đóng phần Meeting');
    assert(get('SELECT trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ?', l.tf.id).trang_thai === 'mo', 'Hoàn tác GVCN đóng việc TVV');
    ph.removeCoordination(P.admin, l.cx.id, { reasonCode: 'not_needed' });
    assert(all('SELECT trang_thai FROM meeting_phan WHERE phoi_hop_id = ?', l.cx.id).every((r) => r.trang_thai === 'bo'), 'bỏ Meeting mà phần còn mở');
  }));

  check('N91-3 · việc chính "SOS · {HV}": GVCN phụ trách, mô tả lập sẵn (lượt · điểm · thiếu mỗi kỹ năng), hạn theo bước muộn nhất (N479); GVCN sửa mô tả (lịch sử) → việc con (Tuyến của mọi bước) thấy mô tả mới', () => thu(() => {
    const l = lenSos();
    const c = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).cha;
    assert(c && c.ten === `SOS · ${l.full_name}` && c.phuTrach?.id === l.gvcn && c.trangThai === 'mo' && /MT\d/.test(c.moTa ?? '') && c.moTaTuDong, `cha: ${JSON.stringify(c)}`);
    assert(c.han === d.hanChuNhatSau(l.gm.created_at), `hạn cha ${c.han}`);
    cha.suaMoTaCha(loadPrincipal(l.gvcn), l.id, { moTa: 'Em yếu L, W — TVV nhắc PH cho em luyện nghe mỗi tối', moTaCu: c.moTa });
    xoaNho();
    const c2 = tuyen.dungTuyen(loadPrincipal(get('SELECT consultant_user_id u FROM students WHERE id = ?', l.student_id).u), { loai: 'phoi_hop', khoa: String(l.id) }).cha;
    assert(c2.moTa === 'Em yếu L, W — TVV nhắc PH cho em luyện nghe mỗi tối' && !c2.moTaTuDong && c2.lichSu.some((x: any) => x.truong === 'mo_ta'), `TVV thấy: ${JSON.stringify(c2)}`);
  }));

  check('N91-4 · GVCN gia hạn việc chính (không dời hạn việc con) · Hoàn thành việc chính khi con còn mở (việc con của GVCN khép theo việc chính — N269 ①; việc TVV giữ, N86) · Hoàn tác mở lại', () => thu(() => {
    const l = lenSos();
    const p = loadPrincipal(l.gvcn);
    const hanCon = d.hanPhoiHop('gvcn_meeting', l.gm.created_at, null, l.gm.pb_moc);
    const c = cha.suaHanCha(p, l.id, { han: d.addDaysIso(TODAY, 20), hanCu: null });
    assert(c.han === d.addDaysIso(TODAY, 20) && d.hanPhoiHop('gvcn_meeting', get('SELECT created_at FROM sos_coordination_actions WHERE id = ?', l.gm.id).created_at, null, l.gm.pb_moc) === hanCon, 'gia hạn cha dời hạn con');
    const x = cha.hoanThanhCha(p, l.id, {});
    assert(x.trangThai === 'xong' && get('SELECT remove_reason_code r FROM sos_coordination_actions WHERE id = ?', l.gm.id).r === 'system_theo_cha'
      && get('SELECT trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ?', l.tf.id).trang_thai === 'mo', `hoàn thành: ${JSON.stringify(x)}`);
    const y = cha.hoanThanhCha(p, l.id, { hoanTac: true, nhanh: true });   // N273 c8: Hoàn tác trên toast mở lại việc con khép theo; "Mở lại" về sau giữ việc con (prN273d)
    assert(y.trangThai === 'mo' && get('SELECT status FROM sos_coordination_actions WHERE id = ?', l.gm.id).status === 'pending', 'Hoàn tác không mở lại việc con đã khép');
    let ma: number | null = null;
    try { cha.hoanThanhCha(loadPrincipal(get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' LIMIT 1`).u), l.id, {}); } catch (e: any) { ma = e?.status ?? -1; }
    assert(ma === 403, `TVV hoàn thành việc chính: ${ma}`);
  }));

  check('N91-7 · xoá HV: dọn hết dữ liệu việc chính SOS — hạn / Hoàn thành (`viec_sos_cha`), mô tả GVCN sửa (`viec_mo_ta` loai sos), lịch sử (`viec_giao_lan` loai sos)', () => thu(() => {
    const l = lenSos();
    const p = loadPrincipal(l.gvcn);
    cha.suaMoTaCha(p, l.id, { moTa: 'Mô tả GVCN sửa' });
    cha.suaHanCha(p, l.id, { han: d.addDaysIso(TODAY, 9), hanCu: null });
    const con = () => [get(`SELECT COUNT(*) n FROM viec_sos_cha WHERE attempt_id = ?`, l.id).n, get(`SELECT COUNT(*) n FROM viec_mo_ta WHERE loai = 'sos' AND ref_id = ?`, l.id).n,
      get(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?`, l.id).n];
    assert(con().every((n) => n > 0), `chưa ghi đủ: ${con()}`);
    khoTep.datKhoTepChoKiemThu({ async ghi() {}, async doc() { return null; }, async xoa() {} });
    try { xoaHV.xoaHocVien(P.admin, l.student_id); } finally { khoTep.datKhoTepChoKiemThu(null); }
    assert(con().every((n) => n === 0), `còn sót dữ liệu việc chính sau xoá HV: ${con()}`);
  }));

  check('N91-5 · việc chính TỰ XONG khi mọi việc con xong / bỏ (lịch sử "Tự xong theo việc con"); YT-3 (PTA 02/12): dòng việc chính "SOS · {HV}" có khi GVCN còn việc con (N206 Q3), việc con của GVCN lồng dưới (`dong`, đếm việc chính + việc con, N583); không vào sổ nghĩa vụ', () => thu(() => {
    const l = lenSos();
    const p = loadPrincipal(l.gvcn);
    const coCha = () => items(p).some((i) => i.key === `sos_cha:${l.id}` && i.mine);
    assert(coCha(), 'GVCN còn việc con → vẫn phải có dòng việc chính (YT-3)');
    {
      xoaNho();
      const w = myWork(p, {}) as any;
      const cha = w.dong.find((x: any) => x.key === `sos_cha:${l.id}`);
      assert(cha?.con?.some((c: any) => c.key === `phoi_hop_viec:${l.gm.id}`), `việc con của GVCN lồng dưới việc chính: ${JSON.stringify(cha?.con?.map((c: any) => c.key))}`);
      const conCua = cha.con.filter((c: any) => c.ownerId === cha.ownerId).length;
      assert(conCua > 0 && d.donViDem([cha]).length === 1 + conCua, 'N583 (thay N139): một dòng, đếm việc chính + từng việc con của GVCN');
      /* N139 (chủ SP 03/12): web không vẽ dòng việc con lồng dưới việc chính SOS — ô chi tiết gọn "MTn · W… · a/b"; badge / chuông đếm theo dòng (`donViDem`). */
      const web = nodeFsN139.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
      assert(web.includes('{con && mo && !laCha && (') && !web.includes("t('Bạn: {viec}'"), 'web còn lồng dòng việc con SOS / còn "Bạn: …" (chủ SP: gọn)');
    }
    ph.confirmCoordination(p, l.gm.id, { performedOn: TODAY, note: 'Đã meeting với em' });
    ph.confirmCoordination(p, l.cx.id, { performedOn: TODAY, note: 'Cần họp CX với em' });
    xoaNho();
    assert(!coCha(), 'N206 Q3: GVCN hết việc con, các bước khác còn mở → "SOS · {HV}" rời Công việc (chỉ ở Đang theo dõi)');
    assert(!(nv.tinhViecChiNhanh(get('SELECT branch_id b FROM classes WHERE id = ?', l.class_id).b) as any[]).some((x) => String(x.khoa).includes('sos_cha:')), 'việc chính vào sổ nghĩa vụ');
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE phoi_hop_id = ?`).run(l.tf.id);
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong', xong_luc = ? WHERE phoi_hop_id = ?`).run(new Date().toISOString(), l.cx.id);
    xoaNho();
    const c = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).cha;
    assert(c.trangThai === 'tu_xong' && c.lichSu.some((x: any) => x.truong === 'tu_xong_con'), `tự xong (N273 c2: dòng dữ liệu + lịch sử "tu_xong_con"): ${JSON.stringify({ tt: c.trangThai, ls: c.lichSu, dem: get('SELECT * FROM v_sos_cha_dem WHERE attempt_id = ?', l.id), cha: get('SELECT * FROM viec_sos_cha WHERE attempt_id = ?', l.id) })}`);
    assert(!coCha(), 'việc chính đã tự xong mà còn dòng');
  }));

  check('N91-13 (chủ SP 03/12: dòng "2/4" ↔ Tuyến "Xong 6/6") · "Xong n/m" của dòng việc chính = đầu Tuyến panel (cùng `tomTat`) — mọi vai xem, trước và sau khi làm', () => thu(() => {
    const l = lenSos();
    const khop = (p: any, ten: string) => {
      xoaNho();
      const r = items(p, { nguoi: 'tat-ca' }).concat(items(p)).find((i) => i.key === `sos_cha:${l.id}`);
      if (!r) return;
      xoaNho();
      const t = tuyen.tomTat(tuyen.dungTuyen(p, { loai: 'phoi_hop', khoa: String(l.id) }));
      assert(r.conXong === t.xong && r.conTong === t.tong, `${ten}: dòng ${r.conXong}/${r.conTong} ≠ Tuyến ${t.xong}/${t.tong}`);
    };
    const gv = loadPrincipal(l.gvcn);
    khop(gv, 'GVCN trước'); khop(P.admin, 'QT trước');
    ph.confirmCoordination(gv, l.gm.id, { performedOn: TODAY, note: 'Đã meeting với em' });
    khop(gv, 'GVCN sau'); khop(P.admin, 'QT sau');
  }));

  /* E1 / E2 (mockup v33): việc chính SOS có khối Case & phương án (cùng câu); panel Case của HV đang SOS có dòng "SOS · Phối hợp · Xong a/b" (một câu). */
  check('N91-14 (E1 · E2, mockup v33) · việc chính mang Case của lượt theo kỹ năng (trạng thái một bộ chữ); người không xem được Case → không có; Case có dòng SOS cùng số "Xong" với Tuyến', () => thu(() => {
    const ca = get(`SELECT c.id, g.attempt_id AS a FROM sos_cases c JOIN case_signals g ON g.case_id = c.id AND g.status != 'withdrawn'
        JOIN students s ON s.id = c.student_id AND s.archived_at IS NULL
       WHERE c.tam = 0 AND c.status != 'done' AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = g.attempt_id AND x.status = 'pending')
       ORDER BY c.id LIMIT 1`);
    assert(ca, 'seed: cần Case thật của một lượt SOS còn việc phối hợp');
    xoaNho();
    const t1 = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(ca.a) });
    const cs = t1.cha?.cases ?? [];
    assert(cs.some((c: any) => c.id === ca.id), `khối Case thiếu Case ${ca.id}: ${JSON.stringify(cs.map((c: any) => c.id))}`);
    assert(cs.every((c: any) => ['cho_mo_ta', 'cho_xac_nhan', 'cho_chon', 'dang', 'xong'].includes(c.trangThai) && typeof c.kyNang === 'string'), `trạng thái: ${JSON.stringify(cs)}`);
    const bpxl = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler'
        AND NOT EXISTS (SELECT 1 FROM user_roles u2 JOIN roles r2 ON r2.id = u2.role_id WHERE u2.user_id = u.id AND r2.key != 'scheduler') LIMIT 1`);
    if (bpxl) { xoaNho(); let tb: any = null; try { tb = tuyen.dungTuyen(loadPrincipal(bpxl.id), { loai: 'phoi_hop', khoa: String(ca.a) }); } catch { /* không xem được tuyến = càng không thấy Case */ } assert(!tb?.cha?.cases, 'BPXL không xem Case → không khối Case'); }
    xoaNho();
    const cd: any = (casesMod as any).caseDetail(P.admin, ca.id);
    if (cd.sosCha) {
      xoaNho();
      const t2 = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(cd.sosCha.attemptId) });
      assert(cd.sosCha.xong === t2.xong && cd.sosCha.tong === t2.tong, `dòng SOS ở Case ${cd.sosCha.xong}/${cd.sosCha.tong} ≠ Tuyến ${t2.xong}/${t2.tong}`);
      /* XM #2660 (e2): hàng chip kỹ năng = Case của lượt SOS, cùng bộ trạng thái với khối Case & phương án. */
      const ma = new Map((t2.cha?.cases ?? []).map((c: any) => [c.id, c.trangThai]));
      assert(cd.sosCha.cases.length === ma.size && cd.sosCha.cases.every((c: any) => ma.get(c.id) === c.trangThai), `chip ${JSON.stringify(cd.sosCha.cases)} ≠ khối ${JSON.stringify([...ma])}`);
    }
    /* XM #2660 (e1b): phần bung có "MT trước" (điểm cùng kỹ năng lượt Mock liền trước) + "Việc tiếp · người · hạn" CÙNG việc tiếp của HV & Lớp (`tomTatCase`). */
    const c1 = cs.find((c: any) => c.id === ca.id);
    assert('truoc' in c1 && (c1.truoc === null || typeof c1.truoc === 'number'), `MT trước: ${JSON.stringify(c1)}`);
    {   // lượt Mock liền trước cùng lộ trình có điểm kỹ năng của Case → "MT trước" = điểm đó (giao dịch `thu` trả lại)
      const a = get('SELECT cycle_id, student_id, attempt_no FROM assessment_attempts WHERE id = ?', ca.a);
      let truocId = get(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND student_id = ? AND attempt_no < ? AND COALESCE(kind, 'mock') = 'mock' AND status != 'cancelled'
          ORDER BY attempt_no DESC LIMIT 1`, a.cycle_id, a.student_id, a.attempt_no)?.id;
      if (!truocId) { conn.prepare(`UPDATE assessment_attempts SET attempt_no = attempt_no + 1 WHERE id = ?`).run(ca.a); truocId = Number(conn.prepare(`INSERT INTO assessment_attempts (student_id, cycle_id, attempt_no, kind, status) SELECT student_id, cycle_id, ?, 'mock', 'done' FROM assessment_attempts WHERE id = ?`).run(a.attempt_no, ca.a).lastInsertRowid); }
      const kn = get('SELECT category FROM sos_cases WHERE id = ?', ca.id).category;
      conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(truocId, kn);
      conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?, ?, 4.5)').run(truocId, kn);
      xoaNho();
      const lai = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(ca.a) }).cha.cases.find((c: any) => c.id === ca.id);
      assert(lai.truoc === 4.5, `MT trước ${lai.truoc} ≠ 4.5 (điểm ${kn} lượt ${truocId})`);
    }
    xoaNho();
    const tom = sv.tomTatCase(casesMod.listCases(P.admin, { studentId: get('SELECT student_id FROM sos_cases WHERE id = ?', ca.id).student_id }).rows.filter((c: any) => c.id === ca.id)).get(ca.id);
    assert(JSON.stringify(c1.viecTiep ?? null) === JSON.stringify(tom?.viecTiep ?? null), `việc tiếp ${JSON.stringify(c1.viecTiep)} ≠ HV & Lớp ${JSON.stringify(tom?.viecTiep)}`);
    /* XM-5: số câu GET /tuyen/phoi_hop có Case (khối Case & phương án + việc tiếp) — trần TRAN_TUYEN.phoiHopCase, không theo số Case. */
    let n = 0;
    xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(ca.a) }); n = soCauSql() - c0; });
    console.log(`    đo: /tuyen/phoi_hop có ${cs.length} Case: ${n} câu`);
    assert(n <= TRAN_TUYEN.phoiHopCase.cau, `câu ${n} > ${TRAN_TUYEN.phoiHopCase.cau}`);
    /* N278 ⑥: Mô tả mang id `case_issues` (nút Dịch tại khối); Việc tiếp mang paId + paMoTa (Nội dung PA người gõ) — cùng câu, không thêm câu (trần dưới). */
    {
      assert('mtId' in c1 && (c1.viecTiep == null || ('paId' in c1.viecTiep && 'paMoTa' in c1.viecTiep)), `thiếu mtId / paId / paMoTa: ${JSON.stringify(c1)}`);
      if (!get(`SELECT 1 FROM case_issues WHERE case_id = ? AND role = 'primary'`, ca.id)) {   // seed chưa có Mô tả chính → thêm một (giao dịch `thu` trả lại)
        conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, observation, created_at) VALUES (?, 'primary', 'student.academic.reading.detail', 'Needs more practice with skimming', ?)`).run(ca.id, TODAY);
      }
      const mt = get(`SELECT id, observation FROM case_issues WHERE case_id = ? AND role = 'primary' ORDER BY id LIMIT 1`, ca.id);
      xoaNho();
      const c2 = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(ca.a) }).cha.cases.find((c: any) => c.id === ca.id);
      assert(c2.mtId === mt.id && c2.moTa === mt.observation, `mtId ${c2.mtId} / ${c2.moTa} ≠ case_issues ${mt.id} / ${mt.observation}`);
      /* Hồ sơ HV / HV & Lớp (`tomTatCase`): Mô tả mang id, PA mang Nội dung người gõ — nút Dịch tại chỗ. */
      const tom2 = sv.tomTatCase(casesMod.listCases(P.admin, { studentId: get('SELECT student_id FROM sos_cases WHERE id = ?', ca.id).student_id }).rows.filter((c: any) => c.id === ca.id)).get(ca.id);
      assert(tom2.nhanXetId === mt.id && tom2.nhanXet === mt.observation && tom2.pa.every((p: any) => 'moTa' in p), `tomTatCase nhanXetId / pa.moTa: ${JSON.stringify({ id: tom2.nhanXetId, pa: tom2.pa })}`);
      const { viecTiepNguoi } = caseLop;
      const x = { viecTiep: { chu: 'Kết quả PA Read: one article a day', han: '2026-12-20', loaiHan: 'cap-nhat-pa', paId: 7 },
        pas: [{ id: 6, nguoi: 'B', moTa: null }, { id: 7, nguoi: 'A', moTa: 'Read: one article a day' }] };
      const v = viecTiepNguoi(x, 'Giữ', '2026-12-18');
      assert(v.paId === 7 && v.paMoTa === 'Read: one article a day' && v.nguoi === 'A' && v.chu === x.viecTiep.chu && !v.quaHan, `viecTiepNguoi PA: ${JSON.stringify(v)}`);
      const v2 = viecTiepNguoi({ viecTiep: { chu: 'Thêm PA', han: null, loaiHan: 'lap-pa' }, pas: [] }, 'Giữ', '2026-12-18');
      assert(v2.paId === null && v2.paMoTa === null && v2.nguoi === 'Giữ', `viecTiepNguoi mức Case: ${JSON.stringify(v2)}`);
    }
  }));

  check('N91-S11 (mockup v35 c1, L14) · Tuyến SOS: bước đầu "Máy báo SOS n" mang Điểm · Thiếu CÙNG số mô tả lập sẵn, chỉ người xem được điểm lượt; Xếp lịch họp · GĐCN ghi kết quả · TVV mang Lịch họp + lần dời; không thêm câu', () => thu(() => {
    /* (1) Lượt Mock SOS thật của seed (có điểm) — bước đầu + trường Điểm / Thiếu. */
    const ds = all(`SELECT DISTINCT x.attempt_id AS a FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
      JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL WHERE x.status != 'removed' ORDER BY x.attempt_id`);
    let aId = 0; let dd: any = null;
    for (const r of ds) { xoaNho(); dd = ph.diemSosLuot(r.a); if (dd) { aId = r.a; break; } }
    assert(aId, 'seed: cần lượt Mock SOS có điểm');
    xoaNho();
    const t = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(aId) });
    const b0 = t.buoc[0];
    assert(b0.khoa === 'len_sos' && b0.ten === `Hệ thống báo SOS ${dd.sos}` && b0.trangThai === 'xong' && b0.nguoi === null && !b0.viec && b0.chiTiet === (dd.overall != null ? `Overall ${d.fmtBand(dd.overall)}` : null), `bước đầu: ${JSON.stringify(b0)}`);
    assert(b0.them?.diem?.overall === dd.overall && b0.them.diem.kyVong === dd.kyVong && b0.them.diem.mt === dd.mt, `Điểm: ${JSON.stringify(b0.them)}`);
    assert(JSON.stringify(b0.them.thieu ?? []) === JSON.stringify(dd.thieu) && dd.thieu.every((k: any) => k.x > 0), `Thiếu: ${JSON.stringify(b0.them.thieu)}`);
    /* PTA 09/12: bước máy không tính vào "Xong a/b". K2-08 (rà 16/12): panel = danh sách / chuỗi chấm (`dungTuyenLo`) = `demBuocSos` (dòng "SOS · HV"), có việc chính hay không. */
    xoaNho();
    const lo = tuyen.dungTuyenLo(P.admin, [{ loai: 'phoi_hop', khoa: String(aId) }])[0];
    assert(!lo.buoc.some((x: any) => x.khoa === 'len_sos') && t.buoc.length === lo.buoc.length + 1, 'bước máy chỉ ở đường một tuyến');
    const dm = tuyen.demBuocSos([aId]).get(aId);
    assert(t.xong === lo.xong && t.tong === lo.tong && dm?.xong === lo.xong && dm?.tong === lo.tong, `Xong ${t.xong}/${t.tong} lệch (danh sách ${lo.xong}/${lo.tong}, dòng ${JSON.stringify(dm)})`);
    {   // N134: hệ thống bỏ mọi việc con (mức SOS đổi) → không việc chính — panel vẫn cùng số danh sách, bước máy vẫn có
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_doi' WHERE attempt_id = ?`).run(aId);
      xoaNho(); const t0 = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(aId) });
      xoaNho(); const l0 = tuyen.dungTuyenLo(P.admin, [{ loai: 'phoi_hop', khoa: String(aId) }])[0];
      assert(t0.cha === null && t0.buoc[0]?.khoa === 'len_sos' && t0.xong === (l0?.xong ?? 0) && t0.tong === (l0?.tong ?? 0), `không việc chính: ${t0.xong}/${t0.tong} ≠ danh sách ${l0?.xong}/${l0?.tong}`);
      conn.exec('ROLLBACK'); conn.exec('BEGIN IMMEDIATE'); xoaNho();
    }
    if (t.cha?.moTaTuDong && dd.overall != null) assert(t.cha.moTa.includes(`Overall **${d.fmtBand(dd.overall)}`), 'Điểm khác mô tả lập sẵn');
    for (const k of dd.thieu) if (t.cha?.moTaTuDong) assert(t.cha.moTa.includes(`${k.kn} **−${d.fmtBand(k.x)}**`), `Thiếu ${k.kn} khác mô tả lập sẵn`);
    /* Người xem được tuyến nhưng không xem được điểm lượt (BPXL thuần) → bước có, không trường điểm. */
    const bpxl = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler'
        AND NOT EXISTS (SELECT 1 FROM user_roles u2 JOIN roles r2 ON r2.id = u2.role_id WHERE u2.user_id = u.id AND r2.key != 'scheduler') LIMIT 1`);
    if (bpxl) { xoaNho(); let tb: any = null; try { tb = tuyen.dungTuyen(loadPrincipal(bpxl.id), { loai: 'phoi_hop', khoa: String(aId) }); } catch { /* không xem tuyến */ }
      assert(!tb || !tb.buoc.some((x: any) => x.them?.diem || x.them?.thieu || /Overall/.test(x.chiTiet ?? '')), 'BPXL thấy điểm lượt'); }
    /* (2) Lịch họp: BPXL xếp 03/12 17:30 rồi dời 04/12 18:00 → bước Xếp lịch · Kết quả · TVV cùng "Lịch họp 04/12 18:00 · đổi từ 03/12 17:30". */
    const l = lenSos();
    const xep = get(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, l.cx.id);
    xoaNho(); giao.xongPhanMeeting(P.admin, xep.id, { ngayGio: '2026-12-03 17:30' });
    xoaNho(); let lh = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).buoc;
    assert(lh.find((x: any) => x.khoa.endsWith(':xep_lich'))?.them?.lichHop?.ngayGio === '2026-12-03 17:30' && lh.find((x: any) => x.khoa.endsWith(':xep_lich')).them.lichHop.doi === null, 'xếp lần đầu: không "đổi"');
    xoaNho(); giao.xongPhanMeeting(P.admin, xep.id, { ngayGio: '2026-12-04 18:00', ketQua: null });
    xoaNho(); giao.xongPhanMeeting(P.admin, xep.id, { ngayGio: '2026-12-04 18:00', ketQua: 'ghi chú' });   // sửa không đổi ngày giờ → lần dời vẫn là lần trước
    xoaNho(); lh = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).buoc;
    const co = lh.filter((x: any) => x.them?.lichHop);
    assert(co.some((x: any) => x.khoa.endsWith(':xep_lich')) && co.some((x: any) => x.khoa.endsWith(':ket_qua')) && co.some((x: any) => x.viec?.loai === 'bao_ph'), `bước có Lịch họp: ${JSON.stringify(co.map((x: any) => x.ten))}`);
    assert(co.every((x: any) => x.them.lichHop.ngayGio === '2026-12-04 18:00' && x.them.lichHop.doi?.tu === '2026-12-03 17:30' && !!x.them.lichHop.doi.luc), `Lịch họp: ${JSON.stringify(co[0].them)}`);
    assert(!lh.some((x: any) => x.them?.lichHop && x.viec?.loai === 'phoi_hop'), 'bước GVCN không mang Lịch họp');
    /* S11 web: Lịch họp đã là trường riêng → nội dung bước không lặp dòng "**Họp …**" cùng ngày giờ (chỉ còn ghi chú). */
    const nx = lh.find((x: any) => x.khoa.endsWith(':xep_lich'));
    assert(nx.noiDung === 'ghi chú' && !co.some((x: any) => x.noiDung?.includes('**Meeting ')), `nội dung Xếp lịch: ${JSON.stringify(nx.noiDung)}`);
    assert(nx.nhanNd === 'ghi_chu', `nhãn Xếp lịch: ${nx.nhanNd}`);   // L14 (mockup c1)
    /* (3) Số câu: trường mới đọc cùng câu / cùng lô điểm — GET /tuyen/phoi_hop vẫn dưới trần. */
    let n = 0;
    xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(aId) }); n = soCauSql() - c0; });
    console.log(`    đo: /tuyen/phoi_hop (bước Máy báo SOS + Lịch họp): ${n} câu`);
    assert(n <= TRAN_TUYEN.phoiHopCase.cau, `câu ${n} > ${TRAN_TUYEN.phoiHopCase.cau}`);
  }));

  check('N139 · gộp: dòng SOS của HV nuốt việc con của người khác (Meeting, việc có phoiHopId, việc con đã giao) — MỘT dòng mỗi HV; không có dòng SOS thì việc đứng riêng; việc khác của HV giữ', () => {
    const v = (key: string, o: Record<string, unknown> = {}) => ({ key, ownerId: 9, tieuDe: key, studentId: 5, attemptId: null, ...o });
    const ds = [v('sos_cha:11', { attemptId: 11, ownerId: 7 }), v('meeting_xep_lich:3', { phoiHopId: 30 }), v('bao-ph:4', { phoiHopId: 31 }), v('phoi_hop_viec:2', { chaSos: 11, ownerId: 7 }), v('vi_pham:1')];
    const r = d.longViecConSos(ds);
    assert(JSON.stringify(r.map((x: any) => x.key)) === JSON.stringify(['sos_cha:11', 'vi_pham:1']), `dòng: ${JSON.stringify(r.map((x: any) => x.key))}`);
    assert(r[0].con.length === 3 && d.donViDem(r).length === 3, `con ${r[0].con.length} · đếm ${d.donViDem(r).length}`);
    const vp = d.longViecConSos([...ds, v('meeting_ket_qua:8', { xuLyId: 60 })]);   // PR-78 (N282): Meeting của vi phạm không phải việc con SOS
    assert(vp.some((x: any) => x.key === 'meeting_ket_qua:8') && vp[0].con.length === 3, `Meeting vi phạm đứng riêng: ${JSON.stringify(vp.map((x: any) => x.key))}`);
    const le = d.longViecConSos(ds.slice(1));
    assert(le.length === 4, 'không dòng SOS (vd BPXL "Của tôi") → việc đứng riêng');
  });

  check('N91-6 · migrate prN91: lượt SOS đang chạy (Trao đổi gia đình chờ N78, Meeting chưa xác nhận) → việc TVV + hai phần Meeting sinh; chạy lại không nhân đôi, không đụng việc đã có', () => thu(() => {
    const l = lenSos();
    /* Dựng lại trạng thái trước N91: chưa có việc TVV / phần Meeting. */
    conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(l.cx.id);
    conn.prepare('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?').run(l.tf.id);
    const a: string[] = [];
    migratePrN91(conn, a);
    const dem = () => [get('SELECT COUNT(*) n FROM meeting_phan WHERE phoi_hop_id = ?', l.cx.id).n, get(`SELECT COUNT(*) n FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, l.tf.id).n];
    assert(JSON.stringify(dem()) === '[2,1]', `sau migrate (N273 c4: hai phần Meeting): ${JSON.stringify(dem())} · ${a.join(' | ')}`);
    migratePrN91(conn, []);
    assert(JSON.stringify(dem()) === '[2,1]', 'chạy lại nhân đôi');
  }));

  await checkAsync('N91-8 (rà #2387) · migrate prN91 trên DB có bảng mà KHÔNG lượt SOS nào → vẫn đặt khoá KHOA_N91 (lần sau không đặt hạn ngầm cho việc chờ mới); chạy lại không đổi', async () => {
    const Database = (await import('libsql')).default as any;
    const fs = await import('node:fs');
    const { SCHEMA_PATH } = await import('../db.ts');
    const { KHOA_N91 } = await import('../migrate/prN91.ts');
    const c = new Database(':memory:');
    try {
      c.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
      migratePrN91(c, []);
      assert(!!c.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N91), 'không lượt SOS mà chưa đặt khoá N91');
      const a: string[] = [];
      migratePrN91(c, a);
      assert(!a.length, `chạy lại còn việc: ${a.join(' | ')}`);
    } finally { c.close(); }
  });

  check('N91-10 (YT-3 rà PTA (2)(5), N83) · đổi GVCN SAU hạn việc con: GVCN cũ giữ việc con quá hạn — dòng riêng, mở panel + Hoàn thành được, thẻ Phối hợp của HV đọc được; GVCN mới KHÔNG có dòng "SOS · HV" đứng một mình', () => thu(() => {
    const l = lenSos();
    const qua = d.addDaysIso(TODAY, -3), doi = d.addDaysIso(TODAY, -1);
    conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'`).run(qua, l.id);
    const moi = get(`SELECT u.id FROM users u JOIN teacher_assignments ta ON ta.user_id = u.id AND ta.is_core = 1 AND ta.status = 'active' WHERE u.id != ? AND u.status = 'active' ORDER BY u.id LIMIT 1`, l.gvcn).id;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND is_core = 1 AND status = 'active'`).run(doi, l.class_id, l.gvcn);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, ?, 'active', ?)`).run(moi, l.class_id, TODAY, new Date().toISOString());
    xoaNho();
    const cu = loadPrincipal(l.gvcn), pm = loadPrincipal(moi);
    const iCu = items(cu), iMoi = items(pm);
    const con = iCu.find((i) => i.key === `phoi_hop_viec:${l.gm.id}`);
    assert(con && con.ownerId === l.gvcn && con.chaSos == null, `GVCN cũ: việc con quá hạn đứng riêng: ${JSON.stringify(con && { o: con.ownerId, c: con.chaSos })}`);
    assert(!iCu.some((i) => i.key === `sos_cha:${l.id}`), 'GVCN cũ không giữ việc chính');
    assert(!iMoi.some((i) => i.key === `phoi_hop_viec:${l.gm.id}`), 'GVCN mới không nhận việc con quá hạn của GVCN cũ');
    assert(!iMoi.some((i) => i.key === `sos_cha:${l.id}`), `GVCN mới có dòng "SOS · HV" đứng một mình: ${JSON.stringify(iMoi.filter((i) => String(i.key).startsWith('sos_cha:')).map((i) => i.key))}`);
    const g = giao.xemGiaoViec(cu, 'phoi_hop', l.gm.id);
    assert(g.hoanThanh?.coThe === true && g.coTheSuaKetQua === true, `GVCN cũ: nút Hoàn thành / ô Kết quả: ${JSON.stringify(g.hoanThanh)}`);
    const the = ph.coordinationOfStudent(cu, l.student_id).rows.flatMap((t: any) => t.actions.map((x: any) => x.id));
    assert(the.includes(l.gm.id), `GVCN cũ đọc thẻ Phối hợp của việc mình: ${JSON.stringify(the)}`);
    ph.confirmCoordination(cu, l.gm.id, { performedOn: TODAY, note: 'Đã gặp HV, HV hứa đi học đúng giờ.' });
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', l.gm.id).status === 'done', 'GVCN cũ Hoàn thành được việc con quá hạn');
  }));

  check('N91-9 (rà #2387) · sổ nghĩa vụ: việc Phối hợp (không Meeting) XONG trước mốc N91 giữ luật cũ (không hạn → không vào việc đã xong, khoá cũ) — xong từ mốc: hạn 5 ngày, khoá lớp × việc × hạn', () => thu(() => {
    const { viecXongCn } = require_viecDaXong;
    const { khoaDonVi } = nv;
    const l = lenSos();
    const cn = get('SELECT branch_id b FROM classes WHERE id = ?', l.class_id).b;
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`).run(TODAY, l.gm.id);
    const ds = () => (viecXongCn({ cns: [cn], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: TODAY }).get(cn) ?? []).filter((x: any) => String(x.key).startsWith(`phoi-hop-xong:${l.gm.id}`));
    const datMoc = (v: string, k = d.KHOA_N91) => conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(k, v, new Date().toISOString());
    datMoc(d.addDaysIso(TODAY, 1), d.KHOA_YT3);   // trước mốc YT-3: khoá cũ
    datMoc(d.addDaysIso(TODAY, 1));
    assert(ds().length === 0, `xong trước mốc mà GVCN meeting có hạn: ${JSON.stringify(ds())}`);
    datMoc(TODAY);
    const x = ds();
    assert(x.length === 1 && x[0].key === `phoi-hop-xong:${l.gm.id}:gvcn_meeting`, `xong từ mốc: ${JSON.stringify(x)}`);
    assert(/^phoi_hop_sos:\d+:gvcn_meeting:\d{4}-\d{2}-\d{2}$/.test(khoaDonVi(x[0].key, x[0])), `khoá đơn vị: ${khoaDonVi(x[0].key, x[0])}`);
    assert(/^phoi_hop_sos:\d+:\d{4}-\d{2}-\d{2}$/.test(khoaDonVi(`phoi-hop-xong:${l.cx.id}`, x[0])), 'khoá cũ (trước mốc) phải giữ đơn vị lớp × hạn');
    /* YT-3 (rà PTA (1)): xong từ mốc YT-3 → khoá việc con, CÙNG đơn vị với dòng mở `phoi_hop_viec:{id}` (không còn dòng mở "đã xoá" + dòng xong gộp lớp). */
    datMoc(TODAY, d.KHOA_YT3);
    const y = (viecXongCn({ cns: [cn], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: TODAY }).get(cn) ?? []).filter((v: any) => /^phoi-hop-(?:giao-)?xong:/.test(String(v.key)) && String(v.key).split(':')[1] === String(l.gm.id));
    assert(y.length === 1 && y[0].key === `phoi-hop-giao-xong:${l.gm.id}`, `xong từ mốc YT-3: ${JSON.stringify(y)}`);
    assert(khoaDonVi(y[0].key, y[0]) === khoaDonVi(`phoi_hop_viec:${l.gm.id}`, y[0]), `khoá xong ≠ khoá mở: ${khoaDonVi(y[0].key, y[0])}`);
    /* L24 XM 9: dòng SOS đã xong có tên HV + MT# (Lưu trữ gộp theo HV rồi MT#); `studentId` vẫn null — sổ nghĩa vụ giữ đơn vị. */
    const tenHv = get('SELECT full_name t FROM students WHERE id = ?', l.student_id).t, mtHv = `MT${get('SELECT attempt_no n FROM assessment_attempts WHERE id = ?', l.id).n}`;
    for (const v of [x[0], y[0]]) assert(v.studentName === tenHv && v.contextLabel === mtHv && v.studentId == null, `SOS xong thiếu tên HV / MT#: ${JSON.stringify({ t: v.studentName, c: v.contextLabel, s: v.studentId })}`);
  }));

  /* N83 (PTA 03/12 việc 2): hồ sơ HV tách việc con Phối hợp QUÁ HẠN theo người giữ lúc hạn — CÙNG hàm với Công việc (`chiaPhoiHopTheoNguoiGiu`). */
  const hoSo = (p: any, sid: number, lopId: number) => { xoaNho(); return viecCuaHocVien(p, sid, { rows: [] }, { trangThaiEm: 'active', lopId, chuongTrinh: null, yThuc: null, miniTest: null, dai: null } as any); };
  const khoaCua = (ds: any[]) => ds.map((x) => x.key);
  check('N91-11 (N83) · đổi GVCN SAU hạn: hồ sơ HV — GVCN cũ thấy việc con quá hạn ở "Của bạn"; GVCN mới thấy ở "Người khác" (tên GVCN cũ), không ở "Của bạn" — khớp Công việc', () => thu(() => {
    const l = lenSos();
    const qua = d.addDaysIso(TODAY, -3), doi = d.addDaysIso(TODAY, -1);
    conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'`).run(qua, l.id);
    const moi = get(`SELECT u.id FROM users u JOIN teacher_assignments ta ON ta.user_id = u.id AND ta.is_core = 1 AND ta.status = 'active' WHERE u.id != ? AND u.status = 'active' ORDER BY u.id LIMIT 1`, l.gvcn).id;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND is_core = 1 AND status = 'active'`).run(doi, l.class_id, l.gvcn);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, ?, 'active', ?)`).run(moi, l.class_id, TODAY, new Date().toISOString());
    xoaNho();
    const k = `phoi_hop_viec:${l.gm.id}`;
    const cu = hoSo(loadPrincipal(l.gvcn), l.student_id, l.class_id), mo = hoSo(loadPrincipal(moi), l.student_id, l.class_id);
    assert(khoaCua(cu.cuaBan).includes(k), `GVCN cũ: hồ sơ HV thiếu việc con quá hạn của mình: ${JSON.stringify(khoaCua(cu.cuaBan))}`);
    assert(!khoaCua(cu.cuaBan).includes(`sos_cha:${l.id}`), 'GVCN cũ không giữ việc chính ở hồ sơ');
    assert(!khoaCua(mo.cuaBan).includes(k), `GVCN mới: "Của bạn" có việc quá hạn của GVCN cũ: ${JSON.stringify(khoaCua(mo.cuaBan))}`);
    const ng = mo.nguoiKhac.find((x: any) => x.key === k);
    assert(ng && ng.nguoi?.id === l.gvcn, `GVCN mới: "Người khác" phải có việc đứng tên GVCN cũ: ${JSON.stringify(ng?.nguoi)}`);
    assert(!khoaCua(mo.cuaBan).includes(`sos_cha:${l.id}`), 'GVCN mới không có "SOS · HV" một mình (như Công việc N91-10)');
  }));

  check('N91-12 (N83) · HV CHUYỂN LỚP sau hạn: GVCN lớp cũ giữ việc con quá hạn ở Công việc + hồ sơ HV; GVCN lớp mới không nhận ("Người khác")', () => thu(() => {
    const l = lenSos();
    const qua = d.addDaysIso(TODAY, -5), sang = d.addDaysIso(TODAY, -2);
    conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = 'pending'`).run(qua, l.id);
    const y = get(`SELECT c.id, ta.user_id u FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active'
      WHERE c.status = 'active' AND c.id != ? AND ta.user_id != ? AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY c.id LIMIT 1`, l.class_id, l.gvcn, l.class_id);
    assert(y, 'seed: cần lớp khác có GVCN khác');
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ? AND status = 'active'`).run(sang, l.student_id, l.class_id);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(l.student_id, y.id, sang, new Date().toISOString());
    xoaNho();
    const k = `phoi_hop_viec:${l.gm.id}`;
    const cu = loadPrincipal(l.gvcn), mo = loadPrincipal(y.u);
    assert(items(cu).some((i) => i.key === k), 'Công việc GVCN lớp cũ thiếu việc con quá hạn');
    assert(!items(mo).some((i) => i.key === k), 'Công việc GVCN lớp mới nhận việc quá hạn của GVCN cũ');
    const hc = hoSo(cu, l.student_id, y.id), hm = hoSo(mo, l.student_id, y.id);
    assert(khoaCua(hc.cuaBan).includes(k), `hồ sơ HV — GVCN lớp cũ thiếu việc: ${JSON.stringify(khoaCua(hc.cuaBan))}`);
    assert(!khoaCua(hm.cuaBan).includes(k), 'hồ sơ HV — GVCN lớp mới có việc quá hạn của GVCN cũ ở "Của bạn"');
    assert(hm.nguoiKhac.find((x: any) => x.key === k)?.nguoi?.id === l.gvcn, `hồ sơ HV — GVCN lớp mới: "Người khác" đứng tên GVCN cũ: ${JSON.stringify(hm.nguoiKhac.map((x: any) => [x.key, x.nguoi?.id]))}`);
    assert(giao.xemGiaoViec(cu, 'phoi_hop', l.gm.id).hoanThanh?.coThe === true, 'GVCN lớp cũ: nút Hoàn thành của việc con');
    assert(ph.coordinationOfStudent(cu, l.student_id).rows.some((t: any) => t.actions.some((x: any) => x.id === l.gm.id)), 'GVCN lớp cũ đọc thẻ Phối hợp của việc mình');
    ph.confirmCoordination(cu, l.gm.id, { performedOn: TODAY, note: 'Đã gặp HV trước khi chuyển lớp.' });
    assert(get('SELECT status FROM sos_coordination_actions WHERE id = ?', l.gm.id).status === 'done', 'GVCN lớp cũ Hoàn thành được');
  }));
}
