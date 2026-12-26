/**
 * N273 (chủ SP 18/12) PR-57 — tuyến SOS không tuần tự: c4 mọi việc con sinh cùng lúc (Meeting đủ hai phần) · c2 việc chính tự xong có dòng dữ liệu + Mở lại ·
 * c9 lượt SOS mới khép việc chính lượt cũ "Thay bởi MTn" · c19 Head đổi người phụ trách việc chính + Hoàn tác · migrate sinh bù (Q9) chạy lặp không đổi ·
 * trigger `schema.sql` khớp mã. Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrN273eTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN273 PR-57 · Tuyến SOS không tuần tự (c2, c4, c9, c19)');
  const d: any = await import('../../../shared/domain/index.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const mig: any = await import('../migrate/prN273Tuyen.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const KHONG = JSON.stringify(d.KHONG_VIEC_GVCN_SOS);
  /* Lượt SOS Mock đang chạy có việc GVCN chờ, HV đang học lớp có GVCN — dữ liệu nền. */
  const L = get(`SELECT a.id, a.student_id AS sid, a.attempt_no AS no, a.cycle_id AS cy, a.class_id AS lop, c.branch_id AS cn,
      (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL
        WHERE e.student_id = a.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN classes c ON c.id = a.class_id JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each(?)))
      AND NOT EXISTS (SELECT 1 FROM viec_sos_cha v WHERE v.attempt_id = a.id AND v.xong_luc IS NOT NULL)
    ORDER BY (gvcn IS NULL), a.id LIMIT 1`, KHONG);
  if (!L) { check('dựng: có lượt SOS đang chạy', () => assert(false, 'không có lượt SOS đang chạy trong dữ liệu nền')); return; }
  const gv = L.gvcn ? loadPrincipal(L.gvcn) : P.admin;
  const cha = (p: any = gv) => { xoaNho(); return sc.chaCuaLuot([L.id], p).get(L.id); };
  const sosCha = () => get('SELECT * FROM viec_sos_cha WHERE attempt_id = ?', L.id) ?? {};
  const lan = (truong: string) => get(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = ?`, L.id, truong).n as number;
  /** Mọi việc con của lượt xong (đường ghi nào cũng được — trigger giữ việc chính). */
  const xongHet = () => {
    conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`).run(L.id);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`).run(L.id);
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE cha_loai = 'sos' AND cha_id = ? AND progress NOT IN ('done', 'stopped')`).run(L.id);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = '2026-12-14' WHERE attempt_id = ? AND status = 'pending'`).run(L.id);
  };

  check('c4: Meeting CX/GĐCN sinh đủ Xếp lịch họp + Kết quả meeting cùng lúc; chạy lại không nhân đôi', thu(() => {
    const m = get(`SELECT x.id FROM sos_coordination_actions x WHERE x.kind IN ('cx_meeting_student', 'cx_meeting_family') AND x.status = 'pending' ORDER BY x.id LIMIT 1`);
    assert(m, 'dựng: không có Meeting CX đang chờ');
    conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(m.id);
    ph.dongBoViecTvv(m.id, null);
    ph.dongBoViecTvv(m.id, null);
    const phan = all(`SELECT phan, trang_thai FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan`, m.id).map((r) => `${r.phan}:${r.trang_thai}`);
    assert(JSON.stringify(phan) === JSON.stringify(['ket_qua:mo', 'xep_lich:mo']), `phần Meeting: ${JSON.stringify(phan)}`);
  }));

  check('c4: tuyến SOS không còn bước ○ "chờ" ở Trao đổi với PH / phần Meeting', thu(() => {
    const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(L.id) }).buoc as any[];
    const cho = b.filter((x) => x.trangThai === 'cho' && /sau kết quả họp|chờ GVCN xác nhận|sau Báo cáo PH/.test(String(x.chiTiet ?? '')));
    assert(!cho.length, `còn bước chờ: ${JSON.stringify(cho.map((x) => x.chiTiet))}`);
  }));

  check('c2: hết việc con → việc chính tự xong CÓ dòng dữ liệu + lịch sử; một việc con mở lại → việc chính GIỮ xong (N284)', thu(() => {
    assert(cha().trangThai === 'mo', 'dựng: việc chính đang mở');
    xongHet();
    assert(sosCha().ly_do === 'tu_xong' && sosCha().xong_luc, `dòng: ${JSON.stringify(sosCha())}`);
    assert(lan('tu_xong_con') === 1 && cha().trangThai === 'tu_xong', `trạng thái ${cha().trangThai} · lịch sử ${lan('tu_xong_con')}`);
    const x = get(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind NOT IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT 1`, L.id, KHONG);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`).run(x.id);
    assert(sosCha().xong_luc && sosCha().ly_do === 'tu_xong' && lan('tu_mo_lai_con') === 0, `bị mở lại: ${JSON.stringify(sosCha())}`);
    assert(cha().trangThai === 'tu_xong' && cha().conMo >= 1, 'việc chính bị mở lại');
  }));

  check('c2: Mở lại việc tự xong (Hoàn tác) → mở tới lần đổi việc con kế; Hoàn thành tay không bị trigger đè', thu(() => {
    xongHet();
    assert(cha().trangThai === 'tu_xong', 'dựng: tự xong');
    const sau = sc.hoanThanhCha(gv, L.id, { hoanTac: true, nhanh: true });
    assert(sau.trangThai === 'mo' && !sosCha().xong_luc, `Mở lại: ${sau.trangThai}`);
    const x = get(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind NOT IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT 1`, L.id, KHONG);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending' WHERE id = ?`).run(x.id);
    assert(sc.hoanThanhCha(gv, L.id, {}).trangThai === 'xong', 'Hoàn thành tay');
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?`).run(x.id);
    assert(cha().trangThai === 'xong' && sosCha().ly_do == null, `Hoàn thành tay bị đổi: ${JSON.stringify(sosCha())}`);
  }));

  check('đổi bước theo mức SOS / số MT: bước cũ rút trước khi bước mới có việc → việc chính vẫn mở, không lịch sử thừa; hết bước thật → vẫn tự xong', thu(() => {
    /* Lượt sinh theo (số MT, mức) đầu, mọi việc con xong trừ bước sắp bị rút, rồi đồng bộ sang (số MT, mức) sau. */
    const dung = (no: number, muc: number, conLai: string) => {
      const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(L.id)}`;
      conn.exec(`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec}); DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec}); DELETE FROM sos_coordination_actions WHERE attempt_id = ${Number(L.id)};
        DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ${Number(L.id)}; DELETE FROM viec_sos_cha WHERE attempt_id = ${Number(L.id)}; UPDATE tasks SET progress = 'done' WHERE cha_loai = 'sos' AND cha_id = ${Number(L.id)}`);
      doi(no, muc);
      const x = get('SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', L.id, conLai);
      assert(x, `dựng: MT${no} SOS${muc} không có ${conLai}`);
      conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE phoi_hop_id IN (${viec} AND id != ?)`).run(x.id);
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = '2026-12-14' WHERE attempt_id = ? AND id != ?`).run(L.id, x.id);
      assert(cha().trangThai === 'mo' && cha().conMo > 0, `dựng: việc chính ${cha().trangThai}`);
    };
    const doi = (no: number, muc: number) => { xoaNho(); ph.syncSosCoordination({ id: L.id, student_id: L.sid, attempt_no: no, cycle_id: L.cy }, muc); xoaNho(); };
    for (const [no, muc, conLai, no2, muc2] of [[2, 3, 'cx_meeting_student', 3, 3], [2, 1, 'talk_student', 2, 2], [3, 3, 'cx_meeting_student', 2, 3]] as const) {
      dung(no, muc, conLai);
      if (no === 3) conn.prepare(`UPDATE sos_coordination_actions SET kind = 'cx_meeting_family' WHERE attempt_id = ? AND kind = ?`).run(L.id, conLai);   // N509: dòng họp mã cũ
      doi(no2, muc2);
      assert(cha().conMo > 0, `dựng: MT${no2} SOS${muc2} không thêm việc`);
      assert(cha().trangThai === 'mo' && !sosCha().xong_luc && lan('tu_xong_con') === 0, `MT${no} SOS${muc} → MT${no2} SOS${muc2}: ${cha().trangThai} · còn ${cha().conMo} việc con · lịch sử ${lan('tu_xong_con')}`);
    }
    dung(2, 3, 'cx_meeting_student');
    doi(2, 2);
    assert(cha().trangThai === 'tu_xong' && cha().conMo === 0 && lan('tu_xong_con') === 1, `hết bước: ${cha().trangThai} · ${lan('tu_xong_con')}`);
    /* N284: đã tự xong từ trước thì bước mới không kéo mở lại. */
    doi(2, 3);
    assert(cha().trangThai === 'tu_xong' && lan('tu_xong_con') === 1, `đã xong từ trước: ${cha().trangThai}`);
  }));

  check('c2: MỘT bộ đếm — số bước tuyến (`demBuocSos`) khớp việc con (CON_TONG / CON_MO) khi không còn bước ○', thu(() => {
    const c = cha(P.admin);
    const dem = tuyen.demBuocSos([L.id]).get(L.id);
    const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(L.id) }).buoc as any[];
    const conCho = b.some((x) => x.trangThai === 'cho');
    assert(dem, 'không đếm được bước');
    if (!conCho) assert(dem.tong === c.conTong && dem.xong === c.conTong - c.conMo, `tuyến ${dem.xong}/${dem.tong} · việc con ${c.conTong - c.conMo}/${c.conTong}`);
  }));

  check('c9: lượt SOS mới mở → việc chính lượt cũ khép "Thay bởi MTn", việc con chưa làm đóng theo (N331 sửa N86), việc đã xong nguyên', thu(() => {
    const xong = () => get(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'done'`, L.id).n;
    const truoc = xong();
    const no = get('SELECT MAX(attempt_no) + 1 n FROM assessment_attempts WHERE cycle_id = ?', L.cy).n as number;
    const id = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?,?, 'mock', ?, 'done', ?)`)
      .run(L.cy, L.sid, no, L.lop, new Date().toISOString()).lastInsertRowid);
    ph.syncSosCoordination({ id, student_id: L.sid, attempt_no: no, cycle_id: L.cy }, 2);
    assert(get('SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ?', id).n > 0, 'dựng: lượt mới không sinh việc');
    const c = cha();
    assert(c.trangThai === 'tu_xong' && c.thay === no && sosCha().ly_do === `thay:${no}`, `lượt cũ: ${c.trangThai} · ${JSON.stringify(sosCha())}`);
    assert(lan('thay') === 1, 'thiếu lịch sử "Thay bởi"');
    assert(get(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, L.id).n === 0 && xong() === truoc, 'việc con lượt cũ: chưa làm đóng, đã xong nguyên');
    /* Mở lại được (Hoàn tác); tính lại lượt mới (đã có việc) không khép lần nữa. */
    assert(sc.hoanThanhCha(gv, L.id, { hoanTac: true, nhanh: true }).trangThai === 'mo', 'không Mở lại được');
    ph.syncSosCoordination({ id, student_id: L.sid, attempt_no: no, cycle_id: L.cy }, 2);
    assert(cha().trangThai === 'mo' && lan('thay') === 1, 'tính lại lượt mới khép lượt cũ lần nữa');
  }));

  check('c19: Head đổi người phụ trách việc chính tại ô Phụ trách → lưu cột, lịch sử, Công việc người mới; Hoàn tác về theo luật; GV không đổi được; so-và-đổi', thu(() => {
    const head = headCua(L.cn);
    assert(head, 'dựng: chi nhánh không có Head');
    const H = loadPrincipal(head!);
    const moi = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active'
        AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL AND ur.user_id NOT IN (?, ?) ORDER BY ur.user_id LIMIT 1`, L.cn, L.gvcn ?? 0, head).u;
    const c0 = cha(H);
    assert(c0.coTheDoiPhuTrach && !c0.phuTrachTay, 'Head không có quyền đổi');
    let loi = '';
    try { sc.doiPhuTrachCha(gv, L.id, { userId: moi, phuTrachCu: null }); } catch (e: any) { loi = String(e?.status ?? e?.message); }
    assert(L.gvcn ? /403|Chỉ Head/.test(loi) : true, `GV đổi được: ${loi}`);
    loi = '';
    try { sc.doiPhuTrachCha(H, L.id, { userId: moi, phuTrachCu: moi }); } catch (e: any) { loi = String(e?.status ?? e?.message); }
    assert(/409|vừa được/.test(loi), `so-và-đổi: ${loi}`);
    const c1 = sc.doiPhuTrachCha(H, L.id, { userId: moi, phuTrachCu: null });
    assert(c1.phuTrach?.id === moi && c1.phuTrachTay && sosCha().phu_trach_id === moi && lan('phu_trach') === 1, `sau đổi: ${JSON.stringify(c1.phuTrach)}`);
    xoaNho();
    const it = (myWork(loadPrincipal(moi), {}).items as any[]).find((i) => i.key === `sos_cha:${L.id}`);
    assert(it && it.ownerId === moi, 'người mới không thấy việc chính ở Công việc');
    const c2 = sc.hoanTacPhuTrachCha(H, L.id);
    assert(!c2.phuTrachTay && sosCha().phu_trach_id == null && c2.phuTrach?.id === c0.phuTrach?.id, `Hoàn tác: ${JSON.stringify(c2.phuTrach)}`);
  }));

  check('D24c-11h (N401 ⑪) · việc chính SOS đổi người rồi Hoàn tác: người nhận hết tin chưa đọc của lượt đó, người cũ không tin, tin cũ hơn còn', thu(() => {
    const H = loadPrincipal(headCua(L.cn)!);
    const [b, c] = all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active'
        AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL AND ur.user_id NOT IN (?, ?) ORDER BY ur.user_id LIMIT 2`, L.cn, L.gvcn ?? 0, H.userId).map((x: any) => x.u);
    const tin = () => JSON.stringify(all(`SELECT user_id, title, read_at FROM notifications WHERE dedup_key GLOB ? ORDER BY id`, `gv:sos:${L.id}:pt:*`));
    const doi = (tu: number | null, sang: number | null) => { xoaNho(); sc.doiPhuTrachCha(H, L.id, { userId: sang, phuTrachCu: tu }); };
    const goc = tin(); doi(null, b); assert(tin() !== goc, 'dựng: b có tin');
    sc.hoanTacPhuTrachCha(H, L.id); assert(tin() === goc, `lượt đầu: ${tin()}`);
    doi(null, b); doi(b, c); const cu = tin(); doi(c, b);
    sc.hoanTacPhuTrachCha(H, L.id); assert(tin() === cu, `tin cũ hơn: ${tin()} ≠ ${cu}`);
  }));

  check('Q9 migrate: hết việc con mà chưa có dòng → ghi "tự xong" một lần; chạy lại không đổi; DB mới có khoá', thu(() => {
    for (const ten of Object.keys(sc.TRIGGER_SOS_CHA)) conn.exec(`DROP TRIGGER IF EXISTS ${ten}`);   // như DB cũ: trước trigger
    xongHet();
    conn.prepare('DELETE FROM viec_sos_cha WHERE attempt_id = ?').run(L.id);
    conn.prepare(`DELETE FROM demo_config WHERE key = ?`).run(mig.KHOA_PR_N273_TUYEN);
    const ghi: string[] = [];
    mig.migratePrN273Tuyen(conn, ghi);
    assert(sosCha().ly_do === 'tu_xong' && lan('tu_xong_con') === 1, `sau migrate: ${JSON.stringify(sosCha())} · ${ghi.join(' | ')}`);
    assert(Object.keys(sc.TRIGGER_SOS_CHA).every((ten) => get(`SELECT 1 c FROM sqlite_master WHERE type = 'trigger' AND name = ?`, ten)), 'thiếu trigger');
    const lai: string[] = [];
    mig.migratePrN273Tuyen(conn, lai);
    assert(!lai.length && lan('tu_xong_con') === 1, `chạy lại có đổi: ${lai.join(' | ')}`);
  }));

  check('schema.sql: view + trigger việc chính SOS khớp mã (`VIEW_SOS_CHA_DEM`, `TRIGGER_SOS_CHA`); DB mới có khoá migrate', () => {
    const chuan = (s: string) => s.replace('IF NOT EXISTS ', '').replace(/\s+/g, ' ').trim();
    const lech = Object.entries(sc.TRIGGER_SOS_CHA as Record<string, string>).filter(([ten, sql]) => chuan(get(`SELECT sql FROM sqlite_master WHERE name = ?`, ten)?.sql ?? '') !== chuan(sql));
    assert(!lech.length, `trigger lệch: ${lech.map(([k]) => k).join(', ')}`);
    assert(chuan(get(`SELECT sql FROM sqlite_master WHERE name = 'v_sos_cha_dem'`)?.sql ?? '') === chuan(sc.VIEW_SOS_CHA_DEM), 'view lệch');
    assert(get('SELECT 1 c FROM demo_config WHERE key = ?', mig.KHOA_PR_N273_TUYEN), 'DB mới thiếu khoá migrate');
  });
}
