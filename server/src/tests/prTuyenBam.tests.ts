/**
 * PHÉP KIỂM PR TUYẾN-BẤM (lỗi chủ SP báo 03/12 trên bản chính):
 *  · bấm TÊN bước Tuyến (bước cũ / đã xong, việc ngoài danh sách người xem) → dòng việc dựng từ bước (`viecCuaBuoc`) phải có `tieuDe` — panel Phối hợp gọi
 *    `tieuDe.split` và vỡ cả trang (BatLoiTrang) khi thiếu. Mọi loại bước có việc.
 *  · bước đã xong ghi NGƯỜI PHỤ TRÁCH (khớp ô Phụ trách của panel, N88) — Admin / Head bấm Hoàn thành hộ không thành "Bạn".
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrTuyenBamTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nTUYẾN-BẤM · bước Tuyến mở panel không vỡ, bước xong ghi người phụ trách');
  const { viecCuaBuoc, buocDaiDien } = await import('../../../web/src/modules/yThuc/viecCuaBuoc.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  check('TB-1 · mọi loại bước có việc → dòng dựng có tiêu đề = tên bước (không undefined)', () => {
    const em = { id: 1, ten: 'HV' }, lop = { id: null, code: 'MB FT 101' };
    for (const loai of ['xu_ly', 'da_thuc_hien', 'tinh_hinh', 'tra_lai', 'nhan_tin', 'bao_ph', 'phoi_hop']) {
      const w = viecCuaBuoc<any>({ loai, id: 7, ten: 'GVCN meeting CX/GĐCN (sau Mock) · HV' }, { em, lop });
      assert(w && typeof w.tieuDe === 'string' && w.tieuDe.startsWith('GVCN meeting'), `${loai}: tieuDe ${JSON.stringify(w?.tieuDe)}`);
      const w0 = viecCuaBuoc<any>({ loai, id: 7 }, { em, lop });
      assert(typeof w0?.tieuDe === 'string', `${loai}: thiếu tên vẫn phải là chuỗi`);
    }
  });

  check('TB-2 · Admin Hoàn thành hộ Xếp lịch họp → bước Tuyến ghi người phụ trách (BPXL), "Bạn" chỉ với BPXL, không với Admin', () => thu(() => {
    const r = mot(`SELECT mp.id, mp.phoi_hop_id, x.attempt_id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.phan = 'xep_lich'
      AND mp.trang_thai = 'mo' AND x.attempt_id IS NOT NULL ORDER BY mp.id LIMIT 1`);
    assert(r, 'seed: cần Xếp lịch họp đang mở của lượt SOS');
    const g = gv.xemGiaoViec(P.admin, 'meeting', r.id);
    const pt = g.phuTrach[0];
    assert(pt?.id && pt.id !== P.admin.userId, `phụ trách: ${JSON.stringify(g.phuTrach)}`);
    xoaNho(); gv.xongPhanMeeting(P.admin, r.id, {});
    const k = { loai: 'phoi_hop', khoa: String(r.attempt_id) };
    xoaNho();
    const b = ty.dungTuyen(P.admin, k).buoc.find((x: any) => x.khoa === `x${r.phoi_hop_id}:xep_lich`);
    assert(b && b.trangThai === 'xong' && b.nguoi === pt.ten && b.laToi === false, `Admin xem: ${JSON.stringify(b && { tt: b.trangThai, nguoi: b.nguoi, laToi: b.laToi })} · phụ trách ${pt.ten}`);
    xoaNho();
    const b2 = ty.dungTuyen(loadPrincipal(pt.id), k).buoc.find((x: any) => x.khoa === `x${r.phoi_hop_id}:xep_lich`);
    assert(b2?.laToi === true, `BPXL phụ trách không thấy "Bạn": ${JSON.stringify(b2)}`);
  }));

  check('TB-3 · Đang theo dõi (N126 ⑯): tuyến MỘT bước đang ở có việc → mở chính việc đó; nhiều bước cùng lúc / đã kết thúc / không quyền / không việc → giữ khối Tuyến', () => {
    const v = { loai: 'bao_ph', id: 3 };
    const ten = (b: any) => b?.ten ?? null;
    assert(ten(buocDaiDien([{ ten: 'a', trangThai: 'xong', viec: v }, { ten: 'b', trangThai: 'dang', viec: v }, { ten: 'c', trangThai: 'cho', viec: null }])) === 'b', 'một bước đang ở');
    assert(ten(buocDaiDien([{ ten: 'b', trangThai: 'tam_dung', viec: v }])) === 'b', 'tạm dừng (Chờ GV sửa) vẫn là bước đang ở');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: v }, { ten: 'b', trangThai: 'dang', viec: v }]) === null, 'hai bước cùng lúc → khối Tuyến');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'xong', viec: v }]) === null, 'đã kết thúc → khối Tuyến');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: v, khongQuyen: true }]) === null, 'không quyền xem nội dung → khối Tuyến');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: null }]) === null, 'bước không có việc → khối Tuyến');
  });
}
