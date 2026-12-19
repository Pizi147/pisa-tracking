/**
 * LỖI CẨM NANG 03/12 (#2606 lệch 3, 6, 9): panel Xếp lịch họp — Lead BPXL mở việc của BPXL khác thấy CÙNG form (khung tuyến, N88 / N118); một nút Hoàn thành
 * (khối đầu) + một ô Kết quả (khung chung): chữ ô cũ của phần (`meeting_phan.ket_qua`) hiện ở ô khung chung, Hoàn thành giữ ngày giờ họp + chữ đó.
 */
export async function runPrPanelXepLichTests(t: any) {
  const { check, assert, conn } = t;
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const tuyen = await import('../yThuc/tuyen.ts');
  const gv = await import('../worklist/giaoViec.ts');
  const { buildYtDemo } = await import('../seed/ytSeed.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nLỖI CẨM NANG 03/12 — panel Xếp lịch họp (Lead BPXL cùng form, một nút Hoàn thành, một ô Kết quả)');
  buildYtDemo(conn);   // Lead BPXL (toàn hệ thống) — bộ demo `npm run seed`
  xoaNho();
  const lead = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.branch_id IS NULL AND ur.status = 'active' LIMIT 1`).get() as any).id as number;
  const it = (myWork(loadPrincipal(lead), { nguoi: 'tat-ca', tachCuaToi: true }).dong ?? []).find((x: any) => x.group === 'meeting_xep_lich' && !x.mine && x.phoiHopId) as any;   // N282: Meeting vi phạm (xuLyId) không có phoiHopId

  check('PXL-1 · Lead BPXL mở Xếp lịch họp của BPXL khác → có khung tuyến (panel cùng form với BPXL giữ việc), có bước Xếp lịch họp', () => {
    assert(it?.phoiHopId, 'bộ demo cần Xếp lịch họp của BPXL khác');
    const tu = tuyen.tuyenCuaViec(loadPrincipal(lead), 'phoi_hop', it.phoiHopId);
    assert(tu && tu.buoc.some((b: any) => b.viec?.loai === 'meeting' && b.khoa.endsWith(':xep_lich')), 'Lead BPXL không thấy tuyến → panel bố cục cũ');
  });

  check('PXL-2 · một ô Kết quả: chữ ô cũ của phần hiện ở ô khung chung; Hoàn thành (ngày không giờ + chữ đó) giữ đủ, ngày giờ không thêm giờ', () => {
    const mp = (conn.prepare(`SELECT id FROM meeting_phan WHERE phan = 'xep_lich' AND trang_thai = 'mo' AND phoi_hop_id = ?`).get(it.phoiHopId) as any).id as number;
    conn.prepare(`UPDATE meeting_phan SET ket_qua = 'đã gọi PH, hẹn chiều' WHERE id = ?`).run(mp);
    xoaNho();
    const p = loadPrincipal(lead);
    const k = gv.xemGiaoViec(p, 'meeting', mp);
    assert(k.ketQua?.noiDung === 'đã gọi PH, hẹn chiều' && k.hoanThanh?.coThe, `ô khung chung: ${JSON.stringify(k.ketQua)} · ${JSON.stringify(k.hoanThanh)}`);
    gv.xongPhanMeeting(p, mp, { ngayGio: '2026-09-18', ketQua: k.ketQua!.noiDung });
    const r = conn.prepare(`SELECT ngay_gio, ket_qua, trang_thai FROM meeting_phan WHERE id = ?`).get(mp) as any;
    assert(r.trang_thai === 'xong' && r.ngay_gio === '2026-09-18' && r.ket_qua === 'đã gọi PH, hẹn chiều', JSON.stringify(r));
  });
}
