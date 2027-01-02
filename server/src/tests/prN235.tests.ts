/**
 * N235 (chủ SP 16/12, mockup v40-c, kế hoạch `docs/superpowers/specs/2026-12-16-n234-bao-cao-ph-chuong/02-ke-hoach-pr.md` PR-D): chuông —
 * số "(n)" = tin mới từ lần mở chuông trước (`moi`), 3 tab (Tất cả · Đang theo dõi · Đã đánh dấu), đánh dấu tin.
 */
export async function runPrN235Tests(t: any) {
  const { check, assert, conn } = t;
  console.log('\nN235 · chuông: số mới, 3 tab, đánh dấu');
  const tb: any = await import('../platform/thongBao.ts');
  const { migratePrN235 } = await import('../migrate/prN235.ts');

  const [a, b] = (conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY id LIMIT 2`).all() as { id: number }[]).map((r) => r.id);
  let k = 0;
  const tin = (u: number, o: { kind?: string; duong?: string | null; dedup?: string; luc?: string } = {}) => Number(conn.prepare(
    `INSERT INTO notifications (user_id, kind, title, dedup_key, created_at, duong) VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(u, o.kind ?? 'giao_viec', `Tin thử N235 ${++k}`, o.dedup ?? `n235:${k}`, o.luc ?? new Date(Date.now() + k).toISOString(), o.duong ?? null).lastInsertRowid);
  const sach = (u: number) => conn.prepare('DELETE FROM notifications WHERE user_id = ?').run(u);

  check('N235-0 · migrate: hai cột, chạy lặp không đổi gì', () => {
    const ghi: string[] = [];
    migratePrN235(conn, ghi);
    migratePrN235(conn, ghi);
    assert(ghi.length === 0, `DB đã có cột → không ghi (${ghi.join(' · ')})`);
    const cot = (bang: string) => (conn.prepare(`SELECT name FROM pragma_table_info('${bang}')`).all() as { name: string }[]).map((c) => c.name);
    assert(cot('users').includes('chuong_xem_luc') && cot('notifications').includes('danh_dau'), 'có users.chuong_xem_luc + notifications.danh_dau');
  });

  check('N235-1 soMoiVe0SauKhiMo · 3 tin mới → moi 3; mở chuông → moi 0, chưa đọc vẫn 3', () => {
    sach(a);
    conn.prepare('UPDATE users SET chuong_xem_luc = NULL WHERE id = ?').run(a);
    tin(a); tin(a); tin(a);
    const truoc = tb.tinChuaDoc(a);
    assert(truoc.moi === 3 && truoc.n === 3, `trước: moi ${truoc.moi}, n ${truoc.n}`);
    tb.xemChuong(a, new Date(Date.now() + 1000).toISOString());
    const sau = tb.tinChuaDoc(a);
    assert(sau.moi === 0 && sau.n === 3, `sau: moi ${sau.moi}, n ${sau.n}`);
    tin(a, { luc: new Date(Date.now() + 5000).toISOString() });
    assert(tb.tinChuaDoc(a).moi === 1, 'tin tới sau lần mở → moi 1');
  });

  check('N235-2 danhDauChiTinCuaMinh · đánh dấu tin người khác → không đổi dòng nào', () => {
    sach(a); sach(b);
    const cuaB = tin(b);
    assert(tb.danhDau(a, cuaB, true) === 0, 'tin của B, A gọi → 0 dòng');
    assert((conn.prepare('SELECT danh_dau FROM notifications WHERE id = ?').get(cuaB) as any).danh_dau === 0, 'tin B vẫn chưa đánh dấu');
    const cuaA = tin(a);
    assert(tb.danhDau(a, cuaA, true) === 1, 'tin của chính A → 1 dòng');
    assert(tb.thongBaoCua(a, 'danh-dau').map((r: any) => r.id).includes(cuaA), 'vào tab Đã đánh dấu');
    assert(tb.danhDau(a, cuaA, false) === 1 && !tb.thongBaoCua(a, 'danh-dau').length, 'bấm lại → bỏ');
    let loi = '';
    try { tb.danhDau(a, cuaA, 'co' as any); } catch (e: any) { loi = String(e?.message ?? e); }
    assert(loi !== '', '`co` không phải true / false → lỗi 400');
  });

  check('N235-3 danhDauKhongBiDon · tin đánh dấu cũ sau hơn 200 tin mới vẫn ở tab Đã đánh dấu và ở cuối Tất cả (N638); "Đã xem hết" không bỏ đánh dấu', () => {
    sach(a);
    const cu = tin(a, { luc: '2020-01-01T00:00:00.000Z' });
    tb.danhDau(a, cu, true);
    for (let i = 0; i < tb.THONG_BAO_TOI_DA + 5; i++) tin(a);
    const tatCa = tb.thongBaoCua(a, 'tat-ca').map((r: any) => r.id);
    assert(tatCa.at(-1) === cu, 'Tất cả: tin cũ ở cuối, không bị cắt');
    assert(tb.thongBaoCua(a, 'danh-dau').map((r: any) => r.id).includes(cu), 'Đã đánh dấu: vẫn còn');
    tb.docHet(a, '2026-12-16');
    tb.docNhieu(a, [cu], '2026-12-16');
    assert((conn.prepare('SELECT danh_dau FROM notifications WHERE id = ?').get(cu) as any).danh_dau === 1, '"Đã xem hết" / ✓ không đổi danh_dau');
  });

  check('N235-4 tabTheoDoi · tin việc mình giao / theo dõi → Đang theo dõi; giao cho mình, nhắc tên, tin sáng → chỉ Tất cả', () => {
    sach(a);
    const theoDoi = [
      tin(a, { dedup: 'gv:phoi_hop:1:binh_luan:9', duong: '/cong-viec?theo-doi=phoi_hop:1&bl=9' }),   // bình luận việc đang theo dõi
      tin(a, { dedup: 'gv:phoi_hop:1:xong:10', duong: '/cong-viec?theo-doi=phoi_hop:1' }),            // việc theo dõi đã xong
      tin(a, { dedup: 'gv:van_hanh:2:han:11', duong: '/cong-viec?theo-doi=van_hanh:2' }),             // đổi hạn việc mình giao
      tin(a, { dedup: 'de-nghi-han:5', duong: '/cong-viec?viec=mgmt:2' }),                            // đề nghị hạn gửi người giao
      tin(a, { kind: 'qua_han', dedup: 'qh:3', duong: '/cong-viec?theo-doi=xu_ly:3' }),               // việc quá hạn vào Đang theo dõi
    ];
    const chiTatCa = [
      tin(a, { dedup: 'gv:phoi_hop:4:giao:1:7', duong: '/cong-viec?viec=phoi_hop:4' }),               // việc giao cho mình
      tin(a, { dedup: 'bl:nhac:12:1', duong: '/cong-viec?theo-doi=phoi_hop:1&bl=12' }),               // nhắc tên
      tin(a, { kind: 'bc_ph_dot', dedup: 'bc_ph_dot:x:2026-12-16', duong: '/cong-viec' }),            // tin sáng Báo cáo PH
      tin(a, { kind: 'sos_new', dedup: 'sos:1' }),
    ];
    const td = new Set(tb.thongBaoCua(a, 'theo-doi').map((r: any) => r.id));
    const all = tb.thongBaoCua(a, 'tat-ca');
    assert(theoDoi.every((id) => td.has(id)), `thiếu ở Đang theo dõi: ${theoDoi.filter((id) => !td.has(id)).join(',')}`);
    assert(chiTatCa.every((id) => !td.has(id)), `lọt vào Đang theo dõi: ${chiTatCa.filter((id) => td.has(id)).join(',')}`);
    assert([...theoDoi, ...chiTatCa].every((id) => all.some((r: any) => r.id === id)), 'Tất cả có đủ');
    assert(all.every((r: any) => r.theo_doi === (td.has(r.id) ? 1 : 0)), 'cờ `theo_doi` của dòng = tab (web đếm chưa đọc tab Đang theo dõi từ bản Tất cả)');
    let loi = '';
    try { tb.thongBaoCua(a, 'la' as any); } catch (e: any) { loi = String(e?.message ?? e); }
    assert(loi !== '', 'tab lạ → lỗi 400');
  });
}
