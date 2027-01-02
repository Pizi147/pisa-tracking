/**
 * PHÉP KIỂM ĐỢT 62b (N539 ② ③ ④ ⑤ ⑥ ⑧, chủ SP 29/12): Case, phương án. Mỗi ca chạy trong giao dịch rồi cuộn lại.
 */
export async function runPrDot62bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 62b · Case, phương án');
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const kp: any = await import('../platform/khoiPhucRac.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const sos: any = await import('../cases/sosState.ts');
  const dot62g: any = await import('../migrate/dot62g.ts');
  const han: any = await import('../cases/hanChuyenLop.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const moViec: any = await import('../worklist/moViec.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => { conn.prepare(sql).run(...a); xoaNho(); };
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const LOP = classId('MB FT 101'), MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = P.lrTeacher, HEAD = P.mbManager;
  let seq = 0;
  const hocVien = () => {
    const tag = `D62B-${++seq}`, now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`).run(`PISA-${tag}`, `HV ${tag}`, `hv ${tag.toLowerCase()}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, LOP, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, now);
    return sid;
  };
  /** Case GV môn L phụ trách, mở `tuoi` ngày trước. */
  const caseMoi = (tuoi = 40) => {
    const sid = hocVien();
    const id = cases.reportIssue(GV, { studentId: sid, topic: 'listening', title: `Nghe sót số liệu ${seq}`, summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.', primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `d62b-${seq}` }).id as number;
    chay('UPDATE sos_cases SET owner_user_id = ?, created_at = ?, detected_at = ? WHERE id = ?', GV.userId, `${addDays(TODAY, -tuoi)}T03:00:00.000Z`, addDays(TODAY, -tuoi), id);
    return { id, sid };
  };
  const themPa = (id: number): number => {
    const r = cases.recordIntervention(GV, id, { kind: 'self_study', description: 'Tự học Listening — nghe chép 15 phút mỗi ngày', performerSelf: true, status: 'started', startedDate: TODAY });
    xoaNho();
    return Math.max(...r.interventions.map((i: any) => i.id));
  };
  const xongPa = (pa: number, ngay: string) => chay(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'done' WHERE id = ?`, ngay, pa);
  const cv = (id: number, p = GV) => { xoaNho(); return (myWork(p).items as any[]).find((x) => x.key === `support:${id}`) ?? null; };
  const tiep = (id: number) => { xoaNho(); const v = cases.caseDetail(GV, id).viecTiep; return v && [v.chu, v.han]; };
  const hanTu = (ngay: string) => d.planDueDate(ngay, 'normal') as string;
  const datMoc = (v: string) => chay(`INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,'x') ON CONFLICT(key) DO UPDATE SET value = excluded.value`, dot62g.KHOA_DOT62G, v);

  // ---------------------------------------------------------------- ③ ④ Case hết PA
  check('D62b-3a · Case mở mà mọi PA đã xong: GV giữ Case có việc Thêm PA, hạn từ ngày PA cuối xong; Công việc = Case = hồ sơ HV = Tổng quan', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const { id, sid } = caseMoi(), a = themPa(id), b = themPa(id);
    bang(cv(id), null, 'còn PA chạy'); xongPa(a, addDays(TODAY, -9)); bang(cv(id), null, 'còn một PA chạy');
    xongPa(b, addDays(TODAY, -2));
    const v = cv(id), h = hanTu(addDays(TODAY, -2));
    bang([v?.group, v?.due, v?.statusLabel, v?.actionLabel, v?.mine], ['no_plan', h, 'Hết PA', 'Thêm PA', true], 'Công việc');
    bang(tiep(id), ['Thêm PA', h], 'Case');
    const the = cases.skillSupportBoard(GV, sid).rows.flatMap((r: any) => r.cases ?? r.items ?? []).find((c: any) => c.id === id);
    if (the) bang([the.viecTiep?.chu, the.viecTiep?.han], ['Thêm PA', h], 'hồ sơ HV');
    const x = sos.xuLyCaseMany([id], TODAY).get(id); bang([x.coPa, x.han], [false, h], 'Tổng quan');
    themPa(id); bang(cv(id), null, 'thêm PA mới thì hết việc'); assert(tiep(id)?.[0] !== 'Thêm PA', 'Case có PA mới');
  }));
  check('D62b-3b · Case hết PA từ trước ngày lên bản: hạn tính từ ngày lên bản, không quá hạn hàng loạt; khoá mốc = khoá Đợt 62g', thu(() => {
    bang(d.KHOA_HAN_HET_PA, dot62g.KHOA_DOT62G, 'một khoá');
    datMoc(TODAY); ch.xoaNhoHan();
    const { id } = caseMoi(90); xongPa(themPa(id), addDays(TODAY, -60));
    const v = cv(id); bang([v?.due, v?.urgency === 'overdue'], [hanTu(TODAY), false], 'hạn');
    chay('DELETE FROM demo_config WHERE key = ?', dot62g.KHOA_DOT62G); ch.xoaNhoHan(); bang(cv(id)?.due, hanTu(TODAY), 'chưa migrate: từ hôm nay');
  }));
  check('D62b-3c · không ra việc: đã chọn hướng theo dõi, Case nhẹ, SOS 0, Case tạm, HV không học, còn thẻ chờ Head, PA đang chờ duyệt', thu(() => {
    const { id, sid } = caseMoi(), pa = themPa(id); xongPa(pa, addDays(TODAY, -2)); assert(cv(id), 'tiền đề');
    const lan = (ten: string, dat: string, tra: string, ai: number) => { chay(dat, ai); bang(cv(id), null, ten); assert(tiep(id)?.[0] !== 'Thêm PA', `${ten}: panel Case`); chay(tra, ai); assert(cv(id), `${ten}: trả lại`); };
    lan('theo dõi', `UPDATE sos_cases SET disposition = 'monitor' WHERE id = ?`, 'UPDATE sos_cases SET disposition = NULL WHERE id = ?', id);
    lan('Case nhẹ', 'UPDATE sos_cases SET kck = 1 WHERE id = ?', 'UPDATE sos_cases SET kck = 0 WHERE id = ?', id);
    lan('SOS 0', 'UPDATE sos_cases SET sos_level = 0 WHERE id = ?', 'UPDATE sos_cases SET sos_level = NULL WHERE id = ?', id);
    lan('Case tạm', 'UPDATE sos_cases SET tam = 1 WHERE id = ?', 'UPDATE sos_cases SET tam = 0 WHERE id = ?', id);
    lan('HV nghỉ', `UPDATE students SET status = 'inactive' WHERE id = ?`, `UPDATE students SET status = 'active' WHERE id = ?`, sid);
    for (const [loai, dt, dtId] of [['ket_thuc_case', 'sos_case', id], ['xin_xoa', 'intervention', pa]] as const) {
      const cot = `(loai, phan_loai, doi_tuong_loai, doi_tuong_id, nguoi_xin, trang_thai, tao_luc)`;
      chay(`INSERT INTO yeu_cau_duyet ${cot} VALUES (?, 'hoc-thuat', ?, ?, ?, 'cho', ?)`, loai, dt, dtId, GV.userId, new Date().toISOString());
      bang(cv(id), null, `thẻ ${loai}`); chay(`DELETE FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ?`, loai, dtId); assert(cv(id), 'hết thẻ');
    }
    for (const moc of ['den_cuoi_khoa', 'mini_test']) {   // PA bổ trợ chạy hết khoá: việc tiếp vẫn Chốt Case
      chay(`UPDATE case_interventions SET closed_reason = 'het_moc', moc_quy_che = ? WHERE id = ?`, moc, pa); bang([cv(id), tiep(id)?.[0]], [null, 'Chốt Case'], moc); chay(`UPDATE case_interventions SET closed_reason = 'done', moc_quy_che = NULL WHERE id = ?`, pa); assert(cv(id), `${moc}: trả lại`);
    }
    chay(`UPDATE case_interventions SET status = 'planned', approval_state = 'pending', completed_date = NULL WHERE id = ?`, themPa(id)); bang(cv(id), null, 'PA chờ duyệt');
  }));
  check('D62b-3d · HV đã đạt lại (MT sau, hoặc Overall): PA xong thì việc tiếp là Chốt Case; chưa đạt tiếp thì lại Thêm PA', thu(() => {
    const { id } = caseMoi(); xongPa(themPa(id), addDays(TODAY, -2)); assert(cv(id), 'tiền đề');
    const moc = (kind: string) => chay('INSERT INTO case_milestones (case_id, kind, occurred_on, created_at) VALUES (?,?,?,?)', id, kind, TODAY, new Date().toISOString());
    for (const k of ['passed', 'overall_dat']) { moc(k); bang([cv(id), tiep(id)?.[0]], [null, 'Chốt Case'], k); moc('repeat'); bang(tiep(id)?.[0], 'Thêm PA', `${k} rồi chưa đạt`); }
  }));
  check('D62b-4a · xoá PA cuối cùng: hạn Thêm PA từ hôm nay, không từ ngày mở Case; Khôi phục trả hạn cũ; Hoàn tác thêm PA không đẩy hạn', thu(() => {
    const { id } = caseMoi(20), cu = cv(id)?.due; assert(cu && cu < TODAY, `tiền đề: Case cũ quá hạn ${cu}`);
    const thua = themPa(id); cases.hoanTacThemPa(GV, thua); bang(cv(id)?.due, cu, 'Hoàn tác thêm PA');
    const pa = themPa(id), r = cases.xoaPa(HEAD, pa);
    bang([cv(id)?.due, tiep(id)], [hanTu(TODAY), ['Thêm PA', hanTu(TODAY)]], 'sau xoá');
    xoaNho(); kp.khoiPhucRac(HEAD, r.thungRacId); bang(cv(id), null, 'khôi phục: còn PA');
    bang(one('SELECT han_them_pa h FROM sos_cases WHERE id = ?', id).h, null, 'hạn đã đặt lại gỡ theo');
    const hai = themPa(id); cases.xoaPa(HEAD, hai); bang(one('SELECT han_them_pa h FROM sos_cases WHERE id = ?', id).h, null, 'còn PA khác thì không đặt hạn');
  }));
  check('D62b-4b · mở lại Case không còn PA: có việc Thêm PA, hạn từ hôm nay; Hoàn tác chốt giữ hạn cũ; Case còn PA mở lại thì không', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const xong = addDays(TODAY, -20), { id } = caseMoi(); xongPa(themPa(id), xong);
    bang(cv(id)?.due, hanTu(xong), 'tiền đề');
    const chot = () => { cases.closeCaseOutcome(HEAD, id, { outcome: 'improved', note: 'Nghe đúng 18/20 câu điền số', confirm: true }); xoaNho(); };
    chot(); bang(cv(id), null, 'đã chốt'); cases.moLaiCase(HEAD, id, { hoanTac: true }); bang(cv(id)?.due, hanTu(xong), 'Hoàn tác');
    chot(); cases.moLaiCase(HEAD, id); bang([cv(id)?.due, one('SELECT disposition d FROM sos_cases WHERE id = ?', id).d], [hanTu(TODAY), null], 'Mở lại');
  }));
  check('D62b-4c · Head duyệt kết thúc PA cuối: hạn từ ngày duyệt; đổi lớp / đổi GV đặt lại hạn Thêm PA của Case hết PA như Case chưa có PA', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const { id, sid } = caseMoi(), pa = themPa(id); cases.apDungKetThucPa(HEAD.userId, pa, 'Đủ buổi'); bang(cv(id)?.due, hanTu(TODAY), 'duyệt hôm nay');
    xongPa(pa, addDays(TODAY, -20)); xoaNho();
    bang(han.hanThemPaTuNgay(sid, TODAY).map((x: any) => [x[0], x[1], x[3][0]]), [['them_pa', id, hanTu(TODAY)]], 'đặt lại');
  }));

  // ---------------------------------------------------------------- ⑧ đổi GV rồi đổi về trong ngày
  check('D62b-8 · đổi GV rồi đổi về trong ngày: hạn Kết quả PA (kể cả chọn tay) và kỳ 4 tuần về như cũ; đã ghi hoặc dời tay ở giữa, hoặc về từ hôm sau thì tính lại; đổi sang người khác thì như thường', thu(() => {
    const A = GV.userId, B = P.w1Teacher.userId, C = HEAD.userId, luc = (giay: number) => new Date(Date.now() + giay * 1000).toISOString();
    const tay = addDays(TODAY, 5), ky4 = addDays(TODAY, -16);
    const moi = () => { const x = caseMoi(), pa = themPa(x.id); chay('UPDATE case_interventions SET started_date = ?, cycle_started_on = ?, action_due = ?, ky_4_tuan_tu = ?, performer_user_id = ? WHERE id = ?', addDays(TODAY, -30), addDays(TODAY, -30), tay, ky4, A, pa); return { ...x, pa }; };
    const doi = (id: number, cu: number, m: number, l: string) => { bang(han.giaoCaseLo([{ caseId: id, cu, moi: m }], C, l), [id], 'đổi chủ'); xoaNho(); };
    const xem = (pa: number) => { const r = one('SELECT action_due a, ky_4_tuan_tu k, performer_user_id u FROM case_interventions WHERE id = ?', pa); return [r.a, r.k, r.u]; };
    const a = moi(); doi(a.id, A, B, luc(1)); const o = xem(a.pa); assert(o[0] !== tay && o[2] === B, `tiền đề: GV mới có hạn mới ${o}`);
    doi(a.id, B, A, luc(2)); bang(xem(a.pa), [tay, ky4, A], 'đổi về');
    doi(a.id, A, B, luc(3)); doi(a.id, B, C, luc(4)); doi(a.id, C, A, luc(5)); bang(xem(a.pa), [tay, ky4, A], 'qua người thứ ba rồi về');
    const b = moi(); doi(b.id, A, B, luc(1)); chay('UPDATE case_interventions SET action_due = ? WHERE id = ?', addDays(TODAY, 9), b.pa); doi(b.id, B, A, luc(2)); assert(xem(b.pa)[0] !== tay, 'đã dời tay ở giữa');
    const c = moi(); doi(c.id, A, B, luc(1)); chay("UPDATE viec_han_lan SET ngay = ? WHERE loai LIKE 'chuyen_lop:%' AND viec_id IN (?, ?)", addDays(TODAY, -1), c.id, c.pa); doi(c.id, B, A, luc(2)); assert(xem(c.pa)[0] !== tay, 'về từ hôm sau');
    const e = moi(), qua = addDays(TODAY, -3); chay('UPDATE case_interventions SET action_due = ? WHERE id = ?', qua, e.pa); doi(e.id, A, B, luc(1)); doi(e.id, B, A, luc(2)); bang(xem(e.pa)[0], qua, 'hạn đã quá: vẫn của người cũ');
    /* Case chưa có PA: hạn Thêm PA cũng về như cũ. */
    const f = caseMoi(4), cu = cv(f.id)?.due; doi(f.id, A, B, luc(1)); doi(f.id, B, A, luc(2)); bang(cv(f.id)?.due, cu, 'Thêm PA');
  }));

  // ---------------------------------------------------------------- ⑥ khôi phục kết quả PA ngay ở Case
  check('D62b-6 · xoá kết quả PA: người xoá, GV giữ Case, Head thấy dòng Khôi phục và khôi phục được; GV khác không; khôi phục rồi, hoặc PA đã có kết quả mới, thì dòng mất', thu(() => {
    const { id, sid } = caseMoi(), pa = themPa(id), KHAC = P.w1Teacher;
    const ghi = () => { cases.updateResult(GV, pa, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' }, { boQuaKy: true }); xoaNho(); return one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', pa).id as number; };
    const xem = (p: any) => { xoaNho(); return kp.ketQuaDaXoa(p, id, sid).map((x: any) => [x.thungRacId, x.paId]); };
    const xoa = (p: any, f: number) => { const r = cases.xoaKetQuaPa(p, f); xoaNho(); return r.thungRacId as number; };
    const lan = (ten: string, ai: any) => { const f = ghi(), rac = xoa(ai, f); for (const [vai, p] of [['GV giữ Case', GV], ['Head', HEAD]] as const) bang(xem(p), [[rac, pa]], `${ten}: ${vai}`); return { f, rac }; };
    const a = lan('GV xoá', GV); bang(xem(KHAC), [], 'GV khác không thấy');
    let ma = 0; try { kp.khoiPhucRac(KHAC, a.rac); } catch (e: any) { ma = e.status; } xoaNho(); bang(ma, 403, 'GV khác không khôi phục được');
    kp.khoiPhucRac(GV, a.rac); xoaNho(); bang([xem(GV), one('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?', pa).n], [[], 1], 'khôi phục');
    chay('DELETE FROM case_followups WHERE id = ?', a.f); chay('UPDATE case_interventions SET cycle_no = 1, action_due = ? WHERE id = ?', TODAY, pa);
    /* Người xoá không còn giữ Case mà vẫn xem được Case: khôi phục được mục mình xoá. */
    const b = lan('GV xoá rồi Case sang GV khác', GV); chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', KHAC.userId, id); chay('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?', KHAC.userId, pa);
    bang(xem(GV), [[b.rac, pa]], 'người xoá'); bang(xem(KHAC), [[b.rac, pa]], 'GV giữ Case mới');
    chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', GV.userId, id); chay('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?', GV.userId, pa);
    ghi(); bang([xem(GV), xem(HEAD)], [[], []], 'PA đã có kết quả mới');
  }));

  // ---------------------------------------------------------------- ② thẻ "Bỏ n phần"
  const cb: any = await import('../yThuc/chonBuocSos.ts'), ph: any = await import('../yThuc/phoiHop.ts'), yc: any = await import('../duyet/yeuCau.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), attempts: any = await import('../fasttrack/attempts.ts'), skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const { emailThu } = await import('../seed/emailThu.ts'), { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { chayTrongRequest, datNguoiLam }: any = await import('../platform/nguCanhRequest.ts'), { chayHenNgay, tx }: any = await import('../db.ts');
  const db5: any = await import('../yThuc/doiBuocSos.ts'), { docBuocDoi }: any = await import('../yThuc/tuyen.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[], GVCN = P.coreTeacher, KY = week.ensurePeriod('2026-11-02').id as number;
  const hv2 = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: 'Dot Sau Hai B HV', target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: 'dot62b' }).studentIds[0] as number;
  const MT = all("SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no", hv2).at(-1).id as number, luot = () => one('SELECT * FROM assessment_attempts WHERE id = ?', MT);
  chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?', luot().cycle_id);
  const HET = new Error('cuộn lại');
  const thu2 = (fn: () => void) => () => { ph.TU_CHON.bat = false; xoaNho(); try { tx(() => { fn(); throw HET; }); } catch (e) { if (e !== HET) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); } };
  const goi = <T,>(p: any, fn: () => T): T => { xoaNho(); try { return chayTrongRequest('POST', () => { datNguoiLam(p.userId); const ra = fn(); chayHenNgay(); return ra; }); } finally { xoaNho(); } };
  /** HV SOS 3 ở MT, GVCN mở tuyến và xin bỏ hai bước, một kỹ năng → thẻ ba phần. */
  const theBa = () => {
    skillSchedule.ensureSkillRows(MT);
    chay("UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?", KY, MT);
    chay("UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?", KY, 6.5 + d.expectationDelta(luot().attempt_no, attempts.routeCuaLuot(luot())), MT);
    for (const s of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) {
      attempts.saveScore(HEAD, MT, s, { ...(s === 'listening' || s === 'reading' ? { band: 1 } : { criteria: tieuChiThu(1) }), nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, nhomNguyenNhan: d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code) }, '2026-11-04'); xoaNho();
    }
    const chon = one("SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'", MT).id as number, x = cb.xemChon(GVCN, chon), kn = x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId), bo = x.buoc.slice(0, 2).map((b: any) => b.kind), cs = x.kyNang.find((k: any) => k.coO).caseId as number;
    goi(GVCN, () => cb.moTuyen(GVCN, chon, { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: bo.map((kind: string) => ({ kind, lyDo: 'PH đã gặp hôm qua' })), kyNang: kn, boKyNang: [{ caseId: cs, lyDo: 'HV đang học thêm' }] }));
    const y = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND hoc_vien_id = ? AND trang_thai = 'cho'", hv2).id as number, [b1, b2] = bo.map((k: string) => one('SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', MT, k).id as number);
    return { y, chon, b1, b2, cs };
  };
  const tt = (x: ReturnType<typeof theBa>) => [x.b1, x.b2].map((id) => { const r = one('SELECT status s, remove_reason_code m FROM sos_coordination_actions WHERE id = ?', id); return r.s === 'pending' ? 'chạy' : r.m === d.LY_DO_CHO_DUYET_BO ? 'chờ' : 'bỏ'; })
    .concat((() => { const r = one('SELECT chon_sos c, status s FROM sos_cases WHERE id = ?', x.cs); return r.c === 'xin_bo' ? 'chờ' : r.c === 'bo' && r.s === 'done' ? 'bỏ' : 'chạy'; })());
  const { soCauSql }: any = await import('../platform/nguCanhRequest.ts'), { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const the = (id: number) => one('SELECT * FROM yeu_cau_duyet WHERE id = ?', id), dongChon = (x: any) => one('SELECT status s FROM sos_coordination_actions WHERE id = ?', x.chon).s;
  const phan = (p: any, id: number, ma: string, dongY: boolean, lyDo?: string) => goi(p, () => yc.quyetPhan(p, id, { phan: ma, dongY, lyDo }));
  const loi = (fn: () => unknown) => { try { fn(); return 0; } catch (e: any) { return e.status; } finally { xoaNho(); } };
  const tin = (id: number) => all('SELECT title, body FROM notifications WHERE dedup_key = ? AND user_id = ?', `duyet_ket_qua:${id}`, GVCN.userId);
  const BANG_BO = new Set(['audit_logs', 'ghi_dao', 'sqlite_sequence', 'moc_he_thong', 'demo_config']);
  const anh = () => new Map(all("SELECT name FROM sqlite_master WHERE type = 'table'").filter((x) => !BANG_BO.has(x.name)).map((x) => [x.name, all(`SELECT * FROM ${x.name}`).map((r) => JSON.stringify({ ...r, updated_at: 0, loi_tu_duyet: 0, du_lieu: x.name === 'yeu_cau_duyet' ? JSON.stringify({ ...JSON.parse(r.du_lieu ?? '{}'), daQuyet: undefined }) : r.du_lieu })).sort().join('\n')]));
  const giong = (a: Map<string, string>, b: Map<string, string>, ten: string) => bang([...a].filter(([k, v]) => b.get(k) !== v).map(([k]) => k), [], ten);

  check('D62b-2a · thẻ ba phần: đồng ý, từ chối từng phần có hiệu lực ngay, phần khác vẫn chờ; hết phần thì thẻ đóng, người gửi một tin gộp', thu2(() => {
    const x = theBa(), y = x.y;
    bang([tt(x), dongChon(x)], [['chờ', 'chờ', 'chờ'], 'pending'], 'lúc gửi');
    bang(phan(HEAD, y, `b${x.b1}`, true).con, 2, 'còn hai phần'); bang([tt(x), the(y).trang_thai, dongChon(x), tin(y).length], [['bỏ', 'chờ', 'chờ'], 'cho', 'pending', 0], 'đồng ý phần 1');
    bang(loi(() => phan(HEAD, y, `b${x.b1}`, true)), 409, 'quyết lại phần đã quyết'); bang(loi(() => phan(HEAD, y, `k${x.cs}`, false)), 400, 'từ chối phải có lý do');
    bang(loi(() => phan(GVCN, y, `b${x.b2}`, true)), 403, 'người gửi không tự quyết'); bang(tt(x), ['bỏ', 'chờ', 'chờ'], 'không đổi');
    phan(HEAD, y, `k${x.cs}`, false, 'Vẫn cần kèm kỹ năng này'); bang([tt(x), the(y).trang_thai], [['bỏ', 'chờ', 'chạy'], 'cho'], 'từ chối phần 3');
    const dto = goi(HEAD, () => yc.theCuaDoiTuong(the(y).doi_tuong_loai, [the(y).doi_tuong_id]))[0]; bang([dto.duLieu.phan.map((p: any) => p.kq), dto.truong.lyDo.length], [['dong_y', null, 'tu_choi'], 1], 'thẻ cho giao diện');
    phan(HEAD, y, `b${x.b2}`, false, 'Vẫn cần gặp PH'); bang([tt(x), the(y).trang_thai, dongChon(x)], [['bỏ', 'chạy', 'chạy'], 'duyet', 'done'], 'hết phần');
    const ds = tin(y); bang(ds.length, 1, 'một tin'); assert(/Đã duyệt một phần/.test(ds[0].title) && /Đồng ý: /.test(ds[0].body) && /Vẫn cần kèm kỹ năng này/.test(ds[0].body) && /Vẫn cần gặp PH/.test(ds[0].body), `tin: ${JSON.stringify(ds)}`);
  }));
  check('D62b-2b · Hoàn tác từng phần: cả DB về như trước phần đó, thứ tự nào cũng được; có người làm rồi thì chặn; thẻ đóng thì Huỷ quyết định trả đúng phần cuối', thu2(() => {
    const x = theBa(), y = x.y, goc = anh();
    for (const [ma, dy] of [[`b${x.b1}`, true], [`b${x.b1}`, false], [`k${x.cs}`, true], [`k${x.cs}`, false]] as const) { phan(HEAD, y, ma, dy, 'Vẫn cần làm bước này'); goi(HEAD, () => yc.hoanTacPhan(HEAD, y, ma)); giong(goc, anh(), `${ma[0]} ${dy ? 'đồng ý' : 'từ chối'}`); }
    phan(HEAD, y, `b${x.b1}`, false, 'Vẫn cần gặp PH'); phan(HEAD, y, `k${x.cs}`, true); goi(HEAD, () => yc.hoanTacPhan(HEAD, y, `b${x.b1}`)); bang(tt(x), ['chờ', 'chờ', 'bỏ'], 'hoàn tác phần quyết trước');
    goi(HEAD, () => yc.hoanTacPhan(HEAD, y, `k${x.cs}`)); giong(goc, anh(), 'hai phần');
    bang(loi(() => goi(HEAD, () => yc.hoanTacPhan(HEAD, y, `k${x.cs}`))), 409, 'hoàn tác lần hai'); bang(loi(() => goi(GVCN, () => yc.hoanTacPhan(GVCN, y, `k${x.cs}`))), 403, 'GVCN');
    phan(HEAD, y, `b${x.b1}`, false, 'Vẫn cần gặp PH'); chay("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('phoi_hop', ?, ?, 'Đã gọi PH', ?)", x.b1, GVCN.userId, new Date(Date.now() + 1000).toISOString());
    bang(loi(() => goi(HEAD, () => yc.hoanTacPhan(HEAD, y, `b${x.b1}`))), 409, 'có người làm');
    phan(HEAD, y, `k${x.cs}`, true); phan(HEAD, y, `b${x.b2}`, true); bang([tt(x), the(y).trang_thai], [['chạy', 'bỏ', 'bỏ'], 'duyet'], 'đóng');
    goi(HEAD, () => yc.huyQuyetDinh(HEAD, y)); bang([tt(x), the(y).trang_thai, dongChon(x)], [['chạy', 'chờ', 'bỏ'], 'cho', 'pending'], 'Huỷ quyết định');
  }));
  check('D62b-2d · trần câu SQL của Đồng ý / Từ chối một phần và Hoàn tác phần đó', thu2(() => {
    const x = theBa(), dem = (fn: () => void) => { const a = soCauSql(); fn(); return soCauSql() - a; }, ma = `b${x.b1}`, do_: number[] = [];
    for (const dy of [true, false]) do_.push(dem(() => phan(HEAD, x.y, ma, dy, 'Vẫn cần gặp PH')), dem(() => goi(HEAD, () => yc.hoanTacPhan(HEAD, x.y, ma))));
    console.log(`    (đo: đồng ý ${do_[0]} · hoàn tác ${do_[1]} · từ chối ${do_[2]} · hoàn tác ${do_[3]} câu)`);
    assert(Math.max(do_[0], do_[2]) <= TRAN_GHI_LO.quyetPhan && Math.max(do_[1], do_[3]) <= TRAN_GHI_LO.hoanTacPhan, do_.join(' · '));
  }));
  check('D62b-2c · còn lại: Đồng ý cả n, quá hạn (N334), GVCN Rút chỉ đụng phần còn chờ; tin quá hạn kể đủ phần', thu2(() => {
    const mot = (fn: (x: ReturnType<typeof theBa>) => void) => { try { tx(() => { const x = theBa(); phan(HEAD, x.y, `b${x.b1}`, false, 'Vẫn cần gặp PH'); fn(x); throw HET; }); } catch (e) { if (e !== HET) throw e; } xoaNho(); };
    mot((x) => { goi(HEAD, () => yc.duyetYeuCau(HEAD, x.y)); bang([tt(x), the(x.y).trang_thai], [['chạy', 'bỏ', 'bỏ'], 'duyet'], 'Đồng ý cả hai'); });
    mot((x) => { goi(HEAD, () => yc.tuChoiYeuCau(HEAD, x.y, 'Làm đủ các bước')); bang([tt(x), the(x.y).trang_thai], [['chạy', 'chạy', 'chạy'], 'tu_choi'], 'Từ chối cả hai'); });
    mot((x) => { goi(GVCN, () => yc.rutYeuCau(GVCN, x.y)); bang([tt(x), the(x.y).trang_thai], [['chạy', 'chạy', 'chạy'], 'tu_dong'], 'Rút'); });
    mot((x) => { chay("INSERT INTO demo_config (key, value, updated_at) VALUES (?, '2026-01-01', 'x') ON CONFLICT(key) DO UPDATE SET value = excluded.value", 'tu_duyet_tu'); chay('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?', addDays(TODAY, -1), x.y);
      goi(HEAD, () => yc.quetYeuCau(TODAY)); bang([tt(x), the(x.y).trang_thai, the(x.y).nguoi_duyet], [['chạy', 'bỏ', 'bỏ'], 'duyet', null], 'quá hạn'); assert(/Vẫn cần gặp PH/.test(tin(x.y)[0]?.body ?? ''), `tin quá hạn: ${JSON.stringify(tin(x.y))}`); });
  }));

  // ---------------------------------------------------------------- Sửa sau rà
  const { PERMISSIONS }: any = d, { can }: any = await import('../permissions.ts'), vx: any = await import('../phanTich/viecDaXong.ts'), so: any = await import('../phanTich/soNghiaVu.ts'), students: any = await import('../students/students.ts');
  check('D62b-9 · Hoàn tác "Từ chối" phần kỹ năng: GV chỉ giữ đúng Case đó hết tin Case vừa mở', thu2(() => {
    const x = theBa(), KHAC = P.w1Teacher.userId, tinCase = () => all("SELECT hv FROM notifications WHERE user_id = ? AND dedup_key LIKE 'case-mt:%'", KHAC).filter((r) => JSON.parse(r.hv).includes(hv2)).length;
    chay('UPDATE sos_cases SET owner_user_id = CASE WHEN id = ? THEN ? ELSE ? END WHERE student_id = ?', x.cs, KHAC, GVCN.userId, hv2); chay("DELETE FROM notifications WHERE user_id = ? AND dedup_key LIKE 'case-mt:%'", KHAC); const truoc = tinCase();
    phan(HEAD, x.y, `k${x.cs}`, false, 'Vẫn cần kèm kỹ năng này'); bang(tinCase(), truoc + 1, 'từ chối thì GV nhận tin');
    goi(HEAD, () => yc.hoanTacPhan(HEAD, x.y, `k${x.cs}`)); bang([tt(x), tinCase()], [['chờ', 'chờ', 'chờ'], truoc], 'hoàn tác');
  }));
  check('D62b-10 · GVCN Khôi phục phần Head đã đồng ý bỏ khi thẻ còn chờ: thẻ, tin gộp thôi ghi phần đó; API trả trạng thái như thẻ lưu', thu2(() => {
    const mot = (fn: (x: ReturnType<typeof theBa>) => void) => { try { tx(() => { fn(theBa()); throw HET; }); } catch (e) { if (e !== HET) throw e; } xoaNho(); };
    const ten = (id: number) => (JSON.parse(the(id).du_lieu).daQuyet ?? []).map((q: any) => q.ma);
    mot((x) => {
      phan(HEAD, x.y, `b${x.b1}`, true); phan(HEAD, x.y, `k${x.cs}`, true); bang(ten(x.y), [`b${x.b1}`, `k${x.cs}`], 'tiền đề');
      goi(GVCN, () => cb.moLaiBuoc(GVCN, x.b1)); bang([tt(x), ten(x.y), the(x.y).trang_thai], [['chạy', 'chờ', 'bỏ'], [`k${x.cs}`], 'cho'], 'khôi phục bước');
      goi(GVCN, () => cb.moLaiKyNang(GVCN, x.chon, x.cs)); bang([tt(x), ten(x.y)], [['chạy', 'chờ', 'chạy'], []], 'khôi phục kỹ năng');
      bang(phan(HEAD, x.y, `b${x.b2}`, false, 'Vẫn cần gặp PH').trangThai, 'tu_choi', 'API'); bang(the(x.y).trang_thai, 'tu_choi', 'thẻ');
      assert(!/Đồng ý/.test(tin(x.y)[0]?.body ?? ''), `tin: ${JSON.stringify(tin(x.y))}`);
    });
    mot((x) => { phan(HEAD, x.y, `b${x.b1}`, true); phan(HEAD, x.y, `k${x.cs}`, true); const r = phan(HEAD, x.y, `b${x.b2}`, false, 'Vẫn cần gặp PH'); bang([r.trangThai, r.con], [the(x.y).trang_thai, 0], 'phần cuối bị từ chối'); bang(r.trangThai, 'duyet', 'đã duyệt một phần'); });
    mot((x) => { phan(HEAD, x.y, `b${x.b1}`, true); bang(goi(HEAD, () => yc.tuChoiYeuCau(HEAD, x.y, 'Làm đủ các bước')).trangThai, the(x.y).trang_thai, 'Từ chối cả phần còn lại'); });
  }));
  check('D62b-18 · Đổi bước lấy lại một lần cả phần Head đã đồng ý bỏ và phần còn chờ: thẻ thôi ghi các phần đó; lấy lại hết thì thẻ đóng, không kể phần nào; Hoàn tác trả đúng', thu2(() => {
    const mot = (fn: (x: ReturnType<typeof theBa>) => void) => { try { tx(() => { const x = theBa(); phan(HEAD, x.y, `b${x.b1}`, true); fn(x); throw HET; }); } catch (e) { if (e !== HET) throw e; } xoaNho(); };
    const lai = (x: any, buoc: number[]) => goi(GVCN, () => db5.doiBuoc(GVCN, MT, { thay: docBuocDoi(GVCN, MT).map((b: any) => ({ id: b.id, trangThai: b.trangThai })), bo: [], lai: [...buoc.map((id) => ({ id })), { caseId: x.cs }] }));
    const nay = (x: any) => [tt(x), the(x.y).trang_thai, (JSON.parse(the(x.y).du_lieu).daQuyet ?? []).map((q: any) => q.ma)];
    mot((x) => {
      const truoc = nay(x); bang(truoc, [['bỏ', 'chờ', 'chờ'], 'cho', [`b${x.b1}`]], 'tiền đề');
      lai(x, [x.b1]); bang(nay(x), [['chạy', 'chờ', 'chạy'], 'cho', []], 'còn một phần chờ');
      goi(GVCN, () => db5.hoanTacDoiBuoc(GVCN, MT)); bang(nay(x), truoc, 'Hoàn tác');
    });
    mot((x) => { lai(x, [x.b2, x.b1]); bang(nay(x), [['chạy', 'chạy', 'chạy'], 'tu_dong', []], 'lấy lại hết'); assert(!/Đồng ý/.test(JSON.stringify([the(x.y).ly_do_tu_choi, tin(x.y)])), 'kể phần đã lấy lại'); });
  }));

  check('D62b-11 · GV tự thêm PA rồi tự xoá: hạn Thêm PA về đúng hạn trước đó; người có quyền duyệt Case xoá, hoặc Head duyệt thẻ xin xoá, thì đếm từ hôm nay', thu2(() => {
    datMoc(''); ch.xoaNhoHan();
    const { id } = caseMoi(20), cu = cv(id)?.due; assert(cu < TODAY, 'tiền đề');
    assert(!can(GV, PERMISSIONS.CASE_APPROVE, { classId: LOP }), 'GV không có quyền duyệt'); cases.xoaPa(GV, themPa(id)); bang([cv(id)?.due, one('SELECT han_them_pa h FROM sos_cases WHERE id = ?', id).h], [cu, null], 'Case chưa từng có PA');
    xongPa(themPa(id), addDays(TODAY, -9)); cases.xoaPa(GV, themPa(id)); bang(cv(id)?.due, hanTu(addDays(TODAY, -9)), 'Case đã hết PA');
    const pa = themPa(id); chay('UPDATE case_interventions SET preset = 1, confirmed_at = created_at WHERE id = ?', pa); const x = cases.xoaPa(GV, pa); xoaNho(); assert(x.yeuCauId, 'PA quy chế phải xin xoá');
    goi(HEAD, () => yc.duyetYeuCau(HEAD, x.yeuCauId)); bang(cv(id)?.due, hanTu(TODAY), 'Head duyệt xoá');
    cases.xoaPa(GV, themPa(id)); bang(cv(id)?.due, hanTu(TODAY), 'GV xoá sau đó: giữ hạn Head đã đặt');
  }));
  check('D62b-12 · đổi GV: Case hết PA trước mốc là việc của GV cũ, chưa Thêm PA thì chưa sang; hết PA từ mốc trở đi là việc người nhận', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const { id } = caseMoi(), pa = themPa(id), sang = (moc: string) => { xoaNho(); return han.kyCuoiXong([{ caseId: id, moc }]).has(id); };
    chay('DELETE FROM case_followups WHERE intervention_id = ?', pa); xongPa(pa, addDays(TODAY, -2));
    bang([sang(TODAY), sang(addDays(TODAY, -1)), sang(addDays(TODAY, -2)), sang(addDays(TODAY, -5))], [false, false, true, true], 'mốc sau, đúng, trước ngày hết PA');
    chay('UPDATE sos_cases SET disposition = ? WHERE id = ?', 'monitor', id); bang(sang(TODAY), true, 'đã chọn theo dõi');
  }));
  const luiPa = (pa: number, n: number) => chay('UPDATE case_interventions SET created_at = ? WHERE id = ?', `${addDays(TODAY, -n)}T03:00:00.000Z`, pa);
  const themNay = (id: number) => { const pa = themPa(id); luiPa(pa, 0); return pa; };   // giờ máy đi trước ngày demo
  const xongCua = (id: number, p = GV) => { xoaNho(); return (vx.viecXongCua(p, { tu: '2025-01-01', den: TODAY }) as any[]).filter((v) => v.group === 'no_plan' && v.caseId === id).map((v) => [v.key.replace(`support:${id}`, 'x'), v.xong, v.due]).sort(); };
  const soCua = (id: number) => { xoaNho(); return (so.tinhViecChiNhanh(MB) as any[]).filter((v) => v.khoa.startsWith(`viec:support:${id}`)).map((v) => [v.khoa.replace(`viec:support:${id}`, 'x'), v.han, v.xongLuc?.slice(0, 10) ?? null]).sort(); };
  check('D62b-13 · mỗi lần Case hết PA rồi có PA mới là một việc đã xong, khoá và hạn riêng; Đã xong = sổ nghĩa vụ; việc đang mở mang khoá lần kế', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const { id } = caseMoi(40), h1 = d.hanThemPa(one('SELECT * FROM sos_cases WHERE id = ?', id)), n = (k: number) => addDays(TODAY, -k), a = themPa(id); luiPa(a, 39); bang(xongCua(id), [['x', n(39), h1]], 'lần đầu');
    xongPa(a, n(20)); bang(soCua(id), [['x', h1, n(39)], ['x:2', hanTu(n(20)), null]], 'sổ: lần đầu xong, lần hai còn mở');
    const b = themPa(id); luiPa(b, 18); const l2 = ['x:2', n(18), hanTu(n(20))]; bang(xongCua(id), [['x', n(39), h1], l2], 'lần hai');
    const c = themPa(id); luiPa(c, 10); bang(xongCua(id).length, 2, 'thêm PA khi còn PA chạy: không phải việc mới');
    xongPa(b, n(6)); xongPa(c, n(5)); themNay(id); bang(xongCua(id), [['x', n(39), h1], l2, ['x:3', TODAY, hanTu(n(5))]], 'lần ba'); bang(soCua(id).map((v: any) => [v[0], v[2], v[1]]), xongCua(id), 'sổ = Đã xong');
    /* Head xoá PA, mở lại Case đặt hạn mới: hạn các lần trước giữ nguyên. */
    const cuoi = one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', id).id; cases.xoaPa(HEAD, cuoi); bang(xongCua(id), [['x', n(39), h1], l2], 'Head xoá PA cuối'); bang(soCua(id).at(-1), ['x:3', hanTu(TODAY), null], 'việc mở');
    themNay(id); bang(xongCua(id).at(-1), ['x:3', TODAY, hanTu(TODAY)], 'hạn của lần này theo hạn Head đặt');
    /* Người lúc xong giữ dòng dù Case đã sang GV khác. */
    vx.chotTruocDoiNguoi({ caseIds: [id] }); chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', P.w1Teacher.userId, id); assert(xongCua(id).some((v: any) => v[0] === 'x:3'), 'GV cũ còn thấy việc mình xong');
  }));
  check('D62b-14 · lần Thêm PA: Case có PA quy chế tính từ lần hết PA; thay PA trong một lần ghi, PA máy tạo, trước ngày lên bản, bổ trợ chạy hết khoá thì không tính', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const n = (k: number) => addDays(TODAY, -k), lan = (fn: (id: number, a: number) => void, ten: string, mong: unknown) => { const { id } = caseMoi(40), a = themPa(id); luiPa(a, 39); fn(id, a); bang(xongCua(id).slice(-1), mong, ten); bang(xongCua(id).length, soCua(id).filter((v: any) => v[2]).length, `${ten}: sổ`); };
    const dau = (id: number) => [['x', n(39), d.hanThemPa(one('SELECT * FROM sos_cases WHERE id = ?', id))]];
    lan((id, a) => { chay('UPDATE case_interventions SET preset = 1, confirmed_at = created_at WHERE id = ?', a); bang(xongCua(id), [], 'chỉ có PA quy chế'); xongPa(a, n(3)); themNay(id); }, 'Case có PA quy chế', [['x', TODAY, hanTu(n(3))]]);
    const { id } = caseMoi(40), a = themPa(id); luiPa(a, 39);
    cases.updateResult(GV, a, { decision: 'replace', decisionNote: 'Tự học chưa đủ', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', newPlan: { kind: 'self_study', description: 'Nghe chép 20 phút' } }, { boQuaKy: true }); luiPa(one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', id).id, 0);
    bang([one('SELECT status s FROM case_interventions WHERE id = ?', a).s, xongCua(id)], ['completed', dau(id)], 'thay PA trong một lần ghi');
    const m = caseMoi(40), ma = themPa(m.id); luiPa(ma, 39); xongPa(ma, n(4)); chay('UPDATE case_interventions SET preset = 1 WHERE id = ?', themNay(m.id)); bang(xongCua(m.id).length, 0, 'PA máy tạo');
    const k = caseMoi(40), ka = themPa(k.id); luiPa(ka, 39); xongPa(ka, n(4)); chay("UPDATE case_interventions SET closed_reason = 'het_moc', moc_quy_che = 'den_cuoi_khoa' WHERE id = ?", ka); themNay(k.id); bang(xongCua(k.id), dau(k.id), 'bổ trợ chạy hết khoá');
    const t = caseMoi(40), ta = themPa(t.id); luiPa(ta, 39); xongPa(ta, n(20)); luiPa(themPa(t.id), 12); datMoc(n(10)); ch.xoaNhoHan(); bang(xongCua(t.id), dau(t.id), 'trước ngày lên bản');
    chay("UPDATE case_interventions SET status = 'completed', completed_date = ? WHERE case_id = ?", n(11), t.id); themNay(t.id); bang(xongCua(t.id).at(-1), ['x:2', TODAY, hanTu(n(10))], 'hết PA trước ngày lên bản, thêm sau');
  }));

  check('D62b-16 · Case giữ ở GV cũ, Head xoá PA cuối: hết PA từ ngày xoá, từ mốc trở đi là việc người nhận nên thôi giữ; GV cũ tự xoá, hoặc xoá trước mốc thì vẫn giữ', thu2(() => {
    datMoc(''); ch.xoaNhoHan();
    const n = (k: number) => addDays(TODAY, -k), giu = (id: number) => !!one("SELECT 1 FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?", id), quet = () => goi(HEAD, () => han.banGiaoCaseCho());   // lượt quét khi đọc, chạy ngay sau lần ghi
    const dung = (truoc: boolean) => {
      const { id } = caseMoi(40); if (truoc) xongPa(themPa(id), n(20));
      const pa = themPa(id); chay('UPDATE case_interventions SET started_date = ?, action_due = ? WHERE id = ?', n(15), n(5), pa);
      goi(HEAD, () => han.giuVaTha([{ caseId: id, nguoiCu: GV.userId, moc: n(3) }], null)); assert(giu(id), 'tiền đề: giữ ở GV cũ'); return { id, pa };
    };
    for (const truoc of [true, false]) {
      const { id, pa } = dung(truoc); goi(HEAD, () => cases.xoaPa(HEAD, pa)); quet(); bang(giu(id), false, `Head xoá, ${truoc ? 'đã có PA xong trước mốc' : 'chỉ một PA'}`);
    }
    const g = dung(true); goi(GV, () => cases.xoaPa(GV, g.pa)); quet(); bang(giu(g.id), true, 'GV cũ tự xoá');
    const x = dung(true); goi(HEAD, () => cases.xoaPa(HEAD, x.pa));
    chay("UPDATE viec_han_lan SET luc = ? WHERE loai = 'dat_lai:han_them_pa' AND viec_id = ?", `${n(6)}T03:00:00.000Z`, x.id);
    bang(han.kyCuoiXong([{ caseId: x.id, moc: n(3) }]).has(x.id), false, 'Head xoá trước mốc: việc của GV cũ');
  }));
  check('D62b-17 · link Thêm PA khi lần một đã xong, lần hai đang mở: Head, GV mở ra việc đang làm; không còn việc mở thì ra dòng đã xong', thu(() => {
    datMoc(''); ch.xoaNhoHan();
    const mo = (p: any, id: number) => { xoaNho(); const r = moViec.moViecTheoKhoa(p, `support:${id}`); return [r.xong ?? null, r.due, r.ownerId]; };
    const { id } = caseMoi(40), a = themPa(id), h1 = d.hanThemPa(one('SELECT * FROM sos_cases WHERE id = ?', id)); luiPa(a, 5); vx.chotTruocDoiNguoi({ caseIds: [id] });   // sổ người làm: Head thấy dòng đã xong của GV
    for (const p of [HEAD, GV]) bang(mo(p, id), [addDays(TODAY, -5), h1, GV.userId], 'còn PA chạy: dòng đã xong');
    xongPa(a, addDays(TODAY, -2));
    for (const p of [HEAD, GV]) bang(mo(p, id), [null, hanTu(addDays(TODAY, -2)), GV.userId], 'hết PA: việc đang mở');
  }));

  check('D62b-15 · Tạm dừng HV rồi Hoàn tác: thẻ "Bỏ n phần" đã quyết một phần, Case đang hết PA về y như cũ; Case khôi phục từ Thùng rác giữ hạn cũ', thu2(() => {
    datMoc(''); ch.xoaNhoHan();
    const x = theBa(), dao = (ten: string, sid: number, xem: () => unknown, giua: () => void) => {
      const truoc = xem(); goi(HEAD, () => students.setStudentStatus(HEAD, sid, 'inactive', TODAY, 'thử')); giua(); goi(HEAD, () => students.hoanTacTamDung(HEAD, sid)); goi(HEAD, () => yc.quetYeuCau(TODAY)); bang(xem(), truoc, ten);
    };
    phan(HEAD, x.y, `b${x.b1}`, true); phan(HEAD, x.y, `k${x.cs}`, false, 'Vẫn cần kèm kỹ năng này');
    dao('thẻ đã quyết hai phần', hv2, () => [tt(x), the(x.y).trang_thai, dongChon(x), JSON.parse(the(x.y).du_lieu)], () => bang(the(x.y).trang_thai, 'tu_dong', 'nghỉ: thẻ tự đóng'));
    phan(HEAD, x.y, `b${x.b2}`, false, 'Vẫn cần gặp PH'); bang([tt(x), the(x.y).trang_thai], [['bỏ', 'chạy', 'chạy'], 'duyet'], 'quyết tiếp phần còn lại');
    const { id, sid } = caseMoi(), h = hanTu(addDays(TODAY, -4)); xongPa(themPa(id), addDays(TODAY, -4)); const xem = () => { const v = cv(id); return [v?.due, v?.statusLabel, tiep(id), one('SELECT han_them_pa h FROM sos_cases WHERE id = ?', id).h]; };
    bang(xem(), [h, 'Hết PA', ['Thêm PA', h], null], 'tiền đề'); dao('Case hết PA', sid, xem, () => bang(cv(id), null, 'nghỉ thì không có việc'));
    const r = cases.xoaCase(HEAD, id); xoaNho(); bang(cv(id), null, 'Case đã xoá'); goi(HEAD, () => kp.khoiPhucRac(HEAD, r.thungRacId)); bang(xem(), [h, 'Hết PA', ['Thêm PA', h], null], 'khôi phục từ Thùng rác');
  }));

  // ---------------------------------------------------------------- ⑤ HV vắng MT: không chọn sẵn Chốt Case
  check('D62b-5 · Kết quả cuối khi HV vắng MT kế: không chọn sẵn, thiếu Quyết định thì chưa lưu được; có điểm MT kế thì chọn sẵn như cũ', thu(() => {
    const chon = (x: any) => d.luaChonHien({ chon: '', coCuoi: true, lanCuoi: true, tuNhap: false, ...x });
    bang([chon({}), chon({ vangMt: true }), chon({ vangMt: true, chon: 'ket_thuc_case' }), chon({ vangMt: true, coCuoi: false })], ['ket_thuc_case', '', 'ket_thuc_case', null], 'form');
    const loi = d.loiChonKetQua({ luaChon: '', outcome: 'improved', nhanXet: null, noiDungPa: '', huong: '', lyDo: '', muc: '', moTa: '', paMoi: { kind: '' } });
    bang(loi.map((x: any) => x.khoa), ['quyet-dinh'], 'ô thiếu');
    const { id, sid } = caseMoi(), cy = one('SELECT id FROM learning_cycles WHERE student_id = ?', sid).id, now = new Date().toISOString();
    const luot = (no: number) => Number(conn.prepare(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, kind, attempt_no, status, created_at) VALUES (?,?,?,'mock',?,'planned',?)`).run(sid, cy, LOP, no, now).lastInsertRowid);
    const a = luot(1), b = luot(2), kn = (l: number, k: string, x: string) => chay(`INSERT INTO attempt_skills (attempt_id, skill, required, ${x.split('=')[0]}, created_at, updated_at) VALUES (?,?,1,${x.split('=')[1]},?,?)`, l, k, now, now);
    chay('UPDATE sos_cases SET attempt_id = ? WHERE id = ?', a, id);
    const vang = () => { xoaNho(); return cases.caseDetail(GV, id).vangMt; };
    bang(vang(), false, 'chưa vắng'); kn(b, 'reading', 'absence_move_count=1'); bang(vang(), false, 'vắng môn khác');
    kn(b, 'listening', 'absence_move_count=1'); bang(vang(), true, 'vắng, đã dời');
    chay(`UPDATE attempt_skills SET absence_move_count = 0, sit_status = 'cancelled' WHERE attempt_id = ? AND skill = 'listening'`, b); bang(vang(), true, 'huỷ vì không thi');
    chay('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,6,?)', b, 'listening', now); bang(vang(), false, 'đã thi bù');
  }));
}
