/**
 * PHÉP KIỂM ĐỢT 10 · phiên A (N325, N326, N327, N333, N349).
 *  · Dot10-1: hạn mặc định mới chỉ áp việc sinh từ NGÀY ÁP DỤNG (00:00 giờ VN hôm sau ngày lên bản); việc đang mở giữ hạn cũ.
 *  · Dot10-3: khung Nhắc việc (N327, N349) — chia Hôm nay · Muộn · Sắp tới, gom theo việc.
 *  · Dot10-2: hạn có giờ (N326) — bảng `viec_han_gio`, giờ chỉ tính khi đúng ngày hạn hiện tại.
 */
export async function runPrDot10Tests(t: { check: any; assert: any; assertThrows: any; conn: any; P: any }) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const dm: any = await import('../demoConfig.ts');
  const mg: any = await import('../migrate/prDot10Han.ts');
  console.log('\nĐỢT 10 — hạn mới chỉ áp việc mới');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { ch.xoaNhoHan(); return fn(); } finally { conn.exec('ROLLBACK'); ch.xoaNhoHan(); } };
  const goc = () => JSON.parse(JSON.stringify(d.HAN_MAC_DINH_GOC));
  const cong = (ngay: string, n: number) => d.addDaysIso(ngay, n);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const soBan = () => (conn.prepare(`SELECT COUNT(*) n FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`).get() as any).n;
  /** Bảng hạn rỗng rồi lên bản hôm nay (đồng hồ nghiệp vụ). Trả hôm nay và ngày áp dụng. */
  const lenBan = (truoc?: (g: any) => void) => {
    conn.exec(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`);
    conn.prepare('DELETE FROM demo_config WHERE key IN (?, ?)').run(mg.KHOA_PR_DOT10, mg.KHOA_TU_DUYET);
    if (truoc) {
      const g = goc(); truoc(g);
      conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, '2026-01-05T03:00:00.000Z')`).run(JSON.stringify(g));
    }
    const ap: string[] = [];
    mg.migratePrDot10Han(conn, ap); ch.xoaNhoHan();
    const homNay = dm.demoToday();
    return { homNay, ap, tu: cong(homNay, 1) };
  };

  check('Dot10-1a · bản gốc không đổi số; khoá mới = số đang dùng', () => {
    const g = d.HAN_MAC_DINH_GOC;
    bang([g.xu_ly_vi_pham.ngay, g.bao_ph_vi_pham.ngay, g.bao_ph_khac?.ngay, g.ql_duyet_pa.ngay, g.xep_lich_vi_pham?.ngay, g.sos_chinh?.ngay, g.ghi_kq_pa.thu], [5, 5, 5, 5, 5, 5, 3], 'gốc');
    for (const ma of d.MA_HAN) assert(!!d.TEN_HAN[ma], `thiếu tên hạn ${ma}`);
  });

  check('Dot10-1b · migrate: một bản, hiệu lực 00:00 giờ VN hôm sau; chạy hai lần vẫn một bản', () => thu(() => {
    const { homNay, tu, ap } = lenBan();
    const ds = ch.dsBanHan();
    bang([soBan(), ds.at(-1).tu, ds.at(-1).luc, ap.length], [1, tu, `${homNay}T17:00:00.000Z`, 1], 'bản mới');
    for (const k of [mg.KHOA_PR_DOT10, mg.KHOA_TU_DUYET]) bang((conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(k) as any)?.value, tu, `mốc ${k}`);
    mg.migratePrDot10Han(conn, ap); ch.xoaNhoHan();
    bang([soBan(), ap.length], [1, 1], 'chạy lần hai');
  }));

  check('Dot10-1c · việc sinh tới hết ngày lên bản ra hạn cũ, từ ngày áp dụng ra hạn mới', () => thu(() => {
    const { homNay, tu } = lenBan();
    const n = (ma: string, truong = 'ngay') => [d.hanTai(ma, homNay)[truong], d.hanTai(ma, tu)[truong]];
    bang([n('xu_ly_vi_pham'), n('bao_ph_vi_pham'), n('bao_ph_khac'), n('ql_duyet_pa'), n('xep_lich_vi_pham'), n('sos_chinh'), n('ghi_kq_pa', 'thu')],
      [[5, 3], [5, 3], [5, 5], [5, 3], [5, 3], [5, 7], [3, 5]], 'bảy hạn');
    bang(d.hanTai('ql_duyet_pa', `${homNay}T16:59:00.000Z`).ngay, 5, '23:59 ngày lên bản');
    bang(d.hanTai('ql_duyet_pa', `${homNay}T17:00:00.000Z`).ngay, 3, '00:00 ngày áp dụng');
    for (const loai of ['vi_pham', 'nhac_nho']) bang([d.hanBaoPh(homNay, loai), d.hanBaoPh(tu, loai)], [cong(homNay, 4), cong(tu, 2)], loai);
    for (const loai of ['tinh_hinh', 'sos', 'meeting', 'test', 'chuyen_lop']) bang([d.hanBaoPh(homNay, loai), d.hanBaoPh(tu, loai)], [d.hanChuNhat(homNay, 4), d.hanChuNhat(tu, 4)], loai);   // N479: Chủ nhật, tối thiểu 4 ngày
    bang([d.hanDuyetMacDinh('khong_theo_doi', homNay), d.hanDuyetMacDinh('khong_theo_doi', tu)], [cong(homNay, 4), cong(tu, 2)], 'Chờ duyệt');
    bang(d.hanDuyetMacDinh('giu_pa_gv', tu), cong(tu, 3), 'PA khác quy chế giữ hạn riêng');
  }));

  check('Dot10-1d · họp: việc tạo trước mốc N430 và Đợt 35c — chỉ Xếp lịch họp của vi phạm 3 ngày; Kết quả họp và họp SOS như cũ', () => thu(() => {
    const { homNay, tu } = lenBan();
    const cu = (phan: string) => d.hanPhanMeeting(phan, tu, false);
    d.datMocHanDot35(() => cong(tu, 1));   // N479: từ mốc này Kết quả họp SOS = Chủ nhật tuần sau (D35c-3)
    d.datMocHanBpxl(() => cong(tu, 1));   // N430: từ mốc này Xếp lịch họp = Chủ nhật tuần giao (HB-6, HB-7)
    try {
      bang([d.hanPhanMeeting('xep_lich', homNay, true), d.hanPhanMeeting('xep_lich', tu, true)], [cong(homNay, 4), cong(tu, 2)], 'Xếp lịch họp vi phạm');
      bang([d.hanPhanMeeting('ket_qua', tu, true), cu('xep_lich')], [cu('ket_qua'), cong(tu, 4)], 'họp khác');
    } finally { d.datMocHanBpxl(() => ch.mocHan(d.KHOA_HAN_BPXL)); d.datMocHanDot35(() => ch.mocHan(d.KHOA_HAN_DOT35, '9999-12-31')); }
  }));

  check('Dot10-1e · Phối hợp SOS: việc chính 5 → 7, việc con Chủ nhật tối thiểu 4 ngày (N479); cửa sổ đọc phủ hạn dài nhất', () => thu(() => {
    const { homNay, tu } = lenBan();
    bang([d.hanSos(homNay), d.hanSos(tu), d.hanSos(tu, true)], [cong(homNay, 4), cong(tu, 6), cong(tu, 5)], 'việc chính');
    bang([d.hanPhoiHop('gvcn_meeting', homNay), d.hanPhoiHop('gvcn_meeting', tu)], [d.hanChuNhat(homNay, 4), d.hanChuNhat(tu, 4)], 'việc con');
    assert(d.hanViecLonNhat() >= 7, `cửa sổ ${d.hanViecLonNhat()}`);
  }));

  check('Dot10-1f · Kết quả PA: PA cũ thứ Ba tới hết PA, PA mới thứ Năm; ghi sớm / muộn / bù kỳ', () => thu(() => {
    const { homNay, tu } = lenBan();
    const thuCua = (x: string) => new Date(`${x}T00:00:00Z`).getUTCDay();
    let h = d.hanKyGhiKetQua(homNay);
    for (let i = 0; i < 4; i++) { bang(thuCua(h), 2, `PA cũ kỳ ${i + 1}`); h = d.hanKe(homNay, h, h); }
    const h1 = d.hanKyGhiKetQua(tu);
    const t2 = d.mondayOfDate(tu);
    bang(h1, cong(t2, 17), 'PA mới kỳ 1 = thứ Năm sau hai tuần');
    bang(d.hanKe(tu, h1, h1), cong(h1, 14), 'ghi đúng hạn → kỳ kế');
    bang(d.hanKe(tu, h1, cong(h1, 1)), cong(h1, 14), 'ghi muộn một ngày → kỳ kế');
    bang(d.hanKe(tu, h1, cong(h1, 15)), cong(h1, 28), 'ghi bù hai kỳ');
    const h2 = cong(h1, 14);
    bang([d.hanKe(tu, h2, cong(t2, 13)), d.hanKe(tu, h2, cong(t2, 14))], [h2, cong(h2, 14)], 'ghi trước / từ thứ Hai đầu kỳ 2');
    bang(d.hanKyGhiKetQua(tu, null, 1), cong(t2, 10), 'PA 1 buổi: thứ Năm tuần sau');
    bang([d.nhanTuanGhiKetQua(h2, cong(t2, 13)).tieuDe === d.nhanTuanGhiKetQua(h2, cong(t2, 14)).tieuDe, d.nhanTuanGhiKetQua(h2, cong(h2, 14)).soKy], [false, 2], 'tiêu đề kỳ đổi đúng thứ Hai đầu kỳ, bù 2 kỳ');
  }));

  check('Dot10-1g · số Quản trị đã sửa giữ nguyên; bản cũ thiếu bao_ph_khac lấy theo số báo PH của bản đó', () => thu(() => {
    const { homNay, tu } = lenBan((g) => { g.xu_ly_vi_pham.ngay = 4; g.bao_ph_vi_pham.ngay = 6; delete g.bao_ph_khac; delete g.xep_lich_vi_pham; delete g.sos_chinh; delete g.ghi_kq_pa.thu; });
    bang([d.hanTai('xu_ly_vi_pham', tu).ngay, d.hanTai('bao_ph_vi_pham', tu).ngay, d.hanTai('ql_duyet_pa', tu).ngay], [4, 6, 3], 'giữ 4 và 6, chỉ đổi ô còn số gốc');
    bang([d.hanTai('bao_ph_khac', homNay).ngay, d.hanTai('bao_ph_khac', tu).ngay], [6, 6], 'báo PH loại khác');
  }));

  check('Dot10-1h · Quản trị sửa hạn ngay ngày lên bản: việc sinh hôm đó vẫn hạn cũ', () => thu(() => {
    const { homNay, tu } = lenBan();
    const x = ch.xemHanMacDinh(P.admin);
    ch.luuHanMacDinh(P.admin, { han: { ...x.han, xu_ly_vi_pham: { ngay: 9 } }, tuPhienBan: x.id });
    bang([d.hanTai('xu_ly_vi_pham', homNay).ngay, d.hanTai('ql_duyet_pa', homNay).ngay, d.hanTai('xu_ly_vi_pham', tu).ngay], [5, 5, 9], 'sửa trong ngày lên bản');
  }));

  check('Dot10-1i · Quay lại học: hạn việc Trao đổi với PH theo số lúc sinh, đúng loại', () => thu(() => {
    const { homNay, tu } = lenBan();
    /* Việc sinh đúng 2 ngày đầu có hạn trùng việc cũ (tu + 2 = 5 ngày của tu − 2) → luật sẵn có chọn số dài hơn; từ ngày thứ ba phân biệt được. */
    const sinh = cong(tu, 2); const cu = d.hanBaoPh(homNay, 'vi_pham'); const moi = d.hanBaoPh(sinh, 'vi_pham');
    bang(d.hanBaoPhHieuLuc(cu, 'vi_pham'), cu, 'việc cũ, không tạm dừng');
    bang(d.hanBaoPhHieuLuc(cu, 'vi_pham', [{ tu: homNay, den: cong(homNay, 1) }]), cong(homNay, 5), 'việc cũ, quay lại sau 1 ngày: vẫn 5 ngày');
    bang(d.hanBaoPhHieuLuc(moi, 'vi_pham', [{ tu: sinh, den: cong(sinh, 1) }]), cong(sinh, 3), 'việc mới, quay lại sau 1 ngày');
    bang(d.hanBaoPhHieuLuc(d.hanBaoPh(tu, 'test'), 'test', [{ tu, den: cong(tu, 1) }], null, tu), [d.hanChuNhat(tu, 4), d.hanChuNhat(cong(tu, 1), 4)].sort()[1], 'loại Test: Chủ nhật tối thiểu 4 ngày từ ngày quay lại (N479)');
    assert(d.ngayCongBaoPhLonNhat() === 4, `cửa sổ báo PH ${d.ngayCongBaoPhLonNhat()}`);
  }));

  /* ------------------------------------------------------------------ Việc 2 · hạn có giờ */
  console.log('\nĐỢT 10 — hạn có giờ');
  const { mock } = await import('node:test');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const hg: any = await import('../worklist/hanGio.ts');
  const migGio: any = await import('../migrate/prDot10Gio.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const vh: any = await import('../worklist/mgmttasks.ts');
  const dn: any = await import('../worklist/deNghiHan.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { suaHanCha, hoanThanhCha, chaCuaLuot }: any = await import('../yThuc/sosCha.ts');
  const { dungTuyen }: any = await import('../yThuc/tuyen.ts');
  const { suaHanPhoiHop }: any = await import('../yThuc/phoiHop.ts');
  const TODAY: string = dm.demoToday();
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  /** Đồng hồ thật = `gio` giờ VN của ngày nghiệp vụ (bản chính luôn vậy). */
  const luc = <T>(gio: string, fn: () => T): T => {
    mock.timers.enable({ apis: ['Date'], now: new Date(`${TODAY}T${gio}:30+07:00`) });
    try { xoaNho(); return fn(); } finally { mock.timers.reset(); xoaNho(); }
  };
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? String(e); } finally { xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const { gioHan, gioHanLo } = await import('../worklist/hanGio.ts');
  const { chayTrongRequest, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const trong = (fn: () => void) => thu(() => { xoaNho(); try { fn(); } finally { xoaNho(); } });
  const viecBp = () => {
    const r = get(`SELECT v.id, s.consultant_user_id AS tvv FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL
      AND s.consultant_user_id IS NOT NULL AND v.phoi_hop_id IS NULL AND v.measure_id IS NOT NULL AND v.han_chon IS NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần Trao đổi với PH đang mở, em có TVV');
    return r as { id: number; tvv: number };
  };
  const khoi = (id: number, loai = 'bao_ph') => lam(() => gv.xemGiaoViec(P.admin, loai, id));
  const sua = (id: number, b: any, loai = 'bao_ph') => lam(() => gv.suaHan(P.admin, loai, id, b));
  const dongGio = (loai: string, id: number) => get('SELECT ngay, gio FROM viec_han_gio WHERE loai = ? AND ref_id = ?', loai, id) ?? null;

  check('Dot10-2a · tới đúng giờ hạn vẫn kịp, qua một phút là Muộn; không giờ = hết ngày; xong đúng ngày hạn thì so giờ xong', () => {
    const q = (g: string | null, nay: string, han: string | null = '2026-12-23') => d.daQuaHan(han, g, '2026-12-23', nay);
    bang([q('14:00', '13:59'), q('14:00', '14:00'), q('14:00', '14:01')], [false, false, true], '14:00');
    bang([q(null, '23:59'), q(null, '00:00', '2026-12-22'), q('14:00', '23:59', '2026-12-24'), q('14:00', '00:00', '2026-12-22'), q('14:00', '23:59', null)], [false, true, false, true, false], 'không giờ / khác ngày / không hạn');
    const x = (xong: string, g: string | null = '14:00') => d.dungHan('2026-12-23', g, xong);
    bang([x('2026-12-23T07:00:59.000Z'), x('2026-12-23T07:01:00.000Z'), x('2026-12-23'), x('2026-12-22T20:00:00.000Z'), x('2026-12-23T18:00:00.000Z')], [true, false, true, true, false], 'xong so giờ VN');
    bang([x('2026-12-23T16:59:00.000Z', null), x('2026-12-23T17:00:00.000Z', null), d.dungHan(null, null, '2026-12-23')], [true, false, true], 'xong, không giờ');
  });

  check('Dot10-2b · giờ sai dạng bị từ chối, không ghi gì', () => trong(() => {
    bang([hg.docGio('00:00'), hg.docGio('23:59'), hg.docGio(null), hg.docGio('')], ['00:00', '23:59', null, null], 'đúng dạng');
    const v = viecBp();
    for (const g of ['24:00', '9:00', '14:60', '14h', '14:00 ', 14, {}, ['14:00']]) bang(ma(() => gv.suaHan(P.admin, 'bao_ph', v.id, { han: cong(TODAY, 3), hanCu: null, gio: g })), 400, `giờ ${JSON.stringify(g)}`);
    bang([khoi(v.id).hanChon, dongGio('bao_ph', v.id)], [null, null], 'chưa ghi');
    bang(ma(() => gv.suaHan(P.admin, 'bao_ph', v.id, { han: null, hanCu: null, gio: '14:00' })), 400, 'về mặc định kèm giờ');
  }));

  check('Dot10-2c · migrate chạy lặp; ba trigger tăng phiên bản tham chiếu', () => trong(() => {
    const a: string[] = []; migGio.migratePrDot10Gio(conn, a);
    bang(a, [], 'đã có');
    conn.exec('DROP TABLE viec_han_gio');
    migGio.migratePrDot10Gio(conn, a); bang(a.length, 1, 'tạo lại');
    const so = () => get(`SELECT so FROM moc_he_thong WHERE khoa = 'tham-chieu'`).so;
    const s0 = so();
    hg.datGioHan('bao_ph', 1, '2026-12-23', '14:00', null); hg.datGioHan('bao_ph', 1, '2026-12-23', '15:00', null); hg.datGioHan('bao_ph', 1, '2026-12-23', null, null);
    bang(so() - s0, 3, 'phiên bản');
  }));

  check('Dot10-2d · đặt giờ: panel, lịch sử, Công việc; 14:00 còn "hôm nay", 14:01 là Muộn', () => trong(() => {
    const v = viecBp();
    const k = sua(v.id, { han: TODAY, hanCu: null, gio: '14:00', gioCu: null });
    bang([k.han, k.hanChon, k.gio], [TODAY, TODAY, '14:00'], 'panel');
    const l = k.lichSu.filter((x: any) => x.truong === 'han').at(-1) ?? k.lichSu.find((x: any) => x.truong === 'han');
    assert(l && l.moi === `${TODAY} 14:00`, `lịch sử: ${JSON.stringify(l)}`);
    const dong = (gio: string) => luc(gio, () => {
      const w = myWork(loadPrincipal(v.tvv), {}) as any;
      const x = w.items.find((i: any) => i.key === `bao-ph:${v.id}`);
      return x ? [x.due, x.gio, x.urgency] : w.items.filter((i: any) => i.key.startsWith('bao-ph:')).slice(0, 3).map((i: any) => [i.key, i.due]);
    });
    bang([dong('13:59'), dong('14:00'), dong('14:01')], [[TODAY, '14:00', 'today'], [TODAY, '14:00', 'today'], [TODAY, '14:00', 'overdue']], 'Công việc');
    sua(v.id, { han: TODAY, hanCu: TODAY, gio: null, gioCu: '14:00' });
    bang(dong('23:59'), [TODAY, undefined, 'today'], 'bỏ giờ = hết ngày');
  }));

  check('Dot10-2e · đường không biết giờ: đổi ngày thì giờ cũ thôi; gửi lại đúng ngày thì giữ; về mặc định xoá giờ', () => trong(() => {
    const v = viecBp(); const h = cong(TODAY, 4);
    sua(v.id, { han: h, hanCu: null, gio: '09:30' });
    bang([sua(v.id, { han: h, hanCu: h }).gio, khoi(v.id).gio], ['09:30', '09:30'], 'gửi lại đúng ngày, không gửi giờ');
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(cong(h, 1), v.id);
    bang([khoi(v.id).han, khoi(v.id).gio], [cong(h, 1), null], 'đường khác dời ngày');
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(h, v.id);
    bang([sua(v.id, { han: cong(h, 2), hanCu: h }).gio, dongGio('bao_ph', v.id)], [null, null], 'đổi ngày không gửi giờ');
    sua(v.id, { han: h, hanCu: cong(h, 2), gio: '10:00' });
    bang([sua(v.id, { han: null, hanCu: h }).gio, dongGio('bao_ph', v.id)], [null, null], 'về mặc định');
  }));

  check('Dot10-2f · hai người cùng sửa: giờ đang thấy lệch thì báo; Hoàn tác trả cả ngày lẫn giờ', () => trong(() => {
    const v = viecBp(); const h = cong(TODAY, 4);
    sua(v.id, { han: h, hanCu: null, gio: '09:00', gioCu: null });
    sua(v.id, { han: h, hanCu: h, gio: '16:00', gioCu: '09:00' });
    bang([ma(() => gv.suaHan(P.admin, 'bao_ph', v.id, { han: h, hanCu: h, gio: '11:00', gioCu: '09:00' })), khoi(v.id).gio], [409, '16:00'], 'người thứ hai');
    sua(v.id, { han: cong(h, 1), hanCu: h, gio: null, gioCu: '16:00' });
    bang([sua(v.id, { han: h, hanCu: cong(h, 1), gio: '16:00', gioCu: null }).gio, khoi(v.id).han], ['16:00', h], 'Hoàn tác');
  }));

  check('Dot10-2g · mọi loại việc có khối đều đặt được giờ', () => trong(() => {
    const ds: [string, string][] = [['xu_ly', `SELECT id FROM viec_xu_ly WHERE trang_thai = 'mo' ORDER BY id LIMIT 1`], ['phoi_hop', `SELECT id FROM sos_coordination_actions WHERE status = 'pending' AND kind = 'gvcn_meeting' ORDER BY id LIMIT 1`],
      ['tinh_hinh', `SELECT id FROM tinh_hinh_hoc_tap WHERE trang_thai = 'mo' AND chieu = 'tvv_gvcn' ORDER BY id LIMIT 1`], ['meeting', `SELECT id FROM meeting_phan WHERE trang_thai = 'mo' ORDER BY id LIMIT 1`]];
    let n = 0;
    for (const [loai, sql] of ds) {
      const r = get(sql); if (!r) continue; n++;
      const k0 = khoi(r.id, loai); const cu = loai === 'tinh_hinh' ? k0.han : k0.hanChon;
      const k = sua(r.id, { han: cong(TODAY, 2), hanCu: cu, gio: '10:15', gioCu: null }, loai);
      bang([k.han, k.gio], [cong(TODAY, 2), '10:15'], loai);
    }
    assert(n >= 2, `seed: chỉ có ${n} loại`);
  }));

  check('Dot10-2h · việc giao tay: tạo, việc con lấy hạn việc chính, sửa, đếm muộn, Hoàn tác, bỏ hạn', () => trong(() => {
    const tao = (x: any) => lam(() => vh.createMgmtTask(P.mbManager, { title: 'Việc thử giờ', branchId: P.mbManager.grants[0].branchId, assigneeUserId: P.mbManager.userId, ...x }));
    const t0 = tao({ due: TODAY, gio: '14:00', viecCon: [{ title: 'Con có giờ', due: TODAY, gio: '09:00' }, { title: 'Con lấy hạn việc chính' }] });
    const xem = () => vh.mgmtTaskDetail(P.mbManager, t0.id);
    const x1 = luc('14:00', xem), x2 = luc('14:01', xem);
    bang([x1.due, x1.gio, x1.overdue, x2.overdue], [TODAY, '14:00', false, true], 'chi tiết');
    const con = (x: any) => x.subtasks.map((c: any) => [c.title, c.gio ?? null, c.overdue]).sort();
    bang([con(x1), con(x2)], [[['Con có giờ', '09:00', true], ['Con lấy hạn việc chính', '14:00', false]], [['Con có giờ', '09:00', true], ['Con lấy hạn việc chính', '14:00', true]]], 'việc con');
    const ds = luc('14:01', () => vh.listMgmtTasks(P.mbManager, {})).rows.find((r: any) => r.id === t0.id);
    bang([ds?.gio, ds?.overdue], ['14:00', true], 'danh sách');
    const s = (b: any) => lam(() => vh.editMgmtTask(P.mbManager, t0.id, b));
    s({ title: 'Đổi tên', due: TODAY }); bang(lam(xem).gio, '14:00', 'form gửi lại ngày cũ, không gửi giờ');
    s({ due: TODAY, gio: '16:30', gioCu: '14:00' }); bang(lam(xem).gio, '16:30', 'chỉ đổi giờ');
    bang(ma(() => vh.editMgmtTask(P.mbManager, t0.id, { due: TODAY, gio: '18:00', gioCu: '14:00' })), 409, 'hai người');
    bang(ma(() => vh.editMgmtTask(P.mbManager, t0.id, { due: TODAY, gio: '25:00' })), 400, 'giờ sai');
    bang(lam(xem).dueHistory.map((h: any) => [h.old, h.new]), [[`${TODAY} 14:00`, `${TODAY} 16:30`]], 'lịch sử');
    s({ due: cong(TODAY, 1) }); bang([lam(xem).due, lam(xem).gio], [cong(TODAY, 1), null], 'đổi ngày không gửi giờ');
    s({ due: TODAY, gio: '16:30' }); s({ due: null }); bang([lam(xem).due, lam(xem).gio, dongGio('van_hanh', t0.id)], [null, null, null], 'bỏ hạn');
    s({ due: TODAY, gio: '08:00' }); lam(() => vh.xoaViec(P.mbManager, t0.id));
    bang(get(`SELECT COUNT(*) n FROM viec_han_gio WHERE loai = 'van_hanh' AND ref_id NOT IN (SELECT id FROM tasks)`).n, 0, 'xoá việc dọn giờ');
  }));

  check('Dot10-2i · Mở lại việc tay đã quá hạn: hạn mới không mang giờ cũ; Hoàn tác trả ngày và giờ', () => trong(() => {
    const h = cong(TODAY, -2);
    const id = lam(() => vh.createMgmtTask(P.admin, { title: 'Việc quá hạn', branchId: P.mbManager.grants[0].branchId, due: h, gio: '14:00' })).id;
    const s = (b: any) => lam(() => vh.updateMgmtTask(P.admin, id, b));
    s({ progress: 'done' }); s({ progress: 'doing' });
    const a = lam(() => vh.mgmtTaskDetail(P.admin, id)); assert(a.due > TODAY && a.gio === null, `mở lại: ${a.due} ${a.gio}`);
    s({ progress: 'done', nhanh: true });
    const b = lam(() => vh.mgmtTaskDetail(P.admin, id)); bang([b.due, b.gio], [h, '14:00'], 'Hoàn tác');
  }));

  check('Dot10-2k · đề nghị hạn mới có giờ: thẻ mang giờ, duyệt áp cả giờ, huỷ trả giờ cũ; chỉ đổi giờ vẫn gửi được', () => trong(() => {
    const cn = P.mbManager.grants[0].branchId;
    const nhan = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users x ON x.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active' AND x.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 1`, cn).u;
    const id = lam(() => vh.createMgmtTask(P.mbManager, { title: 'Việc đề nghị', branchId: cn, assigneeUserId: nhan, due: TODAY, gio: '14:00' })).id;
    const pn = loadPrincipal(nhan);
    bang(ma(() => dn.deNghiHan(pn, 'van_hanh', id, { han: TODAY, gio: '14:00', lyDo: 'x' })), 400, 'trùng cả ngày lẫn giờ');
    bang(ma(() => dn.deNghiHan(pn, 'van_hanh', id, { han: TODAY, gio: '26:00', lyDo: 'x' })), 400, 'giờ sai');
    const r = lam(() => dn.deNghiHan(pn, 'van_hanh', id, { han: TODAY, gio: '17:00', lyDo: 'Chờ lớp tan' }));
    bang([r.hanDeNghi?.han, r.hanDeNghi?.gio], [TODAY, '17:00'], 'thẻ');
    const yc = get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, id);
    lam(() => dn.apDungDeNghiHan(P.mbManager, yc));
    const xem = () => lam(() => vh.mgmtTaskDetail(P.mbManager, id));
    bang([xem().due, xem().gio], [TODAY, '17:00'], 'duyệt');
    lam(() => dn.huyDuyetHan(P.mbManager, { ...yc, trang_thai: 'duyet' }));
    bang([xem().due, xem().gio], [TODAY, '14:00'], 'huỷ duyệt');
  }));

  check('Dot10-2m · trong một request bảng giờ hạn đọc một lần, dù gọi nhiều chỗ', () => trong(() => {
    chayTrongRequest('PATCH', () => { const a = soCauSql(); gioHan('bao_ph', 1, TODAY); gioHan('sos', 2, TODAY); gioHanLo()('van_hanh', 3, TODAY); bang(soCauSql() - a, 1, 'số câu'); });
  }));
  check('Dot10-2n · đọc giờ gõ ở ô hạn', () => {
    bang(['14', '14:00', '1430', '930', '9h30', '9h', '14.30', ' 23:59 ', ''].map(d.docGio), ['14:00', '14:00', '14:30', '09:30', '09:30', '09:00', '14:30', '23:59', null], 'đúng');
    bang(['24:00', '9:75', 'abc', '14:0', '12345'].map(d.docGio), Array(5).fill(undefined), 'sai');
  });
  check('Dot10-2o · bước Tuyến và việc Phối hợp SOS mang giờ của hạn; quá giờ hôm nay = quá hạn', () => trong(() => {
    const r = get(`SELECT id, attempt_id AS a FROM sos_coordination_actions WHERE status = 'pending' AND kind = 'gvcn_meeting' ORDER BY id LIMIT 1`);
    assert(r, 'seed: cần Meeting CX');
    const buoc = () => lam(() => dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(r.a) })).buoc.find((b: any) => b.viec?.loai === 'phoi_hop' && b.viec.id === r.id);
    assert(buoc() && !buoc().gio, 'chưa đặt giờ thì bước không mang giờ');
    const cu = khoi(r.id, 'phoi_hop').hanChon;
    const a = luc('14:00', () => suaHanPhoiHop(P.admin, r.id, { han: TODAY, hanCu: cu, gio: '14:00', gioCu: null }));
    bang([a.han, a.gio, a.quaHan, buoc().han, buoc().gio], [TODAY, '14:00', false, TODAY, '14:00'], 'đúng giờ');
    bang(luc('14:01', () => suaHanPhoiHop(P.admin, r.id, { han: TODAY, hanCu: TODAY, gio: '14:00', gioCu: '14:00' })).quaHan, true, 'quá giờ');
  }));
  check('Dot10-2l · việc chính SOS: đặt giờ, Hoàn tác "Mở lại" không ghi chuỗi có giờ vào cột ngày', () => trong(() => {
    const r = get(`SELECT attempt_id AS id FROM sos_coordination_actions WHERE status = 'pending' AND attempt_id IS NOT NULL ORDER BY attempt_id LIMIT 1`);
    assert(r, 'seed: cần lượt SOS');
    const doc = () => lam(() => chaCuaLuot([r.id], P.admin).get(r.id));
    const c0 = doc();
    const c = lam(() => suaHanCha(P.admin, r.id, { han: TODAY, hanCu: c0.hanChon, gio: '14:00', gioCu: c0.gio ?? null }));
    bang([c.han, c.gio], [TODAY, '14:00'], 'đặt giờ');
    bang(ma(() => suaHanCha(P.admin, r.id, { han: TODAY, hanCu: TODAY, gio: '15:00', gioCu: null })), 409, 'hai người');
    lam(() => suaHanCha(P.admin, r.id, { han: cong(TODAY, 1), hanCu: TODAY }));
    bang([doc().gio, get('SELECT han_chon h FROM viec_sos_cha WHERE attempt_id = ?', r.id).h], [null, cong(TODAY, 1)], 'đổi ngày');
    lam(() => suaHanCha(P.admin, r.id, { han: cong(TODAY, -3), hanCu: cong(TODAY, 1), gio: '08:00' }));
    lam(() => hoanThanhCha(P.admin, r.id, {})); lam(() => hoanThanhCha(P.admin, r.id, { hoanTac: true })); lam(() => hoanThanhCha(P.admin, r.id, { nhanh: true }));
    bang([get('SELECT han_chon h FROM viec_sos_cha WHERE attempt_id = ?', r.id).h, doc().gio], [cong(TODAY, -3), '08:00'], 'Hoàn tác Mở lại');
  }));
  console.log('\nĐỢT 10 — khung Nhắc việc');
  const NV = (key: string, o: Record<string, unknown> = {}) => ({ key, studentId: null, urgency: 'normal', mine: true, group: 'cause', due: '2026-12-22', ...o });
  const NAY = '2026-12-22', khoaNv = (x: any[]) => x.map((y) => y.key).join(',');
  check('Dot10-3a · Nhắc việc chia Hôm nay · Muộn · Sắp tới: ngày thứ 7 vào, thứ 8 không; Khẩn / bị trả lại hạn xa hoặc không hạn vẫn vào; qua giờ = Muộn; số nút = Hôm nay + Muộn', () => {
    const ds = [
      NV('muon', { urgency: 'overdue', due: '2026-12-19' }), NV('nay', { urgency: 'today' }),
      NV('nay-18h', { urgency: 'today', gio: '18:00' }), NV('nay-qua-gio', { urgency: 'today', gio: '14:00' }),
      NV('mai', { due: '2026-12-23' }), NV('thu-7', { due: '2026-12-28' }), NV('thu-8', { due: '2026-12-29' }), NV('khong-han', { due: null }),
      NV('khan-xa', { due: '2027-01-20', khan: true }), NV('tra-lai', { group: 'yt_tra_lai', due: null }), NV('khan-muon', { urgency: 'overdue', due: '2026-12-19', khan: true }),
      NV('tam-dung', { due: '2026-12-20', choGvSua: true }), NV('nguoi-khac', { mine: false, urgency: 'overdue', due: '2026-12-19' }), NV('cham|cc', { urgency: 'overdue', due: '2026-12-19' }),
    ];
    const k = d.chiaNhacViec(ds, NAY, '15:00');
    bang([khoaNv(k.nay), khoaNv(k.muon), khoaNv(k.toi), k.n], ['nay-18h,nay', 'khan-muon,muon,nay-qua-gio', 'mai,thu-7,khan-xa,tra-lai', 5], 'chia');
    bang(d.chiaNhacViec(ds, NAY, '14:00').muon.length, 2, 'đúng giờ chưa muộn');
    bang([d.chiaNhacViec([], NAY, '00:00').n, d.chiaNhacViec([], NAY, '00:00').toi.length], [0, 0], 'rỗng');
  });
  check('Dot10-3b · gom theo việc: loại có hạn sớm nhất trước, trong loại hạn sớm trước, cùng hạn Khẩn trước, không cắt; Trao đổi với PH mỗi loại một nhóm', () => {
    const bp = (key: string, loaiBaoPh: string, due: string) => NV(key, { group: 'bao_ph_yt', loaiBaoPh, due });
    const ds = [NV('c2', { due: '2026-12-26' }), NV('d1', { group: 'score', due: '2026-12-24', gio: '14:00' }), NV('c1', { due: '2026-12-24' }), NV('ck', { due: '2026-12-26', khan: true }),
      bp('t', 'test', '2026-12-25'), bp('v', 'vi_pham', '2026-12-25'), bp('t2', 'test', '2026-12-27'), NV('ph', { group: 'phoi_hop', due: '2026-12-28' })];
    const g = d.gomNhacViec(ds);
    bang(g.map((x: any) => [x.ten, khoaNv(x.ds)]), [['Nhập điểm', 'd1'], ['Xác nhận Case', 'c1,ck,c2'], ['Trao đổi với PH về kết quả Test', 't,t2,ph'], ['Trao đổi với PH về vi phạm', 'v']], 'gom');
    bang(g.reduce((n: number, x: any) => n + x.ds.length, 0), ds.length, 'số dòng');
    const loai = ['vi_pham', 'nhac_nho', 'tinh_hinh', 'sos', 'meeting', 'test', 'chuyen_lop'].map((l) => d.tenNhomNhac({ group: 'bao_ph_yt', loaiBaoPh: l }));
    bang(new Set(loai).size, 7, 'bảy loại bảy tên');
  });
  check('Dot10-3c · màu hạn: hôm nay và hai ngày tới vàng, ngày thứ 4 màu thường', () => {
    bang(['2026-12-22', '2026-12-24', '2026-12-25'].map((due) => d.laGanHan(NV('x', { due }), NAY)), [true, true, false], 'gần hạn');
  });
  check('Dot10-3d · dòng: một HV thì tên, nhiều HV thì số; mã lớp không lặp; việc giao tay đứng chỗ lớp + HV', () => {
    const c = (id: number, ten: string) => ({ studentId: id, studentName: ten });
    const o = (x: Record<string, unknown>) => { const r = d.dongNhac(NV('x', x)); return [r.lop, r.chu, r.ten.length]; };
    bang(o({ classCode: 'CP FT 116', studentId: 5, studentName: 'Phạm Tuấn Kiệt' }), ['CP FT 116', 'Phạm Tuấn Kiệt', 1], 'một HV');
    bang(o({ classCode: 'CP FT 116', studentName: 'Lớp CP FT 116', con: [c(1, 'A B'), c(2, 'C D'), c(1, 'A B')] }), ['CP FT 116', '2 HV', 2], 'nhiều HV');
    bang(o({ classCode: 'CP FT 116', studentName: 'Lớp CP FT 116', emIds: [1, 2, 3] }), ['CP FT 116', '3 HV', 0], 'cả lớp có số');
    bang(o({ classCode: 'CP FT 116', studentName: 'Lớp CP FT 116', count: 6 }), ['CP FT 116', '6 HV', 0], 'chỉ có số (Viết Báo cáo PH)');
    bang(o({ classCode: 'CP FT 116', studentName: '2 HV', count: 2, emTen: ['A B', 'C D'] }), ['CP FT 116', '2 HV', 2], 'tên rê chuột');
    bang(o({ classCode: 'CP FT 116', studentName: 'Lớp CP FT 116' }), ['CP FT 116', '', 0], 'cả lớp');
    bang(o({ classCode: 'MB FT 104', studentName: 'Chuyển lớp · MB FT 104' }), ['MB FT 104', 'Chuyển lớp', 0], 'bỏ mã lớp lặp');
    bang(o({ group: 'mgmt', studentName: 'Gọi phụ huynh về lịch học bù' }), [null, 'Gọi phụ huynh về lịch học bù', 0], 'giao tay');
    bang(o({ group: 'mgmt', classCode: 'MB FT 104', studentName: 'Rà danh sách' }), [null, 'Rà danh sách', 0], 'giao tay có lớp');
  });
  /* ------------------------------------------------------------------ Việc 5 · N333: hạn chuyển lớp theo tuần vào lớp */
  console.log('\nĐỢT 10 — hạn chuyển lớp theo tuần HV vào lớp');
  const { setConfig } = dm;
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const sch: any = await import('../classes/schedule.ts');
  const T4 = '2026-12-30', W0401 = '2027-01-04', W1101 = '2027-01-11', W1801 = '2027-01-18';
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const nhieu = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); ch.xoaNhoHan(); };
  const cl = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { ngay(T4); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); ch.xoaNhoHan(); } };
  const MB5 = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV5 = nhieu(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 3`, MB5).map((r) => r.u as number);
  const TVV5 = mot(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1 LIMIT 1`, MB5).u as number;
  let stt = 0;
  const lop5 = (kind: string, bat: string, gv: number) => {
    stt += 1;
    const id = intake.createClass(P.admin, { code: `MB-D105${stt}`, branchId: MB5, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(gv, id, `${T4}T03:00:00.000Z`);
    return id;
  };
  const em5 = (l: number) => {
    stt += 1;
    const now = `${T4}T03:00:00.000Z`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?,'active',?,?)`)
      .run(`PISA-D105${stt}`, `Hoc vien D105${stt}`, `hoc vien d105${stt}`, MB5, now, TVV5).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active','2026-11-09',?)`).run(sid, l, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?,1,NULL,'FOU','2026-11-09','active',?)`).run(sid, now);
    return sid;
  };
  /** Lớp nguồn FOU cuối khoá + hai lớp đích BE. */
  const dung5 = () => { const o = { nguon: lop5('FOU', '2026-11-09', GV5[0]), dich: lop5('BE', '2026-12-28', GV5[1]), dich2: lop5('BE', '2026-12-28', GV5[2]) }; xoaNho(); return o; };
  const ra5 = (nguon: number, ds: { sid: number; dich: number; tuan: string }[]) => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ds.map((x) => ({ studentId: x.sid, huong: 'len_lop', toClassId: x.dich, tuan: x.tuan })) });
    assert(r.ok.length === ds.length, JSON.stringify(r.failed)); xoaNho();
  };
  const lenh5 = (sid: number) => mot('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);
  const tvv5 = (sid: number) => nhieu('SELECT * FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid);
  const bpxl5 = (l: number) => nhieu(`SELECT * FROM viec_nhan_tin WHERE class_id = ? AND trang_thai != 'bo' ORDER BY id`, l);
  /** [TVV, bàn giao GVCN, bàn giao GVBM, BPXL] của một HV sang lớp đích. */
  const ba = (sid: number, dich: number) => { const l = lenh5(sid); return [tvv5(sid).at(-1)?.han, l.han_gvcn, l.han_gvbm, bpxl5(dich).at(-1)?.han]; };
  /** N430 (chủ SP 24/12): BPXL thôi theo tuần vào, hạn = `hanChuNhat` ngày giao việc; ba vai kia giữ N333. */
  const bon = (x: string, bpxl = d.hanChuNhat(dm.demoToday())) => [x, x, x, bpxl];

  check('Dot10-5a · hanTruocTuanVao: Chủ nhật trước tuần vào, tối thiểu 3 ngày (N479); hanBanGiaoLenh "Từ tuần" theo mốc này kể cả Cuối khoá, "Ngay hôm nay" như trước', () => {
    bang([d.hanTruocTuanVao(W1101, T4), d.hanTruocTuanVao(W0401, '2027-01-02'), d.hanTruocTuanVao(W0401, '2027-01-03'), d.hanTruocTuanVao(W0401, '2027-01-06')],
      ['2027-01-10', '2027-01-05', '2027-01-06', '2027-01-09'], 'mốc');
    const o = { nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal: W1101, ngay: T4 };
    bang([d.hanBanGiaoLenh({ ...o, tuanVao: W1101 }).gvcn, d.hanBanGiaoLenh({ ...o, tuanVao: T4 }).gvcn, d.hanBanGiaoLenh({ ...o, tuanFinal: null, tuanVao: T4 }).gvbm], ['2027-01-10', '2027-01-17', '2027-01-03'], 'bàn giao');
  });
  check('Dot10-5b · vào T2 11/01 → TVV, bàn giao đều CN 10/01; đổi sang 18/01 → 17/01; về 04/01 → 03/01; BPXL giữ CN tuần ra lệnh (N430)', cl(() => {
    const { nguon, dich } = dung5(); const s = em5(nguon);
    for (const [tuan, han] of [[W1101, '2027-01-10'], [W1801, '2027-01-17'], [W0401, '2027-01-03']]) {
      ra5(nguon, [{ sid: s, dich, tuan }]);
      bang(ba(s, dich), bon(han), `vào ${tuan}`);
    }
    bang([tvv5(s).length, bpxl5(dich).length], [1, 1], 'không thêm việc');
  }));
  check('Dot10-5c · ra lệnh T7 02/01 vào 04/01 → 05/01; ra lệnh CN 03/01 → 06/01: cả bốn vai ít nhất 3 ngày (N430, N479)', cl(() => {
    for (const n of ['2027-01-02', '2027-01-03']) {
      ngay(n);
      const { nguon, dich } = dung5(); const s = em5(nguon);
      ra5(nguon, [{ sid: s, dich, tuan: W0401 }]);
      bang(ba(s, dich), bon(cong(n, 3)), `ra lệnh ${n}`);
    }
  }));
  check('Dot10-5d · hai HV cùng lô vào 04/01 và 18/01 → mỗi HV một hạn, việc BPXL một hạn 03/01 (tuần ra lệnh); HV thứ nhất bị huỷ → giữ; HV thêm cùng ngày → giữ (N430)', cl(() => {
    const { nguon, dich } = dung5(); const [a, b, c] = [em5(nguon), em5(nguon), em5(nguon)];
    ra5(nguon, [{ sid: a, dich, tuan: W0401 }, { sid: b, dich, tuan: W1801 }]);
    bang([ba(a, dich), ba(b, dich)], [bon('2027-01-03'), ['2027-01-17', '2027-01-17', '2027-01-17', '2027-01-03']], 'hai HV');
    lenh.huyLenh(P.mbManager, lenh5(a).id, null); xoaNho();
    bang([bpxl5(dich).length, bpxl5(dich)[0].han], [1, '2027-01-03'], 'HV thứ nhất rời');
    ra5(nguon, [{ sid: c, dich, tuan: W1101 }]);
    bang([bpxl5(dich).length, bpxl5(dich)[0].han], [1, '2027-01-03'], 'HV thêm');
  }));
  const final5 = (sid: number, lopId: number) => {
    const cy = mot('SELECT id FROM learning_cycles WHERE student_id = ?', sid).id;
    const luc = `${dm.demoToday()}T03:00:00.000Z`;
    const at = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?,?,1,'final',?,'done',?)`).run(cy, sid, lopId, luc).lastInsertRowid);
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?,?,'bao_ph_tvv','pending',?)`).run(at, sid, luc);
    bp.dongBoViecTvvLuot([at]); xoaNho();
  };
  check('Dot10-5e · Final có điểm 08/01 → gộp vào việc Chuyển lớp, hạn giữ 10/01; có điểm 12/01 → việc riêng; lệnh ra sau Final → hạn theo tuần vào, không lấy muộn hơn', cl(() => {
    const { nguon, dich } = dung5(); const [a, b, c] = [em5(nguon), em5(nguon), em5(nguon)];
    ra5(nguon, [{ sid: a, dich, tuan: W1101 }, { sid: b, dich, tuan: W1101 }]);
    ngay('2027-01-08'); final5(a, nguon);
    bang(tvv5(a).map((v) => [v.phoi_hop_id != null, v.lenh_chuyen_id != null, v.han]), [[true, true, '2027-01-10']], 'gộp');
    ngay('2027-01-12'); final5(b, nguon);
    bang(tvv5(b).map((v) => [v.phoi_hop_id != null, v.lenh_chuyen_id != null, v.trang_thai]), [[false, true, 'mo'], [true, false, 'mo']], 'tách');
    bang(tvv5(b)[0].han, '2027-01-10', 'việc Chuyển lớp giữ hạn');
    ngay(T4); final5(c, nguon);
    ra5(nguon, [{ sid: c, dich, tuan: W0401 }]);
    bang(tvv5(c).map((v) => [v.lenh_chuyen_id != null, v.han]), [[true, '2027-01-03']], 'lệnh sau Final');
    const s2 = em5(nguon); final5(s2, nguon);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE student_id = ?').run('2027-01-30', s2);
    ra5(nguon, [{ sid: s2, dich, tuan: W0401 }]);
    bang(tvv5(s2)[0].han, '2027-01-03', 'không lấy hạn muộn hơn');
  }));
  check('Dot10-5f · giữ như trước: "Ngay hôm nay", báo lại lệnh huỷ, hạn đã tự chọn, bàn giao đã xác nhận; việc cũ không đổi hạn khi lưu lại cùng tuần', cl(() => {
    const { nguon, dich } = dung5(); const [a, b, c, e] = [em5(nguon), em5(nguon), em5(nguon), em5(nguon)];
    ra5(nguon, [{ sid: a, dich, tuan: T4 }]);
    const cu = d.hanBanGiaoLenh({ nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal: sch.classProgress(nguon).finalWeekStart, ngay: T4, tuanVao: T4 }).gvcn;
    assert(lenh5(a).trang_thai === 'da_chuyen' && lenh5(a).han_gvcn === cu && !tvv5(a).length, `ngay hôm nay ${lenh5(a).han_gvcn}`);
    ra5(nguon, [{ sid: b, dich, tuan: W1101 }]);
    bp.ghiKetQuaBaoPh(loadPrincipal(TVV5), { viecIds: [tvv5(b)[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo' });
    lenh.huyLenh(P.mbManager, lenh5(b).id, null); xoaNho();
    bang([tvv5(b).length, tvv5(b)[1].han], [2, d.hanChuNhat(T4)], 'báo lại lệnh huỷ');
    ra5(nguon, [{ sid: c, dich, tuan: W1101 }]);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE student_id = ?').run('2027-01-07', c);
    bg.xacNhanBanGiao(loadPrincipal(GV5[0]), lenh5(c).id, 'HV chăm, ngại nói trước lớp.'); xoaNho();
    ra5(nguon, [{ sid: c, dich, tuan: W1801 }]);
    bang([tvv5(c)[0].han_chon, tvv5(c)[0].han, lenh5(c).han_gvcn], ['2027-01-07', '2027-01-17', '2027-01-10'], 'tự chọn + đã xác nhận');
    ra5(nguon, [{ sid: e, dich, tuan: W1101 }]);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE student_id = ?').run('2027-01-03', e);
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE student_id = ?').run('2027-01-05', '2027-01-05', e);
    conn.prepare('UPDATE viec_nhan_tin SET han = ? WHERE id = ?').run('2027-01-03', bpxl5(dich)[0].id);
    ra5(nguon, [{ sid: e, dich, tuan: W1101 }]);
    bang(ba(e, dich), ['2027-01-03', '2027-01-05', '2027-01-05', '2027-01-03'], 'lưu lại cùng tuần');
  }));
  check('Dot10-5g · đổi lớp đến cuối khoá → bàn giao làm lại theo tuần từng HV; huỷ rồi khôi phục khi tuần đã qua → cả ba theo tuần mới', cl(() => {
    const { nguon, dich, dich2 } = dung5(); const [a, b] = [em5(nguon), em5(nguon)];
    ra5(nguon, [{ sid: a, dich, tuan: W0401 }, { sid: b, dich, tuan: W1801 }]);
    ra5(nguon, [{ sid: a, dich: dich2, tuan: W0401 }, { sid: b, dich: dich2, tuan: W1801 }]);
    bang([ba(a, dich2), ba(b, dich2)], [bon('2027-01-03'), ['2027-01-17', '2027-01-17', '2027-01-17', '2027-01-03']], 'đổi lớp');
    lenh.huyLenh(P.mbManager, lenh5(a).id, null);
    ngay('2027-01-05');
    conn.prepare(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?`).run(W0401, lenh5(a).id);
    let hoi = 0;
    try { lenh.khoiPhucLenh(P.mbManager, [lenh5(a).id]); } catch (x: any) { hoi = x.status; }
    assert(hoi > 0, 'tuần đã qua thì hỏi');
    voiXacNhan(() => lenh.khoiPhucLenh(P.mbManager, [lenh5(a).id])); xoaNho();
    bang([lenh5(a).tuan_bat_dau, ...ba(a, dich2)], [W1101, ...bon('2027-01-10')], 'khôi phục dời tuần');
  }));
  check('Dot10-5h · đổi GV từ tuần sau: Bàn giao hạn Chủ nhật trước tuần GV mới dạy, dời mốc → hạn theo; Nhận thông tin theo ngày lưu, dời mốc → giữ (N430); đổi ngay như trước', cl(() => {
    const { dich, dich2 } = dung5();
    const slot = (u: number) => [{ userId: u, skill: null, isCore: true }, { userId: u, skill: 'listening', isCore: false }];
    const luu = (l: number, u: number, hieuLuc: unknown) => { const r = pc.luuPhanCong(P.mbManager, { lop: [{ classId: l, slots: slot(u) }], hieuLuc }); xoaNho(); return r; };
    luu(dich, GV5[0], { loai: 'tuan', tuanId: week.ensurePeriod(W1101).id });
    const han = (l: number) => [mot('SELECT han FROM ban_giao_gv WHERE class_id = ? ORDER BY id DESC LIMIT 1', l)?.han, bpxl5(l)[0]?.han];
    bang(han(dich), ['2027-01-10', d.hanChuNhat(T4)], 'từ tuần');
    pc.doiMocCho(P.mbManager, nhieu(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, dich).map((r) => r.id), { loai: 'tuan', tuanId: week.ensurePeriod(W1801).id }); xoaNho();
    bang(han(dich), ['2027-01-17', d.hanChuNhat(T4)], 'dời mốc');
    luu(dich2, GV5[0], { loai: 'hom-nay' });
    bang(han(dich2), [d.hanBanGiaoGv(T4), d.hanChuNhat(T4)], 'đổi ngay');
  }));
  check('Dot10-5i · Head duyệt Đề xuất chuyển lớp: hạn sớm hơn trong hai mốc (theo ngày gửi, trước tuần vào); GVCN đổi tuần hay lý do thì tính lại, lưu không đổi gì thì giữ', cl(() => {
    const { nguon, dich } = dung5(); const gv = loadPrincipal(GV5[0]);
    ngay('2027-01-02');
    const gui = (tuan: string | null) => { const s = em5(nguon); xoaNho(); return lenh.guiDeXuatChuyenLop(gv, s, { toClassId: dich, tuan, lyDo: 'Hợp trình độ' }).id as number; };
    const han = (id: number) => mot('SELECT han_duyet h FROM yeu_cau_duyet WHERE id = ?', id).h;
    const thuong = d.hanDuyetMacDinh('de_xuat_chuyen_lop', '2027-01-02');
    const [gan, xa, trong, nay] = [gui(W0401), gui(W1801), gui(null), gui('2027-01-02')];
    bang([gan, xa, trong, nay].map(han), ['2027-01-03', thuong, thuong, thuong], 'lúc gửi');
    yc.suaYeuCau(gv, gan, { toClassId: dich, tuan: W1801, lyDo: 'Hợp trình độ' });
    yc.suaYeuCau(gv, xa, { toClassId: dich, tuan: W0401, lyDo: 'Hợp trình độ' });
    bang([gan, xa].map(han), [thuong, '2027-01-03'], 'đổi tuần');
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run('2027-01-09', xa);
    yc.suaYeuCau(gv, xa, { toClassId: dich, tuan: W0401, lyDo: 'Hợp trình độ' }); bang(han(xa), '2027-01-09', 'lưu không đổi gì');
    yc.suaYeuCau(gv, xa, { toClassId: dich, tuan: W0401, lyDo: 'Đổi lý do' }); bang(han(xa), '2027-01-03', 'sửa lý do');
  }));
  check('Dot10-5k · dời tuần Final của lớp nguồn: hạn bàn giao lệnh "Từ tuần" theo tuần vào lớp, không theo Final', cl(() => {
    const { nguon, dich } = dung5(); const s = em5(nguon);
    ra5(nguon, [{ sid: s, dich, tuan: W1801 }]);
    const cu = sch.classProgress(nguon).finalWeekStart;
    sch.setClassProgress(P.mbManager, nguon, { finalWeek: 7 }); xoaNho();
    assert(sch.classProgress(nguon).finalWeekStart !== cu, 'Final có dời');
    bang([lenh5(s).han_gvcn, lenh5(s).han_gvbm], ['2027-01-17', '2027-01-17'], 'dời Final');
  }));
  /* ------------------------------------------------------------------ Việc 6 · N334: Head không duyệt thì làm theo người gửi */
  console.log('\nĐỢT 10 — quá hạn duyệt thì làm theo yêu cầu');
  const cases: any = await import('../cases/cases.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const suaTt: any = await import('../duyet/deXuatSua.ts');
  const dnh: any = await import('../worklist/deNghiHan.ts');
  const dnb: any = await import('../yThuc/deNghiBo.ts');
  const vt: any = await import('../worklist/mgmttasks.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const G = '2026-09-14', HEAD = P.mbManager, GVL = P.lrTeacher;
  const the = (id: number) => mot('SELECT * FROM yeu_cau_duyet WHERE id = ?', id);
  const cuoi = (loai: string) => mot('SELECT MAX(id) i FROM yeu_cau_duyet WHERE loai = ?', loai).i as number;
  const quet = () => { conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`).run(); xoaNho(); yc.quetYeuCau(); xoaNho(); };
  const khoa6 = (v: string | null) => { conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_TU_DUYET); if (v !== null) setConfig(mg.KHOA_TU_DUYET, v); xoaNho(); };
  /** Chỉ các thẻ này còn hạn duyệt — thẻ có sẵn của bộ mẫu không lẫn vào lượt quét. */
  const chiCon = (...ids: number[]) => { conn.prepare(`UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho' AND id NOT IN (${ids.join(',')})`).run(); xoaNho(); };
  const lop6 = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const em6 = () => {
    const sid = em5(lop6);
    conn.prepare('UPDATE learning_cycles SET route = ?, programme_code = NULL, started_at = ? WHERE student_id = ?').run('LT1', '2026-07-27', sid);
    return sid;
  };
  const case6 = () => cases.reportIssue(GVL, { studentId: em6(), topic: 'listening', title: `Nghe sót ${stt}`, summary: 'Section 1–2 sai 6/20 câu điền số.',
    primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `d106-${stt}` }).id as number;
  const pa6 = (caseId: number, o: Record<string, unknown> = {}) => Math.max(...cases.recordIntervention(GVL, caseId, { kind: 'self_study', description: 'Nghe chép 15 phút mỗi ngày',
    performerSelf: true, status: 'started', startedDate: G, ...o }).interventions.map((i: any) => i.id)) as number;
  const chuyen6 = (tuan: string | null = W1101) => { const { nguon, dich } = dung5(); const s = em5(nguon); xoaNho();
    return { id: lenh.guiDeXuatChuyenLop(loadPrincipal(GV5[0]), s, { toClassId: dich, tuan, lyDo: 'Hợp trình độ' }).id as number, s, nguon, dich }; };
  const viecTay6 = (han = '2026-09-30') => {
    const id = vt.createMgmtTask(HEAD, { title: 'Gọi PH lớp FT 101', assigneeUserId: GVL.userId, due: '2026-09-20', branchId: MB5 }).id as number;
    xoaNho(); dnh.deNghiHan(GVL, 'van_hanh', id, { han, lyDo: 'Chờ PH trả lời' }); xoaNho(); return { viec: id, id: cuoi('doi_han') };
  };
  const bo6 = () => {
    for (const x of nhieu(`SELECT x.id, ta.user_id u FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE x.status = 'pending' ORDER BY x.id`)) {
      try { dnb.deNghiBo(loadPrincipal(x.u), x.id, { reasonCode: Object.keys(d.COORDINATION_REMOVE_REASON_LABEL)[0], reasonText: 'PH đã gặp Head rồi' }); xoaNho(); return { viec: x.id as number, id: cuoi('bo_phoi_hop') }; } catch { xoaNho(); }
    }
    throw new Error('bộ mẫu: cần một bước Phối hợp SOS đề nghị bỏ được');
  };
  /** Chỉ Case máy tạo từ Test gửi "Không cần theo dõi" được — lấy Case có sẵn của bộ mẫu, GV đang dạy lớp HV gửi. */
  const khongTheoDoi6 = (): number => {
    for (const x of nhieu(`SELECT sc.id, ta.user_id u FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = ?
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status = 'active' WHERE sc.status != 'done' AND sc.origin_kind != 'teacher_report' ORDER BY sc.id, ta.is_core DESC`, MB5)) {
      try { sosAuto.guiKhongTheoDoi(loadPrincipal(x.u), x.id, { reasonCode: 'single_incident' }); xoaNho(); return cuoi('khong_theo_doi'); } catch { xoaNho(); }
    }
    throw new Error('bộ mẫu: cần một Case máy tạo gửi "Không cần theo dõi" được');
  };
  type Dung6 = { id: number; nguoiGui: number; duLieu?: unknown };
  const LOAI6: [string, string, () => Dung6][] = [
    ['de_xuat_pa', G, () => { pa6(case6(), { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true, startedDate: undefined }); return { id: cuoi('de_xuat_pa'), nguoiGui: GVL.userId }; }],
    ['sua_thong_tin', G, () => { suaTt.guiDeXuatSua(GVL, em6(), { truong: 'target', moi: 7, lyDo: 'PH đăng ký thi 12/2026, cần 7.0.' }); return { id: cuoi('sua_thong_tin'), nguoiGui: GVL.userId }; }],
    ['sua_thong_tin (lộ trình)', G, () => { suaTt.guiDeXuatSua(GVL, em6(), { truong: 'lo-trinh', moi: 'LT2', lyDo: 'PH đổi lịch thi.' }); return { id: cuoi('sua_thong_tin'), nguoiGui: GVL.userId }; }],
    ['khong_theo_doi', G, () => { const id = khongTheoDoi6(); return { id, nguoiGui: the(id).nguoi_xin }; }],
    ['de_xuat_chuyen_lop', T4, () => { const c = chuyen6(); return { id: c.id, nguoiGui: GV5[0], duLieu: { lopDichId: c.dich, tuan: W1101, resetBac: false } }; }],
    ['xin_xoa', G, () => { const c = case6(); pa6(c); conn.prepare(`UPDATE case_interventions SET preset = 1 WHERE case_id = ?`).run(c); xoaNho(); cases.xoaCase(GVL, c); return { id: cuoi('xin_xoa'), nguoiGui: GVL.userId }; }],
    ['doi_han', G, () => ({ id: viecTay6().id, nguoiGui: GVL.userId })],
    ['bo_phoi_hop', G, () => { const x = bo6(); return { id: x.id, nguoiGui: the(x.id).nguoi_xin }; }],
  ];
  /** Dựng thẻ ở ngày `n`, khoá áp dụng = `n`; trả ngày hết hạn. */
  const dung6 = (n: string, tao: () => Dung6) => { ngay(n); khoa6(n); const t6 = tao(); chiCon(t6.id); return { ...t6, han: the(t6.id).han_duyet as string }; };
  /* Ảnh mọi bảng nghiệp vụ để so "Head bấm" với "quá hạn": bỏ chuông, nhật ký, mốc quét. */
  const BO6 = new Set(['audit_logs', 'notifications', 'moc_he_thong', 'demo_config', 'sqlite_sequence']);
  const BANG6 = nhieu(`SELECT name FROM sqlite_master WHERE type = 'table'`).map((x) => x.name as string).filter((x) => !BO6.has(x) && !x.startsWith('sqlite_'));
  /* Người theo dõi: Head bấm thì Head là người ra lệnh, tự duyệt thì là người gửi — so VIỆC nào có người theo dõi, không so ai. */
  const anh6 = () => new Map(BANG6.map((b) => [b, nhieu(b === 'viec_theo_doi' ? 'SELECT DISTINCT loai, ref_id FROM viec_theo_doi ORDER BY 1, 2' : `SELECT * FROM "${b}"`)]));
  const GIO = /\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g;
  const lech6 = (a: Map<string, any[]>, b: Map<string, any[]>, gui: number) => {
    const ra: string[] = [];
    for (const [t0, x] of a) {
      const y = b.get(t0)!;
      if (x.length !== y.length) { ra.push(`${t0}: ${x.length} dòng ↔ ${y.length}`); continue; }
      x.forEach((r, i) => { for (const k of Object.keys(r)) {
        const [u, v] = [r[k], y[i][k]]; if (u === v) continue;
        if (u === HEAD.userId && (v === null || v === gui)) continue;   // người làm: Head ↔ để trống / người gửi
        if (typeof u === 'string' && typeof v === 'string' && u.replace(GIO, '') === v.replace(GIO, '')) continue;
        if (t0 === 'ghi_dao' && k === 'du_lieu' || t0 === 'thung_rac' && k === 'du_lieu') continue;
        if (t0 === 'journey_events' && k === 'title' && v.includes('quá hạn')) continue;   // Hành trình nói rõ không ai bấm duyệt
        if (t0 === 'yeu_cau_duyet' && k === 'tra_loi' && u === null && v === 'Tự duyệt vì quá hạn') continue;
        ra.push(`${t0}.${k}: ${String(u).slice(0, 60)} ↔ ${String(v).slice(0, 60)}`);
      } });
    }
    return ra;
  };
  const cho6 = (ten: string, fn: () => void) => check(ten, cl(fn));
  const TIN6 = 'Đã làm theo yêu cầu, % chưa trả lời trong hạn';

  for (const [loai, n, tao] of LOAI6) {
    cho6(`Dot10-6a · ${loai}: hết ngày cuối chưa duyệt; hôm sau tự duyệt, mọi bảng giống Head bấm; người gửi + Head mỗi người một tin`, () => {
      const c = dung6(n, tao);
      ngay(c.han); quet(); bang(the(c.id).trang_thai, 'cho', 'đúng ngày cuối');
      ngay(cong(c.han, 1)); assert(n !== T4 || cong(c.han, 1) < W1101, 'tuần vào chưa qua');
      conn.exec('SAVEPOINT s6'); yc.duyetYeuCau(HEAD, c.id, { duLieu: c.duLieu }); const a = anh6(); conn.exec('ROLLBACK TO s6'); conn.exec('RELEASE s6'); xoaNho();
      quet();
      const y = the(c.id);
      bang([y.trang_thai, y.nguoi_duyet, y.tra_loi, y.tu_duyet, y.loi_tu_duyet], ['duyet', null, 'Tự duyệt vì quá hạn', 0, null], 'thẻ');
      bang(lech6(a, anh6(), c.nguoiGui), [], 'so với Head bấm');
      const tin = nhieu(`SELECT user_id u, COUNT(*) n FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ? AND title LIKE ? GROUP BY 1`, c.id, `${TIN6}%`);
      assert(tin.some((x) => x.u === c.nguoiGui) && tin.some((x) => x.u === HEAD.userId) && tin.every((x) => x.n === 1), `tin: ${JSON.stringify(tin)}`);
      bang(mot(`SELECT COUNT(*) n FROM notifications WHERE dedup_key = ? AND title LIKE '%Đã duyệt%'`, `duyet_ket_qua:${c.id}`).n, 0, 'không gửi thêm tin "Đã duyệt"');
      quet(); bang(nhieu(`SELECT 1 FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ? AND title LIKE ?`, c.id, `${TIN6}%`).length, tin.length, 'quét lần hai');
    });
    cho6(`Dot10-6b · ${loai}: Head huỷ quyết định của thẻ tự duyệt, quét lại không tự duyệt nữa; Hoàn tác huỷ vẫn được`, () => {
      const c = dung6(n, tao);
      ngay(cong(c.han, 1)); quet(); bang(the(c.id).trang_thai, 'duyet', 'tự duyệt');
      voiXacNhan(() => yc.huyQuyetDinh(HEAD, c.id)); xoaNho();
      bang([the(c.id).trang_thai, the(c.id).loi_tu_duyet], ['cho', 'Head đã huỷ'], 'huỷ');
      /* N362 mục 5: người gửi chưa đọc tin "Đã làm theo yêu cầu" cũng phải biết quyết định đã bị huỷ — đúng một tin, thay tin cũ. */
      const tinGui = nhieu(`SELECT title FROM notifications WHERE user_id = ? AND entity_type = 'yeu_cau_duyet' AND entity_id = ? AND read_at IS NULL`, c.nguoiGui, c.id).map((x) => x.title);
      assert(tinGui.length === 1 && tinGui[0].startsWith('Head đã huỷ, đang chờ duyệt lại · '), `tin người gửi: ${JSON.stringify(tinGui)}`);
      quet(); bang(the(c.id).trang_thai, 'cho', 'quét lại');
      yc.boHuyQuyetDinh(HEAD, c.id); xoaNho(); bang([the(c.id).trang_thai, the(c.id).loi_tu_duyet], ['duyet', null], 'hoàn tác huỷ');
    });
    cho6(`Dot10-6b2 · ${loai}: Head duyệt rồi huỷ lúc thẻ còn hạn; hết hạn quét không tự duyệt lại`, () => {
      const c = dung6(n, tao);
      yc.duyetYeuCau(HEAD, c.id, { duLieu: c.duLieu }); xoaNho(); voiXacNhan(() => yc.huyQuyetDinh(HEAD, c.id)); xoaNho();
      bang([the(c.id).trang_thai, the(c.id).loi_tu_duyet, the(c.id).han_duyet], ['cho', 'Head đã huỷ', c.han], 'huỷ lúc còn hạn');
      ngay(cong(c.han, 1)); quet(); bang(the(c.id).trang_thai, 'cho', 'hết hạn');
    });
  }

  /** Thẻ không làm được: ở lại, có lý do, một tin mỗi người; quét lần hai không thêm. */
  const khongLam = (id: number, mau: RegExp, gui: number) => {
    quet();
    const y = the(id);
    assert(y.trang_thai === 'cho' && mau.test(y.loi_tu_duyet ?? ''), `${y.loai}: ${y.trang_thai} · ${y.loi_tu_duyet}`);
    const dem = () => nhieu(`SELECT user_id u, COUNT(*) n FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ? AND title LIKE 'Chưa làm theo được%' GROUP BY 1 ORDER BY 1`, id);
    const lan1 = dem(); assert(lan1.some((x) => x.u === gui) && lan1.some((x) => x.u === HEAD.userId) && lan1.every((x) => x.n === 1), `tin lỗi: ${JSON.stringify(lan1)}`);
    quet(); bang(dem(), lan1, 'quét lần hai');
  };
  const loi6 = (ten: string, n: string, mau: RegExp, tao: () => Dung6, pha?: (c: Dung6) => void) => cho6(`Dot10-6c · ${ten}: thẻ ở lại, có lý do, một tin`, () => {
    const c = dung6(n, tao); ngay(cong(c.han, 1)); pha?.(c); xoaNho(); khongLam(c.id, mau, c.nguoiGui);
  });
  loi6('chuyển lớp chưa chọn lớp đến', T4, /^Chưa chọn lớp chuyển đến/, () => { const { nguon } = dung5(); const s = em5(nguon); xoaNho();
    return { id: lenh.guiDeXuatChuyenLop(loadPrincipal(GV5[0]), s, { toClassId: null, tuan: null, lyDo: 'Hợp trình độ' }).id, nguoiGui: GV5[0] }; });
  loi6('chuyển lớp, lớp đến đã đóng', T4, /^Lớp chuyển đến đã đóng/, () => ({ id: chuyen6().id, nguoiGui: GV5[0] }),
    (c) => conn.prepare(`UPDATE classes SET status = 'closed' WHERE id = json_extract((SELECT du_lieu FROM yeu_cau_duyet WHERE id = ?), '$.lopDichId')`).run(c.id));
  loi6('chuyển lớp, tuần vào đã qua', T4, /^Tuần vào lớp .*đã qua/, () => { const id = chuyen6(W0401).id; conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run('2027-01-12', id); return { id, nguoiGui: GV5[0] }; });
  loi6('sửa thông tin loại khác', G, /^Head phải tự làm ở màn gốc/, () => { suaTt.guiDeXuatSua(GVL, em6(), { truong: 'khac', moi: 'Cập nhật số điện thoại PH', lyDo: 'PH đổi số hôm qua.' }); return { id: cuoi('sua_thong_tin'), nguoiGui: GVL.userId }; });
  loi6('hạn mới đã qua', G, /^Hạn đề nghị .*đã qua/, () => ({ id: viecTay6('2026-09-16').id, nguoiGui: GVL.userId }));
  loi6('Case đủ 3 PA', G, /3 PA/, () => { const k = case6(); pa6(k); pa6(k); pa6(k, { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true, startedDate: undefined }); return { id: cuoi('de_xuat_pa'), nguoiGui: GVL.userId }; },
    (c) => conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, needs_approval, approval_state, started_date, performer_user_id, created_at, updated_at, recorded_by)
      SELECT case_id, 'self_study', 'PA thứ ba', 'started', 0, NULL, ?, performer_user_id, created_at, updated_at, recorded_by FROM case_interventions WHERE id = ?`).run(G, the(c.id).doi_tuong_id));

  cho6('Dot10-6d · thẻ lỗi không kéo thẻ khác; người gửi sửa thẻ lỗi thì xoá lỗi và thử lại', () => {
    ngay(T4); khoa6(T4);
    const tot = chuyen6(), xau = (() => { const { nguon } = dung5(); const s = em5(nguon); xoaNho(); return lenh.guiDeXuatChuyenLop(loadPrincipal(GV5[0]), s, { toClassId: null, tuan: null, lyDo: 'Hợp trình độ' }).id as number; })();
    chiCon(tot.id, xau); ngay(cong([the(tot.id).han_duyet, the(xau).han_duyet].sort()[1], 1)); quet();
    bang([the(tot.id).trang_thai, the(xau).trang_thai], ['duyet', 'cho'], 'hai thẻ');
    const { dich } = dung5();
    yc.suaYeuCau(loadPrincipal(GV5[0]), xau, { toClassId: dich, tuan: W1801, lyDo: 'Hợp trình độ' }); xoaNho();
    bang(the(xau).loi_tu_duyet, null, 'sửa xong hết lỗi');
    quet(); assert(the(xau).trang_thai === 'duyet' || the(xau).han_duyet >= dm.demoToday(), 'thử lại khi quá hạn');
  });
  cho6('Dot10-6e · thẻ gửi trước ngày áp dụng và khi chưa có khoá: không tự duyệt; Đề nghị bỏ cũ hết hạn thì bước chạy lại', () => {
    for (const k of [null, cong(G, 1)]) {
      const ds = LOAI6.filter((x) => x[1] === G).map(([l, , tao]) => { conn.exec('SAVEPOINT c6'); const c = dung6(G, tao); khoa6(k); ngay(cong(c.han, 1)); quet(); const y = the(c.id); conn.exec('ROLLBACK TO c6'); conn.exec('RELEASE c6'); xoaNho(); return [l, y.trang_thai, y.ly_do_dong]; });
      for (const [l, tt, ld] of ds) bang([tt, ld], l === 'bo_phoi_hop' ? ['tu_dong', d.LY_DO_HET_HAN_BO] : ['cho', null], `${l} (khoá ${k})`);
    }
  });
  cho6('Dot10-6f · Từ chối Đề nghị bỏ vẫn cho bước chạy lại; Xin ý kiến quá hạn vẫn chờ', () => {
    ngay(G); khoa6(G); const x = bo6(); yc.tuChoiYeuCau(HEAD, x.id, 'Vẫn phải gặp PH'); xoaNho();
    bang(mot('SELECT status s FROM sos_coordination_actions WHERE id = ?', x.viec).s, 'pending', 'bước');
    const xin = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'xin_y_kien' AND trang_thai = 'cho' LIMIT 1`)?.id;
    if (xin) { conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ?, tao_luc = ? WHERE id = ?').run(G, `${G}T03:00:00.000Z`, xin); ngay(cong(G, 1)); quet(); bang(the(xin).trang_thai, 'cho', 'Xin ý kiến'); }
  });
  cho6('Dot10-6g · DTO: nói trước ở thẻ sẽ tự duyệt, lý do ở thẻ lỗi, không nói ở loại khác / thẻ cũ; nhãn Tự duyệt · quá hạn', () => {
    const c = dung6(G, () => ({ id: viecTay6().id, nguoiGui: GVL.userId }));
    const dto = (id: number) => yc.theCuaDoiTuong(the(id).doi_tuong_loai, [the(id).doi_tuong_id]).find((x: any) => x.id === id);
    bang([dto(c.id).tuDuyetHet, dto(c.id).loiTuDuyet], ['Người giao', null], 'việc giao tay');
    const pa = LOAI6[0][2](); bang(dto(pa.id).tuDuyetHet, 'Head', 'Đề xuất PA');
    khoa6(cong(G, 1)); bang(dto(pa.id).tuDuyetHet, null, 'thẻ gửi trước ngày áp dụng');
    khoa6(null); bang(dto(pa.id).tuDuyetHet, null, 'không khoá');
    khoa6(G); chiCon(pa.id); ngay(cong(the(pa.id).han_duyet, 1)); quet();
    bang(d.nhanThe(dto(pa.id)).chu, 'Tự duyệt · quá hạn', 'nhãn');
    bang(d.nhanThe({ trangThai: 'duyet', tuDuyet: true, nguoiDuyet: 'A', lyDoDong: null }).chu, 'Đã duyệt · tự duyệt', 'Head tự duyệt thẻ mình');
    bang(d.nhanThe({ trangThai: 'tu_dong', tuDuyet: false, nguoiDuyet: null, lyDoDong: d.LY_DO_TU_CHOT_Y_THUC }).chu, 'Tự duyệt · quá hạn', 'Ý thức tự chốt');
    bang(d.nhanThe({ trangThai: 'tu_dong', tuDuyet: false, nguoiDuyet: null, lyDoDong: 'Việc đã đổi' }).chu, 'Tự đóng', 'đóng vì hết ý nghĩa');
  });
  cho6('Dot10-6h · chuông: tin quá hạn tách kết quả ở đầu; người không phải Head không duyệt được và không có đường gọi tự duyệt', () => {
    const kq = (title: string) => d.tachTin({ kind: 'duyet_ket_qua', title });
    bang(kq('Đã làm theo yêu cầu, người giao chưa trả lời trong hạn · Đề nghị đổi hạn'), { kq: { tone: 'ok', chu: 'Đã làm theo yêu cầu' }, chu: 'Người giao chưa trả lời trong hạn · Đề nghị đổi hạn' }, 'đã làm');
    bang(kq('Chưa làm theo được: Hạn đề nghị 16/09 đã qua · Đề nghị đổi hạn'), { kq: { tone: 'bad', chu: 'Chưa làm theo được' }, chu: 'Hạn đề nghị 16/09 đã qua · Đề nghị đổi hạn' }, 'chưa làm được');
    const c = dung6(G, LOAI6[0][2]); let ma = 0; try { yc.duyetYeuCau(GVL, c.id, {}); } catch (e: any) { ma = e.status; }
    bang([ma, the(c.id).trang_thai, yc.tuDuyetQuaHan], [403, 'cho', undefined], 'GV gọi Duyệt');
  });
  cho6('Dot10-6i · đề xuất WL thiếu thư: quá hạn vẫn chờ Head, thẻ nói lý do, một tin; thẻ gửi trước ngày áp dụng thì im như cũ', () => {
    for (const cu of [false, true]) {
      conn.exec('SAVEPOINT i6');
      ngay(G); khoa6(cu ? cong(G, 1) : G);
      const s = em6(), m = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, class_id, kind, status, owner_user_id, created_at, created_by) VALUES (?,?, 'wl_3', 'cho_duyet', ?,?,?)`)
        .run(s, lop6, GVL.userId, `${G}T03:00:00.000Z`, GVL.userId).lastInsertRowid);
      const id = yc.taoYeuCau(conn, { loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: m, hocVienId: s, lopId: lop6, nguoiXin: GVL.userId, lyDo: 'Vượt bậc', duLieu: { kind: 'wl_3' } }) as number;
      chiCon(id); ngay(cong(the(id).han_duyet, 1));
      if (cu) { quet(); bang([the(id).trang_thai, the(id).loi_tu_duyet], ['cho', null], 'thẻ cũ'); } else khongLam(id, /^Chưa có thư cảnh cáo/, GVL.userId);
      conn.exec('ROLLBACK TO i6'); conn.exec('RELEASE i6'); xoaNho();
    }
  });
  /* ------------------------------------------------------------------ Lỗi rà sâu (mỗi ca đỏ trước khi sửa) */
  console.log('\nĐỢT 10 — lỗi rà sâu');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const kqh: any = await import('../fasttrack/ketQuaHuy.ts');
  const dlt: any = await import('../students/dongLuuTru.ts');
  const htl: any = await import('../classes/hoanTacLenh.ts');
  const thh: any = await import('../yThuc/tinhHinh.ts');
  /** Thẻ về Chờ duyệt khi hạn cũ đã qua: hạn mới tính từ hôm nay, lượt quét không tự làm. */
  const hanMoi = (id: number, loai: string, ten: string) => {
    xoaNho(); quet(); const y = the(id);
    bang([y.trang_thai, y.han_duyet], ['cho', d.hanDuyetMacDinh(loai, dm.demoToday())], ten);
  };
  const PA6 = LOAI6[0][2], XOA6 = LOAI6.find((x) => x[0] === 'xin_xoa')![2];
  cho6('Dot10-7a · thẻ quá hạn về Chờ duyệt vì khôi phục Case / PA, mở lại Case, khôi phục lượt: hạn tính lại từ hôm nay, không tự duyệt ngay', () => {
    const thuDuong = (ten: string, loai: string, tao: () => Dung6, dong: (y: any) => () => void) => {
      conn.exec('SAVEPOINT a7');
      const c = dung6(G, tao), y = the(c.id), mo = dong(y); xoaNho();
      assert(the(c.id)?.trang_thai !== 'cho', `${ten}: thẻ phải đóng trước`);
      ngay(cong(c.han, 3)); mo(); hanMoi(c.id, loai, ten);
      conn.exec('ROLLBACK TO a7'); conn.exec('RELEASE a7'); xoaNho();
    };
    const caseCua = (y: any) => (y.doi_tuong_loai === 'sos_case' ? y.doi_tuong_id : mot('SELECT case_id c FROM case_interventions WHERE id = ?', y.doi_tuong_id).c) as number;
    thuDuong('Khôi phục Case, thẻ xin xoá', 'xin_xoa', XOA6, (y) => { const r = cases.xoaCase(HEAD, caseCua(y)); return () => rac.khoiPhucRac(HEAD, r.thungRacId); });
    thuDuong('Khôi phục Case, thẻ PA', 'de_xuat_pa', PA6, (y) => { const r = cases.xoaCase(HEAD, caseCua(y)); return () => rac.khoiPhucRac(HEAD, r.thungRacId); });
    thuDuong('Khôi phục PA', 'de_xuat_pa', PA6, (y) => { const r = cases.xoaPa(HEAD, y.doi_tuong_id); return () => rac.khoiPhucRac(HEAD, r.thungRacId); });
    thuDuong('Quay lại học', 'de_xuat_pa', PA6, (y) => { const r = cases.xoaCase(HEAD, caseCua(y)); return () => dlt.khoiPhucCaseRac(HEAD.userId, [r.thungRacId]); });
    thuDuong('Mở lại Case', 'de_xuat_pa', PA6, (y) => { const k = caseCua(y); voiXacNhan(() => cases.closeCaseOutcome(HEAD, k, { outcome: 'much_better' })); return () => cases.moLaiCase(HEAD, k); });
    thuDuong('Khôi phục lượt', 'de_xuat_pa', PA6, (y) => { conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = 'Case đã đóng' WHERE id = ?`).run(y.id); return () => kqh.traYeuCauCat([y.id]); });
  });
  cho6('Dot10-7b · chỉ thẻ thuộc diện tự duyệt đổi hạn: thẻ gửi trước ngày áp dụng và thẻ còn hạn giữ nguyên', () => {
    const c = dung6(G, XOA6), k = the(c.id).doi_tuong_id, khoiPhuc = (n: string) => {
      conn.exec('SAVEPOINT b7'); const r = cases.xoaCase(HEAD, k); ngay(n); rac.khoiPhucRac(HEAD, r.thungRacId); const h = the(c.id).han_duyet; conn.exec('ROLLBACK TO b7'); conn.exec('RELEASE b7'); xoaNho(); return h;
    };
    bang(khoiPhuc(c.han), c.han, 'còn hạn'); khoa6(cong(G, 1)); bang(khoiPhuc(cong(c.han, 3)), c.han, 'thẻ cũ');
  });
  cho6('Dot10-7c · Hoàn tác lệnh chuyển lớp trả thẻ Đề xuất đã quá hạn về Chờ duyệt: không tự ra lại đúng lệnh vừa hoàn tác', () => {
    ngay(T4); khoa6(T4); const c = chuyen6(W1801); chiCon(c.id); const h = the(c.id).han_duyet;
    const r = htl.raLenhCoHoanTac(HEAD, c.s, c.nguon, () => lenh.raLenh(HEAD, { lopNguonId: c.nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: c.s, huong: 'len_lop', toClassId: c.dich, tuan: W1801 }] })); xoaNho();
    assert(r.dao && the(c.id).trang_thai !== 'cho', 'lệnh trả lời thẻ');
    ngay(cong(h, 1)); htl.hoanTacLenhTuanSau(HEAD, mot('SELECT * FROM ghi_dao WHERE id = ?', r.dao)); xoaNho(); quet();
    bang([the(c.id).trang_thai, the(c.id).han_duyet], ['cho', d.hanDuyetChuyenLop(W1801, cong(h, 1))], 'thẻ');
  });
  cho6('Dot10-7d · người gửi sửa nội dung: hạn như thẻ mới gửi hôm nay, kể cả thẻ còn hạn; lưu không đổi gì thì giữ; thẻ gửi trước ngày áp dụng thì giữ', () => {
    const c = dung6(G, LOAI6[1][2]), sua = (moi: number, lyDo: string) => { yc.suaYeuCau(GVL, c.id, { moi, lyDo }); xoaNho(); return the(c.id).han_duyet; };
    const LD = 'PH đăng ký thi 12/2026, cần 7.0.', moi = (n: string) => d.hanDuyetMacDinh('sua_thong_tin', n);
    ngay(c.han); assert(moi(c.han) !== c.han, 'hai mốc phải khác');
    bang([sua(7, LD), sua(7.5, LD)], [c.han, moi(c.han)], 'ngày cuối: không đổi gì, đổi Target');
    const n2 = cong(c.han, 1); ngay(n2); bang(sua(7.5, 'PH đổi ý.'), moi(n2), 'đổi lý do');
    khoa6(cong(G, 1)); ngay(cong(n2, 1)); bang(sua(8, 'PH đổi ý.'), moi(n2), 'thẻ gửi trước ngày áp dụng');
    ngay(T4); khoa6(T4); const x = chuyen6(W1801), hx = the(x.id).han_duyet; chiCon(x.id); ngay(cong(hx, 1));
    yc.suaYeuCau(loadPrincipal(GV5[0]), x.id, { toClassId: x.dich, tuan: W1801, lyDo: 'Hợp trình độ hơn' }); xoaNho(); quet();
    bang([the(x.id).trang_thai, the(x.id).han_duyet], ['cho', d.hanDuyetChuyenLop(W1801, cong(hx, 1))], 'chuyển lớp');
  });
  cho6('Dot10-7d2 · người gửi sửa thẻ Head đã huỷ: vẫn chờ Head, hết hạn mới cũng không tự duyệt', () => {
    const c = dung6(G, LOAI6[1][2]); ngay(cong(c.han, 1)); quet(); bang(the(c.id).trang_thai, 'duyet', 'tự duyệt');
    voiXacNhan(() => yc.huyQuyetDinh(HEAD, c.id)); xoaNho();
    yc.suaYeuCau(GVL, c.id, { moi: 7.5, lyDo: 'PH đổi ý, cần 7.5.' }); xoaNho();
    const h = the(c.id).han_duyet; bang([the(c.id).loi_tu_duyet, h], ['Head đã huỷ', d.hanDuyetMacDinh('sua_thong_tin', cong(c.han, 1))], 'giữ dấu, hạn mới');
    ngay(cong(h, 1)); quet(); bang(the(c.id).trang_thai, 'cho', 'hết hạn mới');
  });
  cho6('Dot10-7e · 20 thẻ gặp lỗi máy không chặn thẻ sau', () => {
    ngay(G); khoa6(G); const xau = Array.from({ length: 20 }, () => viecTay6().id as number), c = viecTay6();
    conn.exec(`CREATE TRIGGER thu_loi_may BEFORE UPDATE ON yeu_cau_duyet WHEN OLD.id IN (${xau.join(',')}) BEGIN SELECT RAISE(ABORT, 'lỗi máy thử'); END`);
    const han = the(c.id).han_duyet; conn.prepare(`UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho' AND id NOT IN (${[c.id, ...xau].join(',')})`).run(); ngay(cong(han, 1));
    const cu = console.error; let n = 0; console.error = () => { n++; }; try { quet(); } finally { console.error = cu; }
    bang([n, the(xau[0]).trang_thai, the(c.id).trang_thai], [20, 'cho', 'duyet'], 'thẻ thứ 21');
  });
  cho6('Dot10-7f · Head huỷ quyết định thẻ không thuộc diện tự duyệt: không hiện "Chưa làm theo được"', () => {
    const c = dung6(G, () => ({ id: viecTay6().id, nguoiGui: GVL.userId })); khoa6(cong(G, 1));
    yc.duyetYeuCau(HEAD, c.id, {}); xoaNho(); ngay(cong(c.han, 1)); voiXacNhan(() => yc.huyQuyetDinh(HEAD, c.id)); xoaNho();
    bang([the(c.id).trang_thai, the(c.id).loi_tu_duyet], ['cho', null], 'thẻ gửi trước ngày áp dụng');
  });
  check('Dot10-7g · việc chính SOS ở Công việc: hiện giờ, quá giờ là Muộn; việc con quá giờ cũng làm việc chính Muộn', () => trong(() => {
    const doc = (u: number) => (myWork(loadPrincipal(u), {}) as any).items as any[];
    const gvcn = nhieu(`SELECT DISTINCT user_id u FROM teacher_assignments WHERE is_core = 1 AND status = 'active' ORDER BY 1`).map((x) => x.u as number);
    let u = 0, a = 0, con: any = null;
    for (const x of gvcn) { const ds = lam(() => doc(x)); for (const c of ds.filter((i) => i.key.startsWith('sos_cha:') && i.urgency !== 'overdue')) {
      con = ds.find((i) => i.chaSos === c.attemptId && gv.giaoCuaDong(i)); if (con) { u = x; a = c.attemptId; break; } } if (a) break; }
    assert(a, 'seed: cần việc chính SOS chưa Muộn, có việc con');
    const dong = (gio: string) => luc(gio, () => { const i = doc(u).find((x) => x.key === `sos_cha:${a}`); return [i.gio ?? null, i.urgency === 'overdue']; });
    conn.exec('SAVEPOINT g7');
    luc('08:00', () => suaHanCha(P.admin, a, { han: TODAY, hanCu: chaCuaLuot([a], P.admin).get(a).hanChon, gio: '09:00', gioCu: null }));
    bang([dong('09:00')[0], dong('09:01')[0]], ['09:00', '09:00'], 'hiện giờ');
    /* Head giao việc chính cho người không giữ việc con nào: quá giờ theo chính nó (còn việc con thì theo việc con gấp nhất, luật cũ). */
    const khac = gvcn.find((x) => x !== u && !lam(() => doc(x)).some((i) => i.attemptId === a))!;
    conn.prepare('UPDATE viec_sos_cha SET phu_trach_id = ? WHERE attempt_id = ?').run(khac, a); const cu = u; u = khac;
    bang([dong('09:00'), dong('09:01')], [['09:00', false], ['09:00', true]], 'giờ của việc chính'); u = cu;
    conn.exec('ROLLBACK TO g7'); conn.exec('RELEASE g7'); xoaNho();
    const [loai, id] = gv.giaoCuaDong(con);
    luc('08:00', () => gv.suaHan(P.admin, loai, id, { han: TODAY, hanCu: gv.xemGiaoViec(P.admin, loai, id).hanChon, gio: '09:00', gioCu: null }));
    bang([dong('09:00')[1], dong('09:01')[1]], [false, true], 'giờ của việc con');
  }));
  cho6('Dot10-7h · huỷ lệnh chuyển lớp: việc Kết quả Final không giữ hạn xa của lớp mới', () => {
    const { nguon, dich } = dung5(), s = em5(nguon); final5(s, nguon);
    ra5(nguon, [{ sid: s, dich, tuan: '2027-02-01' }]); bang(tvv5(s).map((v) => v.han), ['2027-01-31'], 'gộp');
    lenh.huyLenh(P.mbManager, lenh5(s).id, null); xoaNho();
    bang(tvv5(s).map((v) => [v.lenh_chuyen_id, v.trang_thai, v.han]), [[null, 'mo', d.hanBaoPh(T4, 'test')]], 'tách');
  });
  const gvcnCua = (sid: number) => nhieu(`SELECT ta.user_id u FROM teacher_assignments ta JOIN enrollments e ON e.class_id = ta.class_id AND e.status = 'active' WHERE e.student_id = ? AND ta.is_core = 1 AND ta.status = 'active'`, sid).map((x) => x.u as number);
  check('Dot10-7i · Tình hình học tập ở tab Ý thức: hiện giờ, quá giờ là quá hạn như Công việc', () => trong(() => {
    const em = nhieu(`SELECT s.id, s.consultant_user_id t FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE s.consultant_user_id IS NOT NULL AND s.archived_at IS NULL ORDER BY s.id`)
      .find((x) => ma(() => thh.guiTinhHinh(loadPrincipal(x.t), { chieu: 'tvv_gvcn', studentIds: [x.id], noiDung: 'HV học trên lớp thế nào?' })) === 200);
    assert(em, 'TVV hỏi được một HV');
    assert(gvcnCua(em.id).some((u) => ma(() => thh.guiTinhHinh(loadPrincipal(u), { chieu: 'gv_tvv', studentIds: [em.id], noiDung: 'HV học đều, làm đủ bài.' })) === 200), 'GVCN báo được TVV');
    for (const [chieu, sql, loai] of [['tvv_gvcn', `SELECT t.id, t.student_id s, t.id v FROM tinh_hinh_hoc_tap t WHERE t.trang_thai = 'mo' AND t.chieu = 'tvv_gvcn' ORDER BY t.id LIMIT 1`, 'tinh_hinh'],
      ['gv_tvv', `SELECT t.id, t.student_id s, b.id v FROM tinh_hinh_hoc_tap t JOIN viec_bao_ph b ON b.tinh_hinh_id = t.id AND b.trang_thai = 'mo' WHERE t.trang_thai = 'mo' ORDER BY t.id LIMIT 1`, 'bao_ph']]) {
      const r = get(sql); assert(r, `seed: cần ${chieu}`);
      const k = khoi(r.v, loai); sua(r.v, { han: TODAY, hanCu: loai === 'tinh_hinh' ? k.han : k.hanChon, gio: '09:00', gioCu: k.gio ?? null }, loai);
      const x = (g: string) => luc(g, () => { const v = thh.tinhHinhCuaEm(P.admin, [r.s]).find((y: any) => y.id === r.id); return [v.gio, v.quaHan]; });
      bang([x('09:00'), x('09:01')], [['09:00', false], ['09:00', true]], chieu);
    }
  }));
  check('Dot10-7k · việc con không chọn hạn khi hạn việc chính đã qua giờ: để trống, không sinh ra đã Muộn', () => trong(() => {
    const cha = lam(() => vh.createMgmtTask(P.admin, { title: 'Việc chính có giờ', branchId: MB5, due: TODAY, gio: '09:00' })).id;
    const con = (g: string) => luc(g, () => { const x = vh.mgmtTaskDetail(P.admin, vh.createMgmtTask(P.admin, { title: `Con ${g}`, parentTaskId: cha }).id); return [x.due, x.gio, x.overdue]; });
    bang([con('09:00'), con('09:01')], [[TODAY, '09:00', false], [null, null, false]], 'việc con');
  }));
  check('Dot10-7l · hạn sai dạng ở việc tay: 400, không lỗi máy', () => trong(() => {
    const id = lam(() => vh.createMgmtTask(P.admin, { title: 'Hạn sai dạng', branchId: MB5, due: TODAY })).id;
    for (const due of [20261224, '24/12/2026', {}, ['2026-12-24']]) bang(ma(() => vh.editMgmtTask(P.admin, id, { due })), 400, JSON.stringify(due));
  }));
  const fsDoc = await import('node:fs');
  check('Dot10-7m · web: Hoàn tác đổi giờ ở việc tay trả đúng ngày hạn', () => {
    const doc = (f: string) => fsDoc.readFileSync(new URL(`../../../../web/src/${f}`, import.meta.url), 'utf8');
    assert(/hanMacDinh: null, hanChon: d\.due \?\? null/.test(doc('modules/worklist/MgmtTasksPage.tsx')), 'khoiCua: hạn đang có là hạn cũ để Hoàn tác');
  });
  cho6('Dot10-7n · chuông kết quả Đề nghị đổi hạn nói tên việc: duyệt, từ chối, tự duyệt; tên dài không làm mất chữ kết quả', () => {
    const tin = (id: number) => nhieu(`SELECT title t FROM notifications WHERE dedup_key = ?`, `duyet_ket_qua:${id}`).map((x) => x.t as string);
    const a = viecTay6(); yc.duyetYeuCau(HEAD, a.id, {}); bang(tin(a.id), ['Yêu cầu Đề nghị đổi hạn · Gọi PH lớp FT 101 · Đã duyệt'], 'duyệt');
    const b = viecTay6(); yc.tuChoiYeuCau(HEAD, b.id, 'Giữ hạn cũ'); bang(tin(b.id), ['Yêu cầu Đề nghị đổi hạn · Gọi PH lớp FT 101 · Bị từ chối: Giữ hạn cũ'], 'từ chối');
    const c = viecTay6(); conn.prepare(`UPDATE yeu_cau_duyet SET du_lieu = json_set(du_lieu, '$.tieuDe', ?) WHERE id = ?`).run('Gọi PH '.repeat(40), c.id); yc.duyetYeuCau(HEAD, c.id, {});
    assert(tin(c.id)[0].endsWith(' · Đã duyệt'), tin(c.id)[0]);
  });
  check('Dot10-7o · web: bốn chỗ người dùng thử thấy sai', () => {
    const doc = (f: string) => fsDoc.readFileSync(new URL(`../../../../web/src/${f}`, import.meta.url), 'utf8');
    const ds = doc('modules/congViec/DanhSachViec.tsx');
    assert(ds.includes('const MA_TUAN = /\\b(W[1-5] [A-Z]{3}(?: \\d{4})?)\\b/;') && ds.includes('/^(?:vào|từ|from) (W[1-5] [A-Z]{3}(?: \\d{4})?(?:, W'), 'mã tuần năm sau ("W2 JAN 2027") là một mẩu, không rơi chữ "vào 2027"');
    assert(!/grid-cols-5|5 - Math/.test(doc('modules/duyet/DemNguocYThuc.tsx')), 'thanh đếm ngược theo số ngày của hạn, không cứng 5 vạch');
    assert(/!gGoc\.mo && !ht\.xong \? \(g\.choBo \? t\('Tạm dừng'\) : t\('Đã bỏ'\)\)/.test(doc('modules/congViec/KhoiGiaoViec.tsx')), 'việc đã bỏ còn bấm được: chữ "Đã bỏ", không "Chưa hoàn thành"');
    assert(!/\.dyc-ds \{[^}]*minmax\(max-content/.test(doc('index.css')), 'Chờ duyệt: cột chữ phải co được, không đẩy nút Duyệt ra ngoài');
  });
  const chuWeb = (f: string) => fsDoc.readFileSync(new URL(`../../../../web/src/${f}`, import.meta.url), 'utf8');
  check('Dot10-7p · web: thẻ Head đã huỷ nói "chờ Head trả lời lại", không nói "Chưa làm theo được" hay hạn tự làm', () => {
    const w = chuWeb('modules/duyet/TheYeuCau.tsx');
    assert(/loiTuDuyet === HEAD_DA_HUY\) return t\('Head đã huỷ, chờ Head trả lời lại'\)/.test(w), 'cauQuaHan');
    bang(d.HEAD_DA_HUY, 'Head đã huỷ', 'hằng dùng chung');
  });
  const dai: any = await import('../classes/daiChuyenLop.ts');
  /** Đề xuất chuyển lớp tự duyệt; `giua` = lớp nguồn đang giữa khoá. */
  const tuDuyet7 = (giua = false) => {
    ngay(T4); khoa6(T4); const { nguon, dich, dich2 } = dung5(), tu = giua ? dich : nguon, den = giua ? dich2 : dich, gv = giua ? GV5[1] : GV5[0], s = em5(tu); xoaNho();
    const id = lenh.guiDeXuatChuyenLop(loadPrincipal(gv), s, { toClassId: den, tuan: W1101, lyDo: 'Hợp trình độ' }).id as number;
    chiCon(id); const han = the(id).han_duyet as string; ngay(cong(han, 1));
    return { id, s, tu, den, gv, han };
  };
  cho6('Dot10-7q · lệnh chuyển lớp tự duyệt: dải ghi Tự duyệt, không ghi tên người gửi; Head sửa lệnh thì là quyết định của Head', () => {
    const c = tuDuyet7(); quet(); bang(the(c.id).trang_thai, 'duyet', 'tự duyệt');
    const doc = () => { xoaNho(); const x = dai.daiHocVien(HEAD, c.s); return [x.tuDuyet, x.nguoiRaLenh]; };
    bang(doc(), [true, null], 'dải');
    const buoc = () => { xoaNho(); return dungTuyen(P.admin, { loai: 'chuyen_lop', khoa: String(lenh5(c.s).id) }).buoc.find((b: any) => b.khoa === 'lenh'); };
    const b = buoc(); bang([b?.nguoi, b?.chiTiet], [null, 'Tự duyệt · quá hạn'], 'bước trong tuyến');
    ra5(c.tu, [{ sid: c.s, dich: c.den, tuan: W1801 }]);
    bang(doc(), [false, HEAD.fullName], 'Head sửa');
    assert(/dai\.tuDuyet \? t\('Tự duyệt · quá hạn'\)/.test(chuWeb('modules/classes/DaiChuyenLop.tsx')), 'web: dải');
  });
  for (const giua of [false, true]) cho6(`Dot10-7r · thi hành lệnh tự duyệt (${giua ? 'giữa' : 'cuối'} khoá): như Head bấm, nhật ký ghi Hệ thống`, () => {
    const c = tuDuyet7(giua), chay = () => { ngay(W1101); lenh.thiHanhLenhDenHan(W1101); xoaNho(); };
    conn.exec('SAVEPOINT r7'); yc.duyetYeuCau(HEAD, c.id, { duLieu: { lopDichId: c.den, tuan: W1101, resetBac: false } }); quet(); chay(); const a = anh6(); conn.exec('ROLLBACK TO r7'); conn.exec('RELEASE r7'); xoaNho();
    quet(); const m = mot('SELECT MAX(id) i FROM audit_logs').i, j = mot('SELECT MAX(id) i FROM journey_events').i; chay();
    bang(lenh5(c.s).trang_thai, 'da_chuyen', 'đã chuyển'); bang(lech6(a, anh6(), c.gv), [], 'so với Head bấm');
    bang(nhieu(`SELECT DISTINCT action, actor_user_id a FROM audit_logs WHERE id > ? AND ((entity_type = 'student' AND entity_id = ?) OR (entity_type = 'class' AND entity_id = ?)) ORDER BY 1`, m, c.s, c.tu).map((x) => x.a).filter((x, i, ds) => ds.indexOf(x) === i), [null], 'nhật ký');
    bang(nhieu('SELECT title FROM journey_events WHERE id > ? AND student_id = ? AND created_by IS NOT NULL', j, c.s), [], 'Hành trình');
  });
  cho6('Dot10-7s · lệnh tự duyệt chưa chuyển được: báo người gửi và Head của lớp nguồn; lệnh Head ra thì chỉ báo Head', () => {
    const tin = (k: string, s: number) => nhieu('SELECT user_id u FROM notifications WHERE kind = ? AND entity_id = ? ORDER BY 1', k, s).map((x) => x.u);
    const hai = (gv: number) => [gv, HEAD.userId].sort((x, y) => x - y);
    const c = tuDuyet7(); quet();
    const h = em5(c.tu); ra5(c.tu, [{ sid: h, dich: c.den, tuan: W1101 }]);
    conn.exec('SAVEPOINT s7'); conn.prepare(`UPDATE classes SET status = 'closed' WHERE id = ?`).run(c.den); ngay(W1101); lenh.thiHanhLenhDenHan(W1101); xoaNho();
    const loi7 = [tin('lenh_loi', c.s), tin('lenh_loi', h)]; conn.exec('ROLLBACK TO s7'); conn.exec('RELEASE s7'); xoaNho();
    bang(loi7, [hai(c.gv), [HEAD.userId]], 'chưa chuyển được');
  });
  check('Dot10-7t · giờ của hạn việc tay: người chuyển việc 403 như đổi ngày; người phụ trách được đổi hạn thì đổi được cả giờ', () => trong(() => {
    const [b, c] = GV5, id = vt.createMgmtTask(HEAD, { title: 'Gọi PH', assigneeUserId: b, due: cong(TODAY, 5), branchId: MB5 }).id as number;
    vt.editMgmtTask(loadPrincipal(b), id, { assigneeUserId: c });
    bang([{ due: cong(TODAY, 6) }, { gio: '14:00' }, { due: cong(TODAY, 5), gio: '14:00', gioCu: null }].map((x) => ma(() => vt.editMgmtTask(loadPrincipal(b), id, x))), [403, 403, 403], 'người chuyển');
    bang(ma(() => vt.editMgmtTask(loadPrincipal(c), id, { gio: '14:00' })), 403, 'người phụ trách chỉ đề nghị');
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2026-01-01T00:00:00Z' FROM roles WHERE key = 'branch_director'`).run(c, MB5); xoaNho();
    assert(vt.mgmtTaskDetail(loadPrincipal(c), id).viewer.canSuaHan, 'GĐCN phụ trách: màn cho sửa hạn');
    bang(ma(() => vt.editMgmtTask(loadPrincipal(c), id, { due: cong(TODAY, 6), gio: '14:00', gioCu: null })), 200, 'GĐCN phụ trách');
    bang(gioHan('van_hanh', id, cong(TODAY, 6)), '14:00', 'giờ đã lưu');
  }));
  check('Dot10-7u · lịch sử hạn có giờ từ 17:00 giữ đúng ngày', () => {
    bang([d.ngayGioHop('2026-12-25 18:00'), d.ngayGioHop('2026-12-25')], ['25/12/26 18:00', '25/12/26'], 'ngayGioHop');
    assert(/const ngay = \(s: string \| null\) => \(s \? ngayGioHop\(s\)/.test(chuWeb('modules/congViec/KhoiGiaoViec.tsx')), 'Nhật ký phần giao việc');
    assert(/ngayGioHop\(h\.old\).*ngayGioHop\(h\.new\)/.test(chuWeb('modules/worklist/MgmtTasksPage.tsx')), 'Nhật ký việc tay');
  });
}
