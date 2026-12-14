/**
 * PHÉP KIỂM N229 (chủ SP 15/12 khuya) — lớp tự vào Lưu trữ (`dongLopTrong`, lượt quét ngày):
 *   FT: hết HV + (trống 14 ngày HOẶC mọi HV từng học lớp có KQ thi thật / "Không thi") · lớp thường: hết khoá + hết HV + đủ Báo cáo PH + đủ điểm
 *   (bài huỷ không tính) — không đóng ngay khi hết khoá. Mở lại: không bị đóng lại trong 14 ngày.
 */
export async function runPrN229Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const xk: any = await import('../classes/xoaKetThucLop.ts');
  const { dotCuaLop, lopDuBaoCaoPh } = await import('../classes/baoCaoPh.ts');
  const { classProgressMany, mocKetKhoa } = await import('../classes/schedule.ts');
  const { LUOT_HIEN_TAI_SQL } = await import('../students/tamDung.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const audit: any = await import('../platform/audit.ts');
  console.log('\nN229 — lớp tự vào Lưu trữ (FT 14 ngày / đủ KQ · lớp thường đủ Báo cáo PH + điểm)');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const dong = (homNay: string) => { xoaNho(); return xk.dongLopTrong(homNay) as number[]; };
  const trangThai = (id: number) => get('SELECT status FROM classes WHERE id = ?', id).status as string;
  const lyDoCuoi = (id: number) => JSON.parse(get(`SELECT after_json FROM audit_logs WHERE action = 'class.finished' AND entity_id = ? ORDER BY id DESC LIMIT 1`, id)?.after_json ?? '{}').lyDo;
  /** Mọi em của lớp `id` rời lớp ngày `roi`; bỏ mọi kế hoạch nhận HV (như LOP-TRONG). */
  const lamTrong = (id: number, roi: string) => {
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND status IN ('active', 'paused')`).run(id);
    conn.prepare('UPDATE enrollments SET ended_at = ? WHERE class_id = ?').run(roi, id);
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_dich_id = ? AND trang_thai = 'cho'`).run(id);
    conn.prepare(`UPDATE lo_trinh_tiep_theo SET da_ap_dung_luc = ? WHERE lop_du_kien_id = ? AND da_ap_dung_luc IS NULL`).run(roi, id);
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_hen = NULL WHERE buoc_tiep_hen IS NOT NULL`).run();
  };
  const KQ_TRONG = `thi_that_khong_thi = 0, thi_that_l = NULL, thi_that_r = NULL, thi_that_w = NULL, thi_that_s = NULL, outcome_score = NULL, outcome = 'unknown'`;
  const lopFt = () => get(`SELECT c.id FROM classes c WHERE c.status = 'active' AND (c.is_fast_track = 1 OR c.programme_code = 'FT')
    AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') ORDER BY c.id LIMIT 1`).id as number;

  check('N229-1 · FT trống 13 ngày: không đóng · 14 ngày: đóng "Tự động — lớp trống 14 ngày"', () => thu(() => {
    const id = lopFt();
    lamTrong(id, addDays(TODAY, -13));
    conn.prepare(`UPDATE learning_cycles SET ${KQ_TRONG} WHERE student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?)`).run(id);
    dong(TODAY);
    assert(trangThai(id) === 'active', '13 ngày đã đóng');
    assert(dong(addDays(TODAY, 1)).includes(id) && trangThai(id) === 'finished', '14 ngày không đóng');
    assert(lyDoCuoi(id) === 'Tự động — lớp trống 14 ngày', lyDoCuoi(id));
  }));

  check('N229-2 · FT mọi HV từng học lớp đã có KQ thi thật / "Không thi" → đóng sớm (trước 14 ngày); còn một HV chưa có KQ → chưa', () => thu(() => {
    const id = lopFt();
    lamTrong(id, addDays(TODAY, -1));
    conn.prepare('UPDATE enrollments SET ended_at = MAX(substr(started_at, 1, 10), ended_at) WHERE class_id = ?').run(id);   // em mẫu vào lớp hôm nay: rời cùng ngày vào
    const em = all('SELECT DISTINCT student_id id FROM enrollments WHERE class_id = ? ORDER BY student_id', id).map((r) => r.id as number);
    conn.prepare(`UPDATE learning_cycles SET ${KQ_TRONG} WHERE student_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(em));
    /* Mọi lộ trình FT của em trùng thời gian học lớp đều phải có KQ — đánh "Không thi" cho mọi lộ trình FT của em (trừ em cuối). */
    const kq = (ds: number[]) => conn.prepare(`UPDATE learning_cycles SET thi_that_khong_thi = 1 WHERE route IS NOT NULL AND student_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ds));
    kq(em.slice(0, -1));
    dong(TODAY);
    assert(trangThai(id) === 'active', `còn ${em.at(-1)} chưa có KQ mà đã đóng`);
    kq(em.slice(-1));
    assert(dong(TODAY).includes(id) && trangThai(id) === 'finished', `đủ KQ mà không đóng: ${JSON.stringify(all(`SELECT e.student_id, e.started_at, e.ended_at, e.status,
      (SELECT json_group_array(json_array(cy.id, cy.route, cy.started_at, cy.ended_at, cy.thi_that_khong_thi, cy.outcome)) FROM learning_cycles cy WHERE cy.student_id = e.student_id) cy
      FROM enrollments e WHERE e.class_id = ?`, id))}`);
    assert(lyDoCuoi(id) === 'Tự động — HV đã có KQ thi thật', lyDoCuoi(id));
  }));

  /* Lớp thường có mẫu Báo cáo PH, có em đang học, có lượt còn ô chờ điểm (lượt hiện tại) — để kiểm cả ba điều kiện. */
  const lopThuong = () => get(`SELECT c.id FROM classes c WHERE c.status = 'active' AND c.is_fast_track = 0 AND COALESCE(c.programme_code, '') != 'FT' AND c.moc_lap IS NULL
    AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active')
    AND EXISTS (SELECT 1 FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.class_id = c.id AND ${LUOT_HIEN_TAI_SQL('a', 's')})
    ORDER BY c.id`).id as number;

  check('N229-3 · lớp thường hết HV: chưa hết khoá → không · thiếu Báo cáo PH → không · thiếu điểm → không · huỷ bài còn thiếu → đóng; Mở lại không bị đóng lại', () => thu(() => {
    const id = lopThuong();
    const cls = get('SELECT * FROM classes WHERE id = ?', id);
    const XA = addDays(TODAY, 3650);   // chắc chắn đã hết khoá
    assert(mocKetKhoa(classProgressMany([id]).get(id), XA).hetKhoa, 'tiền đề: lớp mẫu có tuần kết thúc');
    lamTrong(id, addDays(TODAY, -1));
    setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2000-01-01');   // mọi đợt từ khai giảng đều phải viết
    /* Bài: huỷ hết trừ một lượt hiện tại còn ô chờ điểm */
    const giu = get(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.class_id = ? AND a.status != 'cancelled' AND ${LUOT_HIEN_TAI_SQL('a', 's')} ORDER BY a.id LIMIT 1`, id).id;
    const stGiu = get('SELECT status FROM assessment_attempts WHERE id = ?', giu).status;
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE class_id = ? AND id != ?`).run(id, giu);
    conn.prepare(`UPDATE assessment_attempts SET o_cho_tu = ?, lich_su = 0 WHERE id = ?`).run(TODAY, giu);
    /* (a) thiếu Báo cáo PH (đợt đã qua, chưa ai viết đủ) */
    xoaNho();
    assert(!lopDuBaoCaoPh([id], XA).has(id), 'tiền đề: lớp mẫu còn thiếu Báo cáo PH');
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`).run(giu);   // chỉ thiếu báo cáo
    dong(XA);
    assert(trangThai(id) === 'active', 'thiếu Báo cáo PH mà đã đóng');
    /* (b) đủ Báo cáo PH: QL bấm "Không báo cáo đợt này" cho mọi đợt */
    const ds = dotCuaLop(cls, XA)!.ds;
    for (const x of ds) conn.prepare(`INSERT INTO bao_cao_ph_dot (class_id, ma, loai, nguoi, luc) VALUES (?, ?, 'bo', ?, ?)`).run(id, x.ma, P.admin.userId, TODAY);
    xoaNho();
    assert(lopDuBaoCaoPh([id], XA).has(id), `bỏ mọi đợt mà vẫn thiếu: ${ds.map((x) => x.ma)}`);
    conn.prepare('UPDATE assessment_attempts SET status = ? WHERE id = ?').run(stGiu, giu);   // còn một bài chờ điểm
    dong(XA);
    assert(trangThai(id) === 'active', 'còn ô chờ điểm mà đã đóng');
    /* (c) chưa hết khoá: đủ mọi thứ (huỷ bài còn lại) nhưng ngày quét ở GIỮA khoá (tuần 2) → không (rà #2949 ⑤: tiền đề assert, không bỏ qua âm thầm) */
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`).run(giu);
    const pr = classProgressMany([id]).get(id);
    const giua = addDays(pr!.startWeekStart!, 7);
    assert(!mocKetKhoa(pr, giua).hetKhoa && mocKetKhoa(pr, XA).hetKhoa, `tiền đề: ${giua} ở giữa khoá — ${JSON.stringify(mocKetKhoa(pr, giua))}`);
    dong(giua);
    assert(trangThai(id) === 'active', 'chưa hết khoá mà đã đóng');
    /* (d) hết khoá + đủ → đóng, lý do lớp thường */
    assert(dong(XA).includes(id) && trangThai(id) === 'finished', 'đủ điều kiện mà không đóng');
    assert(lyDoCuoi(id) === 'Tự động — hết khoá, đủ Báo cáo PH và điểm', lyDoCuoi(id));
    /* (e) Mở lại lớp: lượt quét cùng ngày không đóng lại; sau 14 ngày đóng lại */
    xk.moLaiLop(P.admin, id, { lyDo: 'Phép kiểm N229' });
    conn.prepare(`UPDATE audit_logs SET created_at = ? WHERE action = 'class.reopened' AND entity_id = ?`).run(`${XA}T08:00:00.000Z`, id);
    dong(XA);
    assert(trangThai(id) === 'active', 'mở lại rồi bị đóng ngay');
    dong(addDays(XA, 14));
    assert(trangThai(id) === 'finished', 'mở lại 14 ngày vẫn đủ mà không đóng');
  }));

  /** Lớp thường mẫu: hết HV ngày `roi`, không ô chờ điểm (huỷ mọi bài), đủ Báo cáo PH (QL bỏ mọi đợt tới `toi`) — chỉ còn điều kiện hết khoá / 14 ngày. */
  const lopThuongDu = (roi: string, toi: string) => {
    const id = lopThuong();
    lamTrong(id, roi);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE class_id = ?`).run(id);
    setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2000-01-01');
    const cls = get('SELECT * FROM classes WHERE id = ?', id);
    for (const x of dotCuaLop(cls, toi)?.ds ?? []) conn.prepare(`INSERT INTO bao_cao_ph_dot (class_id, ma, loai, nguoi, luc) VALUES (?, ?, 'bo', ?, ?)`).run(id, x.ma, P.admin.userId, TODAY);
    xoaNho();
    return id;
  };

  check('N229-5 (rà #2949 ③) · Hẹn kết thúc của QL thắng: lớp thường hẹn, HV cuối chuyển đi → lượt quét kế đóng dù chưa hết khoá / thiếu Báo cáo PH / điểm; Mở lại sau hẹn → hết hiệu lực', () => thu(() => {
    const id = lopThuong();
    lamTrong(id, TODAY);
    const pr = classProgressMany([id]).get(id);
    assert(!mocKetKhoa(pr, TODAY).hetKhoa || !lopDuBaoCaoPh([id], TODAY).has(id) || get(`SELECT COUNT(*) n FROM assessment_attempts WHERE class_id = ? AND status != 'cancelled'`, id).n > 0,
      'tiền đề: lớp mẫu chưa đủ điều kiện lớp thường');
    xoaNho();
    dong(TODAY);
    assert(trangThai(id) === 'active', 'chưa hẹn mà đã đóng');
    audit.writeAudit({ actorUserId: P.admin.userId, action: 'class.finish_scheduled', entityType: 'class', entityId: id, after: { ketThucHoc: [], conCho: 1 } });
    assert(dong(TODAY).includes(id) && trangThai(id) === 'finished', 'hẹn kết thúc mà lượt quét không đóng');
    assert(lyDoCuoi(id) === 'Tự động — Quản lý đã hẹn kết thúc, các HV đã chuyển đi', lyDoCuoi(id));
    /* Mở lại sau hẹn: hẹn hết hiệu lực — về luật lớp thường (lớp mẫu chưa đủ) */
    xk.moLaiLop(P.admin, id, { lyDo: 'Phép kiểm N229-5' });
    dong(addDays(TODAY, 15));
    assert(trangThai(id) === 'active', 'Mở lại sau hẹn mà vẫn đóng theo hẹn');
  }));

  check('N229-6 (rà #2949 ④) · lớp liên tục KET / PET (moc_lap) hết HV, đủ Báo cáo PH + điểm: trống 13 ngày → không · 14 ngày → đóng', () => thu(() => {
    const id = lopThuongDu(addDays(TODAY, -13), addDays(TODAY, 1));
    conn.prepare('UPDATE classes SET moc_lap = 1 WHERE id = ?').run(id);
    xoaNho();
    dong(TODAY);
    assert(trangThai(id) === 'active', 'lớp liên tục trống 13 ngày đã đóng');
    assert(dong(addDays(TODAY, 1)).includes(id) && trangThai(id) === 'finished', 'lớp liên tục trống 14 ngày, đủ mà không đóng');
  }));

  check('N229-7 (rà #2949 ②) · lớp thường không tính được hết khoá (chưa khai tuần bắt đầu) hết HV, đủ Báo cáo PH + điểm: trống 13 ngày → không · 14 ngày → đóng', () => thu(() => {
    const id = lopThuongDu(addDays(TODAY, -13), addDays(TODAY, 1));
    conn.prepare('UPDATE classes SET start_period_id = NULL WHERE id = ?').run(id);
    xoaNho();
    const pr = classProgressMany([id]).get(id);
    assert(pr && !pr.startWeekStart && !mocKetKhoa(pr, addDays(TODAY, 3650)).hetKhoa, `tiền đề: không tính được hết khoá — ${JSON.stringify(pr && { s: pr.startWeekStart, n: pr.totalWeeks, ph: pr.phase })}`);
    dong(TODAY);
    assert(trangThai(id) === 'active', 'trống 13 ngày đã đóng');
    assert(dong(addDays(TODAY, 1)).includes(id) && trangThai(id) === 'finished', 'trống 14 ngày, đủ mà không đóng');
  }));

  check('N229-4 · lớp chưa từng có HV không tự đóng (mọi loại)', () => thu(() => {
    const moi = all(`SELECT c.id FROM classes c WHERE c.status = 'active' AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id)`).map((r) => r.id as number);
    const kq = dong(addDays(TODAY, 3650));
    assert(!kq.some((id) => moi.includes(id)), `đóng lớp chưa có HV: ${kq.filter((id) => moi.includes(id))}`);
  }));
}
