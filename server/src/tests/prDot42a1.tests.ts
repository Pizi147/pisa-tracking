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
    bang([n.loai, d.cauDong(d.gopTin([{ ...n, ten_hv: ten.slice(6), student_id: sid }], true)[0], TODAY, '08:00').dau.map((x: any) => x.chu).join('')], ['xong', 'Phối hợp SOS đã xong'], 'câu ở chuông');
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
      bang(loiCua(() => bam(HEAD, { nhanh: true }))?.status, 409, `${luot}: người khác hoàn tác`);
      bang(loiCua(() => bam(GVCN, {}))?.status, 409, `${luot}: chính người đó bấm Hoàn thành`);
      assert(anh('viec_sos_cha', 'viec_giao_lan') === giua, 'bị 409 mà vẫn ghi');
      bang(bam(GVCN, { nhanh: true }).ra.trangThai, 'tu_xong', `Hoàn tác ${luot}`);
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
    assert(/casePa=\{chaLoai !== 'sos' && !!cases\?\.length && <KhoiCasePa/.test(kv), 'ThanViec: việc con giữ khối Case, việc chính SOS thì không');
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
}
