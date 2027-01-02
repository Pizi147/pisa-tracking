/**
 * PHÉP KIỂM ĐỢT 42a-1 (N479, `docs/superpowers/specs/2026-12-26-sau-v75/42a-case-trong-tuyen.md` Việc 1–6): Case từng kỹ năng nằm trong tuyến SOS, tuyến tự đóng khi hết
 * bước và hết Case, Đổi bước trong một khung, PA cùng loại chỉ bấm Xác nhận. Mỗi phép một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot42a1Tests(t: any) {
  const { check, assert, conn, P, classId, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 42a-1 · Case trong tuyến SOS');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const tuXong: any = await import('../worklist/tuXong.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, datNguoiLam, layTuXong }: any = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx }: any = await import('../db.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const ycd: any = await import('../duyet/yeuCau.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => {
    ph.TU_CHON.bat = false; xoaNho();
    try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); }
  };
  /** Một lần bấm của `p` như đường ghi thật: trả các việc chính hiện hộp "Để mở". */
  const goi = <T,>(p: any, fn: () => T, nkCu?: number[]): { ra: T; hop: { loai: string; id: number }[]; nk: number[] } => {
    xoaNho();
    try { return chayTrongRequest('POST', () => { datNguoiLam(p.userId); const ra = fn(); chayHenNgay(); const x = layTuXong(); return { ra, hop: x.filter((v: any) => !v.ngam).map(({ loai, id }: any) => ({ loai, id })), nk: x.map((v: any) => v.nk) }; }, undefined, nkCu); } finally { xoaNho(); }
  };
  const anh = (...bangs: string[]) => JSON.stringify(bangs.map((b) => all(`SELECT * FROM ${b}`).map((r) => JSON.stringify(r)).sort()));

  // ---------------------------------------------------------------- bộ mẫu T1: HV lên SOS ở hai lượt MT liền nhau, L và S dưới kỳ vọng 6.5
  const lop = classId('MB FT 101'), KY_TUAN = ['2026-11-02', '2026-11-09'], KY = KY_TUAN.map((w) => week.ensurePeriod(w).id as number), NGAY = ['2026-11-04', '2026-11-11'];
  week.ensurePeriod('2026-11-16');
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Case trong tuyến HV', target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: '42a1' }).studentIds[0] as number;
  const [MT1, MT2] = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).slice(-2).map((r) => r.id as number);
  const luotCua = (id: number) => one('SELECT * FROM assessment_attempts WHERE id = ?', id);
  const SO1 = luotCua(MT1).attempt_no as number, SO2 = luotCua(MT2).attempt_no as number;
  const cnLop = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const nguoiVai = (vai: string) => one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND u.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL)
      AND (SELECT COUNT(*) FROM user_roles x WHERE x.user_id = u.id AND x.status = 'active') = 1 ORDER BY u.id LIMIT 1`, vai, cnLop)?.id as number;
  const TVV = nguoiVai('consultant'), BPXL = nguoiVai('scheduler');
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
  const GVCN = P.coreTeacher, HEAD = P.mbManager;
  const dung = (aid: number, i: 0 | 1) => {
    skillSchedule.ensureSkillRows(aid);
    const a = luotCua(aid);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`, KY[i], aid);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`, KY[i], 6.5 + d.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a)), aid);
    xoaNho();
  };
  chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?', luotCua(MT1).cycle_id);
  const TAT: Record<string, string> = { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' };
  const nhom = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code);
  const cham = (aid: number, i: 0 | 1, o: Partial<Record<string, number>> = {}) => {
    dung(aid, i);
    for (const [k, band] of Object.entries({ L: 3, R: 7, W1: 7, W2: 7, S: 5, ...o }) as [string, number][]) {
      const s = TAT[k];
      attempts.saveScore(HEAD, aid, s, { ...(k === 'L' || k === 'R' ? { band } : { criteria: tieuChiThu(band) }), nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(s) } : {}) }, NGAY[i]);
      xoaNho();
    }
  };
  const dongLuot = (aid = MT1) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', aid);
  const chonId = (aid = MT1) => dongLuot(aid).find((x) => x.kind === 'chon_buoc_sos').id as number;
  const buoc = (aid = MT1) => dongLuot(aid).filter((x) => x.kind !== 'chon_buoc_sos');
  const caseCua = (k: string) => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = ? ORDER BY id DESC LIMIT 1`, sid, TAT[k]);
  /** Mở tuyến như web gửi: bỏ các bước `boB`, các kỹ năng `boK`. */
  const LY = 'PH đã gặp hôm qua';
  const mo = (p: any, boB: string[] = [], boK: string[] = [], aid = MT1) => {
    xoaNho();
    const x = cb.xemChon(GVCN, chonId(aid));
    return goi(p, () => cb.moTuyen(p, chonId(aid), { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: boB.map((kind) => ({ kind, lyDo: LY })), kyNang: x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId),
      boKyNang: boK.map((k) => ({ caseId: x.kyNang.find((y: any) => y.skill === TAT[k]).caseId, lyDo: LY })) }));
  };
  /** T1: lượt một có điểm, tuyến đã mở đủ bước, hai Case L và S. */
  const t1 = (diem: Partial<Record<string, number>> = {}) => { cham(MT1, 0, diem); mo(GVCN); };
  const dongViecCon = (aid = MT1) => {
    chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) SELECT id, 'da_bao', ?, 'Đã gọi PH', ?, ? FROM viec_bao_ph WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, TODAY, TVV, `${TODAY}T03:00:00Z`, aid);
    for (const b of ['viec_bao_ph', 'meeting_phan']) chay(`UPDATE ${b} SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, aid);
    chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE attempt_id = ? AND status = 'pending'`, TODAY, aid);
  };
  const dongCase = (k: string, xong = true) => chay('UPDATE sos_cases SET status = ? WHERE id = ?', xong ? 'done' : 'open', caseCua(k).id);
  const doc = (p: any, aid = MT1) => { xoaNho(); return tuyen.dungTuyen(p, { loai: 'phoi_hop', khoa: String(aid) }); };
  const tt = (p: any, aid = MT1) => { const c = doc(p, aid).cha; return [c.trangThai, c.conCase, c.dong]; };

  // ---------------------------------------------------------------- Việc 1 · tuyến đóng khi hết bước và hết Case
  check('42a1-1a · hết bước mà còn Case: phối hợp xong, tuyến chưa đóng; đóng hết Case thì đóng; Case mở lại thì tuyến mở theo, không ghi gì vào bảng việc chính', thu(() => {
    t1();
    bang(tt(GVCN), ['mo', 2, false], 'vừa mở tuyến');
    dongViecCon();
    bang(tt(GVCN), ['tu_xong', 2, false], 'hết bước');
    dongCase('L'); bang(tt(GVCN), ['tu_xong', 1, false], 'đóng L');
    dongCase('S'); bang(tt(GVCN), ['tu_xong', 0, true], 'đóng nốt S');
    const truoc = anh('viec_sos_cha', 'viec_giao_lan');
    dongCase('S', false); bang(tt(GVCN), ['tu_xong', 1, false], 'mở lại S');
    assert(anh('viec_sos_cha', 'viec_giao_lan') === truoc, 'mở lại Case mà bảng việc chính đổi');
  }));
  check('D71j-10 · số ở dòng "Chọn bước SOS" đếm theo bước đang có, bằng "Chọn a/b" ở Đổi bước: chờ duyệt, Head từ chối, Head duyệt, bỏ thêm ở Đổi bước, HV vào Lưu trữ', thu(() => {
    cham(MT1, 0);
    const KS = cb.xemChon(GVCN, chonId()).buoc.map((b: any) => b.kind) as string[];
    const so = () => { const x = doc(GVCN), c = x.cha.cases.length, doi = (x.doiBuoc ?? []) as any[]; return [x.buoc.find((b: any) => b.khoa === `x${chonId()}`).chiTiet, `${doi.filter((b) => ['mo', 'xong'].includes(b.trangThai)).length + c}/${doi.length + c + (x.kyNangBo?.length ?? 0)}`]; };
    const the = () => one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND trang_thai = 'cho' AND doi_tuong_id = ?`, chonId()).id as number;
    const tong = KS.length + 2, hai = (a: number) => [`${a}/${tong}`, `${a}/${tong}`];
    chay('SAVEPOINT a'); mo(GVCN, [KS[0]], ['S']); goi(HEAD, () => ycd.tuChoiYeuCau(HEAD, the(), 'Vẫn cần làm đủ')); bang(so(), hai(tong), 'Head từ chối'); chay('ROLLBACK TO a'); chay('RELEASE a');
    mo(GVCN, [KS[0]], ['S']); goi(HEAD, () => ycd.duyetYeuCau(HEAD, the())); bang(so(), hai(tong - 2), 'Head duyệt');
    const con = buoc().find((x) => x.status === 'pending' && x.preset === 1);
    chay("UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'other', remove_reason_text = 'Đã làm ở MT trước', removed_at = ? WHERE id = ?", `${TODAY}T03:00:00Z`, con.id); bang(so(), hai(tong - 3), 'bỏ thêm một bước');
    chay("UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_luu_tru' WHERE attempt_id = ? AND status = 'pending'", MT1); bang(so()[0], `${tong - 3}/${tong}`, 'HV vào Lưu trữ: giữ số đã chọn');
  }));
  check('42a1-1b · Case đi tiếp sang MT sau: tuyến MT cũ đóng, dòng Case ghi "Tiếp ở MT…"; tuyến MT mới đếm Case đó', thu(() => {
    t1(); dongCase('S');
    cham(MT2, 1, { S: 7 });
    assert(caseCua('L').attempt_id === MT2, `Case L ở lượt ${caseCua('L').attempt_id}`);
    const cu = doc(GVCN).cha, moi = doc(GVCN, MT2).cha;
    bang([cu.conCase, cu.dong, cu.thay], [0, true, SO2], 'tuyến MT cũ');
    bang(cu.cases.map((c: any) => [c.kyNang, c.tiepMt]), [['L', SO2], ['S', null]].map(([k, m]) => [cu.cases.find((c: any) => c.id === caseCua(k as string).id).kyNang, m]), 'dòng Case ở MT cũ');
    bang([moi.conCase, moi.dong, moi.cases.map((c: any) => c.tiepMt)], [1, false, [null]], 'tuyến MT mới');
  }));
  check('42a1-1c · hết bước, còn Case: thanh Phối hợp ở Case vẫn còn, việc chính không ở Công việc; tin "Phối hợp xong", không hộp Để mở; hết cả Case thì như cũ', thu(() => {
    t1();
    const cuoi = buoc().find((x) => !['talk_family'].includes(x.kind) && x.status === 'pending');
    const xongHet = () => {
      dongViecCon(); chay(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, cuoi.id); chay('DELETE FROM viec_sos_cha WHERE attempt_id = ?', MT1);
      chay('DELETE FROM notifications WHERE dedup_key LIKE ?', `gv:sos:${MT1}:xong:%`);
      const kq = goi(HEAD, () => { const xet = sc.xetTuXongSos(HEAD.userId); chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`, TODAY, cuoi.id); xet(); });
      nk = kq.nk; return kq.hop;
    };
    let nk: number[] = [];
    const tin = (u: number) => all('SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE ?', u, `gv:sos:${MT1}:xong:%`).map((x) => x.title);
    const ten = `SOS · ${one('SELECT full_name AS t FROM students WHERE id = ?', sid).t}`;
    bang(xongHet(), [], 'còn Case mà hiện hộp Để mở');
    bang([tin(TVV), tin(GVCN.userId)], [[`Phối hợp xong · ${ten}`], [`Phối hợp xong · ${ten}`]], 'tin khi còn Case');
    const n = one('SELECT * FROM notifications WHERE user_id = ? AND dedup_key LIKE ?', TVV, `gv:sos:${MT1}:xong:%`);
    bang([n.loai, d.cauDong(d.dongTinChuong([{ ...n, ten_hv: ten.slice(6), student_id: sid }])[0], TODAY, '08:00').dau.map((x: any) => x.chu).join('')], ['xong', `Phối hợp SOS của ${d.tenGon(ten.slice(6))} đã xong`], 'câu ở chuông');
    /* Hoàn tác ngay trên thông báo bước cuối: việc chính về mở, tin gỡ (dù không hỏi "Để mở"). */
    chay('SAVEPOINT ht');
    goi(HEAD, () => { chay(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL WHERE id = ?`, cuoi.id); tuXong.hoanTacTuXong(HEAD.userId); }, nk);
    bang([doc(GVCN).cha.trangThai, tin(TVV)], ['mo', []], 'Hoàn tác bước cuối');
    chay('ROLLBACK TO ht'); chay('RELEASE ht');
    xoaNho();
    const tom = sc.tomChaSosCuaHv(sid);
    assert(tom && tom.attemptId === MT1 && tom.tong > 0 && tom.xong === tom.tong && tom.cases.length === 2, `thanh Phối hợp: ${JSON.stringify(tom)}`);
    assert(!(myWork(GVCN, {}) as any).items.some((i: any) => i.key === `sos_cha:${MT1}`), 'việc chính về Công việc khi chỉ còn Case');
    dongCase('L'); dongCase('S');
    bang(xongHet(), [{ loai: 'sos', id: MT1 }], 'hết cả Case');
    bang(tin(TVV), [`Xong · ${ten}`], 'tin khi hết cả Case');
    xoaNho(); assert(sc.tomChaSosCuaHv(sid) === null, 'hết cả hai thì không còn thanh Phối hợp');
  }));
  check('42a1-1d · BPXL giữ Xếp lịch họp, Lead BPXL: chuỗi JSON của tuyến không có Case, số Case, tên kỹ năng', thu(() => {
    t1({ L: 1, R: 1, W1: 1, W2: 1, S: 1 });   // mức SOS cao nhất: có họp CX
    const phan = one(`SELECT mp.id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ? AND mp.phan = 'xep_lich'`, MT1);
    assert(phan && BPXL, `dựng: cần phần Xếp lịch họp và BPXL (${JSON.stringify([phan, BPXL, buoc().map((x) => x.kind)])})`);
    chay('UPDATE meeting_phan SET phu_trach_id = ? WHERE id = ?', BPXL, phan.id);
    const p = loadPrincipal(BPXL);
    for (const xong of [false, true]) {
      if (xong) dongViecCon();
      const s = JSON.stringify(doc(p));
      for (const x of ['conCase', 'cases', 'kyNang', 'tiepMt', '"truoc"', 'istening', 'peaking', LY]) assert(!s.includes(x), `BPXL thấy "${x}": …${s.slice(Math.max(0, s.indexOf(x) - 80), s.indexOf(x) + 60)}`);
      assert(doc(p).cha.dong === xong, 'BPXL: tuyến đóng tính theo bước');
    }
  }));

  // ---------------------------------------------------------------- Việc 2 · không ai bấm Hoàn thành việc chính
  const { readFileSync }: any = await import('node:fs');
  const ma = (tep: string) => (readFileSync(tep, 'utf8') as string).replace(/\r\n/g, '\n');
  const bam = (p: any, body: object) => goi(p, () => sc.bamTrangThaiCha(p, MT1, body));
  const cha1 = () => one('SELECT * FROM viec_sos_cha WHERE attempt_id = ?', MT1);
  check('42a1-2 · Hoàn thành việc chính: 409 với mọi người, kể cả gọi thẳng API; Mở lại và Hoàn tác "Mở lại" của chính người đó vẫn chạy, về đúng hạn và lần xong cũ', thu(() => {
    t1();
    const BANG = ['viec_sos_cha', 'viec_giao_lan', 'sos_coordination_actions', 'viec_bao_ph', 'meeting_phan', 'notifications', 'audit_logs'], truoc = anh(...BANG);
    for (const [ten, p] of [['GVCN', GVCN], ['Head', HEAD], ['QT', P.admin]] as [string, any][]) for (const body of [{}, { nhanh: true }, { hoanTac: false, nhanh: true }]) {
      const e = loiCua(() => bam(p, body));
      bang([e?.status, e?.message], [409, 'Tuyến tự đóng khi hết bước và hết Case.'], `${ten} ${JSON.stringify(body)}`);
    }
    bang(loiCua(() => bam(loadPrincipal(TVV), {}))?.status, 403, 'TVV');
    assert(anh(...BANG) === truoc, 'bị 409 mà vẫn ghi');
    assert(/viec-chinh\/hoan-thanh'[^\n]*\n[^\n]*\n\s*return sosChaSvc\.bamTrangThaiCha\(/.test(ma('server/src/routes/index.ts')), 'đường API phải đi qua bamTrangThaiCha');

    /* Tự xong (hạn đã qua) → Mở lại dời hạn → Hoàn tác về đúng dòng cũ, không dòng lịch sử thừa; làm lại lần hai vẫn vậy. */
    dongViecCon();
    chay('UPDATE viec_sos_cha SET han_chon = ? WHERE attempt_id = ?', addDays(TODAY, -2), MT1);
    const xongCu = cha1(), lan = () => all(`SELECT truong, boi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? ORDER BY id`, MT1), lanCu = lan();
    for (const luot of ['lần một', 'lần hai']) {
      bang(bam(GVCN, { hoanTac: true }).ra.trangThai, 'mo', `Mở lại ${luot}`);
      assert(cha1().han_chon === addDays(TODAY, 3), `${luot}: Mở lại phải dời hạn đã qua: ${cha1().han_chon}`);
      const giua = anh('viec_sos_cha', 'viec_giao_lan');
      bang(loiCua(() => bam(GVCN, {}))?.status, 409, `${luot}: chính người đó bấm Hoàn thành`);
      assert(anh('viec_sos_cha', 'viec_giao_lan') === giua, 'bị 409 mà vẫn ghi');
      /* Hết bước: người khác sửa được việc chính cũng đóng lại được. */
      bang(bam(luot === 'lần một' ? GVCN : HEAD, { nhanh: true }).ra.trangThai, 'tu_xong', `Hoàn tác ${luot}`);
      bang([cha1(), lan()], [xongCu, lanCu], `Hoàn tác ${luot}`);
    }
    /* Tuyến Hoàn thành tay từ trước (dữ liệu cũ). */
    chay('DELETE FROM viec_sos_cha WHERE attempt_id = ?', MT1);
    goi(HEAD, () => sc.hoanThanhCha(HEAD, MT1, {}));
    const tay = cha1(); bang([tay.ly_do, tay.xong_boi], [null, HEAD.userId], 'dựng Hoàn thành tay');
    bang(bam(GVCN, { hoanTac: true }).ra.trangThai, 'mo', 'Mở lại tuyến Hoàn thành tay');
    bam(GVCN, { nhanh: true });
    bang([cha1().xong_boi, cha1().xong_luc.slice(0, 19), cha1().ly_do], [HEAD.userId, tay.xong_luc.slice(0, 19), null], 'Hoàn tác về người và ngày xong cũ');
  }));

  // ---------------------------------------------------------------- Việc 3 · mỗi Case một dòng trong tuyến
  check('42a1-3a · tuyến gửi mỗi Case một dòng đủ người giữ, việc tiếp, hạn; số "Phối hợp x/n" chỉ đếm bước, bỏ hay đóng Case không đổi', thu(() => {
    cham(MT1, 0);
    const so = () => { const x = doc(GVCN); return [x.xong, x.tong]; };
    chay('SAVEPOINT bo'); mo(GVCN, [], ['S']); const boS = so(); chay('ROLLBACK TO bo'); chay('RELEASE bo');
    mo(GVCN);
    const c = doc(GVCN).cha.cases;
    bang(c.map((x: any) => [x.id, x.nguoiGiuId, x.trangThai.startsWith('cho_'), x.tiepMt, !!x.viecTiep?.chu, !!x.viecTiep?.han]), [caseCua('L'), caseCua('S')].map((k) => [k.id, k.owner_user_id, true, null, true, true]), 'dòng Case');
    bang(so(), [0, buoc().filter((x) => x.status === 'pending').length + all('SELECT 1 FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ? AND mp.phan = ?', MT1, 'xep_lich').length], 'số bước');
    bang(boS, so(), 'bỏ một kỹ năng');
    dongCase('L'); bang(so(), boS, 'đóng một Case');
  }));
  check('42a1-3f · mọi PA đã xong mà Case còn mở: dòng Case ghi "Chờ kết quả cuối", không ghi "Xong"; Case đóng mới "Xong"', thu(() => {
    t1(); dongViecCon();
    const L = caseCua('L').id, dongL = () => doc(GVCN).cha.cases.find((c: any) => c.id === L).trangThai;
    chay(`UPDATE case_interventions SET status = 'completed', confirmed_at = ? WHERE case_id = ? AND status != 'cancelled'`, `${TODAY}T03:00:00.000Z`, L);
    chay(`INSERT INTO case_issues (case_id, role, taxonomy_code, observation, created_at) SELECT ?1, 'primary', ?2, 'HV sót số.', ?3 WHERE NOT EXISTS (SELECT 1 FROM case_issues WHERE case_id = ?1 AND role = 'primary')`, L, nhom('listening')[0], `${TODAY}T03:00:00.000Z`); xoaNho();
    bang([dongL(), tt(GVCN)[1], sc.CHU_TT_CASE[dongL()]], ['cho_ket', 2, 'Chờ kết quả cuối'], 'PA xong, Case mở');
    dongCase('L'); bang([dongL(), tt(GVCN)[1]], ['xong', 1], 'Case đóng');
  }));
  check('42a1-3b · "SOS trước": lượt MT liền trước có tuyến; HV lần đầu SOS không có; BPXL không nhận', thu(() => {
    t1();
    assert(!('truoc' in doc(GVCN).cha), `lần đầu SOS: ${JSON.stringify(doc(GVCN).cha.truoc)}`);
    cham(MT2, 1, { L: 1, R: 1, W1: 1, W2: 1, S: 1 }); mo(GVCN, [], [], MT2);
    const cu = doc(GVCN).cha, truoc = { attemptId: MT1, mt: SO1, sos: cu.sos, tuan: KY_TUAN[0] };
    assert(cu.sos, 'dựng: MT trước phải có mức SOS');
    for (const [ten, p] of [['GVCN', GVCN], ['Head', HEAD], ['TVV', loadPrincipal(TVV)]] as [string, any][]) bang(doc(p, MT2).cha.truoc, truoc, ten);
    assert(!('truoc' in doc(GVCN).cha), 'tuyến MT trước không nối tiếp');
    chay(`UPDATE meeting_phan SET phu_trach_id = ? WHERE phan = 'xep_lich' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, BPXL, MT2);
    assert(!JSON.stringify(doc(loadPrincipal(BPXL), MT2)).includes('"truoc"'), 'BPXL thấy SOS trước');
    const kin = JSON.stringify(sc.chaCuaLuot([MT2], loadPrincipal(BPXL)).get(MT2));
    for (const k of ['"truoc"', 'conCase', 'cases']) assert(!kin.includes(k), `việc chính gửi BPXL có ${k}`);
  }));
  check('42a1-3c · khối "Case và phương án" chỉ còn ở việc con; tuyến luôn vẽ dòng Case', () => {
    const kt = ma('web/src/modules/yThuc/KhoiTuyen.tsx'), kv = ma('web/src/modules/congViec/KhungViecChung.tsx');
    assert(!/<KhoiCasePa/.test(kt) && !/anCase/.test(kt), 'KhoiTuyen còn vẽ KhoiCasePa');
    assert(/casePa=\{chaLoai !== 'sos' && !!\(cases\?\.length \|\| xoa\?\.length\) && <KhoiCasePa/.test(kv), 'ThanViec: việc con giữ khối Case, việc chính SOS thì không');
    assert(!/<KhoiCasePa/.test(ma('web/src/modules/congViec/PanelViec.tsx')), 'PanelViec tự vẽ KhoiCasePa');
  });

  // ---------------------------------------------------------------- Việc 4 · mở Case ở đâu cũng thấy tuyến
  const cases: any = await import('../cases/cases.ts');
  check('42a1-4 · Case luôn kèm tuyến: còn thanh Phối hợp cả khi hết bước; lượt không có Phối hợp thì web không gọi', thu(() => {
    t1();
    const thanh = () => { xoaNho(); const x = cases.caseDetail(GVCN, caseCua('L').id); return [x.coTuyenPhoiHop, x.attemptId, x.sosCha && [x.sosCha.attemptId, x.sosCha.attemptNo, x.sosCha.xong === x.sosCha.tong]]; };
    bang(thanh(), [true, MT1, [MT1, SO1, false]], 'còn bước');
    dongViecCon(); bang(thanh(), [true, MT1, [MT1, SO1, true]], 'hết bước');
    const ng = ma('web/src/modules/students/NganCase.tsx'), dong = ng.match(/const luotTuyen = (.*);/)?.[1] ?? '';
    assert(/data\?\.coTuyenPhoiHop && data\.attemptId/.test(dong) && !/trongCot|tuSos/.test(dong), `NganCase: ${dong}`);
  }));

  // ---------------------------------------------------------------- Việc 5 · Đổi bước sau khi mở tuyến
  const db5: any = await import('../yThuc/doiBuocSos.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_DOI_BUOC }: any = await import('./tocDoDuong.ts');
  const CAO = { L: 1, R: 1, W1: 1, W2: 1, S: 1 };   // mức SOS cao nhất: Trao đổi với PH, GVCN gặp HV, họp với GĐCN
  const hopChon = () => { xoaNho(); return cb.xemChon(GVCN, chonId()).buoc.map((b: any) => b.kind).find((k: string) => d.laMeetingCx(k)) as string; };
  const buocKind = (kind: string) => buoc().find((x) => x.kind === kind);
  const doiCua = (p: any) => (doc(p).doiBuoc ?? []) as { id: number; ten: string; trangThai: string; lyDo: string | null; sua: boolean; thang: boolean }[];
  const thay = (p: any = GVCN) => doiCua(p).map((b) => ({ id: b.id, trangThai: b.trangThai }));
  const doi = (p: any, body: object) => goi(p, () => db5.doiBuoc(p, MT1, body)).ra;
  const theBo = () => all(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND hoc_vien_id = ? AND trang_thai = 'cho' ORDER BY id`, sid);
  const KIND = () => { const k = buoc().map((x) => x.kind) as string[]; return { ph: 'talk_family', gap: k.find((x) => !['talk_family'].includes(x) && !d.laMeetingCx(x))!, hop: k.find((x) => d.laMeetingCx(x))! }; };
  /** Cả DB trừ nhật ký, bản ghi đảo và cột `updated_at` (đảo để lại giờ sửa thật). */
  const caDb = () => {
    const ra: Record<string, string[]> = {};
    for (const { name } of all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao')`)) ra[name] = all(`SELECT * FROM "${name}"`).map((r) => JSON.stringify({ ...r, updated_at: undefined })).sort();
    return ra;
  };
  const khacDb = (a: Record<string, string[]>, b: Record<string, string[]>) => Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
    .map((k) => `${k}: mất ${a[k].filter((x) => !b[k].includes(x)).slice(0, 2)} · thêm ${b[k].filter((x) => !a[k].includes(x)).slice(0, 2)}`).join('\n');

  check('42a1-5a · GVCN bỏ một bước và lấy lại một bước đã bỏ trong một lần lưu: một thẻ cho Head, bước lấy lại chạy, hạn từ hôm nay; Hoàn tác trả đúng từng cột', thu(() => {
    cham(MT1, 0, CAO); mo(HEAD, [hopChon()], ['W1']);
    const { gap, hop } = KIND(), g = buocKind(gap), h = buocKind(hop);
    bang([h.status, h.remove_reason_code, theBo().length], ['removed', 'other', 0], 'dựng: họp đã bỏ');
    chay(`UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?`, `${addDays(TODAY, -9)}T03:00:00.000Z`, h.id); xoaNho();
    const caseW1 = doc(GVCN).kyNangBo[0].caseId, truoc = caDb();
    const kq = doi(GVCN, { thay: thay(), bo: [{ id: g.id, lyDo: LY }], lai: [{ id: h.id }, { caseId: caseW1 }] });
    bang([kq.attemptId, kq.choDuyet, kq.hoanTacGiay], [MT1, true, 60], 'trả về');
    bang(theBo().map((y) => [y.doi_tuong_id, y.nguoi_xin, y.ly_do]), [[g.id, GVCN.userId, LY]], 'một thẻ mỗi bước bỏ');
    const h2 = buocKind(hop);
    assert(h2.status === 'pending' && h2.created_at.slice(0, 10) === TODAY && all(`SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, h.id).length >= 1, `bước lấy lại: ${JSON.stringify(h2)}`);
    assert(one('SELECT chon_sos, status FROM sos_cases WHERE id = ?', caseW1).status !== 'done', 'kỹ năng lấy lại chưa chạy');
    bang(doiCua(GVCN).map((b) => [b.id, b.trangThai, b.sua]), buoc().map((x) => [x.id, x.id === g.id ? 'cho' : 'mo', x.id === g.id || x.id === h.id]), 'bước sau khi lưu');
    bang(loiCua(() => goi(HEAD, () => db5.hoanTacDoiBuoc(HEAD, MT1)))?.status, 409, 'người khác hoàn tác');
    goi(GVCN, () => db5.hoanTacDoiBuoc(GVCN, MT1));
    const k = khacDb(truoc, caDb()); assert(!k, `Hoàn tác còn khác:\n${k}`);
    bang(loiCua(() => goi(GVCN, () => db5.hoanTacDoiBuoc(GVCN, MT1)))?.status, 409, 'hoàn tác lần hai');
  }));
  check('42a1-5b · một mục lỗi thì không ghi mục nào; bước lạ, gửi hai lần, đã xong thì 400; tuyến đã đổi thì 409', thu(() => {
    cham(MT1, 0, CAO); mo(HEAD, [hopChon()]);
    const { gap, hop, ph } = KIND(), g = buocKind(gap), h = buocKind(hop), dang = caseCua('L').id, nay = thay();
    const truoc = caDb();
    for (const [ten, body, ma] of [
      ['lý do quá ngắn', { thay: nay, bo: [{ id: g.id, lyDo: 'ab' }], lai: [{ id: h.id }] }, 400],
      ['mục sau là Case đang chạy', { thay: nay, bo: [], lai: [{ id: h.id }, { caseId: dang }] }, 409],
      ['mục sau người này không bỏ được', { thay: nay, lai: [{ id: h.id }], bo: [{ id: buocKind(ph).id, lyDo: LY }] }, 403],
      ['bước lạ', { thay: nay, bo: [{ id: 999999, lyDo: LY }], lai: [] }, 400],
      ['gửi hai lần', { thay: nay, bo: [], lai: [{ id: h.id }, { id: h.id }] }, 400],
      ['bỏ bước đã bỏ', { thay: nay, bo: [{ id: h.id, lyDo: LY }], lai: [] }, 400],
      ['không đổi gì', { thay: nay, bo: [], lai: [] }, 400],
      ['thiếu bản đang xem', { bo: [{ id: g.id, lyDo: LY }] }, 400],
      ['tuyến vừa đổi', { thay: nay.map((x) => (x.id === g.id ? { ...x, trangThai: 'xong' } : x)), bo: [], lai: [{ id: h.id }] }, 409],
    ] as [string, object, number][]) {
      const e = loiCua(() => doi(GVCN, body)); assert(e?.status === ma, `${ten}: ${e?.status} ${e?.message ?? e} ≠ ${ma}`);
      const k = khacDb(truoc, caDb()); assert(!k, `${ten}: đã ghi\n${k}`);
    }
    chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`, TODAY, g.id); xoaNho();
    bang(loiCua(() => doi(GVCN, { thay: thay(), bo: [{ id: g.id, lyDo: LY }], lai: [] }))?.status, 400, 'bước đã xong');
    bang(doiCua(GVCN).find((b) => b.id === g.id)!.sua, false, 'bước đã xong không có ô tích');
  }));
  check('42a1-5c · quyền: GV bộ môn, TVV, BPXL, GVCN lớp khác 403; Head bỏ thẳng, không thẻ; GVCN không bỏ được Trao đổi với PH của TVV; BPXL không thấy phần Đổi bước', thu(() => {
    cham(MT1, 0, CAO); mo(GVCN);
    const { gap, ph } = KIND(), g = buocKind(gap), v = buocKind(ph), nay = thay();
    const gvcnKhac = loadPrincipal(one(`SELECT ta.user_id AS u FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.is_core = 1 AND ta.status = 'active' AND c.branch_id = ?1 AND c.id != ?2
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments x WHERE x.user_id = ta.user_id AND x.class_id = ?2 AND x.status = 'active') AND (SELECT COUNT(*) FROM user_roles r WHERE r.user_id = ta.user_id AND r.status = 'active') = 1 LIMIT 1`, cnLop, lop).u);
    for (const [ten, p] of [['GV bộ môn', P.sTeacher], ['TVV', loadPrincipal(TVV)], ['BPXL', loadPrincipal(BPXL)], ['GVCN lớp khác', gvcnKhac]] as [string, any][]) {
      const e = loiCua(() => doi(p, { thay: nay, bo: [{ id: g.id, lyDo: LY }], lai: [] })); assert(e?.status === 403, `${ten}: ${e?.status} ${e?.message ?? e}`);
      const x = loiCua(() => assert(!JSON.stringify(doc(p)).includes('doiBuoc'), `${ten} nhận phần Đổi bước`)); assert(!x || x.status, x?.message);
    }
    bang(doiCua(GVCN).map((b) => [b.id, b.sua, b.thang]), buoc().map((x) => [x.id, x.id !== v.id, false]), 'GVCN: ô tích từng bước');
    bang(doiCua(HEAD).every((b) => b.sua && b.thang), true, 'Head: bỏ thẳng mọi bước');
    const truoc = caDb();
    const kq = doi(HEAD, { thay: thay(HEAD), bo: [{ id: g.id, lyDo: LY }, { id: v.id, lyDo: LY }], lai: [] });
    bang([kq.choDuyet, theBo().length, buocKind(gap).status, buocKind(ph).status, one('SELECT trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ?', v.id).trang_thai], [false, 0, 'removed', 'removed', 'bo'], 'Head bỏ');
    goi(HEAD, () => db5.hoanTacDoiBuoc(HEAD, MT1));
    const k = khacDb(truoc, caDb()); assert(!k, `Head hoàn tác còn khác:\n${k}`);
    /* Bỏ cả hai rồi lấy lại: Trao đổi với PH về đúng việc cũ của TVV. */
    doi(HEAD, { thay: thay(HEAD), bo: [{ id: v.id, lyDo: LY }], lai: [] });
    bang(doiCua(GVCN).find((b) => b.id === v.id), { id: v.id, ten: doiCua(GVCN).find((b) => b.id === v.id)!.ten, trangThai: 'bo', lyDo: LY, han: null, sua: false, thang: false }, 'GVCN thấy bước Head bỏ, không ô tích');
    doi(HEAD, { thay: thay(HEAD), bo: [], lai: [{ id: v.id }] });
    bang([buocKind(ph).status, one('SELECT trang_thai FROM viec_bao_ph WHERE phoi_hop_id = ?', v.id).trang_thai], ['pending', 'mo'], 'Head lấy lại');
  }));
  check('42a1-5f · bỏ họp ở Đổi bước: hai phần của họp ghi đúng lý do; BPXL, Lead BPXL không nhận lý do bỏ', thu(() => {
    cham(MT1, 0, CAO); mo(GVCN);
    const { gap, hop } = KIND(), g = buocKind(gap), h = buocKind(hop);
    chay(`UPDATE meeting_phan SET phu_trach_id = ? WHERE phan = 'xep_lich' AND phoi_hop_id = ?`, BPXL, h.id); xoaNho();
    doi(HEAD, { thay: thay(HEAD), bo: [{ id: g.id, lyDo: LY }, { id: h.id, lyDo: LY }], lai: [] });
    const ct = (p: any) => doc(p).buoc.filter((b: any) => b.trangThai === 'bo').map((b: any) => b.chiTiet);
    bang([...new Set(ct(GVCN))], [`Đã bỏ · ${LY}`], 'GVCN: lý do từng bước đã bỏ');
    assert(ct(GVCN).length === 3, `dựng: ${JSON.stringify(ct(GVCN))}`);
    for (const lead of [false, true]) {
      if (lead) { chay(`UPDATE user_roles SET branch_id = NULL WHERE user_id = ? AND status = 'active'`, BPXL); xoaNho(); }   // Lead BPXL = BPXL toàn hệ thống (N76)
      const p = loadPrincipal(BPXL);
      const s = JSON.stringify(doc(p));
      assert(ct(p).length === 3 && ct(p).every((x: any) => x === 'Đã bỏ'), `${lead ? 'Lead BPXL' : 'BPXL'}: ${JSON.stringify(ct(p))}`);
      for (const x of ['conCase', 'cases', 'kyNang', 'doiBuoc', 'istening', 'peaking', LY]) assert(!s.includes(x), `${lead ? 'Lead BPXL' : 'BPXL'} thấy "${x}"`);
    }
  }));
  check('42a1-5d · lấy lại phần đang chờ Head: rút đúng thẻ của mình; thẻ "Bỏ bước SOS" lúc mở tuyến chỉ bớt mục đó; người khác gửi thì không rút hộ; có người làm rồi thì không hoàn tác', thu(() => {
    cham(MT1, 0, CAO);
    mo(GVCN, [hopChon()], ['W1']);
    const { gap, hop: hopK } = KIND(), g = buocKind(gap), h = buocKind(hopK), theMo = () => one(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND hoc_vien_id = ? ORDER BY id DESC LIMIT 1`, sid);
    bang([theMo().trang_thai, doiCua(GVCN).find((b) => b.id === h.id)?.trangThai, doiCua(GVCN).find((b) => b.id === h.id)?.lyDo], ['cho', 'cho', LY], 'dựng thẻ lúc mở');
    doi(GVCN, { thay: thay(), bo: [{ id: g.id, lyDo: LY }], lai: [{ id: h.id }] });
    bang([theMo().trang_thai, JSON.parse(theMo().du_lieu).buoc.length, JSON.parse(theMo().du_lieu).kyNang.length, buocKind(hopK).status], ['cho', 0, 1, 'pending'], 'thẻ lúc mở chỉ bớt mục lấy lại');
    bang(doiCua(HEAD).find((b) => b.id === g.id)!.sua, false, 'Head không rút hộ thẻ GVCN');
    bang(loiCua(() => doi(HEAD, { thay: thay(HEAD), bo: [], lai: [{ id: g.id }] }))?.status, 403, 'Head rút hộ');
    const theG = theBo()[0];
    doi(GVCN, { thay: thay(), bo: [], lai: [{ id: g.id }] });
    bang([theBo().length, one('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', theG.id).trang_thai, buocKind(gap).status], [0, 'tu_dong', 'pending'], 'rút thẻ của mình');
    goi(GVCN, () => db5.hoanTacDoiBuoc(GVCN, MT1));
    bang(theBo().map((y) => y.id), [theG.id], 'Hoàn tác: thẻ về chờ duyệt');
    /* Head đã quyết trong lúc đó: không hoàn tác đè. */
    doi(GVCN, { thay: thay(), bo: [], lai: [{ id: g.id }] }); doi(GVCN, { thay: thay(), bo: [{ id: g.id, lyDo: LY }], lai: [] });
    goi(HEAD, () => yc.duyetYeuCau(HEAD, theBo()[0].id));
    bang(loiCua(() => goi(GVCN, () => db5.hoanTacDoiBuoc(GVCN, MT1)))?.status, 409, 'Head đã duyệt');
  }));
  check('42a1-5e · tốc độ (trần `TRAN_DOI_BUOC`): đổi 1 mục, 4 mục, Hoàn tác; web: ⋯ "Đổi bước", "Sửa" ở dòng chờ duyệt, không gọi thêm để mở khung', thu(() => {
    const dem = (fn: () => unknown) => { xoaNho(); return chayTrongRequest('POST', () => { const c = soCauSql(); fn(); return soCauSql() - c; }) as number; };
    cham(MT1, 0, CAO); mo(HEAD, [hopChon()], ['W1', 'L']);
    const { gap, hop } = KIND(), g = buocKind(gap).id, h = buocKind(hop).id, kn = doc(GVCN).kyNangBo.map((k: any) => k.caseId);
    const t1 = thay(), mot = dem(() => db5.doiBuoc(GVCN, MT1, { thay: t1, bo: [{ id: g, lyDo: LY }], lai: [] })), hoan = dem(() => db5.hoanTacDoiBuoc(GVCN, MT1));
    const t4 = thay(), bon = dem(() => db5.doiBuoc(GVCN, MT1, { thay: t4, bo: [{ id: g, lyDo: LY }], lai: [{ id: h }, { caseId: kn[0] }, { caseId: kn[1] }] }));
    console.log(`    đo: đổi 1 mục ${mot} câu · 4 mục ${bon} câu · Hoàn tác ${hoan} câu`);
    assert(mot <= TRAN_DOI_BUOC.mot && bon <= TRAN_DOI_BUOC.bon && hoan <= TRAN_DOI_BUOC.hoanTac, `1 mục ${mot} · 4 mục ${bon} · Hoàn tác ${hoan}`);
    const pn = ma('web/src/modules/congViec/PanelViec.tsx'), kh = ma('web/src/modules/yThuc/KhoiChonBuoc.tsx'), doiKh = kh.slice(kh.indexOf('export function useDoiBuoc'));
    assert(pn.includes('<MucDoiBuoc d={doi} />') && /onSua=\{doi\.co \? doi\.mo : undefined\}/.test(pn) && !/useApi/.test(doiKh), 'web chưa nối Đổi bước, hoặc gọi thêm khi mở khung');
  }));

  // ---------------------------------------------------------------- Việc 6 · SOS mới, PA cùng loại chỉ xác nhận
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const paCua = (id: number) => all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', id), paCho = (id: number) => paCua(id).find((x) => x.preset === 1 && x.status === 'planned' && !x.confirmed_at);
  const lsPa = (id: number) => all(`SELECT new_value AS v FROM sos_case_history WHERE case_id = ? AND field = 'chon_pa' ORDER BY id`, id).map((x) => x.v as string);
  const caseDt = (p: any, id: number) => { xoaNho(); return cases.caseDetail(p, id).interventions.find((x: any) => x.chonPa)?.chonPa ?? null; };
  /** Case L có PA quy chế đang chạy từ lượt một, lượt hai lại lên SOS → PA chạy `cu`, PA chờ `q`. */
  const sosMoi = (o1: object, o2: object) => {
    cham(MT1, 0, o1); mo(HEAD);
    const id = caseCua('L').id as number;
    goi(HEAD, () => sosAuto.xacNhanPaQuyChe(HEAD, paCho(id).id, { description: 'Tập trung dạng điền từ, nghe chép 20 phút mỗi ngày.' }));
    cham(MT2, 1, o2); mo(HEAD, [], [], MT2);
    xoaNho();
    return { id, cu: paCua(id).find((x) => x.status === 'started'), q: paCho(id) };
  };
  const NX = 'Đã quen dạng điền từ, còn sai chính tả.';
  check('42a1-6a · SOS mới, quy chế cùng loại PA đang chạy: xác nhận kèm nhận xét thì xong ngay, không thẻ Head; PA cũ chạy tới mốc mới, PA chờ khép, lịch sử Case có nhận xét; Hoàn tác về như trước', thu(() => {
    const { id, cu, q } = sosMoi(CAO, CAO);
    assert(cu && q && cu.kind === q.kind, `dựng: ${JSON.stringify(paCua(id).map((x) => [x.kind, x.status, x.preset]))}`);
    bang(caseDt(HEAD, id).canHead, false, 'cùng loại');
    for (const [ten, nx] of [['quá dài', 'x'.repeat(10_001)], ['không phải chữ', { a: 1 }]] as [string, unknown][]) assert(loiCua(() => sosAuto.giuPaGv(HEAD, q.id, { nhanXet: nx }))?.status === 400, `nhận xét ${ten}`);
    const truoc = caDb();
    goi(HEAD, () => sosAuto.giuPaGv(HEAD, q.id, { nhanXet: `  ${NX} ` }));
    const cu2 = one('SELECT * FROM case_interventions WHERE id = ?', cu.id), q2 = one('SELECT * FROM case_interventions WHERE id = ?', q.id);
    bang([all(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND doi_tuong_id = ?`, q.id).length, cu2.status, cu2.moc_tu_luot, q2.status, q2.closed_reason], [0, 'started', MT2, 'completed', 'doi_pa'], 'sau khi xác nhận');
    const dong = lsPa(id).at(-1)!;
    assert(new RegExp(`^Giữ .+ · MT${SO2} SOS \\d · ${NX}$`).test(dong), `lịch sử: ${dong}`);
    const tach = new RegExp(/const tachChonPa = [^\n]*const m = \/(.+)\/\.exec\(x\)/.exec(ma('web/src/modules/cases/CasePanel.tsx'))![1]);
    bang([tach.exec(dong)?.[2], tach.exec(`${dong}\n**dòng hai** · MT9 SOS 1 · x`)?.[2], tach.exec(dong.slice(0, -NX.length - 3))], [NX, `${NX}\n**dòng hai** · MT9 SOS 1 · x`, null], 'web tách nhận xét khỏi dòng lịch sử');
    goi(HEAD, () => sosAuto.hoanTacXacNhanPa(HEAD, q.id));
    const k = khacDb(truoc, caDb()); assert(!k, `Hoàn tác còn khác:\n${k}`);
    goi(HEAD, () => sosAuto.giuPaGv(HEAD, q.id, {}));
    assert(/ SOS \d$/.test(lsPa(id).at(-1)!), `không nhận xét: ${lsPa(id).at(-1)}`);
  }));
  check('42a1-6b · quy chế khác loại: vẫn một thẻ Head, lý do giữ nguyên; chỉ có nhận xét (PA vừa đổi ở nơi khác) thì nhận xét thành lý do, không mất chữ', () => {
    for (const [than, ly] of [[{ lyDo: LY, nhanXet: NX }, LY], [{ nhanXet: NX }, NX]] as [object, string][]) thu(() => {
      const { id, q } = sosMoi({}, CAO);
      bang(caseDt(HEAD, id).canHead, true, `khác loại (${paCua(id).map((x) => x.kind)})`);
      goi(HEAD, () => sosAuto.giuPaGv(HEAD, q.id, than));
      bang(all(`SELECT ly_do FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND trang_thai = 'cho' AND doi_tuong_id = ?`, q.id).map((x) => x.ly_do), [ly], 'thẻ Head');
    })();
  });
  check('42a1-6h · N520: quy chế cùng loại PA đang chạy thì việc tên "Xác nhận PA" ở Công việc, hồ sơ, việc đã xong; khác loại vẫn "Chọn PA"; web không còn chữ "SOS mới"', () => {
    for (const [o1, o2, ten] of [[CAO, CAO, 'Xác nhận PA'], [{}, CAO, 'Chọn PA']] as [object, object, string][]) thu(() => {
      const { id, q } = sosMoi(o1, o2), chu = one('SELECT owner_user_id AS u FROM sos_cases WHERE id = ?', id).u;
      const p = loadPrincipal(chu), v = goi(p, () => myWork(p, {} as any)).ra as any, ds = v.items.flatMap((x: any) => [x, ...(x.con ?? [])]).filter((x: any) => x.key === `xnpa:${q.id}`);
      assert(ds.length === 1 && ds[0].tieuDe.startsWith(`${ten} · `) && ds[0].chonPa === true && !!ds[0].paCungLoai === (ten === 'Xác nhận PA'), `${ten}: ${JSON.stringify(ds.map((x: any) => [x.tieuDe, x.statusLabel, x.paCungLoai]))}`);
      const c = goi(HEAD, () => cases.caseDetail(HEAD, id)).ra as any;
      assert(JSON.stringify([c.viecTiep, c.trangThai ?? c.v4 ?? null]).includes(`${ten} `), `việc tiếp: ${JSON.stringify(c.viecTiep)}`);
    })();
    assert(!/t\('SOS mới'\)/.test(ma('web/src/modules/yThuc/CaseSosControls.tsx') + ma('web/src/modules/cases/CasePanel.tsx')), 'còn chữ "SOS mới"');
    assert(ma('web/src/modules/students/NganCase.tsx').includes("!viec ? (moXn ? t('Xác nhận PA') : null)"), 'mở từ Tuyến: tiêu đề là tên việc');
  });
  check('42a2-k1 · PA đang chờ Head duyệt Kết thúc mà GV "Xác nhận, chạy tiếp": thẻ tự rút cùng lúc, Head không duyệt được nữa, PA chạy; Hoàn tác trả thẻ đúng từng cột; đã gửi thẻ mới hoặc PA đã khép thì không trả', thu(() => {
    const { cu, q } = sosMoi(CAO, CAO);
    goi(GVCN, () => cases.ketThucPaQuyChe(GVCN, cu.id, { lyDo: 'HV xin dừng để ôn thi học kỳ' }));
    const the = () => all(`SELECT id, trang_thai, ly_do_dong, nguoi_duyet FROM yeu_cau_duyet WHERE loai = 'ket_thuc_pa' AND doi_tuong_id = ? ORDER BY id`, cu.id);
    const t0 = the(); bang(t0.map((x) => x.trang_thai), ['cho'], 'dựng: thẻ chờ Head');
    const truoc = caDb();
    goi(HEAD, () => sosAuto.giuPaGv(HEAD, q.id, {}));
    bang(the().map((x) => [x.trang_thai, x.ly_do_dong, x.nguoi_duyet]), [['tu_dong', 'GV xác nhận PA chạy tiếp', HEAD.userId]], 'thẻ tự rút');
    bang(one('SELECT status AS s FROM case_interventions WHERE id = ?', cu.id).s, 'started', 'PA chạy tiếp');
    assert(loiCua(() => yc.duyetYeuCau(HEAD, t0[0].id)), 'Head còn duyệt được thẻ đã rút');
    bang(one('SELECT status AS s FROM case_interventions WHERE id = ?', cu.id).s, 'started', 'PA vẫn chạy');
    goi(HEAD, () => sosAuto.hoanTacXacNhanPa(HEAD, q.id));
    const k = khacDb(truoc, caDb()); assert(!k, `Hoàn tác còn khác:\n${k}`);
  }));
  check('42a2-k2 · Hoàn tác xác nhận khi GV đã gửi thẻ Kết thúc mới, hoặc PA đã khép: không dựng lại thẻ cũ', () => {
    for (const [kieu, con] of [['thẻ mới', ['tu_dong', 'cho']], ['PA đã khép', ['tu_dong']]] as [string, string[]][]) thu(() => {
      const { cu, q } = sosMoi(CAO, CAO), xin = (lyDo: string) => goi(GVCN, () => cases.ketThucPaQuyChe(GVCN, cu.id, { lyDo }));
      xin('HV xin dừng để ôn thi học kỳ');
      goi(HEAD, () => sosAuto.giuPaGv(HEAD, q.id, {}));
      /* PA chưa tới mốc thì không nằm trong `paDoi` nên thay đổi sau đó không chặn Hoàn tác. */
      const nk = one(`SELECT id, after_json AS a FROM audit_logs WHERE entity_type = 'case_intervention' AND entity_id = ? AND action = 'case.preset.confirm' ORDER BY id DESC`, q.id);
      chay('UPDATE audit_logs SET after_json = ? WHERE id = ?', JSON.stringify({ ...JSON.parse(nk.a), paDoi: [] }), nk.id);
      if (kieu === 'thẻ mới') xin('HV xin dừng lần nữa vì trùng lịch'); else chay(`UPDATE case_interventions SET status = 'completed' WHERE id = ?`, cu.id);
      goi(HEAD, () => sosAuto.hoanTacXacNhanPa(HEAD, q.id));
      bang(all(`SELECT trang_thai AS s FROM yeu_cau_duyet WHERE loai = 'ket_thuc_pa' AND doi_tuong_id = ? ORDER BY id`, cu.id).map((x) => x.s), con, kieu);
    })();
  });
  check('42a1-6c · web: khung xác nhận chỉ khi cùng loại và chưa bấm "Đổi phương án"; hai ô chữ là nháp riêng', () => {
    const w = ma('web/src/modules/yThuc/CaseSosControls.tsx');
    assert(ma('web/src/modules/yThuc/KhoiChonPa.tsx').includes('!!iv.chonPa && !iv.chonPa.canHead') && w.includes('const cungLoai = chiXacNhanPa(pa) && !doiPa;') && w.includes('{cp && chiXacNhanPa(pa) && <SosMoi ')
      && w.includes('{cp && o && !cungLoai && <KhoiChonPa ') && w.includes('useNhap(`nhan-xet-ky:${pa.id}`'), 'khung xác nhận PA cùng loại');
    assert(w.includes("<OMau mau={MAU_KET_QUA_PA} soan={t('Nhận xét kỳ này')}") && w.includes('gonMau(nxKy, MAU_KET_QUA_PA)') && !w.includes('value={nxKy} readOnly={busy} onChange={(e)'), 'nhận xét kỳ này: cùng ô soạn với Kết quả PA, nhãn chưa viết gì không gửi');
  });
  check('42a1-6d · web: Case đổi thì tuyến SOS đang mở tải lại; vào Case có PA cùng loại thì phần xác nhận mở sẵn, không lặp quy chế', () => {
    assert(ma('web/src/lib/api.ts').includes("if (prefix === '/cases') invalidate('/tuyen/phoi_hop', luc);"), 'lưu Case phải làm mới tuyến SOS');
    const w = ma('web/src/modules/cases/CasePanel.tsx');
    assert(w.includes("dichMo ? null : paCungLoai;") && w.includes("const viecXn = ttCase === 'xong' && dichMo?.loai !== 'mo-ta';") && w.includes('paChon && !chiXacNhanPa(paChon) ? dongSosMoi('), 'phần xác nhận mở sẵn, mục Case gập');
  });
  check('42a1-6e · web (khung v75): phần xác nhận nằm trong thẻ PA đang chạy (N521), PA chờ không lặp ở danh sách; Tuyến ngay sau Kết luận, trước Bình luận', () => {
    const w = ma('web/src/modules/cases/CasePanel.tsx'), n = ma('web/src/modules/students/NganCase.tsx');
    const thuTu = ['<div className="cs-mach">', '{ketLuan}', '{tuyen && ', '<BinhLuanViec loai="case"'].map((x) => w.indexOf(x));
    assert(thuTu.every((x, i) => x > (thuTu[i - 1] ?? 0)), `thứ tự: ${thuTu}`);
    assert(w.includes('!(x.id === paSos?.id && (x.awaitingConfirmation || theChuaSos))') && w.includes('iv === theChuaSos ? oSos : null') && !w.includes('{paSos && the(paSos, true)}'), 'PA chờ còn lặp ở danh sách');
    assert(w.includes("x.closedReason === 'doi_pa'") && w.includes('&& !daGop(x))'), 'xác nhận xong còn thẻ PA "Xong" thừa');
    assert(/tuyen=\{tuyenCase\.data && <MoCaseTaiCho\.Provider [^\n]*<KhoiTuyen /.test(n) && n.match(/<KhoiTuyen /g)!.length === 1, 'Tuyến vẽ một lần, trong thân Case');
  });
  check('42a1-6i · N521: thân Case bốn bước Case, Phương án, Kết quả, Chốt Case; form và các kỳ đã ghi ở bước Kết quả; một tên "Chốt Case"', () => {
    const w = ma('web/src/modules/cases/CasePanel.tsx'), vt = ['{caseMuc}', '{paMuc}', '{kqMuc}', '{ketLuan}'].map((x) => w.lastIndexOf(x));
    assert(vt.every((x, i) => x > (vt[i - 1] ?? 0)), `thứ tự bước: ${vt}`);
    assert(w.includes('{!formKq && formThan}') && w.includes('{kyDaGhi}{formThan}') && w.includes('</section>, oKq);'), 'form kết quả phải nằm ở bước Kết quả');
    for (const f of ['web/src/modules/cases/CasePanel.tsx', 'web/src/modules/cases/CapNhatTuan.tsx', 'web/src/modules/cases/ThaoTacCase.tsx', 'shared/domain/sosV4.ts', 'shared/domain/paDongBo.ts']) assert(!/(oàn thành|ết thúc) Case/.test(ma(f)), `${f}: còn tên khác của Chốt Case`);
  });
  check('42a1-6f · web: PA cùng loại ghi "Chờ xác nhận PA" ở thẻ kỹ năng, dòng Tuyến, nhãn PA; khác loại vẫn "Chọn PA"; trạng thái máy chủ không đổi', () => {
    const w = ma('web/src/modules/cases/CasePanel.tsx'), k = ma('web/src/modules/congViec/KhoiCasePa.tsx');
    bang(sc.CHU_TT_CASE.cho_chon, 'Chờ chọn PA', 'máy chủ');
    const cung = new Function('cacPa', `return ${/export const cungLoaiPa = \(cacPa[^)]*\): boolean => (.+);/.exec(ma('shared/domain/sos.ts'))![1]}`) as (x: object[]) => boolean;
    bang([[{ loai: 'tutor', cho: false }, { loai: 'tutor', cho: true }], [{ loai: 'self_study', cho: false }, { loai: 'tutor', cho: true }], [{ loai: 'tutor', cho: true }], [{ loai: 'tutor', cho: false }, { loai: 'tutor', cho: false }], []].map(cung), [true, false, false, false, false], 'cùng loại');
    assert(k.includes("k === 'cho_chon' && chiXacNhan ? 'xac_nhan' : k") && ma('web/src/modules/yThuc/KhoiTuyen.tsx').includes('chuTtCase(c.trangThai, cungLoaiPa(c.cacPa), c.choKq)') && ma('web/src/modules/students/NganCase.tsx').includes('chuTtCase(c.trangThai, c.id === data.id ? '), 'thẻ kỹ năng, dòng Tuyến');
    assert(w.includes("iv.chonPa?.canHead ? t('Chọn PA') : t('Xác nhận PA')") && w.includes("(chiXacNhanPa(iv) ? t('Chờ xác nhận PA') : t('Chờ chọn PA'))"), 'nhãn PA');
  });
  check('42a1-6g · web: "Việc này" chỉ cho trình đọc màn hình; tên bước họp ở Chọn bước, Đổi bước ghi gọn "Meeting CX / GĐCN"', () => {
    const w = ma('web/src/modules/yThuc/KhoiTuyen.tsx'), c = ma('web/src/modules/yThuc/KhoiChonBuoc.tsx');
    bang([w.split(`<span className="sr-only"> {t('Việc này')}</span>`).length - 1, (w.match(/t\('Việc này'\)/g) ?? []).length], [2, 2], 'Việc này');
    const dau = new RegExp(/\(\/(\^Meeting .+?)\/\.test\(ten\)/.exec(c)![1]);
    for (const x of ['cx_meeting_student', 'cx_meeting_family'] as const) assert(dau.test(d.NHAN_VIEC_GOC[x]), `tên gốc ${x}: ${d.NHAN_VIEC_GOC[x]}`);
    bang((c.match(/ten: tenBuoc\(b\.ten\)/g) ?? []).length, 2, 'hai khung cùng một tên');
  });

  // ---------------------------------------------------------------- PTA rà
  check('42a1-7a · Hoàn tác "Mở lại" sau khi tuyến có bước mới (lấy lại bước đã bỏ): 409, bước đang chờ không bị khép, tuyến không đóng', thu(() => {
    cham(MT1, 0, CAO);
    const gap = cb.xemChon(GVCN, chonId()).buoc.map((b: any) => b.kind).find((k: string) => k !== 'talk_family' && !d.laMeetingCx(k)) as string;
    mo(HEAD, [gap]); dongViecCon();
    bang(tt(GVCN)[0], 'tu_xong', 'dựng: hết bước');
    bam(GVCN, { hoanTac: true });
    doi(HEAD, { thay: thay(HEAD), bo: [], lai: [{ id: buocKind(gap).id }] });
    const truoc = caDb();
    for (const p of [GVCN, HEAD]) bang(loiCua(() => bam(p, { nhanh: true }))?.status, 409, 'Hoàn tác "Mở lại" khi còn bước chờ');
    const k = khacDb(truoc, caDb()); assert(!k, `bị 409 mà vẫn ghi:\n${k}`);
    bang([buocKind(gap).status, tt(GVCN)[0]], ['pending', 'mo'], 'bước vừa lấy lại');
  }));
  check('42a1-7c · họp xin bỏ ngay lúc mở tuyến: người giữ bước là BPXL thì không nhận lý do, Đang theo dõi cũng vậy', thu(() => {
    cham(MT1, 0, CAO); mo(GVCN, [hopChon()]);
    const the = one(`SELECT du_lieu FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND hoc_vien_id = ? AND trang_thai = 'cho'`, sid);
    const p = loadPrincipal(JSON.parse(the.du_lieu).buoc[0].nguoi.id);
    assert(p.roleKeys.includes('scheduler'), `dựng: người giữ bước họp phải là BPXL (${p.roleKeys})`);
    const s = JSON.stringify([doc(p), tuyen.dungTuyenLo(p, [{ loai: 'phoi_hop', khoa: String(MT1) }])]);
    assert(!s.includes(LY), `thấy lý do: …${s.slice(Math.max(0, s.indexOf(LY) - 200), s.indexOf(LY) + 60)}`);
    assert(JSON.stringify(doc(GVCN)).includes(`"lyDo":"${LY}"`), 'GVCN vẫn thấy lý do đang chờ duyệt');
  }));
  check('42a1-7d · Hoàn tác Đổi bước gửi hai lần (bấm đúp, mạng gửi lại): chỉ hoàn tác lần đổi cuối, lần đổi trước đó giữ nguyên', thu(() => {
    cham(MT1, 0, CAO); mo(HEAD);
    const { gap, hop } = KIND();
    doi(HEAD, { thay: thay(HEAD), bo: [{ id: buocKind(gap).id, lyDo: LY }], lai: [] }); doi(HEAD, { thay: thay(HEAD), bo: [{ id: buocKind(hop).id, lyDo: LY }], lai: [] });
    goi(HEAD, () => db5.hoanTacDoiBuoc(HEAD, MT1));
    bang([loiCua(() => goi(HEAD, () => db5.hoanTacDoiBuoc(HEAD, MT1)))?.status, buocKind(gap).status, buocKind(hop).status], [409, 'removed', 'pending'], 'hoàn tác lần hai');
    doi(HEAD, { thay: thay(HEAD), bo: [], lai: [{ id: buocKind(gap).id }] }); goi(HEAD, () => db5.hoanTacDoiBuoc(HEAD, MT1));
    bang(buocKind(gap).status, 'removed', 'đổi tiếp rồi vẫn hoàn tác được');
  }));
  const { createApp }: any = await import('../app.ts');
  await t.checkAsync('42a1-7b · API thật: BPXL, Lead BPXL không nhận lý do bỏ, Case ở mọi đường đọc; tuyến, việc, bình luận không có tên kỹ năng', async () => {
    const RIENG = 'Lý do riêng tư ZQX';
    ph.TU_CHON.bat = false; xoaNho();
    cham(MT1, 0, CAO); mo(GVCN);
    const { gap, hop } = KIND(), g = buocKind(gap), h = buocKind(hop);
    const xep = one(`SELECT id FROM meeting_phan WHERE phan = 'xep_lich' AND phoi_hop_id = ?`, h.id).id, kq = one(`SELECT id FROM meeting_phan WHERE phan = 'ket_qua' AND phoi_hop_id = ?`, h.id).id;
    chay('UPDATE meeting_phan SET phu_trach_id = ? WHERE id = ?', BPXL, xep); xoaNho();
    const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
    const quet = async (luc: string) => {
      const res = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: BPXL }) });
      const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0], lo: string[] = [];
      const bp = all('SELECT v.id FROM viec_bao_ph v WHERE v.phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)', MT1).map((x) => x.id);
      const tep = await fetch(`${goc}/attachments?ownerType=gv_sos&ownerId=${MT1}`, { headers: { cookie } });
      if (tep.status !== 403) lo.push(`tệp ở Mô tả, Kết quả việc chính: ${tep.status}`);   // chữ của hai ô này đã ẩn với BPXL (PR-C)
      const T = `/tuyen/phoi_hop/${MT1}`, mo200 = new Set<string>();
      for (const u of [T, '/my-work', '/my-work/theo-doi', '/my-work/vua-xong', '/my-work/da-xong', '/notifications', `/giao-viec/meeting/${xep}`, `/giao-viec/meeting/${kq}`, `/giao-viec/phoi_hop/${g.id}`, `/giao-viec/phoi_hop/${h.id}`,
        `${T}/viec/meeting/${xep}`, `${T}/viec/meeting/${kq}`, `${T}/viec/phoi_hop/${g.id}`, `${T}/viec/phoi_hop/${h.id}`, ...bp.flatMap((x) => [`${T}/viec/bao_ph/${x}`, `/y-thuc/bao-ph/${x}`]), `/phoi-hop-sos/${h.id}/meeting`, `/phoi-hop-sos/${chonId()}/chon-buoc`,
        `/students/${sid}`, `/students/${sid}/phoi-hop-sos`, `/classes/${lop}/phoi-hop-sos`, `/students/${sid}/y-thuc`, `/students/${sid}/lich-su-sua`, `/lich-su?loai=hv&id=${sid}`, `/binh-luan/sos/${MT1}`, `/binh-luan/meeting/${xep}`, `/binh-luan/phoi_hop/${g.id}`,
        `/cases/${caseCua('L').id}`, `/cases?studentId=${sid}`, `/classes/${lop}/viec-da-xong`, `/meeting/board`, ...theBo().map((y) => `/yeu-cau/${y.id}`)]) {
        const r = await fetch(goc + u, { headers: { cookie } }), s = await r.text(); if (r.status === 200) mo200.add(u.split('/')[1]);
        for (const x of [RIENG, '"conCase"', '"cases":[{', '"doiBuoc"', '"kyNangBo"', ...(/^\/(tuyen|giao-viec|binh-luan|my-work|phoi-hop-sos)/.test(u) ? ['istening', 'peaking'] : [])]) if (r.status === 200 && s.includes(x)) lo.push(`${u}: "${x}" …${s.slice(Math.max(0, s.indexOf(x) - 160), s.indexOf(x) + 50)}…`);
      }
      for (const x of ['tuyen', 'giao-viec', 'notifications', 'students']) assert(mo200.has(x), `${luc}: BPXL không mở được đường /${x} nào nên phép không đo gì`);
      if (lo.length) loLy.push(`[${luc}]\n        ${lo.join('\n        ')}`);
    };
    const loLy: string[] = [];
    try {
      doi(GVCN, { thay: thay(), bo: [{ id: g.id, lyDo: RIENG }, { id: h.id, lyDo: RIENG }], lai: [] }); await quet('chờ Head duyệt bỏ');
      for (const y of theBo()) goi(HEAD, () => yc.duyetYeuCau(HEAD, y.id)); await quet('Head đã duyệt bỏ');
      chay(`UPDATE user_roles SET branch_id = NULL WHERE user_id = ? AND status = 'active'`, BPXL); xoaNho(); await quet('Lead BPXL');
    } finally { may.close(); ph.TU_CHON.bat = true; }
    assert(!loLy.length, loLy.join('\n      '));
  });
}
