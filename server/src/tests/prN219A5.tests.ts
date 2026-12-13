/**
 * N219 A5 — N206 (chủ SP 11/12, `plan.md` N206): Q1 bỏ thẻ Báo Head · Q2 họp CX chỉ sinh khi đã xếp lịch · Q3 SOS rời danh sách đang làm · Q4 một HV một việc
 * Trao đổi với PH · Q6 Case thiếu mô tả > 14 ngày vào Thùng rác · Q7 Kết quả Progress sau Báo cáo PH + migrate dọn.
 */
export async function runPrN219A5Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN219 A5 — N206 gọn tuyến việc vòng 2');
  const { DINH_NGHIA_LOAI } = await import('../duyet/loaiYeuCau.ts');
  const { migratePrN206, LY_DO_BO_BAO_HEAD } = await import('../migrate/prN206.ts');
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
    assert(get(`SELECT COUNT(*) n FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, kq.id).n > 0, 'Kết quả meeting có người theo dõi mặc định');
    giao.xongPhanMeeting(P.admin, ds[0].id, { ngayGio: '2026-12-21 09:00' }, { traVe: false });
    xoaNho();
    assert(phan(l.cx.id).length === 2, 'sửa lịch: không sinh thêm');
  }));

  check('Q2: migrate gỡ Kết quả meeting CHƯA AI CHẠM khi Xếp lịch chưa xong; phần có mô tả giữ; chạy lại không đổi', thu(() => {
    const l = lenSos(), l2 = lenSos2(l.cx.id);
    const ins = (cx: number) => Number(conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc) VALUES (?, 'ket_qua', NULL, 'mo', '2026-12-01')`).run(cx).lastInsertRowid);
    const k1 = ins(l.cx.id);
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('meeting', ?, ?, 'head', NULL, '2026-12-01')`).run(k1, P.admin.userId);
    const k2 = l2 ? ins(l2) : null;
    if (k2) conn.prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('meeting', ?, 'Họp PH chiều thứ 6', NULL, '2026-12-01')`).run(k2);
    const a1: string[] = [];
    migratePrN206(conn, a1);
    assert(!get('SELECT 1 FROM meeting_phan WHERE id = ?', k1) && !get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ?`, k1), 'chưa chạm → gỡ cả theo dõi');
    if (k2) assert(get('SELECT 1 FROM meeting_phan WHERE id = ?', k2), 'có mô tả → giữ');
    assert(a1.some((s) => s.startsWith('N206 Q2')), 'nhật ký');
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(a2.length === 0, `chạy lại: ${a2.join(' | ')}`);
  }));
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
  const bpt: any = await import('../yThuc/baoPhTvv.ts');
  check('Q7: nguồn Kết quả Progress — Báo cáo PH thiếu → chưa có việc TVV, tuyến ○ "sau Báo cáo PH"; đủ → sinh; Head bỏ HV khỏi đợt → sinh; GVCN thêm tay không chờ', thu(() => {
    const ds = all(`SELECT x.id, x.attempt_id, a.class_id, a.student_id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.kind = 'bao_ph_tvv' AND x.status = 'pending' AND a.kind = 'progress' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')} ORDER BY x.id`);
    const l = ds.find((r) => bc.bcProgressDu(r.class_id, r.student_id) !== null);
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
    assert(bc.bcProgressDu(l.class_id, l.student_id) === false, 'Báo cáo PH đã xoá mà vẫn "đủ"');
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
  }));

  function lenSos2(tru: number): number | null {
    return get(`SELECT x.phoi_hop_id AS id FROM meeting_phan x WHERE x.phan = 'xep_lich' AND x.trang_thai = 'mo' AND x.phoi_hop_id != ?
      AND NOT EXISTS (SELECT 1 FROM meeting_phan k WHERE k.phoi_hop_id = x.phoi_hop_id AND k.phan = 'ket_qua') ORDER BY x.id DESC LIMIT 1`, tru)?.id ?? null;
  }
}
