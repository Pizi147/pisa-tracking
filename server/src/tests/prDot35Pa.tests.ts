/**
 * ĐỢT 35a (chủ SP 25/12): PA ĐANG CHẠY ghi kết quả 4 tuần một lần. Lần đang nợ giữ hạn cũ (M = `ky_4_tuan_tu`), từ kỳ sau 4 tuần, hạn thứ Năm.
 */

/** Hàm thuần (không DB). `nguon` = nguồn bản hạn đặt lại sau mỗi ca. */
export function kiemHamHan35a(t: any, d: any, han: any, nguon: (() => any) | null = null) {
  const { check, assert } = t;
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const goc = han.HAN_MAC_DINH_GOC;
  /** Như DB thật, lên bản 26/12/26: gốc (thứ Ba) · Đợt 10 (thứ Năm) · Đợt 33b (4 tuần từ 27/12). */
  const BAN = [{ id: 1, tu: '', v: goc }, { id: 2, tu: '2026-12-23', v: { ...goc, ghi_kq_pa: { kyTuan: 2, thu: 5 } } }, { id: 3, tu: '2026-12-27', v: { ...goc, ghi_kq_pa: { kyTuan: 4, thu: 5 } } }];
  const voiBan = (fn: () => void) => () => { han.datNguonHan(() => BAN); try { fn(); } finally { han.datNguonHan(nguon); } };
  const BD = '2026-12-07', M = '2027-01-05';   // hạn cũ thứ Ba: 22/12, 05/01, 19/01
  const iv = (x: any = {}) => ({ action_due: M, started_date: BD, cycle_started_on: BD, so_buoi: null, followup_due: null, preset: 1, closed_reason: null, moc_quy_che: 'until_next_mt',
    kind: 'self_study', ky_4_tuan_tu: M, ...x });

  check('35a-1 · Hạn ≤ M theo lưới 2 tuần cũ, sau M là thứ Năm 4 tuần một lần; hạn lệch lưới vì xếp bù thì M thắng', voiBan(() => {
    for (const [sau, m, cho] of [[null, M, '2026-12-22'], ['2026-12-22', M, M], [M, M, '2027-02-04'], ['2027-02-04', M, '2027-03-04'], ['2026-12-29', '2026-12-31', '2026-12-31'], ['2026-12-31', '2026-12-31', '2027-01-28']] as const) {
      bang(d.hanKyGhiKetQua(BD, sau, 5, null, m), cho, `sau ${sau}, M ${m}`);
    }
  }));

  check('35a-2 · Không M, PA 1 buổi, PA đã là kỳ 4 tuần: y như trước', voiBan(() => {
    bang(d.hanKyGhiKetQua(BD, M, 5), '2027-01-19', 'không M');
    bang(d.hanKyGhiKetQua(BD, '2026-12-15', 1, null, M), d.hanKyGhiKetQua(BD, '2026-12-15', 1), '1 buổi');
    for (const sau of [null, '2027-02-04', '2027-03-20']) bang(d.hanKyGhiKetQua('2027-01-04', sau, 5, '2027-02-14', '2027-01-20'), d.hanKyGhiKetQua('2027-01-04', sau, 5, '2027-02-14'), `kỳ 4 tuần, sau ${sau}`);
  }));

  check('35a-3 · Kỳ cuối gộp theo mốc như PA mới; mốc không muộn hơn M thì không gộp', voiBan(() => {
    for (const [moc, cho] of [['2027-01-10', '2027-01-14'], ['2027-02-07', '2027-02-11'], ['2027-02-14', '2027-02-18'], ['2027-02-21', '2027-02-04'], [M, '2027-02-04'], ['2026-12-20', '2027-02-04']] as const) bang(d.hanKyGhiKetQua(BD, M, 5, moc, M), cho, `mốc ${moc}`);
    bang(d.hanKyGhiKetQua(BD, '2026-12-22', 5, '2027-01-02', M), M, 'trước M không gộp');
  }));

  check('35a-4 · Luôn tiến: 60 lần liền, có và không có mốc PA', voiBan(() => {
    for (const moc of [null, '2026-12-20', '2027-01-10', '2027-03-21', '2028-06-04']) for (const m of [M, '2026-12-31', '2027-01-07']) {
      let sau: string | null = null;
      for (let i = 0; i < 60; i++) { const h: string = d.hanKyGhiKetQua(BD, sau, 5, moc, m); assert(!sau || h > sau, `mốc ${moc}, M ${m}: ${sau} → ${h}`); sau = h; }
    }
  }));

  check('35a-5 · `hanKe`: ghi sớm, đúng, muộn lần đang nợ khép tới 4 tuần; ghi trước đầu kỳ giữ hạn; ghi bù nhiều kỳ', voiBan(() => {
    const ke = (h: string, ghi: string, m = M) => d.hanKe(BD, h, ghi, 5, null, m);
    for (const ghi of ['2027-01-03', M, '2027-01-20']) bang(ke(M, ghi), '2027-02-04', `ghi ${ghi}`);
    bang(ke(M, '2026-12-20'), M, 'trước đầu kỳ 2 tuần');
    bang([ke('2027-02-04', '2027-01-03'), ke('2027-02-04', '2027-01-04')], ['2027-02-04', '2027-03-04'], 'đầu kỳ 4 tuần');
    bang(d.hanKe('2026-11-23', '2026-12-08', '2026-12-26', 5, null, '2026-12-22'), '2027-01-21', 'nợ từ 08/12, ghi bù 26/12');
  }));

  check('35a-6 · Chữ kỳ: hạn ≤ M là 2 tuần, hạn > M là 4 tuần; "ghi bù n kỳ" đếm qua M', voiBan(() => {
    const ky = (x: any) => d.kyGhiKetQua(x.action_due, '2027-01-20', d.paKyCua(x));
    bang(ky(iv()), d.kyGhiKetQua(M, '2027-01-20'), 'lần đang nợ');
    bang(ky(iv({ action_due: '2027-02-04', cycle_started_on: '2027-01-03' })), 'W1–W4 JAN', 'kỳ sau');
    bang(ky(iv({ action_due: '2027-03-04', cycle_started_on: '2027-02-02' })), 'W1–W4 FEB', 'kỳ sau nữa');
    const nhan = (hn: string) => d.nhanTuanGhiKetQua(M, hn, d.paKyCua(iv()));
    bang([nhan(M), nhan('2027-02-03').soKy, nhan('2027-02-04').soKy, nhan('2027-03-04').soKy], [d.nhanTuanGhiKetQua(M, M), 1, 2, 3], 'ghi bù');
    bang(nhan('2026-12-21'), d.nhanTuanGhiKetQua(M, '2026-12-21'), 'ghi thêm trước khi kỳ bắt đầu: như cũ');
    bang([d.soNgayKyCuaHan(d.paKyCua(iv()), M), d.soNgayKyCuaHan(d.paKyCua(iv()), '2027-02-04')], [14, 28], 'số ngày kỳ');
  }));

  check('35a-7 · Ngày mở, đổi mốc, đạt kỳ vọng: lần đang nợ như PA cũ, sau M như PA 4 tuần', voiBan(() => {
    const no = iv({ followup_due: '2026-12-27' }), sau = iv({ action_due: '2027-02-11', followup_due: '2027-02-07', cycle_started_on: '2027-01-03' });
    bang([d.moGhiKqTu(M, d.paKyCua(no)), d.moGhiKqTu('2027-02-11', d.paKyCua(sau))], ['2027-01-03', '2027-02-08'], 'ngày mở');
    bang([d.hanKhiDoiMoc(no, { ...no, followup_due: '2027-01-10' }, '2026-12-28'), d.hanKhiDoiMoc(sau, { ...sau, followup_due: '2027-02-21' }, '2027-01-20')], [M, '2027-02-04'], 'đổi mốc');
    bang([d.hanKhiDat(no, '2027-01-04'), d.hanKhiDat(sau, '2027-02-10')], [M, '2027-02-12'], 'đạt');
  }));

  check('35a-8 · Quay lại học / đổi lớp sau ngày lên bản: đủ 4 tuần từ ngày đó, cả khi lần đang nợ chưa tới', voiBan(() => {
    bang([d.hanTuNgay('2026-12-30', d.paKyCua(iv())), d.hanTuNgay('2027-01-13', d.paKyCua(iv()))], ['2027-01-28', '2027-02-11'], 'có M');
    bang(d.hanTuNgay('2027-01-13', d.paKyCua(iv({ so_buoi: 1 }))), '2027-01-21', '1 buổi');
  }));

  check('35a-9 · N90: lần đang nợ quá 30 ngày sang đúng kỳ kế; thiếu cột `ky_4_tuan_tu` thì ném lỗi, không lặng lẽ tính 2 tuần', voiBan(() => {
    bang([d.hanKqPaHieuLuc(iv(), '2027-02-04'), d.hanKqPaHieuLuc(iv(), '2027-02-05')], [M, '2027-02-04'], 'N90');
    const { ky_4_tuan_tu: _, ...thieu } = iv();
    let e: any = null; try { d.paKyCua(thieu); } catch (x) { e = x; }
    assert(/ky_4_tuan_tu/.test(e?.message ?? ''), 'thiếu cột phải ném');
    bang(d.paKyCua(iv({ ky_4_tuan_tu: null })).ky4Tu, null, 'null = không đổi kỳ');
  }));
}

