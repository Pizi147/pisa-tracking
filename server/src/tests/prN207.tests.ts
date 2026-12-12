/**
 * N207 (chủ SP 11/12): người được giao việc PHẢI làm được việc đó — danh sách, quyền máy chủ, người phụ trách cùng một nguồn.
 * ① Case kỹ năng ở GVCN "tạm" (lớp chưa phân công kỹ năng lúc tạo Case) → phân công GV kỹ năng thì chuyển sang GV đó; Case giữ (N140) không đụng; Case tái phát không
 *   thừa kế GVCN không dạy kỹ năng. ② Kỳ quá hạn của GV cũ (người lúc hạn, N83): chi tiết Case + panel số liệu báo GV cũ ghi được (như Công việc + máy chủ).
 */
export async function runPrN207Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN207 — người được giao việc làm được việc');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const own: any = await import('../cases/owner.ts');
  const { writeAudit } = await import('../platform/audit.ts');
  const sos: any = await import('../cases/sos.ts');
  const cases: any = await import('../cases/cases.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mig: any = await import('../migrate/prN207.ts');
  const vxMod: any = await import('../phanTich/viecDaXong.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
    startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
  const X = lop('MB N207-1'), Y = lop('MB N207-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23', HQ = '2026-11-17', HOM_NAY = '2026-12-02';   // ngày chuyển · hạn kỳ đã quá lúc chuyển · hôm nay
  const NGAY_GOC = getConfig('demo_date');
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', HOM_NAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const pc = (u: number, l: number, skill: string | null, tu = '2026-09-01') => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?, 'active', ?)`,
  ).run(u, l, skill, skill ? 0 : 1, tu, NOW);
  let so = 0;
  /** Em học X (hoặc X tới `T` rồi sang `sang`), Case Writing chủ `chu`, PA Tutor đang chạy hạn `han`. */
  const dung = (o: { chu: number; han?: string; sang?: number; status?: string; khoa?: boolean }) => {
    const ten = `Thử N207 ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N207-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    if (o.sang) {
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`).run(sid, X, T, NOW);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, o.sang, T, NOW);
    } else conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-09-07', ?)`).run(sid, X, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at)
      VALUES (?,1,'LT1','FT',6.5,?, '2026-09-07', 'active', ?)`).run(sid, week.ensurePeriod('2026-09-07').id, NOW);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key) VALUES (?, 'writing', 'writing', ?, ?, ?, 'teacher_report', ?)`)
      .run(sid, o.chu, o.status ?? 'in_progress', NOW, o.khoa ? `a:${sid}:0:writing` : null).lastInsertRowid);
    const pa = o.han ? Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', '2026-10-20', ?, ?)`)
      .run(cid, o.han, NOW).lastInsertRowid) : 0;
    return { sid, cid, pa };
  };
  const chuCua = (cid: number) => get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u as number | null;
  const gan = () => { xoaNho(); const n = own.ganChuCaseThieu({ classId: X, actorId: P.admin.userId, luc: NOW }); xoaNho(); return n as number; };

  check('N207-1 · Case Writing ở GVCN tạm (lớp chưa có GV Writing) → phân công GV Writing thì Case chuyển sang GV đó, có lịch sử', thu(() => {
    pc(A, X, null);
    const x = dung({ chu: A });
    assert(gan() === 0 && chuCua(x.cid) === A, 'lớp chưa có GV Writing → GVCN giữ (luật mục 2.3)');
    pc(B, X, 'writing');
    xoaNho();
    assert(own.caseThieuChuLop(X).includes(x.cid), 'chụp Hoàn tác có Case chủ tạm');
    assert(gan() === 1 && chuCua(x.cid) === B, `chủ phải là GV Writing: ${chuCua(x.cid)}`);
    const ls = all(`SELECT * FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id'`, x.cid);
    assert(ls.length === 1 && ls[0].old_value === String(A) && ls[0].new_value === String(B), `lịch sử đổi chủ: ${JSON.stringify(ls)}`);
    assert(gan() === 0, 'chạy lại không ghi gì');
  }));

  check('N207-2 · Case đang GIỮ ở GV cũ (N140) và Case GVCN dạy luôn Writing → không đổi chủ', thu(() => {
    pc(A, X, null); pc(B, X, 'writing');
    const giu = dung({ chu: A });
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_moi, luc) VALUES ('cho_chuyen', ?, ?, ?)`).run(giu.cid, HOM_NAY, NOW);
    const dayLuon = dung({ chu: C });
    pc(C, X, 'writing');   // C cũng dạy Writing ở lớp (không phải GVCN) → không phải chủ tạm
    const tay = dung({ chu: A });   // Head đã chọn tay GVCN (`doiChuCase` ghi nhật ký `case.owner_change`) → không phải chủ tạm
    writeAudit({ actorUserId: P.admin.userId, action: 'case.owner_change', entityType: 'sos_case', entityId: tay.cid, before: { ownerUserId: B }, after: { ownerUserId: A } });
    assert(gan() === 0 && chuCua(giu.cid) === A && chuCua(dayLuon.cid) === C && chuCua(tay.cid) === A, `không đụng: ${chuCua(giu.cid)} · ${chuCua(dayLuon.cid)} · ${chuCua(tay.cid)}`);
  }));

  check('N207-3 · Case tái phát: chủ cũ là GVCN không dạy Writing → Case mới về GV Writing; chủ cũ dạy Writing → thừa kế', thu(() => {
    pc(A, X, null); pc(B, X, 'writing'); pc(C, X, 'writing');
    const luot = (sid: number) => ({ id: null, student_id: sid, class_id: X, cycle_id: null, attempt_no: 1 });
    const cu1 = dung({ chu: A, status: 'done', khoa: true });
    const m1 = sos.upsertCategoryCase(P.admin, luot(cu1.sid), 'writing', 'writing', 3, HOM_NAY);
    assert(m1.kind === 'recurrence' && chuCua(m1.id) === B, `Case mới về GV Writing: ${JSON.stringify(m1)} chủ ${chuCua(m1.id)}`);
    xoaNho();
    const cu2 = dung({ chu: C, status: 'done', khoa: true });
    const m2 = sos.upsertCategoryCase(P.admin, luot(cu2.sid), 'writing', 'writing', 3, HOM_NAY);
    assert(m2.kind === 'recurrence' && chuCua(m2.id) === C, `thừa kế chủ cũ dạy Writing: chủ ${chuCua(m2.id)}`);
  }));

  check('N208 · Case W2 ở lớp chỉ có ô Writing chung → GV Writing (không rơi về GVCN), cùng `nguoiGiuKetQua`', thu(() => {
    pc(A, X, null); pc(B, X, 'writing');
    const x = dung({ chu: A });
    conn.prepare(`UPDATE sos_cases SET category = 'writing2', topic = 'writing2' WHERE id = ?`).run(x.cid);
    assert(gan() === 1 && chuCua(x.cid) === B, `Case W2 về GV Writing: ${chuCua(x.cid)}`);
    xoaNho();
    assert(own.suggestCaseOwner({ classId: X, category: 'writing1', studentId: x.sid }) === B, 'Case W1 mới cũng về GV Writing');
  }));

  check('N207-5 · migrate prN207: Case chủ tạm → GV kỹ năng, việc mở theo chủ mới, PA không đụng, nhật ký nguồn; chạy lần 2 (cả khi mất khoá) không đổi gì', thu(() => {
    pc(A, X, null); pc(B, X, 'writing');
    const x = dung({ chu: A });
    const coPa = dung({ chu: A, han: '2026-12-20' });
    conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(A, coPa.pa);
    const giu = dung({ chu: A });
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_moi, luc) VALUES ('cho_chuyen', ?, ?, ?)`).run(giu.cid, HOM_NAY, NOW);
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', x.sid).id;
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?,1,'mock',?, 'done', ?)`).run(cy, x.sid, X, NOW).lastInsertRowid);
    conn.prepare(`UPDATE sos_cases SET attempt_id = ?, status = 'open', sos_level = 2 WHERE id = ?`).run(aid, x.cid);   // Case chưa PA → việc "Thêm PA" của chủ
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_PR_N207);
    /* Việc "Thêm PA" của Case: GVCN tạm không dạy Writing không thấy (`coTheThemPa`); GV Writing thấy nhưng không phải việc của mình (`mine`) cho tới khi là chủ. */
    const cua = (u: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.key === `support:${x.cid}`).map((it) => !!it.mine); };
    assert(cua(B).join() === 'false', `trước: GV Writing chưa được giao (${cua(B)})`);
    const ap: string[] = [];
    xoaNho(); mig.migratePrN207(conn, ap); xoaNho();
    assert(chuCua(x.cid) === B && chuCua(coPa.cid) === B && chuCua(giu.cid) === A, `chủ sau migrate: ${chuCua(x.cid)} · ${chuCua(coPa.cid)} · giữ ${chuCua(giu.cid)}`);
    assert(get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', coPa.pa).u === A, 'PA không đụng (người thực hiện giữ nguyên)');
    assert(cua(B).join() === 'true' && !cua(A).includes(true), `sau: việc Thêm PA của chủ mới (${cua(B)} · ${cua(A)})`);
    const ls = all(`SELECT case_id, old_value, new_value, actor_user_id FROM sos_case_history WHERE case_id IN (?,?,?) AND field = 'owner_user_id'`, x.cid, coPa.cid, giu.cid);
    assert(ls.length === 2 && ls.every((r) => r.old_value === String(A) && r.new_value === String(B) && r.actor_user_id === null), `lịch sử: ${JSON.stringify(ls)}`);
    const nk = all(`SELECT entity_id FROM audit_logs WHERE action = 'case.owner_assign' AND entity_id IN (?,?) AND json_extract(after_json, '$._nguon') = ?`, x.cid, coPa.cid, mig.NGUON_PR_N207);
    assert(nk.length === 2, `nhật ký nguồn "migrate prN207": ${nk.length}`);
    assert(ap.length === 1 && get('SELECT 1 x FROM demo_config WHERE key = ?', mig.KHOA_PR_N207), `có khoá + một dòng báo: ${JSON.stringify(ap)}`);
    const dem = () => get(`SELECT COUNT(*) n FROM sos_case_history WHERE field = 'owner_user_id'`).n;
    const truoc = dem();
    mig.migratePrN207(conn, ap);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mig.KHOA_PR_N207);
    mig.migratePrN207(conn, ap);
    assert(dem() === truoc && ap.length === 1 && chuCua(x.cid) === B, 'chạy lần 2 / mất khoá: không đổi gì');
  }));

  check('N208 Q2 · Đã hoàn thành: kỳ Kết quả PA do GVBM (khác chủ Case) giữ thuộc GVBM LÚC HẠN kỳ, không phải GVBM hôm nay', thu(() => {
    pc(B, X, null); pc(A, X, 'writing'); pc(C, X, 'writing', T);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND skill = 'writing'`).run('2026-11-22', X, A);
    const x = dung({ chu: B, han: '2026-12-20' });
    conn.prepare(`INSERT INTO case_followups (case_id, intervention_id, observed_on, outcome, cycle_no, cycle_due, created_at) VALUES (?,?, '2026-11-28', 'improved', 1, ?, ?)`)
      .run(x.cid, x.pa, HQ, NOW);
    const co = (u: number) => { xoaNho(); return (vxMod.viecXongCua(loadPrincipal(u), { tu: '2026-11-01', den: HOM_NAY }) as any[]).some((v) => v.key === `action:${x.pa}`); };
    assert(co(A) && !co(C) && !co(B), `kỳ hạn ${HQ} của GV Writing lúc hạn: A ${co(A)} · C ${co(C)} · chủ ${co(B)}`);
  }));

  /** Tìm `ghiDuoc` của PA `pa` trong kết quả `caseDetail` (cây bất kỳ). */
  const ghiDuocTrong = (v: any, pa: number): boolean | undefined => {
    if (!v || typeof v !== 'object') return undefined;
    if (v.id === pa && 'ghiDuoc' in v) return v.ghiDuoc;
    for (const k of Object.keys(v)) { const r = ghiDuocTrong(v[k], pa); if (r !== undefined) return r; }
    return undefined;
  };

  check('N207-4 · kỳ quá hạn TRƯỚC khi em chuyển lớp → GV cũ có việc ở Công việc VÀ chi tiết Case / panel số liệu báo ghi được', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: B, han: HQ, sang: Y });
    const pA = loadPrincipal(A);
    xoaNho();
    assert((myWork(pA, {}).items as any[]).some((it) => it.key === `action:${x.pa}` && it.mine), 'GV cũ có việc Kết quả PA');
    xoaNho();
    assert(ghiDuocTrong(cases.caseDetail(pA, x.cid), x.pa) === true, 'chi tiết Case: GV cũ ghi được (trước: false → khung "Chỉ … phụ trách làm được")');
    xoaNho();
    /* Panel số liệu gửi dòng KHÔNG có cột hạn (worklist/metrics.ts) — vẫn ra người lúc hạn. */
    const dong = { id: x.pa, kind: 'tutor', performer_user_id: null, case_id: x.cid, nhom_bo_tro: null, topic: 'writing', class_id: Y, eff_student_id: x.sid, owner_user_id: B };
    assert(cases.ghiDuocPaMany(pA, [dong]).get(x.pa) === true, 'panel số liệu: GV cũ ghi được');
  }));
}
