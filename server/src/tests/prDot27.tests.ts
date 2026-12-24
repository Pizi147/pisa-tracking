/**
 * PHÉP KIỂM ĐỢT 27 — gom sửa lỗi N422, N432, N433, N434 lý do (docs/superpowers/specs/2026-12-24-dot-27-sua-gom/ke-hoach.md).
 */
export async function runPrDot27Tests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const fs = await import('node:fs'), path = await import('node:path');
  const { ROOT: REPO } = await import('../db.ts');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } finally { xoaNho(); } };

  /* ------------------------------------------------------------------ Việc 1 · lý do bỏ bước phối hợp SOS: tự gõ */
  console.log('\nĐỢT 27 — Việc 1: lý do bỏ bước phối hợp SOS gõ tay');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const dnb: any = await import('../yThuc/deNghiBo.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { resultOf, kckCuaLuot } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const CHU = 'Gia đình đã gặp GVCN tuần trước';
  const GO = { reasonCode: 'other', reasonText: CHU };
  const luot = all(`SELECT a.*, (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
     JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id) ORDER BY a.id`).find((a) => {
    const r = resultOf(a);
    return a.gvcn && r.sosLevel && !r.kckDuoi && !kckCuaLuot(a) && (d.sosCoordinationFor(a.attempt_no, r.sosLevel, null, undefined) as string[]).includes('talk_family');
  });
  assert(luot, 'seed: cần lượt Mock FT SOS có GVCN + TVV, có Trao đổi gia đình');
  /** Sinh lại việc phối hợp như lúc SOS vừa chốt, chưa có lịch thi thật. */
  const lenSos = () => {
    chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, thi_that_khong_thi = 0 WHERE id = ?', luot.cycle_id);
    for (const x of all('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', luot.id)) {
      chay('DELETE FROM meeting_phan WHERE phoi_hop_id = ?', x.id);
      chay('DELETE FROM viec_bao_ph WHERE phoi_hop_id = ?', x.id);
    }
    chay('DELETE FROM sos_coordination_actions WHERE attempt_id = ?', luot.id);
    chay("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?", luot.id);
    xoaNho();
    ph.syncSosCoordination(luot, resultOf(luot).sosLevel);
    xoaNho();
    const dong = all("SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' ORDER BY id", luot.id);
    return { cuaGv: dong.find((x) => !d.laViecTvvBaoPh(x.kind))!, tvv: get("SELECT v.* FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ? AND v.trang_thai = 'mo'", luot.id) };
  };
  const dongPh = (id: number) => get('SELECT status s, remove_reason_code c, remove_reason_text x FROM sos_coordination_actions WHERE id = ?', id);
  const buocBo = () => { xoaNho(); return (tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(luot.id) }).buoc as any[]).filter((b) => b.trangThai === 'bo').map((b) => b.chiTiet); };

  check('D27-1a · lý do gõ tay: lưu đúng chữ; thẻ duyệt, bảng Phối hợp, tuyến, việc của TVV hiện đúng chữ đó, không có "Khác"', () => thu(() => {
    const { cuaGv, tvv } = lenSos();
    dnb.deNghiBo(loadPrincipal(luot.gvcn), cuaGv.id, GO); xoaNho();
    bang(get("SELECT ly_do l FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1", cuaGv.id).l, CHU, 'thẻ duyệt');
    const v = ph.removeCoordination(P.admin, cuaGv.id, GO);
    bang([v.removeReasonLabel, dongPh(cuaGv.id)], [CHU, { s: 'removed', c: 'other', x: CHU }], 'bảng Phối hợp + dữ liệu');
    bang(buocBo(), [`Đã bỏ · ${CHU}`], 'tuyến');
    const b = bp.boViecBaoPh(P.admin, tvv.id, { lyDo: 'other', lyDoKhac: 'PH đổi số, chưa gọi được' }).bo;
    bang([b.nhan, b.chu], ['PH đổi số, chưa gọi được', 'PH đổi số, chưa gọi được'], 'việc TVV');
    assert(buocBo().includes('Đã bỏ · PH đổi số, chưa gọi được'), `tuyến việc TVV: ${JSON.stringify(buocBo())}`);
  }));

  check('D27-1b · dòng cũ mang mã chọn sẵn vẫn hiện nhãn cũ; "other" không chữ → "Khác"', () => thu(() => {
    const { cuaGv } = lenSos();
    for (const c of ['not_needed', 'family_contacted'].filter((x) => d.COORDINATION_REMOVE_REASON_LABEL[x])) bang(d.nhanLyDoBo(c, 'chữ thừa'), d.COORDINATION_REMOVE_REASON_LABEL[c], c);
    bang([d.nhanLyDoBo('other', '  '), d.nhanLyDoBo(null)], [d.COORDINATION_REMOVE_REASON_LABEL.other, null], 'thiếu chữ');
    const v = ph.removeCoordination(P.admin, cuaGv.id, { reasonCode: 'not_needed' });
    bang(v.removeReasonLabel, d.COORDINATION_REMOVE_REASON_LABEL.not_needed, 'bảng Phối hợp');
    bang(buocBo(), [`Đã bỏ · ${d.COORDINATION_REMOVE_REASON_LABEL.not_needed}`], 'tuyến');
  }));

  check('D27-1c · lý do trống hoặc chỉ khoảng trắng → 400, dữ liệu không đổi', () => thu(() => {
    const { cuaGv, tvv } = lenSos();
    for (const reasonText of ['', '   ', null]) {
      bang(ma(() => ph.removeCoordination(P.admin, cuaGv.id, { reasonCode: 'other', reasonText })), 400, 'bỏ thẳng');
      bang(ma(() => dnb.deNghiBo(loadPrincipal(luot.gvcn), cuaGv.id, { reasonCode: 'other', reasonText })), 400, 'đề nghị bỏ');
      bang(ma(() => bp.boViecBaoPh(P.admin, tvv.id, { lyDo: 'other', lyDoKhac: reasonText })), 400, 'việc TVV');
    }
    bang([dongPh(cuaGv.id).s, get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', tvv.id).t], ['pending', 'mo'], 'trạng thái');
    assert(!get("SELECT 1 x FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND trang_thai = 'cho' AND doi_tuong_id = ?", cuaGv.id), 'có thẻ duyệt');
  }));

  /* ------------------------------------------------------------------ Việc 2 · Lịch sử Case ghi tuần HV thi */
  console.log('\nĐỢT 27 — Việc 2: mốc Case ghi tuần HV thi kèm tuần gốc');
  const cases: any = await import('../cases/cases.ts');
  const week: any = await import('../platform/week.ts');
  const T2 = week.mondayOf(TODAY) as string;
  const ky = (ngay: string) => week.ensurePeriod(ngay).id as number;
  const caseMt = get(`SELECT sc.*, m.id AS moc, m.attempt_id AS luot FROM sos_cases sc JOIN case_milestones m ON m.case_id = sc.id AND m.kind = 'opened' JOIN assessment_attempts a ON a.id = m.attempt_id AND a.kind = 'mock'
    WHERE (SELECT COUNT(*) FROM attempt_skills k WHERE k.attempt_id = a.id) = 4 ORDER BY sc.id LIMIT 1`);
  assert(caseMt, 'seed: cần Case MT có mốc mở gắn lượt đủ bốn kỹ năng');
  /** Lượt gốc W1, đang xếp `tuan`; kỹ năng Case `kn`, tuần riêng từng kỹ năng `rieng`; mốc đầu đổi loại `loai`. */
  const mocCua = (kn: string, goc: string, tuan: string, rieng: Record<string, string> = {}, loai = 'repeat') => {
    chay('UPDATE sos_cases SET category = ?, topic = ? WHERE id = ?', kn, kn, caseMt.id);
    chay('UPDATE assessment_attempts SET planned_period_id = ?, tuan_goc_id = ? WHERE id = ?', ky(tuan), ky(goc), caseMt.luot);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) chay('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = ?', ky(rieng[k] ?? tuan), caseMt.luot, k);
    chay('UPDATE case_milestones SET kind = ? WHERE id = ?', loai, caseMt.moc);
    xoaNho();
    const m = (cases.milestonesOf(caseMt.id) as any[]).find((x) => x.id === caseMt.moc);
    return [m.tuanThi, m.tuanGoc];
  };
  const [W1, W2, W3] = [T2, addDays(T2, 7), addDays(T2, 14)];
  check('D27-2a · Speaking thi bù tuần khác tuần gốc → mốc trả đúng hai tuần (cả mốc mở và mốc chưa đạt tiếp)', () => thu(() => {
    bang(mocCua('speaking', W1, W1, { speaking: W2 }), [W2, W1], 'thi bù Speaking');
    bang(mocCua('speaking', W1, W1, { speaking: W2 }, 'opened'), [W2, W1], 'mốc mở');
    bang(mocCua('speaking', W1, W3, { speaking: W2 }, 'passed'), [null, null], 'mốc khác không đổi cách ghi');
  }));
  check('D27-2b · W1 / W2 lấy tuần của Writing', () => thu(() => {
    for (const k of ['writing1', 'writing2']) bang(mocCua(k, W1, W1, { writing: W3, speaking: W2 }), [W3, W1], k);
  }));
  check('D27-2c · không dời → tuanGoc null; mốc không gắn lượt → không có tuần thi', () => thu(() => {
    bang(mocCua('listening', W1, W1, { speaking: W2 }), [W1, null], 'không dời');
    chay('UPDATE case_milestones SET attempt_id = NULL WHERE id = ?', caseMt.moc);
    const m = (cases.milestonesOf(caseMt.id) as any[]).find((x) => x.id === caseMt.moc);
    bang([m.tuanThi, m.tuanGoc, m.occurredOn], [null, null, get('SELECT occurred_on o FROM case_milestones WHERE id = ?', caseMt.moc).o], 'không gắn lượt');
  }));
  check('D27-2d · không còn chữ "trượt lại" trong t(…) ở web và shared, kể cả bảng dịch', () => {
    const quet = (dir: string): string[] => fs.readdirSync(path.join(REPO, dir), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);
    const sot = [...quet('web/src'), ...quet('shared')].filter((f) => /\bt\((['"`])(?:(?!\1).)*rượt lại/.test(doc(f)) || (f.includes('i18n/en') && /^\s*'[^']*rượt lại/m.test(doc(f))));
    bang(sot, [], 'tệp còn chữ');
  });

  /* ------------------------------------------------------------------ Việc 3 · việc nào ra việc nấy */
  console.log('\nĐỢT 27 — Việc 3: Trao đổi với PH đã xong chỉ hiện nội dung cùng loại');
  /** Hai việc đã xong ghi chung một lần gọi PH (như dữ liệu trước N280): `nguon` = cột nguồn từng việc. */
  const ghiChung = (nguon: Record<string, unknown>[]) => {
    const luc = `${TODAY}T03:00:00.000Z`;
    return nguon.map((o) => {
      const cot = { student_id: luot.student_id, nhan: 'Thử D27', han: TODAY, trang_thai: 'xong', tao_luc: luc, ...o };
      const id = Number(chay(`INSERT INTO viec_bao_ph (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`, ...Object.values(cot)).lastInsertRowid);
      chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'Đã báo mẹ HV cả hai việc', ?, ?)`, id, TODAY, P.admin.userId, luc);
      return id;
    });
  };
  const ndCua = (id: number) => { xoaNho(); return (bp.xemViecBaoPh(P.admin, id).noiDung as any[]).map((x) => x.id); };
  const viecHop = () => { lenSos(); return Number(chay(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 0, 'done', ?)`, luot.id, luot.student_id, TODAY).lastInsertRowid); };
  check('D27-3a · vi phạm + Meeting SOS ghi chung một lần → mở từng việc không thấy nội dung của việc kia', () => thu(() => {
    const [vp, hop] = ghiChung([{}, { phoi_hop_id: viecHop() }]);
    const loai = (id: number) => bp.loaiHang(get('SELECT v.*, x.kind ph_kind FROM viec_bao_ph v LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE v.id = ?', id));
    assert(loai(vp) !== loai(hop), `tiền đề: hai loại khác nhau — ${loai(vp)}`);
    bang([ndCua(vp), ndCua(hop)], [[], []], 'nội dung');
  }));
  check('D27-3b · hai việc cùng loại vẫn gộp (N238), việc khác loại ghi cùng lần không lẫn vào', () => thu(() => {
    const [a, b, hop] = ghiChung([{}, {}, { phoi_hop_id: viecHop() }]);
    bang([ndCua(a), ndCua(b), ndCua(hop)], [[a, b], [a, b], []], 'nội dung');
  }));
}
