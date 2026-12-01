/**
 * N83 (chủ SP 30/11 + 02/12 "hạn đã quá từ lâu, nhưng giờ lại tính cho GV mới"): kỳ Kết quả PA ĐÃ QUÁ HẠN trước khi em chuyển lớp / lớp đổi GV thuộc người giữ
 * LÚC HẠN (GV cũ) — GV mới không nhận, không quá hạn; kỳ hạn sau ngày chuyển → GV mới. Một hàm `nguoiGiuKetQua` cho Công việc, chỉ số, quyền ghi.
 */
export async function runPrN83ViecCuTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN83 — việc quá hạn trước chuyển lớp / đổi GV ở người giữ lúc hạn');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const { nguoiGiuKetQua } = await import('../cases/giuKetQua.ts');
  const { datLaiHanKhiChuyenLop } = await import('../cases/hanChuyenLop.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { nguoiGiuMiniTest } = await import('../normal/cuoiKhoa.ts');
  const own: any = await import('../cases/owner.ts');
  const migMod: any = await import('../migrate/prChuCaseLopMoi.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const { capNhatMoTaLuc } = await import('../migrate/prNgayXong0711.ts');
  const cases: any = await import('../cases/cases.ts');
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
  const X = lop('MB N83VC-1'), Y = lop('MB N83VC-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23', HQ = '2026-11-17', HOM_NAY = '2026-12-02';   // ngày chuyển (thứ Hai) · hạn kỳ đã quá lúc chuyển · hôm nay
  const NGAY_GOC = getConfig('demo_date');
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', HOM_NAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const pc = (u: number, l: number, skill: string | null, tu = '2026-09-01', den: string | null = null, st = 'active') => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?,?,?,?,?,?,?,?)`,
  ).run(u, l, skill, skill ? 0 : 1, tu, den, st, NOW);
  let so = 0;
  /** Em học X tới `T` rồi sang `Y` (Y = X: không chuyển), Case Writing chủ `chu`, PA đang chạy hạn `han`. */
  const dung = (o: { chu: number; han: string; sang?: number | null }) => {
    const ten = `Thử N83VC ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N83VC-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    if (o.sang) {
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`).run(sid, X, T, NOW);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, o.sang, T, NOW);
    } else conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-09-07', ?)`).run(sid, X, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at)
      VALUES (?,1,'LT1','FT',6.5,?, '2026-09-07', 'active', ?)`).run(sid, week.ensurePeriod('2026-09-07').id, NOW);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report')`)
      .run(sid, o.chu, NOW).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', '2026-10-20', ?, ?)`)
      .run(cid, o.han, NOW).lastInsertRowid);
    return { sid, cid, pa };
  };
  const giu = (x: { sid: number; pa: number }, lopHienTai: number, coHan = true) => {
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    return nguoiGiuKetQua([{ id: x.pa, topic: 'writing', nhomBoTro: null, classId: lopHienTai, ownerUserId: null, ...(coHan ? { pa: iv, studentId: x.sid } : {}) }], HOM_NAY).get(x.pa);
  };
  const viecPa = (u: number, pa: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).find((it) => it.key === `action:${pa}`); };

  check('N83VC-1 · chuyển lớp: kỳ quá hạn TRƯỚC ngày chuyển → GV cũ (A) giữ ở Công việc, GV mới (B) không có việc', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: B, han: HQ, sang: Y });   // chủ Case đã sang GV mới, kỳ không đặt lại (như ảnh chủ SP 02/12)
    assert(giu(x, Y, false) === B, 'trước sửa: người giữ hôm nay = GV mới');
    assert(giu(x, Y) === A, `người giữ lúc hạn = GV cũ: ${giu(x, Y)}`);
    const a = viecPa(A, x.pa), b = viecPa(B, x.pa);
    assert(a?.mine === true && a.urgency === 'overdue', `GV cũ có việc quá hạn: ${JSON.stringify(a && { mine: a.mine, u: a.urgency })}`);
    assert(!b, `N85: "Của tôi" GV mới không thấy dòng kỳ quá hạn của GV cũ: ${JSON.stringify(b && { mine: b.mine, owner: b.ownerId })}`);
    assert(cases.kiemQuyenPa(loadPrincipal(A), get('SELECT * FROM case_interventions WHERE id = ?', x.pa), cases.loadCase(x.cid)) === 'thuong', 'GV cũ ghi được kết quả');
  }));

  check('N83VC-2 · kỳ hạn SAU ngày chuyển → GV mới; GV cũ đã nghỉ (không còn vai) → GV mới (N69)', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const sau = dung({ chu: B, han: '2026-11-24', sang: Y });
    assert(giu(sau, Y) === B, `hạn 24/11 ≥ ngày chuyển → GV mới: ${giu(sau, Y)}`);
    const x = dung({ chu: B, han: HQ, sang: Y });
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);
    assert(giu(x, Y) === B, `GV cũ hết vai → người giữ hôm nay: ${giu(x, Y)}`);
  }));

  check('N83VC-3 · đổi GV cùng lớp (A thôi từ 23/11, C dạy tiếp): kỳ quá hạn trước mốc → A; kỳ sau mốc → C', thu(() => {
    pc(A, X, 'writing', '2026-09-01', '2026-11-22', 'ended'); pc(C, X, 'writing', T);
    const x = dung({ chu: C, han: HQ }), sau = dung({ chu: C, han: '2026-12-01' });
    assert(giu(x, X) === A && giu(sau, X) === C, `A ${giu(x, X)} · C ${giu(sau, X)}`);
    assert(viecPa(A, x.pa)?.mine === true && !viecPa(C, x.pa)?.mine, 'Công việc: A có, C không');
  }));

  check('N83VC-4 · chuyển lớp đổi chủ Case: kỳ đã quá hạn GIỮ hạn cũ (không dời sang GV mới), kỳ chưa tới hạn tính lại; ghi mốc chuyển', thu(() => {
    const q = dung({ chu: B, han: HQ, sang: Y }), c = dung({ chu: B, han: '2026-11-24', sang: Y });
    datLaiHanKhiChuyenLop([{ caseId: q.cid, nguoiCu: A }, { caseId: c.cid, nguoiCu: A }], T, null);
    const han = (pa: number) => get('SELECT action_due h FROM case_interventions WHERE id = ?', pa).h;
    assert(han(q.pa) === HQ, `kỳ quá hạn giữ: ${han(q.pa)}`);
    assert(han(c.pa) !== '2026-11-24', `kỳ chưa tới hạn tính lại: ${han(c.pa)}`);
    const moc = all(`SELECT viec_id, nguoi_cu FROM viec_han_lan WHERE loai = 'chuyen_lop:moc' AND viec_id IN (?, ?)`, q.cid, c.cid);
    assert(moc.length === 2 && moc.every((m) => m.nguoi_cu === A), JSON.stringify(moc));
  }));

  check('N83VC-5 · Mini Test quá hạn trước chuyển lớp → GVCN lớp em học lúc hạn; hạn sau ngày chuyển → GVCN lớp mới', thu(() => {
    pc(A, X, null); pc(B, Y, null, '2026-11-15');
    const x = dung({ chu: C, han: HQ, sang: Y });
    const ai = (han: string) => nguoiGiuMiniTest([{ id: 1, nhom: 'mt:999', lop: Y, owner: C, han, sid: x.sid }]).get(1);
    assert(ai(HQ) === A && ai('2026-11-30') === B, `lúc hạn ${ai(HQ)} · sau chuyển ${ai('2026-11-30')}`);
  }));

  check('N83VC-6 · đổi GV (Writing A → C, mốc 23/11): Case còn Mô tả / Xác nhận quá hạn trước mốc GIỮ ở A; Case chưa tới hạn chuyển C', thu(() => {
    pc(A, X, 'writing');
    const q = dung({ chu: A, han: '2026-12-08' }), c = dung({ chu: A, han: '2026-12-08' });
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-11-18', q.cid);
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-11-26', c.cid);
    const chon = own.chonViecChuyen(X, 'BE', [{ khoa: 'writing', nguoiCu: A, nguoiMoi: C }], () => new Set(), null, undefined, T);
    const ids = [...chon.values()].flatMap((v: any) => v.caseIds);
    assert(!ids.includes(q.cid) && ids.includes(c.cid), `chuyển: ${JSON.stringify(ids)} · giữ ${q.cid}`);
  }));

  const viecCua = (u: number, key: string) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).find((it) => it.key === key); };

  check('N83VC-7 · Hỏi tình hình quá hạn trước chuyển lớp → GVCN cũ giữ + ghi được kết quả; GVCN mới không có; câu hạn sau ngày chuyển → GVCN mới', thu(() => {
    pc(A, X, null); pc(B, Y, null, '2026-11-15');
    const x = dung({ chu: C, han: '2026-12-30', sang: Y });
    const hoi = (han: string) => Number(conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai)
      VALUES (?, ?, 'tvv_gvcn', 'Tình hình học thế nào?', ?, ?, ?, 'mo')`).run(x.sid, X, C, NOW, han).lastInsertRowid);
    const q = hoi(HQ), m = hoi('2026-12-04');
    const a = viecCua(A, `yt_hoi_tinh_hinh:${q}`), b = viecCua(B, `yt_hoi_tinh_hinh:${q}`);
    assert(a?.mine === true && a.urgency === 'overdue' && !b, `A ${JSON.stringify(a && a.mine)} · B ${JSON.stringify(b && b.mine)}`);
    assert(viecCua(B, `yt_hoi_tinh_hinh:${m}`)?.mine === true && !viecCua(A, `yt_hoi_tinh_hinh:${m}`), 'câu chưa tới hạn → GVCN mới');
    th.traLoiTinhHinh(loadPrincipal(A), q, { traLoi: 'Em học ổn, đã nhắc làm bài đủ.' });
    assert(get('SELECT trang_thai t FROM tinh_hinh_hoc_tap WHERE id = ?', q).t === 'xong', 'GVCN cũ ghi được kết quả');
  }));

  check('N83VC-8 · Thực hiện xử lý (Head đã duyệt) quá hạn trước khi đổi GVCN → GVCN cũ giữ; GVCN mới không có', thu(() => {
    pc(A, X, null, '2026-09-01', '2026-11-22', 'ended'); pc(B, X, null, T);
    const x = dung({ chu: C, han: '2026-12-30' });
    const mid = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, class_id, kind, status, quyet_luc, created_by, created_at) VALUES (?, ?, 'canh_cao', 'da_duyet', '2026-11-02T03:00:00.000Z', ?, '2026-11-02T02:00:00.000Z')`)
      .run(x.sid, X, A).lastInsertRowid);
    const a = viecCua(A, `yt_thuc_hien:${mid}`), b = viecCua(B, `yt_thuc_hien:${mid}`);
    assert(a?.mine === true && !b, `A ${JSON.stringify(a && { mine: a.mine, due: a.due })} · B ${JSON.stringify(b && { mine: b.mine, due: b.due })}`);
    xl.daThucHien(loadPrincipal(A), mid, { performedOn: '2026-11-20', performerUserId: A, note: 'Đã gặp HV và nhắc nhở.' });
    assert(get('SELECT status s FROM discipline_measures WHERE id = ?', mid).s === 'done', 'GVCN cũ bấm Đã thực hiện được');
  }));

  const chuCua = (cid: number) => get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u;
  const cho = (cid: number) => get(`SELECT nguoi_cu, ngay FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`, cid);
  const moTaXong = (cid: number) => {
    conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, taxonomy_version, skill, observation, created_by, created_at) VALUES (?, 'primary', 'X', 1, 'writing', 'Mô tả', ?, ?)`)
      .run(cid, A, NOW);
    capNhatMoTaLuc(conn, cid);   // đường ghi Mô tả / Xác nhận Case
  };

  check('N83VC-6b · đổi GV áp: Case có bước quá hạn GIỮ ở A + ghi "chờ chuyển"; A làm xong bước → Case về C NGAY trong đường ghi (không chờ quét, không giới hạn 14 ngày)', thu(() => {
    pc(A, X, 'writing', '2026-09-01', '2026-11-22', 'ended'); pc(C, X, 'writing', T);
    const q = dung({ chu: A, han: '2026-12-08' });
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-11-18', q.cid);
    xoaNho();
    const doi = [{ khoa: 'writing', nguoiCu: A, nguoiMoi: C }];
    own.chuyenViecKhiDoi({ classId: X, ct: 'BE', doi, conDay: () => new Set(), actorId: null, luc: NOW, code: 'MB N83VC-1',
      chon: own.chonViecChuyen(X, 'BE', doi, () => new Set(), null, undefined, T) });
    assert(chuCua(q.cid) === A && cho(q.cid)?.nguoi_cu === A, `giữ A + chờ: ${chuCua(q.cid)} ${JSON.stringify(cho(q.cid))}`);
    setConfig('demo_date', '2027-01-20'); xoaNho();   // > 14 ngày sau mốc
    assert(own.banGiaoCaseCho() === 0 && chuCua(q.cid) === A, 'chưa xong bước quá hạn → vẫn chờ (quét an toàn không chuyển)');
    moTaXong(q.cid);
    assert(chuCua(q.cid) === C && !cho(q.cid), `xong bước → C ngay: ${chuCua(q.cid)}`);
  }));

  check('N83VC-9 · chuyển LỚP: bước Case quá hạn trước ngày chuyển GIỮ GV cũ (không đặt lại hạn), bước chưa tới hạn → GV lớp mới (hạn tính lại như 10/11)', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const q = dung({ chu: A, han: '2026-12-30' }), c = dung({ chu: A, han: '2026-12-30' });
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-11-18', q.cid);
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-12-04', c.cid);
    for (const x of [q, c]) {
      conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`).run(HOM_NAY, x.sid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(x.sid, Y, HOM_NAY, NOW);
    }
    xoaNho();
    own.ganChuCaseThieu({ studentIds: [q.sid, c.sid], actorId: null, luc: NOW });
    const han = (cid: number) => get('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', cid).h;
    assert(chuCua(q.cid) === A && han(q.cid) === '2026-11-18' && cho(q.cid)?.nguoi_cu === A, `quá hạn: chủ ${chuCua(q.cid)} hạn ${han(q.cid)}`);
    assert(chuCua(c.cid) === B && !cho(c.cid), `chưa tới hạn → GV mới: ${chuCua(c.cid)}`);
    moTaXong(q.cid);
    assert(chuCua(q.cid) === B, `GV cũ làm xong bước quá hạn → Case về GV lớp mới: ${chuCua(q.cid)}`);
  }));

  check('N83VC-9b · Case chờ chuyển giữ NGƯỜI NHẬN chọn tay (PTA rà #2475): bước quá hạn xong → về đúng người đã chọn, không chọn lại theo lớp', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const q = dung({ chu: A, han: '2026-12-30', sang: Y });
    conn.prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run('2026-11-18', q.cid);
    xoaNho();
    own.henChuyenCase([{ caseId: q.cid, nguoiCu: A, moc: T, nguoiMoi: C }], null);
    assert(get(`SELECT nguoi_moi FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`, q.cid)?.nguoi_moi === C, 'lưu người nhận đã chọn');
    moTaXong(q.cid);
    assert(chuCua(q.cid) === C, `về người đã chọn (C), không phải GV lớp (B): ${chuCua(q.cid)}`);
  }));

  check('N83VC-10 · người giữ lúc hạn phải còn vai Ở CHI NHÁNH lớp lúc hạn (PTA rà #2499): GV cũ đã sang chi nhánh khác → người giữ hôm nay (N69)', thu(() => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: B, han: HQ, sang: Y });
    assert(giu(x, Y) === A, 'còn vai ở chi nhánh → GV cũ');
    const khac = get(`SELECT id FROM branches WHERE id != ? ORDER BY id LIMIT 1`, MB).id;
    conn.prepare(`UPDATE user_roles SET branch_id = ? WHERE user_id = ? AND branch_id = ?`).run(khac, A, MB);
    xoaNho();
    assert(giu(x, Y) === B, `GV cũ chỉ còn vai chi nhánh khác → GV đang giữ: ${giu(x, Y)}`);
  }));

  check('Rà soát 03/12 (N83 Q1) · Case từ lượt lớp CŨ sau khi em chuyển + hết hạn GV cũ: chủ theo lớp ĐANG HỌC (lopChuCase / suggestCaseOwner); trong hạn GV cũ → lớp của lượt; migrate đổi chủ một lần', thu(() => {
    const { migratePrChuCaseLopMoi } = migMod;
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-12-08', sang: Y });   // em X → Y ngày T (23/11); hạn GV cũ = T2 tuần T + 8 = 01/12; hôm nay 02/12
    assert(own.lopChuCase(X, x.sid) === Y && own.suggestCaseOwner({ classId: X, category: 'writing', studentId: x.sid }) === B, 'hết hạn GV cũ → lớp đang học, GV Writing lớp mới');
    assert(own.lopChuCase(X, x.sid, '2026-11-25') === X && own.suggestCaseOwner({ classId: X, category: 'writing' }) === A, 'còn hạn GV cũ / không truyền HV → lớp của lượt');
    /* Case của lượt lớp X (sinh sau ngày chuyển), chủ GV cũ A — dữ liệu trước bản sửa. */
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', x.sid).id;
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?,1,'mock',?, 'done', ?)`).run(cy, x.sid, X, NOW).lastInsertRowid);
    conn.prepare('UPDATE sos_cases SET attempt_id = ?, status = ? WHERE id = ?').run(aid, 'open', x.cid);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run('pr_chu_case_lop_moi_da_chay');
    const ghi: string[] = [];
    migratePrChuCaseLopMoi(conn, ghi);
    assert(get('SELECT owner_user_id o FROM sos_cases WHERE id = ?', x.cid).o === B && ghi.length === 1, `migrate: chủ = GV Writing lớp đang học: ${JSON.stringify(ghi)}`);
    assert(get(`SELECT COUNT(*) n FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' AND old_value = ? AND new_value = ?`, x.cid, String(A), String(B)).n === 1, 'một dòng lịch sử A → B');
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(A, x.cid);
    migratePrChuCaseLopMoi(conn, []);
    assert(get('SELECT owner_user_id o FROM sos_cases WHERE id = ?', x.cid).o === A, 'migrate chạy MỘT lần (khoá demo_config)');
  }));
}
