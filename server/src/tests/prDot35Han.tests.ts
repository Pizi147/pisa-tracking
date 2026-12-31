/**
 * PHÉP KIỂM Đợt 35c (N479, chủ SP 25/12) — hạn mới: Chủ nhật của tuần, tối thiểu 3 / 4 ngày; Kết quả họp Chủ nhật tuần sau; việc chính SOS theo bước muộn nhất.
 * Việc sinh TRƯỚC ngày lên bản (`KHOA_HAN_DOT35`) giữ hạn cũ. Vi phạm, nhắc nhở, Xếp lịch họp, Chọn bước, Head duyệt không đổi.
 */
export async function runPrDot35HanTests(t: any) {
  const { check, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const dm: any = await import('../demoConfig.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const cs: any = await import('../platform/cauHinhCaseSos.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { migrate } = await import('../migrate.ts');
  const MOD: any = { intake: await import('../classes/intake.ts'), week: await import('../platform/week.ts'), lenh: await import('../classes/lenhChuyen.ts'), sch: await import('../classes/schedule.ts'),
    caseLop: await import('../cases/caseLop.ts'), cases: await import('../cases/cases.ts'), sosState: await import('../cases/sosState.ts'), daXong: await import('../phanTich/viecDaXong.ts'),
    att: await import('../fasttrack/attempts.ts'), ph: await import('../yThuc/phoiHop.ts'), cb: await import('../yThuc/chonBuocSos.ts'), dbm: await import('../db.ts') };
  console.log('\nĐỢT 35c — hạn mới');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const nhieu = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const cong = d.addDaysIso as (n: string, k: number) => string;
  const ngay = (n: string) => { dm.setConfig('demo_date', n); xoaNho(); ch.xoaNhoHan(); };
  const datMoc = (v: string) => { dm.setConfig(d.KHOA_HAN_DOT35, v); xoaNho(); ch.xoaNhoHan(); };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); ch.xoaNhoHan(); } };

  /** T2 04/01/27 → CN 10/01/27. */
  const TUAN = [0, 1, 2, 3, 4, 5, 6].map((i) => cong('2027-01-04', i));
  const [T2, T3, T4, T5, T6, T7, CN] = TUAN;
  const BON = ['2027-01-10', '2027-01-10', '2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14'];
  const BA = ['2027-01-10', '2027-01-10', '2027-01-10', '2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13'];

  check('D35c-1 · Chủ nhật tối thiểu 4 ngày (truyền 4), tối thiểu 3 ngày như trước, Chủ nhật tuần sau; nhận giờ UTC', () => {
    bang(TUAN.map((n) => d.hanChuNhat(n, 4)), BON, 'tối thiểu 4 ngày');
    bang(TUAN.map((n) => d.hanChuNhat(n)), BA, 'mặc định');
    bang(TUAN.map((n) => d.hanChuNhatSau(n)), TUAN.map(() => '2027-01-17'), 'Chủ nhật tuần sau');
    bang([d.hanChuNhat('2027-01-06T18:00:00Z', 4), d.hanChuNhatSau('2027-01-10T18:00:00Z')], ['2027-01-11', '2027-01-24'], '01:00 giờ VN hôm sau');
  });

  check('D35c-2 · trước tuần vào: tối thiểu 3 ngày thắng dù qua ngày vào lớp; Head duyệt chuyển lớp vẫn không cộng', () => {
    bang([d.hanTruocTuanVao('2027-01-11', T3), d.hanTruocTuanVao('2027-01-11', T6), d.hanTruocTuanVao('2027-01-11', T6, 0), d.hanTruocTuanVao('2027-01-18', T6)],
      ['2027-01-10', '2027-01-11', '2027-01-10', '2027-01-17'], 'hàm');
    bang([d.hanDuyetChuyenLop('2027-01-11', T6), d.hanDuyetChuyenLop('2027-01-11', T7), d.hanDuyetChuyenLop('2027-01-11', CN)], ['2027-01-10', '2027-01-10', '2027-01-10'], 'Head duyệt');
  });

  check('D35c-3 · mốc 06/01: tạo 05/01 giữ hạn cũ, tạo 06/01 hạn mới — Kết quả meeting, bước GVCN, Thêm PA', thu(() => {
    datMoc(T4);
    const L = (n: string) => `${n}T03:00:00.000Z`, KHUYA = '2027-01-05T17:30:00.000Z';   // 00:30 ngày 06/01 giờ VN
    bang([T3, T4].map((n) => d.hanPhanMeeting('ket_qua', n, false)), ['2027-01-10', '2027-01-17'], 'Kết quả meeting (trước mốc: không trước Xếp lịch meeting, Đợt 34)');
    for (const k of ['gvcn_meeting', 'other']) bang([L(T3), L(T4), KHUYA].map((n) => d.hanPhoiHop(k, n)), [cong(T3, 4), '2027-01-10', '2027-01-10'], `bước ${k}`);
    bang([L(T3), L(T4)].map((n) => d.hanPhoiHop('gvcn_meeting', n, '2027-02-01')), ['2027-02-01', '2027-02-01'], 'hạn sửa tay thắng');
    const c = (n: string, o: object = {}) => d.hanThemPa({ detected_at: '2026-12-20', created_at: L(n), urgency: null, sos_level: 1, kck: 0, han_them_pa: null, ...o });
    bang([c(T3), c(T4)], ['2026-12-24', '2027-01-10'], 'Thêm PA: trước mốc theo ngày phát hiện, từ mốc theo ngày tạo');
    bang([c(T4, { urgency: 'urgent' }), c(T4, { sos_level: 3 }), c(T4, { kck: 1 }), c(T4, { sos_level: 0 }), c(T4, { han_them_pa: '2027-03-01' })], ['2027-01-10', '2027-01-10', null, null, '2027-03-01'], 'mức gấp, KCK, hạn đặt lại');
  }));

  check('D35c-3b · mã mới chạy trước khi migrate ghi mốc: việc đang mở vẫn giữ hạn cũ', thu(() => {
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(d.KHOA_HAN_DOT35); xoaNho(); ch.xoaNhoHan();
    bang([d.hanPhanMeeting('ket_qua', T3, false), d.hanPhoiHop('gvcn_meeting', `${T3}T03:00:00.000Z`)], ['2027-01-10', cong(T3, 4)], 'chưa có mốc');
  }));

  check('D35c-4 · việc không đổi: Xếp lịch meeting, meeting vi phạm, Chọn bước, Trao đổi với PH về vi phạm và nhắc nhở', thu(() => {
    const doc = () => TUAN.map((n) => [d.hanPhanMeeting('xep_lich', n, false), d.hanPhanMeeting('xep_lich', n, true), d.hanPhanMeeting('ket_qua', n, true), d.hanPhoiHop('chon_buoc_sos', n), d.hanBaoPh(n, 'vi_pham'), d.hanBaoPh(n, 'nhac_nho')]);
    datMoc('9999-12-31'); const cu = doc();
    datMoc(''); bang(doc(), cu, 'trước và sau mốc');
  }));

  check('D35c-5 · ghi lúc sinh: Trao đổi với PH (trừ vi phạm, nhắc nhở) Chủ nhật tối thiểu 4 ngày; Đổi GV ngay Chủ nhật tối thiểu 3 ngày, "còn xem" giữ', () => {
    for (const l of ['tinh_hinh', 'sos', 'meeting', 'test', 'chuyen_lop']) bang(TUAN.map((n) => d.hanBaoPh(n, l)), BON, l);
    bang(TUAN.map((n) => d.hanBanGiaoGv(n)), BA, 'Đổi GV ngay');
    bang(d.xemDen(T2), cong(T2, d.hanTai('ban_giao_doi_gv', T2).xemNgay), 'còn xem');
  });

  check('D35c-6 · migrate hai lần: một khoá, giữ giá trị lần đầu, không bảng nào khác đổi', () => {
    const bangs = nhieu(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB 'sqlite_*' AND name != 'demo_config' ORDER BY name`).map((r) => r.name as string);
    const VIEC = ['sos_coordination_actions', 'meeting_phan', 'viec_bao_ph', 'viec_sos_cha', 'sos_cases', 'ban_giao_gv', 'lenh_chuyen_lop', 'nghia_vu'];
    const chup = () => JSON.stringify([bangs.map((b) => mot(`SELECT COUNT(*) n FROM "${b}"`).n), VIEC.map((b) => nhieu(`SELECT * FROM ${b} ORDER BY rowid`)),
      nhieu(`SELECT key, value FROM demo_config WHERE key NOT IN (?, 'case_engine_migrated_at') ORDER BY key`, d.KHOA_HAN_DOT35)]);
    const khoa = () => nhieu('SELECT value FROM demo_config WHERE key = ?', d.KHOA_HAN_DOT35).map((r) => r.value);
    const cu = mot('SELECT value v FROM demo_config WHERE key = ?', d.KHOA_HAN_DOT35)?.v, ngayCu = dm.getConfig('demo_date');
    bang(cu, '', 'DB mới: không mốc');
    migrate();
    try {
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(d.KHOA_HAN_DOT35);
      ngay(T2); const nen = chup();
      migrate(); xoaNho();
      bang(khoa(), [T2], 'lần đầu = ngày lên bản');
      assert(chup() === nen, 'migrate đổi dữ liệu khác');
      dm.setConfig('demo_date', T6); xoaNho(); migrate();
      bang(khoa(), [T2], 'lần hai giữ');
    } finally { datMoc(cu); ngay(ngayCu); }
  });

  /* ------------------------------------------------------------------ các nơi đọc, ghi hạn */
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const moi4 = d.hanChuNhat?.(TODAY, 4);

  check('D35c-7 · dời tuần Final: hạn bàn giao khớp hanTruocTuanVao của ngày ra lệnh cả bảy ngày, dời thêm không đẩy hạn; lệnh trước mốc giữ hạn', thu(() => {
    const intake = MOD.intake, week = MOD.week;
    const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const GV = mot(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 1`, MB).u;
    ngay('2026-12-30');
    const lop = (ma: string, kind: string, bat: string) => {
      const id = intake.createClass(P.admin, { code: ma, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(GV, id, '2026-12-30T03:00:00.000Z');
      return id;
    };
    const nguon = lop('MB-D35C1', 'FOU', '2026-11-09'), dich = lop('MB-D35C2', 'BE', '2026-12-28');
    const hv = [1, 2].map((i) => {
      const luc = '2026-12-30T03:00:00.000Z';
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,'active',?)`).run(`PISA-D35C${i}`, `Hoc vien D35c${i}`, `hoc vien d35c${i}`, MB, luc).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active','2026-11-09',?)`).run(sid, nguon, luc);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?,1,NULL,'FOU','2026-11-09','active',?)`).run(sid, luc);
      return sid;
    });
    xoaNho();
    const TUAN_VAO = ['2027-01-11', '2027-01-18'];
    const doc = () => nhieu(`SELECT han_gvcn, han_gvbm FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'cho' ORDER BY tuan_bat_dau`, nguon).map((x) => [x.han_gvcn, x.han_gvbm]);
    let tuan = 8;
    const doiFinal = (n: string) => { ngay(n); MOD.sch.setClassProgress(P.mbManager, nguon, { finalWeek: tuan }); tuan = tuan === 8 ? 7 : 8; xoaNho(); return doc(); };
    const raLenh = () => { const r = MOD.lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: hv.map((sid, i) => ({ studentId: sid, huong: 'len_lop', toClassId: dich, tuan: TUAN_VAO[i] })) }); xoaNho();
      assert(r.ok.length === 2, JSON.stringify(r.failed)); };
    const cap = (n: string) => TUAN_VAO.map((v) => [d.hanTruocTuanVao(v, n), d.hanTruocTuanVao(v, n)]);
    for (const n of TUAN) {
      conn.prepare(`DELETE FROM lenh_chuyen_lop WHERE lop_nguon_id = ?`).run(nguon);
      ngay(n); raLenh();
      bang([doc(), doiFinal(n), doiFinal(CN)], [cap(n), cap(n), cap(n)], `ra lệnh ${n}, dời Final cùng ngày, dời Chủ nhật`);
    }
    /* Lệnh ra trước mốc: hạn = Chủ nhật trước tuần vào, không cộng 3 ngày. */
    conn.prepare(`UPDATE lenh_chuyen_lop SET ngay_ra_lenh = '2026-12-30', han_gvcn = date(tuan_bat_dau, '-1 day'), han_gvbm = date(tuan_bat_dau, '-1 day') WHERE lop_nguon_id = ?`).run(nguon);
    bang(doiFinal(T6), [['2027-01-10', '2027-01-10'], ['2027-01-17', '2027-01-17']], 'lệnh cũ giữ hạn');
    conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = '2027-01-05' WHERE lop_nguon_id = ?`).run(nguon);
    bang(doiFinal(T6).map((x) => x[0]), ['2027-01-05', '2027-01-05'], 'dời Final không đụng hạn bàn giao (N540 ②)');
    bang([d.hanTruocTuanVao('2027-01-11', T6)], ['2027-01-11'], 'hàm có mức tối thiểu');
  }));

  check('D35c-8 · Thêm PA: Công việc, hồ sơ HV (danh sách, panel Case), Tổng hợp xử lý cùng một hạn khi ngày phát hiện khác ngày tạo; trước mốc theo ngày phát hiện', thu(() => {
    const dong = mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.find((x: any) => /^support:/.test(x.key) && x.due);
    assert(dong, 'seed: cần một việc Thêm PA có hạn');
    const id = dong.caseId as number, sid = dong.studentId as number, phat = cong(TODAY, -20);
    conn.prepare('UPDATE sos_cases SET detected_at = ?, created_at = ?, han_them_pa = NULL WHERE id = ?').run(phat, `${TODAY}T03:00:00.000Z`, id);
    const doc = () => { xoaNho(); const x = [
      mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.find((v: any) => v.key === `support:${id}`)?.due,
      MOD.caseLop.chiTietCaseMo(MOD.cases.listCases(P.admin, { studentId: sid }).rows).get(id).viecTiep.han,
      MOD.cases.caseDetail(P.admin, id).viecTiep.han, MOD.sosState.xuLyCaseMany([id], TODAY).get(id).han]; xoaNho(); return x; };
    datMoc(''); bang(doc(), [moi4, moi4, moi4, moi4], 'từ mốc');
    datMoc(cong(TODAY, 1));
    const cu = d.hanThemPa({ ...mot('SELECT * FROM sos_cases WHERE id = ?', id) });
    assert(cu < TODAY, `hạn cũ ${cu}`);
    bang(doc(), [cu, cu, cu, cu], 'trước mốc');
  }));

  check('D35c-9 · việc Thêm PA đã xong: cửa sổ đọc phủ cả Case phát hiện từ lâu mới tạo và Case trước mốc', thu(() => {
    const c = mot(`SELECT sc.id, s.branch_id cn FROM sos_cases sc JOIN students s ON s.id = sc.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes l ON l.id = e.class_id AND l.branch_id = s.branch_id
      WHERE sc.owner_user_id IS NOT NULL AND sc.kck = 0 AND COALESCE(sc.sos_level, 1) > 0 AND sc.attempt_id IS NULL AND EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id) AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.preset = 1) ORDER BY sc.id LIMIT 1`);
    assert(c, 'seed: cần Case tạo tay đã có PA');
    const luc = `${TODAY}T03:00:00.000Z`;
    conn.prepare('UPDATE case_interventions SET created_at = ? WHERE case_id = ?').run(luc, c.id);
    const doc = (han: string) => { xoaNho(); return MOD.daXong.viecXongCn({ cns: [c.cn], khung: 'ft', tu: han, cuoi: han, homNay: TODAY }).get(c.cn).filter((v: any) => v.key === `support:${c.id}`).map((v: any) => v.due); };
    conn.prepare('UPDATE sos_cases SET detected_at = ?, created_at = ?, han_them_pa = NULL WHERE id = ?').run(cong(TODAY, -20), luc, c.id);
    datMoc(''); bang(doc(moi4), [moi4], 'từ mốc');
    datMoc(cong(TODAY, 1));
    conn.prepare('UPDATE sos_cases SET detected_at = ?, created_at = ? WHERE id = ?').run(TODAY, `${cong(TODAY, -20)}T03:00:00.000Z`, c.id);
    const cu = d.hanThemPa(mot('SELECT * FROM sos_cases WHERE id = ?', c.id));
    assert(cu > TODAY, `hạn cũ ${cu}`); bang(doc(cu), [cu], 'trước mốc');
  }));

  /* ---- Việc 7: việc chính SOS theo bước muộn nhất; HV dừng rồi quay lại */
  check('D35c-11 · việc chính: sau mốc lấy bước muộn nhất, bước bỏ không tính, hạn sửa tay có tính; trước mốc / không bước nào có hạn → như cũ', thu(() => {
    datMoc(T4);
    const b = (han: string | null, daBo = false) => ({ han, daBo });
    const cha = (ds: unknown[], luc = `${T4}T03:00:00.000Z`) => d.hanViecChinh(luc, ds);
    bang([cha([b('2027-01-10'), b('2027-01-17'), b('2027-01-10')]), cha([b('2027-01-10'), b('2027-01-17', true), b('2027-01-10')]), cha([b('2027-01-10'), b('2027-01-17', true), b('2027-01-20')])],
      ['2027-01-17', '2027-01-10', '2027-01-20'], 'sau mốc');
    bang([cha([]), cha([b(null), b('2027-01-17', true)]), cha([b('2027-01-17')], `${T3}T03:00:00.000Z`), d.hanViecChinh(null, [b('2027-01-17')])], [d.hanSos(T4), d.hanSos(T4), d.hanSos(T3), null], 'như cũ');
  }));

  check('D35c-12 · Trao đổi với PH, HV dừng rồi quay lại: muộn hơn giữa hạn đang có và Chủ nhật tối thiểu 4 ngày từ ngày quay lại; việc sinh trước mốc và vi phạm như trước', thu(() => {
    datMoc(T2);
    const h = (khoang: unknown[], loai = 'sos', tao = `${T3}T03:00:00.000Z`, han = '2027-01-10', chon: string | null = null) => d.hanBaoPhHieuLuc(han, loai, khoang, chon, tao);
    bang([h([{ tu: T4, den: '2027-01-13' }]), h([{ tu: T4, den: T5 }]), h([{ tu: T4, den: '2027-01-12' }]), h([]), h([{ tu: T4, den: null }])], ['2027-01-17', '2027-01-11', '2027-01-17', '2027-01-10', '2027-01-10'], 'quay lại T4, T5, T3 tuần sau');
    bang([h([{ tu: '2027-01-01', den: '2027-01-04' }]), h([{ tu: '2027-01-11', den: '2027-01-20' }])], ['2027-01-10', '2027-01-10'], 'về trước ngày sinh · dừng sau hạn');
    bang(h([{ tu: T4, den: '2027-01-09' }, { tu: '2027-01-12', den: '2027-01-20' }]), '2027-01-24', 'lần dừng sau tính trên hạn đã dời');
    bang(h([{ tu: T4, den: '2027-01-13' }], 'sos', undefined, '2027-01-10', '2027-01-08'), '2027-01-08', 'hạn sửa tay không trượt');
    bang(h([{ tu: '2027-01-02', den: T5 }], 'sos', '2027-01-01T03:00:00.000Z', '2027-01-05'), cong(T5, 4), 'việc sinh trước mốc');
    for (const l of ['vi_pham', 'nhac_nho']) bang(h([{ tu: T3, den: T5 }], l, undefined, d.hanBaoPh(T3, l)), cong(T5, d.ngayCongBaoPh(l, T3)), l);
    let loi = ''; try { d.hanBaoPhHieuLuc('2027-01-10', 'sos', [], null); } catch (e: any) { loi = e.message; }
    assert(/tao_luc/.test(loi), 'nơi gọi quên tao_luc phải báo lỗi, không lặng lẽ tính luật cũ');
  }));

  /* Lượt Mock FT có SOS thật, HV có GVCN + TVV, bảng bước có Trao đổi với PH + Meeting (như prN434). */
  const { resultOf, kckCuaLuot, routeCuaLuot } = MOD.att;
  const ph = MOD.ph, cb = MOD.cb;
  const TRA = new Error('trả lại');
  const chon = (fn: () => void) => () => { ph.TU_CHON.bat = false; xoaNho(); try { MOD.dbm.tx(() => { fn(); throw TRA; }); } catch (e) { if (e !== TRA) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); ch.xoaNhoHan(); } };
  const buocBang = (a: any, muc: number): string[] => [...d.sosCoordinationFor(a.attempt_no, muc, routeCuaLuot(a), undefined)];
  const luot = nhieu(`SELECT a.*, e.class_id AS lop, s.consultant_user_id AS tvv, c.branch_id AS cn,
      (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
     JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')} AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
      AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id`).find((a) => {
    const r = resultOf(a);
    if (!r.sosLevel || r.kckDuoi || kckCuaLuot(a)) return false;
    const ds = buocBang(a, r.sosLevel);
    return ds.includes('talk_family') && ds.some(d.laMeetingCx) && ds.length >= 3;
  });
  assert(luot, 'seed: cần lượt Mock FT SOS có Trao đổi với PH + Meeting');
  const MUC = resultOf(luot).sosLevel as number, gvcn = loadPrincipal(luot.gvcn), MEETING = buocBang(luot, MUC).find(d.laMeetingCx)!;
  /** SOS vừa chốt rồi GVCN mở tuyến hôm nay, bỏ các bước `bo`. */
  const moTuyen = (bo: string[] = []) => {
    const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(luot.id)}`;
    for (const b of ['meeting_phan', 'viec_bao_ph']) conn.prepare(`DELETE FROM ${b} WHERE phoi_hop_id IN (${viec})`).run();
    for (const b of ['sos_coordination_actions', 'viec_sos_cha']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(luot.id);
    conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(luot.id);
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL WHERE id = ?').run(luot.cycle_id);
    xoaNho(); ph.syncSosCoordination(luot, MUC); xoaNho();
    const c = mot(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'`, luot.id);
    cb.moTuyen(gvcn, c.id, { updatedAt: c.updated_at, bo: bo.map((kind) => ({ kind, lyDo: 'HV đã gặp riêng tuần trước' })) }); MOD.dbm.chayHenNgay(); xoaNho();
  };
  const buoc = (kind: string) => mot('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', luot.id, kind);

  check('D35c-10 · Trao đổi với PH sau meeting: cùng hanBaoPh, lúc sinh và lúc mở lại', chon(() => {
    moTuyen(['talk_family']);
    const v = () => mot('SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ?', buoc(MEETING).id);
    /* Đợt 61 ý 1: bỏ Trao đổi với PH thì Meeting không sinh việc TVV thay. Hạn sau họp chỉ còn ở lượt chưa từng có bước đó. */
    bang(v(), undefined, 'đã bỏ bước');
    conn.prepare(`DELETE FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'talk_family'`).run(luot.id); ph.dongBoViecTvv(buoc(MEETING).id, null);
    bang(v()?.han, moi4, 'lúc sinh');
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, han = '2026-01-01' WHERE id = ?`).run('system_meeting_mo_lai', v().id);
    ph.dongBoViecTvv(buoc(MEETING).id, 'removed');
    bang([v().trang_thai, v().han], ['mo', moi4], 'mở lại');
  }));

  /* Cùng hạn việc chính ở mọi nơi đọc. */
  const sc: any = await import('../yThuc/sosCha.ts'), tuyen: any = await import('../yThuc/tuyen.ts'), gvc: any = await import('../worklist/giaoViec.ts'),
    hcl: any = await import('../cases/hanChuyenLop.ts');
  const hanCha = () => {
    const doc = (fn: () => any) => { xoaNho(); return fn() ?? null; };
    return [doc(() => sc.chaCuaLuot([luot.id], P.admin).get(luot.id)?.han), doc(() => sc.dongChaCongViec([luot.lop], true).find((x: any) => x.attemptId === luot.id)?.han),
      doc(() => mw.myWork(gvcn, {}).items.find((x: any) => x.key === `sos_cha:${luot.id}`)?.due), doc(() => tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(luot.id) }).cha?.han)];
  };
  const bon4 = (h: string | null) => [h, h, h, h];
  const SAU = d.hanChuNhatSau(TODAY), phCuaTvv = () => mot('SELECT v.* FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ? ORDER BY v.id', luot.id);

  check('D35c-13 · việc chính cùng một hạn ở panel, Công việc, Tuyến: bước muộn nhất = Kết quả meeting; bỏ meeting → về bước còn lại; Khôi phục → trở lại; sửa hạn TVV / việc chính → theo', chon(() => {
    moTuyen();
    bang(hanCha(), bon4(SAU), 'mở tuyến');
    ph.removeCoordination(P.admin, buoc(MEETING).id, { reasonCode: 'other', reasonText: 'Gia đình không meeting được' });
    bang([buoc(MEETING).status, hanCha()], ['removed', bon4(moi4)], 'bỏ meeting');
    ph.moLaiCoordination(P.admin, buoc(MEETING).id);
    bang(hanCha(), bon4(SAU), 'Khôi phục');
    gvc.suaHan(P.admin, 'bao_ph', phCuaTvv().id, { han: cong(TODAY, 20), hanCu: null });
    bang(hanCha(), bon4(cong(TODAY, 20)), 'sửa hạn TVV');
    sc.suaHanCha(gvcn, luot.id, { han: cong(TODAY, 9), hanCu: null });
    bang(hanCha(), bon4(cong(TODAY, 9)), 'sửa hạn việc chính thắng');
    bang(sc.suaHanCha(gvcn, luot.id, { han: null, hanCu: cong(TODAY, 9) }).han, cong(TODAY, 20), 'về mặc định');
  }));

  check('D35c-14 · bước đã xong vẫn tính; việc con giao tay còn mở tính, đã dừng thì không', chon(() => {
    moTuyen();
    gvc.xongPhanMeeting(P.admin, mot(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, buoc(MEETING).id).id, { ketQua: 'Đã meeting, thống nhất kế hoạch học bù' });
    bang(hanCha(), bon4(SAU), 'meeting xong');
    const id = conn.prepare(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, source_type, created_by, created_at, updated_at, cha_loai, cha_id)
      VALUES ('D35C-1', 'Gọi lại gia đình', 'branch_ops', 'in_period', ?, ?, ?, 'in_progress', 'manual', ?, ?, ?, 'sos', ?)`).run(luot.cn, luot.gvcn, cong(TODAY, 30), P.admin.userId, `${TODAY}T03:00:00.000Z`, `${TODAY}T03:00:00.000Z`, luot.id).lastInsertRowid;
    bang(hanCha(), bon4(cong(TODAY, 30)), 'việc con tay');
    conn.prepare(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`).run(id);
    bang(hanCha(), bon4(SAU), 'việc con tay đã dừng');
  }));

  check('D35c-15 · tuyến mở trước mốc: hạn việc chính và mọi bước như cũ dù có bước muộn hơn', chon(() => {
    datMoc(cong(TODAY, 1)); moTuyen();
    bang(hanCha(), bon4(d.hanSos(TODAY)), 'việc chính');
    bang([d.hanPhoiHop('gvcn_meeting', `${TODAY}T03:00:00.000Z`, null, null), d.hanPhanMeeting('ket_qua', TODAY, false) < SAU], [cong(TODAY, 4), true], 'bước');
  }));

  check('D35c-16 · TVV: HV dừng rồi quay lại thì hạn việc Trao đổi với PH và việc chính cùng dời, ở panel, Công việc, Tuyến', chon(() => {
    moTuyen([MEETING]);
    const v = phCuaTvv(), homNay = cong(TODAY, 8);
    conn.prepare('UPDATE viec_bao_ph SET tao_luc = ? WHERE id = ?').run(`${TODAY}T03:00:00.000Z`, v.id);   // máy ghi giờ thật, bộ kiểm chạy ngày demo
    for (const [loai, n] of [['pause', 1], ['resume', 8]] as const) conn.prepare(`INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, ?, ?, 'D35c', ?)`).run(luot.student_id, loai, cong(TODAY, n), `${cong(TODAY, n)}T03:00:00.000Z`);
    ngay(homNay);
    const moi = d.hanChuNhat(homNay, 4);
    bang([gvc.xemGiaoViec(P.admin, 'bao_ph', v.id).han, mw.myWork(loadPrincipal(luot.tvv), {}).items.find((x: any) => x.viecBaoPhId === v.id || x.key === `bao-ph:${v.id}`)?.due], [moi, moi], 'việc TVV');
    bang(hanCha(), bon4(moi), 'việc chính');
  }));

  check('D35c-17 · Học tiếp: hạn việc chính tự theo bước, không ghi hạn chọn; đã sửa tay thì chỉ kéo khi dài hơn; Hoàn tác về như trước', chon(() => {
    moTuyen([MEETING]);
    const sau = cong(TODAY, 21), moi = d.hanChuNhat(sau, 4), chonCha = () => mot('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot.id)?.han_chon ?? null;
    ngay(sau);
    hcl.datLaiHanKhiHocTiep(luot.student_id, luot.cycle_id, sau, P.admin.userId, 'd35c-1');
    bang([chonCha(), hanCha()], [null, bon4(moi)], 'chưa sửa tay');
    hcl.hoanTacHanHocTiep('d35c-1');
    bang([chonCha(), hanCha()], [null, bon4(moi4)], 'Hoàn tác');
    for (const [tay, dung] of [[cong(TODAY, 9), moi], [cong(sau, 30), cong(sau, 30)]]) {
      conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = ?2`).run(luot.id, tay);
      hcl.datLaiHanKhiHocTiep(luot.student_id, luot.cycle_id, sau, P.admin.userId, 'd35c-2');
      bang(hanCha(), bon4(dung), `sửa tay ${tay}`);
      hcl.hoanTacHanHocTiep('d35c-2');
      bang(hanCha(), bon4(tay), 'Hoàn tác');
    }
  }));

  check('D35c-21 · Học tiếp mà tuyến chỉ còn meeting: Xếp lịch meeting, Kết quả meeting và việc chính cùng tính lại từ ngày Học tiếp; Hoàn tác về như trước; meeting trước mốc giữ hạn', chon(() => {
    moTuyen(buocBang(luot, MUC).filter((k) => k !== MEETING));
    const ba = (x: string) => [x, x, null, x];   // N206 Q3: GVCN hết bước của mình → việc chính rời "Của tôi"
    const sau = cong(TODAY, 30), chonHop = () => nhieu(`SELECT han_chon h FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan DESC`, buoc(MEETING).id).map((x) => x.h);
    ngay(sau);
    hcl.datLaiHanKhiHocTiep(luot.student_id, luot.cycle_id, sau, P.admin.userId, 'd35c-3');
    bang([chonHop(), hanCha()], [[d.hanChuNhat(sau), d.hanChuNhatSau(sau)], ba(d.hanChuNhatSau(sau))], 'Học tiếp');
    hcl.hoanTacHanHocTiep('d35c-3');
    bang([chonHop(), hanCha()], [[null, null], ba(SAU)], 'Hoàn tác');
    conn.prepare(`UPDATE meeting_phan SET han_chon = ? WHERE phoi_hop_id = ? AND phan = 'ket_qua'`).run(cong(sau, 40), buoc(MEETING).id);
    hcl.datLaiHanKhiHocTiep(luot.student_id, luot.cycle_id, sau, P.admin.userId, 'd35c-4');
    bang(chonHop()[1], cong(sau, 40), 'hạn chọn dài hơn thì giữ');
    datMoc(cong(TODAY, 1));
    conn.prepare(`UPDATE meeting_phan SET han_chon = NULL WHERE phoi_hop_id = ?`).run(buoc(MEETING).id);
    hcl.datLaiHanKhiHocTiep(luot.student_id, luot.cycle_id, sau, P.admin.userId, 'd35c-5');
    bang(chonHop(), [null, null], 'meeting sinh trước mốc giữ hạn cũ');
  }));

  /* ---- Việc 8: chữ hiện hạn, màn Hạn mặc định */
  const fs = await import('node:fs');
  const hd: any = await import('../../../shared/huongDan/index.ts');
  const doc = (f: string) => fs.readFileSync(f, 'utf8');
  const BON_NGAY = 'Chủ nhật, tối thiểu 4 ngày';

  check('D35c-18 · chữ hạn: Thêm PA, Trao đổi với PH, Kết quả meeting, bàn giao nói hạn mới; không câu nào còn chèn số ngày cũ', () => {
    bang(['cn_4', 'cn_3', 'cn_sau', 'chu_nhat', 'cn_doi_gv'].map((m) => d.chenHan(`{hang:${m}}`)),
      [BON_NGAY, 'Chủ nhật, tối thiểu 3 ngày', 'Chủ nhật tuần sau', 'Chủ nhật trước tuần HV vào lớp, tối thiểu 3 ngày', 'Chủ nhật trước tuần GV mới dạy, tối thiểu 3 ngày'], 'mã chữ');
    bang([d.quyCheThemPa(false).chu, d.quyCheThemPa(false, '04/01').chu, d.quyCheBaoCase(20).chu, d.quyCheBaoTinhHinh().chu, d.quyChePhoiHopTvv('04/01').chu, d.quyChePhoiHopTvv(null).chu],
      [`Hạn ${BON_NGAY} · lưu xong PA chạy`, 'Hạn 04/01 · lưu xong PA chạy', `Mô tả ít nhất 20 ký tự · hạn thêm PA: ${BON_NGAY}`, `Hạn TVV báo PH: ${BON_NGAY} · kết quả về chuông của bạn`,
        'Hạn 04/01 · GV đọc được nội dung', `Hạn ${BON_NGAY} · GV đọc được nội dung`], 'câu quy chế');
    assert(mw.GROUP_META.bao_ph_yt.hint.includes(`Hạn ${BON_NGAY}`) && mw.GROUP_META.ban_giao.hint.includes('tối thiểu 3 ngày'), 'gợi ý nhóm việc');
    const CU = /\{han:(bao_ph_khac|sos_chinh|ban_giao_doi_gv)(\.ngay)?\}|Theo cấu hình Case & SOS, tính từ lúc/;
    const tep = ['shared/huongDan', 'shared/i18n/en', 'shared/domain'].flatMap((m) => fs.readdirSync(m).filter((f) => f.endsWith('.ts')).map((f) => `${m}/${f}`));
    const sai = [...tep, 'server/src/worklist/mywork.ts', 'web/src/modules/yThuc/TinhHinh.tsx'].filter((f) => CU.test(doc(f)));
    bang(sai, [], 'còn chữ hạn cũ');
    bang(d.METRICS.filter((c: any) => c.id === 'phoi-hop-qua-han' && /5 ngày|\+ 5/.test(JSON.stringify(c))).map((c: any) => c.id), [], 'cách tính chỉ số Meeting quá hạn');
    const han = (vai: string, id: string) => d.chenHan(hd.HUONG_DAN[vai].lam.find((x: any) => x.id === id).han);
    bang([han('gv', 'them-pa'), han('tvv', 'bao-ph-meeting')], [`${BON_NGAY}, tính từ ngày tạo Case.`, `${BON_NGAY}, tính từ lúc GVCN mở tuyến.`], 'thẻ hướng dẫn');
    const luat = hd.HUONG_DAN.gv.luat.find((x: any) => x.id === 'sos-case').buoc.map(d.chenHan).join(' ');
    assert(luat.includes(`bước GVCN, TVV hạn ${BON_NGAY}; Kết quả meeting hạn Chủ nhật tuần sau`), 'luật SOS và Case');
  });

  check('D35c-19 · Hạn mặc định: ẩn ô hết tác dụng, lưu hay "Về gốc" giữ nguyên số đã ẩn; "còn xem" vẫn sửa được (71m: ẩn thêm Xác nhận Case)', thu(() => {
    bang([d.truongHanHien('bao_ph_khac'), d.truongHanHien('sos_chinh'), d.truongHanHien('ban_giao_doi_gv'), d.truongHanHien('xac_nhan_case')], [[], [], ['xemNgay'], []], 'ô còn hiện');
    bang(d.ghepHanHien('ban_giao_doi_gv', { ngay: 9, xemNgay: 7 }, { ngay: 5, xemNgay: 3 }), { ngay: 9, xemNgay: 3 }, 'ghép giữ ô ẩn');
    const ban = ch.xemHanMacDinh(P.admin), han = JSON.parse(JSON.stringify(ban.han));
    han.ban_giao_doi_gv.ngay = 9; han.bao_ph_khac.ngay = 6; han.sos_chinh.ngay = 8;
    ch.luuHanMacDinh(P.admin, { han, tuPhienBan: ban.id });
    const sau = ch.xemHanMacDinh(P.admin);
    ch.luuHanMacDinh(P.admin, { han: { ...sau.han, ban_giao_doi_gv: d.ghepHanHien('ban_giao_doi_gv', sau.han.ban_giao_doi_gv, { ngay: 5, xemNgay: 3 }) }, tuPhienBan: sau.id });
    const cuoi = ch.xemHanMacDinh(P.admin).han;
    bang([cuoi.ban_giao_doi_gv, cuoi.bao_ph_khac, cuoi.sos_chinh], [{ ngay: 9, xemNgay: 3 }, { ngay: 6 }, { ngay: 8 }], 'lưu qua máy chủ');
    const w = doc('web/src/modules/platform/HanMacDinhAdmin.tsx');
    assert(!/ma: '(bao_ph_khac|sos_chinh|xac_nhan_case)'/.test(w) && /ghepHanHien\(/.test(w), 'màn Hạn mặc định');
  }));

  check('D35c-20 · Case & SOS: bước SOS không còn ô số ngày; dòng Meeting CX · HV giữ ô "Hạn Kết quả meeting vi phạm" vì số đó đang quyết định hạn; danh mục lưu lại giữ số cũ', thu(() => {
    const w = ['BangDanhSach', 'BangMoc'].map((f) => doc(`web/src/modules/platform/cauHinh/${f}.tsx`)).join('\n');
    assert(!/value=\{v\.buocTvv\.hanNgay|n: v\.(buocTvv\.)?hanNgay \}|không hạn/.test(w), 'còn hiện số ngày của bước SOS');
    assert(/dat\(\{ \.\.\.v, buocTvv: \{ \.\.\.v\.buocTvv!, toiThieu/.test(w), 'sửa ô còn lại phải trải bản đang có');
    assert(w.split('value={v.hanNgay').length === 2 && /v\.ma === VIEC_HAN_HOP_VI_PHAM && \(?\s*<label[^\n]*Hạn Kết quả meeting vi phạm \(ngày\)'\)\}\s*<input[^\n]*value=\{v\.hanNgay/.test(w), 'ô hạn meeting vi phạm: đúng một ô, ở đúng dòng');
    assert(/v\.ma === VIEC_HAN_HOP_VI_PHAM \? t\('meeting vi phạm \{n\} ngày', \{ n: v\.hanNgay \?\? HAN_MEETING_CX_NGAY \}\)/.test(w), 'dòng tóm tắt');
    /* Số ở đúng ô đó đổi hạn họp vi phạm, không đổi họp SOS. */
    const han = () => [d.hanPhanMeeting('ket_qua', T2, true), d.hanPhanMeeting('ket_qua', T2, false)];
    datMoc(''); bang(han(), [cong(T2, 6), '2027-01-17'], 'số gốc 5: không trước hạn Xếp lịch meeting');
    const ds = JSON.parse(JSON.stringify(d.cauHinh('moc_sos').du_lieu));
    ds.viec.find((x: any) => x.ma === d.VIEC_HAN_HOP_VI_PHAM).hanNgay = 9;
    try { cs.luuCauHinh(P.admin, 'moc_sos', { duLieu: ds, tuPhienBan: d.cauHinh('moc_sos').id }); bang(han(), [cong(T2, 8), '2027-01-17'], 'đổi 5 → 9'); }
    finally { cs.quenNhoCauHinh(); }
  }));
}
