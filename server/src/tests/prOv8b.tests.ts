/**
 * PHÉP KIỂM PR-OV8b — quyền TVV (chủ SP 13/10): sửa mọi thông tin HV kể cả Target (có lý do) và ghi chú, Tạm dừng / Quay lại / Thôi học (+ Hoàn tác),
 * nhập kết quả thi thật; ô TVV chỉ TVV cùng chi nhánh; học thuật vẫn của GV / QL (gọi thẳng API → 403). CX như TVV mọi chi nhánh. Admin giữ như cũ.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrOv8bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P } = t;
  const { can, loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const students: any = await import('../students/students.ts');
  const hangLoat: any = await import('../students/hangLoat.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const profile: any = await import('../students/profile.ts');
  const { lichSuSua }: any = await import('../students/lichSuSua.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const { lopHocCua } = await import('../classes/loTrinhTiep.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { xoaNho, soCauSql, soDongSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  console.log('\nPR-OV8b · quyền TVV: Target, Tạm dừng / Quay lại / Thôi học, kết quả thi thật, ô TVV theo chi nhánh');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const loi = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };

  let seq = 0;
  const tao = (roles: { role: string; branches: string[] }[]) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `ov8b.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-ov8b', fullName: `Thử OV8b ${seq}`, roles }).userId as number;
  };
  const idTvv = tao([{ role: 'consultant', branches: ['CP'] }]);
  const idTvvKhac = tao([{ role: 'consultant', branches: ['MB'] }]);
  const idCx = tao([{ role: 'cx', branches: [] }]);
  const idAdmin = tao([{ role: 'office_admin', branches: ['CP'] }]);
  const idLead = tao([{ role: 'lead_consultant', branches: ['CP'] }]), idLeadKhac = tao([{ role: 'lead_consultant', branches: ['MB'] }]);
  const idKiem = tao([{ role: 'cx', branches: [] }, { role: 'consultant', branches: ['CP'] }]);

  /* Em FT Cẩm Phả đang học, lộ trình đang chạy có Target; lớp có GVCN. */
  const em = one(`SELECT e.student_id id, e.class_id lop, cy.id cycleId FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
      JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' AND cy.route IS NOT NULL
      JOIN students s ON s.id = e.student_id AND s.status = 'active'
      WHERE b.code = 'CP' AND c.is_fast_track = 1 AND c.status = 'active' AND e.status = 'active'
        AND (SELECT COUNT(*) FROM enrollments e2 WHERE e2.class_id = c.id AND e2.status = 'active') > 1
      ORDER BY e.student_id LIMIT 1`);
  const luot = one(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND status != 'cancelled' ORDER BY id LIMIT 1`, em?.cycleId)?.id;
  const caseId = one(`SELECT id FROM sos_cases WHERE student_id = ? ORDER BY id LIMIT 1`, em?.id)?.id
    ?? one(`SELECT id FROM sos_cases ORDER BY id LIMIT 1`)?.id;
  const V = () => ({ TVV: loadPrincipal(idTvv), TVVKhac: loadPrincipal(idTvvKhac), CX: loadPrincipal(idCx), Admin: loadPrincipal(idAdmin) });
  const hs = () => one('SELECT * FROM students WHERE id = ?', em.id);

  check('OV8b-0 · dữ liệu thử đủ (HV FT CP có lộ trình, lượt, Case)', () => {
    assert(em?.id && em.cycleId && luot && caseId, JSON.stringify({ em, luot, caseId }));
  });

  check('OV8b-1 · quyền mới `student.edit_more`: TVV, CX có; Admin, GV, QL không (QL đã có quyền rộng hơn)', () => {
    assert(ROLE_PERMISSIONS.consultant.includes('student.edit_more') && ROLE_PERMISSIONS.cx.includes('student.edit_more'), 'seed TVV / CX thiếu quyền');
    for (const k of ['office_admin', 'teacher', 'manager'] as const) assert(!ROLE_PERMISSIONS[k].includes('student.edit_more'), `${k} không được có`);
    const v = V();
    assert(can(v.TVV, 'student.edit_more', { studentId: em.id }) && can(v.CX, 'student.edit_more', { studentId: em.id }), 'TVV / CX chi nhánh HV phải có');
    assert(!can(v.TVVKhac, 'student.edit_more', { studentId: em.id }), 'TVV chi nhánh khác không được có');
    for (const q of ['student.edit', 'cycle.edit', 'score.edit', 'sos.edit', 'sos.report', 'plan.week', 'request.approve', 'discipline.manage']) {
      /* N52 (chủ SP 18/11): CX sửa phía TVV + Ý thức — không học thuật. */
      const cxCo = q === 'discipline.manage';
      assert(!can(v.TVV, q, { studentId: em.id }) && can(v.CX, q, { studentId: em.id }) === cxCo, `TVV không được có / CX ${cxCo ? 'phải' : 'không được'} có ${q}`);
    }
  });

  check('OV8b-GC · N412 Ghi chú của HV: chỉ TVV, Lead TVV ở chi nhánh của HV nhận và lưu được; vai khác không nhận trường `note`, lưu 403', () => thu(() => {
    conn.prepare('UPDATE students SET note = ? WHERE id = ?').run('Chữ thử OV8b', em.id);
    const v = V();
    const gvcn = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'", em.lop)?.u;
    const gv = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 0 AND status = 'active' AND user_id != ?", em.lop, gvcn)?.u;
    assert(gvcn && gv, `tiền đề: lớp thiếu GVCN / GV: ${gvcn} ${gv}`);
    const ds: [string, any, boolean][] = [
      ['TVV', v.TVV, true], ['Lead TVV', loadPrincipal(idLead), true], ['CX kiêm TVV', loadPrincipal(idKiem), true],
      ['CX', v.CX, false], ['QL', P.cpManager, false], ['QT', P.admin, false], ['Admin', v.Admin, false], ['GVCN', loadPrincipal(gvcn), false], ['GV', loadPrincipal(gv), false],
    ];
    for (const [ten, p, co] of ds) {
      xoaNho();
      const d = profile.studentProfile(p, em.id);
      assert(('note' in d) === co && d.viewer.ghiChu === co && (!co || d.note === 'Chữ thử OV8b'), `${ten}: note ${JSON.stringify(d.note)}, cờ ${d.viewer.ghiChu}, phải ${co}`);
      const e = loi(() => students.updateStudent(p, em.id, { note: `Của ${ten}` }));
      assert(co ? !e && hs().note === `Của ${ten}` : e?.status === 403 && hs().note === 'Chữ thử OV8b', `${ten} lưu: ${e?.status ?? 'được'} · ${hs().note}`);
      conn.prepare('UPDATE students SET note = ? WHERE id = ?').run('Chữ thử OV8b', em.id);
    }
    /* TVV, Lead TVV chi nhánh khác: không mở được hồ sơ (kể cả khi đường trang hồ sơ nới quyền xem), không sửa được. */
    for (const p of [v.TVVKhac, loadPrincipal(idLeadKhac)]) {
      xoaNho();
      assert(loi(() => profile.studentProfile({ ...p, xemCaCn: true }, em.id))?.status === 403, 'TVV chi nhánh khác mở được hồ sơ');
      assert(loi(() => students.updateStudent(p, em.id, { note: 'x' }))?.status === 403, 'TVV chi nhánh khác sửa Ghi chú phải 403');
    }
  }));

  check('OV8b-GC2 · N412 a6: QL, GVCN, CX lưu Sửa thông tin (đổi email) thì Ghi chú giữ nguyên; web chỉ gửi `note` khi có cờ `ghiChu`', () => thu(() => {
    conn.prepare('UPDATE students SET note = ? WHERE id = ?').run('Giữ nguyên', em.id);
    const gvcn = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'", em.lop).u;
    for (const [i, p] of [P.cpManager, loadPrincipal(gvcn), V().CX].entries()) {
      xoaNho();
      students.updateStudent(p, em.id, { fullName: hs().full_name, email: `ov8b.gc${i}@example.com` });
      assert(hs().note === 'Giữ nguyên' && hs().email === `ov8b.gc${i}@example.com`, `${i}: ${hs().note} · ${hs().email}`);
    }
    const web = fs.readFileSync('web/src/modules/students/StudentManagePanel.tsx', 'utf8');
    assert(web.includes('const ghiChu = !!quyen.ghiChu;') && web.includes('...(ghiChu ? { note: note || null } : {})'), 'hộp Sửa thông tin phải theo đúng cờ của máy chủ');
    assert(/data\.viewer\.ghiChu && <GhiChuHv/.test(fs.readFileSync('web/src/modules/students/StudentDetailPage.tsx', 'utf8')), 'nút Ghi chú phải theo đúng cờ của máy chủ');
  }));

  check('OV8b-GC3 · N412 a7: Lịch sử sửa: TVV thấy dòng Ghi chú, QL và CX không', () => thu(() => {
    const v = V();
    students.updateStudent(v.TVV, em.id, { note: 'Ghi chú có trong lịch sử', email: 'ov8b.ls@example.com' });
    const dong = (p: any) => { xoaNho(); return lichSuSua(p, em.id, {}).dong.flatMap((d: any) => d.truong) as { ten: string; moi: string | null }[]; };
    assert(dong(v.TVV).some((x) => x.ten === 'Ghi chú' && x.moi === 'Ghi chú có trong lịch sử'), 'TVV không thấy dòng Ghi chú');
    for (const [ten, p] of [['QL', P.cpManager], ['CX', v.CX]] as const) {
      const d = dong(p);
      assert(d.some((x) => x.ten === 'Email') && !d.some((x) => x.ten === 'Ghi chú') && !JSON.stringify(d).includes('có trong lịch sử'), `${ten}: ${JSON.stringify(d.slice(0, 4))}`);
    }
  }));

  check('OV8b-2 · Target: TVV có lý do → đổi + Hành trình trước → sau; thiếu lý do → 400; TVV chi nhánh khác → 403; CX, Admin (N499 ①) đổi được', () => {
    thu(() => {
      const v = V();
      const c0 = cycles.cycleById(em.cycleId);
      const moi = c0.target_score === 7 ? 6.5 : 7;
      assert(loi(() => cycles.reviseTarget(v.TVV, em.cycleId, { newTarget: moi, reason: '' }))?.status === 400, 'thiếu lý do phải 400');
      assert(loi(() => cycles.reviseTarget(v.TVVKhac, em.cycleId, { newTarget: moi, reason: 'x' }))?.status === 403, 'TVV chi nhánh khác phải 403');
      cycles.reviseTarget(v.TVV, em.cycleId, { newTarget: moi, reason: 'Gia đình đổi kế hoạch' });
      assert(cycles.cycleById(em.cycleId).target_score === moi, 'TVV đổi Target không ăn');
      const j = one(`SELECT title, detail, created_by FROM journey_events WHERE student_id = ? AND event_type = 'target_change' ORDER BY id DESC LIMIT 1`, em.id);
      assert(j?.created_by === idTvv && j.detail === 'Gia đình đổi kế hoạch' && /→/.test(j.title), `Hành trình: ${JSON.stringify(j)}`);
      cycles.reviseTarget(v.CX, em.cycleId, { newTarget: c0.target_score, reason: 'CX trả lại' });
      assert(cycles.cycleById(em.cycleId).target_score === c0.target_score, 'CX đổi Target không ăn');
      cycles.reviseTarget(v.Admin, em.cycleId, { newTarget: moi, reason: 'Admin đổi' });
      assert(cycles.cycleById(em.cycleId).target_score === moi, 'Admin đổi Target không ăn');
      /* PATCH /cycles (đường chung của QL: ghi chú lộ trình, trạng thái…) vẫn chặn Target — Target của TVV chỉ đi `target-revision`. Tuần bắt đầu: OV8b-TUAN. */
      assert(loi(() => cycles.updateCycle(v.TVV, em.cycleId, { targetScore: moi, lyDo: 'x' }))?.status === 403, 'TVV đổi Target qua PATCH /cycles phải 403');
    });
  });

  check('OV8b-TUAN · [XM-C1] Tuần bắt đầu: TVV chi nhánh HV, CX (N52), Admin (N499 ①) đổi được (MT chưa thi dời như QL, MT có điểm giữ, nhật ký) · TVV chi nhánh khác 403 · ô hiện đúng vai · Bổ sung hồ sơ xong', () => {
    thu(() => {
      const v = V();
      const c0 = cycles.cycleById(em.cycleId);
      const tuan0 = one('SELECT week_start FROM report_periods WHERE id = ?', c0.start_period_id)?.week_start as string;
      const moi = t.addDays(tuan0, 7);
      /* N52 (chủ SP 18/11): CX sửa Tuần bắt đầu như QL — không còn trong danh sách 403. */
      for (const [ten, p] of [['TVV khác', v.TVVKhac]] as const) {
        assert(loi(() => cycles.updateCycle(p, em.cycleId, { startWeek: moi }))?.status === 403, `${ten} sửa tuần bắt đầu phải 403`);
        assert(loi(() => cycles.updateCycle(p, em.cycleId, { startPeriodId: 1 }))?.status === 403, `${ten} gửi startPeriodId phải 403`);
      }
      /* Ô ở Sửa thông tin theo cùng luật máy chủ. */
      const ve = (p: any) => (xoaNho(), profile.studentProfile(p, em.id)?.viewer?.doiTuanBatDau);
      assert(ve(v.TVV) === true && ve(v.CX) === true && ve(v.Admin) === true && ve(P.cpManager) === true, `cờ doiTuanBatDau: TVV ${ve(v.TVV)} CX ${ve(v.CX)} Admin ${ve(v.Admin)} QL ${ve(P.cpManager)}`);
      /* Kiểm dữ liệu nhập như QL (cùng `docTuanBatDau`). */
      assert(loi(() => cycles.updateCycle(v.TVV, em.cycleId, { startWeek: 'abc' }))?.status === 400, 'tuần sai dạng phải 400');
      /* Lịch: lượt MT tự xếp chưa có điểm dời theo, lượt có điểm giữ (cùng `apLichMacDinh` của QL). */
      const lich = () => new Map(all(`SELECT a.id, a.planned_period_id w, EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id) co_diem, a.plan_source
          FROM assessment_attempts a WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status != 'cancelled'`, em.cycleId).map((r) => [r.id, r]));
      const truoc = lich();
      /* Turso: TVV đổi tuần = đúng đường QL (+ kiểm quyền `duocDoiMon`), không câu lặp. */
      const doQl = (() => { conn.exec('SAVEPOINT ql'); try { xoaNho(); const c0 = soCauSql(), d0 = soDongSql(); cycles.updateCycle(P.cpManager, em.cycleId, { startWeek: moi, doiMt: true }); return [soCauSql() - c0, soDongSql() - d0]; } finally { conn.exec('ROLLBACK TO ql'); conn.exec('RELEASE ql'); xoaNho(); } })();
      const c1 = soCauSql(), d1 = soDongSql();
      cycles.updateCycle(v.TVV, em.cycleId, { startWeek: moi, doiMt: true });
      const doTvv = [soCauSql() - c1, soDongSql() - d1];
      console.log(`    PATCH /cycles tuần bắt đầu: QL ${doQl[0]} câu / ${doQl[1]} dòng · TVV ${doTvv[0]} câu / ${doTvv[1]} dòng`);
      assert(doTvv[0] <= TRAN_GHI_LO.doiTuanBatDau, `TVV đổi tuần ${doTvv[0]} câu > ${TRAN_GHI_LO.doiTuanBatDau}`);
      assert(one('SELECT week_start FROM report_periods WHERE id = ?', cycles.cycleById(em.cycleId).start_period_id)?.week_start === moi, 'TVV đổi tuần bắt đầu không ăn');
      const sau = lich();
      for (const [id, r] of truoc) if (r.co_diem) assert(sau.get(id)?.w === r.w, `MT có điểm ${id} không được dời`);
      const tuXep = [...truoc.values()].filter((r) => !r.co_diem && r.plan_source !== 'manual');
      assert(!tuXep.length || tuXep.some((r) => sau.get(r.id)?.w !== r.w), `MT chưa thi không dời: ${JSON.stringify(tuXep)}`);
      const nk = one(`SELECT actor_user_id FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.update' ORDER BY id DESC LIMIT 1`, em.cycleId);
      assert(nk?.actor_user_id === idTvv, `nhật ký: ${JSON.stringify(nk)}`);
    });
  });

  check('OV8b-TUAN-2 · [XM-C1] việc "Bổ sung hồ sơ thiếu" của TVV (Công việc · chuông · sổ cùng `myWork`): thiếu Tuần bắt đầu → có HV; TVV điền → hết', () => {
    thu(() => {
      const v = V();
      conn.prepare("UPDATE students SET consultant_user_id = ?, dob = COALESCE(dob, '2010-01-01'), email = COALESCE(email, 'ov8b.tuan@example.com') WHERE id = ?").run(idTvv, em.id);
      conn.prepare('UPDATE learning_cycles SET start_period_id = NULL, target_score = COALESCE(target_score, 6.5) WHERE id = ?').run(em.cycleId);
      const coEm = () => { xoaNho(); return (mywork.myWork(loadPrincipal(idTvv), {}).items ?? []).some((it: any) => it.group === 'bo_sung_ho_so' && (it.emIds ?? []).includes(em.id)); };
      assert(coEm(), 'thiếu Tuần bắt đầu mà việc Bổ sung hồ sơ không có HV');
      cycles.updateCycle(v.TVV, em.cycleId, { startWeek: demoToday() });
      assert(!coEm(), 'TVV điền Tuần bắt đầu xong mà việc vẫn còn HV');
    });
  });

  check('OV8b-3 · Ghi chú: TVV sửa và xoá được; CX (N412), Admin 403', () => {
    thu(() => {
      const v = V();
      students.updateStudent(v.TVV, em.id, { note: 'Phụ huynh hẹn gọi lại' });
      assert(hs().note === 'Phụ huynh hẹn gọi lại', `ghi chú: ${hs().note}`);
      assert(loi(() => students.updateStudent(v.CX, em.id, { note: null }))?.status === 403 && hs().note === 'Phụ huynh hẹn gọi lại', 'CX xoá ghi chú phải 403');
      students.updateStudent(v.TVV, em.id, { note: null });
      assert(hs().note === null, 'TVV xoá ghi chú không ăn');
      assert(loi(() => students.updateStudent(v.Admin, em.id, { note: 'x' }))?.status === 403, 'Admin sửa ghi chú phải 403');
    });
  });

  check('OV8b-4 · Tạm dừng → Quay lại học → Thôi học → Hoàn tác: TVV làm được, đúng luật cũ; TVV chi nhánh khác → 403; Admin chi nhánh Tạm dừng / Kết thúc (N143); cờ menu đúng', () => {
    thu(() => {
      const v = V();
      const homNay = demoToday();
      const q = lopHocCua(v.TVV, em.id, { class_id: em.lop }).quyen;
      assert(q.tamDung && q.quayLai && q.ketThuc && !q.luuTru && !q.hocLai && q.chuyenLop /* N286 */ && !q.ghiLoTrinhTiep, `cờ TVV: ${JSON.stringify(q)}`);
      const qa = lopHocCua(v.Admin, em.id, { class_id: em.lop }).quyen;
      /* N143 (chủ SP 06/12): Admin chi nhánh của em Tạm dừng / Kết thúc được · N224 ① (chủ SP 15/12) thay "không Quay lại học": Admin cũng Quay lại học. */
      assert(qa.tamDung && qa.ketThuc && qa.quayLai, `cờ Admin: ${JSON.stringify(qa)}`);
      assert(loi(() => students.setStudentStatus(v.TVVKhac, em.id, 'inactive', homNay, 'x'))?.status === 403, 'TVV chi nhánh khác phải 403');
      students.setStudentStatus(v.TVV, em.id, 'inactive', homNay, 'HV ốm');
      assert(hs().status === 'inactive', 'Tạm dừng không ăn');
      assert(one(`SELECT status FROM enrollments WHERE student_id = ? ORDER BY id DESC LIMIT 1`, em.id).status === 'paused', 'ghi danh phải paused');
      students.setStudentStatus(v.TVV, em.id, 'active', homNay);
      assert(hs().status === 'active', 'Quay lại học không ăn');
      students.setStudentStatus(v.TVV, em.id, 'finished', homNay, 'Gia đình chuyển nhà');
      assert(hs().status === 'finished' && cycles.cycleById(em.cycleId).status === 'abandoned', 'Thôi học phải đóng lộ trình');
      const r = hangLoat.chay(v.TVV, { viec: 'hoan-tac-ket-thuc', studentIds: [em.id] });
      assert(r.ok.includes(em.id) && !r.failed.length, `Hoàn tác: ${JSON.stringify(r)}`);
      assert(hs().status === 'active' && cycles.cycleById(em.cycleId).status === 'active', 'Hoàn tác phải mở lại lộ trình');
      /* Lưu trữ hàng loạt vẫn chỉ QL · N224 ① (chủ SP 15/12): Kết thúc học / Học lại hàng loạt = hàm một em — TVV làm được (prN224 N224-1). */
      for (const viec of ['luu-tru'] as const) {
        assert(loi(() => hangLoat.chay(v.TVV, { viec, studentIds: [em.id], lyDo: 'x' }))?.status === 403, `TVV hàng loạt ${viec} phải 403`);
      }
      assert(loi(() => hangLoat.chay(v.TVVKhac, { viec: 'hoan-tac-ket-thuc', studentIds: [em.id] }))?.status === 403, 'Hoàn tác chi nhánh khác phải 403');
      assert(loi(() => students.archiveStudent(v.TVV, em.id))?.status === 403, 'TVV lưu trữ phải 403');
    });
  });

  check('OV8b-5 · Thôi học HV CUỐI lớp, lớp đã đóng → TVV Hoàn tác → hỏi (N273 c13) → đồng ý → lớp mở lại (không đòi quyền lớp)', () => {
    thu(() => {
      const v = V();
      const homNay = demoToday();
      for (const r of all(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id != ?`, em.lop, em.id)) {
        students.setStudentStatus(P.admin, r.id, 'finished', homNay, 'dọn lớp thử');
      }
      students.setStudentStatus(v.TVV, em.id, 'finished', homNay, 'Thôi');
      /* Lớp hết HV đã đóng (N229: lượt quét `dongLopTrong`) — giả lập đúng kết quả đó (lớp đóng, không còn em học). */
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(homNay, em.lop);
      const hoi = (() => { try { hangLoat.chay(v.TVV, { viec: 'hoan-tac-ket-thuc', studentIds: [em.id] }); return null; } catch (e: any) { return e; } })();
      assert(hoi?.status === 409 && hoi.details?.canXacNhan, `phải hỏi mở lại lớp: ${hoi?.status} ${hoi?.message}`);
      const r = voiXacNhan(() => hangLoat.chay(v.TVV, { viec: 'hoan-tac-ket-thuc', studentIds: [em.id] }));
      assert(r.ok.includes(em.id), `Hoàn tác: ${JSON.stringify(r)}`);
      assert(one('SELECT status FROM classes WHERE id = ?', em.lop).status === 'active', 'lớp phải mở lại');
    });
  });

  check('OV8b-6 · Kết quả thi thật: TVV / CX nhập được (L R W S, ngày thi, Không thi); TVV chi nhánh khác → 403; Admin chi nhánh HV được (RA-2511 Q4)', () => {
    thu(() => {
      const v = V();
      const ngay = demoToday();
      assert(thiThat.coTheNhapThiThat(v.TVV, { id: em.cycleId, student_id: em.id }), 'coTheNhapThiThat phải nhận TVV');
      assert(loi(() => thiThat.datKetQuaThiThat(v.TVVKhac, em.cycleId, { ngayThi: ngay, l: 6, r: 6, w: 6, s: 6 }))?.status === 403, 'TVV chi nhánh khác phải 403');
      assert(thiThat.coTheNhapThiThat(v.Admin, { id: em.cycleId, student_id: em.id }), 'RA-2511 Q4: Admin chi nhánh HV nhập được');
      thiThat.datKetQuaThiThat(v.TVV, em.cycleId, { ngayThi: ngay, l: 6, r: 6.5, w: 5.5, s: 6 });
      const c = cycles.cycleById(em.cycleId);
      assert(c.thi_that_l === 6 && c.thi_that_r === 6.5 && c.thi_that_ngay === ngay, `thi thật: ${JSON.stringify([c.thi_that_l, c.thi_that_r, c.thi_that_ngay])}`);
      thiThat.datKetQuaThiThat(v.CX, em.cycleId, { khongThi: true });
      assert(!!cycles.cycleById(em.cycleId).thi_that_khong_thi, 'CX Không thi không ăn');
    });
  });

  check('OV8b-7 · Ô TVV: chỉ TVV cùng chi nhánh của HV; gán TVV khác chi nhánh → 400 (câu rõ); TVV cũ khác chi nhánh gửi lại không chặn', () => {
    thu(() => {
      const v = V();
      const ds = students.dsTvv(em.id) as { id: number }[];
      assert(ds.some((x) => x.id === idTvv) && !ds.some((x) => x.id === idTvvKhac), `dsTvv: ${JSON.stringify(ds)}`);
      const e = loi(() => students.updateStudent(v.TVV, em.id, { consultantUserId: idTvvKhac }));
      assert(e?.status === 400 && /^TVV:.*chi nhánh/.test(e.message), `khác chi nhánh: ${e?.status} ${e?.message}`);
      assert(loi(() => students.updateStudent(P.admin, em.id, { consultantUserId: idTvvKhac }))?.status === 400, 'Quản trị cũng không gán khác chi nhánh');
      students.updateStudent(v.TVV, em.id, { consultantUserId: idTvv });
      assert(hs().consultant_user_id === idTvv, 'gán cùng chi nhánh không ăn');
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(idTvvKhac, em.id);
      students.updateStudent(v.TVV, em.id, { consultantUserId: idTvvKhac, fullName: hs().full_name });
      assert(hs().consultant_user_id === idTvvKhac, 'TVV cũ gửi lại phải giữ');
    });
  });

  check('OV8b-8 · hồ sơ HV: viewer TVV có coTheSuaThem (Target thẳng, Kết quả thi thật); Admin không', () => {
    const v = V();
    const a = profile.studentProfile(v.TVV, em.id).viewer;
    assert(a.coTheSuaThem === true && a.canEdit === false && a.canEditCycle === false, `TVV: ${JSON.stringify(a)}`);
    assert(profile.studentProfile(v.Admin, em.id).viewer.coTheSuaThem === false, 'Admin không có coTheSuaThem');
  });

  await checkAsync('OV8b-9 · migrate prOv8b: DB cũ chưa có quyền → TVV, CX có; chạy lần hai không đổi gì; vai khác không nới', async () => {
    const { migratePrOv8b } = await import('../migrate/prOv8b.ts');
    thu(() => {
      const pid = one(`SELECT id FROM permissions WHERE key = 'student.edit_more'`)?.id;
      if (pid) { conn.prepare('DELETE FROM role_permissions WHERE permission_id = ?').run(pid); conn.prepare('DELETE FROM permissions WHERE id = ?').run(pid); }
      const lan1: string[] = [];
      migratePrOv8b(conn, lan1);
      assert(lan1.length === 1, `lần 1: ${lan1.join(' | ')}`);
      const vai = all(`SELECT r.key FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id WHERE p.key = 'student.edit_more'`)
        .map((x) => x.key).sort().join(',');
      assert(vai === 'consultant,cx', `vai có quyền: ${vai}`);
      const lan2: string[] = [];
      migratePrOv8b(conn, lan2);
      assert(!lan2.length, `lần 2 vẫn đổi: ${lan2.join(' | ')}`);
    });
  });

  // ---------------------------------------------------------------- HTTP thật: mỗi đường học thuật TVV gọi thẳng → 403
  const { createApp } = await import('../app.ts');
  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (method: string, url: string, cookie: string, body?: unknown) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, {
      method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    let json: any = null;
    try { json = await res.json(); } catch { /* không thân */ }
    return { status: res.status, json };
  };
  const vao = async (userId: number) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }),
    });
    return (res.headers.get('set-cookie') ?? '').split(';')[0];
  };

  try {
    await checkAsync('OV8b-10 · TVV / CX (N52: trừ Ý thức, Tuần bắt đầu, chuyển lớp, bước tiếp) gọi thẳng API học thuật → 403 từng đường (điểm, Case / PA, Ý thức, Lộ trình tiếp theo, KQĐR, lịch Test, Lưu trữ, Chuyển lớp, bước tiếp sau thi)', async () => {
      const tv = await vao(idTvv); const cx = await vao(idCx);
      const duong: [string, string, string, unknown?][] = [
        ['nhập điểm', 'PUT', `/attempts/${luot}/scores/listening`, { rawScore: 30, rawTotal: 40 }],
        ['dời tuần lượt', 'POST', `/attempts/${luot}/week`, { periodId: 1 }],
        ['xoá lịch lượt (BD-3: thay /cancel)', 'POST', `/attempts/${luot}/bo-tuan`, {}],
        ['báo Case', 'POST', '/cases/report', { studentId: em.id, skill: 'L', note: 'x' }],
        ['xác nhận Case', 'POST', `/cases/${caseId}/xac-nhan`, {}],
        ['thêm PA', 'POST', `/cases/${caseId}/interventions`, { kind: 'tutor', note: 'x' }],
        ['kết quả Case', 'POST', `/cases/${caseId}/outcome`, { outcome: 'resolved' }],
        ['xử lý Ý thức', 'POST', `/students/${em.id}/y-thuc/xu-ly`, {}],
        ['kết luận FT', 'PUT', `/students/${em.id}/ket-luan-ft`, { ketLuan: 'dat' }],
        ['tuần bắt đầu / lộ trình', 'PATCH', `/cycles/${em.cycleId}`, { startWeek: '2026-10-05' }],
        /* N224 ① (chủ SP 15/12): Học lại + Kết thúc hàng loạt — TVV / CX thuộc nhóm xử lý Lưu trữ, làm được (prN224 N224-1). */
        ['Lưu trữ', 'POST', '/hang-loat-hoc-vien', { viec: 'luu-tru', studentIds: [em.id] }],
        ['Chuyển lớp', 'POST', `/students/${em.id}/transfer`, { toClassId: em.lop, lyDo: 'thử' }],
        /* OV-8a: bước tiếp sau thi thật chỉ QL — OV-12a (chủ SP 14/10): TVV của chi nhánh chọn được (phép kiểm OV12a-6), CX vẫn 403. */
        ['chọn bước tiếp sau thi', 'POST', `/cycles/${em.cycleId}/buoc-tiep`, { chon: 'ket_thuc' }],
        ['bỏ chọn bước tiếp', 'DELETE', `/cycles/${em.cycleId}/buoc-tiep`],
      ];
      const sai: string[] = [];
      for (const [ten, ck] of [['TVV', tv], ['CX', cx]] as const) {
        for (const [viec, m, url, body] of duong) {
          if (ten === 'TVV' && (url.endsWith('/buoc-tiep') || viec === 'Chuyển lớp')) continue;   // N286: TVV chuyển lớp được trong chi nhánh (prN286)
          if (ten === 'TVV' && m === 'PATCH' && url === `/cycles/${em.cycleId}`) continue;   // [XM-C1]: TVV đổi được Tuần bắt đầu (OV8b-TUAN)
          /* N52 (chủ SP 18/11): CX sửa phía TVV + Ý thức + chuyển lớp (`class.edit`) — không gọi các đường đó (đổi dữ liệu thật); học thuật vẫn 403. */
          if (ten === 'CX' && ['xử lý Ý thức', 'tuần bắt đầu / lộ trình', 'Chuyển lớp', 'chọn bước tiếp sau thi', 'bỏ chọn bước tiếp'].includes(viec)) continue;
          const r = await goi(m, url, ck, body);
          if (r.status !== 403) sai.push(`${ten} ${viec}: ${r.status} ${r.json?.error ?? ''}`);
        }
      }
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('OV8b-11 · TVV qua HTTP: đổi Target có lý do, sửa ghi chú → 200', async () => {
      const tv = await vao(idTvv);
      const c0 = cycles.cycleById(em.cycleId);
      const s0 = hs();
      const cu = c0.khong_cam_ket ? 'KCK' : c0.target_score;
      try {
        const moi = c0.target_score === 7 ? 6.5 : 7;
        let r = await goi('POST', `/cycles/${em.cycleId}/target-revision`, tv, { newTarget: moi, reason: 'Thử HTTP' });
        assert(r.status === 200 && cycles.cycleById(em.cycleId).target_score === moi, `Target: ${r.status} ${r.json?.error}`);
        r = await goi('PATCH', `/students/${em.id}`, tv, { note: 'Thử HTTP' });
        assert(r.status === 200 && hs().note === 'Thử HTTP', `ghi chú: ${r.status} ${r.json?.error}`);
      } finally {
        /* HTTP không bọc được trong ROLLBACK — trả Target (cùng đường) và ghi chú về như cũ. */
        await goi('POST', `/cycles/${em.cycleId}/target-revision`, tv, { newTarget: cu, reason: 'Trả lại sau phép thử' });
        conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(s0.note, em.id);
        xoaNho();
      }
    });
  } finally {
    may.close();
  }
}
