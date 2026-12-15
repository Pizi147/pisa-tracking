/**
 * PR-17 (rà toàn web 16/12): Phân tích — khung thời gian + phạm vi.
 *   K7-02 quaHanTheoKhung: khung quá khứ không đếm việc có hạn SAU khung (Bảng vận hành, bảng + panel).
 *   K7-04 tên dòng tổng theo phạm vi Head.
 */
export async function runPrRa17PhanTichTests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nPR-17 · Phân tích: khung thời gian + phạm vi');
  const vh: any = await import('../phanTich/vanHanh.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const mocHt: any = await import('../platform/mocHeThong.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const homNay = demoToday();
  const cnMod: any = await import('../phanTich/chiNhanh.ts');
  const metricsMod: any = await import('../worklist/metrics.ts');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); } };
  /* Dòng chèn tay ở chi nhánh giả: đọc như GET có mốc sổ vừa ghi (không `lamMoiViec` ghi đè) — như prBangVanHanh. */
  const docSoDangCo = <T>(cn: number, fn: () => T): T => {
    const ghi = (conn.prepare(`SELECT so FROM moc_he_thong WHERE khoa = 'so-viec'`).get() as any)?.so ?? -1;
    conn.prepare(`INSERT OR REPLACE INTO moc_he_thong (khoa, so, luc, ngay) VALUES (?, ?, ?, ?)`).run(`so-viec:${cn}`, ghi, new Date().toISOString(), homNay);
    const moc = mocHt.docMoc((conn.prepare(`SELECT json_group_object(khoa, json_array(so, luc, ngay)) AS j FROM moc_he_thong`).get() as any).j);
    return ngu.chayTrongRequest('GET', () => { ngu.datMoc(moc); return fn(); });
  };

  check('K7-02 quaHanTheoKhung · khung quá khứ: chỉ việc hạn trong khung + quá hạn từ trước khung; việc hạn sau khung không đếm (bảng = panel)', () => thu(() => {
    const CN = 990_017;
    const gv = P.lrTeacher.userId as number;
    const tu = d.addDaysIso(homNay, -60), den = d.addDaysIso(homNay, -47);   // hai tuần cách đây ~2 tháng
    const chen = (khoa: string, han: string) => conn.prepare(`INSERT INTO nghia_vu
        (loai, kieu, khoa, chi_nhanh, nguoi, han_goc, han, xong_luc, cap_nhat) VALUES ('viec', 'cause', ?, ?, ?, ?, ?, NULL, ?)`).run(khoa, CN, gv, han, han, homNay);
    chen('viec:k702-truoc', d.addDaysIso(tu, -5));     // quá hạn từ trước khung, còn mở → đếm
    chen('viec:k702-trong', d.addDaysIso(tu, 3));      // hạn trong khung, chưa xong → đếm
    chen('viec:k702-sau', d.addDaysIso(den, 10));      // hạn SAU khung (nay đã quá hạn) → KHÔNG đếm ở khung này
    const s = d.gopVh(docSoDangCo(CN, () => vh.bangVanHanh(P.admin, { cn: CN, tu, den })).hang.find((x: any) => x.id === gv));
    assert(s.chuaLam === 2 && s.quaHan === 2, `khung quá khứ: chưa làm ${s.chuaLam} · quá hạn ${s.quaHan} (mong 2 · 2)`);
    const rows = docSoDangCo(CN, () => vh.viecVanHanh(P.admin, { cn: CN, tu, den, nguoi: null })).rows as any[];
    assert(rows.length === 2 && !rows.some((r) => r.khoa === 'viec:k702-sau'), `panel: ${rows.map((r) => r.khoa)}`);
    /* Khung hiện tại (chứa hôm nay): cả ba đều là nợ cũ còn mở → đếm đủ (nợ cũ không biến mất). */
    const s2 = d.gopVh(docSoDangCo(CN, () => vh.bangVanHanh(P.admin, { cn: CN, tu: d.addDaysIso(homNay, -7), den: d.addDaysIso(homNay, 7) })).hang.find((x: any) => x.id === gv));
    assert(s2.chuaLam === 3 && s2.quaHan === 3, `khung hiện tại: ${s2.chuaLam} · ${s2.quaHan}`);
  }));

  check('K7-04 · Head hai chi nhánh, không chọn chi nhánh: dòng tổng ghi "2 chi nhánh của bạn", không "Toàn hệ thống"; QT vẫn "Toàn hệ thống"', () => {
    const cp = (conn.prepare(`SELECT id FROM branches WHERE code = 'CP'`).get() as any).id as number;
    const g0 = P.mbManager.grants.find((g: any) => g.branchId !== null);
    const hai = { ...P.mbManager, grants: [...P.mbManager.grants, { ...g0, branchId: cp }] };
    const k = { tu: d.addDaysIso(homNay, -14), den: homNay };
    const r = cnMod.chiNhanhV2(hai, { branchId: null, ct: 'ft', ...k });
    assert(r.tong.ten === '2 chi nhánh của bạn', `Head 2 CN: "${r.tong.ten}"`);
    assert(cnMod.chiNhanhV2(P.admin, { branchId: null, ct: 'ft', ...k }).tong.ten === 'Toàn hệ thống', 'QT');
  });

  check('K7-15 · URL có tu > den: khoangTuUrl đảo hai ngày (không lỗi "Ngày đầu phải trước ngày cuối")', () => {
    const k = d.khoangTuUrl(new URLSearchParams('kieu=tuan&tu=2026-12-14&den=2026-12-01'), homNay);
    assert(k.tu === '2026-11-30' && k.den === '2026-12-20' && d.loiKhoang(k) == null, JSON.stringify(k));
    const k2 = d.khoangTuUrl(new URLSearchParams('kieu=tuy-chon&tu=2026-12-14&den=2026-12-01'), homNay);
    assert(k2.tu === '2026-12-01' && k2.den === '2026-12-14', JSON.stringify(k2));
  });

  check('K7-16 / K7-17 · đổi tab: mo-hang chỉ ở SOS; vai / tim / chon / xep chỉ ở Bảng vận hành; kieu/tu/den giữ', () => {
    for (const g of d.GOC_NHIN) {
      const x = d.thamSoXoaKhiDoiGoc(g) as string[];
      assert(x.includes('mo-hang') === (g !== 'tong-hop'), `${g}: mo-hang`);
      assert(['vai', 'tim', 'chon', 'xep'].every((k) => x.includes(k) === (g !== 'van-hanh')), `${g}: bộ lọc vận hành`);
      assert(!['kieu', 'tu', 'den', 'cn'].some((k) => x.includes(k)), `${g}: không xoá khoảng / chi nhánh`);
    }
  });

  check('K7-12 · panel HV đã kết thúc học (không còn ghi danh active): cột Lớp = lớp cuối, không "—"', () => thu(() => {
    const mt = metricsMod;
    const r = conn.prepare(`SELECT e.student_id AS em, c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.status = 'active' ORDER BY e.id LIMIT 1`).get() as any;
    conn.prepare(`UPDATE enrollments SET status = 'completed' WHERE student_id = ?`).run(r.em);
    const dong = mt.rowsFor('hoc-vien', [r.em])[0];
    assert(dong.sub.includes(r.code), `sub = "${dong.sub}" (mong có ${r.code})`);
  }));
}
