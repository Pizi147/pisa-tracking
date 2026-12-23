/**
 * N273 (chủ SP 18/12) PR-55 — Case và PA: c6 bỏ ô "Người thực hiện" (người = chủ Case) · c10 Case chờ khép của HV lên FT: máy khép, không Xác nhận ·
 * c17 nhóm Kết quả PA chỉ gộp HV cùng hạn. Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrN273cTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN273 PR-55 · Case và PA (c6, c10, c17)');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const own: any = await import('../cases/owner.ts');
  const sysClose: any = await import('../cases/systemClose.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const { chenPa } = await import('../cases/taoPa.ts');
  const cases_: any = await import('../cases/cases.ts');
  const { nguoiSauSua } = await import('../cases/planRevisions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 2`, MB)
    .map((r) => r.user_id as number);
  const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
    startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
  const X = lop('MB N273c-1'), Y = lop('MB N273c-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23', BD = '2026-10-20';   // mốc chuyển (thứ Hai) · PA bắt đầu
  const HAN_CUOI = d.hanKyGhiKetQua(BD, T) as string;   // kỳ cuối của GV cũ CHƯA ghi
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const pc = (u: number, l: number, skill: string | null) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-09-01', 'active', ?)`,
  ).run(u, l, skill, skill ? 0 : 1, NOW);
  let so = 0;
  /** Em học X tới `T` rồi sang Y, Case Writing chủ `chu`, PA Tutor đang chạy hạn `han` (cùng cách prN140). */
  const dung = (o: { chu: number | null; han?: string }) => {
    const ten = `Thử N273c ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N273c-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`).run(sid, X, T, NOW);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, Y, T, NOW);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report')`)
      .run(sid, o.chu, NOW).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?)`)
      .run(cid, o.chu, BD, o.han ?? HAN_CUOI, NOW).lastInsertRowid);
    return { sid, cid, pa };
  };
  const st = (cid: number) => get('SELECT status, system_close_reason r, owner_user_id u FROM sos_cases WHERE id = ?', cid);
  const cho = (cid: number) => get(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id = ?`, cid);
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid); };

  // ------------------------------------------------------------------ c6
  check('c6 · ô người chỉ ở loại có Người dạy (Bổ trợ, Bổ trợ miễn phí); "Người thực hiện" (Điều chỉnh cách dạy, Tăng cường BT…) không còn ô — người = chủ Case', () => {
    assert(d.coNguoiDay('bo_tro') && d.coNguoiDay('bo_tro_mien_phi'), 'Bổ trợ có ô Người dạy');
    assert(!d.coNguoiDay('teaching_adjust') && !d.coNguoiDay('extra_homework') && !d.coNguoiDay('tutor') && !d.coNguoiDay('self_study'), 'loại khác không ô');
    assert(d.nguoiLaChuCase('teaching_adjust') && d.nguoiLaChuCase('extra_homework') && !d.nguoiLaChuCase('tutor') && !d.nguoiLaChuCase('bo_tro') && !d.nguoiLaChuCase('self_study'),
      'nguoiLaChuCase');
    assert(d.loiFormPa({ kind: 'teaching_adjust', description: 'Đổi cách chữa bài cho em', soBuoi: '', nguoi: null, ghiRo: '' }).every((l: any) => l.khoa !== 'nguoi'), 'form không đòi người');
    assert(!('performerSelf' in d.paPayload({ kind: 'extra_homework', description: 'Thêm 2 bài mỗi tuần', soBuoi: '', nguoi: { kieu: 'toi' }, ghiRo: '' })), 'thân gửi không có người');
  });

  check('c6 · máy chủ: PA "Người thực hiện" mới → người = chủ Case (bỏ người gửi kèm); Bổ trợ / Tutor giữ người gửi; Sửa PA không đổi người loại chủ Case', thu('2026-11-20', () => {
    const x = dung({ chu: A });
    const [g, h, k] = chenPa(conn, [
      { caseId: x.cid, kind: 'extra_homework', description: 'Thêm 2 bài', status: 'started', performerUserId: B },
      { caseId: x.cid, kind: 'teaching_adjust', description: 'Đổi cách dạy', status: 'started', performerName: 'Người ngoài' },
      { caseId: x.cid, kind: 'bo_tro', description: 'Bổ trợ', status: 'started', performerUserId: B },
    ]);
    const nguoi = (id: number) => get('SELECT performer_user_id u, performer_name n FROM case_interventions WHERE id = ?', id);
    assert(nguoi(g).u === A && nguoi(g).n === null && nguoi(h).u === A && nguoi(h).n === null, `chủ Case: ${JSON.stringify([nguoi(g), nguoi(h)])}`);
    assert(nguoi(k).u === B, `Bổ trợ giữ người dạy: ${JSON.stringify(nguoi(k))}`);
    const khongChu = dung({ chu: null });
    const [m] = chenPa(conn, [{ caseId: khongChu.cid, kind: 'extra_homework', description: 'Thêm 2 bài', status: 'started', performerUserId: B }]);
    assert(nguoi(m).u === B, `Case chưa chủ → người nơi gọi đưa: ${JSON.stringify(nguoi(m))}`);
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', g);
    const sau = nguoiSauSua(P.mbManager, iv, { performerUserId: B } as any);
    assert(sau.performerUserId === A && sau.performerName === null, `Sửa PA không đổi người: ${JSON.stringify(sau)}`);
  }));

  check('c6 · Head thêm PA "Người thực hiện" → PA về GV chủ Case, chủ Case nhận tin + việc Kết quả PA; chủ Case tự thêm thì không tin', thu('2026-11-20', () => {
    const cases: any = cases_;
    pc(A, Y, 'writing');
    const x = dung({ chu: A });
    conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, observation, created_at) VALUES (?, 'primary', ?, 'Ý chưa rõ', '2026-11-20')`).run(x.cid, d.issuesForTopic('writing')[0].code);   // N364
    cases.recordIntervention(P.mbManager, x.cid, { kind: 'extra_homework', description: 'Thêm 2 đề Writing mỗi tuần', status: 'started', startedDate: '2026-11-20' });
    const pa = get(`SELECT id, performer_user_id u FROM case_interventions WHERE case_id = ? AND kind = 'extra_homework'`, x.cid);
    assert(pa.u === A, `PA về chủ Case: ${JSON.stringify(pa)}`);
    const tin = get(`SELECT title, entity_id e FROM notifications WHERE user_id = ? AND dedup_key = ?`, A, `pa_moi:${pa.id}`);
    assert(tin && tin.e === x.cid && tin.title.includes('thêm PA'), `chủ Case có tin: ${JSON.stringify(tin)}`);
    const han = get('SELECT action_due h FROM case_interventions WHERE id = ?', pa.id).h as string;
    setConfig('demo_date', han); xoaNho();   // việc Kết quả PA hiện tới kỳ ghi
    const keys = viecCua(A, x.cid).map((i: any) => i.key);
    assert(keys.includes(`action:${pa.id}`), `chủ Case có việc Kết quả PA (hạn ${han}): ${JSON.stringify(keys)}`);
    setConfig('demo_date', '2026-11-20'); xoaNho();
    cases.recordIntervention(loadPrincipal(A), x.cid, { kind: 'teaching_adjust', description: 'Đổi cách chữa bài Writing', status: 'started', startedDate: '2026-11-20' });
    const pa2 = get(`SELECT id FROM case_interventions WHERE case_id = ? AND kind = 'teaching_adjust'`, x.cid);
    assert(!get(`SELECT 1 FROM notifications WHERE dedup_key = ?`, `pa_moi:${pa2.id}`), 'chủ Case tự thêm: không tin');
  }));

  // ------------------------------------------------------------------ c10
  check('c10 · HV lên FT (mốc đã qua), GV cũ còn kỳ cuối chưa ghi: Case khép ngay "Lên FT", không giữ chờ khép, GV cũ không còn việc (Xác nhận / Kết quả PA)', thu('2026-11-25', () => {
    pc(A, X, 'writing');
    const x = dung({ chu: A });
    sysClose.closeCasesOnProgrammeSwitch(P.mbManager.userId, x.sid, 'ft', T);
    xoaNho();
    assert(st(x.cid).status === 'done' && st(x.cid).r === 'moved_to_ft' && !cho(x.cid), `khép ngay: ${JSON.stringify([st(x.cid), cho(x.cid)])}`);
    assert(!viecCua(A, x.cid).length, `GV cũ không còn việc: ${JSON.stringify(viecCua(A, x.cid).map((i) => i.key))}`);
  }));

  check('c10 · mốc tương lai: giữ tới mốc; tới mốc máy khép "Lên FT" ngay ở lượt quét, không chờ GV cũ ghi kỳ cuối', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      setConfig('demo_date', '2026-11-20'); xoaNho();
      pc(A, X, 'writing');
      const x = dung({ chu: A });
      sysClose.closeCasesOnProgrammeSwitch(P.mbManager.userId, x.sid, 'ft', T);
      assert(st(x.cid).status !== 'done' && cho(x.cid)?.loai === 'cho_khep', `trước mốc: giữ ${JSON.stringify(cho(x.cid))}`);
      setConfig('demo_date', '2026-11-25'); xoaNho();
      hcl.banGiaoCaseCho(); xoaNho();
      assert(st(x.cid).status === 'done' && st(x.cid).r === 'moved_to_ft' && !cho(x.cid), `tới mốc → khép: ${JSON.stringify([st(x.cid), cho(x.cid)])}`);
    } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  });

  check('c10 · dòng chờ khép "Lên FT" cũ (giữ theo N140) → lượt quét khép; "Sang lớp thường" vẫn giữ tới hết kỳ cuối (N140)', thu('2026-11-25', () => {
    pc(A, X, 'writing');
    const ft = dung({ chu: A }), thuong = dung({ chu: A });
    own.henChuyenCase([{ caseId: ft.cid, nguoiCu: A, moc: T, khep: 'moved_to_ft' }, { caseId: thuong.cid, nguoiCu: A, moc: T, khep: 'moved_to_normal' }], null);
    hcl.banGiaoCaseCho(); xoaNho();
    assert(st(ft.cid).status === 'done' && st(ft.cid).r === 'moved_to_ft' && !cho(ft.cid), `Lên FT cũ → khép: ${JSON.stringify(st(ft.cid))}`);
    assert(st(thuong.cid).status !== 'done' && cho(thuong.cid)?.loai === 'cho_khep', `Sang lớp thường còn giữ: ${JSON.stringify(cho(thuong.cid))}`);
  }));

  // ------------------------------------------------------------------ c17
  check('c17 · Kết quả PA: HV cùng hạn một dòng, khác hạn khác dòng; khoá giữ đuôi người `|u…` (`viecNguoiKhac`)', () => {
    const v = (o: Record<string, unknown>) => ({ key: 'k', group: 'ghi_ket_qua_pa', urgency: 'normal', due: '2026-12-22', studentId: 1, studentName: 'An', classId: 10,
      classCode: 'MB FOU 15', khung: 'thuong', ownerId: 7, tieuDe: 'Kết quả PA', contextLabel: null, count: null, href: '/', actionLabel: 'Ghi', ...o });
    const nhan = () => 'Kết quả PA';
    const ds = d.gopViecTheoLop([v({ key: 'a' }), v({ key: 'b', studentId: 2, studentName: 'Bình' }), v({ key: 'c', studentId: 3, studentName: 'Chi', due: '2026-12-29' })], nhan);
    assert(ds.length === 2 && ds.some((x: any) => x.con?.length === 2) && ds.some((x: any) => !x.con && x.key === 'c'), `cùng hạn gộp, khác hạn riêng: ${JSON.stringify(ds.map((x: any) => [x.key, x.con?.length]))}`);
    const k = d.khoaGopCua(v({})) as string;
    assert(d.khoaGopCu(k) === 'gop:kq-pa:case:10:u7|h2026-12-22' && /[|:]u(\d+)(?:\||$)/.exec(k)?.[1] === '7', `khoá: ${k}`);
    assert(d.khoaGopCua(v({ group: 'mini_test' })) !== k, 'N332: Mini Test là loại việc khác → dòng riêng');
    assert(d.khoaGopCua(v({ group: 'no_plan' })) === 'gop:pa:case:10:u7|vno_plan|k|m|p', 'mục khác không theo hạn');
  });
}
