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
}
