/**
 * Đợt 51 (N509, chủ SP 26/12): mỗi việc ghi rõ ai làm gì với ai. Họp SOS gặp HV (GĐCN → CX → Head), họp vi phạm gặp PH (CX → GĐCN → Head); tên việc có "với ai",
 * Mô tả có chủ ngữ. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot51Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY } = t;
  console.log('\nĐợt 51 · N509: ai làm gì với ai');
  const d: any = await import('../../../shared/domain/index.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const chon: any = await import('../yThuc/chonBuocSos.ts');
  const cfg: any = await import('../platform/cauHinhCaseSos.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); cfg.quenNhoCauHinh(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); cfg.quenNhoCauHinh(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); const x = fn(); xoaNho(); return x; };

  /* Lượt Mock có SOS của HV đang học ở lớp có GVCN. */
  const L = one(`SELECT a.id, a.student_id AS sid, a.attempt_no AS no, a.cycle_id AS cy, c.branch_id AS cn FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
      JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.status = 'active' JOIN enrollments e ON e.student_id = s.id AND e.class_id = c.id AND e.status = 'active'
     WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND EXISTS (SELECT 1 FROM sos_cases k WHERE k.attempt_id = a.id)
       AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending')
       AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id LIMIT 1`);
  const xoaTuyen = () => {
    const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(L.id)}`;
    conn.exec(`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec}); DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec}); DELETE FROM sos_coordination_actions WHERE attempt_id = ${Number(L.id)}; DELETE FROM viec_sos_cha WHERE attempt_id = ${Number(L.id)}`);
  };
  const dongBo = (no: number, muc: number) => doc(() => ph.syncSosCoordination({ id: L.id, student_id: L.sid, attempt_no: no, cycle_id: L.cy }, muc));
  const hop = () => all(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind LIKE 'cx_meeting%' ORDER BY id`, L.id);
  const phanMo = () => one(`SELECT COUNT(*) n FROM meeting_phan WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, L.id).n as number;

  /** Bản cấu hình đã lưu trước Đợt 51: còn hai loại họp, ô MT3 SOS 3 dùng loại "HV / PH". */
  const luuBanCu = (): number => {
    const cu = JSON.parse(JSON.stringify(d.cauHinhGoc().moc_sos));
    const i = cu.viec.findIndex((v: any) => v.ma === 'cx_meeting_student');
    cu.viec.splice(i + 1, 0, { ...cu.viec[i], ma: 'cx_meeting_family', ten: 'Meeting CX/GĐCN với HV (sau Mock) / PH' });
    for (const h of ['mt3', 'rf']) cu.ft[h]['3'].viec = ['talk_family', 'gvcn_meeting', 'cx_meeting_family'];
    const id = Math.max(Number(one('SELECT MAX(id) m FROM cau_hinh_phien_ban').m ?? 0), 1) + 1;
    conn.prepare(`INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, tao_luc) VALUES (?, 'moc_sos', ?, 'x')`).run(id, JSON.stringify(cu));
    cfg.quenNhoCauHinh(); xoaNho();
    return id;
  };

  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { myWork, GROUP_META } = await import('../worklist/mywork.ts') as any;
  const { headCua } = await import('../worklist/nguoiNhan.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { classId, addDays } = t;
  const gvcn = P.coreTeacher;
  const MB = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id`, MB).id as number;
  let seq = 0;
  const nguoi = (role: string, cn = 'MB'): any => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `dot51.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot51', fullName: `Thu D51 ${seq}`, roles: [{ role, branches: [cn] }] }).userId as number;
    xoaNho();
    return loadPrincipal(id);
  };
  const ten = (id: number) => one('SELECT full_name t FROM users WHERE id = ?', id).t as string;
  /** Chi nhánh chỉ còn những người giữ vai họp do ca này tạo. */
  const xoaVaiHop = (...vai: string[]) => { conn.prepare(`UPDATE user_roles SET status = 'revoked' WHERE status = 'active' AND role_id IN (SELECT id FROM roles WHERE key IN (${vai.map((v) => `'${v}'`).join()}))`).run(); xoaNho(); };
  const emMoi = () => {
    seq += 1;
    const tenHv = `D51 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: tenHv, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d51-${tenHv}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', tenHv).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  const ghiVp = (sid: number, tenVp = 'Không làm bài D51') => { const id = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: tenVp, occurredOn: addDays(TODAY, -1) }).violation.id as number; xoaNho(); return id; };
  /** Lần xử lý vi phạm; `hop` = khai bậc trước để bậc kế là RP 2.1 + M. */
  const lanXuLy = (hop: boolean, note: string | null = 'Nhắc nhở và hẹn meeting phụ huynh') => {
    const sid = emMoi(), vp = ghiVp(sid);
    if (hop) { xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho(); }
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note }); xoaNho();
    const [xep, kq] = all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', m.id);
    return { sid, vp, mid: m.id as number, xep, kq };
  };
  const khoi = (p: any, loai: string, id: number) => doc(() => gv.xemGiaoViec(p, loai, id));
  const giuViec = (loai: string, id: number) => doc(() => gv.docViec(loai, id)).phuTrach as number[];

  // ------------------------------------------------------------------ Việc 1: SOS chỉ gặp HV
  check('Đ51-1a · MT1 – MT5 và RF, SOS 3: meeting mới meeting với HV, cả khi cấu hình đã lưu còn mã cũ; Quản trị thấy một loại meeting và lưu lại được', thu(() => {
    const kiem = (khi: string, pb?: number) => {
      for (const [no, route] of [[1, null], [2, null], [3, null], [4, null], [5, null], [6, null], [3, 'RF']] as const) {
        const ds = d.sosCoordinationFor(no, 3, route, pb) as string[];
        assert(!ds.includes('cx_meeting_family') && (no === 1 || ds.filter((k) => k === 'cx_meeting_student').length === 1), `${khi} MT${no} ${route ?? ''}: ${ds}`);
      }
    };
    kiem('gốc');
    const id = luuBanCu();
    kiem('đang dùng'); kiem('theo bản', id);
    const x = cfg.xemCauHinh(P.admin).moc_sos;
    assert(x.id === id && !JSON.stringify(x.du_lieu).includes('cx_meeting_family') && !JSON.stringify(x.du_lieu).includes('HV / PH'), 'Quản trị còn thấy loại meeting cũ');
    const moi = JSON.parse(JSON.stringify(x.du_lieu)); moi.thuong.progress.fou = 3;
    const r = cfg.luuCauHinh(P.admin, 'moc_sos', { duLieu: moi, tuPhienBan: id });
    assert(r.moc_sos.du_lieu.thuong.progress.fou === 3, 'lưu lại được');
    /* Trang mở từ trước khi lên bản còn gửi hai loại. */
    const cu = JSON.parse(one(`SELECT du_lieu FROM cau_hinh_phien_ban WHERE id = ?`, id).du_lieu); cu.thuong.progress.fou = 4;
    const r2 = cfg.luuCauHinh(P.admin, 'moc_sos', { duLieu: cu, tuPhienBan: r.moc_sos.id });
    assert(r2.moc_sos.du_lieu.thuong.progress.fou === 4 && !JSON.stringify(r2.moc_sos.du_lieu).includes('cx_meeting_family'), 'bản web cũ gửi: gộp khi lưu');
    xoaTuyen(); dongBo(3, 3);
    assert(hop().length === 1 && hop()[0].kind === 'cx_meeting_student' && phanMo() === 2, JSON.stringify(hop()));
  }));

  check('Đ51-1b · HV có meeting mã cũ đang mở / đã xong / người đã bỏ / máy rút: đồng bộ, đổi mức, thêm tay đều không sinh buổi thứ hai; máy rút thì hồi đúng dòng cũ', thu(() => {
    for (const [st, ly] of [['pending', null], ['done', null], ['removed', 'not_needed'], ['removed', 'system_sos_changed']] as const) {
      xoaTuyen();
      dongBo(3, 2);
      const id = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, remove_reason_code, performed_on, created_at) VALUES (?, ?, 'cx_meeting_family', 1, ?, ?, ?, ?)`)
        .run(L.id, L.sid, st, ly, st === 'done' ? TODAY : null, new Date().toISOString()).lastInsertRowid);
      if (st === 'pending') doc(() => ph.dongBoViecTvv(id, null));
      const khi = `${st} ${ly ?? ''}`;
      dongBo(3, 3); dongBo(4, 3); dongBo(3, 3);
      assert(hop().length === 1 && hop()[0].id === id, `${khi}: ${JSON.stringify(hop().map((r) => [r.id, r.kind, r.status]))}`);
      assert(hop()[0].status === (ly === 'system_sos_changed' ? 'pending' : st), `${khi} → ${hop()[0].status}`);
      if (st === 'pending') { dongBo(3, 1); assert(hop()[0].status === 'removed' && phanMo() === 0, `${khi}: hết cần thì rút`); dongBo(2, 3); assert(hop().length === 1 && hop()[0].status === 'pending' && phanMo() === 2, `${khi}: cần lại thì hồi dòng cũ`); }
      for (const kind of ['cx_meeting_student', 'cx_meeting_family']) {
        let loi: any = null; try { doc(() => ph.addCoordination(P.admin, L.id, { kind })); } catch (e) { loi = e; }
        assert(/đã có/.test(loi?.message ?? ''), `${khi}: thêm tay ${kind} phải báo đã có, được ${loi?.message}`);
      }
      assert(d.tenViec('cx_meeting_family') === d.tenViec('cx_meeting_student') && !/PH/.test(d.tenViec('cx_meeting_family')), d.tenViec('cx_meeting_family'));
      assert(!/HV \/ PH|HV và PH/.test(JSON.stringify(doc(() => ph.coordinationOfStudent(P.admin, L.sid)))), `${khi}: hồ sơ còn chữ "PH" ở meeting`);
    }
    /* Dữ liệu cũ có cả hai mã: dòng đang mở thắng dòng máy đã rút, không mở thêm. */
    xoaTuyen();
    const them = (kind: string, st: string, ly: string | null) => conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, remove_reason_code, created_at) VALUES (?, ?, ?, 1, ?, ?, ?)`).run(L.id, L.sid, kind, st, ly, new Date().toISOString());
    them('gvcn_meeting', 'pending', null); them('cx_meeting_family', 'removed', 'system_sos_changed'); them('cx_meeting_student', 'pending', null);
    dongBo(3, 3);
    assert(hop().filter((r) => r.status === 'pending').length === 1, JSON.stringify(hop().map((r) => [r.kind, r.status])));
  }));

  check('Đ51-1c · việc meeting SOS mã cũ: khối việc và Mô tả SOS chỉ nói meeting với HV', thu(() => {
    xoaTuyen(); dongBo(3, 3);
    conn.prepare(`UPDATE sos_coordination_actions SET kind = 'cx_meeting_family' WHERE id = ?`).run(hop()[0].id);
    for (const m of all('SELECT id FROM meeting_phan WHERE phoi_hop_id = ?', hop()[0].id)) {
      const k = doc(() => gv.xemGiaoViec(P.admin, 'meeting', m.id));
      assert(k.meeting.coPh === false && /HV/.test(k.moTaTuDong) && !/PH/.test(k.moTaTuDong), k.moTaTuDong);
    }
    const s = doc(() => ph.moTaSosTuDong([L.id])).get(L.id) as string;
    assert(!/HV và PH|HV \/ PH/.test(s), s);
  }));

  // ------------------------------------------------------------------ Việc 4: Mô tả ghi ai làm gì với ai
  const tl: any = await import('../yThuc/traLai.ts');
  const { dongMacDinh } = await import('../worklist/dongMacDinh.ts') as any;
  const dung = (k: any, cau: string, khi: string) => assert(k.moTaTuDong === cau, `${khi}: "${k.moTaTuDong}" thay vì "${cau}"`);

  check('Đ51-4a · meeting SOS, meeting vi phạm, Trao đổi với PH: chủ ngữ là vai đang giữ; giao tay cho người khác vai thì tên người; BPXL không thấy bậc, số vi phạm; chữ người gõ giữ nguyên', thu(() => {
    xoaVaiHop('cx', 'branch_director', 'scheduler');
    const cx = nguoi('cx'), bp = nguoi('scheduler'); nguoi('branch_director');
    xoaTuyen(); dongBo(2, 3);
    const p = (phan: string) => one('SELECT id FROM meeting_phan WHERE phan = ? AND phoi_hop_id = ?', phan, hop()[0].id).id as number;
    const viec = (kind: string) => one('SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', L.id, kind).id as number;
    const muc = (doc(() => khoi(P.admin, 'phoi_hop', viec('gvcn_meeting'))).moTaTuDong as string).match(/SOS \d/)?.[0];
    const s = `${muc} sau MT${L.no}`;
    dung(khoi(P.admin, 'meeting', p('xep_lich')), `CVXL xếp lịch để GĐCN/CX meeting với HV về SOS sau MT${L.no}.`, 'SOS xếp lịch');
    dung(khoi(P.admin, 'meeting', p('ket_qua')), `GĐCN meeting với HV về ${s}, ghi kết quả meeting.`, 'SOS kết quả');
    dung(khoi(P.admin, 'phoi_hop', viec('gvcn_meeting')), `GVCN meeting với HV về ${s}.`, 'GVCN meeting');
    dung(khoi(P.admin, 'bao_ph', one('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', viec('talk_family')).id), `TVV báo PH điểm MT${L.no} của con và những gì trung tâm đang hỗ trợ.`, 'TVV SOS');
    dung(khoi(P.admin, 'phoi_hop', doc(() => ph.addCoordination(P.admin, L.id, { kind: 'talk_student' })).id), `GVCN trao đổi ngắn với HV về ${s}.`, 'Trao đổi ngắn');
    dung(khoi(P.admin, 'phoi_hop', doc(() => ph.addCoordination(P.admin, L.id, { kind: 'other', customName: 'Kèm Listening' })).id), `GVCN: Kèm Listening về ${s}.`, 'tên tự đặt');
    doc(() => gv.doiPhuTrach(P.admin, 'meeting', p('ket_qua'), { userId: cx.userId, phuTrachCu: null }));
    dung(khoi(P.admin, 'meeting', p('ket_qua')), `CX meeting với HV về ${s}, ghi kết quả meeting.`, 'giao tay cho CX');
    doc(() => gv.doiPhuTrach(P.admin, 'meeting', p('ket_qua'), { userId: gvcn.userId, phuTrachCu: cx.userId }));
    dung(khoi(P.admin, 'meeting', p('ket_qua')), `${ten(gvcn.userId)} meeting với HV về ${s}, ghi kết quả meeting.`, 'giao tay cho GV');

    const x = lanXuLy(true);
    dung(khoi(P.admin, 'meeting', x.kq.id), 'CX meeting với PH về 1 vi phạm, xử lý RP 2.1 + M, ghi kết quả meeting.', 'vi phạm kết quả');
    dung(khoi(P.admin, 'bao_ph', one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', x.mid).id), 'TVV báo PH các vi phạm của con, xử lý lần này: RP 2.1, có meeting với CX. CVXL xếp lịch meeting.', 'TVV vi phạm');
    const lead = accounts.createAccount(P.admin, { email: `dot51.lead${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot51', fullName: 'Thu D51 Lead', roles: [{ role: 'scheduler' }] }).userId as number;
    xoaNho();
    for (const [ai, q] of [['BPXL', loadPrincipal(bp.userId)], ['Lead BPXL', loadPrincipal(lead)]] as const) {
      const k = khoi(q, 'meeting', x.xep.id);
      dung(k, 'CVXL xếp lịch để CX/GĐCN meeting với PH về vi phạm.', `${ai} đọc`);
      const chu = JSON.stringify([k, doc(() => tuyen.dungTuyen(q, { loai: 'vi_pham', khoa: String(x.mid) }))]);
      assert(!/RP \d|\d+ vi phạm|Không làm bài D51/.test(chu), `${ai} thấy bậc / số vi phạm`);
    }
    doc(() => gv.suaMoTa(P.admin, 'meeting', x.kq.id, { moTa: 'Meeting ở phòng 2, hỏi kỹ giờ học', moTaCu: '' }));
    assert(khoi(P.admin, 'meeting', x.kq.id).moTa.noiDung === 'Meeting ở phòng 2, hỏi kỹ giờ học', 'chữ người gõ thắng');
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(x.sid);
    assert(/^(TVV|Lead TVV) báo PH các vi phạm/.test(khoi(P.admin, 'bao_ph', one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', x.mid).id).moTaTuDong), 'HV chưa có TVV: Head chỉ gán TVV');
    /* Việc TVV giao tay cho Head: tên người. */
    const y = lanXuLy(false), bph = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', y.mid).id as number;
    doc(() => gv.doiPhuTrach(P.admin, 'bao_ph', bph, { userId: P.mbManager.userId, phuTrachCu: null }));
    dung(khoi(P.admin, 'bao_ph', bph), `${ten(P.mbManager.userId)} báo PH các vi phạm của con, xử lý lần này: RP 1.1.`, 'giao tay cho Head');
  }));

  check('Đ51-4b · bị trả lại: "gửi lại" ghi đúng người đã trả (N504)', thu(() => {
    const x = lanXuLy(false);
    const r = doc(() => tl.traLai(loadPrincipal(TVV), { measureId: x.mid, lyDo: 'Ghi rõ lần này gồm vi phạm nào' })).id as number;
    dung(khoi(P.admin, 'tra_lai', r), 'GVCN sửa lần xử lý bị trả lại, gửi lại TVV.', 'TVV trả lần xử lý');
    const sid = emMoi(), v = ghiVp(sid);
    const r2 = doc(() => tl.traLai(gvcn, { violationId: v, lyDo: 'Ghi rõ bài nào chưa làm' })).id as number;
    dung(khoi(P.admin, 'tra_lai', r2), 'GV sửa vi phạm bị trả lại, gửi lại GVCN.', 'GVCN trả vi phạm');
    conn.prepare('UPDATE vi_pham_tra_lai SET nguoi_tra = ? WHERE id = ?').run(P.mbManager.userId, r2);
    dung(khoi(P.admin, 'tra_lai', r2), 'GV sửa vi phạm bị trả lại, gửi lại Head.', 'Head trả vi phạm');
    conn.prepare('UPDATE vi_pham_tra_lai SET nguoi_tra = ? WHERE id = ?').run(nguoi('cx').userId, r2);
    dung(khoi(P.admin, 'tra_lai', r2), 'GV sửa vi phạm bị trả lại, gửi lại CX.', 'CX trả vi phạm');
  }));

  check('Đ51-4c · mọi việc còn lại trong bảng: câu có chủ ngữ là vai đang giữ, giao tay thì tên người', thu(() => {
    const gd = P.mbManager.userId as number, bp = nguoi('scheduler').userId as number;
    const cau = (loai: string, row: any, o: any = {}) => dongMacDinh({ loai, id: 0, row, tieuDe: '', tenEm: 'A', giu: null, giaoTay: false, tenGiu: 'Tên Người', gvcn: gvcn.userId, tvv: TVV, cn: MB, ...o });
    const bph = (c: any) => ({ md_cau: JSON.stringify(c) });   // N524 ②: dữ kiện `CAU_PH_SQL`
    const bang: [string, string][] = [
      [cau('bao_ph', bph({ loai: 'vi_pham', kind: 'report_1', lai: 1 }), { giu: TVV, soVp: 1 }), 'TVV báo lại PH: RP 1.1 đã thu hồi.'],
      [cau('bao_ph', bph({ loai: 'tinh_hinh' }), { giu: TVV }), 'TVV báo PH tình hình học tập GV đã gửi.'],
      [cau('bao_ph', bph({ loai: 'nhac_nho' }), { giu: TVV }), 'TVV báo PH các vi phạm của con. **Chỉ nhắc nhở, không report.**'],
      [cau('thi_that', {}, { giu: TVV }), 'TVV ghi kết quả thi thật của HV.'],
      [cau('buoc_tiep', {}, { giu: TVV }), 'TVV chốt bước tiếp với HV sau thi thật.'],
      [cau('buoc_tiep', {}, { giu: gd }), 'Head chốt bước tiếp với HV sau thi thật.'],
      [cau('bo_sung_ho_so', {}, { giu: TVV }), 'TVV bổ sung thông tin còn thiếu của HV.'],
      [cau('chot_lo_trinh', {}, { giu: gd }), 'Head chốt lộ trình lớp A.'],
      [cau('chot_lo_trinh', {}, { giu: TVV, giaoTay: true }), 'Tên Người chốt lộ trình lớp A.'],
      [cau('xep_lich_mt', {}, { giu: gd, tieuDe: 'Xếp lịch MT1 · A' }), 'Head xếp lịch MT1 cho HV.'],
      [cau('xep_lich_mt', {}, { giu: bp, giaoTay: true, tieuDe: 'Xếp lịch MT1 · A' }), 'CVXL xếp lịch MT1 cho HV.'],
      [cau('ban_giao', {}, { giu: gvcn.userId }), 'GVCN bàn giao HV lớp A cho GVCN lớp mới.'],
      [cau('ban_giao_mon', { class_id: 0, mon: 'reading', ct: null }, { giu: P.subjectTeacher.userId }), 'GV Reading bàn giao phần Reading lớp A cho GV lớp mới.'],
      [cau('ban_giao_gv', { nguoi_lam: 1 }, { giu: 1 }), 'Tên Người bàn giao lớp A cho GV mới.'],
      [cau('ban_giao_gv', { nguoi_lam: null }, { giu: gd }), 'Head bàn giao lớp A cho GV mới.'],
    ];
    for (const [co, muon] of bang) assert(co === muon, `"${co}" thay vì "${muon}"`);
    const dem = new Set<string>();
    for (const [b, loai] of Object.entries(gv.LOAI_CUA_BANG) as [string, string][]) for (const r of all(`SELECT id FROM ${b} ORDER BY id DESC LIMIT 25`)) {
      if (['van_hanh', 'xu_ly', 'da_thuc_hien', 'tinh_hinh'].includes(loai)) continue;
      let k: any; try { k = khoi(P.admin, loai, r.id); } catch { continue; }
      if (!k.moTaTuDong) continue;
      dem.add(loai);
      assert(/^(GVCN|GV|TVV|Lead TVV|CVXL|CX|GĐCN|Head)[ :]/.test(k.moTaTuDong) || k.phuTrach.some((n: any) => n.ten && k.moTaTuDong.startsWith(`${n.ten} `)) || /^GĐCN\/CX /.test(k.moTaTuDong), `${loai}:${r.id}: ${k.moTaTuDong}`);
    }
    assert(['bao_ph', 'phoi_hop', 'meeting', 'nhan_tin'].every((l) => dem.has(l)), [...dem].join());
  }));

  check('Đ51-4d · việc chính SOS và Xử lý vi phạm: mỗi vai một dòng, chỉ dòng có việc; panel Xử lý (theo ô đang tích) cùng câu máy chủ; không ghi thêm gì vào lần xử lý', thu(() => {
    xoaTuyen(); dongBo(2, 3);
    const s = doc(() => ph.moTaSosTuDong([L.id])).get(L.id) as string;
    for (const d1 of [`- **GVCN:** meeting với HV về kết quả MT${L.no}.`, '- **TVV:** báo PH điểm của con và những gì đang hỗ trợ.', '- **CVXL:** xếp lịch để GĐCN/CX meeting với HV.',
      '- **GĐCN/CX:** meeting với HV để nắm nguyện vọng, khó khăn và thống nhất định hướng hỗ trợ, ghi kết quả meeting.']) assert(s.split('\n').includes(d1), `thiếu "${d1}":\n${s}`);
    xoaTuyen(); dongBo(2, 2);
    const s2 = doc(() => ph.moTaSosTuDong([L.id])).get(L.id) as string;
    assert(!/CVXL|GĐCN/i.test(s2) && /\*\*GVCN:\*\* meeting với HV/.test(s2), s2);

    const sid = emMoi(); ghiVp(sid);
    const HAI = '\n- **GVCN:** xử lý vi phạm với HV, chọn bậc.\n- **TVV:** báo PH các vi phạm của con, xử lý lần này: RP 1.1.', HAI2 = HAI.replace('RP 1.1', 'RP 2.1, có meeting với CX'), HOP = '\n- **CVXL:** xếp lịch để CX/GĐCN meeting với PH.\n- **CX/GĐCN:** meeting với PH, ghi kết quả meeting.';
    const mo = () => khoi(gvcn, 'xu_ly', sid).moTaTuDong as string;
    const ngay = addDays(TODAY, -1);
    assert(mo().endsWith(HAI) && mo() === d.moTaDangTich([ngay], 'RP 1.1', 'report_1'), `chưa meeting: ${mo()}`);
    xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); xoaNho();
    assert(mo().endsWith(HAI2 + HOP) && mo() === d.moTaDangTich([ngay], 'RP 2.1 + M', 'report_4_meeting'), `có meeting: ${mo()}`);
    /* Để trống Mô tả: máy ghi câu cũ vào lần xử lý; việc chính và việc con vẫn hiện đủ dòng vai, không coi là chữ người gõ. */
    const x = lanXuLy(true, null), note = one('SELECT note FROM discipline_measures WHERE id = ?', x.mid).note as string;
    assert(/^\*\*RP 2\.1 \+ M\*\* · Không làm bài D51$/.test(note), `note: ${note}`);
    for (const k of [khoi(P.admin, 'meeting', x.kq.id).viecChinh, khoi(P.admin, 'bao_ph', one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', x.mid).id).viecChinh]) assert(k.tuDong && k.moTa.endsWith(HAI2 + HOP), JSON.stringify(k));
    assert(khoi(P.admin, 'xu_ly', x.sid).moTaTuDong.endsWith(HAI2 + HOP), 'việc đã xong');
  }));

  // ------------------------------------------------------------------ Việc 2: họp vi phạm CX → GĐCN → Head
  const NHAN = [['CX + GĐCN', ['cx', 'branch_director'], 'cx', 'branch_director'], ['chỉ GĐCN', ['branch_director'], 'branch_director', 'branch_director'],
    ['chỉ CX', ['cx'], 'cx', 'cx'], ['không ai', [], null, null]] as const;
  for (const [khi, vai, vpVai, sosVai] of NHAN) check(`Đ51-2a · chi nhánh có ${khi}: kết quả meeting vi phạm về ${vpVai ?? 'Head'}, meeting SOS về ${sosVai ?? 'Head'}; bước chưa sinh của Tuyến ghi cùng vai; chuông, panel, Công việc, Tuyến cùng một người`, thu(() => {
    xoaVaiHop('cx', 'branch_director');
    const ds: Record<string, any> = Object.fromEntries(vai.map((v) => [v, nguoi(v)]));
    const cn = (v: string | null) => (v ? ds[v].userId : headCua(MB)) as number;
    const cho = (() => { const sid = emMoi(); ghiVp(sid); xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }); return sid; })();
    const bTruoc = doc(() => tuyen.dungTuyen(P.admin, { loai: 'vi_pham', khoa: `em${cho}` })).buoc.find((b: any) => b.khoa === 'meeting:ket_qua');
    if (vpVai) assert(bTruoc.nguoi === (vpVai === 'cx' ? 'CX' : 'GĐCN'), `bước chưa sinh: ${bTruoc.nguoi}`);
    const n0 = one('SELECT MAX(id) m FROM notifications').m;
    const x = lanXuLy(true), u = cn(vpVai);
    assert(giuViec('meeting', x.kq.id).join() === String(u), `vi phạm: ${giuViec('meeting', x.kq.id).map(ten)}`);
    assert(all(`SELECT user_id u FROM notifications WHERE id > ? AND title LIKE 'Việc mới%' AND title LIKE '%Kết quả meeting%' AND entity_id = ?`, n0, x.sid).map((r) => r.u).join() === String(u), 'chuông Việc mới đúng một người');
    const b = doc(() => tuyen.dungTuyen(P.admin, { loai: 'vi_pham', khoa: String(x.mid) })).buoc.find((y: any) => y.khoa === `meeting:${x.kq.id}` || y.viec?.id === x.kq.id);
    assert(b.nguoi === ten(u) || !vpVai, `Tuyến: ${b.nguoi}`);
    const cv = (pid: number) => (doc(() => myWork(loadPrincipal(pid), {})).items as any[]).filter((i) => i.key === `meeting_ket_qua:${x.kq.id}`);
    assert(cv(u).length === 1, `Công việc của người giữ: ${cv(u).length}`);
    if (vai.length === 2) assert(!cv(ds.branch_director.userId).length, 'GĐCN không giữ thì không có việc này');
    /* Việc 3: một tên ở mọi nơi. */
    const dsTen = (y: any, hv: string) => { const vp = y.xu_ly_id != null, sid = y.student_id;
      const ten2 = hv + (vp ? ' với PH' : ' với HV'), tenEm = one('SELECT full_name t FROM students WHERE id = ?', sid).t;
      const k = khoi(P.admin, 'meeting', y.id), ty = doc(() => tuyen.dungTuyen(P.admin, vp ? { loai: 'vi_pham', khoa: String(y.xu_ly_id) } : { loai: 'phoi_hop', khoa: String(L.id) }));
      const dong = (doc(() => myWork(P.admin, { nguoi: 'tat-ca' })).items as any[]).find((i) => i.key === `meeting_${y.phan}:${y.id}`);
      assert(k.meeting.ten === ten2, `panel: ${k.meeting.ten}`);
      assert(doc(() => gv.docViec('meeting', y.id)).tieuDe === `${ten2} · ${tenEm}`, 'tiêu đề tin');
      assert(ty.buoc.find((i: any) => i.viec?.loai === 'meeting' && i.viec.id === y.id).ten === ten2, `Tuyến: ${ty.buoc.map((i: any) => i.ten)}`);
      assert(dong && dong.tieuDe === `${ten2} · ${tenEm}` && dong.ten === ten2, `Công việc: ${dong?.tieuDe} | ${dong?.ten}`); };
    dsTen(x.xep, 'Xếp lịch meeting'); dsTen(x.kq, 'Kết quả meeting');
    assert(all(`SELECT title t FROM notifications WHERE id > ? AND title LIKE 'Việc mới%' AND entity_id = ? AND title LIKE '%meeting%'`, n0, x.sid).every((r) => /meeting với PH/.test(r.t)), 'chuông ghi với PH');
    assert(bTruoc.ten === 'Kết quả meeting với PH', bTruoc.ten);
    xoaTuyen(); dongBo(2, 3);
    for (const y of all('SELECT * FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY phan DESC', hop()[0].id)) dsTen({ ...y, student_id: L.sid }, y.phan === 'xep_lich' ? 'Xếp lịch meeting' : 'Kết quả meeting');
    const s = one(`SELECT id FROM meeting_phan WHERE phan = 'ket_qua' AND phoi_hop_id = ?`, hop()[0].id);
    assert(giuViec('meeting', s.id).join() === String(cn(sosVai)), `SOS: ${giuViec('meeting', s.id).map(ten)}`);
  }));

  check('Đ51-2b · việc đang mở của GĐCN không nhảy sang CX; GĐCN hết vai thì về CX; CX giữ việc theo luật thì việc không nằm thêm ở Đang theo dõi', thu(() => {
    xoaVaiHop('cx', 'branch_director');
    const gd = nguoi('branch_director');
    const x = lanXuLy(true);
    assert(giuViec('meeting', x.kq.id).join() === String(gd.userId), 'dựng: GĐCN giữ');
    const cx = nguoi('cx');
    assert(giuViec('meeting', x.kq.id).join() === String(gd.userId), 'CX vào chi nhánh sau: GĐCN vẫn giữ');
    conn.prepare("UPDATE user_roles SET status = 'revoked' WHERE user_id = ?").run(gd.userId);
    assert(giuViec('meeting', x.kq.id).join() === String(cx.userId), 'GĐCN hết vai → CX');
    const y = lanXuLy(true);
    assert(giuViec('meeting', y.kq.id).join() === String(cx.userId) && one(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ? AND user_id = ?`, y.kq.id, cx.userId), 'dựng: CX giữ và có dòng theo dõi theo vai');
    const td = JSON.stringify(doc(() => gv.viecTheoDoi(loadPrincipal(cx.userId))));
    assert(!td.includes(`"loai":"meeting","refId":${y.kq.id},`), 'CX vừa giữ vừa theo dõi');
    assert(!khoi(P.admin, 'meeting', y.kq.id).theoDoi.some((n: any) => n.id === cx.userId), 'panel: người giữ không đứng ở Người theo dõi');
  }));

  // ------------------------------------------------------------------ Việc 5: chữ còn lại về buổi họp
  check('Đ51-5 · câu quy chế, gợi ý loại việc, chữ mờ trong ô, hướng dẫn: meeting SOS chỉ meeting với HV (GĐCN/CX), meeting vi phạm meeting với PH (CX/GĐCN)', () => {
    assert(d.quyChePhoiHopSos('meeting', null).chu.includes('GĐCN/CX meeting với HV, ghi kết quả'), d.quyChePhoiHopSos('meeting', null).chu);
    const g = GROUP_META as any;
    assert(/GĐCN\/CX meeting với HV \(SOS\) hoặc CX\/GĐCN meeting với PH \(vi phạm\)/.test(g.meeting_xep_lich.hint) && /SOS với HV: mặc định GĐCN, rồi CX\. Meeting vi phạm với PH: mặc định CX toàn hệ thống, rồi CX chi nhánh, rồi GĐCN/.test(g.meeting_ket_qua.hint), 'gợi ý loại việc meeting');
    const cu = /HV, PH nói gì|mời ai meeting|hẹn meeting ngày nào|gặp: đã thống nhất gì với HV \/ |meeting với HV \(có thể cả|· CX ghi kết quả|HV hoặc HV \/ PH|CVXL xếp lịch meeting · /;
    for (const t of ['web/src/modules/congViec/KhoiGiaoViec.tsx', 'web/src/modules/yThuc/BangPhoiHop.tsx', 'server/src/duyet/loaiYeuCau.ts', 'shared/domain/metrics.ts',
      'shared/domain/quyCheYThuc.ts', 'shared/huongDan/bpxl.ts', 'shared/huongDan/cx.ts', 'shared/huongDan/ql.ts', 'shared/huongDan/tvv.ts']) {
      const m = readFileSync(t, 'utf8').match(cu);
      assert(!m, `${t}: còn "${m?.[0]}"`);
    }
  });
}
