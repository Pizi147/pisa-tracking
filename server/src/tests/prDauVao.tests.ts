/** PHÉP KIỂM F09 / N144 (chủ SP 06/12) — điểm đầu vào: Grammar chữ tự do, W1 / W2 (W tính 1:2), W gộp cũ giữ nguyên, lớp thường có đầu vào L · R · Grammar · S. */
import fs from 'node:fs';
import path from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDauVaoTests(t: YThucTestKit) {
  const { check, assert, conn } = t;
  const { loadPrincipal } = await import('../permissions.ts');
  const students: any = await import('../students/students.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const intake: any = await import('../classes/intake.ts');
  const classes: any = await import('../classes/classes.ts');
  const profile: any = await import('../students/profile.ts');
  const banChup: any = await import('../loTrinh/banChup.ts');
  const { xuatDanhSach } = await import('../classes/xuatDanhSach.ts');
  const { migratePrDauVao } = await import('../migrate/prDauVao.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { dauVaoCua } = await import('../loTrinh/dauVao.ts');
  const suaCaLop: any = await import('../classes/suaCaLop.ts');
  const { oWDauVao, chuWDauVao, laMt0DauVao, tenMt0DauVao } = await import('../../../shared/domain/display.ts');
  const tongKet: any = await import('../loTrinh/tongKet.ts');
  console.log('\nF09 / N144 · điểm đầu vào: Grammar, W1 / W2, W gộp cũ, lớp thường');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const loi = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };

  /* Em đang học có lộ trình đang chạy: FT chưa MT0 / lớp thường; QL chi nhánh của lớp. */
  const emCua = (ft: boolean) => one(`SELECT e.student_id id, e.class_id lop, cy.id cycleId, c.branch_id cn FROM enrollments e
      JOIN classes c ON c.id = e.class_id JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active'
     WHERE e.status = 'active' AND c.status = 'active' AND c.is_fast_track = ? ${ft ? `AND NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.cycle_id = cy.id AND a.kind = 'mt0')` : ''}
     ORDER BY e.student_id LIMIT 1`, ft ? 1 : 0);
  const qlCua = (cn: number) => one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'manager' AND ur.branch_id = ? AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`, cn)?.id;
  const ft = emCua(true);
  const thuong = emCua(false);
  const cy = (id: number) => cycles.cycleById(id);
  const xoaDv = (id: number) => run(`UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_score = NULL, baseline_source = NULL, baseline_listening = NULL,
      baseline_reading = NULL, baseline_writing = NULL, baseline_speaking = NULL, baseline_writing1 = NULL, baseline_writing2 = NULL, baseline_grammar = NULL WHERE id = ?`, id);

  check('DV-0 · dữ liệu thử đủ (em FT chưa MT0, em lớp thường, QL)', () => {
    assert(ft?.id && thuong?.id && qlCua(ft.cn) && qlCua(thuong.cn), `ft ${JSON.stringify(ft)} thuong ${JSON.stringify(thuong)}`);
  });

  check('DV-1 · FT: W1 + W2 → W = (W1 + 2·W2)/3 làm tròn 0.5 (cùng hàm MT), Overall tự tính; thiếu một bài + không W → lưu phần có, Overall trống', () => {
    thu(() => {
      const QL = loadPrincipal(qlCua(ft.cn));
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6, writing1: 5, writing2: 6, speaking: 5.5 } });
      const c = cy(ft.cycleId);
      /* (5 + 12) / 3 = 5.67 → 5.5; Overall (6 + 6 + 5.5 + 5.5) / 4 = 5.75 → 6.0 */
      assert(c.baseline_writing1 === 5 && c.baseline_writing2 === 6 && c.baseline_writing === 5.5 && c.baseline_score === 6, `W1/W2: ${JSON.stringify(c)}`);
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6, writing1: 5, speaking: 6 } });   // chủ SP 31/12: "ít hơn cũng được"
      const c1 = cy(ft.cycleId); assert(c1.baseline_listening === 6 && c1.baseline_writing1 === 5 && c1.baseline_writing === null && c1.baseline_score === null, `thiếu W2: ${JSON.stringify(c1)}`);
      students.updateStudent(QL, ft.id, { dauVao: { overall: 5.5, writing1: 5 } });
      const c2 = cy(ft.cycleId);
      assert(c2.baseline_writing1 === 5 && c2.baseline_writing2 === null && c2.baseline_writing === null && c2.baseline_score === 5.5, `một bài: ${JSON.stringify(c2)}`);
      assert(loi(() => students.updateStudent(QL, ft.id, { dauVao: { overall: 5, writing2: 5.3 } }))?.status === 400, 'W2 không bước 0.5 phải 400');
    });
  });

  check('DV-2 · W gộp cũ (chỉ baseline_writing): giữ nguyên, KHÔNG chia W1 / W2; gửi lại W cũ vẫn giữ; có W1 + W2 thì W cũ bị thay', () => {
    thu(() => {
      const QL = loadPrincipal(qlCua(ft.cn));
      xoaDv(ft.cycleId);
      run('UPDATE learning_cycles SET baseline_score = 6, baseline_listening = 6, baseline_reading = 6.5, baseline_writing = 5.5, baseline_speaking = 6 WHERE id = ?', ft.cycleId);
      const r = (classes.classRoster(QL, ft.lop) as any[]).find((x) => x.id === ft.id);
      assert(r.dauVao.writing === 5.5 && r.dauVao.writing1 === null && r.dauVao.writing2 === null, `roster W gộp: ${JSON.stringify(r.dauVao)}`);
      const b = profile.studentProfile(QL, ft.id).cycle?.baseline ?? profile.studentProfile(QL, ft.id).cycles?.find?.((x: any) => x.id === ft.cycleId)?.baseline;
      assert(b?.bands?.writing === 5.5 && b.bands.writing1 === null && b.bands.writing2 === null, `hồ sơ W gộp: ${JSON.stringify(b)}`);
      /* Form gửi lại W gộp cũ (W1 / W2 trống) → giữ. */
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6.5, writing: 5.5, speaking: 6 } });
      assert(cy(ft.cycleId).baseline_writing === 5.5 && cy(ft.cycleId).baseline_writing1 === null, `gửi lại W cũ: ${JSON.stringify(cy(ft.cycleId))}`);
      /* Có W1 + W2 → W tính lại, W gửi kèm bị bỏ. */
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6.5, writing: 5.5, writing1: 7, writing2: 7, speaking: 6 } });
      assert(cy(ft.cycleId).baseline_writing === 7, `W1 + W2 thay W cũ: ${cy(ft.cycleId).baseline_writing}`);
    });
  });

  check('DV-3 · Grammar: giữ đúng chữ ("35/50", "70%"), không vào Overall / band; > 20 ký tự / xuống dòng → 400; trống = xoá; KHÔNG gỡ MT0 liên kết', () => {
    thu(() => {
      const QL = loadPrincipal(qlCua(ft.cn));
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6, writing1: 6, writing2: 6, speaking: 6 } });
      const truoc = cy(ft.cycleId);
      students.updateStudent(QL, ft.id, { dauVaoGrammar: ' 35/50 ' });
      const c = cy(ft.cycleId);
      assert(c.baseline_grammar === '35/50' && c.baseline_score === truoc.baseline_score && c.baseline_writing === truoc.baseline_writing, `Grammar: ${JSON.stringify(c)}`);
      students.updateStudent(QL, ft.id, { dauVaoGrammar: '70%' });
      assert(cy(ft.cycleId).baseline_grammar === '70%', 'Grammar 70%');
      assert(loi(() => students.updateStudent(QL, ft.id, { dauVaoGrammar: 'x'.repeat(21) }))?.status === 400, 'Grammar > 20 ký tự phải 400');
      assert(loi(() => students.updateStudent(QL, ft.id, { dauVaoGrammar: '35\n50' }))?.status === 400, 'Grammar xuống dòng phải 400');
      assert(loi(() => students.updateStudent(QL, ft.id, { dauVaoGrammar: { a: 1 } }))?.status === 400, 'Grammar sai kiểu phải 400');
      /* MT liên kết làm đầu vào: ghi Grammar không gỡ. */
      const a = one('SELECT id FROM assessment_attempts WHERE cycle_id = ? ORDER BY attempt_no LIMIT 1', ft.cycleId);
      if (a) {
        run(`UPDATE learning_cycles SET baseline_attempt_id = ?, baseline_score = NULL, baseline_source = 'mt0' WHERE id = ?`, a.id, ft.cycleId);
        students.updateStudent(QL, ft.id, { dauVaoGrammar: '' });
        const c3 = cy(ft.cycleId);
        assert(c3.baseline_attempt_id === a.id && c3.baseline_grammar === null, `Grammar gỡ MT0: ${JSON.stringify(c3)}`);
      }
      const nk = one(`SELECT action FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? ORDER BY id DESC LIMIT 1`, ft.cycleId);
      assert(nk?.action === 'cycle.baseline.set' || nk?.action === 'cycle.baseline.clear', `nhật ký: ${JSON.stringify(nk)}`);
    });
  });

  check('DV-4 · N195 lớp thường: cùng ô L · R · W1 · W2 · W · S · Grammar như FT (không Overall bắt buộc); roster + hồ sơ trả về', () => {
    thu(() => {
      const QL = loadPrincipal(qlCua(thuong.cn));
      xoaDv(thuong.cycleId);
      students.updateStudent(QL, thuong.id, { dauVaoGrammar: '35/50' });
      assert(cy(thuong.cycleId).baseline_grammar === '35/50', 'lớp thường chỉ Grammar không lưu được');
      students.updateStudent(QL, thuong.id, { dauVao: { listening: 4.5, reading: 5 } });
      const c = cy(thuong.cycleId);
      assert(c.baseline_listening === 4.5 && c.baseline_reading === 5 && c.baseline_score === null && c.baseline_grammar === '35/50', `lớp thường L R: ${JSON.stringify(c)}`);
      assert(loi(() => students.updateStudent(QL, thuong.id, { dauVao: { writing: 5.3 } }))?.status === 400, 'lớp thường W không bước 0.5 phải 400');
      students.updateStudent(QL, thuong.id, { dauVao: { listening: 4.5, reading: 5, writing: 5 } });
      const r = (classes.classRoster(QL, thuong.lop) as any[]).find((x) => x.id === thuong.id);
      assert(r?.dauVao?.grammar === '35/50' && r.dauVao.listening === 4.5 && r.dauVao.writing === 5 && r.dauVao.writing1 === null, `roster lớp thường W gộp: ${JSON.stringify(r?.dauVao)}`);
      students.updateStudent(QL, thuong.id, { dauVao: { listening: 4.5, reading: 5, writing1: 5, writing2: 6 } });
      const c2 = cy(thuong.cycleId);
      assert(c2.baseline_writing1 === 5 && c2.baseline_writing2 === 6 && c2.baseline_writing === 5.5 && c2.baseline_score === null, `lớp thường W1 W2: ${JSON.stringify(c2)}`);
      const hs = profile.studentProfile(QL, thuong.id);
      const b = hs.cycle?.baseline ?? hs.cycles?.find?.((x: any) => x.id === thuong.cycleId)?.baseline;
      assert(b?.grammar === '35/50' && b.score === null && b.bands?.listening === 4.5, `hồ sơ lớp thường: ${JSON.stringify(b)}`);
    });
  });

  check('DV-5 · Thêm HV: cột W1 / W2 / Grammar; W1 + W2 thì cột W cùng dòng bỏ qua (lưu ý); lớp thường (N195) nhận cả W; Grammar quá dài → lỗi ô', () => {
    thu(() => {
      const QLf = loadPrincipal(qlCua(ft.cn));
      const pv = intake.previewIntake(QLf, { classId: ft.lop, rows: [
        { fullName: 'DV Một', email: 'dv.mot@gmail.com', entryListening: 6, entryReading: 6, entryWriting: 6, entryWriting1: 5, entryWriting2: 6, entrySpeaking: 6, entryGrammar: '35/50' },
        { fullName: 'DV Hai', email: 'dv.hai@gmail.com', baselineScore: 5, entryWriting: 5.5, entryGrammar: 'x'.repeat(21) },
      ] });
      assert(pv.issues.some((i: any) => i.row === 1 && i.field === 'entryWriting' && i.muc === 'luu_y'), `W cùng W1 W2 không báo bỏ qua: ${JSON.stringify(pv.issues)}`);
      assert(pv.issues.some((i: any) => i.row === 2 && i.field === 'entryGrammar' && i.muc === 'loi'), `Grammar dài không lỗi: ${JSON.stringify(pv.issues)}`);
      intake.commitIntake(QLf, { classId: ft.lop, rows: [
        { fullName: 'DV Một', email: 'dv.mot@gmail.com', entryListening: 6, entryReading: 6, entryWriting: 6, entryWriting1: 5, entryWriting2: 6, entrySpeaking: 6, entryGrammar: '35/50' },
        { fullName: 'DV Ba', email: 'dv.ba@gmail.com', baselineScore: 5, entryWriting: 5.5 },
      ] });
      const c1 = one(`SELECT cy.* FROM learning_cycles cy JOIN students s ON s.id = cy.student_id WHERE s.full_name = 'DV Một'`);
      assert(c1.baseline_writing1 === 5 && c1.baseline_writing2 === 6 && c1.baseline_writing === 5.5 && c1.baseline_grammar === '35/50' && c1.baseline_source === 'entrance', `DV Một: ${JSON.stringify(c1)}`);
      const c3 = one(`SELECT cy.* FROM learning_cycles cy JOIN students s ON s.id = cy.student_id WHERE s.full_name = 'DV Ba'`);
      assert(c3.baseline_writing === 5.5 && c3.baseline_writing1 === null && c3.baseline_writing2 === null, `DV Ba W gộp: ${JSON.stringify(c3)}`);
      const QLt = loadPrincipal(qlCua(thuong.cn));
      const pt = intake.previewIntake(QLt, { classId: thuong.lop, rows: [{ fullName: 'DV Bốn', email: 'dv.bon@gmail.com', entryListening: 4, entryWriting: 5, entryGrammar: '70%' }] });
      assert(!pt.issues.some((i: any) => i.field === 'entryWriting') && !pt.issues.some((i: any) => i.muc === 'loi'), `lớp thường (N195 nhận W): ${JSON.stringify(pt.issues)}`);
      intake.commitIntake(QLt, { classId: thuong.lop, rows: [{ fullName: 'DV Bốn', email: 'dv.bon@gmail.com', entryListening: 4, entryWriting: 5, entryGrammar: '70%' }] });
      const c4 = one(`SELECT cy.* FROM learning_cycles cy JOIN students s ON s.id = cy.student_id WHERE s.full_name = 'DV Bốn'`);
      assert(c4.baseline_listening === 4 && c4.baseline_writing === 5 && c4.baseline_grammar === '70%', `DV Bốn: ${JSON.stringify(c4)}`);
    });
  });

  check('DV-6 · Bản chụp lộ trình (lịch sử) giữ W1 / W2 / Grammar; MT liên kết → W1 / W2 từ ô điểm lượt (hồ sơ cũng vậy)', () => {
    thu(() => {
      const QL = loadPrincipal(qlCua(ft.cn));
      students.updateStudent(QL, ft.id, { dauVao: { listening: 6, reading: 6, writing1: 5, writing2: 6, speaking: 6 }, dauVaoGrammar: '35/50' });
      banChup.ghiBanChup(conn, [ft.cycleId], { lyDo: 'chuyen_lop', ngay: t.TODAY });
      const b = one('SELECT * FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY id DESC LIMIT 1', ft.cycleId);
      assert(b.dau_vao_w1 === 5 && b.dau_vao_w2 === 6 && b.dau_vao_w === 5.5 && b.dau_vao_grammar === '35/50', `bản chụp: ${JSON.stringify(b)}`);
      /* Lượt có cả W1 / W2 làm đầu vào liên kết. */
      const a = one(`SELECT a.id FROM assessment_attempts a WHERE a.student_id = ? AND a.status != 'cancelled'
          AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing1' AND s.band IS NOT NULL)
          AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing2' AND s.band IS NOT NULL) LIMIT 1`, ft.id)
        ?? one(`SELECT a.id, a.student_id FROM assessment_attempts a WHERE a.status != 'cancelled' AND a.cycle_id IN (SELECT id FROM learning_cycles WHERE status = 'active')
          AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing1' AND s.band IS NOT NULL)
          AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing2' AND s.band IS NOT NULL) LIMIT 1`);
      assert(a, 'cần một lượt có điểm W1 + W2');
      const sid = a.student_id ?? ft.id;
      const cid = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id;
      run(`UPDATE learning_cycles SET baseline_attempt_id = ?, baseline_score = NULL, baseline_source = 'mt0' WHERE id = ?`, a.id, cid);
      const diem = Object.fromEntries(all('SELECT skill, band FROM assessment_scores WHERE attempt_id = ?', a.id).map((r) => [r.skill, r.band]));
      const QLa = loadPrincipal(qlCua(one('SELECT c.branch_id cn FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? ORDER BY e.id DESC LIMIT 1', sid).cn));
      const hs = profile.studentProfile(QLa, sid);
      const bl = hs.cycle?.baseline ?? hs.cycles?.find?.((x: any) => x.id === cid)?.baseline;
      assert(bl?.attemptId === a.id && bl.bands?.writing1 === diem.writing1 && bl.bands?.writing2 === diem.writing2, `hồ sơ MT liên kết: ${JSON.stringify(bl)} · ${JSON.stringify(diem)}`);
      /* N153 ④ (PTA 09/12): MT liên kết thắng cột `baseline_*` đã có chữ; hồ sơ (`baseline.dauVao`) và danh sách lớp cùng MỘT hàm `dauVaoCua`. */
      assert(bl.dauVao?.writing1 === diem.writing1 && bl.dauVao.writing2 === diem.writing2 && bl.dauVao.grammar === '35/50', `hồ sơ dauVao: ${JSON.stringify(bl.dauVao)}`);
      const lopSid = one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, sid)?.class_id;
      const rs = lopSid ? (classes.classRoster(QLa, lopSid) as any[]).find((x) => x.id === sid) : null;
      if (rs?.dauVao) assert(JSON.stringify(rs.dauVao) === JSON.stringify(bl.dauVao), `danh sách lớp ≠ hồ sơ: ${JSON.stringify(rs.dauVao)} · ${JSON.stringify(bl.dauVao)}`);
    });
  });

  check('DV-8 · Xuất Excel danh sách (chủ SP 07/12 "có đủ hết"): mẫu Kết quả Test có tám cột Đầu vào OVR · L · R · W1 · W2 · W · S · Grammar; lớp thường L R Grammar S', () => {
    thu(() => {
      xoaDv(ft.cycleId); xoaDv(thuong.cycleId);
      students.updateStudent(loadPrincipal(qlCua(ft.cn)), ft.id, { dauVao: { listening: 6, reading: 6, writing1: 5, writing2: 6, speaking: 6 }, dauVaoGrammar: '35/50' });
      students.updateStudent(loadPrincipal(qlCua(thuong.cn)), thuong.id, { dauVao: { listening: 4.5, reading: 5 }, dauVaoGrammar: '70%' });
      const xuat = (sv: any) => xuatDanhSach(loadPrincipal(qlCua(sv.cn)), { ids: [sv.id], mau: 'ket-qua-thi', cot: null, boLoc: '', pham: 'loc', xemTruoc: true }).sheets[0].aoa;
      const [dau, a] = xuat(ft);
      const o = (d: any[], k: string) => d[dau.indexOf(`Đầu vào ${k}`)];
      assert(dau.filter((x: any) => String(x).startsWith('Đầu vào ')).join() === 'Đầu vào OVR,Đầu vào L,Đầu vào R,Đầu vào W1,Đầu vào W2,Đầu vào W,Đầu vào S,Đầu vào Grammar', dau.join());
      assert(o(a, 'W1') === 5 && o(a, 'W2') === 6 && o(a, 'W') === 5.5 && o(a, 'L') === 6 && o(a, 'Grammar') === '35/50' && o(a, 'OVR') === 6, JSON.stringify(a));
      const [, b] = xuat(thuong);
      assert(o(b, 'L') === 4.5 && o(b, 'R') === 5 && o(b, 'Grammar') === '70%' && o(b, 'OVR') === null && o(b, 'W') === null, JSON.stringify(b));
    });
  });

  check('DV-9 · #2699 (chủ SP 08/12 "thi thật trống trơn có mỗi Overall"): dòng Thi thật hồ sơ HV — chưa KQ: từng ô L · R · W · S · OVR "–"; nhập dở vẫn hiện ô đã có', () => {
    /* 23/12: bảng Mock Test gộp vào `hoSo/oDiem.tsx`: mỗi ô của lần thi đọc thẳng điểm đã nhập, thiếu thì "–". */
    const s = fs.readFileSync(path.resolve('web/src/modules/students/hoSo/oDiem.tsx'), 'utf8');
    assert(s.includes('dung(th?.diem[c] ?? null') && s.includes("khuyet: '–'"), 'nhập dở không hiện / ô thiếu không phải "–"');
  });

  check('DV-10 · `dauVaoCua`: MT liên kết thắng cột đã có (kể cả chỉ Grammar); Grammar lấy từ cột; MT chưa điểm → cột', () => {
    const mt = { listening: 6, reading: 6.5, writing1: 5, writing2: 6, speaking: 6 };
    const a = dauVaoCua({ baseline_attempt_id: 1, baseline_grammar: '35/50', baseline_listening: 3 }, mt)!;
    assert(a.listening === 6 && a.reading === 6.5 && a.writing1 === 5 && a.grammar === '35/50' && a.overall != null, JSON.stringify(a));
    const b = dauVaoCua({ baseline_attempt_id: 1, baseline_listening: 3 }, {})!;
    assert(b.listening === 3, `MT chưa điểm → cột: ${JSON.stringify(b)}`);
    assert(dauVaoCua({ baseline_attempt_id: 1 }) === null && dauVaoCua({ baseline_reading: 4 })!.reading === 4, 'không MT: theo cột / null');
  });

  check('DV-11 · N195 `oWDauVao`: W1 · W2 › W gộp › Grammar ở chỗ W › trống — một luật mọi nơi', () => {
    const a = oWDauVao({ writing: 5.5, writing1: 5, writing2: 6, grammar: '35/50' });
    assert(a.kieu === 'w12' && chuWDauVao(a) === 'W1 5.0 · W2 6.0', JSON.stringify(a));
    const b = oWDauVao({ writing: 6, writing1: null, writing2: null, grammar: '35/50' });
    assert(b.kieu === 'w' && chuWDauVao(b) === 'W 6.0', `có W thì Grammar không ở chỗ W: ${JSON.stringify(b)}`);
    const c = oWDauVao({ writing: null, grammar: '70%' });
    assert(c.kieu === 'grammar' && chuWDauVao(c) === 'Grammar 70%', JSON.stringify(c));
    assert(oWDauVao(null).kieu === 'trong' && chuWDauVao(oWDauVao({ grammar: '' })) === '', 'trống');
  });

  check('DV-12 · N195 Sửa cả lớp: FT đủ L R W1 W2 S → Overall tự tính (lưu ý ở xem trước); lớp thường nhận W gộp; band sai → lỗi đúng ô', () => {
    thu(() => {
      xoaDv(ft.cycleId); xoaDv(thuong.cycleId);
      const QLf = loadPrincipal(qlCua(ft.cn));
      const dongFt = { studentId: ft.id, dvL: 6, dvR: 6, dvW1: 5, dvW2: 6, dvS: 5.5 };
      const xt = suaCaLop.xemTruocSuaCaLop(QLf, ft.lop, { rows: [dongFt] }).rows[0].issues;
      assert(xt.some((i: any) => i.field === 'baseline' && i.muc === 'luu_y' && i.message === 'Overall tự tính 6.0') && !xt.some((i: any) => i.muc === 'loi'), JSON.stringify(xt));
      suaCaLop.luuSuaCaLop(QLf, ft.lop, { rows: [dongFt] });
      const c = cy(ft.cycleId);
      assert(c.baseline_writing1 === 5 && c.baseline_writing2 === 6 && c.baseline_writing === 5.5 && c.baseline_score === 6 && c.baseline_listening === 6, `FT: ${JSON.stringify(c)}`);
      /* Sửa một ô: các ô khác giữ nguyên, Overall tính lại. */
      suaCaLop.luuSuaCaLop(QLf, ft.lop, { rows: [{ studentId: ft.id, dvS: 7.5 }] });
      assert(cy(ft.cycleId).baseline_speaking === 7.5 && cy(ft.cycleId).baseline_writing1 === 5 && cy(ft.cycleId).baseline_score === 6.5, `FT sửa một ô: ${JSON.stringify(cy(ft.cycleId))}`);
      const sai = suaCaLop.xemTruocSuaCaLop(QLf, ft.lop, { rows: [{ studentId: ft.id, dvW2: 5.3 }] }).rows[0].issues;
      assert(sai.some((i: any) => i.field === 'dvW2' && i.muc === 'loi'), `W2 sai bước: ${JSON.stringify(sai)}`);
      const QLt = loadPrincipal(qlCua(thuong.cn));
      suaCaLop.luuSuaCaLop(QLt, thuong.lop, { rows: [{ studentId: thuong.id, dvL: 4.5, dvW: 5, dvGrammar: '70%' }] });
      const t2 = cy(thuong.cycleId);
      assert(t2.baseline_listening === 4.5 && t2.baseline_writing === 5 && t2.baseline_grammar === '70%' && t2.baseline_score === null, `lớp thường: ${JSON.stringify(t2)}`);
      const g = suaCaLop.duLieuSuaCaLop(QLt, thuong.lop).rows.find((x: any) => x.studentId === thuong.id);
      assert(g.dvL === 4.5 && g.dvW === 5 && g.dvW1 === null && g.dvGrammar === '70%', `đọc lại: ${JSON.stringify(g)}`);
    });
  });

  check('DV-13 · N264 (chủ SP 16/12): MT0 làm đầu vào → MỘT dòng "Đầu vào · MT0" (W1 / W2 đúng của lượt); không MT0 → dòng Đầu vào; MT lộ trình trước không phải MT0; Tổng kết biết nguồn mt0', () => {
    thu(() => {
      /* Lượt có điểm W1 + W2 ở lộ trình FT đang chạy chưa có MT0 → đóng vai MT0 làm đầu vào (seed không có MT0). */
      const a = one(`SELECT a.id, a.cycle_id, a.student_id FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active' AND cy.route IS NOT NULL
         WHERE a.status != 'cancelled' AND NOT EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.attempt_no = 0)
           AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing1' AND s.band IS NOT NULL)
           AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = 'writing2' AND s.band IS NOT NULL) ORDER BY a.id LIMIT 1`);
      assert(a, 'cần một lượt FT có điểm W1 + W2');
      run(`UPDATE assessment_attempts SET kind = 'mt0', attempt_no = 0 WHERE id = ?`, a.id);
      xoaDv(a.cycle_id);
      run(`UPDATE learning_cycles SET baseline_attempt_id = ?, baseline_source = 'mt0' WHERE id = ?`, a.id, a.cycle_id);
      const QLa = loadPrincipal(qlCua(one('SELECT c.branch_id cn FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? ORDER BY e.id DESC LIMIT 1', a.student_id).cn));
      const hoSo = () => { xoaNho(); const hs = profile.studentProfile(QLa, a.student_id, a.cycle_id); return { hs, bl: hs.cycle?.baseline ?? hs.cycles?.find?.((x: any) => x.id === a.cycle_id)?.baseline }; };
      const { hs, bl } = hoSo();
      const dong = (hs.attempts as any[]).filter((x) => laMt0DauVao(x, bl?.attemptId));
      assert(dong.length === 1 && dong[0].id === a.id, `MT0 làm đầu vào phải đúng một dòng: ${JSON.stringify(dong.map((x) => x.id))} · baseline ${bl?.attemptId}`);
      assert(bl.dauVao?.writing1 === dong[0].diemKn.writing1 && bl.dauVao.writing2 === dong[0].diemKn.writing2 && bl.dauVao.writing1 != null, `W1 / W2: ${JSON.stringify(bl.dauVao)} · ${JSON.stringify(dong[0].diemKn)}`);
      /* Không MT0: đầu vào gõ tay → không lượt nào là dòng Đầu vào, vẫn có dữ liệu dòng Đầu vào (W1 / W2 giữ đúng). */
      xoaDv(a.cycle_id);
      run(`UPDATE assessment_attempts SET kind = 'mock', attempt_no = 9 WHERE id = ?`, a.id);   // N539 ㉓: còn MT0 có điểm thì mọi nơi lấy MT0
      run(`UPDATE learning_cycles SET baseline_listening = 5, baseline_reading = 5.5, baseline_writing1 = 5, baseline_writing2 = 6, baseline_speaking = 6, baseline_source = 'entrance' WHERE id = ?`, a.cycle_id);
      const k = hoSo();
      assert(!(k.hs.attempts as any[]).some((x) => laMt0DauVao(x, k.bl?.attemptId)) && k.bl?.dauVao?.writing1 === 5 && k.bl.dauVao.writing2 === 6, `không MT0: ${JSON.stringify(k.bl)}`);
      /* MT lộ trình trước làm đầu vào (N153 ④, attempt_no ≠ 0) → không phải MT0. */
      assert(!laMt0DauVao({ id: 7, attemptNo: 3 }, 7) && !laMt0DauVao({ id: 7, attemptNo: 0 }, 8) && !laMt0DauVao({ id: 7, attemptNo: 0 }, null), 'chỉ MT0 đúng id');
      /* Ngăn Tổng kết (lộ trình đã đóng): bản chụp giữ nguồn 'mt0' + lượt MT0 → giao diện gộp một dòng. */
      xoaDv(a.cycle_id);
      run(`UPDATE assessment_attempts SET kind = 'mt0', attempt_no = 0 WHERE id = ?`, a.id);
      run(`UPDATE learning_cycles SET baseline_attempt_id = ?, baseline_source = 'mt0' WHERE id = ?`, a.id, a.cycle_id);
      banChup.ghiBanChup(conn, [a.cycle_id], { lyDo: 'chuyen_lop', ngay: t.TODAY });
      run(`UPDATE learning_cycles SET status = 'abandoned' WHERE id = ?`, a.cycle_id);
      xoaNho();
      const tk = tongKet.tongKetLoTrinh(QLa, a.cycle_id);
      assert(tk.dauVaoNguon === 'mt0' && tk.luot.some((l: any) => l.kind === 'mt0'), `Tổng kết: ${tk.dauVaoNguon} · ${JSON.stringify(tk.luot.map((l: any) => l.kind))}`);
    });
    const s = fs.readFileSync(path.resolve('web/src/modules/students/hoSo/DuongToiTarget.tsx'), 'utf8');   // 23/12: `mocDuong` dựng mốc cho đầu trang, biểu đồ và bảng
    assert(s.includes('const mt0 = attempts.find((a) => laMt0DauVao(a, dauVaoId))') && (s.match(/khoa: 'vao'/g) ?? []).length === 1, 'hồ sơ HV: MT0 làm đầu vào thì chỉ một mốc Đầu vào');
  });

  check('DV-14 · N264 PR-43b (chủ SP 16/12): MỘT tên "Đầu vào · MT0" (Tổng kết, hồ sơ lớp, hộp điểm); HV chỉ có MT0 → đầu hồ sơ lấy MT0, hồ sơ lớp không "chưa có lượt Test có điểm"', () => {
    assert(tenMt0DauVao() === 'Đầu vào · MT0', `tên: ${tenMt0DauVao()}`);
    const doc = (f: string) => fs.readFileSync(path.resolve(f), 'utf8');
    const tk = doc('web/src/modules/students/NganTongKet.tsx');
    const lop = doc('web/src/modules/classes/BangHoSoLop.tsx'), hop = doc('web/src/modules/fasttrack/HopNhapDiem.tsx');
    /* Không còn tên MT0 tự ghép ở các chỗ xem điểm — đều qua tenMt0DauVao. */
    for (const [ten, f] of [['Tổng kết', tk], ['hộp điểm', hop]] as const) {
      assert(f.includes('tenMt0DauVao()') && !f.includes("${t('Đầu vào')} · MT0") && !/\? 'MT0' :/.test(f), `${ten}: tên MT0 phải qua tenMt0DauVao`);
    }
    /* Hồ sơ lớp: cột MT gần nhất + bảng Điểm theo lượt (hai dòng "Đầu vào ›" / "MT0 · W5 OCT"), Kỳ vọng trống, lý do Kết quả. */
    assert(/h\.kind === 'mt0' \? tenMt0DauVao\(\) : dich\(h\.label\)/.test(lop) && lop.includes("h.kind === 'mt0' ? t('Đầu vào') : dich(h.label)") && lop.includes("{h.kind === 'mt0' ? 'MT0 · ' : ''}")
      && /k\.key === 'kv'\) return <OBang key=\{k\.key\} c=\{k\}>\{h\.kind === 'mt0' \? null/.test(lop), 'hồ sơ lớp: tên Đầu vào · MT0 + Kỳ vọng trống');
    assert(lop.includes("t('mới có điểm {ten}', { ten: tenMt0DauVao() })"), 'hồ sơ lớp: chỉ có MT0 → "mới có điểm Đầu vào · MT0"');
    /* Đầu hồ sơ: chưa có lượt Kết quả → lấy MT0 đầu vào có điểm (dauVaoId = baseline.attemptId); dải nguồn ghi tên MT0 không kèm "Mock Test gần nhất". */
    /* 23/12 (Hồ sơ HV mới): đầu hồ sơ nay là `hoSo/DuongToiTarget.tsx`, điều giữ nguyên: chưa có Kết quả thì mốc Đầu vào lấy MT0 của baseline. */
    const dt = doc('web/src/modules/students/hoSo/DuongToiTarget.tsx');
    assert(/dauVaoId = b\?\.attemptId \?\? null/.test(dt) && dt.includes('laMt0DauVao(a, dauVaoId)'), 'đầu hồ sơ HV: mốc Đầu vào lấy MT0 của baseline');
  });

  check('DV-7 · migrate chỉ thêm cột, chạy lặp không báo; dòng cũ giữ nguyên', () => {
    const n = (one('SELECT COUNT(*) n FROM learning_cycles') as any).n;
    const w = (one('SELECT COUNT(*) n FROM learning_cycles WHERE baseline_writing IS NOT NULL') as any).n;
    const ap: string[] = [];
    migratePrDauVao(conn, ap);
    assert(!ap.length, `chạy lặp vẫn báo: ${ap.join()}`);
    assert((one('SELECT COUNT(*) n FROM learning_cycles') as any).n === n && (one('SELECT COUNT(*) n FROM learning_cycles WHERE baseline_writing IS NOT NULL') as any).n === w, 'đổi dòng');
  });
}
