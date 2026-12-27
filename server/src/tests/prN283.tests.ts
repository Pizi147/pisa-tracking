/**
 * PR-79 (N283, N284, N289 c, N291 ⑥ — chủ SP 19–20/12): "+ Việc con" ở mọi việc, mọi trạng thái · việc con / việc chính độc lập · trạng thái đổi thì cờ của khối đổi theo.
 * Mỗi ca chạy trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrN283Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  if (!conn) return;
  console.log('\nPR-79 · N283 N284: việc con mọi trạng thái, việc con / việc chính độc lập');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const xemYt: any = await import('../yThuc/access.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const rr: any = await import('../platform/khoiPhucRac.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const bpSvc: any = await import('../yThuc/baoPhTvv.ts');
  const mig: any = await import('../migrate/prN283.ts').catch(() => ({}));
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, datNguoiLam, docHoanTac, layTuXong } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const sua = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const HAN = addDays(TODAY, 5);
  const QL = P.mbManager, A = P.coreTeacher, B = P.subjectTeacher;
  const tao = (p: any, x: any): number => { xoaNho(); const id = mg.createMgmtTask(p, { title: 'N283 việc', due: HAN, ...x }).id; xoaNho(); return id; };
  const dat = (p: any, id: number, progress: string) => { xoaNho(); const r = mg.updateMgmtTask(p, id, { progress }); xoaNho(); return r; };
  const tt = (id: number) => get('SELECT progress FROM tasks WHERE id = ?', id).progress as string;
  const xem = (p: any, loai: string, id: number) => { xoaNho(); return gv.xemGiaoViec(p, loai, id); };
  const lichSu = (id: number) => all(`SELECT old_value || '>' || new_value || ':' || COALESCE(reason, '') x FROM task_history WHERE task_id = ? AND field = 'progress' ORDER BY id`, id).map((r) => r.x);

  /* ---- Việc tay ---- */
  check('việc tay đã xong: thêm việc con được, việc chính giữ xong; nút (`canThemCon`) vẫn có', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId });
    dat(A, cha, 'done');
    assert(mg.mgmtTaskDetail(A, cha).viewer.canThemCon === true, 'người phụ trách mất nút khi việc xong');
    const con = tao(A, { parentTaskId: cha, assigneeUserId: B.userId });
    assert(tt(cha) === 'done' && get('SELECT parent_task_id p FROM tasks WHERE id = ?', con).p === cha, `việc chính ${tt(cha)}`);
    const dung = tao(QL, { assigneeUserId: A.userId });
    sua(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`, dung);
    assert(ma(() => mg.createMgmtTask(A, { title: 'con', due: HAN, parentTaskId: dung })) === 200 && tt(dung) === 'stopped', 'việc Dừng hẳn');
    assert(ma(() => mg.createMgmtTask(A, { title: 'con', due: HAN, parentTaskId: 99999999 })) === 404, 'việc đã xoá phải 404');
  }));

  check('việc tay: việc con còn mở vẫn Hoàn thành việc chính; người ngoài không thêm được', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId });
    const con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    assert(ma(() => mg.updateMgmtTask(A, cha, { progress: 'done' })) === 200 && tt(cha) === 'done' && tt(con) === 'not_started', `${tt(cha)} · ${tt(con)}`);
    const ngoai = loadPrincipal(get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND u.status = 'active'
        AND u.deleted_at IS NULL AND u.id NOT IN (?, ?) AND NOT EXISTS (SELECT 1 FROM user_roles y JOIN roles z ON z.id = y.role_id WHERE y.user_id = u.id AND z.key != 'teacher') ORDER BY u.id LIMIT 1`, A.userId, B.userId).id);
    assert(ma(() => mg.createMgmtTask(ngoai, { title: 'x', due: HAN, parentTaskId: cha })) === 403, 'người ngoài thêm được việc con');
  }));

  check('việc tay: việc con cuối xong → việc chính tự xong + lịch sử; mở lại việc con → việc chính giữ xong; bỏ xong bằng tay → giữ mở tới khi có việc con khác vừa xong', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId });
    const c1 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }), c2 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    dat(B, c1, 'done');
    assert(tt(cha) === 'not_started', 'còn việc con mở mà đã tự xong');
    dat(B, c2, 'done');
    assert(tt(cha) === 'done' && lichSu(cha).at(-1) === 'not_started>done:tu_xong', `chưa tự xong: ${tt(cha)} ${lichSu(cha)}`);
    dat(B, c2, 'doing');
    assert(tt(cha) === 'done', 'mở lại việc con kéo việc chính mở lại');
    dat(A, cha, 'doing');
    assert(tt(cha) === 'doing', 'bỏ xong bằng tay');
    dat(B, c2, 'done');
    assert(tt(cha) === 'done', 'có việc con vừa xong mà không tự xong');
  }));

  check('việc con giao tay: nút có ở việc con; việc mới gắn vào VIỆC CHÍNH (hai tầng); người làm việc con thêm được', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId });
    const con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    xoaNho();
    assert(mg.mgmtTaskDetail(B, con).viewer.canThemCon === true, 'việc con không có nút');
    const moi = tao(B, { parentTaskId: con, assigneeUserId: B.userId });
    assert(get('SELECT parent_task_id p FROM tasks WHERE id = ?', moi).p === cha, 'việc mới không gắn vào việc chính');
    dat(B, con, 'done');
    assert(ma(() => mg.createMgmtTask(B, { title: 'x', due: HAN, parentTaskId: con })) === 200, 'việc con đã xong');
  }));

  check('cập nhật ngay: bỏ Hoàn thành trả đủ cờ của khối như tải lại', thu(() => {
    const id = get(`SELECT v.id FROM viec_bao_ph v WHERE v.trang_thai = 'mo' AND v.tra_lai_id IS NULL ORDER BY v.id LIMIT 1`).id;
    sua(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('bao_ph', ?, 'Đã gọi', ?, '2026-12-01') ON CONFLICT DO UPDATE SET noi_dung = 'Đã gọi'`, id, P.admin.userId);
    const CO = ['mo', 'quanViecCon', 'khan', 'coTheKhan', 'coTheXoa', 'tamDung', 'conMo', 'khungChinh'];
    const so = (r: any) => { const g = xem(P.admin, 'bao_ph', id); const lech = CO.filter((k) => JSON.stringify(r[k]) !== JSON.stringify(g[k])); assert(!lech.length, `lệch ${lech.map((k) => `${k}: ${JSON.stringify(r[k])} ≠ ${JSON.stringify(g[k])}`)}`); return g; };
    xoaNho(); so(ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true }));
    xoaNho(); const g = so(ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false }));
    assert(g.mo && g.quanViecCon, 'việc mở lại phải thêm được việc con');
  }));

  /* ---- Việc máy sinh: mọi loại, đã xong / đã bỏ ---- */
  const DONG: [string, string, string[]][] = [
    ['bao_ph', `UPDATE viec_bao_ph SET trang_thai = ?1 WHERE id = ?2`, ['xong', 'bo']],
    ['phoi_hop', `UPDATE sos_coordination_actions SET status = ?1, performed_on = '2026-12-01' WHERE id = ?2`, ['done', 'removed']],
    ['tinh_hinh', `UPDATE tinh_hinh_hoc_tap SET trang_thai = ?1 WHERE id = ?2`, ['xong']],
    ['meeting', `UPDATE meeting_phan SET trang_thai = ?1 WHERE id = ?2`, ['xong', 'bo']],
    ['tra_lai', `UPDATE vi_pham_tra_lai SET trang_thai = ?1 WHERE id = ?2`, ['xong']],
    ['nhan_tin', `UPDATE viec_nhan_tin SET trang_thai = ?1 WHERE id = ?2`, ['xong', 'bo']],
    ['ban_giao_mon', `UPDATE viec_ban_giao_mon SET trang_thai = ?1 WHERE id = ?2`, ['xong']],
  ];
  const bangCua: Record<string, string> = { bao_ph: 'viec_bao_ph', phoi_hop: 'sos_coordination_actions', tinh_hinh: 'tinh_hinh_hoc_tap', meeting: 'meeting_phan', tra_lai: 'vi_pham_tra_lai', nhan_tin: 'viec_nhan_tin', ban_giao_mon: 'viec_ban_giao_mon' };
  const coLoai: string[] = [];
  check('mọi loại việc đã xong / đã bỏ: có nút, thêm được, việc giữ nguyên trạng thái, việc con hiện trong khối', thu(() => {
    for (const [loai, cau, tts] of DONG) for (const x of tts) {
      const id = all(`SELECT id FROM ${bangCua[loai]} ORDER BY id LIMIT 60`).map((r) => r.id as number).find((i) => ma(() => gv.xemGiaoViec(P.admin, loai, i)) === 200);
      if (!id) continue;   // dữ liệu nền không có loại này — báo ở ca dưới
      coLoai.push(loai);
      const cot = loai === 'phoi_hop' ? 'status' : 'trang_thai';
      try { sua(cau, x, id); } catch { continue; }   // CHECK của bảng không có trạng thái này
      const g0 = xem(P.admin, loai, id);
      assert(g0.quanViecCon, `${loai} ${x}: không có nút`);
      const r = ma(() => mg.createMgmtTask(P.admin, { title: `con ${loai}`, due: HAN, chaLoai: loai, chaId: id, assigneeUserId: A.userId }));
      assert(r === 200, `${loai} ${x}: tạo ${r}`);
      const g = xem(P.admin, loai, id);
      assert(g.viecCon.some((c: any) => c.ten === `con ${loai}`), `${loai} ${x}: việc con không hiện`);
      assert(get(`SELECT ${cot} c FROM ${bangCua[loai]} WHERE id = ?`, id).c === x, `${loai} ${x}: trạng thái bị đổi`);
    }
    assert(['bao_ph', 'phoi_hop', 'meeting'].every((l) => coLoai.includes(l)), `dữ liệu nền thiếu loại: ${coLoai}`);
  }));

  /* ---- Vi phạm: việc chính Xử lý vi phạm đã xong, lần xử lý cũ, người giữ việc chính ở bước của người khác ---- */
  check('Xử lý vi phạm đã xong: việc con gắn đúng LẦN đang xem, không mở lại dòng việc; đợt sau không lấy mất', thu(() => {
    const m = get(`SELECT m.id, m.student_id sid FROM discipline_measures m JOIN enrollments e ON e.student_id = m.student_id AND e.status = 'active' WHERE m.status = 'done' ORDER BY m.id LIMIT 1`);
    assert(m, 'dựng: không có lần xử lý đã xong');
    const r = ma(() => mg.createMgmtTask(P.admin, { title: 'con lần', due: HAN, chaLoai: 'da_thuc_hien', chaId: m.id, assigneeUserId: A.userId }));
    assert(r === 200, `tạo: ${r}`);
    assert(get('SELECT status s FROM discipline_measures WHERE id = ?', m.id).s === 'done', 'lần xử lý bị đổi');
    sua(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc) VALUES (?1, ?1, 'xong', '2026-12-01') ON CONFLICT(id) DO UPDATE SET trang_thai = 'xong'`, m.sid);
    gv.damBaoDong('xu_ly', m.sid);   // đợt mới
    const g = xem(P.admin, 'da_thuc_hien', m.id);
    assert(g.quanViecCon && g.viecCon.some((c: any) => c.ten === 'con lần'), 'việc con của lần mất khi có đợt mới');
  }));

  check('việc khung / Xử lý vi phạm vừa xong: thêm việc con không dọn việc con cũ, không mở lại dòng', thu(() => {
    const sid = get(`SELECT e.student_id s FROM enrollments e WHERE e.status = 'active' AND NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = e.student_id) ORDER BY e.id LIMIT 1`).s;
    sua(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc) VALUES (?1, ?1, 'mo', '2026-12-01') ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo'`, sid);
    sua(`INSERT INTO tasks (code, title, kind, task_type, progress, source_type, created_by, created_at, cha_loai, cha_id) VALUES ('CV-N283A', 'con cũ', 'branch_ops', 'long_term', 'not_started', 'manual', ?, '2026-12-01', 'xu_ly', ?)`, P.admin.userId, sid);
    sua(`UPDATE viec_xu_ly SET trang_thai = 'xong' WHERE id = ?`, sid);
    assert(ma(() => mg.createMgmtTask(P.admin, { title: 'con mới', due: HAN, chaLoai: 'xu_ly', chaId: sid, assigneeUserId: A.userId })) === 200, 'không tạo được');
    assert(get('SELECT trang_thai t FROM viec_xu_ly WHERE id = ?', sid).t === 'xong', 'dòng Xử lý vi phạm bị mở lại');
    assert(all(`SELECT title FROM tasks WHERE cha_loai = 'xu_ly' AND cha_id = ?`, sid).length === 2, 'việc con cũ bị tách');
    assert(xem(P.admin, 'xu_ly', sid).viecCon.length === 2, 'khối không hiện đủ việc con');
  }));

  check('việc con của việc khác loại: luôn có Tuyến của việc chính (đọc được hoặc Giao việc · Thực hiện) + khoá mở việc chính khung', thu(() => {
    const con = (chaLoai: string, chaId: number) => { const id = tao(P.admin, { chaLoai, chaId, assigneeUserId: A.userId }); xoaNho(); return mg.mgmtTaskDetail(P.admin, id).chaViec; };
    /* Xử lý vi phạm đã khép: tuyến `em{id}` trả 404 — phải trỏ lần xử lý. */
    const m = all(`SELECT student_id sid, MAX(id) id FROM discipline_measures WHERE status != 'nhap' GROUP BY student_id ORDER BY 1`).find((r) => !xem(P.admin, 'xu_ly', r.sid).mo);
    assert(m, 'dựng: không có HV đã xử lý xong');
    const x = con('xu_ly', m.sid);
    assert(x?.tuyen?.khoa === String(m.id) && ma(() => tuyen.dungTuyen(P.admin, x.tuyen)) === 200, `xu_ly: ${JSON.stringify(x?.tuyen)}`);
    /* Việc khung không tuyến dựng sẵn. */
    const lt = get('SELECT id FROM learning_cycles ORDER BY id LIMIT 1').id;
    for (const l of ['thi_that', 'buoc_tiep']) {
      const c = con(l, lt);
      assert(c && !c.tuyen && c.don && typeof c.don.xong === 'boolean' && c.khoa === `${l}:${lt}`, `${l}: ${JSON.stringify(c)}`);
    }
  }));

  check('N289 c: GVCN (giữ việc chính vi phạm) thêm việc con ở bước Trao đổi với PH của TVV; người chỉ theo dõi thì không', thu(() => {
    const v = all(`SELECT b.id, m.student_id sid FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.measure_id ORDER BY b.id LIMIT 80`)
      .map((r) => ({ ...r, gvcn: get(`SELECT ta.user_id u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL
        JOIN user_roles ur ON ur.user_id = ta.user_id AND ur.status = 'active' WHERE e.student_id = ? AND e.status = 'active' LIMIT 1`, r.sid)?.u }))
      .find((r) => r.gvcn && !gv.xemGiaoViec(P.admin, 'bao_ph', r.id).phuTrach.some((x: any) => x.id === r.gvcn));
    assert(v, 'dựng: không có việc Trao đổi với PH của lần xử lý');
    const g = loadPrincipal(v.gvcn);
    assert(ma(() => mg.createMgmtTask(g, { title: 'con GVCN', due: HAN, chaLoai: 'bao_ph', chaId: v.id, assigneeUserId: v.gvcn })) === 200, 'GVCN không thêm được');
    xoaNho();
    const k = tuyen.khoaCuaViec('bao_ph', v.id);
    const q = tuyen.xemViecQuaTuyen(g, k, 'bao_ph', v.id);
    assert(q.quanViecCon && q.viecCon.some((c: any) => c.ten === 'con GVCN'), 'panel xem qua tuyến không có nút / không thấy việc con');
    const tdId = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND u.status = 'active' AND u.deleted_at IS NULL AND u.id != ?
        AND NOT EXISTS (SELECT 1 FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE e.student_id = ? AND ta.user_id = u.id)
        AND NOT EXISTS (SELECT 1 FROM user_roles y JOIN roles z ON z.id = y.role_id WHERE y.user_id = u.id AND z.key != 'teacher') ORDER BY u.id LIMIT 1`, v.gvcn, v.sid).id;
    sua(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', ?, '2026-12-01')`, v.id, tdId, P.admin.userId);
    assert(ma(() => mg.createMgmtTask(loadPrincipal(tdId), { title: 'x', due: HAN, chaLoai: 'bao_ph', chaId: v.id })) === 403, 'người theo dõi thêm được việc con');
  }));

  /* ---- SOS ---- */
  const L = get(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.status = 'active' WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each(?)))
      AND NOT EXISTS (SELECT 1 FROM viec_sos_cha v WHERE v.attempt_id = a.id AND v.xong_luc IS NOT NULL) ORDER BY a.id LIMIT 1`, JSON.stringify(d.KHONG_VIEC_GVCN_SOS));
  const cha = () => { xoaNho(); return sc.chaCuaLuot([L.id], P.admin).get(L.id); };
  const xongHet = () => {
    sua(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, L.id);
    sua(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, L.id);
    sua(`UPDATE tasks SET progress = 'done' WHERE cha_loai = 'sos' AND cha_id = ? AND progress NOT IN ('done', 'stopped')`, L.id);
    sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = '2026-12-14' WHERE attempt_id = ? AND status = 'pending'`, L.id);
  };
  check('SOS: Hoàn thành khi việc con còn mở; đã xong vẫn thêm việc con, không mở lại', thu(() => {
    xoaNho();
    assert(sc.hoanThanhCha(P.admin, L.id, {}).trangThai === 'xong', 'không Hoàn thành được khi việc con còn mở');
    assert(cha().quanViecCon === true, 'SOS đã xong mất nút');
    assert(ma(() => mg.createMgmtTask(P.admin, { title: 'con sos', due: HAN, chaLoai: 'sos', chaId: L.id, assigneeUserId: A.userId })) === 200, 'không thêm được');
    assert(cha().trangThai === 'xong' && cha().viecCon.some((c: any) => c.ten === 'con sos'), 'việc chính mở lại / việc con không hiện');
  }));
  check('SOS tự xong: thêm / mở lại việc con → việc chính GIỮ xong (N284), không thêm dòng "mở lại theo việc con"', thu(() => {
    xongHet();
    assert(cha().trangThai === 'tu_xong', 'dựng: chưa tự xong');
    assert(ma(() => mg.createMgmtTask(P.admin, { title: 'con sos', due: HAN, chaLoai: 'sos', chaId: L.id, assigneeUserId: A.userId })) === 200, 'không thêm được');
    assert(cha().trangThai === 'tu_xong', 'thêm việc con kéo việc chính mở lại');
    const x = get(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind NOT IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT 1`, L.id, JSON.stringify(d.KHONG_VIEC_GVCN_SOS));
    sua(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, x.id);
    assert(cha().trangThai === 'tu_xong', 'mở lại việc con kéo việc chính mở lại');
    assert(!get(`SELECT 1 c FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_mo_lai_con'`, L.id), 'còn dòng "mở lại theo việc con"');
  }));
  check('migrate trigger SOS: DB cũ (trigger còn tự mở lại) → trigger mới; trạng thái cũ giữ nguyên; chạy lại không đổi', thu(() => {
    assert(mig.migratePrN283, 'chưa có migrate');
    xongHet();
    const truoc = JSON.stringify(all('SELECT * FROM viec_sos_cha ORDER BY attempt_id'));
    for (const ten of mig.TRIGGER_BO) conn.exec(`CREATE TRIGGER ${ten} AFTER INSERT ON tasks WHEN NEW.cha_loai = 'sos' BEGIN UPDATE viec_sos_cha SET xong_luc = NULL WHERE attempt_id = NEW.cha_id; END`);
    conn.exec('DROP TRIGGER trg_sos_cha_task_doi');
    conn.exec(`CREATE TRIGGER trg_sos_cha_task_doi AFTER UPDATE OF progress ON tasks WHEN NEW.cha_loai = 'sos' BEGIN UPDATE viec_sos_cha SET xong_luc = NULL WHERE attempt_id = NEW.cha_id; END`);
    const ghi: string[] = [];
    mig.migratePrN283(conn, ghi);
    const chup = () => JSON.stringify(all(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'trg_sos_cha%' ORDER BY name`));
    const sau = chup();
    assert(ghi.length === 1 && mig.TRIGGER_BO.every((x: string) => !sau.includes(`"${x}"`)) && !/xong_luc = NULL/.test(sau), `sau migrate: ${sau.slice(0, 300)}`);
    assert(JSON.stringify(Object.keys(sc.TRIGGER_SOS_CHA).sort()) === JSON.stringify(JSON.parse(sau).map((r: any) => r.name)), 'thiếu / thừa trigger');
    const lai: string[] = [];
    mig.migratePrN283(conn, lai);
    assert(!lai.length && chup() === sau && JSON.stringify(all('SELECT * FROM viec_sos_cha ORDER BY attempt_id')) === truoc, 'chạy lại có đổi / trạng thái cũ bị đổi');
  }));

  const nguoiHt = all(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY id`).map((r) => loadPrincipal(r.id));
  /* ---- Việc con giao tay trong tuyến máy chủ (agent bấm thử H3–H6) ---- */
  check('SOS: việc con ở việc chính và ở bước cùng một tuyến, cùng số với dòng Công việc; không giữ tuyến mở; người nhận ngoài lớp thấy tuyến', thu(() => {
    const k = { loai: 'phoi_hop', khoa: String(L.id) };
    const buocCo = get(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND status != 'removed' ORDER BY id LIMIT 1`, L.id);
    const ngoai = nguoiHt.find((p: any) => ma(() => tuyen.dungTuyen(p, k)) === 404) as any;
    assert(ngoai, 'dựng: không có người ngoài lớp');
    const xemT = () => { xoaNho(); return tuyen.dungTuyen(P.admin, k); };
    const t0 = xemT();
    const a = tao(P.admin, { chaLoai: 'sos', chaId: L.id, assigneeUserId: ngoai.userId }), b = tao(P.admin, { chaLoai: 'phoi_hop', chaId: buocCo.id, assigneeUserId: ngoai.userId });
    const t1 = xemT(), tim = (id: number) => t1.buoc.find((x: any) => x.viec?.loai === 'mgmt' && x.viec.id === id);
    assert(tim(a) && !tim(a).cha && tim(b)?.cha && t1.buoc.find((x: any) => x.khoa === tim(b).cha)?.viec?.id === buocCo.id, `thiếu / sai chỗ: ${JSON.stringify([tim(a), tim(b)])}`);
    assert(t1.tong === t0.tong + 2 && t1.xong === t0.xong && t1.soDang === t0.soDang && t1.ketThuc === t0.ketThuc && JSON.stringify(t1.dangO) === JSON.stringify(t0.dangO), `${t1.xong}/${t1.tong} đang ${JSON.stringify([t1.soDang, t1.dangO, t1.ketThuc])} · trước ${t0.xong}/${t0.tong} ${JSON.stringify([t0.soDang, t0.dangO, t0.ketThuc])}`);
    xoaNho(); const dm = tuyen.demBuocSos([L.id]).get(L.id);
    assert(dm.tong === t1.tong && dm.xong === t1.xong, `dòng Công việc ${JSON.stringify(dm)} ≠ panel ${t1.xong}/${t1.tong}`);
    assert(ma(() => tuyen.dungTuyen(ngoai, k)) === 200, 'người nhận việc con không thấy tuyến');
    dat(ngoai, b, 'done');
    assert(xemT().xong === t0.xong + 1, 'việc con xong không tính');
    xongHet(); sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE attempt_id = ? AND status != 'removed'`, TODAY, L.id);
    sua(`UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, L.id);   // "xong" của Trao đổi với PH cần lần ghi
    dat(ngoai, a, 'doing');
    assert(xemT().ketThuc === true && cha().trangThai === 'tu_xong', `việc con còn mở giữ tuyến mở: ${xemT().buoc.map((x: any) => `${x.khoa}:${x.trangThai}`)}`);
    assert(ma(() => tuyen.kiemViecQuaTuyen(P.admin, k, 'mgmt', a)) === 404, 'việc con mở được bằng đường chỉ xem');
  }));
  check('việc con của Xử lý vi phạm: người nhận ngoài lớp → nút việc chính chỉ xem qua tuyến hoặc chữ, không dẫn vào ngõ cụt; người đọc được → mở thẳng', thu(() => {
    const v = all(`SELECT DISTINCT student_id AS id FROM violations ORDER BY student_id`).find((x) => ma(() => { if (!tuyen.dungTuyen(P.admin, { loai: 'vi_pham', khoa: `em${x.id}` }).buoc.some((b: any) => b.viec?.loai === 'xu_ly')) throw new Error(); }) === 200);
    assert(v, 'dựng: không có việc Xử lý vi phạm mở');
    const { xemYThucHv } = xemYt;
    const ngoai = nguoiHt.find((p: any) => { xoaNho(); return !xemYThucHv(p, v.id); }) as any;
    const id = tao(P.admin, { chaLoai: 'xu_ly', chaId: v.id, assigneeUserId: ngoai.userId });
    xoaNho(); const n = mg.mgmtTaskDetail(ngoai, id).chaViec;
    assert(n.xem && n.moDuoc && ma(() => tuyen.xemViecQuaTuyen(ngoai, { loai: n.xem.split(':')[0], khoa: n.xem.split(':')[1] }, 'xu_ly', v.id)) === 200, `người nhận: ${JSON.stringify(n)}`);
    xoaNho(); const q = mg.mgmtTaskDetail(P.admin, id).chaViec;
    assert(!q.xem && q.moDuoc, `QT: ${JSON.stringify({ xem: q.xem, moDuoc: q.moDuoc })}`);
  }));
  check('việc con của bước SOS / Nhận thông tin / Bàn giao: người nhận ngoài lớp không mở thẳng thân panel 403 hay bảng rỗng', thu(() => {
    const sos = get(`SELECT x.id, x.student_id AS hv FROM sos_coordination_actions x WHERE x.attempt_id = ? AND x.status != 'removed' ORDER BY x.id LIMIT 1`, L.id);
    const nt = get(`SELECT id, class_id AS lop FROM viec_nhan_tin WHERE trang_thai = 'mo' ORDER BY id LIMIT 1`);
    const bg = get(`SELECT l.lop_nguon_id AS id, l.lop_nguon_id AS lop FROM lenh_chuyen_lop l WHERE l.trang_thai = 'cho' ORDER BY l.id LIMIT 1`);
    const ds = [['phoi_hop', sos?.id, sos && { studentId: sos.hv }], ['nhan_tin', nt?.id, nt && { classId: nt.lop }], ['ban_giao', bg?.id, bg && { classId: bg.lop }]].filter((x) => x[1]) as [string, number, any][];
    assert(ds.some((x) => x[0] === 'phoi_hop') && ds.length >= 2, `dựng: thiếu việc ${ds.map((x) => x[0])}`);
    for (const [chaLoai, chaId, ctx] of ds) {
      const ngoai = nguoiHt.find((p: any) => !can(p, 'student.view', ctx) && !p.roleKeys.includes('scheduler')) as any;
      assert(ngoai, `dựng: ${chaLoai} không có người ngoài lớp`);
      const id = tao(P.admin, { chaLoai, chaId, assigneeUserId: ngoai.userId });
      xoaNho(); const n = mg.mgmtTaskDetail(ngoai, id).chaViec;
      assert(n && (n.xem ? n.moDuoc && ma(() => tuyen.xemViecQuaTuyen(ngoai, { loai: n.xem.split(':')[0], khoa: n.xem.split(':')[1] }, chaLoai, chaId)) === 200 : !n.moDuoc), `${chaLoai}: ${JSON.stringify(n)}`);
      xoaNho(); const q = mg.mgmtTaskDetail(P.admin, id).chaViec;
      assert(q.moDuoc && !q.xem, `QT ${chaLoai}: ${JSON.stringify({ xem: q.xem, moDuoc: q.moDuoc })}`);
    }
  }));
  check('việc tay bị Dừng: tuyến không ✓ ở Thực hiện; việc con để trống hạn không lấy hạn đã qua của việc chính', thu(() => {
    const id = tao(QL, { assigneeUserId: A.userId });
    sua(`UPDATE tasks SET progress = 'stopped', due_date = ? WHERE id = ?`, addDays(TODAY, -5), id);
    const con = tao(QL, { parentTaskId: id, due: null, assigneeUserId: B.userId });
    xoaNho(); const ct = mg.mgmtTaskDetail(QL, con);
    assert(ct.cha.tuyen.dung === true && !ct.due, `${JSON.stringify(ct.cha.tuyen.dung)} · hạn ${ct.due}`);
  }));

  check('F5 theo địa chỉ bước đang xem: `xem_viec:` và `yt-xong:` mở lại đúng dòng; ngoài quyền / việc không thuộc tuyến bị chặn', thu(() => {
    const b = get(`SELECT id, student_id AS hv FROM sos_coordination_actions WHERE attempt_id = ? AND status != 'removed' ORDER BY id LIMIT 1`, L.id);
    const k = `xem_viec:phoi_hop:${L.id}|phoi_hop:${b.id}`, d1 = mv.moViecTheoKhoa(P.admin, k);
    assert(d1.key === k && d1.group === 'xem_viec' && d1.viecId === b.id && d1.studentId === b.hv && d1.tieuDe, JSON.stringify(d1));
    const ngoai = nguoiHt.find((p: any) => ma(() => tuyen.dungTuyen(p, { loai: 'phoi_hop', khoa: String(L.id) })) === 404) as any;
    assert(ngoai && ma(() => mv.moViecTheoKhoa(ngoai, k)) === 404, 'người không xem được tuyến vẫn mở được');
    assert(ma(() => mv.moViecTheoKhoa(P.admin, `xem_viec:phoi_hop:${L.id}|phoi_hop:99999999`)) === 404, 'việc không thuộc tuyến');
    const con = tao(P.admin, { chaLoai: 'sos', chaId: L.id });
    assert(ma(() => mv.moViecTheoKhoa(P.admin, `xem_viec:phoi_hop:${L.id}|mgmt:${con}`)) === 404, 'việc con không đi đường chỉ xem');
    assert(ma(() => mv.moViecTheoKhoa(P.admin, `xem_viec:la:${L.id}|phoi_hop:${b.id}`)) === 400, 'loại tuyến lạ');
    const lan = get(`SELECT id, student_id AS hv FROM discipline_measures WHERE status = 'done' ORDER BY id LIMIT 1`);
    assert(lan, 'dựng: không có lần xử lý đã xong');
    const y = `yt-xong:${lan.hv}:lan${lan.id}`, d2 = mv.moViecTheoKhoa(P.admin, y);
    assert(d2.key === y && d2.group === 'yt_xu_ly' && d2.lanXuLy === lan.id && d2.studentId === lan.hv, JSON.stringify(d2));
    const ngoaiYt = nguoiHt.find((p: any) => ma(() => xl.xemXuLy(p, lan.id)) === 403) as any;
    assert(ngoaiYt && ma(() => mv.moViecTheoKhoa(ngoaiYt, y)) === 403, 'ngoài quyền xem lần xử lý');
  }));

  /* ---- Rà PTA #3225: người có mặt trong tuyến CHỈ nhờ việc con ---- */
  const bpxl = nguoiHt.filter((p: any) => p.roleKeys.length === 1 && p.roleKeys[0] === 'scheduler') as any[];
  /** Không mức xử lý, số vi phạm, chi tiết bước, chữ người ghi (dấu BIMAT đã cài) trong một phản hồi. */
  const khongLo = (nhan: string, r: unknown, cam: string[]) => {
    const j = JSON.stringify(r), lo = cam.filter((c) => c && j.includes(c));
    assert(!lo.length && !/BIMAT|Overall|ghi \d+ vi phạm/.test(j), `${nhan} lộ: ${lo.join(' | ')} ${(j.match(/.{60}(BIMAT|Overall|ghi \d+ vi phạm).{20}/g) ?? []).slice(0, 3)}`);
  };
  const doc = (fn: () => any) => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const ngoaiTuyen = (k: any) => { const gvN = nguoiHt.find((p: any) => p.roleKeys.length === 1 && p.roleKeys[0] === 'teacher' && ma(() => tuyen.dungTuyen(p, k)) === 404) as any, bp = bpxl.find((p) => ma(() => tuyen.dungTuyen(p, k)) === 404);
    assert(gvN && (bp || k.loai === 'vi_pham' && !k.khoa.startsWith('em')), `dựng: thiếu người ngoài tuyến (GV ${!!gvN}, BPXL ${!!bp})`); return bp ? [gvN, bp] : [gvN]; };   // lần xử lý có Meeting: BPXL là người có bước thật
  check('người chỉ nhận việc con: tuyến Vi phạm / panel việc con / panel chỉ đọc không có mức xử lý, số vi phạm; GVCN, Head, người có bước thật giữ nguyên', thu(() => {
    const cho = all('SELECT DISTINCT student_id AS id FROM violations ORDER BY 1').map((r) => ({ loai: 'vi_pham', khoa: `em${r.id}`, chaLoai: 'xu_ly', chaId: r.id }))
      .find((k) => ma(() => { if (!tuyen.dungTuyen(P.admin, k).buoc.some((b: any) => b.viec?.loai === 'xu_ly' && b.chiTiet)) throw new Error(); }) === 200) as any;
    /* Lần xử lý có việc Trao đổi với PH (tên việc mang tên mức) + lần có Meeting (tên việc mang tên mức). */
    const bp = get(`SELECT b.id, m.id AS m FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.measure_id WHERE m.status = 'done' AND b.nhan IS NOT NULL ORDER BY b.id LIMIT 1`);
    assert(cho && bp, `dựng: ${JSON.stringify([cho, bp])}`);
    const ds = [cho, { loai: 'vi_pham', khoa: String(bp.m), chaLoai: 'da_thuc_hien', chaId: bp.m }, { loai: 'vi_pham', khoa: String(bp.m), chaLoai: 'bao_ph', chaId: bp.id }];
    for (const { chaLoai, chaId, ...k } of ds) {
      const truoc = doc(() => tuyen.dungTuyen(P.admin, k));
      const muc = truoc.tieuDe.split(' · ')[1], cam = [...(muc.startsWith('chờ') ? [] : [muc]), ...truoc.buoc.map((b: any) => b.chiTiet).filter(Boolean)] as string[];
      assert(cam.length && /ghi \d+ vi phạm/.test(JSON.stringify(truoc)), `dựng: tuyến ${k.khoa} không có gì để lộ`);
      for (const u of ngoaiTuyen(k)) {
        const id = tao(P.admin, { chaLoai, chaId, assigneeUserId: u.userId }), o = `${chaLoai} · ${u.roleKeys}`;
        const t1 = doc(() => tuyen.dungTuyen(u, k));
        assert(t1.buoc.some((b: any) => b.viec?.id === id && b.viec.loai === 'mgmt') && t1.tieuDe === 'Vi phạm' && t1.buoc[0].ten === 'GV ghi vi phạm', `${o}: ${t1.tieuDe} · ${t1.buoc[0].ten}`);
        khongLo(`${o} /tuyen`, t1, cam);
        khongLo(`${o} /mgmt-tasks`, doc(() => mg.mgmtTaskDetail(u, id)), cam);
        for (const b of t1.buoc.filter((x: any) => x.viec?.xem)) khongLo(`${o} xem ${b.viec.loai}`, doc(() => tuyen.xemViecQuaTuyen(u, k, b.viec.loai, b.viec.id)), cam);
        khongLo(`${o} hồ sơ`, doc(() => tuyen.tuyenCuaEm(u, t1.em.id)), cam);
        /* Người có bước thật (giữ việc Trao đổi với PH) + cũng nhận việc con: không bị thu hẹp. */
        if (chaLoai === 'bao_ph') {
          sua('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', u.userId, bp.id);
          const t2 = doc(() => tuyen.dungTuyen(u, k));
          assert(t2.tieuDe === truoc.tieuDe && t2.buoc[0].ten === truoc.buoc[0].ten && t2.buoc.some((b: any) => b.chiTiet), `người có bước thật bị thu hẹp: ${t2.tieuDe}`);
          sua('UPDATE viec_bao_ph SET phu_trach_id = NULL WHERE id = ?', bp.id);
        }
      }
      const sau = doc(() => tuyen.dungTuyen(P.admin, k)), bo = (t: any) => JSON.stringify([t.tieuDe, t.buoc.filter((b: any) => b.viec?.loai !== 'mgmt')]);
      assert(bo(sau) === bo(truoc), 'người xem được Ý thức HV: phản hồi đổi');
    }
  }));
  check('người chỉ nhận việc con của SOS: không mô tả sửa tay, kết quả, lịch sử, Overall của việc chính; GVCN / Head giữ nguyên', thu(() => {
    const k = { loai: 'phoi_hop', khoa: String(L.id) };
    sua(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, 'Overall 5.0 BIMAT1', ?, '2026-12-01') ON CONFLICT DO UPDATE SET noi_dung = 'Overall 5.0 BIMAT1'`, L.id, P.admin.userId);
    sua(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, 'BIMAT2', ?, '2026-12-01') ON CONFLICT DO UPDATE SET noi_dung = 'BIMAT2'`, L.id, P.admin.userId);
    sua(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'mo_ta', 'BIMAT3', 'Overall 5.0 BIMAT1', ?, '2026-12-01')`, L.id, P.admin.userId);
    const buocCo = get(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND status != 'removed' ORDER BY id LIMIT 1`, L.id).id;
    for (const u of ngoaiTuyen(k)) for (const [chaLoai, chaId] of [['sos', L.id], ['phoi_hop', buocCo]] as [string, number][]) {
      const id = tao(P.admin, { chaLoai, chaId, assigneeUserId: u.userId }), o = `${chaLoai} · ${u.roleKeys}`;
      const t1 = doc(() => tuyen.dungTuyen(u, k));
      assert(t1.cha?.ten && t1.buoc.some((b: any) => b.viec?.id === id), `${o}: mất khung / việc chính`);
      khongLo(`${o} /tuyen`, t1, []);
      khongLo(`${o} /mgmt-tasks`, doc(() => mg.mgmtTaskDetail(u, id)), []);
      for (const b of t1.buoc.filter((x: any) => x.viec?.xem)) khongLo(`${o} xem ${b.viec.loai}`, doc(() => tuyen.xemViecQuaTuyen(u, k, b.viec.loai, b.viec.id)), []);
      /* Xoá một trong hai việc con: vẫn chỉ nhờ việc con kia. */
      const id2 = tao(P.admin, { chaLoai, chaId, assigneeUserId: u.userId });
      doc(() => mg.xoaViec(P.admin, id));
      khongLo(`${o} /tuyen sau xoá một việc con`, doc(() => tuyen.dungTuyen(u, k)), []);
      doc(() => mg.xoaViec(P.admin, id2));
      assert(ma(() => tuyen.dungTuyen(u, k)) === 404, `${o}: hết việc con mà còn xem được tuyến`);
    }
    const a = doc(() => tuyen.dungTuyen(P.admin, k)).cha;
    assert(a.moTa === 'Overall 5.0 BIMAT1' && a.ketQua?.noiDung === 'BIMAT2' && a.lichSu.some((l: any) => l.cu === 'BIMAT3'), 'QT mất nội dung việc chính');
  }));

  /* ---- PTA 20/12: người theo dõi việc chính CHỈ vì máy thêm theo việc con (N287 ④) — mọi lối mở thẳng đều về khối chỉ đọc qua tuyến ---- */
  const bpYt = () => get(`SELECT b.id, m.id AS m, b.nhan FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.measure_id WHERE m.status = 'done' AND b.nhan IS NOT NULL ORDER BY b.id LIMIT 1`);
  const caiBiMat = (loai: string, id: number) => {
    for (const b of ['viec_mo_ta', 'viec_ket_qua']) sua(`INSERT INTO ${b} (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES (?, ?, 'BIMAT', ?, '2026-12-01') ON CONFLICT DO UPDATE SET noi_dung = 'BIMAT'`, loai, id, P.admin.userId);
    sua(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'mo_ta', 'BIMAT', 'BIMAT', ?, '2026-12-01')`, loai, id, P.admin.userId);
  };
  const tinCua = (uid: number, khoa: string) => get('SELECT title, body, duong FROM notifications WHERE user_id = ? AND dedup_key LIKE ? ORDER BY id DESC LIMIT 1', uid, `%${khoa}%`);
  check('theo dõi chỉ vì việc con: mở thẳng việc chính 403 → khối chỉ đọc; Đang theo dõi, chữ tin, tệp không lộ; bình luận giữ N220; thêm tay thì đọc đủ', thu(() => {
    const bp = bpYt(), k = { loai: 'vi_pham', khoa: String(bp.m) }, tr = doc(() => tuyen.dungTuyen(P.admin, k));
    const cam = [tr.tieuDe.split(' · ')[1], ...tr.buoc.map((b: any) => b.chiTiet).filter(Boolean)] as string[];
    sua(`UPDATE viec_bao_ph SET trang_thai = 'mo', tao_luc = ? WHERE id = ?`, `${TODAY}T01:00:00.000Z`, bp.id);
    for (const [loai, id] of [['bao_ph', bp.id], ['da_thuc_hien', bp.m]] as [string, number][]) {
      caiBiMat(loai, id);
      const tieuDe = doc(() => gv.xemGiaoViec(P.admin, loai, id)).tieuDe as string;
      for (const u of ngoaiTuyen(k)) {
        const o = `${loai} · ${u.roleKeys}`;
        tao(P.admin, { chaLoai: loai, chaId: id, assigneeUserId: u.userId });
        assert(get('SELECT 1 x FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?', loai, id, u.userId), `${o}: mất dòng theo dõi (N287 ④)`);
        assert(ma(() => gv.xemGiaoViec(u, loai, id)) === 403, `${o}: mở thẳng ${ma(() => gv.xemGiaoViec(u, loai, id))}`);
        assert(ma(() => gv.giaoViecOwnerAccess(loai, id).requireView(u)) === 403, `${o}: mở được tệp`);
        if (loai === 'bao_ph') assert(ma(() => bpSvc.xemViecBaoPh(u, id)) === 403 && !doc(() => bpSvc.chiXemBaoPh(u, get('SELECT * FROM viec_bao_ph WHERE id = ?', id), id)), `${o}: mở được panel Trao đổi với PH`);
        assert(ma(() => bl.dsBinhLuan(u, loai, id)) === 200, `${o}: N220 — người trong hệ việc vẫn bình luận được`);
        const dong = doc(() => mv.moViecTheoKhoa(u, d.khoaDongGiao(loai, id)));
        assert(dong.group === 'xem_viec' && dong.key.endsWith(`|${loai}:${id}`), `${o}: mở theo khoá ${JSON.stringify(dong)}`);
        khongLo(`${o} mở theo khoá`, dong, cam);
        const td = doc(() => tuyen.voiTuyen(u, gv.viecTheoDoi(u)));
        assert(JSON.stringify(td).includes(`"${loai}:${id}"`) || td.nhom.some((g: any) => g.mo.some((x: any) => x.loai === loai && x.refId === id)), `${o}: việc chính mất khỏi Đang theo dõi`);
        khongLo(`${o} Đang theo dõi`, td, cam);
        for (const x of doc(() => gv.viecTheoDoi(u)).nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong]).filter((y: any) => y.loai === loai && y.refId === id)) {
          assert(x.xem === `vi_pham:${bp.m}`, `${o}: dòng không mở khối chỉ đọc ${JSON.stringify(x)}`);
          khongLo(`${o} dòng Đang theo dõi`, x, cam);
        }
        const khoa = `kin${loai}${u.userId}`;
        gv.themTheoDoi(P.admin, loai, id, { userIds: [B.userId] }); xoaNho();
        gv.baoTheoDoi(loai, id, P.admin.userId, { suKien: 'ket_qua', tieuDe, chiTiet: 'BIMAT kết quả', khoa });
        const t1 = tinCua(u.userId, khoa), t2 = tinCua(B.userId, khoa);
        assert(t1 && t2?.title.includes(tieuDe) && t2.body === 'BIMAT kết quả', `${o}: tin ${JSON.stringify([t1, t2])}`);
        khongLo(`${o} tin`, t1, cam);
        assert(t1.title.startsWith('Có kết quả · '), `${o}: ${t1.title}`);
        /* Thêm tay sau khi nhận việc con → thành thêm tay. */
        gv.themTheoDoi(P.admin, loai, id, { userIds: [u.userId] });
        assert(ma(() => gv.xemGiaoViec(u, loai, id)) === 200, `${o}: thêm tay mà không đọc được`);
      }
    }
  }));
  check('theo dõi chỉ vì việc con: Xử lý vi phạm của đợt đã khép → khối chỉ đọc của lần xử lý mới nhất, không lộ; người không trong tuyến vẫn 403', thu(() => {
    const hv = (conn.prepare(`SELECT student_id AS s, MAX(id) AS m FROM discipline_measures WHERE status = 'done' GROUP BY student_id ORDER BY m`).all() as any[])
      .find((x) => { const t = doc(() => gv.khoaTuyenCha('xu_ly', x.s)); return t && t.khoa === String(x.m); });
    assert(hv, 'dựng: cần HV có đợt đã khép');
    const k = { loai: 'vi_pham', khoa: String(hv.m) }, [u, u2] = ngoaiTuyen(k);
    caiBiMat('xu_ly', hv.s);
    tao(P.admin, { chaLoai: 'xu_ly', chaId: hv.s, assigneeUserId: u.userId });
    const dong = doc(() => mv.moViecTheoKhoa(u, d.khoaDongGiao('xu_ly', hv.s)));
    assert(dong.key === `xem_viec:vi_pham:${hv.m}|xu_ly:${hv.s}`, `mở theo khoá ${JSON.stringify(dong)}`);
    const x = doc(() => tuyen.xemViecQuaTuyen(u, k, 'xu_ly', hv.s));
    assert(x.loai === 'xu_ly' && !JSON.stringify(x).includes('BIMAT'), `khối chỉ đọc ${JSON.stringify(x).slice(0, 300)}`);
    if (u2) assert(ma(() => mv.moViecTheoKhoa(u2, d.khoaDongGiao('xu_ly', hv.s))) === 403, 'người không trong tuyến mở được');
  }));
  check('theo dõi chỉ vì việc con — ca khó: thêm tay rồi nhận việc con; nhận rồi được thêm tay / "@"; đổi người việc con; hai việc con cùng giờ; SOS', thu(() => {
    const bp = bpYt(), k = { loai: 'vi_pham', khoa: String(bp.m) }, [u] = ngoaiTuyen(k);
    const u2 = nguoiHt.find((p: any) => p.userId !== u.userId && p.roleKeys.length === 1 && p.roleKeys[0] === 'teacher' && ma(() => tuyen.dungTuyen(p, k)) === 404) as any;
    assert(u2, 'dựng: cần hai GV ngoài tuyến');
    const con = (ai: any) => tao(P.admin, { chaLoai: 'bao_ph', chaId: bp.id, assigneeUserId: ai.userId });
    const mo = (ai: any) => ma(() => gv.xemGiaoViec(ai, 'bao_ph', bp.id));
    const dong = (ai: any) => get(`SELECT nguon, luc FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, bp.id, ai.userId);
    const thuRieng = (fn: () => void) => { conn.exec('SAVEPOINT ca'); try { fn(); } finally { conn.exec('ROLLBACK TO ca; RELEASE ca'); xoaNho(); } };
    thuRieng(() => {
      gv.themTheoDoi(P.admin, 'bao_ph', bp.id, { userIds: [u.userId] });
      const c = con(u);
      assert(mo(u) === 200, 'thêm tay rồi nhận việc con: bị che');
      doc(() => mg.xoaViec(P.admin, c));
      assert(mo(u) === 200 && dong(u), 'thêm tay rồi nhận việc con rồi xoá việc con: mất theo dõi tay');
    });
    thuRieng(() => {
      const c = con(u);
      assert(mo(u) === 403, 'nhận việc con: chưa che');
      gv.themTheoDoi(P.admin, 'bao_ph', bp.id, { userIds: [u.userId] });
      assert(mo(u) === 200, 'nhận việc con rồi thêm tay: vẫn bị che');
      doc(() => mg.xoaViec(P.admin, c));
      assert(mo(u) === 200, 'nhận rồi thêm tay rồi xoá việc con: mất theo dõi tay');
    });
    thuRieng(() => {
      con(u);
      gv.themTheoDoiDong('bao_ph', bp.id, [u.userId], 'tag', P.admin.userId, null);
      assert(mo(u) === 200 && dong(u).nguon === 'tag', 'nhận việc con rồi được "@": vẫn bị che');
    });
    thuRieng(() => {
      const c = con(u);
      doc(() => mg.editMgmtTask(P.admin, c, { assigneeUserId: u2.userId }));
      assert(mo(u2) === 403 && mo(u) === 403, `đổi người việc con: người mới ${mo(u2)}, người cũ ${mo(u)}`);
    });
    thuRieng(() => {
      const a = con(u), b = con(u), L0 = '2026-12-01T01:00:00.000Z';
      sua('UPDATE tasks SET created_at = ? WHERE id IN (?, ?)', L0, a, b);
      sua(`UPDATE viec_theo_doi SET luc = ? WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, L0, bp.id, u.userId);
      assert(mo(u) === 403, 'hai việc con cùng giờ: chưa che');
      doc(() => mg.xoaViec(P.admin, a));
      assert(mo(u) === 403 && dong(u), 'hai việc con cùng giờ, xoá một: hết che / mất theo dõi');
      doc(() => mg.xoaViec(P.admin, b));
      assert(mo(u) === 403 && !dong(u), 'hai việc con cùng giờ, xoá cả hai: còn theo dõi');
    });
    /* Người có bước thật cũng nhận việc con: không đổi. */
    thuRieng(() => {
      con(u);
      sua('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', u.userId, bp.id);
      assert(mo(u) === 200, 'người giữ việc bị che');
    });
    /* SOS: tệp của việc chính; chữ tin "đã xong"; thêm tay thì đọc đủ. */
    const kS = { loai: 'phoi_hop', khoa: String(L.id) }, [s] = ngoaiTuyen(kS);
    caiBiMat('sos', L.id);
    const tep = () => ma(() => gv.giaoViecOwnerAccess('sos', L.id).requireView(s));
    tao(P.admin, { chaLoai: 'sos', chaId: L.id, assigneeUserId: s.userId });
    assert(tep() === 403 && ma(() => gv.giaoViecOwnerAccess('sos', L.id).requireView(P.admin)) === 200, `SOS: tệp ${tep()}`);
    khongLo('SOS Đang theo dõi', doc(() => tuyen.voiTuyen(s, gv.viecTheoDoi(s))), []);
    khongLo('SOS mở theo khoá', doc(() => mv.moViecTheoKhoa(s, `sos_cha:${L.id}`)), []);
    doc(() => sc.themTheoDoiCha(P.admin, L.id, { userIds: [s.userId] }));
    assert(tep() === 200 && doc(() => tuyen.dungTuyen(s, kS)).cha.ketQua?.noiDung === 'BIMAT', 'SOS: nhận việc con rồi thêm tay: vẫn bị che');
  }));

  /* ---- Rà PTA #3225: xoá / Hoàn tác việc con không làm việc chính tự xong (N284) ---- */
  const chuongXong = (id: number) => get(`SELECT COUNT(*) n FROM notifications WHERE dedup_key LIKE 'gv:van_hanh:' || CAST(? AS INTEGER) || ':xong:%'`, id).n as number;
  check('xoá / Hoàn tác "+ Việc con": việc tay giữ nguyên trạng thái — (a) đã tự Mở lại, (b) việc con xong từ trước, (c) xoá việc con mở cuối rồi Khôi phục', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId }), c1 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    dat(B, c1, 'done');
    assert(chuongXong(cha) > 0, 'dựng: lần tự xong đầu phải có chuông');
    dat(A, cha, 'doing');
    const n0 = chuongXong(cha);   // N298 ④: mở lại đã gỡ tin chưa đọc
    doc(() => mg.xoaViec(QL, tao(QL, { parentTaskId: cha, assigneeUserId: B.userId })));
    assert(tt(cha) === 'doing' && chuongXong(cha) === n0, `(a) ${tt(cha)} · chuông +${chuongXong(cha) - n0}`);
    const cha2 = tao(QL, { assigneeUserId: A.userId }), c2 = tao(QL, { parentTaskId: cha2, assigneeUserId: B.userId });
    sua(`UPDATE tasks SET progress = 'done' WHERE id = ?`, c2);   // dữ liệu cũ: việc con xong trước khi có luật tự xong
    doc(() => mg.xoaViec(QL, tao(QL, { parentTaskId: cha2, assigneeUserId: B.userId })));
    assert(tt(cha2) === 'not_started' && !chuongXong(cha2), `(b) ${tt(cha2)}`);
    const cha3 = tao(QL, { assigneeUserId: A.userId }), c3 = tao(QL, { parentTaskId: cha3, assigneeUserId: B.userId }), c4 = tao(QL, { parentTaskId: cha3, assigneeUserId: B.userId });
    dat(B, c3, 'done');
    const rac = doc(() => mg.xoaViec(QL, c4)).thungRacId;
    assert(tt(cha3) === 'not_started', `(c) xoá: ${tt(cha3)}`);
    doc(() => rr.khoiPhucRac(QL, rac));
    assert(tt(cha3) === 'not_started' && tt(c4) === 'not_started', `(c) khôi phục: ${tt(cha3)} · ${tt(c4)}`);
    dat(B, c4, 'done');
    assert(tt(cha3) === 'done', 'việc con cuối xong thật mà không tự xong');
  }));
  check('xoá / Hoàn tác "+ Việc con" ở việc chính có tuyến: người dùng đã tự Mở lại thì giữ mở, không chuông; việc con khác vừa xong vẫn tự xong', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId }), c1 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    sua(`UPDATE tasks SET tuyen_loai = 'hv_moi', tuyen_khoa = 99999999 WHERE id = ?`, cha);
    dat(B, c1, 'done');
    assert(tt(cha) === 'done', 'dựng: tự xong theo việc con cuối');
    dat(QL, cha, 'doing');
    const n0 = chuongXong(cha);
    doc(() => mg.xoaViec(QL, tao(QL, { parentTaskId: cha, assigneeUserId: B.userId })));
    assert(tt(cha) === 'doing' && chuongXong(cha) === n0, `${tt(cha)} · chuông +${chuongXong(cha) - n0}`);
    const c2 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    dat(B, c2, 'done');
    assert(tt(cha) === 'done', 'việc con vừa xong thật mà không tự xong');
    /* PTA 20/12: xoá việc con mở cuối không phải "vừa xong" — việc chính có tuyến giữ nguyên, cả khi Khôi phục. */
    const cha2 = tao(QL, { assigneeUserId: A.userId }), x1 = tao(QL, { parentTaskId: cha2, assigneeUserId: B.userId }), x2 = tao(QL, { parentTaskId: cha2, assigneeUserId: B.userId });
    sua(`UPDATE tasks SET tuyen_loai = 'hv_moi', tuyen_khoa = 99999998 WHERE id = ?`, cha2);
    dat(B, x1, 'done');
    const t0 = tt(cha2), rac = doc(() => mg.xoaViec(QL, x2)).thungRacId;
    assert(t0 !== 'done' && tt(cha2) === t0 && !chuongXong(cha2), `xoá việc con mở cuối: ${t0} → ${tt(cha2)}`);
    doc(() => rr.khoiPhucRac(QL, rac));
    assert(tt(cha2) === t0 && tt(x2) === 'not_started', `khôi phục: ${tt(cha2)} · ${tt(x2)}`);
    dat(B, x2, 'done');
    assert(tt(cha2) === 'done', 'khôi phục rồi xong thật mà không tự xong');
  }));

  /* ---- Rà PTA #3225: việc con hiện trong Tuyến thì bấm mở được (N152) ---- */
  check('người có bước trong tuyến mở việc con của người khác: dưới Xử lý vi phạm đã khép, dưới Bàn giao; chỉ đọc; người ngoài tuyến 403', thu(() => {
    const m = all(`SELECT m.id, m.student_id sid, b.id bp FROM discipline_measures m JOIN viec_bao_ph b ON b.measure_id = m.id WHERE m.status IN ('done', 'da_duyet')
        AND m.id = (SELECT MAX(id) FROM discipline_measures WHERE student_id = m.student_id AND status != 'nhap') ORDER BY m.id`).find((r) => !doc(() => gv.xemGiaoViec(P.admin, 'xu_ly', r.sid)).mo);
    const bg = all(`SELECT DISTINCT l.lop_nguon_id id, t.tuyen_khoa k FROM lenh_chuyen_lop l JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = l.id ORDER BY 2 DESC`)
      .find((r) => ma(() => { if (!tuyen.dungTuyen(P.admin, { loai: 'chuyen_lop_lo', khoa: String(r.k) }).buoc.some((b: any) => b.viec?.loai === 'ban_giao' && b.viec.id === r.id)) throw new Error(); }) === 200);
    assert(m && bg, `dựng: ${JSON.stringify([m, bg])}`);
    const mo = (o: string, chaLoai: string, chaId: number, k: any, cho: (u: any) => void, loc: (p: any) => boolean) => {
      const id = tao(P.admin, { chaLoai, chaId, assigneeUserId: B.userId });
      const u = nguoiHt.find((p: any) => p.userId !== B.userId && loc(p) && ma(() => tuyen.dungTuyen(p, k)) === 404 && ma(() => mg.mgmtTaskDetail(p, id)) === 403) as any;
      assert(u, `dựng ${o}: không có người ngoài tuyến`);
      cho(u);
      assert(doc(() => tuyen.dungTuyen(u, k)).buoc.some((b: any) => b.viec?.loai === 'mgmt' && b.viec.id === id), `${o}: việc con không hiện trong tuyến`);
      assert(ma(() => mg.mgmtTaskDetail(u, id)) === 200, `${o}: hàng hiện mà bấm bị ${ma(() => mg.mgmtTaskDetail(u, id))}`);
      assert(ma(() => mg.updateMgmtTask(u, id, { progress: 'done' })) === 403, `${o}: người chỉ xem ghi được`);
      const la = nguoiHt.find((p: any) => p.userId !== u.userId && p.userId !== B.userId && ma(() => tuyen.dungTuyen(p, k)) === 404) as any;
      assert(la && ma(() => mg.mgmtTaskDetail(la, id)) === 403, `${o}: người ngoài tuyến mở được`);
      return { id, u };
    };
    const kV = { loai: 'vi_pham', khoa: String(m.id) };
    mo('Xử lý vi phạm đã khép', 'xu_ly', m.sid, kV, (u) => sua('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?', u.userId, m.bp), (p) => p.roleKeys.includes('consultant'));
    mo('Bàn giao', 'ban_giao', bg.id, { loai: 'chuyen_lop_lo', khoa: String(bg.k) }, (u) => sua(`UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = (SELECT b.id FROM viec_bao_ph b JOIN lenh_chuyen_lop l ON l.id = b.lenh_chuyen_id
      WHERE l.lop_nguon_id = ? ORDER BY b.id LIMIT 1)`, u.userId, bg.id), (p) => p.roleKeys.includes('consultant'));
    /* Đường mới mở này cũng không lộ mức cho người chỉ nhận MỘT việc con khác của tuyến. */
    const [gvN] = ngoaiTuyen(kV), cam = doc(() => tuyen.dungTuyen(P.admin, kV));
    const c1 = tao(P.admin, { chaLoai: 'xu_ly', chaId: m.sid, assigneeUserId: B.userId });
    tao(P.admin, { chaLoai: 'da_thuc_hien', chaId: m.id, assigneeUserId: gvN.userId });
    khongLo('việc con của người khác', doc(() => mg.mgmtTaskDetail(gvN, c1)), [cam.tieuDe.split(' · ')[1], ...cam.buoc.map((b: any) => b.chiTiet)]);
  }));

  /* ---- N291 ⑥: Chuyển lớp ---- */
  check('N291 ⑥: việc chính Chuyển lớp Hoàn thành được khi bước con còn mở, và vẫn thêm việc con', thu(() => {
    const v = get(`SELECT t.id, t.tuyen_khoa k FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.progress NOT IN ('done', 'stopped') ORDER BY t.id LIMIT 1`);
    assert(v, 'dựng: không có việc chính Chuyển lớp đang mở');
    xoaNho();
    const ct = mg.mgmtTaskDetail(P.admin, v.id);
    assert(ct.canProgress !== false && ma(() => mg.updateMgmtTask(P.admin, v.id, { progress: 'done' })) === 200 && tt(v.id) === 'done', `không Hoàn thành được: ${tt(v.id)}`);
    assert(ma(() => mg.createMgmtTask(P.admin, { title: 'con CL', due: HAN, parentTaskId: v.id })) === 200 && tt(v.id) === 'done', 'thêm việc con');
  }));

  /* ---- N295 ㉑ ⑳ ㉒ (chủ SP 20/12) ---- */
  const tx: any = await import('../worklist/tuXong.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const bp$: any = await import('../yThuc/baoPhTvv.ts');
  const tc$: any = await import('../worklist/tuyenChinh.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const tin = (uid: number, dau: string) => all(`SELECT title, body, dedup_key k FROM notifications WHERE user_id = ? AND dedup_key GLOB ? ORDER BY id`, uid, `${dau}*`);
  /** Chạy như một request của `p`: trả kết quả + việc chính `wrap` sẽ gắn vào header. */
  const bam = (p: any, fn: () => void) => { xoaNho(); return chayTrongRequest('POST', () => { datNguoiLam(p.userId); fn(); return layTuXong().map(({ nk: _, ...v }: any) => v); }); };
  /** Như `bam`, trả id nhật ký các lần tự xong (web giữ ở thông báo Hoàn tác). */
  const bamNk = (p: any, fn: () => void): number[] => { xoaNho(); return chayTrongRequest('POST', () => { datNguoiLam(p.userId); fn(); return layTuXong().map((v: any) => v.nk); }); };
  /** Nút Hoàn tác trên thông báo của `p`, kèm header `x-hoan-tac`. */
  const hoanTac = (p: any, nk: unknown, fn: () => void) => { xoaNho(); chayTrongRequest('POST', () => { datNguoiLam(p.userId); fn(); tx.hoanTacTuXong(); /* trong `thu` không có COMMIT → gọi tay */ }, undefined, docHoanTac(String(nk))); xoaNho(); };
  const deMo = (p: any, ...viec: any[]) => ma(() => tx.deMoViecChinh(p, { viec }));
  const veXong = (p: any, ...viec: any[]) => ma(() => tx.hoanTacDeMo(p, { viec }));

  /* ---- PR-87 · N298 ③ ④ (chủ SP 20/12) ---- */
  check('N298 ③: việc con giao tay cuối xong → Head theo dõi cả hai chỉ MỘT tin (của việc chính); người chỉ theo dõi việc con vẫn có tin việc con', thu(() => {
    const X = nguoiHt.find((p: any) => ![A.userId, B.userId, QL.userId].includes(p.userId) && p.roleKeys.includes('head_center')) ?? P.admin;
    const cha = tao(QL, { title: 'N298 chính', assigneeUserId: A.userId }), con = tao(QL, { title: 'N298 con', parentTaskId: cha, assigneeUserId: B.userId });
    for (const id of [cha, con]) sua(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('van_hanh', ?, ?, 'tay', ?)`, id, QL.userId, new Date().toISOString());
    sua(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('van_hanh', ?, ?, 'tay', ?)`, con, X.userId, new Date().toISOString());
    const n0 = get('SELECT MAX(id) n FROM notifications').n ?? 0;
    dat(B, con, 'done');
    const moi = all('SELECT user_id u, title, dedup_key k FROM notifications WHERE id > ?', n0), cua = (u: number) => moi.filter((r) => r.u === u);
    assert(tt(cha) === 'done' && cua(QL.userId).length === 1 && cua(QL.userId)[0].k.startsWith(`gv:van_hanh:${cha}:xong:`), JSON.stringify(moi));
    assert(cua(A.userId).length === 1 && cua(X.userId).length === 1 && cua(X.userId)[0].k.startsWith(`gv:van_hanh:${con}:xong:`), JSON.stringify(moi));
  }));
  check('N298 ④: Hoàn tác "Để mở" → việc chính tự xong như trước (không dòng lịch sử thừa), tin về chữ cũ; người khác / đã có người đụng / việc con đã mở lại thì không', thu(() => {
    const dong = (id: number) => JSON.stringify(get('SELECT progress, due_date, completed_at, stop_reason, review_on, help_user_id, help_name FROM tasks WHERE id = ?', id));
    const dung = () => { const cha = tao(QL, { title: 'N298 để mở', assigneeUserId: A.userId }), con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }); return { cha, con, v: { loai: 'van_hanh', id: cha } }; };
    const a = dung();
    sua(`UPDATE tasks SET progress = 'paused', stop_reason = 'chờ PH', review_on = '2099-01-02' WHERE id = ?`, a.cha);
    dat(B, a.con, 'done');
    const xong = dong(a.cha), ls = lichSu(a.cha).join(), t0 = tin(A.userId, `gv:van_hanh:${a.cha}:xong`);
    assert(veXong(B, a.v) !== 200 && deMo(B, a.v) === 200 && tt(a.cha) === 'paused', 'dựng');
    assert(veXong(A, a.v) === 403 && veXong(B, a.v) === 200, 'không hoàn tác được');
    assert(dong(a.cha) === xong && lichSu(a.cha).join() === ls && JSON.stringify(tin(A.userId, `gv:van_hanh:${a.cha}:xong`)) === JSON.stringify(t0), `${dong(a.cha)} ≠ ${xong} · ${lichSu(a.cha)}`);
    assert(veXong(B, a.v) === 409, 'bấm lần hai');
    assert(deMo(B, a.v) === 200 && tt(a.cha) === 'paused' && JSON.parse(dong(a.cha)).stop_reason === 'chờ PH', 'Để mở lại');
    dat(A, a.cha, 'doing');
    assert(veXong(B, a.v) === 409 && tt(a.cha) === 'doing', 'đè trạng thái người khác đặt');
    const b = dung(); dat(B, b.con, 'done'); deMo(B, b.v); dat(B, b.con, 'doing');
    assert(veXong(B, b.v) === 409 && tt(b.cha) === 'not_started', 'còn việc con mở mà đóng việc chính');
    for (const xau of [undefined, [], [{ loai: 'x', id: 1 }], [{ loai: 'van_hanh', id: 'a' }]]) assert(ma(() => tx.hoanTacDeMo(B, { viec: xau })) === 400, `nhận ${JSON.stringify(xau)}`);
  }));
  check('N298 ④: mở lại việc chính gỡ tin Xong CHƯA đọc, đã đọc giữ, Hoàn tác "Mở lại" báo lại đúng người mất tin; thêm việc con mới gỡ tin tự xong chưa đọc', thu(() => {
    const dung = () => { const cha = tao(QL, { title: 'N298 mở lại', assigneeUserId: A.userId }), con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
      sua(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('van_hanh', ?, ?, 'tay', ?)`, cha, QL.userId, new Date().toISOString()); dat(B, con, 'done'); return cha; };
    const cua = (u: number, cha: number) => tin(u, `gv:van_hanh:${cha}:xong`).length;
    const daDoc = (u: number, cha: number) => sua('UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB ?', new Date().toISOString(), u, `gv:van_hanh:${cha}:xong*`);
    const a = dung(); daDoc(QL.userId, a);
    assert(cua(A.userId, a) === 1 && cua(QL.userId, a) === 1, 'dựng');
    dat(P.admin, a, 'doing');
    assert(!cua(A.userId, a) && cua(QL.userId, a) === 1, `mở lại: ${cua(A.userId, a)} ${cua(QL.userId, a)}`);
    xoaNho(); mg.updateMgmtTask(P.admin, a, { progress: 'done', nhanh: true });
    assert(cua(A.userId, a) === 1 && cua(QL.userId, a) === 1 && tin(A.userId, `gv:van_hanh:${a}:xong`)[0].title === 'Xong · N298 mở lại', `Hoàn tác mở lại: ${JSON.stringify(tin(A.userId, `gv:van_hanh:${a}:xong`))}`);
    const b = dung(); daDoc(QL.userId, b);
    tao(QL, { parentTaskId: b, assigneeUserId: B.userId });
    assert(tt(b) === 'done' && !cua(A.userId, b) && cua(QL.userId, b) === 1, `thêm việc con: ${cua(A.userId, b)} ${cua(QL.userId, b)}`);
    /* Việc chính người bấm Hoàn thành: thêm việc con không mở việc chính → tin "A đã xong" vẫn đúng, giữ. */
    const c = tao(QL, { assigneeUserId: A.userId }); dat(A, c, 'done');
    const n = cua(QL.userId, c); tao(QL, { parentTaskId: c, assigneeUserId: B.userId });
    assert(cua(QL.userId, c) === n, 'gỡ tin Hoàn thành tay');
  }));

  check('N295 ㉑ việc tay: tự xong → người phụ trách việc chính MỘT tin, người bấm không tin và có hộp (chỉ tên); còn việc con mở thì không hộp', thu(() => {
    const cha = tao(QL, { title: 'N295 chính', assigneeUserId: A.userId });
    const c1 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }), c2 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    assert(!bam(B, () => mg.updateMgmtTask(B, c1, { progress: 'done' })).length, 'còn việc con mở mà có hộp');
    const n0 = get('SELECT MAX(id) n FROM notifications').n ?? 0;
    const hop = bam(B, () => mg.updateMgmtTask(B, c2, { progress: 'done' }));
    assert(JSON.stringify(hop) === JSON.stringify([{ loai: 'van_hanh', id: cha, ten: 'N295 chính' }]), JSON.stringify(hop));
    const moi = all('SELECT user_id u, title, dedup_key k FROM notifications WHERE id > ?', n0);
    assert(moi.filter((r) => r.u === A.userId).length === 1 && moi.find((r) => r.u === A.userId).k.startsWith(`gv:van_hanh:${cha}:xong:`), JSON.stringify(moi));
    assert(!moi.some((r) => r.u === B.userId), 'người bấm nhận tin của chính mình');
    /* Người phụ trách việc chính tự xong việc con cuối: không tự báo mình, vẫn có hộp. */
    const cha2 = tao(QL, { assigneeUserId: A.userId }), x = tao(QL, { parentTaskId: cha2, assigneeUserId: A.userId });
    assert(bam(A, () => mg.updateMgmtTask(A, x, { progress: 'done' })).length === 1 && !tin(A.userId, `gv:van_hanh:${cha2}:xong`).length, 'tự báo mình');
  }));

  check('N295 ㉑ "Để mở": chỉ người vừa xong việc con cuối, đúng lần đó; việc chính mở lại + nhật ký, tin đổi chữ không gửi thêm; không thêm quyền; mở lại việc con thì gỡ tin', thu(() => {
    const cha = tao(QL, { title: 'N295 để mở', assigneeUserId: A.userId });
    const c1 = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    const v = { loai: 'van_hanh', id: cha };
    assert(deMo(B, v) === 403, 'chưa tự xong mà gọi được');
    dat(B, c1, 'done');
    assert(tt(cha) === 'done' && deMo(A, v) === 403 && deMo(QL, v) === 403 && tt(cha) === 'done', 'người khác để mở được');
    for (const xau of [undefined, [], [{ loai: 'x', id: cha }], [{ loai: 'van_hanh', id: 'a' }], [{ loai: 'constructor', id: cha }], 'x']) assert(ma(() => tx.deMoViecChinh(B, { viec: xau })) === 400, `nhận ${JSON.stringify(xau)}`);
    const n0 = get('SELECT COUNT(*) n FROM notifications').n;
    xoaNho();
    assert(JSON.stringify(tx.deMoViecChinh(B, { viec: [v] })) === '{"ok":true}', 'trả nội dung việc chính');
    const sau = tin(A.userId, `gv:van_hanh:${cha}:xong`);
    assert(tt(cha) === 'not_started' && lichSu(cha).at(-1) === 'done>not_started:', lichSu(cha).join());
    assert(sau.length === 1 && sau[0].title === 'Mọi việc con đã xong · N295 để mở' && sau[0].body === null && get('SELECT COUNT(*) n FROM notifications').n === n0, JSON.stringify(sau));
    const nhan = d.truongTin({ kind: 'task', title: sau[0].title });
    assert(nhan.loai === 'Mọi việc con đã xong' && nhan.muc === '' && nhan.ai === null && nhan.viec === 'N295 để mở', `chuông đọc thành đã xong: ${JSON.stringify(nhan)}`);
    assert(deMo(B, v) === 409, 'bấm lần hai');
    assert(ma(() => mg.updateMgmtTask(B, cha, { progress: 'done' })) === 403, 'được thêm quyền trên việc chính');
    dat(B, c1, 'doing');
    assert(!tin(A.userId, `gv:van_hanh:${cha}:xong`).length, 'mở lại việc con mà tin còn');
    /* Tự xong lần hai, người phụ trách đã bỏ xong rồi bấm Hoàn thành tay → lần tự xong không còn đứng. */
    dat(B, c1, 'done'); dat(A, cha, 'doing'); dat(A, cha, 'done');
    assert(deMo(B, v) === 409 && tt(cha) === 'done', 'đè lên lần Hoàn thành tay');
    /* Nhiều việc một hộp: một việc có người khác đụng → việc còn lại vẫn mở. */
    const ba = tao(QL, { assigneeUserId: A.userId }), conBa = tao(QL, { parentTaskId: ba, assigneeUserId: B.userId });
    dat(B, conBa, 'done'); xoaNho();
    assert(JSON.stringify(tx.deMoViecChinh(B, { viec: [v, { loai: 'van_hanh', id: ba }] })) === JSON.stringify({ ok: true, vuong: [v] }) && tt(ba) === 'not_started' && tt(cha) === 'done', `nhóm: ${tt(ba)} ${tt(cha)}`);
    /* "Mở lại" việc con về sau (không mã của thông báo): việc chính giữ xong (N284), tin gỡ. */
    const cha2 = tao(QL, { assigneeUserId: A.userId }), x = tao(QL, { parentTaskId: cha2, assigneeUserId: B.userId });
    dat(B, x, 'done');
    xoaNho(); mg.updateMgmtTask(B, x, { progress: 'not_started', nhanh: true });
    assert(tt(cha2) === 'done' && !tin(A.userId, `gv:van_hanh:${cha2}:xong`).length, `${tt(cha2)}`);
  }));

  check('N295 ㉑ "Để mở" trả việc chính về đúng trước khi tự xong: Tạm ngưng đủ lý do + ngày xem lại + người hỗ trợ, Đang làm, Chưa làm; giữ hạn, vẫn tính là người tự mở lại', thu(() => {
    const dong = (id: number) => JSON.stringify(get('SELECT progress, due_date, completed_at, stop_reason, review_on, help_user_id, help_name FROM tasks WHERE id = ?', id));
    const loi: string[] = [];
    for (const cu of ['paused', 'doing', 'not_started']) {
      const cha = tao(QL, { title: `N295 ${cu}`, assigneeUserId: A.userId }), con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
      if (cu === 'paused') sua(`UPDATE tasks SET progress = 'paused', stop_reason = 'chờ PH', review_on = '2099-01-02', help_user_id = ?, help_name = 'hỗ trợ' WHERE id = ?`, A.userId, cha);
      else if (cu === 'doing') dat(A, cha, 'doing');
      const truoc = dong(cha), n0 = lichSu(cha).length;
      dat(B, con, 'done');
      assert(tt(cha) === 'done' && dong(cha) !== truoc, `dựng ${cu}: ${tt(cha)}`);
      assert(deMo(B, { loai: 'van_hanh', id: cha }) === 200, `${cu}: không để mở được`);
      if (dong(cha) !== truoc) loi.push(`${dong(cha)} ≠ ${truoc}`);
      const ls = lichSu(cha).slice(n0);
      if (ls.join() !== `${cu}>done:tu_xong,done>${cu}:`) loi.push(ls.join());
      const h = get(`SELECT actor_user_id u FROM task_history WHERE task_id = ? AND field = 'progress' ORDER BY id DESC LIMIT 1`, cha);
      if (h.u !== B.userId) loi.push(`người mở lại ${h.u}`);
      /* Không có việc con nào vừa xong → giữ mở, cả khi chạy lại phần tự xong. */
      xoaNho(); tc$.dongBoViecChinh({ task: [con], boi: B.userId, dungLai: true });
      if (tt(cha) !== cu) loi.push(`${cu}: tự xong lại → ${tt(cha)}`);
    }
    assert(!loi.length, loi.join(' | '));
  }));

  check('N295 ㉑ Hoàn tác ngay trên thông báo: việc con + việc chính về đúng trước (tiến độ, hạn, lý do ngưng), gỡ tin, có nhật ký, không thành "tự mở lại"; nhiều việc chính trả hết', thu(() => {
    const dung = (o: any = {}) => { const cha = tao(QL, { title: 'N295 hoàn tác', assigneeUserId: A.userId, dueDate: '2099-01-05', ...o }); return { cha, con: tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }) }; };
    const dong = (id: number) => JSON.stringify(get('SELECT progress, due_date, completed_at, stop_reason, review_on, help_user_id, help_name FROM tasks WHERE id = ?', id));
    const ve = (con: number) => () => mg.updateMgmtTask(B, con, { progress: 'not_started', nhanh: true });
    const x = dung(); dat(A, x.cha, 'doing');
    const truoc = dong(x.cha), ls = lichSu(x.cha).join();
    const nk = bamNk(B, () => mg.updateMgmtTask(B, x.con, { progress: 'done' }));
    assert(nk.length === 1 && tt(x.cha) === 'done' && tin(A.userId, `gv:van_hanh:${x.cha}:xong`).length === 1, `dựng ${nk} ${tt(x.cha)}`);
    sua(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB ?`, new Date().toISOString(), A.userId, `gv:van_hanh:${x.cha}:xong*`);
    hoanTac(B, nk, ve(x.con));
    assert(dong(x.cha) === truoc && lichSu(x.cha).join() === ls && tt(x.con) === 'not_started', `${dong(x.cha)} ≠ ${truoc}`);
    assert(!tin(A.userId, `gv:van_hanh:${x.cha}:xong`).length, 'tin còn');
    assert(get(`SELECT actor_user_id u FROM audit_logs WHERE entity_type = 'task' AND action = 'mgmt_task.hoan_tac_tu_xong' AND entity_id = ?`, x.cha)?.u === B.userId, 'thiếu nhật ký');
    /* Lần xong sau vẫn tự xong, có hộp; mã cũ không dùng lại được cho lần mới. */
    const nk2 = bamNk(B, () => mg.updateMgmtTask(B, x.con, { progress: 'done' }));
    assert(tt(x.cha) === 'done' && nk2.length === 1, 'lần sau không tự xong');
    hoanTac(B, nk, ve(x.con));
    assert(tt(x.cha) === 'done', 'mã cũ mở được lần tự xong mới');
    /* Đang Tạm ngưng: lý do, ngày xem lại, người hỗ trợ về đủ. */
    const n = dung();
    sua(`UPDATE tasks SET progress = 'paused', stop_reason = 'chờ', review_on = '2099-01-02', help_user_id = ?, help_name = 'hỗ trợ' WHERE id = ?`, A.userId, n.cha);
    const ngung = dong(n.cha), nk3 = bamNk(B, () => mg.updateMgmtTask(B, n.con, { progress: 'done' }));
    assert(tt(n.cha) === 'done', 'dựng ngưng'); hoanTac(B, nk3, ve(n.con));
    assert(dong(n.cha) === ngung, `${dong(n.cha)} ≠ ${ngung}`);
    /* Một lần bấm nhiều việc chính. */
    const y = dung(), z = dung();
    const nk4 = bamNk(B, () => { mg.updateMgmtTask(B, y.con, { progress: 'done' }); mg.updateMgmtTask(B, z.con, { progress: 'done' }); });
    assert(nk4.length === 2 && tt(y.cha) === 'done' && tt(z.cha) === 'done', 'dựng hai việc');
    hoanTac(B, nk4, () => { ve(y.con)(); ve(z.con)(); });
    assert(tt(y.cha) === 'not_started' && tt(z.cha) === 'not_started', `${tt(y.cha)} ${tt(z.cha)}`);
  }));

  check('N295 ㉑ Hoàn tác KHÔNG đụng việc chính: đã xong từ trước, người khác Hoàn thành / đổi trạng thái sau đó, mã người khác / mã giả, Hoàn tác việc con khác', thu(() => {
    const ve = (con: number, p = B) => () => mg.updateMgmtTask(p, con, { progress: 'not_started', nhanh: true });
    const dung = () => { const cha = tao(QL, { assigneeUserId: A.userId }), con = tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }); return { cha, con, nk: () => bamNk(B, () => mg.updateMgmtTask(B, con, { progress: 'done' })) }; };
    const a = dung(); dat(A, a.cha, 'done');
    const nkA = a.nk(); hoanTac(B, nkA.length ? nkA : 1, ve(a.con));
    assert(!nkA.length && tt(a.cha) === 'done', 'xong từ trước mà bị mở');
    const b = dung(), nkB = b.nk(); dat(A, b.cha, 'doing'); dat(A, b.cha, 'done');
    hoanTac(B, nkB, ve(b.con));
    assert(tt(b.cha) === 'done' && lichSu(b.cha).at(-1)!.startsWith('doing>done'), 'đè lần Hoàn thành tay');
    const c = dung(), nkC = c.nk(); dat(A, c.cha, 'doing');
    const sau = tt(c.cha); hoanTac(B, nkC, ve(c.con));
    assert(tt(c.cha) === sau, `đè trạng thái người khác đặt: ${sau} → ${tt(c.cha)}`);
    const e = dung(), nkE = e.nk();
    hoanTac(QL, nkE, ve(e.con, QL));
    assert(tt(e.cha) === 'done' && tt(e.con) === 'not_started', 'mã của người khác có tác dụng');
    const f = dung(); f.nk();
    for (const gia of ['x', '', '1;2', '-1', '999999999999', `${get('SELECT MIN(id) n FROM audit_logs').n}`]) { hoanTac(B, gia, ve(f.con)); assert(tt(f.cha) === 'done', `mã giả ${gia}`); dat(B, f.con, 'done'); }
    /* Mã đúng nhưng việc con của việc chính không mở lại. */
    const g = dung(), nkG = g.nk(), khac = dung(); khac.nk();
    hoanTac(B, nkG, ve(khac.con));
    assert(tt(g.cha) === 'done' && tt(khac.cha) === 'done', 'Hoàn tác việc con khác kéo việc chính');
  }));

  check('N295 ㉑ SOS: bước con cuối xong → một tin cho GVCN, hộp cho người bấm; để mở đúng người; mở lại bước con gỡ tin; máy đóng thì chỉ tin · ⑳ mở lại thì việc chính về danh sách GVCN', thu(() => {
    const luot = all(`SELECT DISTINCT x.attempt_id id FROM sos_coordination_actions x WHERE x.status = 'pending' AND x.kind = 'gvcn_meeting' ORDER BY 1 DESC`).map((r) => r.id)
      .find((id) => { const c = sc.chaCuaLuot([id]).get(id); return c?.trangThai === 'mo' && c.phuTrach && dat0(id); });
    function dat0(id: number) { return get(`SELECT COUNT(*) n FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?`, id).n === 0; }
    assert(luot, 'dựng: không có lượt SOS mở');
    const c0 = sc.chaCuaLuot([luot]).get(luot), gvcn = loadPrincipal(c0.phuTrach.id), nguoi = B.userId === gvcn.userId ? A : B;
    const cuoi = get(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'gvcn_meeting' AND status = 'pending'`, luot).id;
    const dongHet = () => {
      sua(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, luot);
      sua(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, luot);
      sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE attempt_id = ? AND status = 'pending' AND id != ?`, TODAY, luot, cuoi);
    };
    dongHet();
    sua(`UPDATE sos_cases SET status = 'done' WHERE attempt_id = ? AND status != 'done'`, luot);   // Đợt 42a (N479): còn Case thì tuyến chưa đóng, không hỏi "Để mở" (`prDot42a1` 42a1-1c)
    const trangThai = () => sc.chaCuaLuot([luot]).get(luot).trangThai;
    assert(trangThai() === 'mo', `dựng: ${trangThai()}`);
    const xong = (p: any) => bam(p, () => { const xet = sc.xetTuXongSos(p.userId); sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`, TODAY, cuoi); xet(); });
    const moCon = () => { sua(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, cuoi); sc.goTinTuXongSos({ phoiHop: [cuoi] }); };
    /* Hoàn tác ngay trên thông báo: việc chính SOS về mở như trước, không phải "tự mở lại", tin gỡ; lần sau lại tự xong. */
    const nkS = bamNk(nguoi, () => { const xet = sc.xetTuXongSos(nguoi.userId); sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`, TODAY, cuoi); xet(); });
    const hanS = sc.chaCuaLuot([luot]).get(luot).han, lanS = () => all(`SELECT truong FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? ORDER BY id`, luot).map((r) => r.truong).join();
    const moBuoc = (nk: unknown) => { hoanTac(nguoi, nk, () => { sua(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, cuoi); }); };
    assert(nkS.length === 1 && trangThai() === 'tu_xong' && tin(gvcn.userId, `gv:sos:${luot}:xong:`).length === 1, `dựng hoàn tác SOS ${nkS} ${trangThai()}`);
    moBuoc(nkS);
    assert(trangThai() === 'mo' && !lanS().endsWith('mo_lai') && !lanS().endsWith('tu_xong_con') && sc.chaCuaLuot([luot]).get(luot).han === hanS, `${trangThai()} ${lanS()}`);
    assert(!tin(gvcn.userId, `gv:sos:${luot}:xong:`).length && get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'sos_cha.hoan_tac_tu_xong' AND entity_id = ?`, luot).n === 1, 'SOS tin / nhật ký');
    const hop = xong(nguoi), dau = `gv:sos:${luot}:xong:`, v = { loai: 'sos', id: luot };
    assert(trangThai() === 'tu_xong' && JSON.stringify(hop) === JSON.stringify([{ loai: 'sos', id: luot, ten: c0.ten }]), `${trangThai()} ${JSON.stringify(hop)}`);
    assert(tin(gvcn.userId, dau).length === 1 && !tin(nguoi.userId, dau).length, `tin GVCN ${tin(gvcn.userId, dau).length}`);
    assert(deMo(gvcn, v) === 403, 'GVCN không phải người xong bước cuối');
    assert(deMo(nguoi, v) === 200 && trangThai() === 'mo' && tin(gvcn.userId, dau)[0].title === `Mọi việc con đã xong · ${c0.ten}`, trangThai());
    /* N298 ④: Hoàn tác "Để mở" → tự xong như trước, tin về chữ cũ; chỉ người vừa bấm; rồi Để mở lại được. */
    assert(veXong(gvcn, v) === 403 && veXong(nguoi, v) === 200 && trangThai() === 'tu_xong' && tin(gvcn.userId, dau).length === 1 && tin(gvcn.userId, dau)[0].title === `Xong · ${c0.ten}`, `Hoàn tác Để mở: ${trangThai()}`);
    assert(veXong(nguoi, v) !== 200 && deMo(nguoi, v) === 200 && trangThai() === 'mo', `Để mở lần hai: ${trangThai()}`);
    /* ⑳: không còn bước con mở, GVCN vẫn thấy việc chính ở Công việc, một dòng. */
    const dong = () => { xoaNho(); const w = myWork(gvcn); return (w.items ?? w.rows ?? w.viec ?? []).filter((r: any) => r.kind === 'sos_cha' && (r.attemptId ?? r.refId ?? r.id) === luot || String(r.key ?? '').includes(`sos_cha:${luot}`)); };
    const ds = dong();
    assert(ds.length === 1, `⑳ ${ds.length} dòng · khoá ${Object.keys(myWork(gvcn))}`);
    moCon();
    assert(!tin(gvcn.userId, dau).length, 'mở lại bước con mà tin còn');
    /* Việc con GIAO TAY của SOS là việc cuối: mở lại cũng gỡ tin (khoá ghép từ số, không phải `id.0`). */
    const tay = tao(QL, { assigneeUserId: nguoi.userId });
    sua(`UPDATE tasks SET cha_loai = 'sos', cha_id = ? WHERE id = ?`, luot, tay);
    sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`, TODAY, cuoi);
    assert(trangThai() === 'mo', `dựng việc con giao tay: ${trangThai()}`);
    for (const [loai, id] of [['sos', luot], ['van_hanh', tay]]) sua(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES (?, ?, ?, 'tay', ?)`, loai, id, QL.userId, new Date().toISOString());
    sua('DELETE FROM notifications WHERE user_id = ?', QL.userId);
    bam(nguoi, () => { const xet = sc.xetTuXongSos(nguoi.userId); mg.updateMgmtTask(nguoi, tay, { progress: 'done' }); xet(); });
    assert(trangThai() === 'tu_xong' && tin(gvcn.userId, dau).length === 1, `việc con giao tay: ${trangThai()} · ${tin(gvcn.userId, dau).length} tin`);
    assert(tin(QL.userId, '').length === 1 && tin(QL.userId, dau).length === 1, `N298 ③ Head theo dõi cả hai: ${JSON.stringify(tin(QL.userId, ''))}`);
    /* N298 ④: thêm việc con mới ở việc chính SOS → tin tự xong chưa đọc gỡ, việc chính giữ xong. */
    sua('SAVEPOINT n298'); doc(() => mg.createMgmtTask(QL, { title: 'N298 thêm', due: HAN, chaLoai: 'sos', chaId: luot, assigneeUserId: nguoi.userId }));
    assert(trangThai() === 'tu_xong' && !tin(gvcn.userId, dau).length, 'SOS: thêm việc con mà tin còn'); sua('ROLLBACK TO n298'); sua('RELEASE n298');
    dat(nguoi, tay, 'not_started');
    assert(trangThai() === 'tu_xong' && !tin(gvcn.userId, dau).length, 'mở lại việc con giao tay mà tin còn');
    /* Máy đóng (HV lưu trữ, đổi SOS): tin có, không hộp, không ai để mở được. */
    const truoc = get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'sos_cha.tu_xong' AND entity_id = ?`, luot).n;
    const may = bam(nguoi, () => { const xet = sc.xetTuXongSos(nguoi.userId); sua(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_doi', removed_at = ? WHERE id = ?`, new Date().toISOString(), cuoi); xet(); });
    if (trangThai() !== 'mo') assert(!may.length && get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'sos_cha.tu_xong' AND entity_id = ?`, luot).n === truoc, `máy đóng mà có hộp: ${JSON.stringify(may)}`);
  }));

  check('N295 ㉑ SOS tự xong chỉ gỡ tin của việc con lượt đó: việc tay ngoài lượt xong cùng lần, việc mới về cùng HV, tin gộp kể cả lượt khác → giữ', thu(() => {
    const bp = all(`SELECT b.id, b.student_id sid, x.id ph, x.attempt_id luot FROM viec_bao_ph b JOIN sos_coordination_actions x ON x.id = b.phoi_hop_id WHERE x.kind = 'talk_family' AND b.trang_thai = 'mo' ORDER BY b.id`)
      .find((r) => { const c = sc.chaCuaLuot([r.luot]).get(r.luot); return c?.trangThai === 'mo' && c.phuTrach && get(`SELECT 1 x FROM assessment_attempts WHERE student_id = ? AND id != ? AND COALESCE(kind, 'mock') = 'mock' AND status != 'cancelled'`, r.sid, r.luot); });
    assert(bp, 'dựng: không có lượt SOS còn Trao đổi với PH');
    const { luot, sid } = bp, gvcn = sc.chaCuaLuot([luot]).get(luot).phuTrach.id as number, nguoi = loadPrincipal((B.userId === gvcn ? A : B).userId), dau = `gv:sos:${luot}:xong:`;
    const trangThai = (id = luot) => sc.chaCuaLuot([id]).get(id).trangThai;
    const moLai = () => sua('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ?', luot);
    const tay = tao(QL, { assigneeUserId: nguoi.userId });
    sua(`UPDATE tasks SET cha_loai = 'sos', cha_id = ? WHERE id = ?`, luot, tay);
    sua(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, luot);
    sua(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, luot);
    sua(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE attempt_id = ? AND status = 'pending'`, TODAY, luot);
    assert(trangThai() === 'mo', `dựng: ${trangThai()}`);
    /* Cùng một lần lưu: việc con cuối của lượt + việc con của việc chính KHÁC (còn việc con mở) + việc mới giao GVCN + tin khác về cùng HV. */
    const cha2 = tao(QL, { assigneeUserId: gvcn }), khac = tao(QL, { parentTaskId: cha2, assigneeUserId: nguoi.userId }); tao(QL, { parentTaskId: cha2, assigneeUserId: nguoi.userId });
    let moi = 0;
    bam(nguoi, () => {
      const xet = sc.xetTuXongSos(nguoi.userId);
      mg.updateMgmtTask(nguoi, khac, { progress: 'done' });
      moi = mg.createMgmtTask(QL, { title: 'N295 việc mới', due: HAN, assigneeUserId: gvcn, studentIds: [sid] }).id;
      sua(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'giao_viec', 'Việc mới · cùng HV', 'student', ?, 'gv:bao_ph:99999999:giao:1', ?)`, gvcn, sid, new Date().toISOString());
      mg.updateMgmtTask(nguoi, tay, { progress: 'done' });
      xet();
    });
    const tinCon = tin(gvcn, `gv:van_hanh:${tay}:xong:`).length;
    assert(trangThai() === 'tu_xong' && tin(gvcn, dau).length === 1 && !tinCon, `${trangThai()} · Xong ${tin(gvcn, dau).length} · việc con ${tinCon}`);
    assert(tin(gvcn, `gv:van_hanh:${khac}:xong:`).length === 1, 'mất tin Xong của việc con thuộc việc chính khác');
    assert(tin(gvcn, `gv:van_hanh:${moi}:`).length === 1 && tin(gvcn, 'gv:bao_ph:99999999:giao:1').length === 1, 'mất tin Việc mới');
    /* Một lần Trao đổi với PH: chỉ lượt này → tin con thay bằng tin Xong; gồm nội dung lượt khác (bản chép thật có HV như vậy) → tin gộp giữ, dù nội dung lượt này đứng đầu. */
    const ghi = (ids: number[]) => { const xet = sc.xetTuXongSos(P.admin.userId); bp$.ghiKetQuaBaoPh(P.admin, { viecIds: ids, ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã trao đổi với PH' }, { traVe: false }); xet(); };
    const lai = () => { moLai(); sua(`UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ?`, bp.id); sua(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, bp.ph); sua('DELETE FROM notifications WHERE dedup_key GLOB ?', `${dau}*`); };
    lai();
    bam(P.admin, () => ghi([bp.id]));
    assert(trangThai() === 'tu_xong' && tin(gvcn, dau).length === 1 && !tin(gvcn, `gv:bao_ph:${bp.id}:ket_qua:`).length, `một lượt: ${trangThai()} · ${JSON.stringify(tin(gvcn, `gv:bao_ph:${bp.id}:`))}`);
    const a2 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND id != ? AND COALESCE(kind, 'mock') = 'mock' AND status != 'cancelled' ORDER BY id LIMIT 1`, sid, luot).id;
    const chep = (bang: string, id: number, doi: Record<string, unknown>) => {
      const r = { ...get(`SELECT * FROM ${bang} WHERE id = ?`, id), id: null, ...doi }, k = Object.keys(r);
      return Number(sua(`INSERT INTO ${bang} (${k}) VALUES (${k.map(() => '?')})`, ...k.map((x) => r[x])).lastInsertRowid);
    };
    lai();
    const ph2 = chep('sos_coordination_actions', bp.ph, { attempt_id: a2 }), b2 = chep('viec_bao_ph', bp.id, { phoi_hop_id: ph2 });
    assert(sc.giuChinhSos(ph2).rieng[0] === gvcn, 'dựng: lượt kia khác người phụ trách');
    bam(P.admin, () => ghi([bp.id, b2]));
    const gop = tin(gvcn, `gv:bao_ph:${bp.id}:ket_qua:`);
    assert(trangThai() === 'tu_xong' && tin(gvcn, dau).length === 1 && gop.length === 1 && gop[0].k.endsWith('+'), `hai lượt: ${trangThai()} · ${JSON.stringify(gop)}`);
  }));

  check('N295 ㉒: hộp xoá đếm đúng số việc con bị xoá theo; không có việc con thì 0', thu(() => {
    const cha = tao(QL, { assigneeUserId: A.userId });
    const dem = () => { xoaNho(); return mg.mgmtTaskDetail(QL, cha).viewer.conXoa; };
    assert(dem() === 0, `${dem()}`);
    tao(QL, { parentTaskId: cha, assigneeUserId: B.userId }); tao(QL, { parentTaskId: cha, assigneeUserId: B.userId });
    const n = dem(), t0 = get('SELECT COUNT(*) n FROM tasks').n;
    doc(() => mg.xoaViec(QL, cha));
    assert(n === 2 && t0 - get('SELECT COUNT(*) n FROM tasks').n === n + 1, `hộp ${n} · thật xoá ${t0 - get('SELECT COUNT(*) n FROM tasks').n}`);
  }));
}
