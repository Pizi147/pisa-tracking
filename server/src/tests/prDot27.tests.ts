/**
 * PHÉP KIỂM ĐỢT 27 — gom sửa lỗi N422, N432, N433, N434 lý do (docs/superpowers/specs/2026-12-24-dot-27-sua-gom/ke-hoach.md).
 */
export async function runPrDot27Tests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const fs = await import('node:fs'), path = await import('node:path'), cp = await import('node:child_process');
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
  check('D27-2e · tuần gốc muộn hơn tuần thi (lượt dời lên sớm) → không ghi tuần gốc', () => thu(() => {
    bang(mocCua('listening', W3, W1), [W1, null], 'cả lượt dời lên');
    bang(mocCua('speaking', W2, W2, { speaking: W1 }), [W1, null], 'Speaking thi trước');
  }));
  check('D27-2d · không còn chữ "trượt lại" trong t(…) ở web và shared, kể cả bảng dịch', () => {
    const quet = (dir: string): string[] => fs.readdirSync(path.join(REPO, dir), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);
    const sot = [...quet('web/src'), ...quet('shared')].filter((f) => /\bt\((['"`])(?:(?!\1).)*rượt lại/.test(doc(f)) || (f.includes('i18n/en') && /^\s*'[^']*rượt lại/m.test(doc(f))));
    bang(sot, [], 'tệp còn chữ');
  });

  /* ------------------------------------------------------------------ Việc 3 · việc nào ra việc nấy */
  console.log('\nĐỢT 27 — Việc 3: Trao đổi với PH đã xong chỉ hiện việc đang mở (N572)');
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
  const ndCua = (id: number) => { xoaNho(); const v = bp.xemViecBaoPh(P.admin, id); return ['noiDung' in v, v.id, v.lan.length]; };
  const viecHop = () => { lenSos(); return Number(chay(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, 'cx_meeting_student', 0, 'done', ?)`, luot.id, luot.student_id, TODAY).lastInsertRowid); };
  check('D27-3a · vi phạm + Meeting SOS ghi chung một lần → mở từng việc không thấy nội dung của việc kia', () => thu(() => {
    const [vp, hop] = ghiChung([{}, { phoi_hop_id: viecHop() }]);
    const loai = (id: number) => bp.loaiHang(get('SELECT v.*, x.kind ph_kind FROM viec_bao_ph v LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE v.id = ?', id));
    assert(loai(vp) !== loai(hop), `tiền đề: hai loại khác nhau — ${loai(vp)}`);
    bang([ndCua(vp), ndCua(hop)], [[false, vp, 1], [false, hop, 1]], 'nội dung');
  }));
  check('D27-3b · hai việc cùng loại ghi chung một lần từ trước: mỗi việc một khung (N572 thay N238), lần báo cũ vẫn đọc được ở từng việc', () => thu(() => {
    const [a, b, hop] = ghiChung([{}, {}, { phoi_hop_id: viecHop() }]);
    bang([ndCua(a), ndCua(b), ndCua(hop)], [[false, a, 1], [false, b, 1], [false, hop, 1]], 'nội dung');
  }));

  /* ------------------------------------------------------------------ Việc 5 · sửa kết quả PA có Hoàn tác */
  console.log('\nĐỢT 27 — Việc 5: hoàn tác một lần SỬA kết quả PA trả về bản trước');
  const GV = P.lrTeacher, LOP = get("SELECT id FROM classes WHERE code = 'MB FT 101'").id as number;
  /** Case GV báo + PA Tutor đang chạy, tới kỳ ghi, đã có một lần ghi 2 dòng Tutor. */
  const paDaGhi = () => {
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at)
      VALUES ('PISA-D27-5', 'Hoc vien D27', 'hoc vien d27', (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`, LOP, TODAY).lastInsertRowid);
    chay("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)", sid, LOP, addDays(TODAY, -30), TODAY);
    chay("INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', ?, 'active', ?)", sid, addDays(TODAY, -30), TODAY);
    const caseId = cases.reportIssue(GV, { studentId: sid, topic: 'listening', title: 'Nghe sót số liệu', summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `d27-5-${sid}` }).id as number;
    const r = cases.recordIntervention(GV, caseId, { kind: 'tutor', description: 'Tutor Listening 1-1', soBuoi: null, status: 'started', startedDate: addDays(TODAY, -7) });
    const iv = Math.max(...r.interventions.map((i: any) => i.id));
    chay('UPDATE case_interventions SET action_due = ? WHERE id = ?', addDays(TODAY, 1), iv);
    xoaNho();
    cases.updateResult(GV, iv, { decision: 'keep', outcome: 'improved', note: 'Hai buổi tutor, đúng thêm 3 câu', remainingIssue: 'Số có hai chữ số', observedOn: TODAY, soBuoi: 2, buoiDuKien: 3,
      buoi: [{ tutor: 'Cô Hà', nhanXet: 'Chữa Section 3 điền bảng, đúng 9/13', soBuoi: 1, danhGia: 4 }, { tutor: 'Thầy Nam', nhanXet: 'Nghe lại Part 2, chép chính tả', soBuoi: 1 }] });
    xoaNho();
    return iv as number;
  };
  const lanMoi = (iv: number) => get('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', iv).id as number;
  /** Mọi thứ của lần ghi mà người dùng thấy: dòng ghi, dòng Tutor, PA, Case, số lần ghi, mốc Hành trình. Bỏ id và giờ máy ghi. */
  const chup = (iv: number) => {
    xoaNho();
    const bo = (r: any) => Object.fromEntries(Object.entries(r).filter(([k]) => !['id', 'followup_id', 'created_at', 'updated_at', 'ghi_luc'].includes(k)));
    const f = lanMoi(iv);
    return { f: bo(get('SELECT * FROM case_followups WHERE id = ?', f)), buoi: all('SELECT * FROM case_followup_buoi WHERE followup_id = ? ORDER BY buoi_so', f).map(bo),
      iv: bo(get('SELECT * FROM case_interventions WHERE id = ?', iv)), tt: get('SELECT c.status s FROM sos_cases c JOIN case_interventions i ON i.case_id = c.id WHERE i.id = ?', iv).s,
      n: get('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?', iv).n, ht: get("SELECT detail FROM journey_events WHERE ref_table = 'case_followups' AND ref_id = ?", f)?.detail };
  };
  /** Như web: mở form Sửa → gửi bản mới → bấm Hoàn tác (Đợt 39b: `POST /interventions/:id/hoan-tac-sua`, chỉ người vừa sửa). */
  const suaRoiHoanTac = (moi: Record<string, unknown>, nguoi = GV) => {
    const iv = paDaGhi(), truoc = chup(iv);
    const g = cases.moSuaKetQua(GV, lanMoi(iv));
    const than = { decision: g.giaTri.decision, outcome: g.giaTri.outcome, note: g.giaTri.note, observedOn: TODAY, soBuoi: 2, buoiDuKien: 3, buoi: g.giaTri.buoi, ...moi };
    cases.suaKetQua(nguoi, g.followupId, than);
    const giua = chup(iv);
    assert(JSON.stringify(giua) !== JSON.stringify(truoc), 'tiền đề: bản sửa phải khác bản trước');
    cases.hoanTacSuaKetQua(nguoi, iv);
    bang(chup(iv), truoc, 'sau Hoàn tác');
    return giua;
  };
  check('D27-5a · sửa chữ rồi Hoàn tác → dòng ghi, dòng Tutor, PA, Hành trình y như trước', () => thu(() => {
    suaRoiHoanTac({ note: 'Bản sửa nhầm của tuần này', remainingIssue: undefined, soBuoi: 1, buoiDuKien: null, buoi: [{ tutor: 'Cô Mai', nhanXet: 'Bản sửa nhầm của tuần này', soBuoi: 1 }] });
  }));
  check('D27-5b · đổi kết quả / quyết định rồi Hoàn tác → kết quả, hạn kỳ kế, dòng Tutor về như trước, không thêm lần ghi', () => {
    thu(() => bang(suaRoiHoanTac({ outcome: 'unchanged' }).f.outcome, 'unchanged', 'đổi kết quả'));
    thu(() => bang(suaRoiHoanTac({ decision: 'end', completedOn: TODAY }, P.mbManager).iv.status, 'completed', 'đổi thành Kết thúc PA'));
  });
  check('D27-5c · Điều chỉnh, Thay PA, Xin hỗ trợ cũng hoàn tác được (Đợt 39b); web gọi một đường cho mọi lần sửa', () => {
    thu(() => bang(suaRoiHoanTac({ decision: 'adjust', decisionNote: 'Giảm còn một buổi', adjust: { description: 'Học Tutor, tập trung nối âm' } }).f.next_step, 'adjust', 'Điều chỉnh'));
    thu(() => bang(suaRoiHoanTac({ decision: 'replace', decisionNote: 'Đổi sang tự học', newPlan: { kind: 'self_study', description: 'Nghe chép 15 phút mỗi ngày' } }).iv.status, 'completed', 'Thay PA'));
    thu(() => bang(suaRoiHoanTac({ decision: 'ask_manager', decisionNote: 'Nhờ Head gọi phụ huynh' }).f.next_step, 'ask_manager', 'Xin hỗ trợ'));
    assert(/`\/interventions\/\$\{pa\.id\}\/hoan-tac-sua`/.test(doc('web/src/modules/cases/CapNhatTuan.tsx')), 'web gọi đường hoàn tác lần sửa');
  });

  /* ------------------------------------------------------------------ Việc 6 · trả MT nhập nhầm sang lớp mới về lớp lúc thi */
  console.log('\nĐỢT 27 — Việc 6: trả bài nhập nhầm về lớp cũ, điểm vẫn hiện ở lớp mới');
  const TB: any = await import('../ops/traBaiVeLopCu.ts');
  const hs: any = await import('../students/students.ts');
  const { bangTheoLuot } = await import('../cham/diemTheoLuot.ts') as any;
  const { studentProfile } = await import('../students/profile.ts') as any;
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const GVCN_LOP = (l: string) => `(SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = ${l} AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1)`;
  /* Hai HV cùng lớp FT, MỌI bài MT của hai bạn đã chấm xong trước tuần này; lớp đích cùng lộ trình, cùng chi nhánh. */
  const ung = all(`SELECT a.id, a.student_id sid, a.class_id lop, a.attempt_no so, c.code, c.route, c.branch_id cn, ${GVCN_LOP('c.id')} gvcn FROM assessment_attempts a
      JOIN classes c ON c.id = a.class_id AND c.status = 'active' AND c.route IS NOT NULL
      JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
     WHERE a.kind = 'mock' AND a.status = 'done' AND a.lich_su = 0 AND a.o_cho_tu IS NULL
       AND NOT EXISTS (SELECT 1 FROM attempt_skills k JOIN report_periods r ON r.id = k.planned_period_id WHERE k.attempt_id = a.id AND r.week_start >= ?) ORDER BY a.id`, d.mondayOfDate(TODAY));
  const cap = ung.flatMap((x) => {
    const y = ung.find((z) => z.lop === x.lop && z.sid !== x.sid);
    const dich = y && x.gvcn && get(`SELECT c.id, c.code, ${GVCN_LOP('c.id')} gvcn FROM classes c WHERE c.status = 'active' AND c.route = ? AND c.branch_id = ? AND c.id != ? AND ${GVCN_LOP('c.id')} IS NOT NULL ORDER BY c.id LIMIT 1`, x.route, x.cn, x.lop);
    return dich ? [{ a: x, b: y, dich }] : [];
  })[0];
  assert(cap, 'seed: cần hai HV cùng lớp FT có MT đã chấm + lớp FT khác cùng lộ trình');
  const { a: A, b: B, dich: DICH } = cap!;
  const lopBai = (id: number) => get('SELECT class_id c FROM assessment_attempts WHERE id = ?', id).c;
  const nhatKy = (id: number) => all("SELECT action a, before_json b, after_json s FROM audit_logs WHERE entity_type = 'assessment_attempt' AND entity_id = ? AND action LIKE 'attempt.tra_lop_cu%' ORDER BY id", id);
  /** Hai HV đã chuyển sang lớp mới; MT thi ở lớp cũ (bài của B là nhập bù) lại đang ghi ở lớp mới. */
  const nhapNham = () => {
    for (const x of [A, B]) hs.transferStudent(P.admin, x.sid, DICH.id, TODAY, 'Đổi lịch học', { note: 'Bàn giao' });
    chay('UPDATE assessment_attempts SET class_id = ?, lich_su = CASE WHEN id = ? THEN 1 ELSE lich_su END WHERE id IN (?, ?)', DICH.id, B.id, A.id, B.id);
    xoaNho();
  };
  const chay6 = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const cua = (ds: any[]) => ds.filter((x) => [A.id, B.id].includes(x.id)).map((x) => x.id);

  check('D27-6a · bài thường và bài lịch sử đều về lớp cũ, mỗi bài một dòng nhật ký; chạy thử không ghi gì', () => thu(() => {
    nhapNham();
    const xem = chay6(() => TB.tinhTraBai());
    bang([cua(xem.tra), lopBai(A.id), lopBai(B.id), nhatKy(A.id).length], [[A.id, B.id], DICH.id, DICH.id, 0], 'chạy thử');
    bang(xem.tra.find((x: any) => x.id === B.id), { id: B.id, cu: B.lop, moi: DICH.id, lichSu: true }, 'bài lịch sử');
    const r = chay6(() => TB.traBaiVeLopCu());
    bang([cua(r.tra), lopBai(A.id), lopBai(B.id)], [[A.id, B.id], A.lop, B.lop], 'sau khi ghi');
    for (const x of [A, B]) bang(nhatKy(x.id), [{ a: 'attempt.tra_lop_cu', b: JSON.stringify({ classId: DICH.id }), s: JSON.stringify({ classId: x.lop }) }], 'nhật ký');
  }));

  check('D27-6b · sau khi trả: điểm có ở hồ sơ HV, bảng điểm lớp cũ và bảng điểm lớp mới (ghi lớp cũ, không là việc)', () => thu(() => {
    nhapNham();
    const hang = (lop: number, x: any) => chay6(() => bangTheoLuot(P.admin, lop, `mt:${x.so}`)).ft.rows.find((r: any) => r.attemptId === x.id);
    const hoSo = (x: any) => JSON.stringify((chay6(() => studentProfile(P.admin, x.sid)).attempts as any[] ?? []).filter((r) => (r.id ?? r.attemptId) === x.id).map((r) => r.result?.bands ?? r.bands));
    const truoc = [A, B].map((x) => [JSON.stringify(hang(DICH.id, x)?.result.bands), hoSo(x)]);
    assert(truoc.every(([l, h]) => l && h.length > 6), `tiền đề: có điểm ở hai nơi ${JSON.stringify(truoc)}`);
    chay6(() => TB.traBaiVeLopCu());
    [A, B].forEach((x, i) => {
      const moi = hang(DICH.id, x);
      bang([JSON.stringify(moi?.result.bands), moi?.lopCu, hoSo(x)], [truoc[i][0], x.code, truoc[i][1]], `lớp mới + hồ sơ HV #${i}`);
      assert(moi.cells.every((c: any) => !c.viec && !c.overdue), 'ô ở lớp mới không là việc');
    });
    /* Lớp cũ đang chạy chỉ hiện HV đang học (LUOT_HIEN_TAI_SQL): hàng của HV đã chuyển đi đọc như MT-CU-1. */
    bang([A, B].map((x) => JSON.stringify(hang(x.lop, x)?.result.bands)), truoc.map((x) => x[0]), 'bảng điểm lớp cũ');
  }));

  check('D27-6c · khác lộ trình, còn kỹ năng chờ, HV không còn học lớp mới → không đổi, có báo lý do', () => {
    const chiBao = (sua: () => void, ly: RegExp) => thu(() => {
      nhapNham(); sua(); xoaNho();
      const r = chay6(() => TB.traBaiVeLopCu());
      const b = r.chiBao.find((x: any) => x.id === A.id);
      assert(b && ly.test(b.viSao), `${ly}: ${JSON.stringify(b ?? null)}`);
      bang([lopBai(A.id), nhatKy(A.id).length], [DICH.id, 0], 'không đổi');
    });
    chiBao(() => chay('UPDATE classes SET route = ? WHERE id = ?', A.route === 'LT1' ? 'LT2' : 'LT1', DICH.id), /khác lộ trình/);
    chiBao(() => chay("DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'", A.id), /chờ điểm/);
    chiBao(() => chay("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?", TODAY, A.sid, DICH.id), /không còn hiện/);
  });

  check('D27-6d · hoàn tác trả đúng; bài đã có người chuyển tiếp thì bỏ qua; hoàn tác lần hai đổi 0', () => thu(() => {
    nhapNham();
    chay6(() => TB.traBaiVeLopCu());
    const khac = get('SELECT id FROM classes WHERE id NOT IN (?, ?) ORDER BY id LIMIT 1', A.lop, DICH.id).id;
    chay('UPDATE assessment_attempts SET class_id = ? WHERE id = ?', khac, B.id);
    const r = chay6(() => TB.hoanTacTraBai());
    bang([cua(r.tra), r.boQua, lopBai(A.id), lopBai(B.id)], [[A.id], [B.id], DICH.id, khac], 'hoàn tác');
    bang(nhatKy(A.id).map((x) => x.a), ['attempt.tra_lop_cu', 'attempt.tra_lop_cu_hoan_tac'], 'nhật ký');
    bang(chay6(() => TB.hoanTacTraBai()).tra, [], 'lần hai');
    bang(cua(chay6(() => TB.traBaiVeLopCu()).tra), [A.id], 'trả lại được lần nữa');
    bang(cua(chay6(() => TB.hoanTacTraBai()).tra), [A.id], 'rồi hoàn tác lần nữa');
  }));

  check('D27-6e · chạy hai lần: lần hai đổi 0, không thêm nhật ký', () => thu(() => {
    nhapNham();
    chay6(() => TB.traBaiVeLopCu());
    const n = get("SELECT COUNT(*) n FROM audit_logs WHERE action = 'attempt.tra_lop_cu'").n;
    bang([chay6(() => TB.traBaiVeLopCu()).tra, get("SELECT COUNT(*) n FROM audit_logs WHERE action = 'attempt.tra_lop_cu'").n], [[], n], 'lần hai');
  }));

  check('D27-6f · Công việc của GVCN hai lớp trước và sau không đổi', () => thu(() => {
    nhapNham();
    const viec = () => [A.gvcn, DICH.gvcn].map((u) => chay6(() => myWork(loadPrincipal(u), {})).items.map((x: any) => x.key).sort());
    const truoc = viec();
    assert(truoc.some((x) => x.length), 'tiền đề: có việc');
    assert(cua(chay6(() => TB.traBaiVeLopCu()).tra).length === 2, 'tiền đề: có trả bài');
    bang(viec(), truoc, 'việc');
  }));

  check('D27-6g · dòng lệnh: có biến Turso, thiếu PISA_DB, gõ sai → từ chối trước khi mở kho', () => {
    const goi = (a: string[], env: Record<string, string>) => {
      const { TURSO_DATABASE_URL: _u, PISA_DB: _d, ...sach } = process.env;
      const r = cp.spawnSync(process.execPath, [path.join(REPO, 'dist-server/server/src/ops/runTraBaiVeLopCu.js'), ...a], { env: { ...sach, ...env } as any, encoding: 'utf8', timeout: 60_000 });
      return [r.status, r.stderr];
    };
    for (const [a, env, chu] of [[[], { TURSO_DATABASE_URL: 'libsql://x' }, /TỪ CHỐI/], [[], {}, /Thiếu biến PISA_DB/], [[], { PISA_DB: '/khong/co.sqlite' }, /Không có tệp/], [['--ghi'], {}, /Cách gõ/], [['--lam', '--hoan-tac'], {}, /Chọn một/]] as [string[], Record<string, string>, RegExp][]) {
      const [ma_, loi] = goi(a, env);
      assert(ma_ === 1 && chu.test(String(loi)), `${a} ${JSON.stringify(env)}: ${ma_} ${loi}`);
    }
  });

  /* ------------------------------------------------------------------ Việc 7 · Đường tới Target: hai MT cùng tuần */
  console.log('\nĐỢT 27 — Việc 7: thứ tự mốc, lớp thiếu GVCN');
  check('D27-7 · MT4, MT3 cùng tuần → MT3 trước; thi thật cùng ngày sau MT; khác tuần theo tuần; lớp thiếu GVCN ghi "Chưa có GVCN"', () => {
    const ds = [{ iso: '2026-12-14', so: 5 }, { iso: '2026-12-07', so: 4 }, { iso: '2026-12-07', so: 3 }, { iso: '2026-12-07' }, { iso: '2026-11-30', so: 6 }];
    bang(ds.sort(d.soMoc).map((x) => x.so ?? 'thi'), [6, 3, 4, 'thi', 5], 'thứ tự');
    assert(doc('web/src/modules/students/hoSo/DuongToiTarget.tsx').includes('ds.sort(soMoc)'), 'web dùng đúng hàm này');
    assert(doc('web/src/modules/test/keHoach/LopKeHoach.tsx').includes(": t('Chưa có GVCN')}"), 'Kế hoạch Test');
  });

  /* ------------------------------------------------------------------ Việc 9 · sửa Học tiếp không làm lùi lịch thi */
  console.log('\nĐỢT 27 — Việc 9: sửa Học tiếp giữ lịch thi người khác vừa đổi');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const intake: any = await import('../classes/intake.ts');
  const { updateCycle } = await import('../fasttrack/cycles.ts') as any;
  const { emailThu } = await import('../seed/emailThu.ts');
  const QL = P.mbManager;
  const LOP9 = get("SELECT id FROM classes WHERE code = 'MB FT 101'").id as number;
  const LOP9B = get(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND id != ? AND status = 'active' ORDER BY id LIMIT 1`, LOP9, LOP9).id as number;
  const NGAY = (n: number) => addDays(TODAY, n), THANG = (n: number) => NGAY(n).slice(0, 7);
  let demHv = 0;
  /** HV mới ở MB FT 101, Target 7, đã có kết quả thi thật, đã chọn Học tiếp với `vao`. */
  const daHocTiep = (vao: Record<string, unknown>): number => {
    const r = intake.commitIntake(P.admin, { classId: LOP9, rows: [{ fullName: `D27 HV ${++demHv}`, target: 7, startWeek: d.mondayOfDate(TODAY), email: emailThu(), dob: '2010-01-01' }] });
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', r.studentIds[0]).id as number;
    thiThat.datKetQuaThiThat(QL, cy, { ngayThi: TODAY, l: 6, r: 6, w: 6, s: 6 }); xoaNho();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep', ...vao }); xoaNho();
    return cy;
  };
  const lichThi = (cy: number) => { xoaNho(); return get('SELECT exam_date n, exam_month m, noi_thi o FROM learning_cycles WHERE id = ?', cy); };
  const target = (cy: number) => get('SELECT target_score t FROM learning_cycles WHERE id = ?', cy).t;
  /** Như panel Bước tiếp sửa một ô (`suaO`): gửi nguyên lựa chọn đang lưu + ô vừa gõ. */
  const suaO = (cy: number, them: Record<string, unknown>) => { xoaNho(); const b = bt.trangThaiBuocTiep(QL, cy); bt.chonBuocTiep(QL, cy, { ...b.chiTiet.vao, ...d.giuHocTiep(b), ...them, sua: true }); xoaNho(); };
  const doiLich = (cy: number, examDate: string) => { updateCycle(QL, cy, { examDate }); chay("UPDATE learning_cycles SET noi_thi = 'IDP Hà Nội' WHERE id = ?", cy); xoaNho(); };

  check('D27-9a · Học tiếp kèm ngày thi, người khác đổi ngày, sửa Target → ngày mới + nơi thi giữ; sửa lần nữa, lưu lại bằng nút Đổi vẫn giữ', () => thu(() => {
    const cy = daHocTiep({ thiTiep: NGAY(40) });
    bang(lichThi(cy).n, NGAY(40), 'tiền đề');
    doiLich(cy, NGAY(60));
    const moi = lichThi(cy);
    for (const mucTieu of ['7.5', '8']) { suaO(cy, { mucTieu }); bang([target(cy), lichThi(cy)], [Number(mucTieu), moi], `sửa Target ${mucTieu}`); }
    bt.chonBuocTiep(QL, cy, { ...d.giuHocTiep(bt.trangThaiBuocTiep(QL, cy)), chon: 'hoc_tiep', thiTiep: NGAY(40), ghiChu: 'Lưu lại' });
    bang(lichThi(cy), moi, 'nút Đổi, không gõ lịch');
  }));
  check('D27-9b · như trên với lịch theo tháng, và khi Học tiếp chưa đặt lịch', () => {
    thu(() => { const cy = daHocTiep({ thiTiep: THANG(70) }); doiLich(cy, THANG(130)); const moi = lichThi(cy); suaO(cy, { mucTieu: '8' }); bang([moi.m, lichThi(cy)], [THANG(130), moi], 'theo tháng'); });
    thu(() => { const cy = daHocTiep({}); doiLich(cy, NGAY(60)); const moi = lichThi(cy); suaO(cy, { mucTieu: '8' }); bang([moi.n, lichThi(cy)], [NGAY(60), moi], 'Học tiếp không đặt lịch'); });
  });
  check('D27-9c · lịch chưa ai đổi: sửa Target → lịch còn nguyên; Hoàn tác hết → lịch như trước Học tiếp', () => thu(() => {
    const cy = daHocTiep({ thiTiep: NGAY(40) }), truoc = lichThi(cy);
    suaO(cy, { mucTieu: '8' });
    bang([target(cy), lichThi(cy)], [8, truoc], 'sau sửa');
    for (let i = 0; i < 3 && get('SELECT buoc_tiep b FROM learning_cycles WHERE id = ?', cy).b; i++) { bt.boChonBuocTiep(QL, cy); xoaNho(); }
    assert(lichThi(cy).n !== NGAY(40), 'Hoàn tác hết: lịch Học tiếp đặt không còn');
  }));
  check('D27-9d · gõ lịch khác → ghi lịch mới, kể cả khi người khác vừa đổi', () => {
    for (const doi of [false, true]) thu(() => {
      const cy = daHocTiep({ thiTiep: NGAY(40) });
      if (doi) doiLich(cy, NGAY(60));
      suaO(cy, { thiTiep: NGAY(50) });
      bang(lichThi(cy).n, NGAY(50), `đổi trước=${doi}`);
    });
  });
  check('D27-9e · sau 9a bấm Hoàn tác (một lần sửa, rồi cả Học tiếp) → lịch vẫn là lịch người kia đặt', () => thu(() => {
    const cy = daHocTiep({ thiTiep: NGAY(40) });
    doiLich(cy, NGAY(60));
    const moi = lichThi(cy);
    suaO(cy, { mucTieu: '8' });
    bt.boChonBuocTiep(QL, cy, true);
    bang([target(cy), lichThi(cy)], [7, moi], 'Hoàn tác lần sửa');
    bt.boChonBuocTiep(QL, cy);
    bang([lichThi(cy), get('SELECT buoc_tiep b, thi_that_l l FROM learning_cycles WHERE id = ?', cy)], [moi, { b: null, l: 6 }], 'Hoàn tác cả Học tiếp');
  }));
  check('D27-9f · Học tiếp áp từ tuần trước, sửa không gửi tuần → tuần Bắt đầu giữ, kể cả khi có đổi lớp', () => {
    for (const them of [{ mucTieu: '8' }, { lopMoiId: LOP9B }]) thu(() => {
      const cy = daHocTiep({}), cu = addDays(d.mondayOfDate(TODAY), -14);
      chay("UPDATE learning_cycles SET buoc_tiep_json = json_set(buoc_tiep_json, '$.batDauTuan', ?) WHERE id = ?", cu, cy);
      suaO(cy, them);
      bang(bt.trangThaiBuocTiep(QL, cy).chiTiet?.tuan, cu, JSON.stringify(Object.keys(them)));
    });
  });
  check('D27-9g · nút "Đổi" không gõ gì → Target, kỹ năng đăng ký, Số Mock Test giữ', () => thu(() => {
    const cy = daHocTiep({ mucTieu: '7.5', monDangKy: ['listening', 'reading'], soMt: 5 });
    const nay = () => { xoaNho(); const b = bt.trangThaiBuocTiep(QL, cy); return [b.target, b.monDangKy, b.soMt]; };
    const truoc = nay();
    bt.chonBuocTiep(QL, cy, { ...d.giuHocTiep(bt.trangThaiBuocTiep(QL, cy)), chon: 'hoc_tiep', ghiChu: 'Lưu lại' });
    bang(nay(), truoc, 'giữ');
  }));

  /* ------------------------------------------------------------------ Việc 10 · Hoàn tác trả hạn việc Nhận thông tin */
  console.log('\nĐỢT 27 — Việc 10: Hoàn tác thì hạn việc Nhận thông tin về như trước');
  const dc: any = await import('../demoConfig.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const hl: any = await import('../classes/hoanTacLenh.ts');
  const hn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const nh: any = await import('../../../web/src/modules/congViec/nguoiHien.ts');
  /* Hạn theo ngày giao (N430): T3 29/12 → 03/01 · T6 01/01 → 04/01 · T7 02/01 → 05/01. `CU`: việc có trước N430, đã quá hạn. */
  const [T3, T6, T7] = ['2026-12-29', '2027-01-01', '2027-01-02'], [H3, H6, H7] = ['2027-01-03', '2027-01-04', '2027-01-05'], CU = '2026-12-07';
  const W18 = '2027-01-18';
  const ngay = (n: string) => { dc.setConfig('demo_date', n); xoaNho(); ch.xoaNhoHan(); };
  const thuNgay = (fn: () => void) => () => { try { thu(fn); } finally { ch.xoaNhoHan(); } };
  const MB = get("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const GV10 = all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 3`, MB).map((r) => r.u as number);
  let stt10 = 0;
  const lopMoi = (kind: string, bat: string, gv: number) => {
    const id = intake.createClass(P.admin, { code: `MB-D27H${stt10 += 1}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active','2026-12-28T03:00:00.000Z')`, gv, id);
    return id;
  };
  const hvMoi = (l: number) => {
    const n = stt10 += 1, luc = '2026-12-28T03:00:00.000Z';
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,'active',?)`, `PISA-D27H${n}`, `Hoc vien D27H${n}`, `hoc vien d27h${n}`, MB, luc).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active','2026-11-09',?)`, sid, l, luc);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?,1,NULL,'FOU','2026-11-09','active',?)`, sid, luc);
    return sid;
  };
  const dungLop = () => { const o = { nguon: lopMoi('FOU', '2026-11-09', GV10[0]), dich: lopMoi('BE', '2026-12-28', GV10[1]), dich2: lopMoi('BE', '2026-12-28', GV10[2]) }; xoaNho(); return o; };
  /** Chuyển lớp "Từ tuần" có Hoàn tác; trả mã Hoàn tác. */
  const chuyen = (nguon: number, sid: number, dich: number): number => {
    const r = hl.raLenhCoHoanTac(QL, sid, nguon, () => lenh.raLenh(QL, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: dich, tuan: W18 }] }));
    assert(r.dao, JSON.stringify(r.failed)); xoaNho();
    return r.dao;
  };
  const traChuyen = (sid: number, dao: number) => { hn.hoanTacChuyenNgay(QL, sid, dao); xoaNho(); };
  const hanNt = (l: number) => all('SELECT han, han_chon FROM viec_nhan_tin WHERE class_id = ? AND trang_thai = ? ORDER BY id', l, 'mo').map((r) => r.han_chon ?? r.han);
  const datHan = (l: number, h: string) => chay('UPDATE viec_nhan_tin SET han = ? WHERE class_id = ?', h, l);
  /** Lớp có GVCN dạy ba môn → đổi từng môn "Từ tuần", hai lần lưu vào cùng một việc Nhận thông tin. */
  const lopDoi = () => {
    const l = lopMoi('BE', '2026-11-09', GV10[0]);
    for (const k of ['listening', 'reading', 'writing']) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,0,'2026-01-01','active','2026-12-28T03:00:00.000Z')`, GV10[0], l, k);
    hvMoi(l);
    return l;
  };
  const doiGv = (l: number, skill: string): number => {
    const slots = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.skill === skill ? GV10[1] : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    xoaNho();
    const r = pc.luuPhanCong(QL, { lop: [{ classId: l, slots }], hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(W18).id } }); xoaNho();
    return r.lo;
  };
  const traDoi = (lo: number) => { pc.hoanTacLuu(QL, { lo }); xoaNho(); };

  check('D27-10a · Chuyển lớp: việc đang mở nhận thêm HV rồi Hoàn tác → hạn về như trước (cả việc cũ đã quá hạn, hai lượt lần lượt, HV đổi lớp đến)', thuNgay(() => {
    ngay(T3);
    const { nguon, dich, dich2 } = dungLop(), [a, b, c] = [hvMoi(nguon), hvMoi(nguon), hvMoi(nguon)];
    chuyen(nguon, a, dich);
    bang(hanNt(dich), [H3], 'T3');
    datHan(dich, CU);
    ngay(T6);
    const x = chuyen(nguon, b, dich);
    bang(hanNt(dich), [H6], 'thêm HV');
    chay("UPDATE lenh_chuyen_lop SET sua_luc = '2099-01-01T00:00:00.000Z' WHERE student_id = ?", a);   // HV cũ được sửa quyết định sau đó: không phải HV mới của việc
    ngay(T7);
    const y = chuyen(nguon, c, dich);
    bang(hanNt(dich), [H7], 'thêm HV nữa');
    traChuyen(c, y);
    bang(hanNt(dich), [H6], 'Hoàn tác lượt sau');
    /* HV đổi sang lớp khác rồi Hoàn tác: HV về việc cũ mà hạn không tính lại từ hôm nay. */
    const z = chuyen(nguon, b, dich2);
    bang([hanNt(dich), hanNt(dich2)], [[H6], [H7]], 'HV đổi lớp đến');
    traChuyen(b, z);
    bang([hanNt(dich), hanNt(dich2)], [[H6], []], 'Hoàn tác đổi lớp đến');
    traChuyen(b, x);
    bang(hanNt(dich), [CU], 'Hoàn tác lượt đầu');
  }));
  check('D27-10a · Chuyển lớp: Hoàn tác lượt trước khi lượt sau đã thêm HV → giữ hạn của lượt sau', thuNgay(() => {
    ngay(T3);
    const { nguon, dich } = dungLop(), [a, b, c] = [hvMoi(nguon), hvMoi(nguon), hvMoi(nguon)];
    chuyen(nguon, a, dich);
    datHan(dich, CU);
    ngay(T6);
    const x = chuyen(nguon, b, dich);
    chuyen(nguon, c, dich);   // cùng ngày → cùng hạn
    chay("UPDATE lenh_chuyen_lop SET sua_luc = '2099-01-01T00:00:00.000Z' WHERE student_id = ?", c);   // máy chạy nhanh: hai lượt có thể cùng mili giây
    traChuyen(b, x);
    bang(hanNt(dich), [H6], 'còn HV của lượt sau');
  }));
  check('D27-10a · Đổi GV: việc đang mở nhận thêm cặp rồi Hoàn tác → hạn về như trước, kể cả khi BPXL vừa giao việc cho người khác', thuNgay(() => {
    ngay(T3);
    const l = lopDoi();
    doiGv(l, 'listening');
    bang(hanNt(l), [H3], 'T3');
    datHan(l, CU);
    ngay(T7);
    const lo = doiGv(l, 'reading');
    bang(hanNt(l), [H7], 'thêm cặp');
    chay('UPDATE viec_nhan_tin SET phu_trach_id = ? WHERE class_id = ?', GV10[2], l);
    traDoi(lo);
    bang([hanNt(l), get('SELECT phu_trach_id p FROM viec_nhan_tin WHERE class_id = ?', l).p], [[CU], GV10[2]], 'Hoàn tác');
  }));
  check('43b-6c · Hai lượt cùng thêm vào một việc: hoàn tác thứ tự nào hạn cũng về đúng hạn gốc; mới hoàn tác lượt trước thì giữ hạn lượt sau', thuNgay(() => {
    const cho = () => { const t = Date.now(); while (Date.now() - t < 3); };   // hai lượt khác mili giây, như khi bấm tay
    for (const [n2, h2] of [[T7, H7], [T6, H6]] as const) for (const thuTu of [[0, 1], [1, 0]]) {
      ngay(T3);
      const { nguon, dich } = dungLop(), [a, b, c] = [hvMoi(nguon), hvMoi(nguon), hvMoi(nguon)], l = lopDoi();
      chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,'speaking',0,'2026-01-01','active','2026-12-28T03:00:00.000Z')`, GV10[0], l);   // GVCN còn một môn sau ba lần đổi
      chuyen(nguon, a, dich); doiGv(l, 'listening');
      datHan(dich, CU); datHan(l, CU);
      ngay(T6); cho(); const x = chuyen(nguon, b, dich), u = doiGv(l, 'reading');
      ngay(n2); cho(); const y = chuyen(nguon, c, dich), v = doiGv(l, 'writing');
      bang([hanNt(dich), hanNt(l)], [[h2], [h2]], 'hai lượt');
      const tra = [() => { traChuyen(b, x); traDoi(u); }, () => { traChuyen(c, y); traDoi(v); }];
      cho(); tra[thuTu[0]]();
      bang([hanNt(dich), hanNt(l)], thuTu[0] === 0 ? [[h2], [h2]] : [[H6], [H6]], `mới hoàn tác lượt ${thuTu[0] + 1}`);
      cho(); tra[thuTu[1]]();
      bang([hanNt(dich), hanNt(l)], [[CU], [CU]], `hoàn tác lượt ${thuTu.map((k) => k + 1).join(' rồi ')}, lượt sau ${n2}`);
    }
  }));
  check('D27-10b · hạn đặt tay không đổi khi thêm rồi Hoàn tác, cả đặt trước lượt lưu và đặt sau lượt lưu', thuNgay(() => {
    ngay(T3);
    const { nguon, dich } = dungLop(), [a, b] = [hvMoi(nguon), hvMoi(nguon)], l = lopDoi(), TAY = '2027-01-12';
    const tay = (lop: number, h: string | null) => chay('UPDATE viec_nhan_tin SET han_chon = ? WHERE class_id = ?', h, lop);
    chuyen(nguon, a, dich); doiGv(l, 'listening');
    for (const truoc of [true, false]) {
      ngay(T7);
      for (const x of [dich, l]) tay(x, truoc ? TAY : null);
      const x = chuyen(nguon, b, dich), lo = doiGv(l, 'reading');
      for (const y of [dich, l]) tay(y, TAY);
      bang([hanNt(dich), hanNt(l)], [[TAY], [TAY]], `đặt ${truoc ? 'trước' : 'sau'}`);
      traChuyen(b, x); traDoi(lo);
      bang([hanNt(dich), hanNt(l)], [[TAY], [TAY]], `Hoàn tác, đặt ${truoc ? 'trước' : 'sau'}`);
    }
  }));

  /* ------------------------------------------------------------------ Phép kiểm còn thiếu của việc đã làm */
  console.log('\nĐỢT 27 — phép kiểm bù: N391 nút Đổi ngày, N411 ô Overall SOS, N413 ô Theo dõi');
  check('D27-N391 · dải Sắp chuyển: nút Đổi ngày có khi quyết định có lớp chuyển đến và còn huỷ được; Tạm dừng, Kết thúc, người chỉ xem, quyết định đã huỷ thì không', thuNgay(() => {
    ngay(T3);
    const { nguon, dich } = dungLop(), [a, b, c] = [hvMoi(nguon), hvMoi(nguon), hvMoi(nguon)];
    const nut = (p: any, sid: number) => { xoaNho(); const x = dai.daiHocVien(p, sid); return x ? [x.nut.includes('huy-lenh'), d.coDoiNgay(x)] : null; };
    const ra = (sid: number, huong: string) => {
      const r = lenh.raLenh(QL, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong, tuan: W18, lyDo: 'Gia đình xin nghỉ', ngayXemLai: '2027-03-01' }] });
      assert(r.ok.length === 1, `${huong}: ${JSON.stringify(r.failed)}`); xoaNho();
    };
    chuyen(nguon, a, dich); ra(b, 'bao_luu'); ra(c, 'dung_hoc');
    bang([nut(QL, a), nut(loadPrincipal(GV10[0]), a)], [[true, true], [false, false]], 'lên lớp: Quản lý | GVCN chỉ xem');
    bang([nut(QL, b), nut(QL, c)], [[true, false], [true, false]], 'Tạm dừng | Kết thúc');
    lenh.huyLenh(QL, get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ?', a).id, 'Thử');
    bang(nut(QL, a), null, 'đã huỷ: không còn dải');
  }));
  check('D27-N411 · panel SOS: ô Overall ghi phần thiếu và kỳ vọng của đúng lượt; sửa điểm sau đó thì chữ cũ không ghi phần thiếu, chữ mới ghi theo điểm mới', () => thu(() => {
    /** Như panel: điểm của lượt lấy ở bước "Máy báo SOS", ô Overall đọc từ chữ Mô tả. */
    const cuaLuot = (id: number) => { xoaNho(); return (tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(id) }).buoc as any[]).find((x) => x.khoa === 'len_sos')?.them?.diem ?? null; };
    const chu = (id: number): string | null => {
      xoaNho();
      for (const dong of (ph.moTaSosTuDong([id]).get(id) ?? '').split('\n')) { const o = d.docDongDiem(d.phanTichDong(dong.replace(/^- /, ''))); if (o) return o.find((x: any) => x.ten === 'Overall')?.so ?? null; }
      return null;
    };
    const ds = all(`SELECT DISTINCT x.attempt_id id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
        JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL WHERE x.status != 'removed' ORDER BY 1`)
      .map(({ id }) => { xoaNho(); return { id, x: ph.diemSosLuot(id), chu: chu(id) }; }).filter((v) => v.x?.kyVong != null && v.chu != null && v.x.kyVong > v.x.overall);
    const A = ds[0], B = ds.find((v) => v.x.kyVong !== A?.x.kyVong);
    assert(A && B, `seed: cần hai lượt SOS khác kỳ vọng (${JSON.stringify(ds.map((v) => v.x.kyVong))})`);
    for (const v of [A, B!]) {
      const L = cuaLuot(v.id);
      bang([L.overall, L.kyVong], [v.x.overall, v.x.kyVong], `lượt ${v.id}`);
      bang(d.soOverall(v.chu, L), `−${d.fmtBand(Math.round((v.x.kyVong - v.x.overall) * 10) / 10)}`, `phần thiếu lượt ${v.id}`);
    }
    chay("UPDATE assessment_scores SET raw_score = 4, band = 2.5 WHERE attempt_id = ? AND skill IN ('listening', 'reading')", A.id);
    const L = cuaLuot(A.id);
    assert(L && L.overall !== A.x.overall, `điểm đã đổi: ${JSON.stringify(L)}`);
    bang([d.soOverall(A.chu, L), d.soOverall(chu(A.id), L)], [undefined, `−${d.fmtBand(Math.round((L.kyVong - L.overall) * 10) / 10)}`], 'chữ cũ | chữ mới');
  }));
  check('D27-N413 · N570 ④ ô Theo dõi: mười ảnh đầu rồi "+n", không chữ tên; mười người trở xuống thì không có "+n"; bản hẹp sáu', () => {
    const ds = Array.from({ length: 12 }, (_, i) => i), khoi = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    bang([12, 11, 10, 1, 0].map((n) => { const x = nh.nguoiHien(ds.slice(0, n), 10); return [x.hien.length, x.du]; }), [[10, 2], [10, 1], [10, 0], [1, 0], [0, 0]], 'số ảnh hiện, số gộp');
    assert(/const rong = nguoiHien\(ds1, 10\), hep = nguoiHien\(ds1, 6\);/.test(khoi) && /\.ds-anh > span:nth-of-type\(n \+ 7\)/.test(doc('web/src/index.css')), 'mười ảnh, bản hẹp sáu');
    assert(/className="ds-anh">\{rong\.hien\.map\(\(n\) => <span key=\{n\.id\} title=\{[^<]*<AnhNguoi [^>]*\/><\/span>\)\}/.test(khoi), 'hàng ngoài chỉ có ảnh, tên ở title');
  });
}
