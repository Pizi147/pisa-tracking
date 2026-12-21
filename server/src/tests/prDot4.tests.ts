/**
 * Đợt 4 (N315, N317 ④ ⑥): chuyển lớp thường giữa khoá — Progress / Final chưa điểm theo lớp mới · FT → lớp thường đóng Phối hợp SOS của lộ trình FT ·
 * sửa nhãn lộ trình đã kết thúc. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrDot4Tests(t: any) {
  const { check, assert, assertThrows, conn, P } = t;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const reg: any = await import('../normal/regular.ts');
  const mig315: any = await import('../migrate/prN315.ts');
  const mig317: any = await import('../migrate/prN317.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const dlt: any = await import('../fasttrack/doiLoTrinh.ts');
  const tk: any = await import('../loTrinh/tongKet.ts');
  const bc: any = await import('../loTrinh/banChup.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { classProgress } = await import('../classes/schedule.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { mondayOf, ensurePeriod } = await import('../platform/week.ts');
  const { capNhatConOCho } = await import('../fasttrack/conOCho.ts');
  const { addDays } = await import('../util.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 4 · chuyển lớp thường giữa khoá theo lớp mới · FT → thường đóng Phối hợp SOS · sửa nhãn lộ trình đã kết thúc');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const today = demoToday();
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  /** HV đang học lớp, chưa có lệnh chờ, có lượt Progress + Final planned chưa điểm. */
  const emThuong = (code: string) => one(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active'
    AND s.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')
    AND (SELECT COUNT(*) FROM assessment_attempts a WHERE a.student_id = e.student_id AND a.kind IN ('progress', 'final') AND a.status = 'planned'
      AND NOT EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND (x.band IS NOT NULL OR x.raw_score IS NOT NULL))) = 2
    ORDER BY e.student_id LIMIT 1`, lop(code))?.id as number;
  const chuyenNgay = (p: any, sid: number, den: string) => {
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(lop(den), enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, today, llt.tuCuoiKhoaCua(enr, today, undefined));
    const raLenh = () => lenh.raLenh(p, { lopNguonId: enr.class_id, boiCanh, tuanChung: today,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử chuyển ngay', mucTieu: 6.5 })] });
    return htcn.chuyenNgayCoHoanTac(p, sid, [enr.class_id, dich.id], raLenh, (x: any) => x.daChuyen.includes(sid));
  };
  const luot = (sid: number, kind: string) => one(`SELECT a.id, a.class_id, a.status, a.cancel_reason, p.week_start FROM assessment_attempts a
    LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.student_id = ? AND a.kind = ? ORDER BY a.id DESC LIMIT 1`, sid, kind);
  const tuanMon = (id: number) => all(`SELECT p.week_start w FROM attempt_skills k LEFT JOIN report_periods p ON p.id = k.planned_period_id
    WHERE k.attempt_id = ? AND k.sit_status != 'cancelled'`, id).map((r) => r.w as string | null);
  /** Lớp B: mốc theo tuần học (override) — Progress / Final rơi đúng tuần lịch muốn (tính từ tuần bắt đầu của B). */
  const datMoc = (classId: number, o: { progress?: string | null; final?: string | null }) => {
    const bd = classProgress(classId).startWeekStart!;
    const so = (w: string) => Math.round((Date.parse(w) - Date.parse(bd)) / 6048e5) + 1;
    if (o.progress !== undefined) conn.prepare('UPDATE classes SET progress_week_override = ? WHERE id = ?').run(o.progress ? so(o.progress) : null, classId);
    if (o.final !== undefined) conn.prepare('UPDATE classes SET final_week_override = ? WHERE id = ?').run(o.final ? so(o.final) : null, classId);
    xoaNho();
  };
  const TU = 'MB BE 03', DEN = 'MB BE 04';
  const tuanNay = mondayOf(today);
  /** Lượt Progress / Final chưa điểm của HV dời về tuần sau (chưa tới tuần thi — đi theo HV khi chuyển). */
  const chuaToi = (sid: number) => {
    const pid = ensurePeriod(addDays(tuanNay, 7)).id;
    const ids = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind IN ('progress', 'final') AND status = 'planned'`, sid).map((r) => r.id as number);
    for (const id of ids) {
      conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(pid, id);
      conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(pid, id);
    }
    capNhatConOCho(ids);
    return sid;
  };

  check('N315-1 · chuyển lớp thường giữa khoá "Ngay hôm nay": Final chưa điểm theo lớp mới (lớp, tuần mốc), có lịch sử lịch + Hành trình', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    assert(sid, 'có HV lớp thường với Progress + Final chưa điểm');
    const moc = addDays(tuanNay, 21);
    datMoc(B, { final: moc, progress: addDays(tuanNay, 7) });
    const f0 = luot(sid, 'final');
    const r = chuyenNgay(P.mbManager, sid, DEN);
    assert(r.daChuyen.includes(sid), JSON.stringify(r));
    const f = luot(sid, 'final');
    assert(f.id === f0.id && f.class_id === B && f.week_start === moc && f.status === 'planned', `Final theo lớp mới: ${JSON.stringify({ f0, f, moc })}`);
    assert(tuanMon(f.id).every((w) => w === moc), `mọi môn cùng tuần mốc: ${tuanMon(f.id)}`);
    assert(one(`SELECT COUNT(*) n FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'moved' AND reason LIKE 'Theo lớp %'`, f.id).n === 1, 'lịch sử lịch');
    assert(one(`SELECT COUNT(*) n FROM journey_events WHERE ref_table = 'assessment_attempts' AND ref_id = ? AND title LIKE '%theo lớp ${DEN}%'`, f.id).n === 1, 'Hành trình');
    const p = luot(sid, 'progress');
    assert(p.class_id === B && p.week_start === addDays(tuanNay, 7), `Progress: ${JSON.stringify(p)}`);
  }));

  check('N315-2 · lớp mới đã qua mốc Progress → lượt Progress chưa điểm huỷ (lý do chuyển lớp); lớp mới không có mốc → huỷ', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    datMoc(B, { progress: addDays(tuanNay, -14), final: null });
    const pr = classProgress(B);
    chuyenNgay(P.mbManager, sid, DEN);
    const p = luot(sid, 'progress');
    assert(p.status === 'cancelled' && p.cancel_reason === reg.LY_DO_HUY_CHUYEN_LOP, `Progress huỷ: ${JSON.stringify(p)}`);
    const f = luot(sid, 'final');
    assert(f.week_start === pr.finalWeekStart || f.status === 'cancelled', `Final theo mốc mặc định lớp B: ${JSON.stringify({ f, fw: pr.finalWeekStart })}`);
  }));

  check('N315-3 · lượt Progress đã có điểm một môn → giữ tuần (N71)', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    const p0 = luot(sid, 'progress');
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total) VALUES (?, 'listening', 20, 30)`).run(p0.id);
    datMoc(B, { progress: addDays(tuanNay, 14) });
    chuyenNgay(P.mbManager, sid, DEN);
    const p = luot(sid, 'progress');
    assert(p.week_start === p0.week_start && p.status === 'planned', `giữ tuần: ${JSON.stringify({ p0, p })}`);
  }));

  check('N315-4 · môn đã huỷ giữ nguyên; chạy lại hàm không đổi thêm', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    const f0 = luot(sid, 'final');
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled' WHERE attempt_id = ? AND skill = 'listening'`).run(f0.id);
    const tuanHuy = one(`SELECT planned_period_id p FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, f0.id).p;
    datMoc(B, { final: addDays(tuanNay, 28) });
    chuyenNgay(P.mbManager, sid, DEN);
    assert(one(`SELECT planned_period_id p, sit_status s FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, f0.id).p === tuanHuy, 'môn huỷ đứng yên');
    const ls = () => one('SELECT COUNT(*) n FROM attempt_schedule_history WHERE attempt_id = ?', f0.id).n;
    const n = ls();
    const r = reg.theoLopMoiKhiChuyen([f0.id, luot(sid, 'progress').id], B, today, null);
    assert(r.doi.length === 0 && r.huy.length === 0 && ls() === n, `lần hai: ${JSON.stringify(r)}`);
  }));

  check('N315-5 · chuyển rồi Hoàn tác → lượt về như trước (lớp, tuần, trạng thái, lịch môn)', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    datMoc(B, { final: addDays(tuanNay, 21), progress: addDays(tuanNay, -14) });
    const chup = () => JSON.stringify(all(`SELECT a.id, a.class_id, a.planned_period_id, a.tuan_goc_id, a.status, a.cancel_reason,
      (SELECT group_concat(k.skill || ':' || COALESCE(k.planned_period_id, '') || ':' || k.plan_source || ':' || k.sit_status) FROM attempt_skills k WHERE k.attempt_id = a.id) m,
      (SELECT COUNT(*) FROM attempt_schedule_history h WHERE h.attempt_id = a.id) h FROM assessment_attempts a WHERE a.student_id = ? ORDER BY a.id`, sid));
    const truoc = chup();
    const r = chuyenNgay(P.mbManager, sid, DEN);
    assert(chup() !== truoc, 'chuyển có đổi lượt');
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, sid, r.dao);
    assert(chup() === truoc, 'Hoàn tác trả lượt về như trước');
    assert(one(`SELECT COUNT(*) n FROM journey_events WHERE student_id = ? AND title LIKE '%theo lớp%'`, sid).n === 0, 'Hành trình gỡ');
  }));

  check('N315-6 · lệnh "Từ tuần sau" thi hành tuần đó → cùng kết quả như chuyển ngay', () => thu(() => {
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    const tuanSau = addDays(tuanNay, 7), moc = addDays(tuanNay, 28);
    datMoc(B, { final: moc });
    const enr = llt.lopHienTaiCua(sid);
    lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh: 'giua-khoa', tuanChung: tuanSau,
      dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: B, lyDo: 'Thử từ tuần sau' })] });
    lenh.thiHanhLenhDenHan(tuanSau);
    const f = luot(sid, 'final');
    assert(f.class_id === B && f.week_start === moc, `Final theo lớp mới khi lệnh thi hành: ${JSON.stringify(f)}`);
  }));
  check('N315-7 · migrate prN315: lượt còn tuần lớp cũ (dữ liệu trước bản sửa) → theo lớp mới; chạy lần hai không đổi thêm; khoá chạy một lần', () => thu(() => {
    const m: any = mig315;
    const sid = chuaToi(emThuong(TU)), B = lop(DEN);
    const moc = addDays(tuanNay, 21);
    datMoc(B, { final: moc });
    const f0 = luot(sid, 'final');
    const pidCu = one('SELECT planned_period_id p FROM assessment_attempts WHERE id = ?', f0.id).p;
    chuyenNgay(P.mbManager, sid, DEN);
    conn.prepare(`UPDATE assessment_attempts SET planned_period_id = ?, created_at = '2000-01-01' WHERE id = ?`).run(pidCu, f0.id);   // như trước bản sửa (lượt có trước ngày vào lớp)
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(pidCu, f0.id);
    const r = m.luotTheoLopMoi(conn);
    assert(r.doi.includes(f0.id) && luot(sid, 'final').week_start === moc, `migrate dời: ${JSON.stringify(r)}`);
    const r2 = m.luotTheoLopMoi(conn);
    assert(!r2.doi.includes(f0.id) && !r2.huy.includes(f0.id), `lần hai không đổi: ${JSON.stringify(r2)}`);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(m.KHOA_N315);
    const ap: string[] = [];
    m.migratePrN315(conn, ap);
    assert(one('SELECT 1 x FROM demo_config WHERE key = ?', m.KHOA_N315), 'ghi khoá');
    const ap2: string[] = [];
    m.migratePrN315(conn, ap2);
    assert(ap2.length === 0, 'có khoá thì không chạy');
  }));
  check('N317-4 · HV FT có Phối hợp SOS chờ (MT có điểm) → chuyển sang lớp thường: Phối hợp đóng "Kết thúc lộ trình", việc TVV hết; Hoàn tác → hiện lại', () => thu(() => {
    const bp: any = baoPh;
    const r0 = one(`SELECT e.student_id sid, c.code, a.id aid, s.consultant_user_id tvv FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.code LIKE 'MB FT%'
      JOIN students s ON s.id = e.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
      JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' AND cy.route IS NOT NULL
      JOIN assessment_attempts a ON a.cycle_id = cy.id AND a.kind = 'mock' AND a.status != 'cancelled'
      WHERE e.status = 'active' AND EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND x.band IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')
      ORDER BY e.student_id, a.id DESC LIMIT 1`);
    assert(r0, 'có HV FT với MT có điểm');
    conn.prepare(`DELETE FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'talk_family'`).run(r0.aid);
    const phId = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'talk_family', 1, 'pending', ?)`)
      .run(r0.aid, r0.sid, new Date().toISOString()).lastInsertRowid);
    bp.dongBoViecTvvLuot([r0.aid]);
    const viec = () => one(`SELECT id, trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ? ORDER BY id DESC LIMIT 1`, phId);
    assert(viec()?.trang_thai === 'mo', `có việc TVV: ${JSON.stringify(viec())}`);
    const pTvv = loadPrincipal(r0.tvv);
    const coViec = () => { xoaNho(); return bp.viecBaoPhCuaToi(pTvv, { today, tatCa: false, branchId: null }).some((x: any) => x.key === `bao-ph:${viec().id}`); };
    assert(coViec(), 'việc ở Công việc TVV trước khi chuyển');
    const r = chuyenNgay(P.mbManager, r0.sid, DEN);
    const ph = one('SELECT status, remove_reason_code c FROM sos_coordination_actions WHERE id = ?', phId);
    assert(ph.status === 'removed' && ph.c === 'system_ket_thuc_lo_trinh', `Phối hợp đóng: ${JSON.stringify(ph)}`);
    assert(viec().trang_thai !== 'mo' && !coViec(), `việc TVV hết: ${JSON.stringify(viec())}`);
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, r0.sid, r.dao);
    assert(one('SELECT status FROM sos_coordination_actions WHERE id = ?', phId).status === 'pending', 'Hoàn tác: Phối hợp chờ lại');
    assert(viec().trang_thai === 'mo' && coViec(), `Hoàn tác: việc TVV hiện lại: ${JSON.stringify(viec())}`);
  }));

  check('N317-4 (bấm thử ca 5) · HV FT có Meeting CX gia đình chờ (việc TVV "Trao đổi với PH · Meeting" + hai phần Meeting) → chuyển sang lớp thường: việc TVV và phần Meeting đóng; Hoàn tác → mở lại', () => thu(() => {
    const bp: any = baoPh;
    const r0 = one(`SELECT e.student_id sid, a.id aid, s.consultant_user_id tvv FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.code LIKE 'MB FT%'
      JOIN students s ON s.id = e.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
      JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' AND cy.route IS NOT NULL
      JOIN assessment_attempts a ON a.cycle_id = cy.id AND a.kind = 'mock' AND a.status != 'cancelled'
      WHERE e.status = 'active' AND EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND x.band IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')
      ORDER BY e.student_id, a.id DESC LIMIT 1`);
    assert(r0, 'có HV FT với MT có điểm');
    conn.prepare(`DELETE FROM sos_coordination_actions WHERE attempt_id = ? AND kind IN ('talk_family', 'cx_meeting_family')
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.phoi_hop_id = sos_coordination_actions.id) AND NOT EXISTS (SELECT 1 FROM meeting_phan m WHERE m.phoi_hop_id = sos_coordination_actions.id)`).run(r0.aid);
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed' WHERE attempt_id = ? AND kind IN ('talk_family', 'cx_meeting_family')`).run(r0.aid);
    const phId = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_family', 1, 'pending', ?)`)
      .run(r0.aid, r0.sid, new Date().toISOString()).lastInsertRowid);
    ph.dongBoViecTvv(phId, null);
    const viec = () => one(`SELECT id, trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ? ORDER BY id DESC LIMIT 1`, phId);
    const phanMo = () => one(`SELECT COUNT(*) n FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, phId).n as number;
    assert(viec()?.trang_thai === 'mo' && phanMo() > 0, `có việc TVV + phần Meeting: ${JSON.stringify({ v: viec(), p: phanMo() })}`);
    const pTvv = loadPrincipal(r0.tvv);
    const coViec = () => { xoaNho(); return bp.viecBaoPhCuaToi(pTvv, { today, tatCa: false, branchId: null }).some((x: any) => x.key === `bao-ph:${viec().id}`); };
    assert(coViec(), 'việc ở Công việc TVV trước khi chuyển');
    const r = chuyenNgay(P.mbManager, r0.sid, DEN);
    assert(one('SELECT status FROM sos_coordination_actions WHERE id = ?', phId).status === 'removed', 'Meeting đóng');
    assert(viec().trang_thai !== 'mo' && !coViec() && phanMo() === 0, `việc TVV + phần Meeting hết: ${JSON.stringify({ v: viec(), p: phanMo() })}`);
    xoaNho();
    htcn.hoanTacChuyenNgay(P.mbManager, r0.sid, r.dao);
    assert(viec().trang_thai === 'mo' && coViec() && phanMo() > 0, `Hoàn tác: việc TVV + phần Meeting mở lại: ${JSON.stringify({ v: viec(), p: phanMo() })}`);
  }));

  check('N317-4 · việc Trao đổi với PH từ Phối hợp SOS của bài lớp KHÁC lớp đang học → hiện mã lớp của bài', () => thu(() => {
    const bp: any = baoPh;
    const r0 = one(`SELECT v.id, v.student_id sid, s.consultant_user_id tvv, a.class_id lop, a.id aid FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id AND x.kind = 'talk_family'
      JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = v.student_id AND s.consultant_user_id IS NOT NULL WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL LIMIT 1`);
    if (!r0) { console.log('    (seed không có việc Trao đổi với PH từ Phối hợp SOS — bỏ qua)'); return; }
    const khac = one(`SELECT id, code FROM classes WHERE id != ? AND is_fast_track = 1 ORDER BY id LIMIT 1`, r0.lop);
    conn.prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ?').run(khac.id, r0.aid);
    xoaNho();
    const it = bp.viecBaoPhCuaToi(loadPrincipal(r0.tvv), { today, tatCa: false, branchId: null, studentId: r0.sid }).find((x: any) => x.viecId === r0.id || x.noiDung?.ids?.includes(r0.id));
    assert(it && it.classCode === khac.code, `mã lớp của bài: ${JSON.stringify(it && { c: it.classCode, k: khac.code })}`);
  }));
  check('N317-4 · migrate prN317: Phối hợp chờ của lộ trình FT đã đóng → đóng "Kết thúc lộ trình"; lần hai không đổi; lộ trình lớp thường không đụng', () => thu(() => {
    const m: any = mig317;
    const r0 = one(`SELECT a.id aid, a.student_id sid, a.cycle_id cy FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL
      WHERE a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`);
    const rt = one(`SELECT a.id aid, a.student_id sid, a.cycle_id cy FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NULL
      WHERE a.kind = 'final' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`);
    const them = (r: any) => Number(conn.prepare(`INSERT OR REPLACE INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting', 1, 'pending', ?)`)
      .run(r.aid, r.sid, new Date().toISOString()).lastInsertRowid);
    const ft = them(r0), th = them(rt);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id IN (?, ?)`).run(r0.cy, rt.cy);
    const dong = m.dongPhoiHopFtDaDong(conn);
    assert(dong.includes(ft) && !dong.includes(th), `đóng đúng: ${JSON.stringify(dong)}`);
    assert(one('SELECT remove_reason_code c FROM sos_coordination_actions WHERE id = ?', ft).c === 'system_ket_thuc_lo_trinh', 'lý do hệ thống');
    assert(m.dongPhoiHopFtDaDong(conn).length === 0, 'lần hai không đổi');
  }));

  check('N317-6 · lộ trình FT đã kết thúc ghi nhầm LT2 → sửa LT1: lộ trình + bản chụp đổi nhãn, lịch MT đứng yên, Hoàn tác về LT2; GV 403; lớp thường / Khác / trùng 400', () => thu(() => {
    const r0 = one(`SELECT cy.id, cy.student_id sid FROM learning_cycles cy JOIN students s ON s.id = cy.student_id AND s.archived_at IS NULL
      JOIN branches br ON br.id = s.branch_id AND br.code = 'MB' WHERE cy.route IS NOT NULL AND cy.status = 'active' ORDER BY cy.id LIMIT 1`);
    assert(r0, 'có lộ trình FT ở MB');
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(r0.id);   // đóng như đổi lộ trình / kết thúc: bản chụp lúc đóng
    bc.ghiBanChup(conn, [r0.id], { lyDo: 'ket_thuc', ngay: today, nguon: 'luc_dong' });
    conn.prepare(`UPDATE learning_cycles SET route = 'LT2', route_ten = NULL WHERE id = ?`).run(r0.id);
    conn.prepare(`UPDATE ban_chup_lo_trinh SET route = 'LT2' WHERE cycle_id = ?`).run(r0.id);
    const nhan = () => ({ c: one('SELECT route r FROM learning_cycles WHERE id = ?', r0.id).r, b: all('SELECT DISTINCT route r FROM ban_chup_lo_trinh WHERE cycle_id = ?', r0.id).map((x) => x.r).join() });
    const lich = () => JSON.stringify(all(`SELECT id, status, planned_period_id FROM assessment_attempts WHERE cycle_id = ? ORDER BY id`, r0.id));
    const lich0 = lich();
    const dong = tk.cacLoTrinh(P.mbManager, r0.sid).find((d: any) => d.id === r0.id);
    assert(dong?.suaLt === true && dong.route === 'LT2', `Các lộ trình cho sửa: ${JSON.stringify(dong && { s: dong.suaLt, r: dong.route })}`);
    assertThrows(() => dlt.doiLoTrinh(P.subjectTeacher, r0.id, { route: 'LT1' }), /Chỉ Head/, 'GV không có quyền → 403');
    assertThrows(() => dlt.doiLoTrinh(P.mbManager, r0.id, { route: 'LT2' }), /trùng/, 'trùng → 400');
    assertThrows(() => dlt.doiLoTrinh(P.mbManager, r0.id, { route: 'KHAC' }), /Khác/, 'Khác → 400');
    const kq = dlt.doiLoTrinh(P.mbManager, r0.id, { route: 'LT1' });
    assert(nhan().c === 'LT1' && nhan().b === 'LT1', `đổi nhãn cả hai bảng: ${JSON.stringify(nhan())}`);
    assert(lich() === lich0, 'lịch MT không đổi');
    assert(one(`SELECT 1 x FROM journey_events WHERE student_id = ? AND title = 'Sửa lộ trình đã kết thúc: LT2 → LT1'`, r0.sid), 'Hành trình');
    assert(one(`SELECT 1 x FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.update' ORDER BY id DESC LIMIT 1`, r0.id), 'nhật ký cycle.update');
    assert(dlt.hoanTacDoiLoTrinh(P.mbManager, r0.id, kq.dao).route === 'LT2', 'Hoàn tác trả LT2');
    assert(nhan().c === 'LT2' && nhan().b === 'LT2', `Hoàn tác cả hai bảng: ${JSON.stringify(nhan())}`);
    assert(!one(`SELECT 1 x FROM journey_events WHERE student_id = ? AND title = 'Sửa lộ trình đã kết thúc: LT2 → LT1'`, r0.sid), 'Hoàn tác bỏ dòng Hành trình');
    const thuong = one(`SELECT id FROM learning_cycles WHERE route IS NULL AND status != 'active' AND student_id IN (SELECT s.id FROM students s JOIN branches br ON br.id = s.branch_id AND br.code = 'MB') LIMIT 1`);
    if (thuong) assertThrows(() => dlt.doiLoTrinh(P.mbManager, thuong.id, { route: 'LT1' }), /Chuyển lớp/, 'lớp thường → 400');
  }));
}
