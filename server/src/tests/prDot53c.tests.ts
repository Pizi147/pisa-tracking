/**
 * PHÉP KIỂM ĐỢT 53c (`docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, việc 10 đến 12 và các ý "PTA thêm"). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot53cTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 53c · Trả lại, cột Lớp thường, các ý treo, Báo cáo tháng theo môn');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  const d: any = await import('../../../shared/domain/index.ts');

  // ---------------------------------------------------------------- Việc 10 · Trả lại của lộ trình cũ
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  /** Lộ trình đang học của HV thành lộ trình cũ: kết thúc, mở lộ trình mới tách chuỗi (Reset bậc). */
  const sangLoTrinhMoi = (sid: number) => {
    const c = one(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
    chay(`UPDATE learning_cycles SET status = 'abandoned' WHERE id = ?`, c.id);
    const { id: _, ...con } = { ...c, seq: c.seq + 1 }, cot = Object.keys(con);
    them(`INSERT INTO learning_cycles (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`, ...Object.values(con)); xoaNho();
  };
  /** Việc Trao đổi với PH còn mở của một HV đang học: từ lần xử lý (`measure_id`) hoặc nhắc nhở (`nhac_nho_id`). */
  const viecVp = (nhac: boolean) => {
    const v = one(`SELECT b.id, b.student_id AS sid, m.cycle_id AS cy, s.consultant_user_id AS tvv FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.measure_id JOIN students s ON s.id = b.student_id
      JOIN learning_cycles c ON c.id = m.cycle_id AND c.status = 'active' WHERE b.trang_thai = 'mo' AND b.tra_lai_id IS NULL AND m.status = 'done' AND s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY b.id LIMIT 1`);
    assert(v, 'dữ liệu mẫu không có việc Trao đổi với PH từ lần xử lý');
    if (nhac) {
      const vp = one('SELECT id FROM violations WHERE student_id = ? AND cycle_id = ? ORDER BY id LIMIT 1', v.sid, v.cy).id;
      chay('UPDATE viec_bao_ph SET measure_id = NULL, nhac_nho_id = ? WHERE id = ?', vp, v.id);
    }
    return { ...v, p: loadPrincipal(v.tvv) };
  };
  for (const nhac of [false, true]) check(`53c-10 · việc Trao đổi với PH ${nhac ? 'của nhắc nhở' : 'của lần xử lý'}: lộ trình đang học trả lại được, thành lộ trình cũ thì hết nút; yêu cầu đã gửi vẫn rút được`, thu(() => {
    const v = viecVp(nhac), xem = () => { xoaNho(); return baoPh.xemViecBaoPh(v.p, v.id); };
    /** Rút xong có nút Hoàn tác (gửi lại) không: khung việc · chi tiết vi phạm. */
    const guiLai = () => [xem().coTheTraLai, ...(nhac ? [tl.traLaiCuaViPham(v.p, xem().nhacNhoId, { consultant_user_id: v.tvv, student_id: v.sid }).dangMo.guiLai] : [])];
    bang(xem().coTheTraLai, true, 'lộ trình đang học');
    const y = tl.traLai(v.p, { lyDo: 'Ghi rõ HV thiếu bài nào', ...(nhac ? { violationId: xem().nhacNhoId } : { measureId: xem().measureId }) }).id;
    bang(guiLai(), nhac ? [true, true] : [true], 'lộ trình đang học: rút xong gửi lại được');
    sangLoTrinhMoi(v.sid);
    bang(guiLai(), nhac ? [false, false] : [false], 'lộ trình cũ: rút xong không gửi lại được');
    const x = xem();
    bang([x.coTheTraLai, x.nhanTraLai, x.traLai.map((r: any) => r.coTheRut)], [false, null, [true]], 'lộ trình cũ');
    tl.rutTraLai(v.p, y);
    bang(xem().coTheTraLai, false, 'lộ trình cũ, sau khi rút');
  }));

  // ---------------------------------------------------------------- Khôi phục kết quả cuối đóng lại Case · GV hoàn tác, phần GVCN xin còn
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts') as any;
  const { emailThu } = await import('../seed/emailThu.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { tx, chayHenNgay } = await import('../db.ts') as any;
  const CUON = new Error('cuộn lại');
  /** Mở giao dịch bằng `tx` như máy chủ thật rồi cuộn lại. */
  const that = (fn: () => void) => () => { try { xoaNho(); tx(() => { fn(); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { xoaNho(); } };
  const xong = <T>(kq: T): T => { chayHenNgay(); xoaNho(); return kq; };
  const TB = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !['audit_logs', 'ghi_dao', 'demo_config', 'moc_he_thong', 'report_periods', 'thung_rac'].includes(b));
  const chup = () => new Map(TB.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((r) => JSON.stringify(r))]));
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => {
    const sau = chup(), khac = [...truoc].flatMap(([b, cu]) => { const c = new Set(cu), n = new Set(sau.get(b)); return [...cu.filter((x) => !n.has(x)).map((x) => `${b} − ${x.slice(0, 500)}`), ...sau.get(b)!.filter((x) => !c.has(x)).map((x) => `${b} + ${x.slice(0, 500)}`)]; });
    assert(!khac.length, `${ten}: còn khác (${khac.length}):\n      ${khac.slice(0, 6).join('\n      ')}`);
  };
  const HEAD = P.mbManager, GV = P.lrTeacher, KL = 'HV nghe số đúng nhiều hơn';
  let so = 0;
  const caseMoi = (topic = 'listening', p: any = GV) => {
    const ten = `Thử D53c HV ${++so}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d53c-${so}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const id = xong(cases.reportIssue(p, { studentId: sid, topic, primaryCode: d.issuesForTopic(topic)[0].code, title: 'Thử D53c', summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `d53c-c-${so}` })).id as number;
    return { sid, id };
  };
  const themPa = (caseId: number, cot: Record<string, unknown> = {}, p: any = GV) => {
    xong(cases.recordIntervention(p, caseId, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: TODAY }));
    const id = one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', caseId).id as number;
    for (const [k, v] of Object.entries(cot)) chay(`UPDATE case_interventions SET ${k} = ? WHERE id = ?`, v, id);
    return id;
  };
  /** PA quy chế đang chạy; `cuoi`: mốc hôm qua, lần ghi tới là kết quả cuối. */
  const paQc = (caseId: number, cuoi = false, p: any = GV) => themPa(caseId, { preset: 1, confirmed_at: `${TODAY}T01:00:00.000Z`, followup_due: addDays(TODAY, cuoi ? -1 : 20), action_due: addDays(TODAY, cuoi ? -1 : 6), moc_quy_che: 'one_month' }, p);
  const fCuoi = (paId: number) => one('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', paId).id as number;
  const ghiCuoi = (paId: number, p: any = GV) => { xong(voiXacNhan(() => cases.updateResult(p, paId, { outcome: 'partial', note: KL, cuoi: { ket: 'ket_thuc' } }, { boQuaKy: true }))); return fCuoi(paId); };
  const ca = (id: number) => one('SELECT status, outcome FROM sos_cases WHERE id = ?', id);
  const paTt = (id: number) => all('SELECT status FROM case_interventions WHERE case_id = ? ORDER BY id', id).map((r) => r.status);
  /** Case một PA (hoặc hai, Head ghi nên PA kia khép theo) đã hoàn thành cùng lần ghi cuối, rồi Head xoá kết quả đó. */
  const caseXong = (haiPa: boolean) => {
    const c = caseMoi(), pa = paQc(c.id, true); if (haiPa) themPa(c.id);
    const f = ghiCuoi(pa, haiPa ? HEAD : GV);
    bang([ca(c.id).status, paTt(c.id)], ['done', haiPa ? ['completed', 'cancelled'] : ['completed']], 'tiền đề');
    const truoc = chup(), rac = xong(voiXacNhan(() => cases.xoaKetQuaPa(HEAD, f))).thungRacId as number;
    bang([ca(c.id).status !== 'done', paTt(c.id)], [true, haiPa ? ['started', 'started'] : ['started']], 'xoá: Case mở lại');
    return { ...c, pa, truoc, rac };
  };

  for (const hai of [false, true]) check(`53c-a · Khôi phục kết quả cuối có Chốt Case${hai ? ', Case còn PA khác' : ''}: chưa ai đổi gì thì Case đóng lại, mọi bảng như trước lúc xoá; xoá rồi khôi phục lần nữa vẫn đúng`, that(() => {
    const x = caseXong(hai), r = xong(khoiPhucRac(HEAD, x.rac));
    nhuCu(x.truoc, 'khôi phục'); bang(r.caseMo, undefined, 'không nhắc Case mở');
    const lai = xong(voiXacNhan(() => cases.xoaKetQuaPa(HEAD, fCuoi(x.pa)))).thungRacId; bang(ca(x.id).status !== 'done', true, 'xoá lần hai');
    xong(khoiPhucRac(HEAD, lai)); nhuCu(x.truoc, 'khôi phục lần hai');
    xong(cases.moLaiCase(HEAD, x.id)); bang(paTt(x.id), hai ? ['completed', 'started'] : ['completed'], 'sau đó Mở lại Case vẫn trả PA khác');
  }));
  check('53c-a · đã có người đổi Case sau lúc xoá (thêm PA, bình luận, sửa mô tả, chốt Case lần khác): kết quả về, Case giữ như người đó để, máy chủ báo còn mở', that(() => {
    const DOI: [string, (x: any) => void, boolean][] = [
      ['thêm PA', (x) => { themPa(x.id); }, true],
      ['bình luận', (x) => { chay(`INSERT INTO viec_binh_luan (loai, ref_id, noi_dung, nguoi_id, tao_luc) VALUES ('case', ?, 'Đã gọi PH', ?, '2999-01-01T00:00:00.000Z')`, x.id, GV.userId); }, true],
      ['sửa mô tả', (x) => { xong(cases.suaCase(GV, x.id, { summary: 'HV bỏ sót số và tên riêng ở Section 2.' })); }, true],
      ['Head chốt Case', (x) => { xong(voiXacNhan(() => cases.closeCaseOutcome(HEAD, x.id, { outcome: 'much_better', note: KL }))); }, false],
    ];
    for (const [ten, doi, mo] of DOI) {
      const x = caseXong(true); doi(x);
      const cu = one('SELECT status, outcome, summary FROM sos_cases WHERE id = ?', x.id);
      if (!mo) { bang(cu.status, 'done', ten); }
      let loi: any = null, r: any = null; try { r = xong(khoiPhucRac(HEAD, x.rac)); } catch (e) { loi = e; xoaNho(); }
      if (loi) { assert(!mo && loi.status === 409, `${ten}: ${loi.message}`); continue; }
      const nay = one('SELECT status, outcome, summary FROM sos_cases WHERE id = ?', x.id);
      bang([nay.status === 'done', nay.outcome, nay.summary, r.caseMo ?? false, paTt(x.id)[0]], [!mo, cu.outcome, cu.summary, mo, 'completed'], ten);
    }
  }));
  check('53c-a · người khác sửa Case đúng lúc máy đang khôi phục kết quả: chữ của họ còn, Case giữ đang mở', that(() => {
    const x = caseXong(false), goc = conn.exec; let xen = 0;
    conn.exec = function (sql: string) { if (/^\s*SAVEPOINT/i.test(sql) && !xen++) chay(`UPDATE sos_cases SET summary = 'GV viết đúng lúc đó' WHERE id = ?`, x.id); return goc.call(this, sql); };
    let r: any; try { r = xong(khoiPhucRac(HEAD, x.rac)); } finally { conn.exec = goc; }
    const nay = one('SELECT status, summary FROM sos_cases WHERE id = ?', x.id);
    bang([xen > 0, nay.status !== 'done', nay.summary, r.caseMo ?? false], [true, true, 'GV viết đúng lúc đó', true], 'giữ phần người khác');
  }));

  /* Đợt 62b: mở lại Case có đặt hạn Thêm PA (cột + dòng nhật ký `dat_lai`) — đường nào trả PA về đang chạy, hay Hoàn tác về lúc Case đã đóng, thì không được để sót. */
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const hanPa = (id: number) => [one('SELECT han_them_pa h FROM sos_cases WHERE id = ?', id).h, one("SELECT COUNT(*) n FROM viec_han_lan WHERE loai = 'dat_lai:han_them_pa' AND viec_id = ?", id).n];
  check('62b-19 · Case mở lại vì trả PA về đang chạy (Hoàn tác kết quả cuối, xoá kết quả cuối, Mở lại PA, Huỷ quyết định PA): không đặt hạn Thêm PA, không để sót dòng nhật ký', that(() => {
    const thu1 = (ten: string, dat: (x: { id: number; pa: number }) => void, lam: (x: { id: number; pa: number }) => void) => {
      const c = caseMoi(), x = { id: c.id, pa: paQc(c.id, true) }; dat(x); if (ca(x.id).status !== 'done') xong(voiXacNhan(() => cases.closeCaseOutcome(HEAD, x.id, { outcome: 'much_better', note: KL })));
      bang(ca(x.id).status, 'done', `${ten}: tiền đề`); xong(voiXacNhan(() => lam(x)));
      bang([ca(x.id).status !== 'done', ['planned', 'started'].includes(paTt(x.id)[0]), ...hanPa(x.id)], [true, true, null, 0], ten);
    };
    thu1('Hoàn tác kết quả cuối', (x) => { ghiCuoi(x.pa); }, (x) => cases.hoanTacKetQua(GV, fCuoi(x.pa)));
    thu1('xoá kết quả cuối', (x) => { ghiCuoi(x.pa); }, (x) => cases.xoaKetQuaPa(HEAD, fCuoi(x.pa)));
    thu1('Mở lại PA', (x) => { xong(cases.ketThucPaQuyChe(HEAD, x.pa, { lyDo: 'HV đổi lịch' })); }, (x) => cases.hoanTacKetThucPa(HEAD, x.pa));
    thu1('Huỷ quyết định PA', (x) => { chay("UPDATE case_interventions SET preset = 0, approval_state = 'approved', approval_by = ?, status = 'completed', completed_date = ?, closed_reason = 'done' WHERE id = ?", HEAD.userId, TODAY, x.pa); }, (x) => cases.huyQuyetDinhPa(HEAD, x.pa));
  }));
  check('62b-20 · Hoàn tác về lúc Case đã đóng trả cả hạn Thêm PA và dòng nhật ký: Hoàn tác lần sửa kết quả cuối, Hoàn tác sau khi Huỷ quyết định "Không cần theo dõi"', that(() => {
    const c = caseMoi(), pa = paQc(c.id, true), f = ghiCuoi(pa), truoc = chup();
    xong(voiXacNhan(() => cases.suaKetQua(GV, f, { outcome: 'improved', note: KL, cuoi: { ket: 'theo_doi', moTa: 'Nghe được số, còn sót tên riêng ở Section 2.', paMoi: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } } })));
    bang([ca(c.id).status !== 'done', ...hanPa(c.id)], [true, null, 0], 'sửa sang tiếp tục theo dõi'); xong(cases.hoanTacSuaKetQua(GV, pa)); nhuCu(truoc, 'Hoàn tác lần sửa');
    /* Lần ghi trước Đợt 39b không có bản đi kèm: sửa, hoàn tác đi đường mở lại Case. */
    const c2 = caseMoi(), pa2 = paQc(c2.id, true), f2 = ghiCuoi(pa2); chay("DELETE FROM ghi_dao WHERE loai = 'ket_qua_cuoi' AND doi_tuong_id = ?", pa2); const cu2 = chup();
    xong(voiXacNhan(() => cases.suaKetQua(GV, f2, { outcome: 'improved', note: KL, cuoi: { ket: 'theo_doi', moTa: 'Nghe được số, còn sót tên riêng ở Section 2.', paMoi: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } } })));
    bang([ca(c2.id).status !== 'done', hanPa(c2.id)[1]], [true, 1], 'lần ghi cũ: mở lại Case'); xong(cases.hoanTacSuaKetQua(GV, pa2)); nhuCu(cu2, 'lần ghi cũ: Hoàn tác lần sửa');
    const k = caseMoi(), y = yeuCau.taoYeuCau(conn, { loai: 'khong_theo_doi', doiTuongLoai: 'sos_case', doiTuongId: k.id, hocVienId: k.sid, nguoiXin: GV.userId, lyDo: 'HV chuyển trường', duLieu: { reasonCode: 'other', reasonText: 'HV chuyển trường' } }) as number; xoaNho();
    xong(yeuCau.duyetYeuCau(HEAD, y)); bang(ca(k.id).status, 'done', 'tiền đề'); chay("UPDATE sos_cases SET summary = 'Head bổ sung sau' WHERE id = ?", k.id); const duyet = chup();
    xong(voiXacNhan(() => yeuCau.huyQuyetDinh(HEAD, y))); bang([ca(k.id).status !== 'done', hanPa(k.id)[1]], [true, 1], 'huỷ thẳng'); xong(yeuCau.boHuyQuyetDinh(HEAD, y)); nhuCu(duyet, 'Hoàn tác huỷ');
  }));

  const the = (paId: number) => all(`SELECT id, trang_thai AS tt, nguoi_xin AS ai, ly_do, du_lieu FROM yeu_cau_duyet WHERE loai = 'ket_thuc_pa' AND doi_tuong_id = ? ORDER BY id`, paId);
  const GVCN = P.coreTeacher, GVBM = P.w1Teacher, paMoi = () => paQc(caseMoi('writing1', GVBM).id, false, GVBM), LY_GV = 'HV xin dừng tự học hẳn', LY_CN = 'HV đổi lịch, học Tutor thay';
  const NOI = `Bổ sung ${TODAY.slice(8, 10)}/${TODAY.slice(5, 7)}/${TODAY.slice(2, 4)}: `;
  const gvXin = (pa: number) => { xong(cases.updateResult(GVBM, pa, { decision: 'xin_ket_thuc', outcome: 'worse', note: KL, decisionNote: LY_GV }, { boQuaKy: true })); return fCuoi(pa); };
  const cnXin = (pa: number, lyDo = LY_CN) => { xong(cases.ketThucPaQuyChe(GVCN, pa, { lyDo })); };
  check('53c-b · GV xin Kết thúc PA, GVCN bấm Kết thúc sớm sau đó: GV Hoàn tác, sửa kết quả thì phần GVCN xin còn nguyên và đứng tên GVCN; Hoàn tác lần sửa trả đủ', that(() => {
    let pa = paMoi(); let f = gvXin(pa); cnXin(pa);
    bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do]), [['cho', GVBM.userId, `${LY_GV}\n${NOI}${LY_CN}`]], 'tiền đề');
    xong(cases.hoanTacKetQua(GVBM, f));
    bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do, JSON.parse(y.du_lieu).followupId ?? null]), [['cho', GVCN.userId, LY_CN, null]], 'GV hoàn tác');
    f = gvXin(pa); xong(cases.hoanTacKetQua(GVBM, f)); bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do]), [['cho', GVCN.userId, LY_CN]], 'GV xin lại rồi hoàn tác');
    pa = paMoi(); cnXin(pa, 'HV nghỉ dài ngày'); f = gvXin(pa); cnXin(pa);
    xong(cases.hoanTacKetQua(GVBM, f)); bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do]), [['cho', GVCN.userId, `HV nghỉ dài ngày\n${NOI}${LY_CN}`]], 'phần GV ở giữa');
    /* Đợt 78b: thẻ viết trước N589 ghi ngày không năm ("Bổ sung 31/12: …") — GV ở đầu, ở giữa đều gỡ được phần mình. */
    const kieuCu = (id: number) => chay("UPDATE yeu_cau_duyet SET ly_do = replace(ly_do, ?, ?) WHERE loai = 'ket_thuc_pa' AND doi_tuong_id = ?", NOI, NOI.replace(/\/\d\d: $/, ': '), id);
    pa = paMoi(); f = gvXin(pa); cnXin(pa); kieuCu(pa); xong(cases.hoanTacKetQua(GVBM, f)); bang(the(pa).map((y) => [y.ai, y.ly_do]), [[GVCN.userId, LY_CN]], 'thẻ kiểu cũ, GV ở đầu');
    pa = paMoi(); cnXin(pa, 'HV nghỉ dài ngày'); f = gvXin(pa); cnXin(pa); kieuCu(pa); xong(cases.hoanTacKetQua(GVBM, f));
    assert(!the(pa)[0].ly_do.includes(LY_GV) && the(pa)[0].ly_do.includes(LY_CN), `thẻ kiểu cũ, GV ở giữa: ${the(pa)[0].ly_do}`);
    pa = paMoi(); f = gvXin(pa); cnXin(pa); const truoc = the(pa);
    xong(cases.suaKetQua(GVBM, f, { decision: 'keep', outcome: 'partial', note: KL }));
    bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do]), [['cho', GVCN.userId, LY_CN]], 'GV sửa sang Tiếp tục');
    xong(cases.hoanTacSuaKetQua(GVBM, pa)); bang(the(pa), truoc, 'hoàn tác lần sửa');
    xong(cases.suaKetQua(GVBM, f, { decision: 'xin_ket_thuc', outcome: 'worse', note: KL, decisionNote: 'HV xin dừng, chuyển lịch' }));
    assert(the(pa)[0].tt === 'cho' && the(pa)[0].ly_do.includes(LY_CN) && the(pa)[0].ly_do.includes('HV xin dừng, chuyển lịch'), `GV sửa chữ: ${the(pa)[0].ly_do}`);
    xong(cases.hoanTacKetQua(GVBM, fCuoi(pa))); bang(the(pa).map((y) => [y.tt, y.ai, y.ly_do]), [['cho', GVCN.userId, LY_CN]], 'sửa chữ rồi hoàn tác');
    pa = paMoi(); f = gvXin(pa); xong(cases.hoanTacKetQua(GVBM, f)); bang(the(pa).map((y) => y.tt), ['tu_dong'], 'chỉ GV xin: thẻ đóng như cũ');
  }));

  // ---------------------------------------------------------------- Xếp hàng loạt: chụp lịch theo từng HV
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const lich: any = await import('../keHoach/hoanTacLich.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const week: any = await import('../platform/week.ts');
  const pid = (k: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * k))).id as number;
  const FT = classId('MB FT 101');
  const hvFt = () => { const ten = `Thử D53c lô ${++so}`; intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d53c-l-${so}` }); xong(0); return one('SELECT id FROM students WHERE full_name = ?', ten).id as number; };
  const xepLo = (ds: number[], k: number) => xong(voiXacNhan(() => kh.xepHangLoat(HEAD, { classId: FT, attemptNo: 1, studentIds: ds, tuan: { listening: pid(k), reading: pid(k), writing: pid(k), speaking: pid(k) }, force: true, lyDo: 'Đổi phòng' })));
  const luotMt1 = (sid: number) => one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND attempt_no = 1 ORDER BY id DESC`, sid).id as number;
  /** `lam` chạy đúng lúc máy lưu lượt `luot` (người khác ghi giữa lô). */
  const xen = (luot: number, lam: string, fn: () => void) => {
    conn.exec(`CREATE TEMP TRIGGER d53c_xen AFTER UPDATE OF planned_period_id ON main.attempt_skills WHEN old.attempt_id = ${luot} AND old.skill = 'listening' BEGIN ${lam}; END`);
    try { fn(); } finally { conn.exec('DROP TRIGGER IF EXISTS temp.d53c_xen'); }
  };
  check('53c-6 · Xếp hàng loạt: máy đang lưu HV sau thì người khác đổi tuần, thêm lượt của HV trước: Hoàn tác không ghi đè, không xoá phần của họ', that(() => {
    const [a, b] = [hvFt(), hvFt()]; bang(xepLo([a, b], 2).daLuu, 2, 'xếp lần đầu');
    const [la, lb] = [luotMt1(a), luotMt1(b)], tuan = (l: number, k: string) => one('SELECT planned_period_id p FROM attempt_skills WHERE attempt_id = ? AND skill = ?', l, k).p;
    let r: any; xen(lb, `UPDATE attempt_skills SET planned_period_id = ${pid(5)} WHERE attempt_id = ${la} AND skill = 'reading'`, () => { r = xepLo([a, b], 3); });
    bang([r.daLuu, !!r.dao, tuan(la, 'reading')], [2, true, pid(5)], 'tiền đề');
    let loi: any = null; try { lich.hoanTacXep(HEAD, r.dao); } catch (e) { loi = e; } xoaNho();
    bang([loi?.status, tuan(la, 'reading'), tuan(la, 'listening'), tuan(lb, 'listening')], [409, pid(5), pid(3), pid(3)], 'có người đổi tuần: từ chối, giữ nguyên');
    const c = hvFt(), e = hvFt(); xepLo([c, e], 2); const [lc, le] = [luotMt1(c), luotMt1(e)];
    xen(le, `INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (${c}, 'note', '${TODAY}', 'Người khác ghi giữa lô', '${TODAY}T01:00:00.000Z')`, () => { r = xepLo([c, e], 3); });
    xong(lich.hoanTacXep(HEAD, r.dao));
    bang([tuan(lc, 'listening'), tuan(le, 'listening'), one(`SELECT COUNT(*) n FROM journey_events WHERE student_id = ? AND title = 'Người khác ghi giữa lô'`, c).n], [pid(2), pid(2), 1], 'dòng người khác thêm còn');
  }));
  check('53c-6 · Xếp hàng loạt tạo MT và dời MT cho 6 HV: một lần Hoàn tác trả mọi bảng như trước', that(() => {
    const ds = Array.from({ length: 6 }, hvFt); let truoc = chup(); const r0 = xepLo(ds, 2); xong(lich.hoanTacXep(HEAD, r0.dao)); nhuCu(truoc, 'tạo MT');
    xepLo(ds.slice(0, 3), 2); truoc = chup(); const r = xepLo(ds, 3); bang(r.daLuu, 6, 'dời và tạo'); xong(lich.hoanTacXep(HEAD, r.dao)); nhuCu(truoc, 'lô trộn');
  }));

  check('53c-6 · Xếp hàng loạt có HV mà MT đã huỷ (máy dùng lại số MT, dựng lại dòng kỹ năng): Hoàn tác được, mọi bảng như trước', that(() => {
    const ds = [hvFt(), hvFt(), hvFt()]; xepLo(ds.slice(0, 2), 2);
    for (const s of ds.slice(0, 2)) xong(voiXacNhan(() => att.huyLuot(HEAD, luotMt1(s), { lyDo: 'HV nghỉ' })));
    const truoc = chup(), r = xepLo(ds, 3); bang([r.daLuu, one('SELECT status FROM assessment_attempts WHERE id = ?', luotMt1(ds[0])).status], [3, 'planned'], 'tiền đề');
    xong(lich.hoanTacXep(HEAD, r.dao)); nhuCu(truoc, 'MT đã huỷ');
  }));

  // ---------------------------------------------------------------- Hoàn tác đổi Tuần bắt đầu, lộ trình, khai giảng: hạn chấm về theo
  const cycles: any = await import('../fasttrack/cycles.ts');
  const doiLt: any = await import('../fasttrack/doiLoTrinh.ts');
  const sched: any = await import('../classes/schedule.ts');
  const skill: any = await import('../fasttrack/skillSchedule.ts');
  const cyCua = (sid: number) => one(`SELECT id, start_period_id sp, route FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
  /** Hạn chấm còn tính của HV (`cap_nhat`, dòng đã thôi tính không kể). */
  const han = (sids: number[]) => all(`SELECT khoa, han, han_goc, tuan, nguoi, khong_tinh FROM nghia_vu WHERE khong_tinh IS NOT 'da-xoa' AND hoc_vien IN (${sids.join(',')}) ORDER BY khoa`).map((r) => JSON.stringify(r));
  for (const tay of [false, true]) check(`53c-8 · Hoàn tác Tuần bắt đầu (dời MT theo), Lộ trình đang học, khai giảng cả lớp: hạn chấm về đúng như trước${tay ? ', cả hạn Head đặt tay cho một kỹ năng' : ''}`, that(() => {
    const thuHoan = (ten: string, sids: number[], lam: () => any, hoan: (kq: any) => void) => {
      const truoc = han(sids); assert(truoc.length > 0, `${ten}: HV chưa có hạn chấm`);
      const kq = xong(lam()); assert(han(sids).join() !== truoc.join(), `${ten}: lần đổi không đổi hạn chấm nào`);
      xong(hoan(kq)); bang(han(sids), truoc, ten);
    };
    const a = hvFt(), ca = cyCua(a);
    const moi = week.mondayOf(addDays(TODAY, 28)); pid(4);
    const HAN = addDays(TODAY, 90), hanTay = () => one(`SELECT deadline_override d FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, luotMt1(a)).d;
    if (tay) { xong(skill.setSkillDeadline(HEAD, luotMt1(a), 'listening', HAN, 'Người chấm nghỉ')); assert(han([a]).some((x) => x.includes(HAN)), 'sổ chưa ghi hạn đặt tay'); }
    thuHoan('Tuần bắt đầu', [a], () => cycles.updateCycleCoHoanTac(HEAD, ca.id, { startWeek: moi, doiMt: true }), (r) => cycles.hoanTacTuanBatDau(HEAD, ca.id, r.dao));
    const rt = one(`SELECT code FROM routes WHERE status = 'active' AND code NOT IN (?, 'KHAC') ORDER BY seq DESC LIMIT 1`, ca.route).code;
    thuHoan('Lộ trình', [a], () => doiLt.doiLoTrinh(HEAD, ca.id, { route: rt }), (r) => doiLt.hoanTacDoiLoTrinh(HEAD, ca.id, r.dao));
    const kg = one('SELECT start_period_id sp FROM classes WHERE id = ?', FT).sp; chay('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?', kg, ca.id); xoaNho();
    thuHoan('Khai giảng', [a], () => sched.setClassProgress(HEAD, FT, { startPeriodId: pid(4), doiMt: true }), (r) => sched.setClassProgress(HEAD, FT, { startPeriodId: kg, dao: r.dao }));
    if (tay) bang(hanTay(), HAN, 'hạn đặt tay');
  }));

  // ---------------------------------------------------------------- Bản Anh: khối "Khi chuyển, web sẽ", giá trị ở Nhật ký quản trị
  const { dichMau } = await import('../../../shared/i18n/index.ts');
  const { napTuDienEn } = await import('../../../shared/i18n/tuDien.ts');
  const { giaTriDoc } = await import('../platform/nhatKyQuanTri.ts');
  await napTuDienEn();
  check('53c-7 · bản Anh: mọi dòng "Khi chuyển, web sẽ" (một HV, nhiều HV) và giá trị máy viết ở Nhật ký quản trị không còn chữ Việt', () => {
    const nen = { nguonFt: false, dichFt: false, khoa: 'giu', routeNguon: null, routeDich: null, maNguon: 'ELE', mt0: null, target: null, veThuong: null, soCase: 0, dongCase: null, doiChiNhanh: true };
    const ds = [{ dichFt: true, routeDich: 'LT2', mt0: { tuXep: 'W2 OCT' }, target: { giaTri: 6.5, nguon: 'gvcn' }, soCase: 2, dongCase: 'ft' }, { dichFt: true, maNguon: null, mt0: { tuXep: null, dangO: 'W3 OCT' }, target: { giaTri: '6.5 KCK', nguon: 'quyet-dinh' } },
      { dichFt: true, mt0: { tuXep: null }, target: { giaTri: 'KCK', nguon: 'khoa' } }, { dichFt: true, target: { giaTri: 6, nguon: 'khoa' } },
      { nguonFt: true, routeNguon: 'LT1', veThuong: { mt0: { coDiem: true }, mockHuy: ['MT1', 'MT2'], giuDiem: ['MT1 L', 'MT1 R'] }, soCase: 1, dongCase: 'normal' }, { nguonFt: true, routeNguon: 'LT1', veThuong: { mt0: { coDiem: false }, mockHuy: ['MT1'], giuDiem: [] } },
      { nguonFt: true, dichFt: true, routeNguon: 'LT2' }, { maNguon: null }, { khoa: 'dong-mo' }].map((x: any) => ({ ...nen, ...(x.nguonFt === x.dichFt || (!x.nguonFt && !x.dichFt) ? {} : { khoa: 'dong-mo' }), ...x }));
    const viet = (s: string) => /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(s), sai: string[] = [];
    for (const x of ds) {
      const dong = d.dongKhiChuyen(x).khiChuyen.map((c: string) => dichMau('en', c));
      sai.push(...[...dong, dichMau('en', d.tomTatChuyenEm('Lan', x.nguonFt, x.dichFt, dong))].filter(viet));
    }
    for (const [k, v, e] of [['lapMoiTuan', '0', 'programmes'], ['lapMoiTuan', '4', 'programmes'], ['weeks', '10', 'programmes'], ['mon', 'Tổng hợp', 'programmes'], ['status', 'active', 'programmes'], ['status', 'inactive', 'programmes'], ['bat', 'true', ''], ['scoring', 'ratio', '']]) { const c = dichMau('en', giaTriDoc(k, v, e)!); if (viet(c)) sai.push(c); }
    assert(!sai.length, sai.join('\n      '));
  });

  // ---------------------------------------------------------------- Việc 12 · cột bảng Lớp thường
  check('53c-12 · tắt nhóm "Kết quả" ở Fast Track: bảng và Excel Lớp thường vẫn đủ cột, Fast Track giữ lựa chọn', () => {
    const chon = d.cotHienDaLuu(JSON.stringify(['ky-nang', 'xu-ly']), null);
    const cot = (ct: string) => d.cotTongHopFor(ct).filter((c: any) => d.nhomCotHien(ct, chon).has(c.nhom)).map((c: any) => c.khoa);
    bang(cot('thuong'), d.cotTongHopFor('thuong').map((c: any) => c.khoa), 'bảng Lớp thường');
    bang(cot('ft'), d.cotTongHopFor('ft').filter((c: any) => chon.has(c.nhom)).map((c: any) => c.khoa), 'bảng Fast Track');
    const dauExcel = (hien: any) => d.bangXuatTongHop({ theo: 'tuan', ct: 'thuong', cot: [], hang: [], tong: {} }, hien, 'x')[3];
    bang(dauExcel(d.nhomCotHien('thuong', chon)), dauExcel(new Set(d.NHOM_COT)), 'Excel Lớp thường');
  });
}