/** Phần có DB: mỗi ca trong một giao dịch rồi cuộn lại, ba bản hạn như DB thật, ngày lên bản 26/12/26. */
export async function runPrDot35PaTests(t: any) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const han: any = await import('../../../shared/domain/hanMacDinh.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  console.log('\nĐỢT 35a · PA đang chạy ghi kết quả 4 tuần một lần');
  kiemHamHan35a(t, d, han, ch.dsBanHan);

  const mg: any = await import('../migrate/prDot35Pa4Tuan.ts');
  const cases: any = await import('../cases/cases.ts');
  const { chenPa } = await import('../cases/taoPa.ts') as any;
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const LEN_BAN = '2026-12-26';
  const NGAY_GOC = getConfig('demo_date');
  const sang = (ngay: string) => { setConfig('demo_date', ngay); xoaNho(); };
  const themBan = (cuoi = 4) => {
    conn.exec(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`);
    /* 17:00 UTC hôm trước = 00:00 giờ VN ngày hiệu lực. */
    for (const [luc, kyTuan] of [['2026-12-22', 2], [LEN_BAN, cuoi]] as const) conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, ?)`)
      .run(JSON.stringify({ ...han.HAN_MAC_DINH_GOC, ghi_kq_pa: { kyTuan, thu: 5 } }), `${luc}T17:00:00.000Z`);
    ch.xoaNhoHan(); xoaNho();
  };
  const thu = <T>(homNay: string, fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    const chanCu = cases.kyGhi.chan; cases.kyGhi.chan = true;
    try { themBan(); sang(homNay); return fn(); } finally { cases.kyGhi.chan = chanCu; conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); ch.xoaNhoHan(); xoaNho(); }
  };
  const iv = (id: number) => one('SELECT * FROM case_interventions WHERE id = ?', id);
  const M = (id: number) => iv(id).ky_4_tuan_tu;
  const doiPa = (id: number, x: Record<string, unknown>) => { const k = Object.keys(x); conn.prepare(`UPDATE case_interventions SET ${k.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(x), id); xoaNho(); };
  const lenBan = () => { conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA); const ap: string[] = []; mg.migratePrDot35Pa4Tuan(conn, ap); xoaNho(); return ap; };

  /** Case đang mở của HV đang học ở lớp FT, chủ là GV đang làm — PA của các ca dưới đặt trên Case này. */
  const caseThu = one(`SELECT sc.id, sc.student_id AS sid, sc.owner_user_id AS gv, e.class_id AS lop FROM sos_cases sc JOIN students s ON s.id = sc.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1
      JOIN learning_cycles cy ON cy.id = sc.cycle_id AND cy.buoc_tiep IS NULL AND cy.exam_date IS NULL
     WHERE sc.status = 'in_progress' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL AND sc.topic IS NOT NULL
       AND EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') ORDER BY sc.id LIMIT 1`);
  /** PA đang chạy, chưa ghi kết quả lần nào; chèn như dữ liệu có sẵn TRƯỚC lên bản (M trống). */
  const pa = (batDau: string, hanPa: string | null, x: Record<string, unknown> = {}) => {
    const [id] = chenPa(conn, [{ caseId: caseThu.id, kind: 'self_study', description: 'Làm lại đề, GV kiểm tra ghi chú.', status: 'started', startedDate: batDau, cycleStartedOn: batDau, actionDue: hanPa, recordedBy: caseThu.gv }]);
    doiPa(id, { ky_4_tuan_tu: null, ...x });
    return id as number;
  };

  const KQ = { outcome: 'partial', note: 'HV làm đủ bài, còn sai Part 3.' };

  check('35a-20 · Migrate: M = hạn đang có; đang nợ thì M = hạn lưới 2 tuần cuối tới ngày lên bản; PA đóng cũng điền; 1 buổi, kỳ 4 tuần, miễn phí, không hạn: trống. Chạy lần hai không đổi gì', () => thu(LEN_BAN, () => {
    assert(caseThu, 'tiền đề: Case');
    const id = {
      toi: pa('2026-12-07', '2027-01-05'), no: pa('2026-11-23', '2026-12-08'), noHomNay: pa('2026-11-23', LEN_BAN), lech: pa('2026-12-07', '2026-12-31'), lauLam: pa('2026-09-07', '2026-09-22'),
      dong: pa('2026-11-23', '2026-12-08', { status: 'completed', completed_date: '2026-12-10' }),
      mot: pa('2026-12-21', '2026-12-29', { so_buoi: 1 }), moi: pa('2026-12-28', '2027-01-28'), mienPhi: pa('2026-12-07', '2027-01-05', { kind: 'bo_tro_mien_phi' }), trong: pa('2026-12-07', null),
    };
    const chup = (bo: string[]) => JSON.stringify(all('SELECT * FROM case_interventions ORDER BY id').map((r) => { for (const k of bo) delete r[k]; return r; }));
    const truoc = chup(['ky_4_tuan_tu']);
    const ap = lenBan();
    bang(Object.fromEntries(Object.entries(id).map(([k, v]) => [k, M(v)])), { toi: '2027-01-05', no: '2026-12-22', noHomNay: LEN_BAN, lech: '2026-12-31', lauLam: '2026-12-15',
      dong: '2026-12-22', mot: null, moi: null, mienPhi: null, trong: null }, 'M');
    assert(chup(['ky_4_tuan_tu']) === truoc, 'không đổi cột nào khác, kể cả updated_at');
    assert(ap.length === 1 && getConfig(mg.KHOA_PR_DOT35_PA) === LEN_BAN, `báo một dòng, khoá = ngày lên bản: ${ap}`);
    const sau = chup([]), ap2: string[] = [];
    sang('2027-01-20'); mg.migratePrDot35Pa4Tuan(conn, ap2); mg.themCotPrDot35Pa(conn, ap2);
    bang([chup([]) === sau, ap2], [true, []], 'lần hai');
  }));

  check('35a-21 · Ghi bù ngày 26/12 PA đang nợ từ 08/12 → hạn kế 21/01/27', () => thu(LEN_BAN, () => {
    const id = pa('2026-11-23', '2026-12-08'); lenBan();
    cases.updateResult(P.admin, id, KQ); xoaNho();
    bang([iv(id).action_due, M(id)], ['2027-01-21', '2026-12-22'], 'hạn kế');
  }));

  /* ---------------------------------------------------------------- PA có hạn đầu tiên sau ngày lên bản mà kỳ gốc còn 2 tuần */
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const boTro: any = await import('../cases/boTro.ts');
  const { duXacNhan } = await import('./luotThu.ts') as any;
  const paMoiNhat = () => one('SELECT * FROM case_interventions ORDER BY id DESC LIMIT 1');
  const them = (x: Record<string, unknown> = {}) => {
    cases.recordIntervention(P.admin, caseThu.id, { kind: 'extra_homework', description: 'Bài thêm mỗi tuần, GV chữa trên lớp.', status: 'started', performerSelf: true, ...x }); xoaNho();
    return paMoiNhat();
  };
  /** Case thử chỉ còn PA của ca (trần 3 PA đang chạy). */
  const donCase = () => conn.prepare(`UPDATE case_interventions SET status = 'cancelled' WHERE case_id = ?`).run(caseThu.id);

  check('35a-22 · Thêm PA đúng ngày lên bản, sau migrate: M = hạn đầu, lần ghi sau là thứ Năm 4 tuần; lùi ngày bắt đầu cũng vậy; PA từ hôm sau, 1 buổi: không M', () => thu(LEN_BAN, () => {
    donCase(); lenBan();
    const a = them();
    bang([a.action_due, a.ky_4_tuan_tu], ['2027-01-07', '2027-01-07'], 'ngày lên bản');
    sang('2027-01-07'); cases.updateResult(P.admin, a.id, KQ); xoaNho();
    bang([iv(a.id).action_due, M(a.id)], ['2027-02-04', '2027-01-07'], 'hạn thứ hai');
    sang('2027-01-10'); donCase();
    const b = them({ startedDate: '2026-12-14' });
    bang([b.action_due, b.ky_4_tuan_tu], ['2026-12-29', '2026-12-29'], 'lùi ngày bắt đầu');
    donCase();
    bang([them().ky_4_tuan_tu, them({ kind: 'self_study', startedDate: '2026-12-14', soBuoi: 1 }).ky_4_tuan_tu], [null, null], 'PA mới, 1 buổi');
  }));

  check('35a-23 · Quản trị đã đặt lại 2 tuần (bản hạn mới nhất): PA mới giữ 2 tuần, không gắn M', () => thu(LEN_BAN, () => {
    donCase(); lenBan(); themBan(2);
    bang(them().ky_4_tuan_tu, null, 'không M');
  }));

  check('35a-24 · Đường chạy PA khác: Head duyệt (huỷ quyết định thì M trống), Xác nhận PA quy chế (Hoàn tác thì M trống), SOS hết tạm, Bổ trợ', () => thu(LEN_BAN, () => {
    donCase(); lenBan();
    const x = them({ needsApproval: true });
    bang([x.action_due, x.ky_4_tuan_tu], [null, null], 'chờ duyệt');
    cases.respondToPlan(P.admin, x.id, { decision: 'approved' }); xoaNho();
    bang([iv(x.id).action_due, M(x.id)], ['2027-01-07', '2027-01-07'], 'duyệt');
    cases.huyQuyetDinhPa(P.admin, x.id); xoaNho();
    bang([iv(x.id).action_due, M(x.id)], [null, null], 'huỷ quyết định');
    donCase();

    const [q] = chenPa(conn, [{ caseId: caseThu.id, kind: 'self_study', description: 'Tự học theo quy chế.', status: 'planned', preset: true, mocQuyChe: 'until_next_mt' }]);
    sosAuto.xacNhanPaQuyChe(P.admin, q, { ...duXacNhan(conn, q, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }) }); xoaNho();
    bang([iv(q).action_due, M(q)], ['2027-01-07', '2027-01-07'], 'xác nhận');
    sosAuto.hoanTacXacNhanPa(P.admin, q); xoaNho();
    bang([iv(q).status, M(q)], ['planned', null], 'Hoàn tác xác nhận');
    donCase();

    const tam = pa('2026-12-21', null);
    sosAuto.hanKqLucChot(caseThu.id); xoaNho();
    bang([iv(tam).action_due, M(tam)], ['2027-01-07', '2027-01-07'], 'SOS hết tạm');
    donCase();

    const [bt] = chenPa(conn, [{ caseId: caseThu.id, kind: 'bo_tro', description: 'Bổ trợ giữa khoá.', status: 'planned', nhomBoTro: 'gk:35a' }]);
    bang(boTro.chayPaBoTro(conn, 'gk:35a', P.admin.userId, LEN_BAN), 1, 'tiền đề: Case có nguyên nhân');
    bang([iv(bt).action_due, M(bt)], ['2027-01-07', '2027-01-07'], 'bổ trợ');
  }));

  check('35a-25 · Sửa PA: đổi ngày bắt đầu khi chưa ghi → M theo hạn đầu mới; 1 buổi thành nhiều buổi → M = hạn vừa tính; nhiều buổi về 1 buổi rồi lại nhiều', () => thu(LEN_BAN, () => {
    donCase(); lenBan();
    const a = them({ kind: 'self_study', soBuoi: 5 });
    cases.suaPa(P.admin, a.id, { startedDate: '2026-12-14' }); xoaNho();
    bang([iv(a.id).action_due, M(a.id)], ['2026-12-29', '2026-12-29'], 'lùi ngày bắt đầu');
    cases.suaPa(P.admin, a.id, { startedDate: '2026-12-28' }); xoaNho();
    bang([iv(a.id).action_due, M(a.id)], ['2027-01-28', null], 'sang ngày đã áp 4 tuần');
    donCase();
    const b = them({ kind: 'self_study', soBuoi: 1 });
    bang([b.action_due, b.ky_4_tuan_tu], ['2026-12-31', null], '1 buổi');
    cases.suaPa(P.admin, b.id, { soBuoi: 5 }); xoaNho();
    bang([iv(b.id).action_due, M(b.id)], ['2027-01-07', '2027-01-07'], 'nhiều buổi');
    cases.suaPa(P.admin, b.id, { soBuoi: 1 }); xoaNho();
    bang(iv(b.id).action_due, '2026-12-31', 'về 1 buổi: 1 tuần');
    cases.suaPa(P.admin, b.id, { soBuoi: 6 }); xoaNho();
    bang([iv(b.id).action_due, M(b.id)], ['2027-01-07', '2027-01-07'], 'lại nhiều buổi');
  }));

  /* ---------------------------------------------------------------- Việc 2: mọi nơi đọc hạn */
  const metrics: any = await import('../worklist/metrics.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const tongQuan: any = await import('../worklist/tongQuan.ts');
  const caseLop: any = await import('../cases/caseLop.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const hieuQua: any = await import('../phanTich/hieuQuaPa.ts');
  const profile: any = await import('../students/profile.ts');
  const { khoiPhucRac, danhSachRac } = await import('../platform/khoiPhucRac.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts') as any;
  const { trongBoNho } = await import('../platform/nguCanhRequest.ts') as any;
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const cns = all('SELECT id FROM branches ORDER BY id').map((r) => r.id as number);
  const soNghiaVu = (hn: string) => { xoaNho(); return trongBoNho(() => [...metrics.nghiaVuKetQuaPa(P.admin, cns, hn).ct.entries()]) as [number, any][]; };
  const viecCua = (id: number) => { xoaNho(); return (mywork.myWork(P.admin, { nguoi: 'tat-ca', kemQuaHan30: true }).items as any[]).find((x) => x.key === `action:${id}`); };
  const hm = (id: number) => { const x = iv(id); return [x.action_due, x.ky_4_tuan_tu]; };
  /** Bản chụp lưu trước ngày lên bản chưa có cột M. */
  const racCu = (id: number) => { const du = JSON.parse(one('SELECT du_lieu FROM thung_rac WHERE id = ?', id).du_lieu);
    for (const b of du.ban) for (const r of b.dong) delete r.ky_4_tuan_tu;
    conn.prepare('UPDATE thung_rac SET du_lieu = ? WHERE id = ?').run(JSON.stringify(du), id); xoaNho(); };
  /** PA lên bản khi đang nợ 05/01/27, ghi đúng hạn → hạn 04/02/27, M = 05/01/27 đã qua. */
  const daGhi = () => {
    donCase(); const id = pa('2026-12-07', '2027-01-05'); lenBan();
    sang('2027-01-05'); cases.updateResult(P.admin, id, KQ); xoaNho();
    bang(hm(id), ['2027-02-04', '2027-01-05'], 'tiền đề: ghi lần đang nợ');
    return id;
  };

  check('35a-26 · M đã qua, hạn 04/02/27: Công việc, panel, hồ sơ HV, tab Case của lớp, PA đang chạy, Tổng quan, sổ nghĩa vụ, hiệu quả PA cùng một hạn; ghi sớm bị chặn', () => thu(LEN_BAN, () => {
    const id = daGhi();
    sang('2027-01-20');
    const e = loi(() => cases.updateResult(P.admin, id, KQ));
    const gv = loadPrincipal(caseThu.gv);
    const chay = (tongQuan.sapToiCuaGv(gv).paDangChay as any[]).filter((x) => x.paId === id).map((x) => x.han);
    bang([e?.status >= 400 && e.status < 500, viecCua(id), chay], [true, undefined, ['2027-02-04']], 'giữa kỳ');
    sang('2027-02-03');
    const v = viecCua(id), x = cases.caseDetail(P.admin, caseThu.id).interventions.find((i: any) => i.id === id);
    const hs = profile.studentProfile(P.admin, caseThu.sid).dauHoSo.viec;
    const dong = [...(hs.cuaBan ?? []), ...(hs.nguoiKhac ?? [])].filter((y: any) => String(y.key).includes(String(id))).map((y: any) => y.han);
    const lop = caseLop.chiTietCaseMo(cases.listCases(P.admin, { studentId: caseThu.sid }).rows).get(caseThu.id).viecTiep;
    bang([v?.due, x.actionDue, dong, lop.han], ['2027-02-04', '2027-02-04', ['2027-02-04'], '2027-02-04'], 'Công việc, panel, hồ sơ, tab Case');
    bang([d.kyGhiKetQua(v.due, '2027-02-03', v.ky), d.kyGhiKetQua(x.actionDue, '2027-02-03', x.ky)], ['W1–W4 JAN', 'W1–W4 JAN'], 'chữ kỳ');
    sang('2027-02-06');
    const tq = metrics.metricSet(P.admin, 'pa-can-cap-nhat', {}).chiTiet?.get(id)?.han;
    const so = soNghiaVu('2027-02-06').filter(([, y]) => y.iv === id);
    const hq = hieuQua.dongNghiaVu(so.map(([k]) => k), new Set(), '2027-02-06').map((r: any) => r.pa.han);
    bang([viecCua(id)?.due, tq, so.map(([, y]) => y.han), hq], ['2027-02-04', ['2027-02-04'], ['2027-01-05', '2027-02-04'], ['2027-01-05', '2027-02-04']], 'quá hạn');
  }));

  check('35a-27 · Xếp bù lần đang nợ: hạn và M cùng +7, lần sau đủ 4 tuần; Hoàn tác trả cả hai; xếp bù kỳ sau thì M đứng yên', () => thu(LEN_BAN, () => {
    donCase(); const id = pa('2026-12-07', '2027-01-05'); lenBan();
    cases.xepBuPa(P.admin, id); xoaNho(); bang(hm(id), ['2027-01-12', '2027-01-12'], 'xếp bù');
    cases.xepBuPa(P.admin, id, { lui: true }); xoaNho(); bang(hm(id), ['2027-01-05', '2027-01-05'], 'Hoàn tác');
    cases.xepBuPa(P.admin, id); sang('2027-01-12'); cases.updateResult(P.admin, id, KQ); xoaNho();
    bang(hm(id), ['2027-02-11', '2027-01-12'], 'ghi sau xếp bù');
    cases.xepBuPa(P.admin, id); xoaNho(); bang(hm(id), ['2027-02-18', '2027-01-12'], 'xếp bù kỳ 4 tuần');
  }));

  check('35a-28 · Hoàn tác lần ghi: hạn về lần đang nợ, M giữ; ghi lại ra đúng hạn cũ', () => thu(LEN_BAN, () => {
    const id = daGhi();
    cases.hoanTacKetQua(P.admin, one('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC', id).id); xoaNho();
    bang([...hm(id), viecCua(id)?.due], ['2027-01-05', '2027-01-05', '2027-01-05'], 'Hoàn tác');
    cases.updateResult(P.admin, id, KQ); xoaNho();
    bang(hm(id), ['2027-02-04', '2027-01-05'], 'ghi lại');
  }));

  /* Đợt 39b-3 (N499 ⑤): các kỳ sau cũng đếm từ tuần đó — M = thứ Hai của tuần quay lại / chuyển (trước: M giữ, kỳ sau còn 3 tuần). */
  check('35a-29 · Tạm dừng rồi quay lại, chuyển lớp: đủ 4 tuần từ ngày đó, thứ Năm; ghi xong thì kỳ kế cũng đủ 4 tuần', () => {
    for (const [ten, doi] of [['quay lại', (n: string) => sosAuto.datLaiHanCase(caseThu.sid, n)], ['chuyển lớp', (n: string) => hcl.datLaiHanKhiChuyenLop([{ caseId: caseThu.id, nguoiCu: caseThu.gv }], n, null)]] as const) {
      thu(LEN_BAN, () => {
        donCase(); const id = pa('2026-12-07', '2027-01-05'); lenBan();
        sang('2026-12-30'); doi('2026-12-30'); xoaNho(); bang(hm(id), ['2027-01-28', '2026-12-28'], `${ten} khi chưa tới hạn đang nợ`);
      });
      thu(LEN_BAN, () => {
        const id = daGhi();
        sang('2027-01-13'); doi('2027-01-13'); xoaNho(); bang(hm(id), ['2027-02-11', '2027-01-11'], `${ten} ở kỳ 4 tuần`);
        sang('2027-02-11'); cases.updateResult(P.admin, id, KQ); xoaNho();
        bang(iv(id).action_due, '2027-03-11', `${ten}, kỳ kế`);
      });
    }
  });

  check('35a-30 · PA xoá trước ngày lên bản, khôi phục sau: M theo ngày lên bản, ghi xong sang 4 tuần', () => thu('2026-12-20', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    const id = pa('2026-12-07', '2027-01-05');
    const r = cases.xoaPa(P.admin, id); racCu(r.thungRacId);
    sang(LEN_BAN); lenBan();
    sang('2027-01-04');
    const moi = khoiPhucRac(P.admin, r.thungRacId).doiTuongId; xoaNho();
    bang(hm(moi), ['2027-01-05', '2027-01-05'], 'khôi phục');
    cases.updateResult(P.admin, moi, KQ); xoaNho();
    bang(hm(moi), ['2027-02-04', '2027-01-05'], 'ghi');
  }));

  check('35a-31 · Số cũ không đổi: mọi dòng sổ nghĩa vụ có hạn tới M (chưa tới hạn, quá một kỳ, quá trên 30 ngày, cả bộ demo) giống hệt trước migrate, hôm nay và sau đó', () => thu(LEN_BAN, () => {
    donCase();
    const id = [pa('2026-12-07', '2027-01-05'), pa('2026-11-23', '2026-12-08'), pa('2026-09-07', '2026-10-06')];
    const ngay = [LEN_BAN, '2027-01-06', '2027-02-20'];
    const chup = () => ngay.map((n) => { sang(n); return soNghiaVu(n); });
    const truoc = chup(); sang(LEN_BAN); lenBan(); const sau = chup();
    const m = new Map(all('SELECT id, ky_4_tuan_tu m FROM case_interventions').map((r) => [r.id, r.m as string | null]));
    bang(id.map((x) => m.get(x)), ['2027-01-05', '2026-12-22', '2026-12-15'], 'M');
    const loc = (ds: [number, any][]) => ds.filter(([, x]) => !m.get(x.iv) || x.han <= m.get(x.iv)! || x.han <= LEN_BAN).map((x) => JSON.stringify(x));
    ngay.forEach((n, i) => {
      const a = loc(truoc[i]), b = loc(sau[i]);
      assert(id.every((x) => (n === LEN_BAN && x === id[0]) || a.some((r) => r.includes(`"iv":${x}`))), `tiền đề ${n}: ba PA có dòng`);
      const lech = [...a.filter((r) => !b.includes(r)), '→', ...b.filter((r) => !a.includes(r))];
      assert(JSON.stringify(a) === JSON.stringify(b), `${n}: ${lech.length - 1} dòng đổi: ${lech.slice(0, 4).join(' ')}`);
    });
    assert(truoc[2].length > sau[2].length, `sau M ít kỳ hơn: ${truoc[2].length} → ${sau[2].length}`);
  }));

  const { HUONG_DAN } = await import('../../../shared/huongDan/index.ts') as any;
  const fs: any = await import('node:fs');
  check('35a-32 · Chữ: không nơi nào còn nói "PA cũ giữ kỳ cũ"; form Ghi kết quả lấy số tuần theo hạn đang ghi', () => thu('2027-01-20', () => {
    const chu = JSON.stringify([mywork.huongDanNhomViec('ghi_ket_qua_pa'), HUONG_DAN]);
    assert(chu.includes('Kết quả PA ghi 4 tuần một lần, xong') && !chu.includes('kỳ cũ'), chu.match(/.{60}kỳ cũ.{20}/)?.[0] ?? 'thiếu câu kỳ PA');
    assert(/soNgayKyCuaHan\(pa\.ky, pa\.actionDue\)/.test(fs.readFileSync('web/src/modules/cases/CapNhatTuan.tsx', 'utf8')), 'CapNhatTuan: số tuần theo hạn');
  }));

  /* ---------------------------------------------------------------- Rà cả nhánh: đường khôi phục, hoàn tác việc làm trước ngày lên bản, hạn lệch lưới */
  const { khoiPhucCaseRac } = await import('../students/dongLuuTru.ts') as any;

  check('35a-33 · HV Tạm dừng trước ngày lên bản (Case ở Thùng rác), quay lại sau: PA có M, đếm 4 tuần từ ngày quay lại', () => thu('2026-12-20', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    pa('2026-12-07', '2027-01-05', { description: 'PA của HV tạm dừng' });
    const r = cases.xoaCase(P.admin, caseThu.id); racCu(r.thungRacId);
    sang(LEN_BAN); lenBan();
    sang('2026-12-30');
    const ve = khoiPhucCaseRac(P.admin.userId, [r.thungRacId]); xoaNho();
    const x = one(`SELECT * FROM case_interventions WHERE case_id = ? AND description = 'PA của HV tạm dừng'`, ve[0]);
    bang([x?.action_due, x?.ky_4_tuan_tu], ['2027-01-05', '2027-01-05'], 'về từ Thùng rác');
    sosAuto.datLaiHanCase(caseThu.sid, '2026-12-30'); xoaNho();
    bang(iv(x.id).action_due, '2027-01-28', 'quay lại học');
  }));

  check('35a-34 · Hạn đang nợ lệch lưới (đã xếp bù, đổi lớp trước ngày lên bản): kỳ trễ tới ngày lên bản không mất dòng nào ở sổ nghĩa vụ', () => thu('2026-12-30', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    const id = pa('2026-11-23', '2026-12-15');
    const so = () => soNghiaVu('2026-12-30').filter(([, x]) => x.iv === id).map(([, x]) => x.han);
    const truoc = so(); lenBan();
    bang([truoc, so(), M(id)], [['2026-12-15', '2026-12-29'], ['2026-12-15', '2026-12-29'], '2026-12-29'], 'sổ và M');
    cases.updateResult(P.admin, id, KQ); xoaNho();
    bang(iv(id).action_due, '2027-01-28', 'ghi bù xong: 4 tuần sau M');
  }));

  check('35a-35 · Xếp bù trước ngày lên bản, Hoàn tác sau: vẫn làm được, M theo hạn vừa trả về; có người sửa sau thì vẫn chặn', () => {
    for (const doi of [false, true]) thu('2026-12-24', () => {
      donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
      const id = pa('2026-12-07', '2027-01-05');
      cases.xepBuPa(P.admin, id);
      /* Bản chụp lưu trước ngày lên bản chưa có cột M. */
      const g = one(`SELECT id, du_lieu FROM ghi_dao WHERE loai = 'xep_bu' ORDER BY id DESC LIMIT 1`), du = JSON.parse(g.du_lieu);
      for (const m of du) for (const r of [...m.truoc, ...m.sau]) delete r.ky_4_tuan_tu;
      conn.prepare('UPDATE ghi_dao SET du_lieu = ? WHERE id = ?').run(JSON.stringify(du), g.id);
      sang(LEN_BAN); lenBan(); bang(hm(id), ['2027-01-12', '2027-01-12'], 'lên bản');
      if (doi) doiPa(id, { action_due: '2027-01-14' });
      const e = loi(() => cases.xepBuPa(P.admin, id, { lui: true })); xoaNho();
      if (doi) bang([e?.status, iv(id).action_due], [409, '2027-01-14'], 'đã sửa sau');
      else bang([e?.message ?? null, ...hm(id)], [null, '2027-01-05', '2027-01-05'], 'Hoàn tác');
    });
  });

  check('35a-36 · GV tự khôi phục được PA mình xoá trước ngày lên bản (thấy ở Đã xoá, không lỗi); M đúng như PA không bị xoá', () => thu('2026-12-20', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    /* Người phụ trách Case không dạy lớp HV đang học (Head giao, N287): quyền xét qua người giữ việc theo kỳ PA, đọc cột M trên bản chụp. */
    const nguoi = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE u.status = 'active' GROUP BY u.id
      HAVING MIN(r.key) = 'teacher' AND MAX(r.key) = 'teacher' AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = u.id AND t.class_id = ?) ORDER BY u.id LIMIT 1`, caseThu.lop)?.id;
    assert(nguoi, 'tiền đề: GV lớp khác'); conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(nguoi, caseThu.id);
    const gv = () => loadPrincipal(nguoi);
    const cap = [['2026-12-07', '2027-01-05'], ['2026-11-23', '2026-12-08'], ['2026-09-07', '2026-10-06']];   // chưa tới hạn, quá một kỳ, quá trên 30 ngày
    const giu = cap.map(([bd, h]) => pa(bd, h)), xoa = cap.map(([bd, h]) => { const r = cases.xoaPa(gv(), pa(bd, h)); racCu(r.thungRacId); return r.thungRacId as number; });
    conn.prepare(`UPDATE case_interventions SET status = 'cancelled' WHERE id IN (${giu.join(',')})`).run();   // khỏi vượt trần 3 PA đang chạy
    sang(LEN_BAN); lenBan();
    for (const ngay of [LEN_BAN, '2027-01-20']) { sang(ngay); const ds = danhSachRac(gv(), 'pa').map((x: any) => x.id); assert(xoa.every((id) => ds.includes(id)), `${ngay}: Đã xoá của GV thiếu PA`); }
    const ve = xoa.map((id) => khoiPhucRac(gv(), id).doiTuongId as number); xoaNho();
    bang(ve.map(hm), giu.map(hm), 'khôi phục so với PA không bị xoá');
    bang(ve.map(M), ['2027-01-05', '2026-12-22', '2026-12-15'], 'M');
  }));

  check('35a-37 · Kết quả PA xoá trước ngày lên bản, khôi phục sau: hạn về lần đang nợ, M theo hạn đó, ghi xong đủ 4 tuần', () => thu('2026-12-22', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    const id = pa('2026-12-07', '2026-12-22');
    cases.updateResult(P.admin, id, KQ); xoaNho(); doiPa(id, { ky_4_tuan_tu: null });
    bang(hm(id), ['2027-01-05', null], 'ghi trước ngày lên bản');
    const r = cases.xoaKetQuaPa(P.admin, one('SELECT id FROM case_followups WHERE intervention_id = ?', id).id); racCu(r.thungRacId);
    sang(LEN_BAN); lenBan(); bang(hm(id), ['2026-12-22', '2026-12-22'], 'lên bản');
    khoiPhucRac(P.admin, r.thungRacId); xoaNho();
    bang(hm(id), ['2027-01-05', '2027-01-05'], 'khôi phục');
    sang('2027-01-05'); cases.updateResult(P.admin, id, KQ); xoaNho();
    bang(hm(id), ['2027-02-04', '2027-01-05'], 'ghi');
  }));

  check('35a-38 · Xác nhận PA trước ngày lên bản, Hoàn tác sau: M về trống; xác nhận lại lùi ngày bắt đầu thì M = hạn đầu, kỳ sau đủ 4 tuần', () => thu('2026-12-22', () => {
    donCase(); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT35_PA);
    const [q] = chenPa(conn, [{ caseId: caseThu.id, kind: 'self_study', description: 'Làm lại đề, GV kiểm tra ghi chú.', status: 'planned', preset: true, recordedBy: caseThu.gv }]);
    const xacNhan = (batDau?: string) => { sosAuto.xacNhanPaQuyChe(P.admin, q, { ...duXacNhan(conn, q, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }), ...(batDau ? { batDau } : {}) }); xoaNho(); };
    xacNhan(); doiPa(q, { ky_4_tuan_tu: null });
    const nk = one(`SELECT id, before_json FROM audit_logs WHERE entity_type = 'case_intervention' AND entity_id = ? ORDER BY id DESC LIMIT 1`, q), b = JSON.parse(nk.before_json);
    delete b.hoanTac.ky_4_tuan_tu; conn.prepare('UPDATE audit_logs SET before_json = ? WHERE id = ?').run(JSON.stringify(b), nk.id);   // nhật ký ghi trước ngày lên bản
    sang(LEN_BAN); lenBan(); bang(hm(q), ['2027-01-05', '2027-01-05'], 'lên bản');
    sosAuto.hoanTacXacNhanPa(P.admin, q); xoaNho();
    bang([iv(q).status, ...hm(q)], ['planned', null, null], 'Hoàn tác');
    sang('2027-01-11'); xacNhan('2026-12-21');
    const dau = iv(q).action_due; bang(M(q), dau, 'M sau xác nhận lại');
    sang(dau); cases.updateResult(P.admin, q, KQ); xoaNho();
    const cach = (Date.parse(iv(q).action_due) - Date.parse(dau)) / 864e5; assert(cach >= 26 && cach <= 30, `kỳ sau ${cach} ngày`);
  }));
}
