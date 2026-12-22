/**
 * PHÉP KIỂM ĐỢT 10 · phiên A (N325, N326, N327, N333, N349).
 *  · Dot10-1: hạn mặc định mới chỉ áp việc sinh từ NGÀY ÁP DỤNG (00:00 giờ VN hôm sau ngày lên bản); việc đang mở giữ hạn cũ.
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
}
