/**
 * PHÉP KIỂM N198 (NV báo, chủ SP duyệt 10/12): lộ trình FT đã kết thúc → MT / Test của nó chỉ xem với mọi vai, trừ Head + Quản trị;
 * ô chưa thi của nó không còn là nợ điểm / việc. Lộ trình đang chạy không đổi.
 */
export async function runPrN198Tests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, checkAsync, assert, conn, P, TODAY, classId } = t;
  const { chanLuotLtDong, nhanLoTrinhCua, KHOA_MOC_N199 } = await import('../fasttrack/loTrinhDong.ts');
  const { migratePrN199 } = await import('../migrate/prN199.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { attemptDetail } = await import('../fasttrack/attempts.ts');
  const { scoreDebtCells } = await import('../worklist/scoreDebt.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { LUOT_LO_TRINH_CUOI_SQL } = await import('../students/tamDung.ts');
  const { huyMtLoTrinhDong } = await import('../fasttrack/mt0.ts');
  const { dichLichSauNghi, traLichSauNghi } = await import('../fasttrack/dichLichNghi.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nN198 — MT lộ trình đã kết thúc: chỉ Head / QT sửa, không còn nợ điểm');
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const L = classId('MB FT 101');
  /* Lượt MT của lớp còn ô chờ điểm (đã tới tuần) trong lộ trình FT đang chạy. */
  const luot = conn.prepare(
    `SELECT a.id, a.cycle_id, a.student_id, a.o_cho_tu FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND cy.route IS NOT NULL AND cy.status = 'active' AND a.o_cho_tu <= ?
      ORDER BY a.id LIMIT 1`).get(L, TODAY) as any;

  check('N198 · nhãn lộ trình: "LT1" · "LT1 2" (lộ trình cùng loại thứ hai) · tên Khác; "LT1 · MT2"', () => {
    assert(d.nhanLoTrinhMt({ route: 'LT1', thuTu: 1 }, 'MT2') === 'LT1 · MT2', d.nhanLoTrinhMt({ route: 'LT1', thuTu: 1 }, 'MT2'));
    assert(d.nhanLoTrinhMt({ route: 'RF', thuTu: 2 }) === 'RF 2', d.nhanLoTrinhMt({ route: 'RF', thuTu: 2 }));
    assert(d.nhanLoTrinhMt({ route: 'KHAC', routeTen: 'Luyện S' }, 'MT1') === 'Luyện S · MT1', d.nhanLoTrinhMt({ route: 'KHAC', routeTen: 'Luyện S' }, 'MT1'));
    assert(d.nhanLoTrinhMt({ route: null }, 'MT1') === 'MT1', 'lớp thường: không nhãn lộ trình');
  });

  check('N198 · lộ trình đang chạy: GV + GVCN sửa như cũ, ô chờ vẫn là nợ điểm', () => {
    assert(luot, 'seed thiếu lượt MT còn ô chờ ở MB FT 101');
    for (const p of [P.lrTeacher, P.coreTeacher, P.mbManager, P.admin]) assert(loi(() => chanLuotLtDong(p, luot.id)) === null, `vai ${p.userId} bị chặn ở lộ trình đang chạy`);
    assert(attemptDetail(P.mbManager, luot.id).loTrinh?.dong === false, 'lộ trình đang chạy: không cờ đã kết thúc');
    assert(attemptDetail(P.lrTeacher, luot.id).cells.some((c: any) => c.skill === 'listening' && c.canEdit), 'GV L sửa được Listening khi lộ trình đang chạy (phép kiểm cổng bên dưới không rỗng)');
    assert(scoreDebtCells(P.admin, TODAY, null, [L]).some((c: any) => c.attemptId === luot.id), 'ô chờ của lộ trình đang chạy là nợ điểm');
  });

  /* Kết thúc TRƯỚC tuần test của ô chờ (`o_cho_tu` > ngày kết thúc) — không phải "chờ điểm" (N199): chỉ xem. */
  const dongTruoc = () => conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = date(?, '-1 day') WHERE id = ?`).run(luot.o_cho_tu, luot.cycle_id);
  check('N198 · lộ trình đã kết thúc: GV / GVCN không dời / bỏ kỹ năng được (điểm thì được — N363, prDot13), Head + QT sửa được; ô chờ không còn là nợ điểm', () => thu(() => {
    dongTruoc();
    const nhan = nhanLoTrinhCua(luot.cycle_id);
    for (const p of [P.lrTeacher, P.coreTeacher, P.sTeacher]) {
      const e = loi(() => chanLuotLtDong(p, luot.id));
      assert(e?.status === 403 && e.message.includes(`Lộ trình ${nhan} đã kết thúc`), `GV phải 403: ${e?.status} ${e?.message}`);
      const dt = attemptDetail(p, luot.id);
      assert(dt.loTrinh?.chiXem === false && !dt.viewer.canPlanWeek && !dt.viewer.canCancel, `GV không sửa lịch: ${JSON.stringify(dt.viewer)}`);
    }
    for (const p of [P.mbManager, P.admin]) {
      assert(loi(() => chanLuotLtDong(p, luot.id)) === null, `Head / QT phải sửa được (${p.userId})`);
      assert(attemptDetail(p, luot.id).loTrinh?.chiXem === false, 'Head / QT không bị chỉ xem');
    }
    assert(!scoreDebtCells(P.admin, TODAY, null, [L]).some((c: any) => c.attemptId === luot.id), 'ô chờ của lộ trình đã kết thúc không còn là nợ điểm');
  }));
  check('N199 · kết thúc khi ô chờ đã tới tuần test = "chờ điểm": GV vẫn nhập, vẫn là nợ điểm, vẫn là lượt hiện tại; đủ điểm thì chỉ xem', () => thu(() => {
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, luot.cycle_id);
    assert(loi(() => chanLuotLtDong(P.lrTeacher, luot.id)) === null, 'GV phải nhập được lượt chờ điểm');
    const dt = attemptDetail(P.lrTeacher, luot.id);
    assert(dt.loTrinh?.dong === true && dt.loTrinh.choDiem === true && dt.loTrinh.chiXem === false, JSON.stringify(dt.loTrinh));
    assert(dt.cells.some((c: any) => c.skill === 'listening' && c.canEdit), 'ô Listening sửa được');
    assert(scoreDebtCells(P.admin, TODAY, null, [L]).some((c: any) => c.attemptId === luot.id), 'chờ điểm vẫn là nợ điểm');
    /* Lộ trình FT mới bắt đầu sau ô chờ: lượt cũ KHÔNG bị thay (trước N199: bị thay ngay → GV gõ nhầm điểm vào MT1 lộ trình mới). */
    const seq = (conn.prepare('SELECT MAX(seq) m FROM learning_cycles WHERE student_id = ?').get(luot.student_id) as any).m + 1;
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, status, started_at, created_at) VALUES (?, ?, 'LT2', 'FT', 'active', ?, ?)`)
      .run(luot.student_id, seq, TODAY, TODAY);
    const hienTai = (id: number) => !!conn.prepare(`SELECT 1 FROM assessment_attempts a WHERE a.id = ? AND ${LUOT_LO_TRINH_CUOI_SQL('a')}`).get(id);
    assert(hienTai(luot.id), 'lượt chờ điểm của lộ trình FT cũ phải còn là lượt hiện tại');
    conn.prepare('UPDATE assessment_attempts SET o_cho_tu = NULL WHERE id = ?').run(luot.id);   // đủ điểm: cờ ô chờ hết
    xoaNho();
    assert(loi(() => chanLuotLtDong(P.lrTeacher, luot.id))?.status === 403, 'đủ điểm rồi: GV chỉ xem');
    assert(loi(() => chanLuotLtDong(P.mbManager, luot.id)) === null, 'Head vẫn sửa');
  }));

  check('N199 dữ liệu cũ · lộ trình kết thúc TRƯỚC mốc deploy: không "chờ điểm" (GV chỉ xem, không nợ điểm, bị lộ trình mới thay), Head / QT vẫn nhập; từ mốc thì chờ điểm', () => thu(() => {
    const datMoc = (v: string) => conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_MOC_N199, v, TODAY);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, luot.cycle_id);
    const seq = (conn.prepare('SELECT MAX(seq) m FROM learning_cycles WHERE student_id = ?').get(luot.student_id) as any).m + 1;
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, status, started_at, created_at) VALUES (?, ?, 'LT2', 'FT', 'active', ?, ?)`)
      .run(luot.student_id, seq, TODAY, TODAY);
    const hienTai = () => !!conn.prepare(`SELECT 1 FROM assessment_attempts a WHERE a.id = ? AND ${LUOT_LO_TRINH_CUOI_SQL('a')}`).get(luot.id);
    const no = () => scoreDebtCells(P.admin, TODAY, null, [L]).some((c: any) => c.attemptId === luot.id);
    datMoc((conn.prepare(`SELECT date(?, '+1 day') v`).get(TODAY) as any).v);   // kết thúc hôm nay < mốc ngày mai = trước deploy
    xoaNho();
    assert(loi(() => chanLuotLtDong(P.lrTeacher, luot.id))?.status === 403, 'trước mốc: GV chỉ xem');
    assert(attemptDetail(P.lrTeacher, luot.id).loTrinh?.choDiem === false, 'trước mốc: không cờ chờ điểm');
    assert(!no(), 'trước mốc: không nợ điểm');
    assert(!hienTai(), 'trước mốc: lượt cũ bị lộ trình mới thay như trước N199');
    for (const p of [P.mbManager, P.admin]) assert(loi(() => chanLuotLtDong(p, luot.id)) === null, `trước mốc: Head / QT vẫn nhập (${p.userId})`);
    datMoc(TODAY);   // kết thúc đúng ngày mốc = sau deploy
    xoaNho();
    assert(loi(() => chanLuotLtDong(P.lrTeacher, luot.id)) === null && no() && hienTai(), 'từ mốc: chờ điểm như N199');
    /* migrate: ghi mốc = hôm nay khi chưa có, lần hai không ghi đè. */
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_MOC_N199);
    const ap: string[] = [];
    migratePrN199(conn, ap);
    assert(ap.length === 1 && (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(KHOA_MOC_N199) as any).value === demoToday(), JSON.stringify(ap));
    datMoc('2000-01-01'); migratePrN199(conn, ap);
    assert(ap.length === 1 && (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(KHOA_MOC_N199) as any).value === '2000-01-01', 'lần hai không ghi đè mốc');
  }));

  check('N198 ④ / N199 · kết thúc lộ trình: MT chưa điểm tuần chưa tới huỷ, MT đã tới tuần (chờ điểm) giữ', () => thu(() => {
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(TODAY, luot.cycle_id);
    const ds = conn.prepare(`SELECT a.id, a.o_cho_tu FROM assessment_attempts a WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'planned'
      AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`).all(luot.cycle_id) as any[];
    assert(ds.length, 'seed thiếu MT chưa điểm');
    const huy = new Set(huyMtLoTrinhDong(null, [luot.cycle_id]));
    for (const r of ds) {
      const phaiHuy = r.o_cho_tu === null || r.o_cho_tu > TODAY;
      assert(huy.has(r.id) === phaiHuy, `lượt ${r.id} (ô chờ ${r.o_cho_tu}): huỷ=${huy.has(r.id)}`);
    }
  }));

  check('N198 ⑧ · quay lại học sau nghỉ 2 tuần: ô MT chưa thi từ tuần dừng dời đúng 2 tuần; Hoàn tác trả lại', () => thu(() => {
    const k = conn.prepare(`SELECT k.id, p.week_start, a.student_id FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id JOIN report_periods p ON p.id = k.planned_period_id
      JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL AND cy.status = 'active'
      WHERE a.kind = 'mock' AND a.status = 'planned' AND k.required = 1 AND k.sit_status = 'scheduled' AND p.week_start > ?
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = k.skill) ORDER BY k.id LIMIT 1`).get(TODAY) as any;
    assert(k, 'seed thiếu ô MT sắp tới');
    const tuan = (id: number) => (conn.prepare('SELECT p.week_start w FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id WHERE k.id = ?').get(id) as any).w;
    const dl = dichLichSauNghi(null, k.student_id, d.addDaysIso(TODAY, -14), TODAY);
    assert(dl.some((x: any) => x.k === k.id) && tuan(k.id) === d.addDaysIso(k.week_start, 14), `ô ${k.id}: ${k.week_start} → ${tuan(k.id)}`);
    traLichSauNghi(null, dl);
    assert(tuan(k.id) === k.week_start, 'Hoàn tác trả đúng tuần cũ');
    assert(dichLichSauNghi(null, k.student_id, TODAY, TODAY).length === 0, 'không nghỉ tuần nào: không dời');
  }));
  /* Rà bảo mật: Express khớp route trên đường thô rồi giải mã `:id` (`toInt`) — cổng phải chặn cả `%31…`, `0x…`, `12.0`, chữ hoa. */
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  await checkAsync('N198 · cổng /attempts/:id chặn cả id viết khác (mã %, 0x, 12.0, /ATTEMPTS/) — GV 403, điểm không đổi', async () => {
    const sv = createApp().listen(0);
    const port = (sv.address() as any).port as number;
    /* Ghi qua HTTP tự mở giao dịch — không bọc ROLLBACK được: đóng lộ trình rồi trả lại ở finally (điểm phải không đổi). */
    const cu = conn.prepare('SELECT status, ended_at FROM learning_cycles WHERE id = ?').get(luot.cycle_id) as any;
    xoaNho();
    try {
      dongTruoc();
      const truoc = JSON.stringify(conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? ORDER BY skill').all(luot.id));
      const id = String(luot.id);
      const cach = [id, [...id].map((c) => `%3${c}`).join(''), `0x${luot.id.toString(16)}`, `${id}.0`];
      for (const x of cach) for (const goc of ['attempts', 'ATTEMPTS']) {
        const r = await fetch(`http://127.0.0.1:${port}/api/${goc}/${x}/skills/listening/week`, {
          method: 'POST', headers: { 'content-type': 'application/json', cookie: `pisa_demo_session=${createSession(P.lrTeacher.userId)}` }, body: JSON.stringify({ band: 6 }),
        });
        assert(r.status === 403 || r.status === 400 || r.status === 404, `/${goc}/${x}: ${r.status}`);
      }
      assert(JSON.stringify(conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? ORDER BY skill').all(luot.id)) === truoc, 'điểm bị đổi qua đường vòng');
    } finally {
      conn.prepare('UPDATE learning_cycles SET status = ?, ended_at = ? WHERE id = ?').run(cu.status, cu.ended_at, luot.cycle_id);
      xoaNho(); sv.close();
    }
  });
}
