/**
 * N219 A5 — N206 (chủ SP 11/12, `plan.md` N206): Q1 bỏ thẻ Báo Head · Q2 họp CX chỉ sinh khi đã xếp lịch · Q3 SOS rời danh sách đang làm · Q4 một HV một việc
 * Trao đổi với PH · Q6 Case thiếu mô tả > 14 ngày vào Thùng rác · Q7 Kết quả Progress sau Báo cáo PH + migrate dọn.
 */
export async function runPrN219A5Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN219 A5 — N206 gọn tuyến việc vòng 2');
  const { DINH_NGHIA_LOAI } = await import('../duyet/loaiYeuCau.ts');
  const { migratePrN206, LY_DO_BO_BAO_HEAD, KHOA_N206_Q2, KHOA_N206_Q6, KHOA_N219_CHU_LUOT_CU } = await import('../migrate/prN206.ts');
  const { suggestCaseOwner } = await import('../cases/owner.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tron = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); } };

  check('Q1: không loại thẻ Báo Head nào còn đường tạo (quet)', () => {
    const con = DINH_NGHIA_LOAI.filter((d: any) => String(d.loai).startsWith('bao_len_') && d.quet).map((d: any) => d.loai);
    assert(con.length === 0, `còn quet: ${con.join(', ')}`);
  });
  check('Q1: migrate đóng thẻ Báo Head đang chờ có lý do (không xoá) · chạy lại không đổi gì', tron(() => {
    const hv = get(`SELECT id FROM students ORDER BY id LIMIT 1`).id;
    const id = conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, trang_thai, tao_luc)
      VALUES ('bao_len_y_thuc', 'bao-len', 'hoc_vien_y_thuc', ?, ?, 'cho', '2026-12-01T00:00:00Z')`).run(hv, hv).lastInsertRowid;
    const a1: string[] = [];
    migratePrN206(conn, a1);
    const y = get(`SELECT trang_thai, ly_do_dong FROM yeu_cau_duyet WHERE id = ?`, id);
    assert(y.trang_thai === 'tu_dong' && y.ly_do_dong === LY_DO_BO_BAO_HEAD, JSON.stringify(y));
    assert(get(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai LIKE 'bao_len_%' AND trang_thai = 'cho'`).n === 0, 'còn thẻ chờ');
    assert(a1.some((s) => s.startsWith('N206 Q1')), 'nhật ký migrate');
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(a2.length === 0, 'chạy lại phải không đổi gì');
  }));

  // ---------------------------------------------------------------- Q2: Kết quả meeting chỉ sinh khi Xếp lịch họp xong
  const ph: any = await import('../yThuc/phoiHop.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Lên SOS 3 (như N91): trả lượt + việc Meeting CX HV. */
  const lenSos = () => {
    const a = get(`SELECT a.id, a.student_id, a.cycle_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
       JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id LIMIT 1`);
    for (const x of all('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', a.id)) {
      conn.prepare('DELETE FROM meeting_phan WHERE phoi_hop_id = ?').run(x.id);
      conn.prepare('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?').run(x.id);
    }
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(a.id);
    xoaNho();
    ph.syncSosCoordination({ id: a.id, student_id: a.student_id, attempt_no: 2, cycle_id: a.cycle_id }, 3);
    xoaNho();
    return { ...a, cx: get(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'cx_meeting_student'`, a.id) };
  };
  const phan = (cx: number) => all('SELECT id, phan, trang_thai, nguoi_luat FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan DESC', cx);

  check('Q2: lên SOS → chỉ phần Xếp lịch họp; Tuyến có ○ "chờ xếp lịch họp"; Xếp lịch xong → Kết quả meeting sinh (người nhận + theo dõi); sửa lịch không sinh đôi', thu(() => {
    const l = lenSos();
    let ds = phan(l.cx.id);
    assert(ds.length === 1 && ds[0].phan === 'xep_lich' && ds[0].trang_thai === 'mo', `lên SOS: ${JSON.stringify(ds)}`);
    const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.id) }).buoc.find((x: any) => x.khoa.endsWith(':ket_qua'));
    assert(b && b.trangThai === 'cho' && b.chiTiet === 'chờ xếp lịch họp', `Tuyến: ${JSON.stringify(b)}`);
    giao.xongPhanMeeting(P.admin, ds[0].id, { ngayGio: '2026-12-20 09:00' }, { traVe: false });
    xoaNho();
    ds = phan(l.cx.id);
    const kq = ds.find((x) => x.phan === 'ket_qua');
    assert(ds.length === 2 && kq?.trang_thai === 'mo', `Xếp lịch xong: ${JSON.stringify(ds)}`);
    assert(get(`SELECT COUNT(*) n FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, kq.id).n === 0, 'N258: Kết quả meeting không tự thêm người theo dõi');
    giao.xongPhanMeeting(P.admin, ds[0].id, { ngayGio: '2026-12-21 09:00' }, { traVe: false });
    xoaNho();
    assert(phan(l.cx.id).length === 2, 'sửa lịch: không sinh thêm');
  }));

  check('Q2: migrate gỡ Kết quả meeting CHƯA AI CHẠM khi Xếp lịch chưa xong; phần có mô tả giữ; MỘT lần — phần sinh sau (Hoàn tác Xếp lịch giữ) không bị gỡ lần sau', thu(() => {
    const l = lenSos(), l2 = lenSos2(l.cx.id);
    const ins = (cx: number) => Number(conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc) VALUES (?, 'ket_qua', NULL, 'mo', '2026-12-01')`).run(cx).lastInsertRowid);
    const k1 = ins(l.cx.id);
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('meeting', ?, ?, 'head', NULL, '2026-12-01')`).run(k1, P.admin.userId);
    const k2 = l2 ? ins(l2) : null;
    if (k2) conn.prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('meeting', ?, 'Họp PH chiều thứ 6', NULL, '2026-12-01')`).run(k2);
    const a1: string[] = [];
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_N206_Q2);
    migratePrN206(conn, a1);
    assert(!get('SELECT 1 FROM meeting_phan WHERE id = ?', k1) && !get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, k1), 'chưa chạm → gỡ cả theo dõi');
    if (k2) assert(get('SELECT 1 FROM meeting_phan WHERE id = ?', k2), 'có mô tả → giữ');
    assert(a1.some((s) => s.startsWith('N206 Q2')) && get('SELECT 1 FROM demo_config WHERE key = ?', KHOA_N206_Q2), 'nhật ký + khoá');
    const k3 = ins(l.cx.id);   // rà PTA #2914 (2): phần sinh sau deploy (Hoàn tác Xếp lịch cố ý giữ)
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(a2.length === 0 && get('SELECT 1 FROM meeting_phan WHERE id = ?', k3), `chạy lại: ${a2.join(' | ')} · phần sinh sau còn: ${!!get('SELECT 1 FROM meeting_phan WHERE id = ?', k3)}`);
    conn.prepare('DELETE FROM meeting_phan WHERE id = ?').run(k3);
  }));
  // ---------------------------------------------------------------- Q6: Case thiếu mô tả quá cũ → Thùng rác (một lần), Khôi phục được
  const KHONG_MO_TA = `sc.status != 'done' AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')`;
  check('Q6: việc "Mô tả Case" luôn có hạn (trừ KCK) — Case SOS thật chưa mô tả không nằm im không hạn', () => {
    const r = get(`SELECT COUNT(*) n FROM sos_cases sc WHERE ${KHONG_MO_TA} AND sc.tam = 0 AND sc.kck = 0 AND sc.han_xac_nhan IS NULL
      AND COALESCE(sc.origin_kind, '') != 'chuyen_cap' AND EXISTS (SELECT 1 FROM case_interventions p WHERE p.case_id = sc.id AND p.preset = 1)`).n;
    assert(r === 0, `${r} Case chưa mô tả không hạn`);
  });
  check('Q6: migrate — Case chưa mô tả, không PA chạy, tạo > 14 ngày → Thùng rác cùng PA chờ; Case mới / có PA chạy giữ; Khôi phục được; khoá: không dọn lại', tron(() => {
    const ds = conn.prepare(`SELECT sc.id FROM sos_cases sc WHERE ${KHONG_MO_TA}
      AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status NOT IN ('planned', 'cancelled')) ORDER BY sc.id LIMIT 3`).all().map((r: any) => r.id as number);
    assert(ds.length >= 2, `seed cần ≥ 2 Case chưa mô tả: ${ds.length}`);
    const [cu, moi, chay] = ds;
    conn.prepare(`UPDATE sos_cases SET created_at = '2026-01-01T00:00:00.000Z' WHERE id IN (?, ?)`).run(cu, chay ?? cu);
    conn.prepare(`UPDATE sos_cases SET created_at = ? WHERE id = ?`).run(new Date().toISOString(), moi);
    if (chay) conn.prepare(`UPDATE case_interventions SET status = 'started' WHERE id = (SELECT MIN(id) FROM case_interventions WHERE case_id = ?)`).run(chay);
    const coPaChay = chay && get(`SELECT 1 FROM case_interventions WHERE case_id = ? AND status = 'started'`, chay);
    const soPa = get(`SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?`, cu).n;
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_N206_Q6);
    const a1: string[] = [];
    migratePrN206(conn, a1);
    const rac = get(`SELECT id FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ? AND khoi_phuc_luc IS NULL`, cu);
    assert(!get('SELECT 1 FROM sos_cases WHERE id = ?', cu) && rac, 'Case cũ → Thùng rác');
    assert(get(`SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?`, cu).n === 0, 'PA chờ đi cùng Case');
    assert(get('SELECT 1 FROM sos_cases WHERE id = ?', moi), 'Case mới (≤ 14 ngày) giữ');
    if (coPaChay) assert(get('SELECT 1 FROM sos_cases WHERE id = ?', chay), 'Case có PA đã chạy giữ');
    assert(a1.some((s) => s.startsWith('N206 Q6')) && get('SELECT 1 FROM demo_config WHERE key = ?', KHOA_N206_Q6), `nhật ký + khoá: ${a1.join(' | ')}`);
    assert(get(`SELECT action FROM audit_logs WHERE entity_type = 'sos_case' AND entity_id = ? ORDER BY id DESC LIMIT 1`, cu)?.action === 'case.don_thieu_mo_ta', 'nhật ký Case riêng');
    khoiPhucRac(P.admin, rac.id);
    assert(get('SELECT 1 FROM sos_cases WHERE id = ?', cu) && get(`SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?`, cu).n === soPa, 'Khôi phục: Case + PA về');
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(a2.length === 0 && get('SELECT 1 FROM sos_cases WHERE id = ?', cu), `khoá: Case khôi phục không bị dọn lại: ${a2.join(' | ')}`);
  }));
  check('Dọn N217: Case sinh từ lượt lớp HV đã rời, chủ khác người giữ ở lớp cũ → về người đó; khoá: không chạy lại', tron(() => {
    const c = get(`SELECT sc.id, a.class_id, a.student_id, sc.category FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
      JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      WHERE sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL ORDER BY sc.id LIMIT 1`);
    assert(c, 'seed cần một Case mở có lượt ở lớp đang học');
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(demoToday(), c.student_id, c.class_id);
    conn.prepare('UPDATE sos_cases SET created_at = ? WHERE id = ?').run(new Date().toISOString(), c.id);
    conn.prepare('DELETE FROM viec_han_lan WHERE viec_id = ?').run(c.id);
    conn.prepare(`DELETE FROM sos_case_history WHERE case_id = ? AND field IN ('owner', 'owner_user_id')`).run(c.id);
    const dung = suggestCaseOwner({ classId: c.class_id, category: c.category, studentId: c.student_id });
    assert(dung != null, 'lớp cũ có người giữ phần đó');
    const sai = get('SELECT id FROM users WHERE id != ? ORDER BY id LIMIT 1', dung).id;
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(sai, c.id);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_N219_CHU_LUOT_CU);
    const a1: string[] = [];
    migratePrN206(conn, a1);
    assert(get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', c.id).u === dung, `chủ: ${a1.join(' | ')}`);
    assert(a1.some((s) => s.startsWith('N219 A5 (N217)')) && get('SELECT 1 FROM demo_config WHERE key = ?', KHOA_N219_CHU_LUOT_CU), 'nhật ký + khoá');
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(sai, c.id);
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', c.id).u === sai && a2.length === 0, 'khoá: không trả lại lần hai');
  }));
  // ---------------------------------------------------------------- Q4: một em một lần báo — "Cùng báo" xong / mở lại các việc Trao đổi với PH khác của em
  {
    const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
    const { xemViecBaoPh, nguoiGiuBaoPh } = await import('../yThuc/baoPhTvv.ts');
    const { loadPrincipal: nap } = await import('../permissions.ts');
    const { myWork: mw } = await import('../worklist/mywork.ts');
    const { xoaNho: xn } = await import('../platform/nguCanhRequest.ts') as any;
    check('Q4 (N223: nội dung của một việc): panel liệt kê mọi nội dung của em (có hạn) · ghi 2 nội dung một lần → cả hai xong, badge theo em, nhật ký từng nội dung · bỏ tích nguồn thứ ba → còn mở · Hoàn tác cả lô · khác HV → 400', tron(() => {
      const a = get(`SELECT id, student_id, nguoi_luat FROM viec_bao_ph WHERE trang_thai = 'mo' AND measure_id IS NOT NULL AND phoi_hop_id IS NULL AND tinh_hinh_id IS NULL ORDER BY id LIMIT 1`);
      assert(a, 'seed cần một việc Trao đổi với PH vi phạm đang mở');
      const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((c) => c.name).filter((c: string) => c !== 'id').join(', ');
      /* việc thứ hai của cùng em: vi phạm thêm (Báo PH bổ sung — `bao_lai_cua`, không trùng `measure_id`) */
      const ban = () => { const id = Number(conn.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace('measure_id', 'NULL')} FROM viec_bao_ph WHERE id = ?`).run(a.id).lastInsertRowid);
        conn.prepare('UPDATE viec_bao_ph SET bao_lai_cua = ? WHERE id = ?').run(get('SELECT measure_id m FROM viec_bao_ph WHERE id = ?', a.id).m, id); return id; };
      const b = ban(), c3 = ban();
      const tvv = nap(nguoiGiuBaoPh(a.student_id, a.nguoi_luat)[0]);
      /* N223: "Cùng báo" → nội dung của MỘT việc (gồm cả nội dung đầu). */
      const ds = xemViecBaoPh(tvv, a.id).noiDung;
      const cung = ds.map((x) => x.id);
      assert(cung[0] === a.id && cung.includes(b) && cung.includes(c3) && ds.every((x) => x.han), `noiDung: ${JSON.stringify(ds)}`);
      const dem = () => { xn(); return (mw(tvv, {}) as any).items.filter((x: any) => [a.id, b, c3].includes(x.viecId)).length; };
      const truoc = dem();
      const khac = get(`SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo' AND student_id != ? LIMIT 1`, a.student_id)?.id;
      suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, PH nắm cả hai việc', noiDungCu: '' });
      if (khac) { let loi = 0; try { hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [khac] }); } catch (e: any) { loi = e.status; } assert(loi === 400, `khác HV: ${loi}`); }
      hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [b] });
      const tt = (id: number) => get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t;
      assert(tt(a.id) === 'xong' && tt(b) === 'xong' && tt(c3) === 'mo', `xong: ${tt(a.id)} ${tt(b)} · bỏ tích còn mở: ${tt(c3)}`);
      assert(truoc === 1 && dem() === 1, `badge theo em (N223): ${truoc} → ${dem()}`);   // một việc trước và sau (c3 còn mở)
      assert(get(`SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id IN (?, ?) AND ket_qua = 'da_bao'`, a.id, b).n === 2, 'nhật ký từng nguồn');
      assert(get(`SELECT ghi_chu g FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id DESC LIMIT 1`, b)?.g === 'Đã gọi PH, PH nắm cả hai việc', 'việc cùng báo mang Kết quả');
      hoanThanhViec(tvv, 'bao_ph', a.id, { xong: false, cung: [b] });
      assert(tt(a.id) === 'mo' && tt(b) === 'mo', `Hoàn tác: ${tt(a.id)} ${tt(b)}`);
      /* Rà PTA #2914 (4): việc cùng báo đã chuyển "bỏ" trong lúc panel mở → không bị ghi / mở lại */
      conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_nguon_go', bo_luc = '2026-12-14T00:00:00Z' WHERE id = ?`).run(c3);
      hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [c3] });
      assert(tt(a.id) === 'xong' && tt(c3) === 'bo' && !get(`SELECT 1 c FROM viec_bao_ph_lan WHERE viec_id = ?`, c3), `việc bỏ trong lô: ${tt(a.id)} ${tt(c3)}`);
    }));
  }
  /** Một Meeting CX khác (Xếp lịch chưa xong, chưa có Kết quả) để kiểm phần "đã chạm". */
  // ---------------------------------------------------------------- Q3: việc chính SOS rời danh sách đang làm khi người giữ hết việc con
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { viecCuaHocVien } = await import('../students/viecHocVien.ts');
  check('Q3: GVCN còn việc con → "SOS · HV" ở Công việc; hết việc con (việc bộ phận khác còn mở) → rời Công việc + hồ sơ HV, còn ở Đang theo dõi', thu(() => {
    const l = lenSos();
    const gv = loadPrincipal(get(`SELECT ta.user_id u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
      WHERE e.student_id = ? AND e.status = 'active' LIMIT 1`, l.student_id).u);
    const khoa = `sos_cha:${l.id}`;
    const coCv = () => { xoaNho(); return (myWork(gv, {}) as any).items.some((x: any) => x.key === khoa); };
    assert(coCv(), 'GVCN còn việc con: có việc chính');
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ? WHERE attempt_id = ? AND status = 'pending'`).run('2026-12-14', gv.userId, l.id);
    assert(get(`SELECT COUNT(*) n FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, l.cx.id).n > 0, 'dựng: việc bộ phận khác còn mở');
    assert(!coCv(), 'GVCN hết việc con: việc chính còn ở Công việc');
    xoaNho();
    const hs = viecCuaHocVien(gv, l.student_id, { rows: [] }, { trangThaiEm: 'active', chuongTrinh: null, yThuc: null, miniTest: null, dai: null, lopId: get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, l.student_id).c });
    assert(![...hs.cuaBan, ...hs.nguoiKhac].some((x: any) => x.key === khoa), 'hồ sơ HV còn việc chính một mình');
    xoaNho();
    assert(tuyen.theoDoiTuyen(gv).tuyen.some((x: any) => x.loai === 'phoi_hop' && x.khoa === String(l.id)), 'Đang theo dõi thiếu tuyến SOS');
  }));

  // ---------------------------------------------------------------- Q7: Kết quả Progress chỉ sinh khi Báo cáo PH của HV đủ
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dbc: any = await import('../classes/dotBaoCaoPh.ts');
  const duBc = (lop: number, sid: number) => bc.bcProgressDuLo([{ lop, sid }]).get(`${lop}|${sid}`) ?? null;
  const bpt: any = await import('../yThuc/baoPhTvv.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  const { addDays } = await import('../util.ts');
  check('Q7: nguồn Kết quả Progress — Báo cáo PH thiếu → chưa có việc TVV, tuyến ○ "sau Báo cáo PH"; đủ → sinh; Head bỏ HV khỏi đợt → sinh; GVCN thêm tay không chờ', thu(() => {
    const ds = all(`SELECT x.id, x.attempt_id, a.class_id, a.student_id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.kind = 'bao_ph_tvv' AND x.status = 'pending' AND a.kind = 'progress' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')} ORDER BY x.id`);
    const l = ds.find((r) => duBc(r.class_id, r.student_id) !== null);
    assert(l, `dựng: không nguồn Progress nào có Báo cáo PH phải viết (${ds.length} nguồn)`);
    const c = bc.docLop(l.class_id), d0 = bc.dotCuaLop(c), d = d0.ds.find((x: any) => x.loai === 'progress');
    const xoaViec = () => {
      conn.prepare(`DELETE FROM viec_bao_ph_lan WHERE viec_id IN (SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?)`).run(l.id);
      conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id IN (SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?)`).run(l.id);
      conn.prepare(`DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?`).run(l.id);
    };
    const coViec = () => !!get(`SELECT 1 c FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, l.id);
    conn.prepare(`DELETE FROM bao_cao_ph WHERE dot = ? AND student_id = ?`).run(d.ma, l.student_id);
    xoaViec();
    xoaNho();
    assert(duBc(l.class_id, l.student_id) === false, 'Báo cáo PH đã xoá mà vẫn "đủ"');
    bpt.dongBoViecTvvLuot([l.attempt_id]);
    assert(!coViec(), 'Báo cáo PH chưa đủ mà đã sinh việc TVV');
    xoaNho();
    const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(l.attempt_id) }).buoc.find((x: any) => x.khoa === `x${l.id}`);
    assert(b?.trangThai === 'cho' && b.chiTiet === 'sau Báo cáo PH của HV', `tuyến: ${JSON.stringify(b && { tt: b.trangThai, ct: b.chiTiet })}`);
    /* Đủ mọi phần → sinh */
    for (const ph of d0.bo) conn.prepare(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, muc, dat_san, chu, du, sua_boi, sua_luc) VALUES (?,?,?,?,'{}','[]','x',1,?,?)`)
      .run(l.class_id, d.ma, l.student_id, ph.khoa, P.admin.userId, '2026-12-14T00:00:00Z');
    xoaNho();
    bpt.dongBoViecTvvLuot([l.attempt_id]);
    assert(coViec(), 'Báo cáo PH đủ mà chưa sinh việc TVV');
    /* Head bỏ HV khỏi đợt → sinh ngay (không còn Báo cáo PH phải chờ) */
    conn.prepare(`DELETE FROM bao_cao_ph WHERE dot = ? AND student_id = ?`).run(d.ma, l.student_id);
    xoaViec();
    xoaNho();
    bc.boEmBaoCaoPh(P.admin, l.class_id, { dot: d.ma, studentIds: [l.student_id] });
    assert(coViec(), 'Head bỏ HV khỏi đợt mà việc TVV chưa sinh');
    /* GVCN thêm tay (có người tạo) → không chờ */
    conn.prepare(`DELETE FROM bao_cao_ph_bo_em WHERE dot = ? AND student_id = ?`).run(d.ma, l.student_id);
    xoaViec();
    xoaNho();
    bpt.dongBoViecTvvLuot([l.attempt_id], P.admin.userId);
    assert(coViec(), 'thêm tay vẫn bị chờ Báo cáo PH');
    /* Rà PTA #2914 (1): điểm thả — quá hạn đợt Progress NGAY_THA_CHO_BC ngày thì không chờ nữa (đêm `doiChieuSo` gọi sinhViecTvvChoBc(null)) */
    xoaViec();
    xoaNho();
    const k = `${l.class_id}|${l.student_id}`;
    assert(bc.bcProgressDuLo([{ lop: l.class_id, sid: l.student_id }], addDays(d.han, bc.NGAY_THA_CHO_BC)).get(k) === false, 'chưa tới điểm thả mà đã thôi chờ');
    assert(bc.bcProgressDuLo([{ lop: l.class_id, sid: l.student_id }], addDays(d.han, bc.NGAY_THA_CHO_BC + 1)).get(k) !== false, 'quá điểm thả vẫn chờ Báo cáo PH');
    bc.sinhViecTvvChoBc(null);
    assert(!coViec(), 'quét đêm sinh việc khi Báo cáo PH còn thiếu và chưa quá điểm thả');
    /* Rà PTA #2914 (1): QL bỏ đợt Progress của lớp → việc TVV đang chờ sinh ngay; khôi phục đợt cho phép kiểm sau */
    xoaNho();
    dbc.doiDotBaoCaoPh(P.admin, { viec: 'bo', classIds: [l.class_id], ma: d.ma });
    assert(coViec(), 'bỏ đợt Progress mà việc TVV chưa sinh');
    xoaNho();
    dbc.doiDotBaoCaoPh(P.admin, { viec: 'khoi-phuc', classIds: [l.class_id], ma: d.ma });
    /* Rà PTA #2914 (3): Báo cáo PH đủ chưa tính theo LÔ — mọi HV cùng lớp không thêm câu theo số HV */
    const cung = all(`SELECT DISTINCT student_id AS sid FROM enrollments WHERE class_id = ?`, l.class_id).map((r: any) => ({ lop: l.class_id, sid: r.sid }));
    xoaNho();
    let c0 = soCauSql();
    bc.bcProgressDuLo(cung.slice(0, 1));
    const mot = soCauSql() - c0;
    xoaNho();
    c0 = soCauSql();
    bc.bcProgressDuLo(cung);
    const nhieu = soCauSql() - c0;
    assert(cung.length > 1 && nhieu <= mot, `N+1: 1 HV ${mot} câu · ${cung.length} HV ${nhieu} câu`);
  }));

  // ---------------------------------------------------------------- sửa sau rà #2912 (A3)
  const { nguoiGiuGoc, roiLop } = await import('../cases/lucHan.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const sa: any = await import('../cases/sosAuto.ts');
  const gvLop = () => get(`SELECT e.student_id AS sid, e.class_id AS lop, ta.user_id AS gv, c.branch_id AS cn FROM enrollments e
      JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= date(?1, '-7 day')
      JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id AND s.archived_at IS NULL
     WHERE e.status = 'active' AND substr(e.started_at, 1, 10) <= date(?1, '-7 day') ORDER BY e.id LIMIT 1`, demoToday());

  check('Rà A3 (1) · hồ sơ HV không còn dòng việc chính SOS một mình (Q3 gỡ đoạn dùng dongChaCongViec) — phủ bởi phép Q3', () => {
    assert(true, '');
  });
  check('Rà A3 (2) · người GIỮ câu Hỏi tình hình quá hạn mà không còn vai (không grant) → không trả lời được (cùng giuQuanYThuc với danh sách)', thu(() => {
    const g = gvLop();
    const homNay = demoToday();
    const id = Number(conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', 'thử A3', ?, ?, ?, 'mo')`)
      .run(g.sid, g.lop, P.admin.userId, `${addDays(homNay, -5)}T01:00:00Z`, addDays(homNay, -2)).lastInsertRowid);
    xoaNho();
    const khongVai = { ...loadPrincipal(g.gv), grants: [], roleKeys: [], assignments: [] };
    let loi = 0;
    try { th.traLoiTinhHinh(khongVai, id, { traLoi: 'Đã hỏi PH, em ổn.' }); } catch (e: any) { loi = e.status ?? 500; }
    assert(loi === 403, `người giữ không vai vẫn trả lời được: ${loi}`);
  }));
  check('Rà A3 (3, 4) · nguoiGiuGoc: em rời lớp gốc > 30 ngày → không khoá (thả về người giữ hôm nay) · ngày rời ở tương lai → chưa khoá, Head không nhận sớm · rời 5 ngày → khoá', thu(() => {
    const g = gvLop();
    const homNay = demoToday();
    if (!headCua(g.cn)) return;
    const m = nguoiGiuGoc([
      { k: 'cu', sid: g.sid, han: null, roi: addDays(homNay, -40), cnGoc: g.cn },
      { k: 'mai', sid: g.sid, han: null, roi: addDays(homNay, 2), cnGoc: g.cn },
      { k: 'gan', sid: g.sid, han: null, roi: addDays(homNay, -5), cnGoc: g.cn },
    ], homNay);
    assert(!m.has('cu'), `rời > 30 ngày vẫn khoá: ${m.get('cu')}`);
    assert(!m.has('mai'), `ngày rời tương lai mà Head nhận sớm: ${m.get('mai')}`);
    assert(m.has('gan'), 'rời 5 ngày phải khoá ở lớp gốc / Head');
  }));
  check('Rà #2914 (5) · ngày rời lớp (ROI_LOP_SQL) theo ngày giờ VN: ended_at 18:30Z → ngày VN hôm sau; chỉ ngày → giữ nguyên', thu(() => {
    const e = get(`SELECT e.id, e.student_id AS sid, e.class_id AS lop FROM enrollments e WHERE e.status IN ('transferred', 'completed') AND e.ended_at IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM enrollments d WHERE d.student_id = e.student_id AND d.class_id = e.class_id AND d.status IN ('active', 'paused'))
      AND e.ended_at = (SELECT MAX(x.ended_at) FROM enrollments x WHERE x.student_id = e.student_id AND x.class_id = e.class_id) LIMIT 1`);
    assert(e, 'seed cần một ghi danh đã rời');
    const ngay = (v: string) => { conn.prepare('UPDATE enrollments SET ended_at = ? WHERE id = ?').run(v, e.id); return roiLop([[e.sid, e.lop]]).get(`${e.sid}:${e.lop}`)?.roi; };
    assert(ngay('2026-12-13T18:30:00.000Z') === '2026-12-14', `có giờ UTC: ${ngay('2026-12-13T18:30:00.000Z')}`);
    assert(ngay('2026-12-13T10:00:00.000Z') === '2026-12-13', 'trong ngày VN');
    assert(ngay('2026-12-13') === '2026-12-13', 'chỉ ngày');
  }));
  check('Rà A3 (5) · quay lại sau tạm dừng: Mini Test hạn CHƯA trôi giữ nguyên; hạn đã trôi của Case đã đóng giữ nguyên; hạn đã trôi của Case mở → dời', thu(() => {
    const homNay = demoToday();
    const iv = get(`SELECT iv.id, iv.case_id, COALESCE(sc.student_id, a.student_id) AS sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.status != 'done' AND COALESCE(sc.student_id, a.student_id) IS NOT NULL ORDER BY iv.id LIMIT 1`);
    const at = get(`SELECT a.id, a.cycle_id FROM assessment_attempts a WHERE a.student_id = ? AND a.cycle_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM mini_test m WHERE m.student_id = a.student_id AND m.tu_attempt_id = a.id) ORDER BY a.id LIMIT 1`, iv.sid);
    if (!at) return;
    conn.prepare(`UPDATE case_interventions SET nhom_bo_tro = 'mt:a5-thu' WHERE id = ?`).run(iv.id);
    const mt = Number(conn.prepare(`INSERT INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han) VALUES (?, ?, ?, 'mt:a5-thu', 4, ?, ?)`)
      .run(iv.sid, at.cycle_id, at.id, homNay, addDays(homNay, 1)).lastInsertRowid);
    const han = () => get('SELECT han FROM mini_test WHERE id = ?', mt).han;
    const chay = () => { conn.exec('SAVEPOINT a5'); try { sa.datLaiHanCase(iv.sid, homNay); } finally { conn.exec('RELEASE a5'); } };
    chay();
    assert(han() === addDays(homNay, 1), `hạn chưa trôi bị dời: ${han()}`);
    conn.prepare('UPDATE mini_test SET han = ? WHERE id = ?').run(addDays(homNay, -3), mt);
    conn.prepare(`UPDATE sos_cases SET status = 'done' WHERE id = ?`).run(iv.case_id);
    chay();
    assert(han() === addDays(homNay, -3), `Mini Test của Case đã đóng bị dời: ${han()}`);
    conn.prepare(`UPDATE sos_cases SET status = 'in_progress' WHERE id = ?`).run(iv.case_id);
    chay();
    assert(han() === addDays(homNay, 2), `hạn đã trôi của Case mở không dời: ${han()}`);
  }));
  check('Rà A3 (6) · khoá tuyến panel Trao đổi với PH sau chuyển lớp đọc neo từ câu nạp panel — 0 câu tìm khoá', () => {
    const k = tuyen.khoaBaoPh({ id: 1, measureId: null, tinhHinhId: null, phoiHopId: null, chuyenLop: { lenhId: 987654321, neo: 7 } });
    assert(k?.loai === 'chuyen_lop_lo' && k.khoa === '7', JSON.stringify(k));
  });

  function lenSos2(tru: number): number | null {
    return get(`SELECT x.phoi_hop_id AS id FROM meeting_phan x WHERE x.phan = 'xep_lich' AND x.trang_thai = 'mo' AND x.phoi_hop_id != ?
      AND NOT EXISTS (SELECT 1 FROM meeting_phan k WHERE k.phoi_hop_id = x.phoi_hop_id AND k.phan = 'ket_qua') ORDER BY x.id DESC LIMIT 1`, tru)?.id ?? null;
  }
}
