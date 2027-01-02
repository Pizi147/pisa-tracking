/**
 * PHÉP KIỂM ĐỢT 95 (N636): Mô tả SOS đủ dòng GVCN sau khi việc chính Hoàn thành, kỹ năng đã xoá Case vẫn hiện, "Chờ kết quả" khi PA tới kỳ ghi, xin xoá Case phải ghi lý do. Mỗi phép một giao dịch rồi cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

export async function runPrDot95Tests(t: any) {
  const { check, checkAsync, assert, conn, P, classId, TODAY, addDays } = t;
  console.log('\nĐợt 95 · Khung việc SOS (N636)');
  const d: any = await import('../../../shared/domain/index.ts'), attempts: any = await import('../fasttrack/attempts.ts'), skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), ph: any = await import('../yThuc/phoiHop.ts'), cb: any = await import('../yThuc/chonBuocSos.ts');
  const sc: any = await import('../yThuc/sosCha.ts'), tuyen: any = await import('../yThuc/tuyen.ts'), cases: any = await import('../cases/cases.ts'), rac: any = await import('../platform/khoiPhucRac.ts'), ycd: any = await import('../duyet/yeuCau.ts');
  const st: any = await import('../students/students.ts'), hv: any = await import('../students/tamDung.ts');
  const { loadPrincipal }: any = await import('../permissions.ts'), { xoaNho, soCauSql }: any = await import('../platform/nguCanhRequest.ts'), { tx }: any = await import('../db.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts'), { emailThu } = await import('../seed/emailThu.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[], one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a), lam = <T,>(f: () => T): T => { xoaNho(); try { return f(); } finally { xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { ph.TU_CHON.bat = false; xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); } };

  // ---------------------------------------------------------------- bộ mẫu (như prDot42a1): một lượt MT, L R S dưới kỳ vọng 6.5, tuyến mở đủ bước
  const lop = classId('MB FT 101'), KY = week.ensurePeriod('2026-11-02').id as number, TAT: Record<string, string> = { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' };
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Đợt 95 HV', target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: 'd95' }).studentIds[0] as number;
  const MT = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).at(-1)!.id as number;
  const cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const nguoiVai = (vai: string) => one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND u.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL)
      AND (SELECT COUNT(*) FROM user_roles x WHERE x.user_id = u.id AND x.status = 'active') = 1 ORDER BY u.id LIMIT 1`, vai, cn)?.id as number;
  const TVV = loadPrincipal(nguoiVai('consultant')), BPXL = loadPrincipal(nguoiVai('scheduler')), GVCN = P.coreTeacher, HEAD = P.mbManager;
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV.userId, sid);
  chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE student_id = ?', sid); xoaNho();
  const nhom = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 1).map((i: any) => i.code);
  const caseCua = (k: string) => one('SELECT * FROM sos_cases WHERE student_id = ? AND topic = ? ORDER BY id DESC LIMIT 1', sid, TAT[k]);
  const buoc = (kind: string) => one('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ? ORDER BY id LIMIT 1', MT, kind);
  const moSos = (diem: Record<string, number> = {}) => {
    skillSchedule.ensureSkillRows(MT);
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', MT);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`, KY, MT);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`, KY, 6.5 + d.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a)), MT);
    xoaNho();
    for (const [k, band] of Object.entries({ L: 3, R: 4, W1: 7, W2: 7, S: 5, ...diem })) {
      const s = TAT[k];
      attempts.saveScore(HEAD, MT, s, { ...(k === 'L' || k === 'R' ? { band } : { criteria: tieuChiThu(band) }), nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(s) } : {}) }, '2026-11-04'); xoaNho();
    }
    const chon = buoc('chon_buoc_sos').id as number, x = cb.xemChon(GVCN, chon);
    lam(() => cb.moTuyen(GVCN, chon, { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: [], kyNang: x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId), boKyNang: [] }));
  };
  const doc = (p: any) => lam(() => tuyen.dungTuyen(p, { loai: 'phoi_hop', khoa: String(MT) })).cha;
  const moTa = () => lam(() => ph.moTaSosTuDong([MT])).get(MT) as string, dongVai = () => moTa().split('\n').flatMap((x) => /^- \*\*(GVCN|TVV|CVXL|GĐCN\/CX):\*\*/.exec(x)?.[1] ?? []);

  // ---------------------------------------------------------------- Việc 1
  check('D95-1 · Mô tả SOS: GVCN bấm Hoàn thành việc chính thì dòng GVCN còn nguyên, mở lại cũng vậy; bước người bỏ tay hoặc hệ thống rút thì không ghi; chữ người sửa giữ nguyên', thu(() => {
    moSos();
    const truoc = moTa(), kinds = all(`SELECT kind FROM sos_coordination_actions WHERE attempt_id = ? AND kind IN ('gvcn_meeting', 'talk_student')`, MT).map((x) => x.kind);
    assert(kinds.length && truoc.includes('- **GVCN:**'), `bộ mẫu cần bước GVCN: ${truoc}`);
    lam(() => sc.hoanThanhCha(loadPrincipal(doc(HEAD).phuTrach.id), MT, {}));
    bang(all(`SELECT DISTINCT remove_reason_code r FROM sos_coordination_actions WHERE attempt_id = ? AND kind IN ('gvcn_meeting', 'talk_student')`, MT).map((x) => x.r), ['system_theo_cha'], 'bước khép theo việc chính');
    bang(moTa(), truoc, 'sau Hoàn thành');
    lam(() => sc.hoanThanhCha(loadPrincipal(doc(HEAD).phuTrach.id), MT, { hoanTac: true })); bang(moTa(), truoc, 'sau Mở lại');
    for (const ma of ['not_needed', 'other', 'system_sos_changed', 'system_ve_tam']) {
      chay(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = ? WHERE attempt_id = ? AND kind IN ('gvcn_meeting', 'talk_student')`, ma, MT);
      assert(!dongVai().includes('GVCN'), `bước bỏ ${ma} mà Mô tả vẫn ghi: ${moTa()}`);
    }
    chay(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_luc) VALUES ('sos', ?, 'Chữ của GVCN', ?)`, MT, `${TODAY}T03:00:00Z`); bang(doc(GVCN).moTa, 'Chữ của GVCN', 'Mô tả sửa tay');
  }));

  // ---------------------------------------------------------------- Việc 2
  const gon = (x: any) => (x.caseXoa ?? []).map((c: any) => [c.kyNang, c.band, c.kyVong, c.nguoi, c.khoiPhuc]), coCase = (x: any) => x.cases.map((c: any) => c.kyNang).sort();
  check('D95-2 · GV xin xoá Case Reading, Head duyệt: khung SOS còn dòng Reading kèm ngày, người xin; chỉ người xoá ngay được Case có Khôi phục; BPXL không thấy; khôi phục thì về Case', thu(() => {
    moSos(); bang(gon(doc(HEAD)), [], 'chưa xoá');
    const c = caseCua('R'), gv = loadPrincipal(P.lrTeacher.userId); chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', gv.userId, c.id);
    assert(lam(() => cases.xoaCase(gv, c.id, 'Case trùng')).choDuyet, 'GV xin xoá'); bang(gon(doc(HEAD)), [], 'đang chờ duyệt thì Case còn đó');
    lam(() => ycd.duyetYeuCau(HEAD, one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'xin_xoa' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id).id));
    const x = doc(HEAD), racId = one(`SELECT id, xoa_luc l FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ? ORDER BY id DESC`, c.id);
    bang([gon(x), coCase(x)], [[['reading', 4, 6.5, gv.fullName, true]], ['listening', 'speaking']], 'Head');
    bang([x.caseXoa[0].luc, x.caseXoa[0].thungRacId], [racId.l, racId.id], 'ngày, mục Thùng rác'); assert(!/du_lieu|"ban"/.test(JSON.stringify(x)), 'không gửi bản chụp Thùng rác ra web');
    bang(gon(doc(TVV)), [['reading', 4, 6.5, gv.fullName, false]], 'TVV chỉ xem'); bang(gon(doc(gv)), [['reading', 4, 6.5, gv.fullName, false]], 'GV đã xin: xoá phải xin thì không tự khôi phục');
    for (const b of [doc(BPXL)]) assert(!b?.caseXoa && !b?.cases, `BPXL: ${JSON.stringify([b?.caseXoa, b?.cases])}`);
    /* Quá 30 ngày: bản chụp đã bỏ, vẫn còn dòng và ngày, không còn Khôi phục. */
    chay('SAVEPOINT h'); chay(`UPDATE thung_rac SET het_han_luc = xoa_luc, du_lieu = '{"ban":[],"tep":[]}' WHERE id = ?`, racId.id);
    bang(gon(doc(HEAD)), [['reading', 4, 6.5, null, false]], 'quá 30 ngày'); assert(doc(HEAD).caseXoa[0].luc.slice(0, 10) === racId.l.slice(0, 10), 'ngày xoá'); chay('ROLLBACK TO h'); chay('RELEASE h');
    lam(() => rac.khoiPhucRac(HEAD, racId.id)); bang([gon(doc(HEAD)), coCase(doc(HEAD))], [[], ['listening', 'reading', 'speaking']], 'sau khôi phục');
  }));
  check('D95-3 · kỹ năng đạt (sửa điểm lên) thì không có dòng đã xoá; GV mở Case mới cùng kỹ năng thì chỉ hiện Case mới; Head xoá thẳng thì ghi tên Head', thu(() => {
    moSos(); const c = caseCua('R'); lam(() => cases.xoaCase(HEAD, c.id));
    bang(gon(doc(HEAD)), [['reading', 4, 6.5, HEAD.fullName, true]], 'Head xoá thẳng');
    chay('SAVEPOINT a'); chay(`UPDATE assessment_scores SET band = 7 WHERE attempt_id = ? AND skill = 'reading'`, MT); bang(gon(doc(HEAD)), [], 'đạt'); chay('ROLLBACK TO a'); chay('RELEASE a');
    chay('UPDATE case_signals SET updated_at = ? WHERE attempt_id = ? AND case_id IS NULL', `${TODAY}T01:00:00.000Z`, MT);
    const moi = lam(() => cases.reportIssue(HEAD, { studentId: sid, topic: 'reading', title: 'Đọc chậm', summary: 'Sai 12/20 câu True / False.', primaryCode: nhom('reading')[0], idempotencyKey: 'd95-moi' })).id as number;
    const x = doc(HEAD), r = x.cases.filter((y: any) => y.kyNang === 'reading');
    bang([gon(x), r.map((y: any) => [y.id, y.band, y.kyVong])], [[], [[moi, 4, 6.5]]], 'Case mới');
  }));
  check('D95-4 · số câu đọc của việc chính không tăng theo số Case đã xoá', thu(() => {
    moSos(); const dem = () => { xoaNho(); const a = soCauSql(); tuyen.dungTuyen(TVV, { loai: 'phoi_hop', khoa: String(MT) }); return soCauSql() - a; };
    const truoc = dem(); for (const k of ['R', 'S']) lam(() => cases.xoaCase(HEAD, caseCua(k).id)); const sau = dem();
    assert(sau <= truoc, `số câu ${truoc} → ${sau}`);
  }));

  // ---------------------------------------------------------------- Việc 3
  check('D95-5 · PA tới ngày mở ghi mà chưa ghi kỳ đó là "Chờ kết quả": trước ngày mở, đúng ngày mở, quá hạn, ghi xong sang kỳ sau; PA chưa xác nhận giữ chữ cũ', thu(() => {
    moSos(); const c = caseCua('L'), co = () => { const x = doc(HEAD).cases.find((y: any) => y.id === c.id); return [x.trangThai, !!x.choKq]; };
    const cho = co(); assert(cho[0] !== 'dang' && !cho[1], `chưa xác nhận: ${cho}`);
    chay(`UPDATE case_interventions SET status = 'started', confirmed_at = ?, started_date = ?, followup_due = NULL, ky_4_tuan_tu = NULL WHERE case_id = ?`, TODAY, addDays(TODAY, -14), c.id);
    const han = (n: number) => { chay('UPDATE case_interventions SET action_due = ? WHERE case_id = ?', addDays(TODAY, n), c.id); return co(); };
    bang([han(3), han(2), han(0), han(-4), han(14)], [['dang', false], ['dang', true], ['dang', true], ['dang', true], ['dang', false]], 'theo hạn');
    han(-4); bang(lam(() => sc.tomChaSosCuaHv(sid)).cases.map((x: any) => [x.kyNang, !!x.choKq]).find((x: any) => x[0] === 'listening'), ['listening', true], 'thẻ kỹ năng ở khung Case');
    chay(`UPDATE case_interventions SET status = 'completed' WHERE case_id = ?`, c.id); bang(co(), ['cho_ket', false], 'PA xong');
  }));

  check('D95-5b · HV Tạm dừng thì PA không ghi "Chờ kết quả": Case còn mở thì "Đang chạy"; bấm Tạm dừng thì máy khép Case, ghi "Xong"; học lại thì về "Chờ kết quả" (khung SOS và thẻ kỹ năng)', thu(() => {
    moSos(); const c = caseCua('L'), HV = lam(() => hv.dongHocVien(sid)).status;
    chay(`UPDATE case_interventions SET status = 'started', confirmed_at = ?, started_date = ?, followup_due = NULL, ky_4_tuan_tu = NULL, action_due = ? WHERE case_id = ?`, TODAY, addDays(TODAY, -14), addDays(TODAY, -4), c.id);
    const co = () => [doc(HEAD).cases.find((y: any) => y.id === c.id), lam(() => sc.tomChaSosCuaHv(sid))?.cases.find((y: any) => y.id === c.id)].map((x: any) => x && [x.trangThai, !!x.choKq]);
    bang([HV, co()], ['active', [['dang', true], ['dang', true]]], 'đang học');
    const dat = (x: string) => chay('UPDATE students SET status = ? WHERE id = ?', x, sid);
    dat('inactive'); bang(co()[0], ['dang', false], 'tạm dừng mà Case còn mở'); dat('active'); bang(co(), [['dang', true], ['dang', true]], 'học lại, Case còn mở');
    lam(() => st.setStudentStatus(HEAD, sid, 'inactive', TODAY, 'Nghỉ tạm')); bang(co(), [['xong', false], undefined], 'bấm Tạm dừng (Case khép, hàng thẻ kỹ năng không hiện)');
    lam(() => st.hoanTacTamDung(HEAD, sid)); bang(co(), [['dang', true], ['dang', true]], 'Hoàn tác Tạm dừng');
  }));

  check('D95-5c · việc chính SOS dừng theo HV: bấm Tạm dừng thì tin ghi "HV tạm dừng", Kết thúc học (Lưu trữ) thì "Học viên vào Lưu trữ"', thu(() => {
    moSos(); chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = (SELECT MIN(id) FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' AND kind != 'chon_buoc_sos')`, TODAY, MT);
    const tin = (tt: string) => {
      chay('SAVEPOINT t'); const moc = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
      lam(() => { const xet = sc.xetTuXongSos(P.admin.userId); st.setStudentStatus(P.admin, sid, tt, TODAY, 'Nghỉ'); xet(); });
      const ra = all(`SELECT DISTINCT substr(title, 1, 4) t, body FROM notifications WHERE id > ? AND dedup_key LIKE ?`, moc, `gv:sos:${MT}:xong:%`).map((x) => [x.t, x.body]);
      chay('ROLLBACK TO t'); chay('RELEASE t'); xoaNho(); return ra;
    };
    bang(tin('inactive'), [['Dừng', 'HV tạm dừng']], 'Tạm dừng'); bang(tin('finished'), [['Dừng', 'Học viên vào Lưu trữ']], 'Kết thúc học');
  }));

  await checkAsync('D95-6 · màn: dòng "Đã xoá Case" đúng thứ tự kỹ năng, số đầu khối chỉ đếm Case đang có, không quyền thì không có Khôi phục; "Chờ kết quả" vòng nét đứt; bấm Khôi phục gọi đúng mục', async () => {
    const goi: string[] = [];
    const g = await moDomGia(`import { KhoiCasePa } from './modules/congViec/KhoiCasePa.tsx'; import { DongCase } from './modules/yThuc/KhoiTuyen.tsx';
      export const Khoi = (p) => <><KhoiCasePa nhanLuot={null} {...p} /><ul>{p.cases.map((c) => <DongCase key={c.id} c={c} />)}</ul></>;`, { api: (m: string, u: string) => { goi.push(`${m} ${u}`); return { ok: true }; } });
    const cs = (id: number, kyNang: string, o: object = {}) => ({ id, kyNang, ct: 'FT', band: 4, kyVong: 6.5, nguyenNhan: null, moTa: null, mtId: null, truoc: null, cacPa: [], trangThai: 'dang', tiepMt: null, nguoiGiu: 'Trần Mẫu Đạt', nguoiGiuId: 9, viecTiep: null, ...o });
    const xoa = { kyNang: 'reading', ct: 'FT', band: 4.5, kyVong: 6.5, luc: '2026-12-22T10:10:13.354Z', nguoi: 'Trần Mẫu Đạt', thungRacId: 280, khoiPhuc: true }, cases = [cs(1, 'listening'), cs(2, 'speaking', { choKq: true })];
    await g.ve('Khoi', { cases, xoa: [xoa] });
    const chu = g.chu().replace(/\s+/g, ' '), vt = ['Listening', 'Reading', 'Speaking'].map((k) => chu.indexOf(k));
    assert(vt.every((v, i) => v > (vt[i - 1] ?? -1)) && /2 kỹ năng/.test(chu), chu); assert(/Reading ?−2\.0 ?Đã xoá Case 22\/12\/26 · Trần Mẫu Đạt ?Khôi phục/.test(chu), chu);
    bang((chu.match(/Chờ kết quả/g) ?? []).length, 3, 'khối (1) và dòng Tuyến (2, một cho bề ngang hẹp) cùng chữ'); assert(!/Chờ kết quả cuối/.test(chu), chu);
    await g.bam(/Khôi phục/); assert(goi.includes('POST /thung-rac/280/khoi-phuc'), goi.join(' | '));
    await g.ve('Khoi', { cases, xoa: [{ ...xoa, khoiPhuc: false }] }); assert(/Đã xoá Case 22\/12\/26/.test(g.chu()) && !/Khôi phục/.test(g.chu()), 'không quyền');
    await g.ve('Khoi', { cases: [], xoa: [xoa] }); assert(/Đã xoá Case 22\/12\/26/.test(g.chu()), 'mọi Case đã xoá: khối vẫn còn'); await g.het();
    const n = readFileSync('web/src/modules/students/NganCase.tsx', 'utf8'); assert(/caseXoa\?\.some\(/.test(n) && /c\.choKq\)/.test(n), 'thẻ kỹ năng ở khung Case');
  });

  // ---------------------------------------------------------------- Việc 5
  const LY_DO = 'HV đã học bù đủ, GV chấm lại đạt', maLoi = (f: () => unknown): string => { try { lam(f); return 'không ném'; } catch (e: any) { return `${e?.status} ${e?.message}`; } };
  check('D95-7 · xin xoá Case phải ghi lý do: thiếu thì 400 và không có thẻ; đủ thì lý do ở thẻ Chờ duyệt, Lịch sử Case, dòng "Đã xoá Case"; rút rồi xin lại, duyệt, khôi phục như cũ', thu(() => {
    moSos(); const c = caseCua('R'), gv = loadPrincipal(P.lrTeacher.userId); chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', gv.userId, c.id);
    const the = () => all(`SELECT id, ly_do, trang_thai FROM yeu_cau_duyet WHERE loai = 'xin_xoa' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? ORDER BY id`, c.id), lichSu = () => lam(() => cases.caseDetail(HEAD, c.id)).xinXoa.map((x: any) => [x.nguoiXin, x.lyDo, x.trangThai]);
    for (const x of [undefined, null, '', '   ', 'ab', '1234', 5, { a: 1 }, 'x'.repeat(d.TRAN_CHU_DAI + 1)]) assert(/^400 .*ý do/.test(maLoi(() => cases.xoaCase(gv, c.id, x))), `${String(x).slice(0, 20)}: ${maLoi(() => cases.xoaCase(gv, c.id, x))}`);
    assert(/tải lại trang/.test(maLoi(() => cases.xoaCase(gv, c.id))), 'trang cũ đang mở: câu báo chỉ cách làm'); bang([the(), lichSu()], [[], []], 'thiếu lý do thì chưa có thẻ');
    assert(/^403/.test(maLoi(() => cases.xoaCase(P.w1Teacher, c.id))), 'không quyền thì vẫn 403, không hỏi lý do');
    assert(lam(() => cases.xoaCase(gv, c.id, `  ${LY_DO} `)).choDuyet, 'đủ lý do'); bang(the().map((x) => [x.ly_do, x.trang_thai]), [[LY_DO, 'cho']], 'cột ly_do');
    const hop = lam(() => ycd.hopChoDuyet(HEAD, {})).the.find((x: any) => x.id === the()[0].id);
    assert(hop.truong.lyDo === LY_DO && hop.dong[0].endsWith(`: “${LY_DO}”`), JSON.stringify([hop.truong, hop.dong]));
    lam(() => ycd.rutYeuCau(gv, the()[0].id)); assert(lam(() => cases.xoaCase(gv, c.id, 'Trùng với Case kèm 1-1')).choDuyet, 'rút rồi xin lại');
    bang(lichSu().map((x: any) => x.slice(0, 2)), [[gv.fullName, 'Trùng với Case kèm 1-1'], [gv.fullName, LY_DO]], 'Lịch sử Case: hai lần xin');
    lam(() => ycd.duyetYeuCau(HEAD, the()[1].id)); bang(doc(TVV).caseXoa.map((x: any) => [x.nguoi, x.lyDo]), [[gv.fullName, 'Trùng với Case kèm 1-1']], 'dòng Đã xoá Case');
    lam(() => ycd.huyQuyetDinh(HEAD, the()[1].id)); bang([gon(doc(HEAD)), the()[1].trang_thai, lichSu().length], [[], 'cho', 2], 'Huỷ quyết định: Case về, thẻ chờ lại');
    /* Thẻ cũ không có lý do. */
    chay('UPDATE yeu_cau_duyet SET ly_do = NULL WHERE doi_tuong_id = ? AND loai = ?', c.id, 'xin_xoa'); bang(lichSu(), [], 'thẻ cũ: Lịch sử không có dòng trống');
    const cu = lam(() => ycd.hopChoDuyet(HEAD, {})).the.find((x: any) => x.id === the()[1].id); assert(cu.truong.lyDo === null && !/“|: *$/.test(cu.dong[0]), JSON.stringify(cu.dong));
  }));
  check('D95-8 · không đổi: Head xoá thẳng, GV xoá Case tự tạo, xin xoá PA vẫn không hỏi lý do', thu(() => {
    moSos(); const c = caseCua('R'), gv = loadPrincipal(P.lrTeacher.userId); chay('UPDATE sos_cases SET owner_user_id = ?', gv.userId);
    const pa = one('SELECT id FROM case_interventions WHERE case_id = ? AND preset = 1 ORDER BY id LIMIT 1', c.id).id; assert(lam(() => cases.xoaPa(gv, pa)).choDuyet, 'xin xoá PA');
    assert(lam(() => cases.xoaCase(HEAD, c.id)).thungRacId > 0, 'Head xoá thẳng'); bang(doc(HEAD).caseXoa.map((x: any) => [x.nguoi, x.lyDo]), [[HEAD.fullName, null]], 'Head xoá thẳng: không có lý do');
    const tay = lam(() => cases.reportIssue(GVCN, { studentId: sid, topic: 'writing1', title: 'Viết chậm', summary: 'Thiếu 40 chữ ở bài tuần này.', primaryCode: nhom('writing1')[0], idempotencyKey: 'd95-tay' })).id as number;
    assert(lam(() => cases.xoaCase(GVCN, tay)).thungRacId > 0, 'GV xoá Case tự tạo');
  }));
  await checkAsync('D95-9 · màn: Xin xoá Case mở ô Lý do tại chỗ; thiếu chữ thì báo ở ô, không gửi; lỗi mạng giữ chữ; gửi kèm lý do; dòng "Đã xoá Case" và Lịch sử có lý do', async () => {
    const goi: unknown[] = []; let hong = true, xong = 0;
    const g = await moDomGia(`import { FormXinXoaCase } from './modules/cases/CasePanel.tsx'; import { KhoiCasePa } from './modules/congViec/KhoiCasePa.tsx';
      export const Form = (p) => <FormXinXoaCase caseId={7} {...p} />; export const Khoi = (p) => <KhoiCasePa nhanLuot={null} {...p} />;`,
      { api: (m: string, u: string, b: any) => { goi.push([m, u, b]); if (hong) throw new Error('Mất kết nối máy chủ'); return { ok: true, choDuyet: true }; } });
    await g.ve('Form', { onDong: () => {}, onXong: () => { xong++; } });
    await g.bam('Gửi Head'); bang(goi, [], 'trống thì không gửi'); assert(/Cần ghi rõ/.test(g.chu()), g.chu());
    await g.go(g.go1('input'), '12'); assert(/3/.test(g.chu()), `ngắn: ${g.chu()}`); await g.bam('Gửi Head'); bang(goi, [], 'ngắn thì không gửi');
    await g.go(g.go1('input'), LY_DO); await g.bam('Gửi Head'); bang(goi, [['DELETE', '/cases/7', { lyDo: LY_DO }]], 'gửi'); assert(xong === 0 && /Mất kết nối/.test(g.chu()) && g.go1('input').value === LY_DO, 'lỗi mạng: giữ chữ');
    hong = false; await g.bam('Gửi Head'); assert(xong === 1, 'gửi lại được');
    const xoa = { kyNang: 'reading', ct: 'FT', band: 4.5, kyVong: 6.5, luc: '2026-12-22T10:10:13.354Z', nguoi: 'Trần Mẫu Đạt', thungRacId: 280, khoiPhuc: false };
    await g.ve('Khoi', { cases: [], xoa: [{ ...xoa, lyDo: LY_DO }] }); assert(g.chu().includes(`Trần Mẫu Đạt · ${LY_DO}`), g.chu());
    await g.ve('Khoi', { cases: [], xoa: [{ ...xoa, lyDo: null }] }); assert(/Trần Mẫu Đạt$/.test(g.chu().trim()), `thẻ cũ: ${g.chu()}`); await g.het();
    const r = readFileSync('server/src/routes/index.ts', 'utf8'); assert(/caseSvc\.xoaCase\(principalOf\(req\), pInt\(req, 'id'\), req\.body\?\.lyDo\)/.test(r), 'đường xoá đọc lyDo');
  });
}
