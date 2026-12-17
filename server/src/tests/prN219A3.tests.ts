/**
 * N219 A3 (chủ SP 13/12 "ở lại GV cũ hết" — `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md` A3 mục 1–2): việc GV khác theo khuôn A2.
 * MỘT hàm người giữ theo lớp gốc (`nguoiGiuGoc`): em rời lớp gốc trước hạn → người lớp gốc lúc rời; quá hạn → người lúc hạn; mất vai → Head chi nhánh lớp gốc;
 * không Head → không khoá. Quyền đi cùng việc (`giuViec` + DISCIPLINE_MANAGE). Mini Test có chủ Case → chủ Case (không GVCN lớp mới); quay lại → hạn tính lại.
 */
export async function runPrN219A3Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN219 A3 — việc GV ở lại lớp gốc');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const { nguoiGiuGoc, roiLop } = await import('../cases/lucHan.ts');
  const { nguoiGiuYThuc, trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const { giuQuanYThuc, canManageDiscipline, lopGanNhat, lamXuLyDuocGiao, measureOwner } = await import('../yThuc/access.ts');
  const { xemXuLy } = await import('../yThuc/xuLy.ts');
  const { ghiBanChup } = await import('../loTrinh/banChup.ts');
  const { lopCuoiCuaLoTrinh } = await import('../loTrinh/thiThat.ts');
  const { nguoiGiuMiniTest } = await import('../normal/cuoiKhoa.ts');
  const { datLaiHanCase } = await import('../cases/sosAuto.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { xemGiaoViec } = await import('../worklist/giaoViec.ts');
  const { tuyenCuaViec } = await import('../yThuc/tuyen.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
    startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
  const X = lop('MB N219A3-1'), Y = lop('MB N219A3-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23';   // ngày em chuyển X → Y
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const gvcn = (u: number, l: number) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-09-01', 'active', ?)`)
    .run(u, l, NOW);
  const matVai = (u: number) => conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u);
  let so = 0;
  const em = () => {
    const ten = `Thử N219A3 ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N219A3-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`).run(sid, X, T, NOW);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, Y, T, NOW);
    return sid;
  };
  const p = (u: number) => { xoaNho(); return loadPrincipal(u); };
  const loi = (fn: () => void) => { try { fn(); return false; } catch { return true; } };

  check('Người giữ theo lớp gốc: em rời X trước hạn / việc không hạn → GVCN X lúc rời; hạn trước ngày rời → GVCN lúc hạn; em chưa rời, chưa quá hạn → không khoá', thu('2026-12-02', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    const r = roiLop([[sid, X], [sid, Y]]);
    assert(r.get(`${sid}:${X}`)?.roi === T && r.get(`${sid}:${X}`)?.cn === MB && !r.has(`${sid}:${Y}`), `roiLop: X rời ${T}, Y đang học: ${JSON.stringify([...r])}`);
    const g = nguoiGiuGoc([
      { k: 1, sid, han: '2026-12-10', roi: T, cnGoc: MB }, { k: 2, sid, han: '2026-11-20', roi: T, cnGoc: MB },
      { k: 3, sid, han: null, roi: T, cnGoc: MB }, { k: 4, sid, han: '2026-12-10', roi: null, cnGoc: null },
    ], '2026-12-02');
    assert(g.get(1) === A && g.get(2) === A && g.get(3) === A && !g.has(4), `A giữ 1–3, 4 không khoá (GVCN hôm nay): ${JSON.stringify([...g])}`);
  }));

  check('Người giữ lớp gốc mất vai → Head chi nhánh lớp gốc làm thay; không Head → thả (không khoá)', thu('2026-12-02', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    matVai(A);
    const h = headCua(MB);
    const g = nguoiGiuGoc([{ k: 1, sid, han: '2026-12-10', roi: T, cnGoc: MB }], '2026-12-02');
    assert(h ? g.get(1) === h : !g.has(1), `mất vai → Head ${h}: ${g.get(1)}`);
  }));

  check('Quyền đi cùng việc (mục 2): GVCN lớp gốc giữ việc Ý thức làm được dù em đã sang lớp khác; người không giữ / mất vai thì không', thu('2026-12-02', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    assert(!canManageDiscipline(p(A), sid) && canManageDiscipline(p(B), sid), 'nền: A không còn quản em (đã sang Y), B có');
    assert(giuQuanYThuc(p(A), sid, A), 'A là người giữ → làm được');
    assert(!giuQuanYThuc(p(C), sid, A), 'C không giữ → không');
    matVai(A);
    assert(!giuQuanYThuc(p(A), sid, A), 'A mất vai → không (Head làm thay)');
  }));

  check('Ý thức (N273 c14 thay A3 cho việc vi phạm): vi phạm được yêu cầu xử lý ở lớp X, em chuyển sang Y trước hạn → việc Xử lý vi phạm về GVCN Y (B), không GVCN X (A)', thu('2026-11-25', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    conn.prepare(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-20', '2026-11-20', ?, '', 1, ?)`).run(sid, X, A, NOW);
    xoaNho();
    const ems = trangThaiYThuc([sid], '2026-11-25');
    const e = ems.get(sid)!;
    assert(e.soBatBuoc > 0 && e.gocXl === X, `có việc Xử lý vi phạm, lớp gốc X: ${e.soBatBuoc} ${e.gocXl}`);
    assert(!nguoiGiuYThuc(ems, '2026-11-25').has(`x:${sid}`), `không khoá người lớp gốc: ${nguoiGiuYThuc(ems, '2026-11-25').get(`x:${sid}`)}`);
    /* PR-35 RC05 (U8-G1 · H1): panel "Phụ trách" = người giữ của dòng Công việc (cùng `nguoiGiuYThuc`), cho mọi người mở — N273 c14: GVCN lớp mới. */
    for (const u of [A, B]) {
      const k = xemGiaoViec(p(u), 'xu_ly', sid);
      assert(k.phuTrach.length === 1 && k.phuTrach[0].id === B, `user ${u} mở panel → Phụ trách B (${B}): ${JSON.stringify(k.phuTrach)}`);
      /* Bấm thử PR-35: khối Tuyến cùng người (bước "Xử lý vi phạm" = B, GVCN lớp mới). */
      const b = tuyenCuaViec(p(u), 'xu_ly', sid)?.buoc.find((x) => x.khoa === 'xu_ly');
      assert(!!b && b.laToi === (u === B) && !!b.nguoi, `user ${u} · Tuyến bước Xử lý = B (${B}), không A: ${JSON.stringify(b)}`);
    }
  }));

  check('PR-48 ① ③ (N219 A3 · N268): em chuyển X → Y sau khi GVCN X đã xử lý — A (GVCN X) vẫn Hoàn tác / Thu hồi / thêm tệp; Phụ trách + hạn việc xong giữ A + hạn cũ; C (không giữ) không', thu('2026-12-02', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    const v = Number(conn.prepare(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, phan_hoi_ngay, han_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-20', '2026-11-20', ?, '', 1, '2026-11-20', '2026-11-25', ?)`).run(sid, X, A, NOW).lastInsertRowid);
    const m = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, kind, status, performed_on, performed_by, created_at, created_by) VALUES (?, 'report_1', 'done', '2026-11-21', ?, ?, ?)`)
      .run(sid, A, NOW, A).lastInsertRowid);
    conn.prepare(`INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)`).run(m, v, A, NOW);
    xoaNho();
    const dm = get(`SELECT * FROM discipline_measures WHERE id = ?`, m);
    assert(!canManageDiscipline(p(A), sid) && lamXuLyDuocGiao(p(A), dm), 'A (lớp gốc) làm được lần xử lý dù em đã sang Y');
    assert(!lamXuLyDuocGiao(p(C), dm), 'C không giữ → không');
    assert(!loi(() => measureOwner(m).requireEdit(p(A))) && loi(() => measureOwner(m).requireEdit(p(C))), 'thêm tệp: A được, C 403');
    assert(xemXuLy(p(A), m).canManage && xemXuLy(p(A), m).coTheSua, 'panel A: hiện + Tệp / + Liên kết, Thu hồi');
    for (const u of [A, B]) {
      const k = xemGiaoViec(p(u), 'xu_ly', sid);
      assert(k.phuTrach.length === 1 && k.phuTrach[0].id === A && k.han === '2026-11-25', `user ${u} · việc xong: Phụ trách A + hạn 25/11: ${JSON.stringify(k.phuTrach)} ${k.han}`);
    }
    conn.prepare(`UPDATE enrollments SET status = 'active', ended_at = NULL WHERE student_id = ? AND class_id = ?`).run(sid, X);
    conn.prepare(`DELETE FROM enrollments WHERE student_id = ? AND class_id = ?`).run(sid, Y);
    xoaNho();
    assert(!lamXuLyDuocGiao(p(A), dm) && canManageDiscipline(p(A), sid), 'em còn ở X: A đi cửa GVCN thường, vế mới không mở thêm');
  }));

  check('Mini Test: không Người dạy, có chủ Case → chủ Case giữ (không GVCN lớp mới); chưa có chủ → GVCN lớp đang học như cũ', thu('2026-12-02', () => {
    gvcn(A, X); gvcn(B, Y);
    const sid = em();
    const g = nguoiGiuMiniTest([{ id: 1, nhom: 'mt:1', lop: Y, owner: C, nguoiDay: null, han: '2026-12-20', sid },
      { id: 2, nhom: 'mt:2', lop: Y, owner: null, nguoiDay: null, han: '2026-12-20', sid }]);
    assert(g.get(1) === C && g.get(2) === B, `chủ Case C · không chủ → B: ${JSON.stringify([...g])}`);
  }));

  check('Mini Test: em quay lại sau Tạm dừng → hạn đã trôi tính lại từ ngày quay lại; hạn còn xa giữ nguyên', thu('2026-12-02', () => {
    const sid = em();
    const cyc = get(`SELECT id FROM learning_cycles LIMIT 1`).id, [a1, a2] = all(`SELECT id FROM assessment_attempts ORDER BY id LIMIT 2`).map((r) => r.id);
    const mt = (att: number, han: string) => Number(conn.prepare(`INSERT INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han) VALUES (?,?,?,?, 4, ?, ?)`)
      .run(sid, cyc, att, `mt:${att}`, util.addDays(han, -2), han).lastInsertRowid);
    const cu = mt(a1, '2026-11-25'), xa = mt(a2, '2026-12-20');
    datLaiHanCase(sid, '2026-12-02');
    const h = (id: number) => get(`SELECT han, ngay_du_kien FROM mini_test WHERE id = ?`, id);
    assert(h(cu).han === '2026-12-04' && h(cu).ngay_du_kien === '2026-12-02', `hạn cũ → 04/12: ${JSON.stringify(h(cu))}`);
    assert(h(xa).han === '2026-12-20', `hạn xa giữ: ${JSON.stringify(h(xa))}`);
  }));

  check('N214 (HV 362): em chuyển X → Y rồi Tạm dừng — bản chụp lộ trình + lớp gần nhất là Y (lớp ghi danh lúc đóng), không X của lượt thi cũ', thu('2026-12-09', () => {
    const sid = em();
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND class_id = ?`).run(sid, Y);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, 'RF', 'FT', '2026-09-07', 'active', ?)`)
      .run(sid, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, target_at_attempt, created_at) VALUES (?,?,1,'mock',?,'planned',6.5,?)`).run(cy, sid, X, NOW);
    const [bc] = ghiBanChup(conn, [cy], { lyDo: 'tam_dung', ngay: '2026-12-09' });
    assert(get(`SELECT class_id FROM ban_chup_lo_trinh WHERE id = ?`, bc).class_id === Y, 'bản chụp ở Y');
    assert(lopGanNhat(sid) === Y && lopCuoiCuaLoTrinh(cy) === Y, `lớp gần nhất Y: ${lopGanNhat(sid)} · ${lopCuoiCuaLoTrinh(cy)}`);
  }));
}
