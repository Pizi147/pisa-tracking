/**
 * MT-CU-CHUYEN-LOP (chủ SP 02/12): "HV kể cả có chuyển lớp, thì vẫn sẽ thấy được điểm MT cũ của HV trong danh sách điểm mock" — FT → FT giữ lộ trình,
 * lượt đã thi ở lại `class_id` lớp lúc thi (N71) → bảng điểm lớp MỚI (Điểm theo lớp, lưới theo lượt) vẫn hiện MT cũ, ghi lớp cũ, chỉ xem.
 * Việc / nợ chấm / quyền nhập vẫn theo lớp lúc thi. Mỗi phép kiểm cuộn lại (SAVEPOINT).
 */
export async function runPrMtCuChuyenLopTests(t: any) {
  const { check, assert, conn, P, TODAY } = t;
  console.log('\nMT-CU-CHUYEN-LOP · điểm MT cũ đi theo HV sang lớp FT mới');
  const studentsSvc: any = await import('../students/students.ts');
  const dtl: any = await import('../cham/diemTheoLuot.ts');
  const { scoreDebtCells } = await import('../worklist/scoreDebt.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = (ten: string, fn: () => void) => {
    conn.exec(`SAVEPOINT ${ten}`);
    try { xoaNho(); fn(); } finally { conn.exec(`ROLLBACK TO ${ten}`); conn.exec(`RELEASE ${ten}`); xoaNho(); }
  };
  /* MT đã chấm xong của em đang học ở lớp FT đang chạy (lộ trình đang chạy). */
  const a = conn.prepare(
    `SELECT a.id, a.student_id AS sid, a.class_id, a.attempt_no, c.code, c.branch_id FROM assessment_attempts a
       JOIN classes c ON c.id = a.class_id AND c.status = 'active' AND c.is_fast_track = 1
       JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
       JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
       JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
      WHERE a.kind = 'mock' AND a.status = 'done' AND a.lich_su = 0 ORDER BY a.id LIMIT 1`,
  ).get() as any;
  const dich = a && conn.prepare(`SELECT c.id, c.code, (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' LIMIT 1) AS gvcn
      FROM classes c WHERE c.is_fast_track = 1 AND c.status = 'active' AND c.id != ? AND c.branch_id = ?
       AND NOT EXISTS (SELECT 1 FROM teacher_assignments t2 WHERE t2.class_id = ? AND t2.status = 'active' AND t2.user_id IN
         (SELECT t3.user_id FROM teacher_assignments t3 WHERE t3.class_id = c.id AND t3.is_core = 1 AND t3.status = 'active'))
      ORDER BY c.id LIMIT 1`).get(a.class_id, a.branch_id, a.class_id) as any;
  const hang = (classId: number, p = P.admin) => dtl.bangTheoLuot(p, classId, `mt:${a.attempt_no}`);

  check('MT-CU-1 · chuyển FT → FT: bảng MT cũ ở lớp MỚI có hàng của HV (đúng điểm, ghi lớp cũ), không hàng mờ "chưa có lịch"; lớp cũ vẫn có', () => {
    assert(a && dich, 'seed: cần MT đã chấm ở lớp FT + lớp FT khác cùng chi nhánh');
    thu('mtcu1', () => {
      const cu = hang(a.class_id).ft.rows.find((r: any) => r.attemptId === a.id);
      assert(cu, 'trước khi chuyển: lớp cũ có hàng');
      studentsSvc.transferStudent(P.admin, a.sid, dich.id, TODAY, 'Đổi lịch học', { note: 'Bàn giao' });
      xoaNho();
      assert((conn.prepare('SELECT class_id FROM assessment_attempts WHERE id = ?').get(a.id) as any).class_id === a.class_id, 'tiền đề: MT đã thi ở lại lớp cũ');
      const b = hang(dich.id);
      const r = b.ft.rows.find((x: any) => x.attemptId === a.id);
      assert(r, `lớp mới thiếu MT${a.attempt_no} cũ của HV`);
      assert(r.lopCu === a.code, `ghi lớp cũ: ${r.lopCu}`);
      assert(JSON.stringify(r.result.bands) === JSON.stringify(cu.result.bands), `điểm lệch: ${JSON.stringify(r.result.bands)} ≠ ${JSON.stringify(cu.result.bands)}`);
      assert(!b.chuaCoLich.some((x: any) => x.studentId === a.sid), 'HV vẫn ở hàng mờ "chưa có lịch"');
      assert(r.cells.every((c: any) => !c.viec && !c.overdue), 'ô MT cũ ở lớp mới không là việc / trễ');
      assert(hang(a.class_id).ft.rows.some((x: any) => x.attemptId === a.id && !x.lopCu), 'lớp cũ mất hàng / có nhãn lớp cũ');
    });
  });

  check('MT-CU-2 · quyền ô MT cũ ở lớp mới = quyền ở lớp lúc thi (GVCN lớp mới không sửa L / R / W); ô trống / nợ chấm lớp mới không đổi; không lộ HV ngoài lớp', () => {
    assert(a && dich?.gvcn, 'seed: cần GVCN lớp đích (không dạy lớp cũ)');
    thu('mtcu2', () => {
      const oTrong = (lop: number) => dtl.danhSachLuot(P.admin, lop).luot.reduce((n: number, l: any) => n + l.oTrong, 0);
      studentsSvc.transferStudent(P.admin, a.sid, dich.id, TODAY, 'Đổi lịch học', { note: 'Bàn giao' });
      xoaNho();
      const pGv = loadPrincipal(dich.gvcn);
      const gv = hang(dich.id, pGv);
      const r = gv.ft.rows.find((x: any) => x.attemptId === a.id);
      /* Quyền từng ô = quyền ở lớp lúc thi (GVCN lớp mới chỉ dạy lớp mới; còn ô S thì theo luật S chéo sẵn có). */
      const cu = hang(a.class_id, pGv).ft.rows.find((x: any) => x.attemptId === a.id);
      const quyen = (x: any) => JSON.stringify(x?.cells.map((c: any) => [c.skill, c.canEdit]));
      assert(r && quyen(r) === quyen(cu), `quyền ô MT cũ ở lớp mới ${quyen(r)} ≠ lớp cũ ${quyen(cu)}`);
      assert(r.cells.some((c: any) => !c.canEdit), 'GVCN lớp mới sửa được mọi ô MT cũ');
      /* MT cũ thiếu một điểm (ô trống đã tới tuần): ô trống / nợ là của lớp cũ — lớp mới không đổi số. */
      const [moiTruoc, cuTruoc] = [oTrong(dich.id), oTrong(a.class_id)];
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`).run(a.id);
      xoaNho();
      assert(oTrong(a.class_id) > cuTruoc, `tiền đề: lớp cũ có thêm ô trống (${cuTruoc} → ${oTrong(a.class_id)})`);
      assert(oTrong(dich.id) === moiTruoc, `ô trống lớp mới đổi: ${moiTruoc} → ${oTrong(dich.id)}`);
      assert(!scoreDebtCells(P.admin, TODAY, null, [dich.id]).some((c: any) => c.attemptId === a.id), 'nợ chấm lớp mới có MT cũ');
      const emLop = new Set((conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(dich.id) as any[]).map((x) => x.student_id));
      assert(gv.ft.rows.every((x: any) => emLop.has(x.studentId)), 'bảng lớp mới có HV không học lớp này');
    });
  });
}
