/**
 * PHÉP KIỂM N126 ⑦ (chủ SP 02/12 — "Quản trị hệ thống, Head, người giữ việc chính sửa được hạn (N119) — hiện QT không sửa được"), bất biến B6 của bảng rà khung chung:
 *  · mọi việc giao (LOAI_GIAO) ở "Tất cả" của Head chi nhánh: Head sửa hạn được ⇒ Quản trị hệ thống cũng sửa được (cùng hàm `coTheSuaHan` máy chủ) và việc đó có ở "Tất cả" của QT;
 *  · dòng QT thấy mà không phải việc của QT, máy chủ cho sửa hạn ⇒ dòng mở panel thật (`lamThay`), không panel tóm tắt "Chỉ … làm được" (gốc lỗi: Nhận thông tin);
 *  · Nhận thông tin (BPXL): QT / Head lưu được hạn qua đường máy chủ (cùng quyền `coTheLam` khi xác nhận).
 */
export async function runPrSuaHanVaiTests(t: any) {
  const { check, assert, P } = t;
  const mw: any = await import('../worklist/mywork.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN126 ⑦ · sửa hạn: Quản trị hệ thống ⊇ Head (cùng hàm máy chủ), dòng sửa được thì mở panel thật');
  const qt = P.admin, head = P.mbManager;
  const dongCua = (p: any) => { xoaNho(); return (mw.myWork(p, { nguoi: 'tat-ca', tachCuaToi: true }).items as any[]); };
  const khoi = (p: any, loai: string, id: number) => { try { xoaNho(); return gv.xemGiaoViec(p, loai, id); } catch { return null; } finally { xoaNho(); } };
  const LOAI = new Set<string>(gv.LOAI_GIAO);

  check('N126⑦-1 · việc Head (chi nhánh) sửa được hạn → QT sửa được + có ở "Tất cả" của QT', () => {
    const cuaQt = new Set(dongCua(qt).map((it) => it.key));
    let n = 0; const lech: string[] = [];
    for (const it of dongCua(head)) {
      const g = d.giaoCuaDong(it); if (!g || !LOAI.has(g[0])) continue;
      const kh = khoi(head, g[0], g[1]); if (!kh?.coTheSuaHan) continue;
      n++;
      const kq = khoi(qt, g[0], g[1]);
      if (!kq?.coTheSuaHan) lech.push(`${it.key} (QT không sửa được hạn)`);
      else if (!cuaQt.has(it.key)) lech.push(`${it.key} (không có ở Tất cả của QT)`);
    }
    assert(n > 5, `seed phải có việc Head sửa được hạn (có ${n})`);
    assert(!lech.length, `QT thiếu quyền sửa hạn: ${lech.slice(0, 8).join(' · ')}`);
  });

  check('N126⑦-2 · dòng người khác QT sửa được hạn → panel thật (lamThay), không tóm tắt "Chỉ … làm được"', () => {
    const lech: string[] = [];
    /* Cùng điều kiện web mở tóm tắt (`HoTroHocVienTab` theoDoi · coKhoiGiao · moThang): việc người khác (có người giữ), không phải nhóm có khối giao sẵn / Nhập điểm. */
    const KHOI_SAN = /^(bao_ph_yt|phoi_hop_tvv|meeting_xep_lich|meeting_ket_qua)$/;
    for (const it of dongCua(qt)) {
      if (it.mine || it.ownerId === null || it.group === 'score' || (KHOI_SAN.test(it.group) && !it.con?.length)) continue;
      const g = d.giaoCuaDong(it); if (!g || !LOAI.has(g[0])) continue;
      if (khoi(qt, g[0], g[1])?.coTheSuaHan && !it.lamThay) lech.push(it.key);
    }
    assert(!lech.length, `dòng sửa được hạn nhưng mở tóm tắt: ${lech.slice(0, 8).join(' · ')}`);
  });

  check('N126⑦-3 · Nhận thông tin: QT có ở "Tất cả", mở panel thật, khối cho sửa hạn', () => {
    const nt = dongCua(qt).filter((it) => it.group === 'nhan_tin');
    assert(nt.length > 0, 'seed có việc Nhận thông tin');
    for (const it of nt) {
      assert(it.mine || it.lamThay, `${it.key}: QT phải làm được (lamThay)`);
      assert(khoi(qt, 'nhan_tin', it.viecId)?.coTheSuaHan === true, `${it.key}: QT sửa được hạn`);
    }
  });
}
