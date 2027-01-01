/**
 * PHÉP KIỂM ĐỢT 85b (giảm bước đọc, lượt 3) — mỗi chỗ viết lại câu một phép: kết quả = cách tính cũ (câu cũ chép vào đây) trên dữ liệu mẫu + ca biên.
 *  (1) lần quay lại: một cột JSON = hai câu cũ · (2) gửi lại vi phạm · (3) ngày Case hết PA · (4) hạn đặt tay việc Bàn giao · (5) PA của Case ở Đã xong
 *  (6) lần Thêm PA · (7) chấm đủ tuần mới là xong · (8) Báo cáo PH đã xong · (9) điểm Đầu vào của HV · (10) HV cần chú ý không đọc bước phối hợp.
 */
export async function runPrDot85bTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const DM: any = await import('../../../shared/domain/index.ts');
  const { HET_PA_SQL, LA_CASE_MT }: any = await import('../cases/sosState.ts');
  const { HAN_TAY_BG_SQL, MOC_HAN_LENH_SQL }: any = await import('../worklist/khungViec.ts');
  const { COT_LAN_THEM_PA, lanThemPa }: any = await import('../phanTich/lanThemPa.ts');
  const { tuPa, viecXongCua }: any = await import('../phanTich/viecDaXong.ts');
  const { trangThaiYThuc }: any = await import('../yThuc/trangThai.ts');
  const { viecBcPhXong, viecBaoCaoPhGv }: any = await import('../classes/xuatBaoCaoPh.ts');
  const { danhSachHocVienLop }: any = await import('../classes/hocVienLop.ts');
  const { MT0_DAU_VAO_SQL }: any = await import('../loTrinh/dauVao.ts');
  const { dangSos }: any = await import('../classes/hocVienSos.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 85b · đọc ít bước, kết quả giữ nguyên');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const js = (x: unknown) => JSON.stringify(x);
  const gio = (n: number, h = '03') => `${addDays(TODAY, n)}T${h}:00:00.000Z`;
  /** PA của mọi Case: xoay qua mọi trạng thái × quy chế × loại × ngày, có Case mất hết PA. */
  const tronPa = () => {
    const st = ['planned', 'started', 'completed', 'cancelled', 'completed'], ly = [null, 'done', 'het_moc', 'doi_pa'];
    for (const [i, r] of all('SELECT id, case_id FROM case_interventions ORDER BY id').entries()) {
      const s = r.case_id % 3 ? st[(i * 7 + r.case_id) % 5] : i % 2 ? 'completed' : 'cancelled';
      run(`UPDATE case_interventions SET status = ?, preset = ?, completed_date = ?, closed_reason = ?, confirmed_at = ?, created_at = ? WHERE id = ?`, s, i % 4 ? 1 : 0, s === 'completed' ? addDays(TODAY, -(i % 9)) : null,
        s === 'completed' ? ly[i % 4] : null, i % 5 ? gio(-(i % 6)) : null, gio(-(i % 11) - 2, `0${i % 9}`), r.id);
    }
    const ds = all('SELECT id FROM sos_cases ORDER BY id').map((r) => r.id as number);
    for (const id of ds.filter((_, i) => i % 9 === 0)) { const x = all('SELECT id FROM case_interventions WHERE case_id = ?', id); for (const y of x) run('UPDATE case_interventions SET case_id = ? WHERE id = ?', ds.find((z) => z !== id && z % 2)!, y.id); }
    return ds.length;
  };

  check('ĐỢT 85b (1) · ngày + giờ HV quay lại đọc một lần = hai câu cũ; HV chưa từng quay lại = trống', () => {
    const cu = all(`SELECT s.id, ${DM.LAN_QUAY_LAI_SQL('s.id')} AS ngay, ${DM.LAN_QUAY_LAI_SQL('s.id', 'created_at')} AS luc, ${DM.LAN_QUAY_LAI_SQL('s.id', 'ca_hai')} AS ca FROM students s`);
    assert(cu.length > 10 && cu.every((r) => js([r.ngay, r.luc]) === r.ca), `lệch: ${js(cu.find((r) => js([r.ngay, r.luc]) !== r.ca))}`);
  });

  check('ĐỢT 85b (1b) · HV quay lại hai lần (ngày ghi lùi): lấy ngày lớn nhất và giờ ghi lớn nhất, như cũ', thu(() => {
    const s = all("SELECT student_id AS id FROM enrollments WHERE status = 'active' ORDER BY id LIMIT 1")[0].id as number;
    run("DELETE FROM journey_events WHERE student_id = ? AND event_type IN ('pause', 'finish', 'resume')", s);
    for (const [loai, ngay, luc] of [['pause', -12, -12], ['resume', -9, -1], ['pause', -6, -6], ['resume', -3, -3]] as const) {
      run('INSERT INTO journey_events (student_id, event_type, title, event_date, created_at) VALUES (?, ?, ?, ?, ?)', s, loai, loai, addDays(TODAY, ngay), gio(luc));
    }
    const r = all(`SELECT ${DM.LAN_QUAY_LAI_SQL('s.id')} AS ngay, ${DM.LAN_QUAY_LAI_SQL('s.id', 'created_at')} AS luc, ${DM.LAN_QUAY_LAI_SQL('s.id', 'ca_hai')} AS ca FROM students s WHERE s.id = ?`, s)[0];
    assert(r.ca === js([r.ngay, r.luc]) && r.ngay === addDays(TODAY, -3) && r.luc === gio(-1), js(r));
  }));

  check('ĐỢT 85b (3) · ngày Case hết PA = câu cũ, mọi trạng thái PA, Case không PA, Case mất hết PA', thu(() => {
    const n = tronPa(), moi = HET_PA_SQL('sc') as string;
    const trong = moi.slice(moi.indexOf('(SELECT CASE WHEN COUNT(*) > 0 AND ('), moi.lastIndexOf(' END'));
    const cu = trong.replace('CASE WHEN COUNT(*) > 0 AND (', "CASE WHEN SUM(iv_h.status IN ('planned', 'started')) = 0 AND (");
    assert(cu !== trong, 'không dựng lại được câu cũ');
    const r = all(`SELECT sc.id, ${moi} AS moi, ${cu} AS cu FROM sos_cases sc`), sai = r.filter((x) => x.moi !== x.cu);
    assert(r.length === n && !sai.length && r.some((x) => x.cu) && r.some((x) => !x.cu), `${n} Case, lệch ${sai.length}: ${js(sai[0])}`);
  }));

  check('ĐỢT 85b (4) · hạn đặt tay việc Bàn giao = câu cũ: chưa đặt, đặt trước, đặt sau quyết định, không có lịch sử hạn', () => {
    const l = `(SELECT 1 AS id, '2026-10-05T00:00:00.000Z' AS tao_luc)`;
    for (const loai of ['ban_giao', 'ban_giao_mon']) for (const han of [null, '2026-10-20']) for (const luc of [null, '2026-10-01T00:00:00.000Z', '2026-10-09T00:00:00.000Z']) {
      const nguon = `FROM (SELECT -5 AS id, ? AS han_chon) v, ${l} l`, thay = (s: string) => s.replace(/FROM viec_han_lan h_/g, 'FROM (SELECT ? AS loai, -5 AS viec_id, ? AS luc) h_');
      const moi = thay(HAN_TAY_BG_SQL(loai, 'v', 'l')), cu = thay(`CASE WHEN ${MOC_HAN_LENH_SQL('l')} > (SELECT MAX(h_.luc) FROM viec_han_lan h_ WHERE h_.loai = '${loai}' AND h_.viec_id = v.id) THEN NULL ELSE v.han_chon END`);
      const r = all(`SELECT ${moi} AS moi ${nguon}`, loai, luc, han)[0].moi, c = all(`SELECT ${cu} AS cu ${nguon}`, loai, luc, han)[0].cu;
      assert(r === c && c === (han && luc !== '2026-10-01T00:00:00.000Z' ? han : null), `${loai} ${han} ${luc}: mới ${r}, cũ ${c}`);
    }
  });

  check('ĐỢT 85b (5) · PA của Case ở Đã xong đọc một lần = bốn câu cũ (xác nhận cuối, đúng PA, PA đầu, có PA quy chế)', thu(() => {
    tronPa();
    const q = "iv.case_id = sc.id AND iv.preset = 1 AND iv.kind != 'bo_tro'";
    const r = all(`SELECT sc.id, (SELECT json_group_array(json_array(iv.id, iv.preset, iv.kind, iv.confirmed_at, iv.created_at)) FROM case_interventions iv WHERE iv.case_id = sc.id) AS pas,
        (SELECT MAX(iv.confirmed_at) FROM case_interventions iv WHERE ${q}) AS xnpa, (SELECT iv.id FROM case_interventions iv WHERE ${q} ORDER BY iv.confirmed_at DESC, iv.id DESC LIMIT 1) AS pa,
        (SELECT MIN(iv.created_at) FROM case_interventions iv WHERE iv.case_id = sc.id) AS dau, EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.preset = 1) AS qc,
        COALESCE(a.kind = 'mock', 0) AS mt, ${LA_CASE_MT('sc')} AS mtCu
      FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id`);
    const sai = r.filter((x) => js(tuPa(x.pas)) !== js({ xnpa: x.xnpa, xnpaPa: x.pa, paDau: x.dau, coQc: !!x.qc }) || x.mt !== x.mtCu);
    assert(!sai.length && r.some((x) => x.xnpa) && r.some((x) => x.pa && !x.xnpa) && r.some((x) => !x.dau), `lệch ${sai.length}/${r.length}: ${js(sai[0] && [tuPa(sai[0].pas), sai[0]])}`);
  }));

  check('ĐỢT 85b (6) · lần Thêm PA của Case: bỏ đọc Case không có PA người thêm = câu cũ', thu(() => {
    tronPa();
    const moi = COT_LAN_THEM_PA as string, cu = moi.replace('EXISTS (SELECT 1 FROM case_interventions ik WHERE ik.case_id = sc.id AND ik.preset = 0) AND ', '');
    assert(cu !== moi, 'không dựng lại được câu cũ');
    const doc = (cot: string) => all(`SELECT sc.id, sc.created_at, sc.detected_at, sc.urgency, sc.sos_level, sc.kck, sc.han_them_pa, EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.preset = 1) AS co_qc,
        (SELECT MIN(iv.created_at) FROM case_interventions iv WHERE iv.case_id = sc.id) AS pa_dau, ${cot} FROM sos_cases sc ORDER BY sc.id`);
    const a = doc(moi), b = doc(cu), ra = b.map((r) => lanThemPa(r));
    assert(js(a.map((r) => lanThemPa(r))) === js(ra) && ra.some((x) => x.length) && a.some((r, i) => !r.cac_pa && b[i].cac_pa), `${ra.flat().length} lần, bỏ đọc ${a.filter((r, i) => !r.cac_pa && b[i].cac_pa).length} Case`);
  }));

  check('ĐỢT 85b (7) · Chấm ở Đã xong: còn một ô chưa xong (kể cả ô hạn khác ngày) thì chưa xong; đủ ô thì một dòng đủ bài', thu(() => {
    const o = all(`SELECT n.nguoi, n.tuan, a.class_id AS lop, a.kind, n.s_cheo, COUNT(*) AS so, MIN(n.id) AS mot FROM nghia_vu n JOIN assessment_attempts a ON a.id = CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)
      WHERE n.loai = 'bai' AND n.khong_tinh IS NULL AND n.tuan IS NOT NULL AND n.han >= ? GROUP BY 1, 2, 3, 4, 5 HAVING COUNT(*) > 1 ORDER BY so DESC LIMIT 1`, addDays(TODAY, -20))[0];
    assert(!!o, 'dữ liệu mẫu cần một nhóm chấm nhiều ô');
    const trongNhom = `nguoi = ? AND tuan = ? AND loai = 'bai'`, w = { tu: addDays(TODAY, -7), den: TODAY };
    run(`UPDATE nghia_vu SET xong_luc = NULL WHERE loai = 'bai'`);
    run(`UPDATE nghia_vu SET xong_luc = ? WHERE ${trongNhom}`, `${addDays(TODAY, -2)} 09:00`, o.nguoi, o.tuan);
    const dem = () => { xoaNho(); return (viecXongCua(P.admin, w, [o.nguoi]) as any[]).filter((v) => v.group === 'score' && v.classId === o.lop); };
    const du = dem();
    run('UPDATE nghia_vu SET xong_luc = NULL, han = ? WHERE id = ?', addDays(TODAY, 30), o.mot);
    const thieu = dem();
    run('UPDATE nghia_vu SET xong_luc = ? WHERE id = ?', `${addDays(TODAY, -40)} 09:00`, o.mot);
    const cu = dem();   // ô đó xong từ trước khoảng đang xem: nhóm vẫn đủ
    assert(du.length > 0 && thieu.length < du.length && cu.length === du.length, `đủ ${du.length}, thiếu một ô ${thieu.length}, ô xong từ lâu ${cu.length}`);
  }));

  check('ĐỢT 85b (8) · Báo cáo PH đã xong: đủ mọi phần của mình mới có; bỏ một phần thì mất, phần của người khác không tính', thu(() => {
    const w = { tu: addDays(TODAY, -3), den: TODAY }, lop = all('SELECT id FROM classes').map((r) => r.id as number), ai = all('SELECT id FROM users').map((r) => r.id as number);
    const mo = viecBaoCaoPhGv([{ userId: 0, assignments: [], lopCu: lop }], TODAY, '', { tatCa: new Set(lop) }) as any[];
    const v = mo.find((x) => x.phan.length && x.soEm) as any; assert(!!v, 'dữ liệu mẫu cần một việc Báo cáo PH đang mở');
    const xong = () => { xoaNho(); return (viecBcPhXong({ userId: 0, assignments: [], lopCu: [] }, ai, TODAY, () => '', w, lop) as any[]).filter((x) => x.userId === v.userId && x.classId === v.classId && x.dot === v.dot).length; };
    const em = all("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active'", v.classId).map((r) => r.id as number), cot = all('PRAGMA table_info(bao_cao_ph)');
    for (const s of em) for (const ph of v.phan) {
      run('DELETE FROM bao_cao_ph WHERE student_id = ? AND dot = ? AND phan = ?', s, v.dot, ph);
      const d: any = { student_id: s, class_id: v.classId, dot: v.dot, phan: ph, du: 1, sua_luc: gio(-1), sua_boi: v.userId };
      const ds = cot.filter((c) => c.name in d || (c.notnull && c.dflt_value === null && !c.pk));
      run(`INSERT INTO bao_cao_ph (${ds.map((c) => c.name).join(', ')}) VALUES (${ds.map(() => '?').join(', ')})`, ...ds.map((c) => d[c.name] ?? (c.type === 'INTEGER' ? 0 : '{}')));
    }
    const du = xong();
    run('UPDATE bao_cao_ph SET du = 0 WHERE class_id = ? AND dot = ? AND phan = ?', v.classId, v.dot, v.phan[0]);
    assert(du === 1 && xong() === 0, `đủ: ${du}, thiếu một phần: ${xong()}`);
  }));

  check('ĐỢT 85b (9) · Học viên & Lớp: mỗi HV một dòng, lượt Đầu vào và điểm của lượt đó = hai câu cũ', thu(() => {
    /* Dữ liệu mẫu không có MT0 trong lộ trình: cho lượt có điểm đầu tiên của vài lộ trình làm MT0. */
    run(`UPDATE assessment_attempts SET kind = 'mt0' WHERE id IN (SELECT MIN(a.id) FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active' AND cy.route IS NOT NULL
      WHERE a.status != 'cancelled' AND EXISTS (SELECT 1 FROM assessment_scores b WHERE b.attempt_id = a.id AND b.band IS NOT NULL) AND a.student_id % 2 = 0 GROUP BY a.cycle_id)`);
    const r = all(`SELECT e.id AS gd, mt0.id AS moi, (SELECT json_group_object(b.skill, b.band) FROM assessment_scores b WHERE b.attempt_id = COALESCE(mt0.id, cy.baseline_attempt_id)) AS diem,
        ${MT0_DAU_VAO_SQL('cy')} AS cu, (SELECT json_group_object(b.skill, b.band) FROM assessment_scores b WHERE b.attempt_id = COALESCE(${MT0_DAU_VAO_SQL('cy')}, cy.baseline_attempt_id)) AS diemCu
      FROM enrollments e LEFT JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' LEFT JOIN assessment_attempts mt0 ON mt0.id = ${MT0_DAU_VAO_SQL('cy')}`);
    assert(r.every((x) => x.moi === x.cu && x.diem === x.diemCu) && r.some((x) => x.cu), `lệch: ${js(r.find((x) => x.moi !== x.cu || x.diem !== x.diemCu))}`);
    xoaNho(); const kq = danhSachHocVienLop(P.admin, { phamVi: 'tat-ca' }), hv = kq.hocVien.map((h: any) => h.id as number) as number[], lop = js(kq.rows.map((l: any) => l.id));
    const can = all(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.status = 'active' AND s.archived_at IS NULL AND e.class_id IN (SELECT value FROM json_each(?))`, lop).map((x) => x.id as number);
    const xep = (ds: number[]) => js([...ds].sort((x, y) => x - y));
    assert(hv.length > 10 && xep(hv) === xep(can), `bảng ${hv.length} dòng, cần ${can.length}`);
  }));

  check('ĐỢT 85b (10) · Đang SOS không đọc bước phối hợp = bảng đầy đủ, chỉ khác cột Phối hợp', () => {
    xoaNho(); const du = dangSos(P.admin, { phamVi: 'tat-ca' }); xoaNho(); const gon = dangSos(P.admin, { phamVi: 'tat-ca' }, true);
    assert(du.rows.length > 0 && gon.rows.every((r: any) => r.phoiHop === null) && js(du.rows.map((r: any) => ({ ...r, phoiHop: null }))) === js(gon.rows), `${du.rows.length} dòng`);
  });

  check('ĐỢT 85b (2) · giờ GV gửi lại vi phạm: chỉ lần đã sửa / giữ nguyên / người trả rút; chưa có lần trả lại nào = trống', thu(() => {
    const cot = all('PRAGMA table_info(vi_pham_tra_lai)');
    const them = (d: any) => { const ds = cot.filter((c) => c.name in d || (c.notnull && c.dflt_value === null && !c.pk));
      run(`INSERT INTO vi_pham_tra_lai (${ds.map((c) => c.name).join(', ')}) VALUES (${ds.map(() => '?').join(', ')})`, ...ds.map((c) => (c.name in d ? d[c.name] : c.type === 'INTEGER' ? P.admin.userId : gio(-5)))); };
    run('DELETE FROM vi_pham_tra_lai'); run(`UPDATE violations SET khong_xu_ly_luc = NULL, yeu_cau_xu_ly = 1, chi_nhac = 0`); run('DELETE FROM measure_violations');
    const vp = all('SELECT id, student_id AS sid FROM violations ORDER BY id'), ids = [...new Set(vp.map((v) => v.sid as number))];
    const doc = () => { xoaNho(); return js([...trangThaiYThuc(ids)]); }, dat = (d: any) => { run('DELETE FROM vi_pham_tra_lai'); for (const v of vp) them({ violation_id: v.id, student_id: v.sid, xong_luc: gio(0), ...d }); return doc(); };
    const trong = doc();
    assert(vp.length > 0 && dat({ trang_thai: 'rut', ket_qua: null, xong_boi: null }) === trong, 'máy rút không phải lần gửi lại');
    const sua = dat({ trang_thai: 'xong', ket_qua: 'da_sua', xong_boi: P.admin.userId });
    assert(sua !== trong, 'GV gửi lại thì hạn xử lý tính lại');
    assert(dat({ trang_thai: 'rut', ket_qua: null, xong_boi: P.admin.userId }) === sua, 'người trả rút = như gửi lại');
  }));
}
