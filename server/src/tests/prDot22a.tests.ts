/**
 * PHÉP KIỂM ĐỢT 22a (N395, chủ SP 24/12): lỗi có sẵn ở máy chủ. Hoàn tác Kết thúc học / Tạm dừng không đóng nhầm việc chính SOS · Huỷ quyết định đổi lộ trình Khác
 * trả đúng tên · HV cũ bấm mở được hồ sơ (N388 ③) · dải "Chỉ xem", "Sắp nhận" ở hồ sơ lớp · SĐT lúc đăng ký. Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot22aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod } = await import('../platform/week.ts');
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  console.log('\nĐỢT 22a · Lỗi có sẵn ở máy chủ');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = (cn = MB, ma = 'MB') => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `${ma} D22A-${++seq}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  /** HV đang học lớp FT, lộ trình `route` (tên `ten` khi Khác), Target 6.5, một lượt MT1. */
  const em = (classId: number, route = 'LT1', ten: string | null = null, cn = MB) => {
    seq += 1;
    const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D22A-${seq}`, `Học viên D22A ${seq}`, `hoc vien d22a ${seq}`, cn, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    const cy = them(`INSERT INTO learning_cycles (student_id, seq, route, route_ten, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,?,?,'FT',6.5,?,?, 'active', ?)`,
      sid, route, ten, ensurePeriod(bd).id, bd, NOW);
    const mt1 = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`,
      cy, sid, classId, ensurePeriod(addDays(T2, -28)).id, NOW);
    xoaNho();
    return { sid, cy, mt1 };
  };

  // ---------------------------------------------------------------- Việc 1 · Hoàn tác Kết thúc học / Tạm dừng
  type Con = 'ph' | 'meeting' | 'gvcn';
  /** Việc phối hợp của lượt SOS: Trao đổi với PH (TVV giữ) · Meeting CX (hai phần) · việc GVCN. */
  const sos = (a: { sid: number; mt1: number }, con: Con[], xongGvcn = false) => {
    const nguon = (kind: string, status = 'pending') => them(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,?,1,?,?)`, a.mt1, a.sid, kind, status, NOW);
    if (con.includes('ph')) them(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Thử', ?, 'mo', ?, ?)`, a.sid, addDays(TODAY, 4), NOW, nguon('talk_family'));
    if (con.includes('meeting')) {
      const m = nguon('cx_meeting_student');
      for (const phan of ['xep_lich', 'ket_qua']) them(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?,?,?, 'mo', ?, ?)`, m, phan, MB, NOW, a.sid);
    }
    if (con.includes('gvcn')) nguon('talk_student', xongGvcn ? 'done' : 'pending');
  };
  const chaXong = (a: { mt1: number }) => !!get('SELECT xong_luc x FROM viec_sos_cha WHERE attempt_id = ?', a.mt1)?.x;
  const lanTuXong = (a: { mt1: number }) => get(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con'`, a.mt1).n as number;
  const conMo = (a: { mt1: number }) => get('SELECT con_mo n FROM v_sos_cha_dem WHERE attempt_id = ?', a.mt1).n as number;
  const DUONG = [['Kết thúc học', 'finished', 'hoanTacKetThuc'], ['Tạm dừng', 'inactive', 'hoanTacTamDung']] as const;
  const diVe = (sid: number, status: string, ham: string) => {
    thv.doiTrangThai(QL, sid, { status, date: TODAY }); xoaNho();
    students[ham](QL, sid); xoaNho();
  };

  for (const [ten, status, ham] of DUONG) {
    for (const [nhan, con] of [['Trao đổi với PH', ['ph']], ['Meeting', ['meeting']], ['Trao đổi với PH + Meeting', ['ph', 'meeting']], ['Trao đổi với PH + Meeting + việc GVCN', ['ph', 'meeting', 'gvcn']]] as [string, Con[]][]) {
      check(`D22A-1 · Hoàn tác ${ten}, việc con ${nhan}: việc con về, việc chính SOS còn mở, Nhật ký không có "tự xong"`, thu(() => {
        const a = em(lop()); sos(a, con);
        const truoc = conMo(a);
        assert(truoc > 0 && !chaXong(a), 'dựng: việc chính đang mở');
        diVe(a.sid, status, ham);
        assert(conMo(a) === truoc, `việc con mở: ${conMo(a)}, trước ${truoc}`);
        assert(!chaXong(a) && lanTuXong(a) === 0, `việc chính bị đóng: xong ${chaXong(a)}, "tự xong" ${lanTuXong(a)}`);
      }));
    }
    check(`D22A-1b · Hoàn tác ${ten}, việc chính đã Hoàn thành từ trước: vẫn xong, giữ người bấm`, thu(() => {
      const a = em(lop()); sos(a, ['ph', 'gvcn']);
      conn.prepare('INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?,?,?)').run(a.mt1, NOW, QL.userId);
      diVe(a.sid, status, ham);
      const c = get('SELECT xong_luc, xong_boi, ly_do FROM viec_sos_cha WHERE attempt_id = ?', a.mt1);
      assert(c.xong_luc === NOW && c.xong_boi === QL.userId && c.ly_do === null && lanTuXong(a) === 0, JSON.stringify(c));
    }));
    check(`D22A-1c · Hoàn tác ${ten}, một việc con đã xong từ trước, việc con khác còn chờ: việc chính còn mở`, thu(() => {
      const a = em(lop()); sos(a, ['ph', 'gvcn'], true);
      assert(!chaXong(a), 'dựng: việc chính đang mở');
      diVe(a.sid, status, ham);
      assert(conMo(a) === 1 && !chaXong(a), `việc con mở ${conMo(a)}, việc chính xong ${chaXong(a)}, "tự xong" ${lanTuXong(a)}`);
      assert(!get(`SELECT 1 FROM notifications WHERE dedup_key GLOB ? AND read_at IS NULL`, `gv:sos:${a.mt1}:xong:*`), 'còn tin "Xong · SOS" chưa đọc');
      /* Meeting xong, còn Trao đổi với PH sau họp: dòng phối hợp đã xong nên không nằm trong các dòng bị đóng. */
      const b = em(lop()); sos(b, ['meeting']);
      const m = get('SELECT id FROM sos_coordination_actions WHERE attempt_id = ?', b.mt1).id;
      them(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Thử', ?, 'mo', ?, ?)`, b.sid, addDays(TODAY, 4), NOW, m);
      conn.prepare(`UPDATE meeting_phan SET trang_thai = 'xong' WHERE phoi_hop_id = ?`).run(m);
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?`).run(m);
      assert(!chaXong(b) && conMo(b) === 1, 'dựng: còn Trao đổi với PH');
      diVe(b.sid, status, ham);
      assert(conMo(b) === 1 && !chaXong(b), `sau họp: việc con mở ${conMo(b)}, việc chính xong ${chaXong(b)}`);
    }));
  }  check('D22A-1d · Quay lại học (Học tiếp) không mở lại việc cũ (luật 26/11): việc con vẫn đóng, việc chính không bị ghi "tự xong"', thu(() => {
    const a = em(lop()); sos(a, ['ph', 'meeting', 'gvcn']);
    thv.doiTrangThai(QL, a.sid, { status: 'inactive', date: TODAY }); xoaNho();
    thv.quayLaiHoc(QL, a.sid, { cach: 'hoc_tiep' }); xoaNho();
    assert(conMo(a) === 0 && !chaXong(a) && lanTuXong(a) === 0, `việc con mở ${conMo(a)}, việc chính xong ${chaXong(a)}`);
  }));
}
