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
    lan('HV nghỉ', `UPDATE students SET status = 'paused' WHERE id = ?`, `UPDATE students SET status = 'active' WHERE id = ?`, sid);
    for (const [loai, dt, dtId] of [['ket_thuc_case', 'sos_case', id], ['xin_xoa', 'intervention', pa]] as const) {
      const cot = `(loai, phan_loai, doi_tuong_loai, doi_tuong_id, nguoi_xin, trang_thai, tao_luc)`;
      chay(`INSERT INTO yeu_cau_duyet ${cot} VALUES (?, 'hoc-thuat', ?, ?, ?, 'cho', ?)`, loai, dt, dtId, GV.userId, new Date().toISOString());
      bang(cv(id), null, `thẻ ${loai}`); chay(`DELETE FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ?`, loai, dtId); assert(cv(id), 'hết thẻ');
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
