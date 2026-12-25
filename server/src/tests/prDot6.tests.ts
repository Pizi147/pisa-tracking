/**
 * Đợt 6 (N317 ① ②, phản hồi TVV 21/12): nhãn ô cuối khoá đầu hồ sơ · một mức SOS · lần xử lý thu hồi bớt lặp. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrDot6Tests(t: any) {
  const { check, assert, conn, P } = t;
  const profile: any = await import('../students/profile.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const kyVong: any = await import('../normal/kyVong.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 6 · phản hồi TVV: nhãn Cuối khoá · một mức SOS · thu hồi bớt lặp');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];

  await check('Dot6-8: lớp thường không còn lượt Final ở lớp đang học → ô đầu hồ sơ "Cuối khoá" (tuần kết thúc lớp), không "Final Test"', () => thu(() => {
    const r = one(`SELECT a.student_id sid, a.class_id cid FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL
      WHERE a.kind = 'final' AND a.status != 'cancelled' AND a.planned_period_id IS NOT NULL ORDER BY a.student_id LIMIT 1`);
    assert(r, 'có HV lớp thường có lượt Final');
    const o = () => profile.studentProfile(P.admin, r.sid).dauHoSo.thongTin.thiDuKien;
    assert(o()?.nhan === 'Final Test', `còn lượt Final → "Final Test": ${JSON.stringify(o())}`);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND class_id = ? AND kind = 'final'`).run(r.sid, r.cid);
    const sau = o();
    if (sau) assert(sau.nhan === 'Cuối khoá', `không còn lượt Final → "Cuối khoá": ${JSON.stringify(sau)}`);
  }));
  await check('Dot6-6: lần xử lý đã thu hồi — Tuyến chỉ một dòng nói thu hồi (bước bị bỏ vì thu hồi không ghi lại lý do)', () => thu(() => {
    const m = one(`SELECT m.id FROM discipline_measures m JOIN viec_bao_ph b ON b.measure_id = m.id WHERE m.status = 'done' ORDER BY m.id LIMIT 1`);
    assert(m, 'có lần xử lý đã báo PH');
    conn.prepare(`UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?`).run(m.id);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_thu_hoi', bo_luc = '2026-12-01T00:00:00Z' WHERE measure_id = ?`).run(m.id);
    const b = tuyen.dungTuyen(P.admin, tuyen.docKhoaTuyen('vi_pham', String(m.id))).buoc.map((x: any) => [x.ten, x.trangThai, x.chiTiet]);
    const noi = b.filter(([ten, , ct]: any) => /thu hồi/i.test(`${ten} ${ct ?? ''}`));
    assert(noi.length === 1 && noi[0][0] === 'Đã thu hồi', `một dòng thu hồi: ${JSON.stringify(b)}`);
    assert(b.some(([ten, tt]: any) => ten === 'TVV trao đổi với PH' && tt === 'bo'), `bước Trao đổi với PH vẫn ✕: ${JSON.stringify(b)}`);
  }));
  await check('Dot6-3: kỹ năng đã huỷ điểm / ghi vắng không còn đẩy mức SOS — đầu panel, dòng Công việc, panel Case cùng mức theo điểm còn lại (HV id 195 bản chép)', () => thu(() => {
    const r = one(`SELECT a.id, a.student_id sid, MIN(cs.id) c1 FROM assessment_attempts a JOIN case_signals cs ON cs.attempt_id = a.id AND cs.status != 'withdrawn'
      JOIN assessment_scores sc ON sc.attempt_id = a.id AND sc.skill = cs.skill AND sc.band IS NOT NULL
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status != 'removed') GROUP BY a.id HAVING COUNT(DISTINCT cs.skill) >= 2 ORDER BY a.id LIMIT 1`);
    assert(r, 'có lượt Mock có hai tín hiệu kỹ năng còn điểm');
    const kn = one('SELECT skill FROM case_signals WHERE id = ?', r.c1).skill;
    conn.prepare('UPDATE case_signals SET sos_level = 2 WHERE id = ?').run(r.c1);
    conn.prepare('UPDATE case_signals SET sos_level = 1 WHERE attempt_id = ? AND id != ?').run(r.id, r.c1);
    const truoc = sosCha.chaCuaLuot([r.id]).get(r.id)?.sos;
    assert(truoc === 2, `trước: điểm còn → mức 2: ${truoc}`);
    conn.prepare('UPDATE assessment_scores SET band = NULL WHERE attempt_id = ? AND skill = ?').run(r.id, kn);   // ghi vắng: tín hiệu cũ còn sống (Case xoá để lại 'linked')
    const cha = sosCha.chaCuaLuot([r.id]).get(r.id)?.sos;
    assert(cha === 1, `đầu panel theo điểm còn lại: ${cha}`);
    const tom = sosCha.tomChaSosCuaHv(r.sid);
    if (tom?.attemptId === r.id) assert(tom.sos === 1, `panel Case: ${tom.sos}`);
  }));
  await check('Dot6-1: khối Case & phương án — người giữ Case trên dòng; có nguyên nhân mà chưa PA → "Chờ PA" (không "Chờ xác nhận PA"); chưa mô tả vẫn "Chờ mô tả Case" dù có PA', () => thu(() => {
    const r = one(`SELECT c.id cid, g.attempt_id aid FROM sos_cases c JOIN case_signals g ON g.case_id = c.id AND g.status != 'withdrawn'
      JOIN case_issues i ON i.case_id = c.id AND i.role = 'primary' WHERE c.tam = 0 AND c.status != 'done' AND c.owner_user_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = g.attempt_id AND x.status != 'removed') ORDER BY c.id LIMIT 1`);
    assert(r, 'có Case đang mở có nguyên nhân + người giữ');
    const ten = one('SELECT u.full_name t FROM sos_cases c JOIN users u ON u.id = c.owner_user_id WHERE c.id = ?', r.cid).t;
    conn.prepare(`UPDATE case_interventions SET status = 'cancelled' WHERE case_id = ?`).run(r.cid);
    const ca = () => sosCha.chaCuaLuot([r.aid], P.admin, { kemCase: true }).get(r.aid)?.cases?.find((x: any) => x.id === r.cid);
    const a = ca();
    assert(a?.trangThai === 'cho_pa' && a.nguoiGiu === ten, `Chờ PA + người giữ: ${JSON.stringify(a)}`);
    conn.prepare(`UPDATE case_interventions SET status = 'planned' WHERE case_id = ?`).run(r.cid);
    conn.prepare(`DELETE FROM case_issues WHERE case_id = ?`).run(r.cid);
    const b = ca();
    if (one('SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?', r.cid).n) assert(b?.trangThai === 'cho_mo_ta', `chưa mô tả dù có PA: ${JSON.stringify(b)}`);
  }));

  await check('Dot6-2 (SOS Mock): Mô tả Trao đổi với PH — Thiếu (cùng số "Máy báo SOS"), Overall · Target, Kỳ vọng tiếp theo, Case có người giữ, không "—"; nội dung nguồn chuông / Excel không đổi', () => thu(() => {
    const r = one(`SELECT x.id ph, x.attempt_id aid FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
      JOIN case_signals g ON g.attempt_id = x.attempt_id AND g.status != 'withdrawn' JOIN sos_cases c ON c.id = g.case_id AND c.tam = 0 AND c.owner_user_id IS NOT NULL
      WHERE x.kind = 'talk_family' AND x.status != 'removed' ORDER BY x.id LIMIT 1`);
    assert(r, 'có việc Trao đổi với PH (SOS Mock) có Case đang giữ');
    const m = phoiHop.moTaBaoPhLo(P.admin, [r.ph]).get(r.ph);
    assert(m, 'có Mô tả');
    const d = (n: string) => m.dong.find((x: any) => x.nhan === n);
    const may = phoiHop.diemSosLuot(r.aid);
    if (may?.thieu.length) assert(JSON.stringify(d('Thiếu')?.thieu.map((x: any) => ({ kn: x.kn, x: x.x }))) === JSON.stringify(may.thieu), `Thiếu cùng số Máy báo SOS: ${JSON.stringify(d('Thiếu'))} · ${JSON.stringify(may.thieu)}`);
    const tg = one('SELECT target_at_attempt t FROM assessment_attempts WHERE id = ?', r.aid).t;
    if (tg != null) assert(/· Target /.test(d('Overall')?.chu ?? ''), `Overall có Target: ${d('Overall')?.chu}`);
    const giu = all(`SELECT DISTINCT u.full_name t FROM case_signals g JOIN sos_cases c ON c.id = g.case_id JOIN users u ON u.id = c.owner_user_id
      WHERE g.attempt_id = ? AND g.status != 'withdrawn' AND c.tam = 0`, r.aid).map((x) => x.t);
    const cs = d('Case')?.con ?? [];
    assert(cs.length && giu.every((t: string) => cs.some((c: string) => c.endsWith(` · ${t}`))), `Case có người giữ: ${JSON.stringify(cs)}`);
    assert(!JSON.stringify(m.dong).includes('—'), `không "—" trong Mô tả: ${JSON.stringify(m.dong)}`);
    const nx = all(`SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND TRIM(COALESCE(comment, '')) != ''`, r.aid).length;
    if (!nx) assert(!d('Nhận xét GV'), 'không nhận xét → không dòng Nhận xét GV');
    const mot = phoiHop.noiDungNguonTvv(P.admin, r.ph);
    assert(mot && !/Case|Thiếu|Kỳ vọng tiếp theo/.test(mot), `nội dung nguồn (chuông / Excel) không đổi: ${mot}`);
  }));
  await check('Dot6-2 (kết luận FT): việc mới có MT0 Overall / kỳ vọng · Thiếu · Phương án Tutor; việc đã sinh giữ Mô tả cũ', () => thu(() => {
    const r = one(`SELECT e.student_id sid, e.class_id cid, (SELECT l.id FROM learning_cycles l WHERE l.student_id = e.student_id ORDER BY l.id DESC LIMIT 1) cy
      FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.programme_code = 'BE' WHERE e.status = 'active' AND cy IS NOT NULL ORDER BY e.id LIMIT 1`);
    assert(r, 'có HV lớp BE đang học');
    conn.prepare(`DELETE FROM tasks WHERE tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?`).run(r.sid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND kind = 'mt0'`).run(r.sid);
    /* MT0: L 3.5 · R 3 · W 3.5 · S 4 → Overall 3.5 < mốc BE 4; thiếu R −1.0 · L −0.5 · W −0.5. */
    const a = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?, ?, 0, 'mt0', ?, 'planned', ?)`)
      .run(r.cy, r.sid, r.cid, new Date().toISOString()).lastInsertRowid);
    for (const [k, b] of [['listening', 3.5], ['reading', 3], ['writing1', 3.5], ['writing2', 3.5], ['speaking', 4]]) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?,?,?)').run(a, k, b);
    kyVong.viecPhKetLuanFt(P.admin, r.cid, [{ sid: r.sid, dat: false, nguyenNhan: 'trung_tam', mon: ['reading'], lyDo: null }]);
    const note = () => one(`SELECT note FROM tasks WHERE tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?`, r.sid)?.note as string;
    const n = note();
    assert((n ?? '').includes('\n- MT0: Overall **3.5** / kỳ vọng 4\n- Thiếu: Reading **3.0** −1.0 · Listening **3.5** −0.5 · Writing **3.5** −0.5\n'), `MT0 + Thiếu: ${n}`);
    assert(/\n- Phương án: Kèm 1-1 với GV · \d+ buổi · Reading/.test(n) && !n.includes('- Kỹ năng:'), `Phương án thay dòng Kỹ năng: ${n}`);
    conn.prepare(`UPDATE tasks SET note = 'cu' WHERE tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?`).run(r.sid);
    kyVong.viecPhKetLuanFt(P.admin, r.cid, [{ sid: r.sid, dat: false, nguyenNhan: 'trung_tam', mon: ['reading', 'writing'], lyDo: null }]);
    assert(note() === 'cu', 'việc đã có không ghi lại Mô tả');
  }));
  await check('Dot6b-1: việc con SOS (Trao đổi gia đình) lẻ — Mô tả có "Nhận xét GV" như việc nhóm: chỉ kỹ năng thiếu, đủ chữ; không điểm lặp Mô tả việc chính; không nhận xét → không dòng', () => thu(() => {
    const r = one(`SELECT b.id, x.id ph, x.attempt_id aid FROM viec_bao_ph b JOIN sos_coordination_actions x ON x.id = b.phoi_hop_id AND x.kind = 'talk_family'
      JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock' ORDER BY b.id DESC`);
    assert(r, 'có việc Trao đổi với PH của tuyến SOS Mock');
    const thieu = (phoiHop.moTaBaoPhLo(P.admin, [r.ph]).get(r.ph)?.dong.find((d: any) => d.nhan === 'Thiếu')?.thieu ?? []).map((x: any) => x.skill);
    assert(thieu.length, 'lượt có kỹ năng thiếu');
    conn.prepare(`UPDATE assessment_scores SET comment = 'Nhan xet thu ' || skill WHERE attempt_id = ?`).run(r.aid);
    xoaNho();
    const m = bp.xemViecBaoPh(P.admin, r.id).bangDiem;
    assert(m && m.dong.length === 1 && m.dong[0].nhan === 'Nhận xét GV' && m.dong[0].du, `chỉ một dòng Nhận xét GV đủ chữ: ${JSON.stringify(m?.dong)}`);
    assert(m.dong[0].nhanXet.length && m.dong[0].nhanXet.every((x: any) => thieu.includes(x.kyNang.replace(/^writing[12]$/, 'writing'))), `chỉ kỹ năng thiếu ${thieu}: ${JSON.stringify(m.dong[0].nhanXet)}`);
    const coW = all(`SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill IN ('writing1', 'writing2')`, r.aid).length;
    if (thieu.includes('writing') && coW) assert(m.dong[0].nhanXet.some((x: any) => /^writing[12]$/.test(x.kyNang)), `W thiếu (N314, một kỹ năng) → nhận xét W1 / W2: ${JSON.stringify(m.dong[0].nhanXet)}`);
    conn.prepare(`UPDATE assessment_scores SET comment = NULL, nhan_xet_phu_trach = NULL WHERE attempt_id = ?`).run(r.aid);
    xoaNho();
    assert(bp.xemViecBaoPh(P.admin, r.id).bangDiem === null, 'không nhận xét → không dòng');
  }));
}
