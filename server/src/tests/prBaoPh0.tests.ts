/**
 * BAOPH-0 (N72 ⑤ ⑥ C8, chủ SP 26/11): Trao đổi gia đình + Trao đổi với PH về kết quả Progress / Final = việc TVV (GVCN / Head thôi), theo dõi mặc định Head + CX + người tạo;
 * Meeting không sinh Trao đổi với PH thứ hai khi lượt có Trao đổi gia đình (không TVV → Head); migrate (chạy lại không đổi, khôi phục được); 4.6 giao việc Xử lý vi phạm /
 * Đã thực hiện + việc con; Lưu trữ đóng khối giao việc mới. Mỗi ca cuộn lại (SAVEPOINT).
 */
export async function runPrBaoPh0Tests(t: any) {
  const { check, assert, conn, P, TODAY } = t;
  console.log('\nBAOPH-0 · việc TVV báo PH từ mọi nguồn · C8 · giao việc Ý thức');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mig: any = await import('../migrate/prBaoPh0.ts');
  const luu: any = await import('../students/dongLuuTru.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const tq: any = await import('../worklist/tongQuanV5.ts');
  const sc: any = await import('../cases/systemClose.ts');
  const ac: any = await import('../yThuc/access.ts');
  t.attempts = await import('../fasttrack/attempts.ts');
  const hz: any = await import('../classes/hoanTacChuyenNgay.ts');
  const vxMod: any = await import('../phanTich/viecDaXong.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (ten: string, fn: () => void) => {
    conn.exec(`SAVEPOINT ${ten}`);
    try { xoaNho(); fn(); } finally { conn.exec(`ROLLBACK TO ${ten}`); conn.exec(`RELEASE ${ten}`); xoaNho(); }
  };
  const khoa = (p: any) => { xoaNho(); return new Set<string>((myWork(p, {} as any).items as any[]).map((i: any) => i.key)); };
  const loi = (fn: () => unknown): string => { try { fn(); return ''; } catch (e: any) { return `${e.status ?? ''} ${e.message}`; } };
  const nguon = (id: number) => get('SELECT status, performed_by AS boi, remove_reason_code AS ly_do FROM sos_coordination_actions WHERE id = ?', id);
  /* Một lượt Mock có Trao đổi gia đình đang chờ, em có TVV + lớp có GVCN. */
  const tf = get(`SELECT x.id, x.attempt_id, x.student_id, s.consultant_user_id AS tvv,
      (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS gvcn
    FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
    WHERE x.kind = 'talk_family' AND x.status = 'pending' AND s.consultant_user_id IS NOT NULL ORDER BY x.id LIMIT 1`);

  /* N78 (chủ SP 28/11): việc TVV Trao đổi gia đình chỉ sinh khi GVCN đã xác nhận các việc của lượt (bước đầu) — các ca dưới dựng trạng thái đó trước. */
  const xongBuocDau = (attemptId: number) => {
    for (const x of conn.prepare(`SELECT id, student_id FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' AND kind NOT IN ('talk_family', 'bao_ph_tvv')`).all(attemptId) as any[]) {
      ph.confirmCoordination(P.admin, x.id, { performedOn: TODAY, note: 'GVCN đã làm việc này với HV.' });
    }
    xoaNho();
  };
  check('N126 ⑰b · dòng CŨ (nhan "Trao đổi với gia đình"): Công việc TVV · panel GET · giao việc · Đang theo dõi · Vừa xong đều "Trao đổi với PH · Phối hợp SOS · MTn", không "gia đình"', () => thu('p17b', () => {
    xongBuocDau(tf.attempt_id);
    const v = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id);
    conn.prepare('UPDATE viec_bao_ph SET nhan = ? WHERE id = ?').run('Trao đổi với gia đình', v.id);   // dữ liệu trước ⑰
    const pT = loadPrincipal(tf.tvv); xoaNho();
    const it = (myWork(pT, {} as any).items as any[]).find((i) => i.key === `bao-ph:${v.id}`);
    assert(it && /^Trao đổi với PH · Phối hợp SOS · MT\d+ · /.test(it.tieuDe) && /^Phối hợp SOS · MT\d+$/.test(it.contextLabel) && !/gia đình/.test(`${it.tieuDe} ${it.phu} ${it.contextLabel}`),
      `Công việc: ${JSON.stringify(it && [it.tieuDe, it.phu, it.contextLabel])}`);
    const g = bp.xemViecBaoPh(pT, v.id);
    assert(/^Phối hợp SOS · MT\d+$/.test(g.ve) && !/gia đình/.test(`${g.tieuDe} ${g.ve}`), `panel: ${g.tieuDe} | ${g.ve}`);
    const kg = gv.xemGiaoViec(pT, 'bao_ph', v.id);
    assert(/^Trao đổi với PH · Phối hợp SOS · MT\d+ · /.test(kg.tieuDe), `giao việc: ${kg.tieuDe}`);
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES (?, ?, ?, 'tay', ?, ?)`).run('bao_ph', v.id, tf.gvcn, tf.gvcn, new Date().toISOString());   // N258: GVCN tự thêm
    const td = (gv.viecTheoDoi(loadPrincipal(tf.gvcn)).nhom as any[]).flatMap((n) => [...n.mo, ...n.vuaXong]).find((d: any) => d.loai === 'bao_ph' && d.refId === v.id);
    assert(td && /^Trao đổi với PH · Phối hợp SOS · MT\d+ · /.test(td.tieuDe), `Đang theo dõi (GVCN): ${td?.tieuDe}`);
    bp.ghiKetQuaBaoPh(pT, { viecIds: [v.id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV kết quả MT và lịch họp.' });
    const cn = get('SELECT branch_id AS b FROM students WHERE id = ?', tf.student_id).b;
    const vx = ((vxMod.viecXongCn({ cns: [cn], khung: 'ft', tu: '2000-01-01', cuoi: '2100-01-01', homNay: TODAY }).get(cn) ?? []) as any[]).find((x) => x.key === `bao-ph:${v.id}`);
    assert(vx && /^Trao đổi với PH · Phối hợp SOS · MT\d+$/.test(vx.tieuDe), `Vừa xong: ${vx?.tieuDe}`);
  }));
  check('BP0-1 · Trao đổi gia đình = việc TVV: có việc, GVCN + Head tự theo dõi (N279 ③); GVCN không còn dòng, không xác nhận / bỏ được; TVV ghi → nguồn theo (xong · mở lại · bỏ · khôi phục)', () => thu('bp1', () => {
    assert(tf && tf.gvcn, 'seed: cần Trao đổi gia đình đang chờ (HV có TVV, lớp có GVCN)');
    xongBuocDau(tf.attempt_id);
    const v = get('SELECT id, trang_thai, nhan FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id);
    assert(v?.trang_thai === 'mo' && v.nhan === 'Phối hợp SOS', `việc TVV: ${JSON.stringify(v)}`);
    const td = new Set((conn.prepare(`SELECT user_id FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`).all(v.id) as any[]).map((r) => r.user_id));
    assert(td.has(tf.gvcn) && td.size > 1, `N279 ③: Trao đổi với PH nguồn SOS thiếu người theo dõi (GVCN / Head): ${[...td]}`);
    const pG = loadPrincipal(tf.gvcn), pT = loadPrincipal(tf.tvv);
    assert(![...khoa(pG)].some((k) => k.endsWith(':talk_family')), 'GVCN còn dòng Trao đổi gia đình');
    assert(khoa(pT).has(`bao-ph:${v.id}`), 'TVV chưa có việc');
    assert(/TVV báo phụ huynh/.test(loi(() => ph.confirmCoordination(pG, tf.id, { performedOn: TODAY, note: 'Đã gọi cho mẹ HV' }))), 'GVCN xác nhận được nguồn TVV');
    assert(/TVV báo phụ huynh/.test(loi(() => ph.removeCoordination(pG, tf.id, { reasonCode: 'not_needed' }))), 'GVCN bỏ được nguồn TVV');
    assert(/Trao đổi với PH của TVV/.test(loi(() => gv.xemGiaoViec(pG, 'phoi_hop', tf.id))), 'giao việc trên dòng nguồn');   // PR-27 A8: 404 (không phải việc giao), giữ câu hướng dẫn
    bp.ghiKetQuaBaoPh(pT, { viecIds: [v.id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV kết quả MT và lịch họp.' });
    assert(nguon(tf.id).status === 'done' && nguon(tf.id).boi === tf.tvv, `Đã báo PH → nguồn xong, người làm = TVV: ${JSON.stringify(nguon(tf.id))}`);
    assert(!khoa(pT).has(`bao-ph:${v.id}`), 'TVV còn việc sau khi báo');
    bp.moLaiBaoPh(pT, v.id);   // CV-M2: nút trạng thái bấm lại (thay "Chưa liên hệ được" sửa nhầm)
    assert(nguon(tf.id).status === 'pending', 'Mở lại → nguồn mở lại');
    /* PR-25 N237 ④: nguồn Phối hợp SOS hệ thống sinh → TVV không bỏ thẳng (Đề nghị bỏ, Head duyệt); Quản trị bỏ để kiểm nguồn theo. */
    const deNghi = bp.phaiDeNghiBo(pT, get('SELECT v.*, x.kind AS ph_kind, x.preset AS ph_preset FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE v.id = ?', v.id));
    if (deNghi) assert(/Đề nghị bỏ/.test(loi(() => bp.boViecBaoPh(pT, v.id, { lyDo: 'not_needed' }))), 'TVV bỏ thẳng được việc nguồn SOS');
    bp.boViecBaoPh(deNghi ? P.admin : pT, v.id, { lyDo: 'not_needed' });
    assert(nguon(tf.id).status === 'removed' && nguon(tf.id).ly_do === 'not_needed', 'Bỏ việc → nguồn bỏ cùng lý do');
    bp.khoiPhucViecBaoPh(pT, v.id);
    assert(nguon(tf.id).status === 'pending' && get('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', v.id).t === 'mo', 'Khôi phục → cả hai mở lại');
  }));

  check('BP0-2 · số việc: GVCN thêm Trao đổi gia đình → GVCN không thêm việc (N206 Q3: GVCN hết việc con → việc chính chỉ ở Đang theo dõi), TVV +1; TVV bỏ → TVV −1; sửa điểm gỡ nguồn → việc "Đã bỏ" lý do hệ thống', () => thu('bp2', () => {
    const l = get(`SELECT a.id, a.student_id, s.consultant_user_id AS tvv, a.attempt_no,
        (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS gvcn
      FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = 'talk_family') ORDER BY a.id LIMIT 1`);
    if (!l?.gvcn) {
      /* Seed mọi lượt SOS đều có Trao đổi gia đình → xoá nguồn của một lượt để thử thêm tay. */
      conn.prepare(`DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?`).run(tf.id);
      conn.prepare(`DELETE FROM sos_coordination_actions WHERE id = ?`).run(tf.id);
    }
    const luot = l?.gvcn ? l : { id: tf.attempt_id, student_id: tf.student_id, tvv: tf.tvv, gvcn: tf.gvcn };
    xongBuocDau(luot.id);
    const pG = loadPrincipal(luot.gvcn), pT = loadPrincipal(luot.tvv);
    const g0 = khoa(pG).size, t0 = khoa(pT).size;
    xoaNho(); const tq0 = tq.tongQuanTvv(pT), kpi0 = tq0.baoPh.tong;
    const a = ph.addCoordination(pG, luot.id, { kind: 'talk_family' });
    const v = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', a.id);
    assert(v, 'thêm tay Trao đổi gia đình không sinh việc TVV');
    /* [XM] 1 (PTA rà #2233): KPI "Trao đổi với PH đúng hạn" của TVV đếm cả việc TVV nguồn Phối hợp. */
    conn.prepare('UPDATE viec_bao_ph SET tao_luc = ? WHERE id = ?').run(`${tq0.ky.den}T03:00:00.000Z`, v.id);
    xoaNho(); assert(tq.tongQuanTvv(pT).baoPh.tong === kpi0 + 1, `KPI Trao đổi với PH đúng hạn không đếm việc nguồn Phối hợp: ${kpi0} → ${tq.tongQuanTvv(pT).baoPh.tong}`);
    assert(get(`SELECT 1 AS c FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, v.id, luot.gvcn), 'N279 ③: GVCN thêm bước → theo dõi việc TVV');
    /* N91 (chủ SP 30/11): GVCN đã xác nhận hết việc của mình, lượt còn việc TVV → GVCN có MỘT dòng việc chính "SOS · {HV}" (không phải việc Trao đổi gia đình). */
    assert(khoa(pG).size === g0 && !khoa(pG).has(`sos_cha:${luot.id}`) && khoa(pT).size === t0 + 1, `số việc GVCN ${g0}→${khoa(pG).size}, TVV ${t0}→${khoa(pT).size}`);
    bp.boViecBaoPh(pT, v.id, { lyDo: 'not_needed' });
    assert(khoa(pT).size === t0, 'TVV bỏ → về số cũ');
    bp.khoiPhucViecBaoPh(pT, v.id);
    /* nguồn hệ thống gỡ (như sửa điểm hết SOS) → việc đóng lý do hệ thống; hồi → mở lại. */
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed' WHERE id = ?`).run(a.id);
    bp.dongBoViecTvvLuot([luot.id]);
    assert(get('SELECT bo_ly_do AS l FROM viec_bao_ph WHERE id = ?', v.id).l === 'system_nguon_go', 'nguồn gỡ → việc Đã bỏ lý do hệ thống');
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL WHERE id = ?`).run(a.id);
    bp.dongBoViecTvvLuot([luot.id]);
    assert(get('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', v.id).t === 'mo', 'nguồn hồi → việc mở lại');
  }));

  check('BP0-3 · C8: lượt có Trao đổi gia đình → xác nhận Meeting KHÔNG sinh Trao đổi với PH sau Meeting (hai phần Meeting vẫn sinh); không TVV → Head giữ việc Trao đổi với PH', () => thu('bp3', () => {
    assert(tf, 'seed');
    xongBuocDau(tf.attempt_id);
    const pG = loadPrincipal(tf.gvcn);
    const m = ph.addCoordination(pG, tf.attempt_id, { kind: 'cx_meeting_family' });
    ph.confirmCoordination(pG, m.id, { performedOn: TODAY, note: 'GVCN xác nhận họp gia đình với CX.' });
    assert(!get('SELECT 1 AS c FROM viec_bao_ph WHERE phoi_hop_id = ?', m.id), 'C8: còn sinh Trao đổi với PH sau Meeting');
    assert((get(`SELECT COUNT(*) AS n FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, m.id).n) === 1, 'Meeting còn phần Xếp lịch họp (Kết quả sinh khi xếp lịch xong — N206 Q2)');
    /* Em không TVV: việc TVV về Head (không GVCN). */
    const v = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id);
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(tf.student_id);
    const k = gv.xemGiaoViec(P.admin, 'bao_ph', v.id);
    assert(!k.macDinh.some((n: any) => n.id === tf.gvcn) && k.macDinh.length > 0, `không TVV → người theo luật: ${JSON.stringify(k.macDinh)}`);
    assert(!bp.coTheGhi(pG, { consultant_user_id: null, student_id: tf.student_id, phoi_hop_id: tf.id }) || P.mbManager.userId === tf.gvcn, 'GVCN còn ghi được Trao đổi với PH khi HV không TVV');
  }));

  check('BP0-4 · migrate: nguồn chờ → việc TVV; Trao đổi với PH sau Meeting mở gộp vào Trao đổi gia đình / đổi thành Trao đổi gia đình; chạy lại không đổi; khôi phục trả lại', () => thu('bp4', () => {
    assert(tf, 'seed');
    xongBuocDau(tf.attempt_id);
    const now = new Date().toISOString();
    /* Dựng trạng thái trước BAOPH-0: Trao đổi gia đình chưa có việc TVV; một Trao đổi với PH sau Meeting đang mở cùng lượt. */
    const cu = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id).id;
    gv.donViec('bao_ph', [cu]); conn.prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(cu);
    const m = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at, updated_at) VALUES (?, ?, 'cx_meeting_student', 'done', ?, ?)`)
      .run(tf.attempt_id, tf.student_id, now, now).lastInsertRowid);
    const bm = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Meeting', ?, 'mo', ?, ?)`).run(tf.student_id, TODAY, now, m).lastInsertRowid);
    const k = mig.doiBaoPh0(conn);
    const moi = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id);
    assert(moi && k.taoViec.includes(moi.id), `việc TVV mới: ${JSON.stringify(k.taoViec.slice(0, 5))}`);
    assert(k.gop.includes(bm) && get('SELECT bo_ly_do AS l FROM viec_bao_ph WHERE id = ?', bm).l === 'system_gop_trao_doi', 'Trao đổi với PH sau Meeting chưa gộp');
    const k2 = mig.doiBaoPh0(conn);
    assert(!k2.taoViec.length && !k2.gop.length && !k2.chuyen.length, `chạy lại còn đổi: ${JSON.stringify(k2)}`);
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_label, after_json, created_at) VALUES (NULL, 'migrate.baoph0', 'viec_bao_ph', 'migrate', ?, ?)`).run(JSON.stringify(k), now);
    mig.khoiPhucBaoPh0(conn);
    assert(get('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', bm).t === 'mo', 'khôi phục: Trao đổi với PH sau Meeting mở lại');
    assert(!get('SELECT 1 AS c FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id), 'khôi phục: việc TVV migrate tạo (chưa ghi) gỡ');
    /* Rà #2233 P1-5: Trao đổi gia đình GVCN đã xác nhận (không việc TVV) → Trao đổi với PH sau Meeting GỘP, nguồn GVCN giữ nguyên kết quả. */
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', note = 'GVCN đã gọi' WHERE id = ?`).run(tf.id);
    const k3 = mig.doiBaoPh0(conn);
    assert(k3.gop.includes(bm) && !k3.chuyen.length && get('SELECT note FROM sos_coordination_actions WHERE id = ?', tf.id).note === 'GVCN đã gọi', `nguồn đã xong phải gộp: ${JSON.stringify(k3)}`);
    /* Trao đổi gia đình còn chờ, chưa có việc (lượt chưa đồng bộ) → việc Meeting đổi thành Trao đổi gia đình; việc Meeting thứ hai cùng lượt gộp. */
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL WHERE id = ?`).run(bm);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending' WHERE id = ?`).run(tf.id);
    const m2 = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at, updated_at) VALUES (?, ?, 'cx_meeting_family', 'done', ?, ?)`)
      .run(tf.attempt_id, tf.student_id, now, now).lastInsertRowid);
    const bm2 = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Meeting 2', ?, 'mo', ?, ?)`).run(tf.student_id, TODAY, now, m2).lastInsertRowid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`).run(tf.attempt_id);   // không cho ① sinh việc (N46 / lượt huỷ) — giữ "chưa có việc"
    const k4 = mig.doiBaoPh0(conn);
    /* Rà vòng 2 P1-A: lượt huỷ / sau thi thật → GỘP cả hai (không tạo việc ẩn còn mở, không ghi đè nguồn). */
    assert(!k4.chuyen.length && k4.gop.includes(bm) && k4.gop.includes(bm2) && !get('SELECT 1 AS c FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = ?', tf.id, 'mo'), `gộp cả hai: ${JSON.stringify(k4)}`);
  }));

  /* Em đang có việc Xử lý vi phạm của GVCN (luật Ý thức). */
  const xl: any = (() => {
    xoaNho();
    const it = (myWork(P.admin, { nguoi: 'tat-ca' } as any).items as any[]).find((i: any) => i.group === 'yt_xu_ly' && i.ownerId);
    return it ? { sid: it.studentId as number, gvcn: it.ownerId as number } : null;
  })();

  check('BP0-5 · 4.6 giao Xử lý vi phạm: người được giao thấy việc + làm được; GVCN thôi dòng; hạn sửa được; Hoàn tác về GVCN; lưu xử lý xoá khối giao việc', () => thu('bp5', () => {
    assert(xl, 'seed: cần HV có việc Xử lý vi phạm');
    const pG = loadPrincipal(xl.gvcn);
    const k0 = gv.xemGiaoViec(pG, 'xu_ly', xl.sid);
    assert(k0.mo && k0.phuTrach[0]?.id === xl.gvcn && k0.han, `khối mặc định: ${JSON.stringify({ mo: k0.mo, pt: k0.phuTrach, han: k0.han })}`);
    const nhan = P.mbManager.userId;
    const k1 = gv.doiPhuTrach(pG, 'xu_ly', xl.sid, { userId: nhan, phuTrachCu: null });
    assert(k1.duocGiao && k1.hoanTac, 'giao không thành');
    assert(!khoa(pG).has(`yt_xu_ly:${xl.sid}`), 'GVCN còn dòng sau khi giao');
    assert(khoa(P.mbManager).has(`yt_xu_ly:${xl.sid}`), 'người được giao chưa thấy việc');
    gv.hoanTacGiao(pG, 'xu_ly', xl.sid);
    assert(khoa(pG).has(`yt_xu_ly:${xl.sid}`), 'Hoàn tác: việc về GVCN');
    const han = conn.prepare(`SELECT date(?, '+9 day') d`).get(TODAY).d;
    const k2 = gv.suaHan(pG, 'xu_ly', xl.sid, { han, hanCu: null });
    assert(k2.han === han && k2.hanChon === han, 'hạn đặt tay');
    xoaNho();
    assert((myWork(pG, {} as any).items as any[]).find((i: any) => i.key === `yt_xu_ly:${xl.sid}`)?.due === han, 'hạn đặt tay chưa lên dòng GVCN');
    gv.xongViecXuLy([xl.sid]);
    assert(get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', xl.sid).t === 'xong', 'lưu xử lý: khối giao việc chưa xong');
    /* Rà #2233 P2-1: đợt sau giao lại → dòng mới, không mang hạn / người của đợt trước. */
    gv.doiPhuTrach(pG, 'xu_ly', xl.sid, { userId: nhan, phuTrachCu: null });
    assert(get('SELECT han_chon AS h, trang_thai AS t FROM viec_xu_ly WHERE id = ?', xl.sid).h === null, 'đợt sau còn hạn cũ');
  }));

  const nguonTvv = (kind: string) => get(`SELECT x.id, x.attempt_id, v.id AS viec FROM sos_coordination_actions x JOIN viec_bao_ph v ON v.phoi_hop_id = x.id AND v.trang_thai = 'mo'
      WHERE x.kind = ? AND x.status = 'pending' ORDER BY x.id LIMIT 1`, kind);
  const tt = (viec: number) => get('SELECT trang_thai AS t, bo_ly_do AS l FROM viec_bao_ph WHERE id = ?', viec);

  check('BP0-8 · rà #2233 P1-1: huỷ lượt → việc TVV đóng (lý do huỷ lượt); Khôi phục lượt → việc TVV mở lại (không mất khỏi ai)', () => thu('bp8', () => {
    const n = nguonTvv('talk_family');
    assert(n, 'seed: cần Trao đổi gia đình có việc TVV');
    const att: any = t.attempts;
    att.huyLuot(P.admin, n.attempt_id, {});
    assert(tt(n.viec).t === 'bo' && tt(n.viec).l === 'system_luot_huy', `huỷ lượt: ${JSON.stringify(tt(n.viec))}`);
    att.reopenAttempt(P.admin, n.attempt_id);
    assert(tt(n.viec).t === 'mo', `khôi phục lượt: ${JSON.stringify(tt(n.viec))}`);
  }));

  check('BP0-9 · rà #2233 P1-2: Lộ trình mới gỡ nguồn → việc TVV đóng; Hoàn tác (mở lại nguồn) → việc TVV mở lại', () => thu('bp9', () => {
    const n = nguonTvv('bao_ph_tvv') ?? nguonTvv('talk_family');
    assert(n, 'seed: cần nguồn TVV có việc');
    const cy = get('SELECT cycle_id AS c FROM assessment_attempts WHERE id = ?', n.attempt_id).c;
    const ids = sc.dongPhoiHopLoTrinh([cy], TODAY);
    assert(tt(n.viec).t === 'bo' && tt(n.viec).l === 'system_ket_thuc_lo_trinh', `Lộ trình mới: ${JSON.stringify(tt(n.viec))}`);
    sc.moLaiPhoiHopLoTrinh(ids);
    assert(tt(n.viec).t === 'mo', 'Hoàn tác Lộ trình mới: việc TVV chưa mở lại');
  }));

  check('BP0-10 · rà #2233 P1-4 (N46): lượt thuộc lộ trình đã có KQ thi thật → không sinh việc TVV, không hiện ở Công việc TVV', () => thu('bp10', () => {
    const n = nguonTvv('talk_family');
    assert(n, 'seed');
    const em = get('SELECT student_id AS s FROM sos_coordination_actions WHERE id = ?', n.id).s;
    const pT = loadPrincipal(get('SELECT consultant_user_id AS u FROM students WHERE id = ?', em).u ?? P.mbManager.userId);
    const cy = get('SELECT cycle_id AS c FROM assessment_attempts WHERE id = ?', n.attempt_id).c;
    /* Rà vòng 2 P1-A: việc đã giao cho người khác + nằm trong KPI → có KQ thi thật SAU khi việc sinh → đóng ở gốc. */
    const tvv2 = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND u.status = 'active' AND ur.status = 'active'
        AND (ur.branch_id IS NULL OR ur.branch_id = (SELECT branch_id FROM students WHERE id = ?)) AND u.id != ? ORDER BY u.id LIMIT 1`, em, pT.userId);
    assert(tvv2, 'seed: cần TVV thứ hai cùng chi nhánh');
    const pN = loadPrincipal(tvv2.id);
    gv.doiPhuTrach(P.admin, 'bao_ph', n.viec, { userId: tvv2.id, phuTrachCu: null });
    conn.prepare('UPDATE viec_bao_ph SET tao_luc = ? WHERE id = ?').run(`${tq.tongQuanTvv(pN).ky.den}T03:00:00.000Z`, n.viec);
    xoaNho(); const kpi0 = tq.tongQuanTvv(pN).baoPh.tong;
    assert(khoa(pN).has(`bao-ph:${n.viec}`), 'tiền đề: việc ở Việc được giao');
    conn.prepare(`UPDATE learning_cycles SET route = COALESCE(route, 'ielts'), thi_that_khong_thi = 1, buoc_tiep = NULL WHERE id = ?`).run(cy);   // lộ trình "đã thi thật" (DA_THI_THAT_SQL)
    bp.dongBoViecTvvLoTrinh([cy]);   // như datKetQuaThiThat
    assert(tt(n.viec).t === 'bo' && tt(n.viec).l === 'system_sau_thi', `KQ thi thật → việc đóng: ${JSON.stringify(tt(n.viec))}`);
    assert(!khoa(pN).has(`bao-ph:${n.viec}`) && !khoa(pT).has(`bao-ph:${n.viec}`), 'việc sau thi thật còn ở Việc được giao / Công việc');
    xoaNho(); assert(tq.tongQuanTvv(pN).baoPh.tong === kpi0 - 1, 'việc sau thi thật còn vào KPI Trao đổi với PH đúng hạn');
    gv.donViec('bao_ph', [n.viec]); conn.prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(n.viec);
    bp.dongBoViecTvvLuot([n.attempt_id]);
    assert(!get('SELECT 1 AS c FROM viec_bao_ph WHERE phoi_hop_id = ?', n.id), 'lượt sau thi thật vẫn sinh việc TVV');
    /* Gỡ KQ thi thật (khôi phục) → việc mở lại. */
    bp.dongBoViecTvvLuot([n.attempt_id]);
    conn.prepare(`UPDATE learning_cycles SET thi_that_khong_thi = 0 WHERE id = ?`).run(cy);
    bp.dongBoViecTvvLoTrinh([cy]);
    assert(get('SELECT trang_thai AS t FROM viec_bao_ph WHERE phoi_hop_id = ?', n.id)?.t === 'mo', 'gỡ KQ thi thật: việc TVV chưa có lại');
  }));

  check('BP0-11 · rà #2233 P1-3: Hoàn tác chuyển lớp ngay / chốt Cuối khoá — bản chụp có viec_bao_ph + người theo dõi việc Trao đổi với PH (không để việc TVV mồ côi)', () => {
    const bang = new Set((hz.dongDaoChuyenNgay([tf.student_id], []) as any[]).map((d) => d.bang));
    assert(bang.has('viec_bao_ph') && bang.has('viec_theo_doi') && bang.has('sos_coordination_actions'), `bản chụp: ${[...bang].join(', ')}`);
  });

  check('BP0-12 · rà #2233 P2-4: GVCN gỡ Trao đổi gia đình mình thêm nhầm (TVV chưa ghi) → việc TVV bỏ cùng; Khôi phục → cả hai mở; nguồn điền sẵn vẫn chặn', () => thu('bp12', () => {
    assert(tf?.gvcn, 'seed');
    xongBuocDau(tf.attempt_id);
    const pG = loadPrincipal(tf.gvcn);
    const cu = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', tf.id).id;   // nhường chỗ (lượt, loại) cho việc thêm tay
    gv.donViec('bao_ph', [cu]); conn.prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(cu); conn.prepare('DELETE FROM sos_coordination_actions WHERE id = ?').run(tf.id);
    const a = ph.addCoordination(pG, tf.attempt_id, { kind: 'talk_family' });
    const v = get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', a.id).id;
    ph.removeCoordination(pG, a.id, { reasonCode: 'duplicate_measure' });
    assert(tt(v).t === 'bo' && nguon(a.id).status === 'removed', `gỡ: ${JSON.stringify(tt(v))}`);
    ph.moLaiCoordination(pG, a.id);
    assert(tt(v).t === 'mo' && nguon(a.id).status === 'pending', `khôi phục: ${JSON.stringify(tt(v))}`);
    const dien = nguonTvv('talk_family');
    if (dien) assert(/TVV báo phụ huynh/.test(loi(() => ph.removeCoordination(P.admin, dien.id, { reasonCode: 'not_needed' }))), 'nguồn điền sẵn bỏ được');
  }));

  check('BP0-13 · rà vòng 2 P1-B: người được giao Xử lý vi phạm (không quản lý Ý thức) làm trọn lần xử lý của đợt mình; người lập cũ không còn giao / quản lý → 403 bằng chứng', () => thu('bp13', () => {
    assert(xl, 'seed');
    const gvbm = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND u.status = 'active'
        AND ur.branch_id = (SELECT branch_id FROM students WHERE id = ?) AND u.id != ? ORDER BY u.id LIMIT 1`, xl.sid, xl.gvcn);
    assert(gvbm, 'seed: cần GV cùng chi nhánh');
    const pB = loadPrincipal(gvbm.id);
    gv.doiPhuTrach(loadPrincipal(xl.gvcn), 'xu_ly', xl.sid, { userId: gvbm.id, phuTrachCu: null });
    const now = new Date().toISOString();
    const m = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, kind, status, created_at, created_by) VALUES (?, 'report_1', 'nhap', ?, ?)`).run(xl.sid, now, gvbm.id).lastInsertRowid);
    assert(!loi(() => ac.measureOwner(m).requireEdit(pB)), 'người được giao không đính được bằng chứng nháp');
    conn.prepare(`UPDATE discipline_measures SET status = 'done' WHERE id = ?`).run(m);
    gv.xongViecXuLy([xl.sid]);
    assert(!loi(() => ac.measureOwner(m).requireEdit(pB)), 'vừa lưu (đợt này): người được giao bị chặn');
    conn.prepare(`UPDATE viec_xu_ly SET phu_trach_id = NULL WHERE id = ?`).run(xl.sid);   // đợt sau / thôi được giao
    assert(/403/.test(loi(() => ac.measureOwner(m).requireEdit(pB))), 'người lập cũ không còn được giao vẫn đụng bằng chứng');
  }));

  check('BP0-6 · việc con (N59) gắn việc Ý thức: Head tạo → khối giao việc có việc con; không lên bảng Vận hành; người được giao thấy ở Việc được giao', () => thu('bp6', () => {
    const v = get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL ORDER BY v.id LIMIT 1`);
    assert(v, 'seed: cần việc Trao đổi với PH mở');
    const t = mg.createMgmtTask(P.admin, { title: 'Gửi lại phiếu điểm cho PH', chaLoai: 'bao_ph', chaId: v.id, assigneeUserId: P.mbManager.userId, due: TODAY });
    const k = gv.xemGiaoViec(P.admin, 'bao_ph', v.id);
    assert(k.viecCon.some((c: any) => c.id === t.id && c.ten === 'Gửi lại phiếu điểm cho PH'), `việc con: ${JSON.stringify(k.viecCon)}`);
    assert(!(mg.listMgmtTasks(P.admin, {}).rows as any[]).some((r: any) => r.id === t.id), 'việc con lên bảng Vận hành');
    xoaNho();
    assert((myWork(P.mbManager, {} as any).items as any[]).some((i: any) => i.key === `mgmt:${t.id}`), 'người được giao không thấy việc con');
  }));

  check('TUYEN-1 · việc con (PTA chốt theo mockup v27): NGƯỜI ĐANG GIỮ việc Ý thức (GVCN · Xử lý vi phạm) tạo / tick / sửa hạn việc con của việc mình; người ngoài và người theo dõi 403', () => thu('tuyen1vc', () => {
    assert(xl, 'seed');
    const pG = loadPrincipal(xl.gvcn);
    const ngoai = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND u.status = 'active'
        AND ur.branch_id = (SELECT branch_id FROM students WHERE id = ?) AND u.id != ? ORDER BY u.id LIMIT 1`, xl.sid, xl.gvcn);
    assert(ngoai, 'seed: cần GV khác cùng chi nhánh');
    const pN = loadPrincipal(ngoai.id);
    const c = mg.createMgmtTask(pG, { title: 'Gọi mẹ HV hẹn gặp', chaLoai: 'xu_ly', chaId: xl.sid, assigneeUserId: xl.gvcn, due: TODAY });
    assert(gv.xemGiaoViec(pG, 'xu_ly', xl.sid).viecCon.some((x: any) => x.id === c.id), 'người giữ việc không tạo được việc con');
    mg.updateMgmtTask(pG, c.id, { progress: 'done' });
    assert(get('SELECT progress AS p FROM tasks WHERE id = ?', c.id).p === 'done', 'người giữ việc không tick được');
    mg.editMgmtTask(pG, c.id, { due: null });
    assert(get('SELECT due_date AS d FROM tasks WHERE id = ?', c.id).d === null, 'người giữ việc không sửa được hạn');
    /* Người ngoài (không giữ việc, không quản lý): không thêm, không tick, không sửa. */
    assert(/403/.test(loi(() => mg.createMgmtTask(pN, { title: 'Việc lạ', chaLoai: 'xu_ly', chaId: xl.sid }))), 'người ngoài thêm được việc con');
    assert(/403/.test(loi(() => mg.updateMgmtTask(pN, c.id, { progress: 'doing' }))), 'người ngoài tick được việc con');
    assert(/403/.test(loi(() => mg.editMgmtTask(pN, c.id, { due: TODAY }))), 'người ngoài sửa được việc con');
    /* Người theo dõi việc cha chỉ xem. */
    gv.themTheoDoi(pG, 'xu_ly', xl.sid, { userIds: [ngoai.id] });
    xoaNho();
    assert(/403/.test(loi(() => mg.createMgmtTask(loadPrincipal(ngoai.id), { title: 'Việc lạ 2', chaLoai: 'xu_ly', chaId: xl.sid }))), 'người theo dõi thêm được việc con');
    assert(/403/.test(loi(() => mg.updateMgmtTask(loadPrincipal(ngoai.id), c.id, { progress: 'doing' }))), 'người theo dõi tick được việc con');
    assert(/403/.test(loi(() => mg.editMgmtTask(loadPrincipal(ngoai.id), c.id, { title: 'đổi' }))), 'người theo dõi sửa được việc con');
    /* Giao việc cha cho người khác → GVCN thôi giữ, mất quyền việc con KHÔNG giao cho mình (việc con giao cho GVCN thì GVCN vẫn tick — người được giao). */
    const c2 = mg.createMgmtTask(pG, { title: 'Chuẩn bị biên bản', chaLoai: 'xu_ly', chaId: xl.sid });
    gv.doiPhuTrach(pG, 'xu_ly', xl.sid, { userId: ngoai.id, phuTrachCu: null });
    xoaNho();
    assert(/403/.test(loi(() => mg.updateMgmtTask(loadPrincipal(xl.gvcn), c2.id, { progress: 'doing' }))), 'GVCN đã giao việc cha đi vẫn tick việc con không giao cho mình');
    mg.updateMgmtTask(loadPrincipal(ngoai.id), c2.id, { progress: 'doing' });
    mg.updateMgmtTask(loadPrincipal(xl.gvcn), c.id, { progress: 'doing' });   // người được giao việc con c vẫn tick việc của mình
    mg.editMgmtTask(loadPrincipal(xl.gvcn), c2.id, { title: 'GVCN đã giao đi sửa' });   // N167: GVCN là NGƯỜI GIAO việc con c2 — vẫn sửa tên / mô tả / hạn / người
  }));

  check('TUYEN-1 (PTA rà #2261) · việc con: người giữ việc cha chỉ sửa DANH SÁCH TRẮNG (lap / hangMuc / taskType / groupId / branchId 403); chaLoai sai 400; HV khác chi nhánh 403; cha kết thúc vẫn thêm được (N283); đợt Xử lý trước không dính', () => thu('tuyen1vc2', () => {
    assert(xl, 'seed');
    const pG = loadPrincipal(xl.gvcn);
    /* N226 (mục 8): người TẠO việc con là người giao — sửa như quản lý; danh sách trắng chỉ còn cho người giữ việc cha KHÔNG tạo việc con (Quản trị tạo ở đây). */
    const c = mg.createMgmtTask(P.admin, { title: 'Việc con đợt 1', chaLoai: 'xu_ly', chaId: xl.sid });
    for (const [k, val] of [['lap', { kieu: 'tuan', ngay: [1] }], ['hangMuc', 'giao_trinh'], ['taskType', 'in_period'], ['groupId', null], ['branchId', null]] as [string, unknown][]) {
      assert(/403/.test(loi(() => mg.editMgmtTask(pG, c.id, { [k]: val } as any))), `người giữ việc cha sửa được ${k}`);
    }
    mg.editMgmtTask(pG, c.id, { title: 'Việc con đợt 1 (sửa)', note: 'ghi chú', due: TODAY, lyDoDoiHan: 'dời' });
    assert(get('SELECT title AS t FROM tasks WHERE id = ?', c.id).t === 'Việc con đợt 1 (sửa)', 'người giữ không sửa được tên');
    /* N226 (L-VT5, thay PTA rà #2261): việc con lặp được — kể cả việc con của việc Ý thức (chuỗi dưới cùng việc chính, ngừng khi việc chính khép). */
    const lapYt = mg.createMgmtTask(P.admin, { title: 'Con lặp', chaLoai: 'xu_ly', chaId: xl.sid, assigneeUserId: pG.userId, due: TODAY, lap: { kieu: 'tuan', ngay: [1, 2, 3, 4, 5, 6, 7], gio: '00:00' } } as any);   // Đợt 98: tạo kèm lịch, lịch ở khung
    assert(get('SELECT cha_loai AS l FROM tasks WHERE khung_id = ?', lapYt.khungMoi!).l === 'xu_ly' && lapYt.lap?.kieu === 'tuan', 'N226: việc con của việc Ý thức đặt được lặp');
    assert(/400/.test(loi(() => mg.createMgmtTask(pG, { title: 'x', chaLoai: 'khong_co', chaId: xl.sid }))), 'chaLoai sai không 400');
    assert(/400/.test(loi(() => mg.createMgmtTask(pG, { title: 'x', chaLoai: 'xu_ly', chaId: xl.sid, unitReportId: 1 } as any))), 'việc con gắn họp đơn vị không 400');
    /* Em chi nhánh khác: GVCN không giữ, không quản lý → 403 (không lộ trạng thái việc cha). */
    const emKhac = get(`SELECT s.id FROM students s WHERE s.archived_at IS NULL AND s.branch_id != (SELECT branch_id FROM students WHERE id = ?) ORDER BY s.id LIMIT 1`, xl.sid);
    assert(emKhac, 'seed: cần HV chi nhánh khác');
    assert(/403/.test(loi(() => mg.createMgmtTask(pG, { title: 'x', chaLoai: 'xu_ly', chaId: emKhac.id }))), 'HV chi nhánh khác không 403');
    /* Đợt Xử lý xong → việc con đợt đó không còn của người giữ đợt sau; khối không hiện việc con cũ; đợt mới tách việc cũ. */
    gv.xongViecXuLy([xl.sid]);
    xoaNho();
    assert(/403/.test(loi(() => mg.updateMgmtTask(loadPrincipal(xl.gvcn), c.id, { progress: 'done' }))), 'đợt đã xong: GVCN (không được giao việc con) vẫn tick');
    assert(!gv.xemGiaoViec(pG, 'xu_ly', xl.sid).viecCon.some((x: any) => x.id === c.id), 'việc con đợt trước hiện ở khối đợt sau');
    const v = get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL ORDER BY v.id LIMIT 1`);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`).run(v.id);
    /* N283 (chủ SP 19/12): việc chính đã xong vẫn thêm được việc con, việc chính giữ xong. */
    assert(mg.createMgmtTask(P.admin, { title: 'x', chaLoai: 'bao_ph', chaId: v.id }).id, 'N283: việc chính đã xong không thêm được việc con');
    assert(get('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', v.id).t === 'xong', 'N284: thêm việc con làm việc chính mở lại');
  }));

  await t.checkAsync('TUYEN-1 (PTA rà #2261) · HTTP: TVV (không khu Công việc) giữ Trao đổi với PH tạo việc con 200; TVV không giữ 403; tạo việc Vận hành thường 403', async () => {
    const { createApp } = await import('../app.ts');
    const v = get(`SELECT v.id, s.consultant_user_id AS tvv, s.branch_id AS cn FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL
        AND s.consultant_user_id IS NOT NULL AND s.archived_at IS NULL ORDER BY v.id LIMIT 1`);
    const tvvKhac = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'consultant' AND ur.status = 'active'
        AND u.status = 'active' AND ur.user_id != ? AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, v?.tvv, v?.cn);
    assert(v && tvvKhac, 'seed: cần Trao đổi với PH đang mở có TVV + TVV khác cùng chi nhánh');
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
      .headers.get('set-cookie')?.split(';')[0] ?? '';
    const goi = async (cookie: string, body: unknown) => {
      const res = await fetch(`http://127.0.0.1:${cong}/api/mgmt-tasks`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
      let json: any = null; try { json = await res.json(); } catch { /* không thân */ }
      return { status: res.status, json };
    };
    let id: number | null = null;
    try {
      const ckT = await vao(v.tvv), ckK = await vao(tvvKhac.id);
      const r = await goi(ckT, { title: 'TUYEN-1 HTTP việc con', chaLoai: 'bao_ph', chaId: v.id, assigneeUserId: v.tvv });
      assert(r.status === 200 && r.json?.id, `TVV giữ việc: ${r.status} ${r.json?.error}`);
      id = r.json.id;
      assert((await goi(ckK, { title: 'TUYEN-1 HTTP lạ', chaLoai: 'bao_ph', chaId: v.id })).status === 403, 'TVV không giữ việc tạo được');
      assert((await goi(ckT, { title: 'TUYEN-1 HTTP Vận hành' })).status === 400, 'N226 (L-VT1 · L-VT4): TVV giao việc tay qua cổng — thiếu người nhận / hạn → 400 (không 403)');
    } finally {
      may.close();
      if (id) { gv.donViec('van_hanh', [id]); conn.prepare('DELETE FROM tasks WHERE id = ?').run(id); }
    }
  });

  check('BP0-7 · Lưu trữ: khối giao việc Xử lý vi phạm đóng (bo), Hoàn tác trả mo; Quay lại học thì giao lại từ đầu', () => thu('bp7', () => {
    assert(xl, 'seed');
    gv.doiPhuTrach(loadPrincipal(xl.gvcn), 'xu_ly', xl.sid, { userId: P.mbManager.userId, phuTrachCu: null });
    const d = luu.dongViecLuuTru(null, xl.sid, TODAY, null);
    assert(d.giaoXuLy?.includes(xl.sid) && get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', xl.sid).t === 'bo', 'Lưu trữ không đóng khối giao việc');
    luu.moLaiViecLuuTru(null, xl.sid, d);
    assert(get('SELECT trang_thai AS t, phu_trach_id AS pt FROM viec_xu_ly WHERE id = ?', xl.sid).t === 'mo', 'Hoàn tác không trả');
  }));

  const tu: any = await import('../yThuc/tuyen.ts');
  const vio: any = await import('../yThuc/violations.ts');
  check('LOI2-1 · RA-2711 (N72 ①, PTA rà #2290 P1): người GHI THAY Trao đổi với PH (Head ghi "Chưa liên hệ được" — không phải người giữ, không theo dõi việc) → tuyến Vi phạm ở Đang theo dõi của người đó (đầu-cuối theoDoiTuyen)', () => thu('loi21', () => {
    const head = P.mbManager.userId;
    const v = get(`SELECT v.id, v.measure_id AS mid FROM viec_bao_ph v JOIN students s ON s.id = v.student_id AND s.archived_at IS NULL
      JOIN discipline_measures m ON m.id = v.measure_id AND m.created_by IS NOT ? AND m.confirmed_by IS NOT ?
      JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB')
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND s.consultant_user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.doi_tuong_loai = 'discipline_measure' AND y.doi_tuong_id = m.id AND (y.nguoi_duyet = ? OR y.nguoi_xin = ?))
      ORDER BY v.id LIMIT 1`, head, head, head, head);
    assert(v, 'seed: cần Trao đổi với PH về vi phạm đang mở ở MB (HV có TVV) mà Head chưa làm bước nào');
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`).run(v.id, head);   // Head không theo dõi việc này — chỉ còn đường "đã làm"
    const co = () => { xoaNho(); return (tu.theoDoiTuyen(P.mbManager).tuyen as any[]).some((x) => x.loai === 'vi_pham' && String(x.khoa) === String(v.mid)); };
    assert(!co(), 'seed: tuyến đã ở Đang theo dõi của Head trước khi ghi');
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'Head gọi thay TVV — mẹ HV chưa nghe máy.', ?, ?)`).run(v.id, TODAY, P.mbManager.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ (Head ghi thay)
    assert(co(), 'Head ghi thay mà tuyến không ở Đang theo dõi của Head');
  }));
  check('LOI2-2 · RA-2711: đợt Xử lý vi phạm hết mà không ai lưu (vi phạm bị gỡ) → lượt quét đóng dòng giao việc; HV còn bắt buộc thì giữ', () => thu('loi22', () => {
    assert(xl, 'seed: cần HV có việc Xử lý vi phạm');
    gv.doiPhuTrach(loadPrincipal(xl.gvcn), 'xu_ly', xl.sid, { userId: P.mbManager.userId, phuTrachCu: null });
    const quet = () => { conn.prepare(`UPDATE moc_he_thong SET luc = NULL, ngay = NULL WHERE khoa LIKE 'quet:%'`).run(); xoaNho(); myWork(P.mbManager, {} as any); };   // lượt quét nền đi qua /my-work
    quet();
    assert(get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', xl.sid).t === 'mo', 'HV còn bắt buộc xử lý mà dòng bị đóng');
    for (const r of conn.prepare(`SELECT id FROM violations WHERE student_id = ?`).all(xl.sid) as any[]) { xoaNho(); vio.deleteViolation(P.admin, r.id); }   // Xoá vi phạm (đường thật, có Thùng rác)
    quet();
    assert(get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', xl.sid).t === 'xong', 'đợt hết mà dòng giao việc còn mở (người được giao / hạn cũ sẽ dính đợt sau)');
  }));
}
