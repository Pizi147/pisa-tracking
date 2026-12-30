/**
 * PHÉP KIỂM TAT-CHECKPOINT (chủ SP 06/11 khuya): "ghi là quá hạn nhưng không có gì để chấm? Tạm thời bỏ hết mặc định test checkpoint đi … để QL tự xếp".
 * Đợt 65c (N557): công tắc toàn hệ thống đổi thành công tắc từng lớp (`classes.cp_tu_dong`), migrate ẩn / hiện đã bỏ; ca còn đúng giữ ở đây.
 *  1. Lớp tắt → vào lớp / quét / thứ Hai không sinh Checkpoint, không việc; bật mà chưa có lượt đầu → chờ Head.
 *  2. Kế hoạch Test có cột Checkpoint kế + Head xếp tay (đơn lẻ, hàng loạt), tắt hay bật đều được.
 *  3. Lượt đã ẩn từ 06/11: không việc Nhập điểm; Head xếp tay / Khôi phục mở lại đúng lượt; quét khi tắt không đụng.
 *  4. Việc Nhập điểm ⇔ panel có bài — mọi tài khoản trên seed, mọi loại Test (gốc lỗi: panel lọc `checkpoint:n` bằng `=== 'checkpoint'`).
 */
export async function runPrTatCpTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const week: any = await import('../platform/week.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const diemTheoLuot: any = await import('../cham/diemTheoLuot.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nTAT-CHECKPOINT · tắt Checkpoint tự sinh, Head xếp tay, việc Nhập điểm ⇔ panel có bài');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const bat = (lop: number) => { conn.prepare('UPDATE classes SET cp_tu_dong = 1 WHERE id = ?').run(lop); xoaNho(); };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const khaiGiang = addDays(week.mondayOf(TODAY), -35);   // tuần học 6 (Checkpoint 1) = tuần này
  const taoLopKet = () => {
    const lop = intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: 'KET', so: '77', startPeriodId: week.ensurePeriod(khaiGiang).id }) as { id: number };
    const r = intake.commitIntake(P.admin, { classId: lop.id, rows: [{ fullName: 'HV Thử Tắt CP', startWeek: khaiGiang, email: emailThu(), dob: '2012-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    return { lop: lop.id, sid: r.studentIds[0] as number };
  };
  const cpCua = (sid: number) => all(`SELECT id, attempt_no AS so, status, cancel_reason FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint' ORDER BY attempt_no`, sid);

  check('TAT-CP-1 · tắt: vào lớp KET, quét khi đọc, quét thứ Hai đều không sinh Checkpoint, không việc Nhập điểm; bật mà lớp chưa có lượt nào: chờ Head', () => {
    thu(() => {
      const { lop, sid } = taoLopKet();
      regular.quetCheckpoint(lop);
      /* Quét thứ Hai (`chotVangDinhKy`) gọi `sinhCheckpointKeTiep(null, …)` — cùng một chặn. */
      assert(regular.sinhCheckpointKeTiep(null, addDays(TODAY, 70)).length === 0, 'tắt: sinhCheckpointKeTiep phải trả rỗng');
      assert(cpCua(sid).length === 0, `tắt: không được có Checkpoint, có ${JSON.stringify(cpCua(sid))}`);
      const viec = mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.filter((i: any) => i.group === 'score' && i.classId === lop);
      assert(viec.length === 0, `tắt: lớp không có việc Nhập điểm, có ${viec.length}`);
    });
    thu(() => {
      const { lop, sid } = taoLopKet();
      bat(lop);
      regular.quetCheckpoint(lop); regular.sinhCheckpointKeTiep(null, addDays(TODAY, 70));
      assert(cpCua(sid).length === 0, `bật, chưa có lượt đầu: ${JSON.stringify(cpCua(sid))}`);
    });
  });

  check('TAT-CP-2 · tắt: Kế hoạch Test có cột Checkpoint kế tiếp (cpTay) — Head xếp tay đơn lẻ + hàng loạt tạo đúng Checkpoint n; bật: vẫn xếp tay được', () => {
    thu(() => {
      const { lop, sid } = taoLopKet();
      const luoi = keHoach.luoiThuong(P.mbManager, lop);
      assert(luoi.cpTay === true, 'tắt: cpTay phải bật');
      assert(luoi.cot.map((c: any) => c.kind).join() === 'cp1', `tắt: cột phải là cp1 (Checkpoint kế tiếp), có ${luoi.cot.map((c: any) => c.kind)}`);
      const pid = week.ensurePeriod(week.mondayOf(TODAY)).id;
      const tuan = { listening: pid, speaking: pid, reading: pid, writing: pid };
      const xem = keHoach.xepHangLoat(P.mbManager, { classId: lop, kind: 'cp1', studentIds: [sid], tuan, xemTruoc: true });
      assert(xem.dong[0].hanhDong === 'tao', `xem trước hàng loạt phải "tao", có ${JSON.stringify(xem.dong[0])}`);
      keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: 'cp1', tuan, force: true });
      const cp = cpCua(sid);
      assert(cp.length === 1 && cp[0].so === 1 && cp[0].status === 'planned', `xếp tay phải tạo Checkpoint 1, có ${JSON.stringify(cp)}`);
      const lich = all(`SELECT skill, planned_period_id AS p FROM attempt_skills WHERE attempt_id = ? AND required = 1`, cp[0].id);
      assert(lich.length === 4 && lich.every((r) => r.p === pid), `lịch 4 môn (L · S · R · W) đúng tuần: ${JSON.stringify(lich)}`);
      let loi: any = null;
      try { keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: 'cp1', tuan, force: true }); } catch (e) { loi = e; }
      assert(loi && /đã có/.test(loi.message), `xếp lại Checkpoint đã có phải chặn, có ${loi?.message}`);
      xoaNho();
      const sau = keHoach.luoiThuong(P.mbManager, lop);
      assert(sau.hang[0].dot.cp1.attemptId === cp[0].id, 'ô cp1 phải trỏ lượt vừa xếp');
    });
    thu(() => {
      const { lop, sid } = taoLopKet();
      bat(lop);
      assert(keHoach.luoiThuong(P.mbManager, lop).cpTay === true, 'bật: vẫn có ô xếp tay');
      const pid = week.ensurePeriod(addDays(week.mondayOf(TODAY), 42)).id;
      const tuan = { listening: pid, speaking: pid, reading: pid, writing: pid };
      const xem = keHoach.xepHangLoat(P.mbManager, { classId: lop, kind: 'cp1', studentIds: [sid], tuan, xemTruoc: true });
      assert(xem.dong[0].hanhDong === 'tao', `bật, hàng loạt: ${JSON.stringify(xem.dong[0])}`);
      keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: 'cp1', tuan });
      assert(cpCua(sid).length === 1, `bật: xếp tay phải tạo Checkpoint 1: ${JSON.stringify(cpCua(sid))}`);
    });
  });

  check('TAT-CP-3 · lượt đã ẩn từ 06/11: không việc Nhập điểm; quét khi tắt không đụng; Head xếp tay, Khôi phục lượt mở lại đúng lượt', () => {
    thu(() => {
      const { lop, sid: a } = taoLopKet();
      const r = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'HV Thử Tắt CP B', startWeek: khaiGiang, email: emailThu(), dob: '2012-01-01' }] });
      const b = r.studentIds[0] as number;
      const pid = week.ensurePeriod(week.mondayOf(TODAY)).id;
      const tuan = { listening: pid, speaking: pid, reading: pid, writing: pid };
      const xep = (sid: number) => keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: 'cp1', tuan, force: true });
      xep(a); xep(b);
      const [a1] = cpCua(a), [b1] = cpCua(b);
      conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled', cancel_reason = ? WHERE id IN (?, ?)`).run(regular.LY_DO_TAT_CP, a1.id, b1.id); xoaNho();
      const st = (id: number) => one('SELECT status, cancel_reason FROM assessment_attempts WHERE id = ?', id);
      regular.quetCheckpoint(lop, addDays(TODAY, 7)); regular.sinhCheckpointKeTiep(null, addDays(TODAY, 70));
      assert(st(a1.id).status === 'cancelled' && st(b1.id).status === 'cancelled', 'tắt: lượt ẩn tự hiện lại');
      const viec = mywork.myWork(P.admin, { nguoi: 'tat-ca' }).items.filter((i: any) => i.group === 'score' && i.classId === lop);
      assert(viec.length === 0, `việc Nhập điểm của bài đã ẩn phải hết: ${viec.map((i: any) => i.key)}`);
      xep(b);
      assert(st(b1.id).status === 'planned' && st(b1.id).cancel_reason === null && cpCua(b).length === 1, `xếp tay phải mở lại lượt ${b1.id}: ${JSON.stringify(st(b1.id))}`);
      attempts.reopenAttempt(P.mbManager, a1.id); xoaNho();
      assert(st(a1.id).status === 'planned', `Khôi phục lượt ${a1.id} phải mở lại: ${JSON.stringify(st(a1.id))}`);
    });
  });

  check('TAT-CP-4 · việc Nhập điểm ⇔ panel có bài: mọi tài khoản seed, Tất cả + Của tôi — panel tuần (chamSheet + thuongTheoBai + HV của việc) / panel lượt', () => {
    const ids = all(`SELECT id FROM users WHERE approval_state = 'approved'`).map((r) => r.id as number);
    let soViec = 0, soCp = 0;
    const hong: string[] = [];
    for (const uid of ids) {
      const p = loadPrincipal(uid);
      for (const nguoi of ['toi', 'tat-ca'] as const) {
        xoaNho();
        const items = (mywork.myWork(p, { nguoi }).items ?? []).filter((i: any) => i.group === 'score' && i.classId);
        for (const it of items) {
          soViec += 1;
          if (it.kind === 'checkpoint') soCp += 1;
          const em = d.emCuaViec(it);
          let co: number;
          if (it.periodId) {
            /* = PanelNhapDiemTuan → LuoiNhung → LuoiChamLop: `/classes/:id/cham?periodId&kind`, lớp thường lọc `thuongTheoBai` (`dongCuaBai`). */
            const s = canCham.chamSheet(p, it.classId, { periodId: it.periodId, kind: it.kind ?? null });
            const rows = s.ft ? s.ft.rows : s.thuong.rows.filter((r: any) => d.dongCuaBai(r.kind, it.kind ?? null));
            co = d.attemptCuaEm(rows, em).size;
          } else {
            const b = diemTheoLuot.bangTheoLuot(p, it.classId, it.luot);
            co = d.attemptCuaEm(b.ft ? b.ft.rows : b.thuong.rows, em).size;
          }
          if (!co) hong.push(`${uid}/${nguoi}: ${it.key} (${it.classCode} · ${it.contextLabel})`);
        }
      }
    }
    assert(soViec > 0 && soCp > 0, `seed phải có việc Nhập điểm (có ${soViec}) và có việc Checkpoint (có ${soCp})`);
    assert(!hong.length, `${hong.length} việc Nhập điểm mở panel rỗng: ${hong.slice(0, 5).join(' | ')}`);
  });
}
