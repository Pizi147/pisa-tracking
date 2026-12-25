/**
 * GÓP Ý GV 03/12 mục F (chủ SP duyệt `docs/superpowers/specs/2026-12-03-gop-y-gv-design.md`) — DỜI LƯỢT MT KÉO LƯỢT SAU:
 * hộp dời lượt có tick "Dời các lượt sau cùng số tuần" (`doiSau` = số tuần). Lượt sau cùng HV × lộ trình CHƯA có điểm dịch cùng số tuần;
 * gặp lượt có điểm (dù một kỹ năng) thì nó và mọi lượt sau đứng yên. Vi phạm N130 → không lưu gì. Một lần lưu = một Hoàn tác.
 *  DLS-1 MT2 +1 → MT3, MT4 dời theo, lịch sử "Dời theo MT2" · DLS-2 MT3 có điểm → MT3, MT4 đứng yên · DLS-3 va chạm N130 → không lưu, xem trước báo
 *  · DLS-4 Hoàn tác khôi phục mọi lượt · DLS-5 không tick → như cũ · DLS-6 tốc độ (trần `TRAN_DOI_LUOT_SAU`).
 */
export async function runPrDoiLuotSauTests(t: any) {
  const { check, assert, conn, P, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const htl: any = await import('../keHoach/hoanTacLich.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { setConfig, getConfig } = await import('../demoConfig.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { TRAN_DOI_LUOT_SAU } = await import('./tocDoDuong.ts');
  console.log('\nGÓP Ý GV F · dời lượt MT kéo các lượt sau chưa có điểm');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const KN = ['listening', 'reading', 'writing', 'speaking'];
  const LOP = classId('MB FT 101');
  let seq = 0;
  /* Giao dịch cuộn lại + ngày nghiệp vụ thứ Ba (không vướng khoá N15). */
  const thu = <T>(ngay: string, fn: () => T): T => {
    const cu = getConfig('demo_date');
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', ngay); nc.xoaNho(); return fn(); }
    finally { conn.exec('ROLLBACK'); setConfig('demo_date', cu); nc.xoaNho(); }
  };
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  /** Em mới lớp FT, lịch tự tạo bỏ; `luot` = { số MT: tuần } tạo bằng Quản trị. */
  const em = (luot: Record<number, string>) => {
    const ten = `DLS HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `dls-${seq}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const id: Record<number, number> = {};
    for (const [no, w] of Object.entries(luot)) id[+no] = svc.createAttempt(P.admin, { studentId: sid, cycleId: cy, attemptNo: +no, periodId: pid(w) }).id;
    return { sid, cy, id };
  };
  /** Tuần (thứ Hai) các kỹ năng bắt buộc của lượt, gộp một chuỗi. */
  const tuan = (attemptId: number) => [...new Set(all(
    `SELECT pr.week_start w FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id WHERE k.attempt_id = ? AND k.required = 1`, attemptId,
  ).map((r) => String(r.w).slice(0, 10)))].sort().join(',');
  const coDiem = (attemptId: number) => conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, 'listening', 6.5, ?, ?)`)
    .run(attemptId, P.admin.userId, new Date().toISOString());
  const dot = (attemptId: number, w: string) => KN.map((skill) => ({ skill, periodId: pid(w) }));

  check('DLS-1 · MT2 +1 tuần, tick bật → MT3, MT4 chưa điểm dời cùng 1 tuần; lịch sử MT3 "Dời theo MT2"; xem trước liệt kê MT3 MT4', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    const xem = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), doiSau: 1 });
    assert(JSON.stringify(xem.sau?.nhan) === '["MT3","MT4"]' && !xem.sau.chan.length, `xem trước: ${JSON.stringify(xem.sau)}`);
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true, doiSau: 1 });
    assert(tuan(a.id[1]) === '2026-10-12', `MT1 (lượt trước) phải đứng yên: ${tuan(a.id[1])}`);
    assert(tuan(a.id[2]) === '2026-10-26', `MT2: ${tuan(a.id[2])}`);
    assert(tuan(a.id[3]) === '2026-11-09', `MT3 phải dời theo: ${tuan(a.id[3])}`);
    assert(tuan(a.id[4]) === '2026-11-23', `MT4 phải dời theo: ${tuan(a.id[4])}`);
    const ls = all(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_week_set'`, a.id[3]);
    assert(ls.length === 4 && ls.every((r) => r.reason === 'Dời theo MT2'), `lịch sử MT3: ${JSON.stringify(ls)}`);
  }));

  check('DLS-2 · MT3 có điểm (một kỹ năng) → MT3 và MT4 đứng yên, chỉ MT2 dời', () => thu('2026-11-24', () => {
    const a = em({ 1: '2026-10-19', 2: '2026-11-02', 3: '2026-11-16', 4: '2026-12-07' });
    coDiem(a.id[3]);
    const xem = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-11-09'), doiSau: 1 });
    assert(!xem.sau?.nhan.length, `không lượt nào dời theo: ${JSON.stringify(xem.sau)}`);
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-11-09'), force: true, doiSau: 1 });
    assert(tuan(a.id[2]) === '2026-11-09', `MT2: ${tuan(a.id[2])}`);
    assert(tuan(a.id[3]) === '2026-11-16' && tuan(a.id[4]) === '2026-12-07', `MT3 ${tuan(a.id[3])} · MT4 ${tuan(a.id[4])} phải đứng yên`);
  }));

  check('DLS-3 · MT3 dời theo chạm MT4 có điểm (N130) → xem trước báo, lưu chặn, KHÔNG đổi gì', () => thu('2026-11-24', () => {
    const a = em({ 1: '2026-10-19', 2: '2026-11-02', 3: '2026-11-09', 4: '2026-11-16' });
    coDiem(a.id[4]);
    const xem = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-11-09'), doiSau: 1 });
    assert(xem.sau?.chan.some((c: string) => /MT3/.test(c) && /đã có MT4/.test(c)), `xem trước phải báo va chạm: ${JSON.stringify(xem.sau)}`);
    assert(!xem.bai.some((b: any) => b.ghiChu === 'chan'), `MT2 vào tuần MT3 đang dời đi — không chặn: ${JSON.stringify(xem.bai)}`);
    let loi = '';
    try { kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-11-09'), force: true, doiSau: 1 }); } catch (e: any) { loi = e.message; }
    assert(/đã có MT4/.test(loi), `phải chặn: ${loi}`);
    assert(tuan(a.id[2]) === '2026-11-02' && tuan(a.id[3]) === '2026-11-09' && tuan(a.id[4]) === '2026-11-16', 'tất cả hoặc không: lịch giữ nguyên');
  }));

  check('DLS-4 · một lần lưu = một Hoàn tác: khôi phục MT2, MT3, MT4', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    const kq = htl.emCoHoanTac(P.admin, true, { attemptId: a.id[2] },
      () => kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true, doiSau: 1 }));
    assert(kq.dao > 0 && tuan(a.id[4]) === '2026-11-23', `đã lưu + có bản Hoàn tác: ${JSON.stringify(kq)}`);
    htl.hoanTacXep(P.admin, kq.dao);
    assert(tuan(a.id[2]) === '2026-10-19' && tuan(a.id[3]) === '2026-11-02' && tuan(a.id[4]) === '2026-11-16',
      `Hoàn tác: MT2 ${tuan(a.id[2])} MT3 ${tuan(a.id[3])} MT4 ${tuan(a.id[4])}`);
  }));

  check('DLS-5 · tick tắt (không `doiSau`) → như cũ: lượt sau đứng yên; dời lùi −1 kéo theo đúng chiều', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true });
    assert(tuan(a.id[3]) === '2026-11-02' && tuan(a.id[4]) === '2026-11-16', 'không tick: MT3, MT4 đứng yên');
    kh.luuDot(P.admin, { attemptId: a.id[3], kyNang: dot(a.id[3], '2026-11-09'), force: true });   // MT3 cách MT4 1 tuần
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-19'), force: true, doiSau: -1 });
    assert(tuan(a.id[3]) === '2026-11-02' && tuan(a.id[4]) === '2026-11-09', `lùi −1: MT3 ${tuan(a.id[3])} MT4 ${tuan(a.id[4])}`);
  }));

  check('DLS-7 · ghi theo lô = như setSkillWeek: kỹ năng vắng của lượt theo → xếp lại (đã xếp, lần vắng 0, dấu "-" xoá); tuần hoàn tất + nhật ký từng kỹ năng', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent', absence_move_count = 1 WHERE attempt_id = ? AND skill = 'reading'`).run(a.id[3]);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_at) VALUES (?, 'reading', ?, ?)`).run(a.id[3], pid('2026-11-02'), new Date().toISOString());
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true, doiSau: 1 });
    const r = one(`SELECT sit_status, absence_move_count FROM attempt_skills WHERE attempt_id = ? AND skill = 'reading'`, a.id[3]);
    assert(r.sit_status === 'scheduled' && r.absence_move_count === 0, `MT3 R: ${JSON.stringify(r)}`);
    assert(!one(`SELECT no_show_period_id FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`, a.id[3]).no_show_period_id, 'dấu "-" cũ phải xoá');
    for (const [no, w] of [[2, '2026-10-26'], [3, '2026-11-09'], [4, '2026-11-23']] as const) {
      const t0 = one(`SELECT substr(pr.week_start, 1, 10) w FROM assessment_attempts x JOIN report_periods pr ON pr.id = x.planned_period_id WHERE x.id = ?`, a.id[no]);
      assert(t0?.w === w, `MT${no} tuần hoàn tất ${t0?.w} ≠ ${w}`);
    }
    const nk = one(`SELECT COUNT(*) c FROM audit_logs WHERE action = 'attempt.skill_week' AND entity_id IN (?, ?, ?)`, a.id[2], a.id[3], a.id[4]).c;
    assert(nk === 12, `nhật ký: ${nk} dòng (cần 12 = 3 lượt × 4 kỹ năng)`);
    const ls2 = all(`SELECT reason FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_week_set'`, a.id[2]);
    assert(ls2.length === 4 && ls2.every((x) => x.reason === null), `lịch sử MT2 (lượt đang dời, không lý do): ${JSON.stringify(ls2)}`);
  }));

  /* Đợt 36b (N487, viec-sot B3): ô "Dời các lượt sau" để trống sẵn — xem trước luôn nói lượt nào SẼ dời nếu tích (`luotSau`). */
  check('DLS-8 · không gửi doiSau: luotSau = MT3, MT4 với tuần đang xếp, không có `sau`; lưu xong MT3, MT4 đứng yên', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    kh.luuDot(P.admin, { attemptId: a.id[4], kyNang: [{ skill: 'speaking', periodId: pid('2026-11-23') }], force: true });   // MT4 hai tuần
    const xem = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26') });
    assert(JSON.stringify(xem.luotSau) === '[{"no":3,"tu":["2026-11-02"]},{"no":4,"tu":["2026-11-16","2026-11-23"]}]' && !('sau' in xem), JSON.stringify(xem));
    const tich = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), doiSau: 1 });
    assert(JSON.stringify(tich.luotSau) === JSON.stringify(xem.luotSau) && tich.sau.nhan.join() === 'MT3,MT4', `tích: cùng luotSau, thêm sau: ${JSON.stringify(tich)}`);
    kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true });
    assert(tuan(a.id[2]) === '2026-10-26' && tuan(a.id[3]) === '2026-11-02' && tuan(a.id[4]) === '2026-11-16,2026-11-23', `${tuan(a.id[2])} · ${tuan(a.id[3])} · ${tuan(a.id[4])}`);
  }));

  check('DLS-9 · MT3 đã có điểm → luotSau rỗng; Progress / Final → không có luotSau, 0 câu thêm', () => thu('2026-11-24', () => {
    const a = em({ 1: '2026-10-19', 2: '2026-11-02', 3: '2026-11-16', 4: '2026-12-07' });
    coDiem(a.id[3]);
    const xem = kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-11-09') });
    assert(Array.isArray(xem.luotSau) && !xem.luotSau.length, JSON.stringify(xem.luotSau));
    const f = one(`SELECT a.id, k.skill FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 WHERE a.kind IN ('progress', 'final') ORDER BY a.id LIMIT 1`);
    assert(f, 'dữ liệu mẫu có Progress / Final');
    const cau: string[] = [], goc = conn.prepare;
    conn.prepare = (sql: string) => { cau.push(sql); return goc.call(conn, sql); };
    let x: any; try { x = kh.kiemDot(P.admin, { attemptId: f.id, kyNang: [{ skill: f.skill, periodId: pid('2026-12-14') }] }); } finally { conn.prepare = goc; }
    assert(!('luotSau' in x) && !('sau' in x), JSON.stringify(x));
    assert(!cau.some((s) => /absence_move_count AS amc/.test(s)), 'không đọc lịch các lượt khác');
  }));

  check('DLS-10 · dời MT2 vào đúng tuần MT3: không tích → chặn VÀ luotSau vẫn có MT3; doiSau 1 → hết chặn', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-10-26', 4: '2026-11-16' });
    const vao = { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26') };
    const xem = kh.kiemDot(P.admin, vao);
    assert(xem.bai.some((b: any) => b.ghiChu === 'chan') && xem.luotSau?.[0]?.no === 3, JSON.stringify(xem));
    const tich = kh.kiemDot(P.admin, { ...vao, doiSau: 1 });
    assert(!tich.bai.some((b: any) => b.ghiChu === 'chan') && !tich.sau.chan.length, `tích thì hết chặn: ${JSON.stringify(tich)}`);
  }));

  check('DLS-6 · tốc độ: lưu kéo 2 lượt sau trong trần (TRAN_DOI_LUOT_SAU), xem trước thêm ≤ 1 câu', () => thu('2026-10-06', () => {
    const a = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    const dem = <T>(fn: () => T): number => { nc.xoaNho(); const s0 = nc.soCauSql(); nc.trongBoNho(fn); return nc.soCauSql() - s0; };
    const kiemCu = dem(() => kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26') }));
    const kiemMoi = dem(() => kh.kiemDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), doiSau: 1 }));
    const b = em({ 1: '2026-10-12', 2: '2026-10-19', 3: '2026-11-02', 4: '2026-11-16' });
    const t0 = performance.now();
    const luuCu = dem(() => kh.luuDot(P.admin, { attemptId: b.id[2], kyNang: dot(b.id[2], '2026-10-26'), force: true }));
    const t1 = performance.now();
    const luu = dem(() => kh.luuDot(P.admin, { attemptId: a.id[2], kyNang: dot(a.id[2], '2026-10-26'), force: true, doiSau: 1 }));
    const t2 = performance.now();
    console.log(`    đo: xem trước ${kiemCu} → ${kiemMoi} câu · lưu một lượt ${luuCu} câu ${Math.round(t1 - t0)} ms → kéo 2 lượt ${luu} câu ${Math.round(t2 - t1)} ms`);
    assert(kiemMoi - kiemCu <= TRAN_DOI_LUOT_SAU.kiemThem, `xem trước thêm ${kiemMoi - kiemCu} câu`);
    assert(luu <= TRAN_DOI_LUOT_SAU.luu, `lưu ${luu} câu > trần ${TRAN_DOI_LUOT_SAU.luu}`);
  }));
}
