import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

/**
 * N140 (chủ SP 06/12, spec `docs/superpowers/specs/2026-12-06-ra-soat/A-trach-nhiem-case.md`, PR-A1): Case đang mở GIỮ ở GV cũ khi em chuyển lớp / đổi GV /
 * đổi chương trình — tới khi GV cũ làm xong KỲ CUỐI (kỳ chứa ngày trước mốc). GV mới chỉ xem; xong kỳ cuối thì thả (bàn giao / máy khép).
 */
export async function runPrN140Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  console.log('\nN140 — Case giữ ở GV cũ tới hết kỳ cuối');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { nguoiGiuKetQua } = await import('../cases/giuKetQua.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const own: any = await import('../cases/owner.ts');
  const cases: any = await import('../cases/cases.ts');
  const ss: any = await import('../cases/sosState.ts');
  const sysClose: any = await import('../cases/systemClose.ts');
  const mig: any = await import('../migrate/prA3DuLieu.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const cuoiKhoa: any = await import('../normal/cuoiKhoa.ts');
  const nhanSvc: any = await import('../cases/nhanCase.ts');
  const soNv: any = await import('../phanTich/soNghiaVu.ts');
  const { viecXongCua } = await import('../phanTich/viecDaXong.ts');
  const nguoiNhan: any = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB)
    .map((r) => r.user_id as number);
  const lop = (code: string) => (intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: '2026-09-07',
    startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
  const X = lop('MB N140-1'), Y = lop('MB N140-2');
  const NOW = new Date().toISOString();
  const T = '2026-11-23', BD = '2026-10-20';   // mốc chuyển (thứ Hai) · PA bắt đầu
  const HAN_CUOI = d.hanKyGhiKetQua(BD, T) as string;   // hạn kỳ chứa ngày trước mốc = kỳ cuối của GV cũ
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const pc = (u: number, l: number, skill: string | null, tu = '2026-09-01') => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?, 'active', ?)`,
  ).run(u, l, skill, skill ? 0 : 1, tu, NOW);
  let so = 0;
  /** Em học X tới `T` rồi sang Y (ghi danh đã đổi — như lệnh đã thi hành), Case Writing (lớp thường theo hạng mục) chủ `chu`, PA Tutor đang chạy hạn `han`. */
  const dung = (o: { chu: number; han: string; khoa?: string }) => {
    const ten = `Thử N140 ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N140-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-09-07', ?, ?)`).run(sid, X, T, NOW);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, Y, T, NOW);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key) VALUES (?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report', ?)`)
      .run(sid, o.chu, NOW, o.khoa ?? null).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?)`)
      .run(cid, o.chu, BD, o.han, NOW).lastInsertRowid);
    return { sid, cid, pa };
  };
  /** 43b thay N140: chuyển lớp, đổi GV nay sang thẳng (`prDot43b`). Luật chờ kỳ cuối + mời nhận còn chạy cho Case treo từ trước và GV nghỉ → dựng dòng giữ KHÔNG cờ. */
  const giuLai = (x: { cid: number }) => { xoaNho(); own.giuVaTha([{ caseId: x.cid, nguoiCu: chuCua(x.cid), moc: T }], null, NOW); xoaNho(); };
  const chuCua = (cid: number) => get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u;
  const cho = (cid: number) => get(`SELECT * FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep') AND viec_id = ?`, cid);
  const choNhan = (cid: number) => get(`SELECT * FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`, cid);
  const nhan = (u: number, cid: number, chon = 'tiep_tuc', lyDo?: string) => { xoaNho(); const r = nhanSvc.nhanCase(loadPrincipal(u), cid, { chon, lyDo }); xoaNho(); return r; };
  const viecCua = (u: number, cid: number) => { xoaNho(); return (myWork(loadPrincipal(u), {}).items as any[]).filter((it) => it.caseId === cid); };
  /** GV cũ ghi xong kỳ cuối (hạn sang kỳ kế — như `updateResult`) rồi đường ghi gọi `dongBoTrangThaiCase` → thả. */
  const ghiKyCuoi = (pa: number) => {
    conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(pa);
    xoaNho(); ss.dongBoTrangThaiCase(get('SELECT case_id c FROM case_interventions WHERE id = ?', pa).c); xoaNho();
  };

  check('T06 · PA quá hạn trước mốc, chuyển A → B: Case GIỮ ở A (chờ chuyển); dòng Kết quả PA ở A (quá hạn), không ở B', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    giuLai(x);
    assert(chuCua(x.cid) === A && cho(x.cid)?.nguoi_cu === A && cho(x.cid)?.ngay === T && cho(x.cid)?.loai === 'cho_chuyen', `giữ A: ${JSON.stringify(cho(x.cid))}`);
    const iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    assert(nguoiGiuKetQua([{ id: x.pa, topic: 'writing', nhomBoTro: null, classId: Y, ownerUserId: A, pa: iv, studentId: x.sid }], '2026-12-02').get(x.pa) === A, 'người giữ = A');
    const a = viecCua(A, x.cid).find((it) => it.key === `action:${x.pa}`);
    assert(a?.mine === true && a.urgency === 'overdue', `A có việc quá hạn: ${JSON.stringify(a && { mine: a.mine, u: a.urgency })}`);
    assert(!viecCua(B, x.cid).length, 'B không có việc nào của Case cũ');
  }));

  check('A3 T25c · sổ nghĩa vụ: kỳ Kết quả PA hạn trong khoảng chờ nhận (A đã xong kỳ cuối, B chưa chọn) không tính cho ai (`cho-ban-giao`); B nhận → kỳ khoảng chờ không thành "Chưa làm" của A', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    ghiKyCuoi(x.pa);
    assert(choNhan(x.cid), 'chờ B nhận');
    const hanKe = get('SELECT action_due h FROM case_interventions WHERE id = ?', x.pa).h as string;
    setConfig('demo_date', d.addDaysIso(hanKe, 3)); xoaNho();
    const so = (soNv.tinhViecChiNhanh(MB) as any[]).filter((r) => r.kieu === 'ghi_ket_qua_pa' && r.hocVien === x.sid);
    const mo = so.filter((r) => !r.xongLuc && r.han === hanKe);
    assert(mo.length && mo.every((r) => r.khongTinh === 'cho-ban-giao'), `kỳ khoảng chờ còn tính: ${JSON.stringify(mo)}`);
    nhan(B, x.cid);
    /* mốc đổi người = ngày sau hạn kỳ cuối của A: kỳ khoảng chờ (đặt lại hạn) không là "Chưa làm" của A; kỳ kế là của B */
    const sau = (soNv.tinhViecChiNhanh(MB) as any[]).filter((r) => r.kieu === 'ghi_ket_qua_pa' && r.hocVien === x.sid && !r.xongLuc && r.khongTinh == null);
    assert(sau.every((r) => r.nguoi === B), `sau khi B nhận còn tính cho A: ${JSON.stringify(sau)}`);
  }));

  check('T08 · chuyển giữa kỳ (kỳ cuối chưa tới hạn): Case GIỮ A, hạn không đặt lại; A sửa / ghi được, B (GV Writing lớp mới) chỉ xem; quét không thả trước khi A ghi', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    assert(chuCua(x.cid) === A && cho(x.cid) && get('SELECT action_due h FROM case_interventions WHERE id = ?', x.pa).h === HAN_CUOI, 'giữ A, hạn kỳ giữ nguyên');
    const c = cases.loadCase(x.cid), iv = get('SELECT * FROM case_interventions WHERE id = ?', x.pa);
    assert(cases.suaDuocCase(loadPrincipal(A), c) && cases.kiemQuyenPa(loadPrincipal(A), iv, c) === 'thuong', 'A sửa + ghi được (dù không còn dạy lớp em)');
    assert(!cases.suaDuocCase(loadPrincipal(B), c) && ma(() => cases.kiemQuyenPa(loadPrincipal(B), iv, c)) === 403, `B chưa sửa / ghi Case cũ`);
    assert(cases.suaDuocCase(P.mbManager, c), 'Quản lý vẫn làm được');
    /* Việc "Ghi kết quả PA" chỉ hiện khi hạn ≤ hôm nay + 2 (`hanGhiKetQuaToi`) — kéo hạn về hôm nay (vẫn trong kỳ cuối, vẫn "chưa ghi") để xem, rồi trả lại. */
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run('2026-11-25', x.pa);
    assert(viecCua(A, x.cid).some((it) => it.key === `action:${x.pa}` && it.mine) && !viecCua(B, x.cid).length, 'Công việc: A có, B không');
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(HAN_CUOI, x.pa);
    assert(own.banGiaoCaseCho() === 0 && chuCua(x.cid) === A, 'quét khi chưa ghi kỳ cuối: không thả');
    ghiKyCuoi(x.pa);
    assert(chuCua(x.cid) === A && !cho(x.cid) && choNhan(x.cid)?.nguoi_moi === B && choNhan(x.cid)?.han_moi >= '2026-11-25',
      `A ghi xong kỳ cuối → chờ B nhận (chủ vẫn A): ${JSON.stringify(choNhan(x.cid))}`);
    assert(viecCua(B, x.cid).map((it) => it.key).join() === `nhan_case:${x.cid}` && !viecCua(A, x.cid).length, 'B chỉ có dòng Nhận Case, A hết việc');
    assert(!cases.suaDuocCase(loadPrincipal(B), cases.loadCase(x.cid)) && !cases.suaDuocCase(loadPrincipal(A), cases.loadCase(x.cid)), 'lúc chờ: A, B chưa sửa');
    nhan(B, x.cid);
    assert(chuCua(x.cid) === B && !choNhan(x.cid) && get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', x.pa).u === B,
      `B Tiếp tục → Case + PA về B: ${chuCua(x.cid)}`);
    assert(get('SELECT action_due h FROM case_interventions WHERE id = ?', x.pa).h > '2026-11-25', 'hạn kỳ kế tính từ ngày chọn');
    assert(cases.suaDuocCase(loadPrincipal(B), cases.loadCase(x.cid)), 'B làm được sau khi nhận');
  }));

  check('T08b (K4) · chuyển nhiều lần A → B → C trước khi A xong: Case vẫn ở A, giữ mốc lần đầu, người nhận = lần chọn mới nhất', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: B }], null);
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: '2026-11-24', nguoiMoi: C }], null);
    const h = cho(x.cid);
    assert(h.nguoi_cu === A && h.ngay === T && h.nguoi_moi === C && all(`SELECT 1 FROM viec_han_lan WHERE loai IN ('cho_chuyen', 'cho_khep') AND viec_id = ?`, x.cid).length === 1, JSON.stringify(h));
    ghiKyCuoi(x.pa);
    assert(choNhan(x.cid)?.nguoi_moi === C, `chờ người chọn mới nhất: ${JSON.stringify(choNhan(x.cid))}`);
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: '2026-11-25', nguoiMoi: B }], null);   // K4: đang chờ C nhận thì chuyển tiếp → chờ B, mốc + người cũ giữ
    assert(choNhan(x.cid)?.nguoi_moi === B && choNhan(x.cid)?.nguoi_cu === A && choNhan(x.cid)?.ngay === T && chuCua(x.cid) === A,
      `chuyển tiếp lúc chờ nhận: ${JSON.stringify(choNhan(x.cid))}`);
  }));

  check('T09 · lớp thường → FT (N273 c10): Case khép ngay "Lên FT" kể cả khi A còn kỳ cuối, không giữ chờ khép', thu('2026-11-25', () => {
    pc(A, X, 'writing');
    const x = dung({ chu: A, han: HAN_CUOI });
    const y = dung({ chu: A, han: '2027-01-30' });   // kỳ cuối đã ghi (hạn sang kỳ sau)
    sysClose.closeCasesOnProgrammeSwitch(P.mbManager.userId, x.sid, 'ft', T);
    sysClose.closeCasesOnProgrammeSwitch(P.mbManager.userId, y.sid, 'ft', T);
    const st = (cid: number) => get('SELECT status, system_close_reason r, owner_user_id u FROM sos_cases WHERE id = ?', cid);
    for (const c of [x, y]) assert(st(c.cid).status === 'done' && st(c.cid).r === 'moved_to_ft' && !cho(c.cid), `khép ngay: ${JSON.stringify(st(c.cid))}`);
  }));

  check('T24 (43b thay N140) · Cuối khoá lớp thường → lớp thường khi GV cũ còn kỳ cuối: Case đi theo lộ trình mới, không đóng, sang GV lớp mới ngay', thu('2026-11-25', () => {
    const tao = (code: string, kind: string) => (intake.createClass(P.admin, { code, branchId: MB, kind, isFastTrack: false, startDate: '2026-08-03',
      startPeriodId: week.ensurePeriod('2026-08-03').id }) as any).id as number;
    const fou = tao('MB N140-FOU', 'FOU'), be = tao('MB N140-BE', 'BE');
    pc(A, fou, 'writing'); pc(B, be, 'writing');
    const ten = `Thử N140 CK ${++so}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-N140-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?, 'transferred', '2026-08-03', ?, ?)`).run(sid, fou, T, NOW);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, be, T, NOW);
    const cu = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-08-03', 'completed', ?)`).run(sid, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 2, NULL, 'BE', ?, 'active', ?)`).run(sid, T, NOW);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, ?, 'writing', 'writing', ?, 'in_progress', ?, 'teacher_report')`)
      .run(sid, cu, A, NOW).lastInsertRowid);
    const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Học Tutor', 'started', ?, ?, ?, ?)`)
      .run(cid, A, BD, HAN_CUOI, NOW).lastInsertRowid);
    xoaNho();
    cuoiKhoa.sauChuyenCuoiKhoa(P.mbManager, [{ sid, fromClassId: fou, toClassId: be, toFt: false, ngay: T, huong: 'len_lop' }]);
    const c = get('SELECT status, owner_user_id u, cycle_id FROM sos_cases WHERE id = ?', cid);
    assert(c.status !== 'done' && c.u === B && c.cycle_id !== cu && !cho(cid) && !choNhan(cid), `Case của B, theo lộ trình mới: ${JSON.stringify([c, cho(cid)])}`);
    assert(get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', pa).u === B, 'PA đi theo');
  }));

  check('T26 · Case giữ ở A bỏ khoá chống trùng → B tạo Case cùng HV / hạng mục: Case MỚI (khác id, chủ B), không gộp vào Case A; thả thì khoá không đè Case mới', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const khoa = `n140-t26:${Date.now()}`;
    const x = dung({ chu: A, han: HAN_CUOI, khoa });
    giuLai(x);
    assert(get('SELECT dedup_key k FROM sos_cases WHERE id = ?', x.cid).k === null && cho(x.cid)?.han_cu === khoa, 'lúc giữ: khoá bỏ, nhớ ở dòng giữ');
    const moi = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, dedup_key) VALUES (?, 'writing', 'writing', ?, 'open', ?, 'teacher_report', ?)`)
      .run(x.sid, B, NOW, khoa).lastInsertRowid);   // khoá cùng giá trị — trước N140 vướng UNIQUE / gộp vào Case A
    assert(moi !== x.cid && chuCua(moi) === B, 'Case mới của B');
    ghiKyCuoi(x.pa);
    nhan(B, x.cid);
    assert(chuCua(x.cid) === B && get('SELECT dedup_key k FROM sos_cases WHERE id = ?', x.cid).k === null && get('SELECT dedup_key k FROM sos_cases WHERE id = ?', moi).k === khoa,
      'thả: Case A không lấy lại khoá đã có Case mới giữ');
  }));

  check('N140 (43b) · Case không còn gì của A lúc chuyển (PA đã ghi kỳ cuối) → sang GV lớp mới NGAY, không mời nhận, lịch sử ghi người thao tác', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2027-01-30' });
    xoaNho(); own.ganChuCaseThieu({ studentIds: [x.sid], actorId: P.mbManager.userId, luc: NOW, ngay: T }); xoaNho();
    assert(chuCua(x.cid) === B && !cho(x.cid) && !choNhan(x.cid), `sang B ngay: ${JSON.stringify([cho(x.cid), choNhan(x.cid)])}`);
    assert(get(`SELECT actor_user_id a FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id DESC LIMIT 1`, x.cid)?.a === P.mbManager.userId, 'lịch sử đổi chủ ghi người bấm chuyển');
  }));

  check('N140 · đổi GV / chuyển lớp hẹn mốc SAU hôm nay: chưa tới mốc thì không thả (dù A không còn gì)', thu('2026-11-20', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2027-01-30' });
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: B }], null);
    assert(chuCua(x.cid) === A && cho(x.cid), 'trước mốc: giữ');
    setConfig('demo_date', T); xoaNho();
    own.banGiaoCaseCho();
    assert(choNhan(x.cid)?.nguoi_moi === B, `tới mốc: quét thả cho B nhận: ${JSON.stringify(choNhan(x.cid))}`);
  }));

  check('T25 · B Dừng hẳn: Case đóng bởi B (không lý do máy), PA huỷ ngoài hiệu quả; Hoàn tác về chờ nhận; người khác không chọn được; Tiếp tục → hạn từ ngày chọn', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2027-01-30', khoa: `n140-t25:${Date.now()}` });
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: B }], null);
    assert(choNhan(x.cid)?.nguoi_moi === B, 'chờ B nhận');
    assert(ma(() => nhan(C, x.cid)) === 403 && ma(() => nhan(B, x.cid, 'khac')) === 400, 'C không chọn được · lựa chọn lạ 400');
    nhan(B, x.cid, 'dung', 'HV đã ổn');
    const c = get('SELECT status, closed_by, system_close_reason r, disposition, outcome_note FROM sos_cases WHERE id = ?', x.cid);
    const iv = get('SELECT status, closed_reason FROM case_interventions WHERE id = ?', x.pa);
    assert(c.status === 'done' && c.closed_by === B && c.r === null && c.disposition === 'other' && /Dừng sau bàn giao/.test(c.outcome_note) && !choNhan(x.cid),
      `Dừng hẳn: ${JSON.stringify(c)}`);
    assert(iv.status === 'cancelled' && iv.closed_reason === 'dung_sau_ban_giao', `PA: ${JSON.stringify(iv)}`);
    assert(ma(() => nhanSvc.hoanTacNhanCase(loadPrincipal(C), x.cid)) === 409, 'người khác không hoàn tác');
    xoaNho(); nhanSvc.hoanTacNhanCase(loadPrincipal(B), x.cid); xoaNho();
    assert(get('SELECT status s FROM sos_cases WHERE id = ?', x.cid).s !== 'done' && choNhan(x.cid)?.nguoi_moi === B
      && get('SELECT status s FROM case_interventions WHERE id = ?', x.pa).s === 'started', 'Hoàn tác: về chờ nhận, PA chạy lại');
    nhan(B, x.cid);
    assert(chuCua(x.cid) === B && get('SELECT dedup_key k FROM sos_cases WHERE id = ?', x.cid).k?.startsWith('n140-t25:'), 'Tiếp tục: chủ B, khoá dựng lại');
    assert(get(`SELECT 1 x FROM viec_han_lan WHERE loai = 'chuyen_lop:moc' AND viec_id = ? AND nguoi_cu = ?`, x.cid, A), 'mốc sổ nghĩa vụ ghi A');
    xoaNho(); nhanSvc.hoanTacNhanCase(loadPrincipal(B), x.cid); xoaNho();
    assert(chuCua(x.cid) === A && choNhan(x.cid)?.nguoi_moi === B && !get(`SELECT 1 x FROM viec_han_lan WHERE loai = 'chuyen_lop:moc' AND viec_id = ?`, x.cid),
      'Hoàn tác Tiếp tục: chủ A, chờ B, bỏ mốc');
  }));

  check('T25b · PTA 07/12: Dừng hẳn huỷ cả PA Bổ trợ (người dạy C giữ) — panel có tên PA + người giữ cho hộp xác nhận; Hoàn tác khôi phục cả PA', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2027-01-30' });
    const bt = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, performer_user_id, status, started_date, action_due, cycle_no, nhom_bo_tro, created_at)
       VALUES (?, 'bo_tro', 'Bổ trợ T25b', ?, 'started', ?, '2027-01-30', 1, ?, ?)`).run(x.cid, C, BD, `n140-t25b-${x.cid}`, NOW).lastInsertRowid);
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: B }], null);
    xoaNho();
    const tenC = get('SELECT full_name n FROM users WHERE id = ?', C).n;
    const ds = (cases.caseDetail(loadPrincipal(B), x.cid).interventions as any[]).filter((i) => i.status === 'planned' || i.status === 'started');
    assert(ds.some((i) => i.id === bt && i.description === 'Bổ trợ T25b' && i.performer === tenC) && ds.some((i) => i.id === x.pa),
      `panel nêu PA Bổ trợ + người giữ: ${JSON.stringify(ds.map((i) => [i.id, i.description, i.performer]))}`);
    nhan(B, x.cid, 'dung');
    const st = (id: number) => get('SELECT status s, closed_reason r FROM case_interventions WHERE id = ?', id);
    assert(st(bt).s === 'cancelled' && st(bt).r === 'dung_sau_ban_giao' && st(x.pa).s === 'cancelled', `Dừng: huỷ cả PA bổ trợ: ${JSON.stringify([st(bt), st(x.pa)])}`);
    xoaNho(); nhanSvc.hoanTacNhanCase(loadPrincipal(B), x.cid); xoaNho();
    assert(st(bt).s === 'started' && st(bt).r === null && st(x.pa).s === 'started' && choNhan(x.cid)?.nguoi_moi === B,
      `Hoàn tác: PA bổ trợ chạy lại: ${JSON.stringify([st(bt), st(x.pa)])}`);
  }));

  check('K2 · Head "Bàn giao ngay" khi A chưa xong kỳ cuối: thả cho B nhận; GV không làm được; lý do bắt buộc', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    assert(cho(x.cid) && own.banGiaoCaseCho() === 0, 'A chưa ghi kỳ cuối: còn giữ');
    assert(ma(() => nhanSvc.banGiaoNgay(loadPrincipal(B), x.cid, { lyDo: 'A nghỉ dài' })) === 403, 'GV không bàn giao ngay');
    assert(ma(() => nhanSvc.banGiaoNgay(P.mbManager, x.cid, {})) === 400, 'thiếu lý do');
    xoaNho(); nhanSvc.banGiaoNgay(P.mbManager, x.cid, { lyDo: 'A nghỉ dài' }); xoaNho();
    assert(!cho(x.cid) && choNhan(x.cid)?.nguoi_moi === B && chuCua(x.cid) === A, `Bàn giao ngay → chờ B: ${JSON.stringify(choNhan(x.cid))}`);
  }));

  check('T07 (N219 A2, đảo rà #2683 (1) — N140) · A mất vai khi còn kỳ cuối quá hạn: Case GIỮ ở A, Head có việc "làm thay A", Head ghi → sổ ghi A, người thực hiện Head; xong kỳ cuối → chờ B nhận; Khôi phục bỏ dòng', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);   // vai gỡ trước lời gọi (như accounts / xoaTaiKhoan)
    xoaNho();
    const kq = own.chuyenViecNguoiNghi(A, P.admin.userId, NOW, { chiNhanhIds: [MB] });
    xoaNho();
    assert(chuCua(x.cid) === A && cho(x.cid)?.nguoi_cu === A && !choNhan(x.cid) && kq.soCaseGiu >= 1 && get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', x.pa).u === A,
      `giữ ở A, PA ở lại: ${JSON.stringify({ chu: chuCua(x.cid), cho: cho(x.cid), choNhan: choNhan(x.cid) })}`);
    const head = nguoiNhan.headCua(MB) as number;
    const tenA = get('SELECT full_name n FROM users WHERE id = ?', A).n;
    const v = viecCua(head, x.cid).find((it) => it.key === `action:${x.pa}`);
    assert(v?.mine === true && v.ownerId === A && v.thayCho === tenA && v.urgency === 'overdue', `Head có việc làm thay A (người giữ vẫn A): ${JSON.stringify(v && { mine: v.mine, o: v.ownerId, t: v.thayCho })}`);
    assert(!viecCua(head, x.cid).some((it) => it.group === 'no_owner') && !viecCua(B, x.cid).some((it) => it.mine), 'không "chưa có người", B chưa có việc');
    xoaNho(); own.traLaiViecNguoiNghi(A, P.admin.userId, kq.ds); xoaNho();
    assert(!choNhan(x.cid) && !cho(x.cid) && chuCua(x.cid) === A, 'Khôi phục / Hoàn tác ≤ 15 phút: bỏ dòng, Case ở A như cũ');
  }));

  check('T07d (N219 A2) · Head ghi kỳ cuối thay A (mất vai): sổ ghi A (`phu_trach_user_id`), người thực hiện Head; xong kỳ cuối → chờ B nhận như luồng thường', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW, { chiNhanhIds: [MB] }); xoaNho();
    assert(cho(x.cid) && !choNhan(x.cid), 'giữ ở A');
    xoaNho(); cases.updateResult(P.mbManager, x.pa, { decision: 'keep', outcome: 'partial', note: 'Head ghi thay A (mất vai)', ...d.thanKetQuaTuan({ kind: 'tutor', soBuoi: null }, '0', null) }); xoaNho();
    const f = get('SELECT observer_user_id u, cycle_due h FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', x.pa);
    assert(f?.u === P.mbManager.userId, `người thực hiện = Head: ${JSON.stringify(f)}`);
    const so = (soNv.tinhViecChiNhanh(MB) as any[]).filter((r) => r.kieu === 'ghi_ket_qua_pa' && r.hocVien === x.sid && r.han === '2026-11-17');
    assert(so.length && so.every((r) => r.nguoi === A), `sổ nghĩa vụ ghi A: ${JSON.stringify(so)}`);
    /* PTA 14/12: dòng đã ở "Của tôi" của Head (làm thay) → ghi xong sang Việc đã xong của Head, chữ "làm thay {tên A}" */
    xoaNho(); const dx = viecXongCua(P.mbManager, { tu: '2026-11-25', den: '2026-12-02' }).find((v: any) => v.key === `action:${x.pa}`);
    const tenA = get('SELECT full_name t FROM users WHERE id = ?', A).t;
    assert(dx && dx.thayCho === tenA, `Việc đã xong của Head có kỳ làm thay A: ${JSON.stringify(dx && { thayCho: dx.thayCho, ownerId: dx.ownerId })}`);
    while (cho(x.cid) && get('SELECT action_due h FROM case_interventions WHERE id = ?', x.pa).h < '2026-12-31') ghiKyCuoi(x.pa);
    assert(!cho(x.cid) && choNhan(x.cid)?.nguoi_moi === B && chuCua(x.cid) === A, `xong kỳ cuối → chờ B nhận: ${JSON.stringify(choNhan(x.cid))}`);
  }));

  check('T07e (PTA rà #2907 (1)) · A mất vai, chi nhánh không Head: Head chung / QT làm thay (không kẹt); không ai làm thay được → thả ngay (chờ B nhận)', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    const tat = (dk: string) => conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE role_id IN (SELECT id FROM roles WHERE ${dk})`).run();
    tat(`key = 'manager'`);   // không Head nào (chi nhánh / chung) → QT là người làm thay
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW, { chiNhanhIds: [MB] }); xoaNho();
    assert(cho(x.cid) && !choNhan(x.cid), 'còn QT làm thay → giữ ở A');
    const qt = viecCua(P.admin.userId, x.cid).find((it) => it.key === `action:${x.pa}`);
    assert(qt?.mine && qt.thayCho, `QT có dòng làm thay: ${JSON.stringify(qt && { mine: qt.mine, thayCho: qt.thayCho })}`);
    tat(`key IN ('manager', 'system_admin')`);   // không ai làm thay được
    xoaNho(); hcl.banGiaoCaseCho([x.cid]); xoaNho();
    assert(!cho(x.cid) && choNhan(x.cid)?.nguoi_moi === B, `không ai làm thay → thả ngay, chờ B nhận: ${JSON.stringify({ cho: cho(x.cid), nhan: choNhan(x.cid) })}`);
  }));

  check('T07b (chủ SP 07/12 · N219 A2) · A mất vai → Case còn giữ (Head làm thay) → A được CẤP LẠI vai (vẫn là chủ theo lớp): Case / PA / việc về lại A', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(A, Y, 'writing', '2026-11-15'); pc(B, Y, null, '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });   // em sang Y, A vẫn dạy Writing Y → A là chủ theo lớp; A nghỉ thì GVCN B nhận
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW); xoaNho();
    assert(cho(x.cid)?.nguoi_cu === A && !choNhan(x.cid), `mất vai: còn giữ ở A: ${JSON.stringify(cho(x.cid))}`);
    conn.prepare(`UPDATE user_roles SET status = 'active' WHERE user_id = ?`).run(A);
    xoaNho(); own.veLaiNguoiCu(A, P.admin.userId); xoaNho();
    assert(!choNhan(x.cid) && !cho(x.cid) && chuCua(x.cid) === A && get('SELECT performer_user_id u FROM case_interventions WHERE id = ?', x.pa).u === A, 'cấp lại vai: Case + PA của A, hết giữ');
    const v = viecCua(A, x.cid).find((it) => it.key === `action:${x.pa}`);
    assert(v?.mine && !v.thayCho && !viecCua(B, x.cid).some((it) => it.mine), 'việc về lại A (không còn làm thay), B không việc');
    assert(get(`SELECT 1 x FROM audit_logs WHERE action = 'case.ve_lai_nguoi_cu' AND entity_id = ?`, x.cid), 'nhật ký ghi');
  }));

  check('T07c (PTA 07/12) · A CÒN vai nhưng chậm (kỳ cuối quá hạn, Case còn giữ): Head / QL (CASE_APPROVE) vẫn ghi được trên Case, ghi đúng người làm; GV lớp mới chỉ xem', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    giuLai(x);
    assert(cho(x.cid)?.loai === 'cho_chuyen' && chuCua(x.cid) === A, 'giữ A');
    assert(ma(() => cases.recordFollowUp(loadPrincipal(B), x.cid, { outcome: null, note: 'B thử ghi', idempotencyKey: `n140-t07c-b-${x.cid}` })) === 403, 'B (lớp mới) chỉ xem');
    xoaNho(); cases.recordFollowUp(P.mbManager, x.cid, { outcome: null, note: 'Head ghi thay A', idempotencyKey: `n140-t07c-h-${x.cid}` }); xoaNho();
    const f = get('SELECT observer_user_id u FROM case_followups WHERE case_id = ? ORDER BY id DESC LIMIT 1', x.cid);
    const j = get(`SELECT created_by u FROM journey_events WHERE ref_table = 'case_followups' AND detail = 'Head ghi thay A' ORDER BY id DESC LIMIT 1`);
    assert(f?.u === P.mbManager.userId && j?.u === P.mbManager.userId, `ghi đúng Head: ${JSON.stringify({ f, j })}`);
    assert(chuCua(x.cid) === A && cho(x.cid)?.loai === 'cho_chuyen', 'Case vẫn giữ ở A');
  }));

  /* Rà /code-review high #2683 — mỗi lỗi một phép kiểm (lỗi 6: bỏ số trả không ai dùng; lỗi 7: Hoàn tác chuyển dùng ảnh chụp `ghi_dao` — ghi trong mô tả PR). */
  const matVai = (u: number) => { conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(u); xoaNho(); };
  check('Rà #2683 (1) — đảo (N219 A2, N140) · GV cũ mất vai khi Case còn giữ (chưa ghi kỳ cuối): quét KHÔNG thả — còn giữ tới khi Head làm thay xong kỳ cuối / Bàn giao ngay', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    assert(chuCua(x.cid) === A && cho(x.cid), 'giữ A');
    matVai(A);
    own.banGiaoCaseCho();
    assert(cho(x.cid)?.nguoi_cu === A && !choNhan(x.cid), `còn giữ: ${JSON.stringify(cho(x.cid))}`);
    assert(cases.suaDuocCase(P.mbManager, cases.loadCase(x.cid)), 'Head sửa được Case đang giữ (vai phụ không chặn)');
  }));

  check('Rà #2683 (2) · người giữ Case mất vai: không còn sửa được Case đang giữ (giữ không thay cho vai)', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    assert(cases.suaDuocCase(loadPrincipal(A), cases.loadCase(x.cid)), 'còn vai: sửa được');
    matVai(A);
    assert(!cases.suaDuocCase(loadPrincipal(A), cases.loadCase(x.cid)), 'mất vai: không sửa được');
  }));

  check('Rà #2683 (3) · thả cả lô một lần (cả lô chờ B nhận); B nhận: đúng chủ mới, lịch sử chủ + lịch sử PA đúng tên', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const ds = [dung({ chu: A, han: HAN_CUOI }), dung({ chu: A, han: HAN_CUOI })];
    own.henChuyenCase(ds.map((x) => ({ caseId: x.cid, nguoiCu: A, moc: T })), null);
    for (const x of ds) conn.prepare(`UPDATE case_interventions SET action_due = date(action_due, '+14 days') WHERE id = ?`).run(x.pa);
    xoaNho();
    assert(own.banGiaoCaseCho(ds.map((x) => x.cid)) === 2 && ds.every((x) => choNhan(x.cid)?.nguoi_moi === B), 'thả 2 Case, chờ B');
    for (const x of ds) nhan(B, x.cid);
    const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n;
    for (const x of ds) {
      const h = (f: string) => get(`SELECT old_value o, new_value v FROM sos_case_history WHERE case_id = ? AND field = ? ORDER BY id DESC LIMIT 1`, x.cid, f);
      assert(chuCua(x.cid) === B && h('owner_user_id')?.o === String(A) && h('owner_user_id')?.v === String(B), `chủ: ${JSON.stringify(h('owner_user_id'))}`);
      assert(h('pa_performer')?.v === `${ten(A)} → ${ten(B)} (nhận Case sau kỳ cuối · PA ${x.pa})`, `PA: ${JSON.stringify(h('pa_performer'))}`);
    }
  }));

  check('Rà #2683 (4) · Xác nhận PA máy gán phát sinh TỪ mốc không chặn thả (việc người nhận); phát sinh TRƯỚC mốc thì chặn', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const tao = (luc: string) => {
      const x = dung({ chu: A, han: '2027-01-30' });   // kỳ cuối đã ghi
      conn.prepare(`UPDATE sos_cases SET han_xac_nhan = '2026-11-28' WHERE id = ?`).run(x.cid);
      conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, created_at) VALUES (?, 'primary', 'student.academic.writing.task', ?)`).run(x.cid, NOW);
      conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, performer_user_id, created_at) VALUES (?, 'tutor', 'PA máy gán', 'planned', 1, ?, ?)`)
        .run(x.cid, A, luc);
      return x;
    };
    const sau = tao('2026-11-24T02:00:00.000Z'), truoc = tao('2026-11-20T02:00:00.000Z');
    const xong = hcl.kyCuoiXong([{ caseId: sau.cid, moc: T }, { caseId: truoc.cid, moc: T }]);
    assert(xong.has(sau.cid) && !xong.has(truoc.cid), `sau mốc: xong · trước mốc: chưa — ${JSON.stringify([...xong])}`);
  }));

  check('Rà #2683 (5) · Case chờ khép mà máy không khép được: bỏ dòng giữ, dựng lại khoá chống trùng, Case đi theo em (không mở mà mất khoá)', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    own.henChuyenCase([{ caseId: x.cid, nguoiCu: A, moc: T, khep: 'moved_to_normal' }], null);   // N273 c10: FT khép ngay nên thử bằng "Sang lớp thường"
    assert(cho(x.cid)?.loai === 'cho_khep', 'giữ chờ khép');
    hcl.datDongKhep(() => ({ closedCaseIds: [] }));
    try { ghiKyCuoi(x.pa); } finally { hcl.datDongKhep(sysClose.closeCasesBySystem); }
    assert(!cho(x.cid) && choNhan(x.cid)?.nguoi_moi === B, `không khép được → chờ B nhận: ${JSON.stringify(choNhan(x.cid))}`);
    nhan(B, x.cid);
    const c = get('SELECT status, dedup_key k, cycle_id FROM sos_cases WHERE id = ?', x.cid);
    assert(c.status !== 'done' && !cho(x.cid) && c.k === d.caseDedupKey({ category: 'writing', studentId: x.sid, cycleId: c.cycle_id }) && chuCua(x.cid) === B,
      `Case mở, có khoá, về B: ${JSON.stringify([c, chuCua(x.cid)])}`);
  }));

  /* Rà /code-review high #2689 (PTA 07/12) — mỗi lỗi một phép kiểm. */
  const accounts: any = await import('../platform/accounts.ts');
  const sosV4: any = await import('../../../shared/domain/sosV4.ts');
  const hanXN = (n: string, m: object) => sosV4.hanXacNhan(n, m) as string;
  const tt = (id: number) => get('SELECT performer_user_id u, status s, closed_reason r FROM case_interventions WHERE id = ?', id);
  const boTro = (cid: number, u: number) => Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, performer_user_id, status, started_date, action_due, cycle_no, nhom_bo_tro, created_at)
     VALUES (?, 'bo_tro', 'Bổ trợ #2689', ?, 'started', ?, '2027-01-30', 1, ?, ?)`).run(cid, u, BD, `n140-2689-${cid}`, NOW).lastInsertRowid);
  const chuongNhan = (cid: number) => all(`SELECT user_id FROM notifications WHERE entity_type = 'sos_case' AND entity_id = ? AND dedup_key LIKE 'case_nhan:%'`, cid);
  const cnKhac = get(`SELECT id, code FROM branches WHERE id != ? ORDER BY id LIMIT 1`, MB) as { id: number; code: string };

  check('Rà #2689 (1) · A nghỉ khi Case còn giữ: PA mà nhận Case mang theo ở lại A (chờ người nhận); PA Bổ trợ A dạy về Head (Đợt 76b)', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });
    const bt = boTro(x.cid, A);
    matVai(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW, { chiNhanhIds: [MB] }); xoaNho();
    assert(cho(x.cid)?.nguoi_cu === A && tt(x.pa).u === A, `Case còn giữ ở A (N219 A2), PA Tutor ở lại A: ${JSON.stringify([cho(x.cid), tt(x.pa)])}`);
    assert(tt(bt).u === nguoiNhan.headCua(MB) && tt(bt).s === 'started', `PA Bổ trợ về Head, không treo ở người nghỉ: ${JSON.stringify(tt(bt))}`);
  }));

  check('Rà #2689 (2)(5) · Lưu vai: chỉ lần THÊM lại vai ở chi nhánh đã mất mới trả Case về A (bỏ chuông Nhận Case); lưu vai khác không đụng dòng giữ', thu('2026-12-02', () => {
    pc(A, X, 'writing'); pc(A, Y, 'writing', '2026-11-15'); pc(B, Y, null, '2026-11-15');
    const x = dung({ chu: A, han: '2026-11-17' });   // em sang Y, A vẫn dạy Writing Y → A là chủ theo lớp; A nghỉ thì GVCN B nhận
    matVai(A);
    xoaNho(); own.chuyenViecNguoiNghi(A, P.admin.userId, NOW); xoaNho();
    assert(cho(x.cid)?.nguoi_cu === A && !chuongNhan(x.cid).length, `mất vai: còn giữ ở A (N219 A2), chưa chuông Nhận Case: ${JSON.stringify(cho(x.cid))}`);
    accounts.setRoles(P.admin, A, [{ role: 'teacher', branches: ['MB'] }]); xoaNho();
    assert(!choNhan(x.cid) && !cho(x.cid) && chuCua(x.cid) === A && !chuongNhan(x.cid).length, 'cấp lại vai MB: Case về A, hết giữ');
    /* Case khác đang giữ ở A (A là chủ theo lớp): lưu vai THÊM chi nhánh khác / bỏ lại chi nhánh đó → dòng giữ Case MB còn nguyên */
    const y = dung({ chu: A, han: '2027-01-30' });
    own.henChuyenCase([{ caseId: y.cid, nguoiCu: A, moc: T, nguoiMoi: B }], null);
    xoaNho();
    accounts.setRoles(P.admin, A, [{ role: 'teacher', branches: ['MB', cnKhac.code] }]); xoaNho();
    assert(cho(y.cid)?.loai === 'cho_chuyen', `thêm chi nhánh khác: dòng giữ Case MB còn: ${JSON.stringify(cho(y.cid))}`);
    accounts.setRoles(P.admin, A, [{ role: 'teacher', branches: ['MB'] }]); xoaNho();
    assert(cho(y.cid)?.loai === 'cho_chuyen', 'bỏ chi nhánh khác, MB giữ nguyên: dòng giữ còn');
  }));

  /* Đợt 76c (N581 câu 12): hạn Nhận Case = Chủ nhật, tối thiểu 4 ngày, mọi mức SOS; lời mời đang mở giữ hạn cũ. */
  for (const [homNay, han] of [['2026-11-23', '2026-11-29'], ['2026-11-26', '2026-11-30'], ['2026-11-29', '2026-12-03']] as const)
    check(`D76c-9 · thả ngày ${homNay}: hạn Nhận Case ${han}; quét lại không đổi hạn lời mời đang mở`, thu(homNay, () => {
      pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
      const x = dung({ chu: A, han: HAN_CUOI });
      giuLai(x); ghiKyCuoi(x.pa);
      assert(choNhan(x.cid)?.nguoi_moi === B && choNhan(x.cid)?.han_moi === han, `hạn: ${JSON.stringify(choNhan(x.cid))}`);
      conn.prepare("UPDATE viec_han_lan SET han_moi = '2026-11-27' WHERE loai = 'cho_nhan' AND viec_id = ?").run(x.cid);
      setConfig('demo_date', '2026-12-02'); xoaNho(); own.banGiaoCaseCho(); xoaNho();
      assert(choNhan(x.cid)?.han_moi === '2026-11-27', `việc đang mở phải giữ hạn cũ: ${JSON.stringify(choNhan(x.cid))}`);
      assert(viecCua(B, x.cid)[0]?.due === '2026-11-27', 'Công việc của B đọc đúng hạn đã lưu');
    }));

  check('Rà #2689 (3)(8) · HV chuyển sang lớp chi nhánh khác: Nhận Case theo lớp đang học — Head CN mới thấy dòng + chọn được, Head CN cũ 403; hạn theo lớp mới (thường)', thu('2026-11-25', () => {
    const headMoi = nguoiNhan.headCua(cnKhac.id) as number, headCu = nguoiNhan.headCua(MB) as number;
    const D = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active'
       AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 1`, cnKhac.id)?.u as number;
    assert(headMoi && headCu && D && headMoi !== headCu, `có Head hai chi nhánh + GV chi nhánh mới: ${JSON.stringify([headMoi, headCu, D])}`);
    const Z = (intake.createClass(P.admin, { code: `${cnKhac.code} N140-Z`, branchId: cnKhac.id, kind: 'FOU', isFastTrack: false, startDate: '2026-09-07',
      startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
    pc(A, X, 'writing');
    const x = dung({ chu: A, han: '2027-01-30' });
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND class_id = ?`).run(Z, x.sid, Y);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(cnKhac.id, x.sid);   // chuyển chi nhánh như thật
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: D }], null);
    const h = choNhan(x.cid);
    assert(h?.nguoi_moi === D, `chờ D nhận: ${JSON.stringify(h)}`);
    assert(h.han_moi === hanXN('2026-11-25', { thuong: true }), `hạn theo lớp mới (thường): ${h.han_moi} · thường ${hanXN('2026-11-25', { thuong: true })} · FT ${hanXN('2026-11-25', { thuong: false })}`);
    xoaNho();
    assert((myWork(loadPrincipal(headMoi), { nguoi: 'tat-ca' }).items as any[]).some((it) => it.caseId === x.cid && it.group === 'nhan_case'), 'Công việc Tất cả: Head CN mới thấy dòng Nhận Case');
    assert(ma(() => nhan(headCu, x.cid, 'dung')) === 403, 'Head CN cũ 403');
    assert(ma(() => nhan(headMoi, x.cid, 'dung')) === 200, 'Head CN mới 200');
  }));

  check('Việc để sau 07/12 ④ · HV TẠM DỪNG ở lớp chi nhánh khác: Head CN mới (bấm được Nhận Case) + GV lớp tạm dừng mở được Case, Dừng hẳn lưu được; Head CN cũ 403', thu('2026-11-25', () => {
    const headMoi = nguoiNhan.headCua(cnKhac.id) as number, headCu = nguoiNhan.headCua(MB) as number;
    const D = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active'
       AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 1`, cnKhac.id)?.u as number;
    const Z = (intake.createClass(P.admin, { code: `${cnKhac.code} N140-Z2`, branchId: cnKhac.id, kind: 'FOU', isFastTrack: false, startDate: '2026-09-07',
      startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
    pc(A, X, 'writing'); pc(D, Z, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: '2027-01-30' });
    conn.prepare(`UPDATE enrollments SET class_id = ?, status = 'paused' WHERE student_id = ? AND class_id = ?`).run(Z, x.sid, Y);
    conn.prepare(`UPDATE students SET branch_id = ?, status = 'inactive' WHERE id = ?`).run(cnKhac.id, x.sid);
    own.giuVaTha([{ caseId: x.cid, nguoiCu: A, moc: T, nguoiMoi: D }], null);
    assert(choNhan(x.cid)?.nguoi_moi === D, `chờ D nhận: ${JSON.stringify(choNhan(x.cid))}`);
    const xem = (u: number) => ma(() => { xoaNho(); cases.caseDetail(loadPrincipal(u), x.cid); });
    assert(xem(headMoi) === 200 && xem(D) === 200, `Head CN mới / GV lớp tạm dừng (người nhận) mở được Case: ${xem(headMoi)} · ${xem(D)}`);
    assert(xem(headCu) === 403, `Head CN cũ vẫn 403: ${xem(headCu)}`);
    assert(ma(() => nhan(headMoi, x.cid, 'dung')) === 200, 'Head CN mới chọn Dừng hẳn 200 (trả Case đã đóng)');
  }));

  check('Rà #2689 (6) · Bàn giao ngay có Hoàn tác ngắn: Case về giữ ở A (dòng giữ như cũ, không chuông Nhận Case); người khác 409', thu('2026-11-25', () => {
    pc(A, X, 'writing'); pc(B, Y, 'writing', '2026-11-15');
    const x = dung({ chu: A, han: HAN_CUOI });
    giuLai(x);
    const truoc = cho(x.cid);
    xoaNho(); nhanSvc.banGiaoNgay(P.mbManager, x.cid, { lyDo: 'A nghỉ dài' }); xoaNho();
    assert(choNhan(x.cid)?.nguoi_moi === B && chuongNhan(x.cid).length === 1, 'bàn giao ngay: chờ B, có chuông');
    assert(ma(() => nhanSvc.hoanTacBanGiaoNgay(loadPrincipal(B), x.cid)) === 409, 'người khác không hoàn tác');
    xoaNho(); nhanSvc.hoanTacBanGiaoNgay(P.mbManager, x.cid); xoaNho();
    const sau = cho(x.cid);
    assert(!choNhan(x.cid) && sau?.loai === 'cho_chuyen' && sau.han_cu === truoc.han_cu && sau.nguoi_moi === truoc.nguoi_moi && !chuongNhan(x.cid).length && chuCua(x.cid) === A,
      `Hoàn tác: về giữ A như cũ: ${JSON.stringify([truoc, sau])}`);
  }));

  check('Vá #2689 · khối Bàn giao: "chọn trước {ngày}" (không "hạn" sát ô Hạn Case), câu hậu quả dưới Tiếp tục (không ⓘ — L15); Esc giữ chữ lý do, Huỷ xoá chữ + lỗi; * ô bắt buộc; focus về nút mở; Head mở Bàn giao ngay dùng khung hộp người nhận', () => {
    const f = fs.readFileSync(path.join(REPO, 'web/src/modules/cases/BanGiaoCase.tsx'), 'utf8');
    const en = fs.readFileSync(path.join(REPO, 'shared/i18n/en/n140.ts'), 'utf8');
    assert(!/· hạn \{ngay\}/.test(f) && (f.match(/· chọn trước \{ngay\}/g) ?? []).length === 3, 'ba câu "chọn trước {ngay}", không còn "· hạn {ngay}"');
    assert((en.match(/chọn trước \{ngay\}/g) ?? []).length === 3 && !/· hạn \{ngay\}/.test(en), 'bản EN theo chữ mới');
    assert(!/NutLuat|ⓘ/.test(f) && /!mo && <span className="text-\[13px\] text-slate-300">\{bg\.laNguoiNhan \? t\('Bạn thành người phụ trách Case và nhận các PA đang chạy \(PA Bổ trợ vẫn ở người dạy\)\.'\)/.test(f), 'không ⓘ trong panel (L15): câu hậu quả ngay dưới Tiếp tục / Dừng hẳn');
    assert(/key === 'Escape'\) \{ e\.preventDefault\(\); dong\(false\);/.test(f) && /onClick=\{\(\) => dong\(true\)\}>\{t\('Huỷ'\)\}/.test(f), 'Esc dong(false), Huỷ dong(true)');
    assert(/const dong = \(xoa: boolean\) => \{ traFocus\.current = true; setMo\(false\); if \(xoa\) \{ setLyDo\(''\); setLoi\(null\); \} \}/.test(f), 'chỉ Huỷ xoá chữ + lỗi; đóng → trả focus');
    assert(/useBaoDangSua\(lyDo\.trim\(\)\.length > 0\)/.test(f), 'chữ giữ sau Esc vẫn báo đang sửa khi đóng panel');
    assert(/batBuoc && <><span aria-hidden className="text-bad"> \*<\/span>/.test(f) && /aria-required=\{batBuoc \|\| undefined\}/.test(f), '* + aria-required');
    assert((f.match(/ref=\{nutMo\}/g) ?? []).length === 2, 'focus về Dừng hẳn… / Bàn giao ngay…');
    assert(/if \(mo\) return \(\s*<div className=\{KHUNG\} style=\{KHUNG_MAU\}>/.test(f) && (f.match(/className=\{KHUNG\} style=\{KHUNG_MAU\}/g) ?? []).length === 2, 'Head mở Bàn giao ngay: cùng khung hộp người nhận');
  });

  check('A3 dữ liệu · lệnh có cờ mở lại Case máy đóng "Sang lớp thường" khi A còn kỳ quá hạn: Case mở + PA chạy + giữ A chờ khép; khôi phục đóng lại; A ghi kỳ cuối → máy khép (N273 c10: "Lên FT" không mở lại)', thu('2026-12-02', () => {
    const a3: any = mig;
    pc(A, X, 'writing');
    const x = dung({ chu: A, han: '2026-11-21' });
    sysClose.closeCasesBySystem({ actorUserId: null, studentId: x.sid, reason: 'moved_to_normal', on: T });   // luật cũ: đóng ngay lúc đổi chương trình
    const ft = dung({ chu: A, han: '2026-11-21' });
    sysClose.closeCasesBySystem({ actorUserId: null, studentId: ft.sid, reason: 'moved_to_ft', on: T });
    assert(!a3.caseN140Nhom1(conn).some((c: any) => c.id === ft.cid), 'N273 c10: Case "Lên FT" không vào nhóm mở lại');
    const st = (cid: number) => get('SELECT status, system_close_reason r, owner_user_id u, disposition, outcome_note FROM sos_cases WHERE id = ?', cid);
    const paSt = () => get('SELECT status, closed_reason FROM case_interventions WHERE id = ?', x.pa);
    assert(a3.caseN140Nhom1(conn).some((c: any) => c.id === x.cid), 'truy vấn nhóm 1 thấy Case');
    const mo = () => { const k = a3.moLaiCaseN140(conn); xoaNho(); return k; };
    assert(mo().moLai.includes(x.cid), 'mở lại');
    assert(st(x.cid).status !== 'done' && st(x.cid).r === null && st(x.cid).u === A && st(x.cid).disposition === null && st(x.cid).outcome_note === null, `Case như trước khi đóng: ${JSON.stringify(st(x.cid))}`);
    assert(paSt().status === 'started' && paSt().closed_reason === null, `PA chạy lại: ${JSON.stringify(paSt())}`);
    assert(cho(x.cid)?.loai === 'cho_khep' && cho(x.cid)?.han_cu === 'moved_to_normal' && cho(x.cid)?.nguoi_cu === A && cho(x.cid)?.ngay === T, `giữ A chờ khép: ${JSON.stringify(cho(x.cid))}`);
    assert(!a3.caseN140Nhom1(conn).some((c: any) => c.id === x.cid), 'đã mở thì không còn trong nhóm 1');
    assert(a3.dongLaiCaseN140(conn).includes(x.cid), 'khôi phục');
    assert(st(x.cid).status === 'done' && st(x.cid).r === 'moved_to_normal' && !cho(x.cid) && paSt().status === 'cancelled', `đóng lại như cũ: ${JSON.stringify([st(x.cid), paSt()])}`);
    assert(mo().moLai.includes(x.cid), 'mở lại lần nữa');
    ghiKyCuoi(x.pa);
    assert(st(x.cid).status === 'done' && st(x.cid).r === 'moved_to_normal' && !cho(x.cid), `A ghi kỳ cuối → máy khép Sang lớp thường: ${JSON.stringify(st(x.cid))}`);
  }));
}
