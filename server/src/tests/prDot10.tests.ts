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
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT10);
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
    bang((conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(mg.KHOA_PR_DOT10) as any)?.value, tu, 'mốc áp dụng');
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
    for (const loai of ['tinh_hinh', 'sos', 'meeting', 'test', 'chuyen_lop']) bang([d.hanBaoPh(homNay, loai), d.hanBaoPh(tu, loai)], [cong(homNay, 4), cong(tu, 4)], loai);
    bang([d.hanDuyetMacDinh('khong_theo_doi', homNay), d.hanDuyetMacDinh('khong_theo_doi', tu)], [cong(homNay, 4), cong(tu, 2)], 'Chờ duyệt');
    bang(d.hanDuyetMacDinh('giu_pa_gv', tu), cong(tu, 3), 'PA khác quy chế giữ hạn riêng');
  }));

  check('Dot10-1d · họp: chỉ Xếp lịch họp của vi phạm 3 ngày; Kết quả họp và họp SOS như cũ', () => thu(() => {
    const { homNay, tu } = lenBan();
    const cu = (phan: string) => d.hanPhanMeeting(phan, tu, false);
    bang([d.hanPhanMeeting('xep_lich', homNay, true), d.hanPhanMeeting('xep_lich', tu, true)], [cong(homNay, 4), cong(tu, 2)], 'Xếp lịch họp vi phạm');
    bang([d.hanPhanMeeting('ket_qua', tu, true), cu('xep_lich')], [cu('ket_qua'), cong(tu, 4)], 'họp khác');
  }));

  check('Dot10-1e · Phối hợp SOS: việc chính 5 → 7, việc con vẫn 5; cửa sổ đọc phủ hạn dài nhất', () => thu(() => {
    const { homNay, tu } = lenBan();
    bang([d.hanSos(homNay), d.hanSos(tu), d.hanSos(tu, true)], [cong(homNay, 4), cong(tu, 6), cong(tu, 5)], 'việc chính');
    bang([d.hanPhoiHop('gvcn_meeting', homNay), d.hanPhoiHop('gvcn_meeting', tu)], [cong(homNay, 4), cong(tu, 4)], 'việc con');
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
    bang(d.hanBaoPhHieuLuc(d.hanBaoPh(tu, 'test'), 'test', [{ tu, den: cong(tu, 1) }]), cong(tu, 5), 'loại Test vẫn 5 ngày');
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
  const bon = (x: string) => [x, x, x, x];

  check('Dot10-5a · hanTruocTuanVao: Chủ nhật trước tuần vào, không sớm hơn hôm nay; hanBanGiaoLenh "Từ tuần" theo mốc này kể cả Cuối khoá, "Ngay hôm nay" như trước', () => {
    bang([d.hanTruocTuanVao(W1101, T4), d.hanTruocTuanVao(W0401, '2027-01-02'), d.hanTruocTuanVao(W0401, '2027-01-03'), d.hanTruocTuanVao(W0401, '2027-01-06')],
      ['2027-01-10', '2027-01-03', '2027-01-03', '2027-01-06'], 'mốc');
    const o = { nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal: W1101, ngay: T4 };
    bang([d.hanBanGiaoLenh({ ...o, tuanVao: W1101 }).gvcn, d.hanBanGiaoLenh({ ...o, tuanVao: T4 }).gvcn, d.hanBanGiaoLenh({ ...o, tuanFinal: null, tuanVao: T4 }).gvbm], ['2027-01-10', '2027-01-17', '2027-01-03'], 'bàn giao');
  });
  check('Dot10-5b · vào T2 11/01 → TVV, bàn giao, BPXL đều CN 10/01; đổi sang 18/01 → 17/01; về 04/01 → 03/01', cl(() => {
    const { nguon, dich } = dung5(); const s = em5(nguon);
    for (const [tuan, han] of [[W1101, '2027-01-10'], [W1801, '2027-01-17'], [W0401, '2027-01-03']]) {
      ra5(nguon, [{ sid: s, dich, tuan }]);
      bang(ba(s, dich), bon(han), `vào ${tuan}`);
    }
    bang([tvv5(s).length, bpxl5(dich).length], [1, 1], 'không thêm việc');
  }));
  check('Dot10-5c · ra lệnh T7 02/01 vào 04/01 → 03/01; ra lệnh CN 03/01 → chính ngày đó', cl(() => {
    for (const n of ['2027-01-02', '2027-01-03']) {
      ngay(n);
      const { nguon, dich } = dung5(); const s = em5(nguon);
      ra5(nguon, [{ sid: s, dich, tuan: W0401 }]);
      bang(ba(s, dich), bon('2027-01-03'), `ra lệnh ${n}`);
    }
  }));
  check('Dot10-5d · hai HV cùng lô vào 04/01 và 18/01 → mỗi HV một hạn, việc BPXL lấy sớm nhất 03/01; HV thứ nhất bị huỷ → 17/01; HV thêm vào 11/01 → 10/01', cl(() => {
    const { nguon, dich } = dung5(); const [a, b, c] = [em5(nguon), em5(nguon), em5(nguon)];
    ra5(nguon, [{ sid: a, dich, tuan: W0401 }, { sid: b, dich, tuan: W1801 }]);
    bang([ba(a, dich), ba(b, dich)], [bon('2027-01-03'), ['2027-01-17', '2027-01-17', '2027-01-17', '2027-01-03']], 'hai HV');
    lenh.huyLenh(P.mbManager, lenh5(a).id, null); xoaNho();
    bang([bpxl5(dich).length, bpxl5(dich)[0].han], [1, '2027-01-17'], 'HV thứ nhất rời');
    ra5(nguon, [{ sid: c, dich, tuan: W1101 }]);
    bang([bpxl5(dich).length, bpxl5(dich)[0].han], [1, '2027-01-10'], 'HV thêm');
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
  check('Dot10-5h · đổi GV từ tuần sau: Bàn giao và Nhận thông tin hạn Chủ nhật trước tuần GV mới dạy; đổi ngay như trước; dời mốc → hạn theo', cl(() => {
    const { dich, dich2 } = dung5();
    const slot = (u: number) => [{ userId: u, skill: null, isCore: true }, { userId: u, skill: 'listening', isCore: false }];
    const luu = (l: number, u: number, hieuLuc: unknown) => { const r = pc.luuPhanCong(P.mbManager, { lop: [{ classId: l, slots: slot(u) }], hieuLuc }); xoaNho(); return r; };
    luu(dich, GV5[0], { loai: 'tuan', tuanId: week.ensurePeriod(W1101).id });
    const han = (l: number) => [mot('SELECT han FROM ban_giao_gv WHERE class_id = ? ORDER BY id DESC LIMIT 1', l)?.han, bpxl5(l)[0]?.han];
    bang(han(dich), ['2027-01-10', '2027-01-10'], 'từ tuần');
    pc.doiMocCho(P.mbManager, nhieu(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, dich).map((r) => r.id), { loai: 'tuan', tuanId: week.ensurePeriod(W1801).id }); xoaNho();
    bang(han(dich), ['2027-01-17', '2027-01-17'], 'dời mốc');
    luu(dich2, GV5[0], { loai: 'hom-nay' });
    bang(han(dich2), [d.hanBanGiaoGv(T4), d.hanChuNhat(T4)], 'đổi ngay');
  }));
  check('Dot10-5i · Head duyệt Đề xuất chuyển lớp: hạn sớm hơn trong hai mốc (theo ngày gửi, trước tuần vào); GVCN đổi tuần thì tính lại, chỉ sửa lý do thì giữ', cl(() => {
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
    yc.suaYeuCau(gv, xa, { toClassId: dich, tuan: W0401, lyDo: 'Đổi lý do' });
    bang(han(xa), '2027-01-09', 'chỉ sửa lý do');
  }));
  check('Dot10-5k · dời tuần Final của lớp nguồn: hạn bàn giao lệnh "Từ tuần" theo tuần vào lớp, không theo Final', cl(() => {
    const { nguon, dich } = dung5(); const s = em5(nguon);
    ra5(nguon, [{ sid: s, dich, tuan: W1801 }]);
    const cu = sch.classProgress(nguon).finalWeekStart;
    sch.setClassProgress(P.mbManager, nguon, { finalWeek: 7 }); xoaNho();
    assert(sch.classProgress(nguon).finalWeekStart !== cu, 'Final có dời');
    bang([lenh5(s).han_gvcn, lenh5(s).han_gvbm], ['2027-01-17', '2027-01-17'], 'dời Final');
  }));
}
