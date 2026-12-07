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

  check('TB-4 · L06: bước Bàn giao (Chuyển lớp · Đổi GV) → dòng việc nhóm Bàn giao đúng khoá, đúng lớp, đúng em', () => {
    const em = { id: 1, ten: 'HV' }, lop = { id: null, code: 'MB FT 101' };
    const a = viecCuaBuoc<any>({ loai: 'ban_giao', id: 9, lenh: 33, ten: 'Bàn giao' }, { em, lop });
    assert(a?.group === 'ban_giao' && a.key === 'ban_giao:9' && a.classId === 9 && a.lenhId === 33, `Chuyển lớp: ${JSON.stringify(a)}`);
    const b = viecCuaBuoc<any>({ loai: 'ban_giao_gv', id: 4, ten: 'Bàn giao' }, { em, lop });
    assert(b?.group === 'ban_giao' && b.key === 'ban_giao_gv:4' && b.lenhId === undefined, `Đổi GV: ${JSON.stringify(b)}`);
    /* Tuyến Đổi GV không theo em (`em` null) — Bàn giao / Nhận thông tin vẫn dựng được (Đang theo dõi không treo "Đang tải"); Xử lý vi phạm cần em → null. */
    for (const loai of ['ban_giao_gv', 'nhan_tin']) {
      const c = viecCuaBuoc<any>({ loai, id: 4, ten: 'Bàn giao' }, { em: null, lop });
      assert(c && c.studentId === null && c.key.endsWith(':4'), `${loai} em null: ${JSON.stringify(c)}`);
    }
    assert(viecCuaBuoc<any>({ loai: 'xu_ly', id: 4 }, { em: null, lop }) === null, 'xu_ly em null → null');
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

  /* T4 (bấm thử 07/12): BPXL / Lead BPXL thấy tên bước của người khác là link (TVV trao đổi với PH, GVCN meeting, Meeting CX/GĐCN, Kết quả họp, Bàn giao) → bấm 403.
     Bước có `viec` chỉ khi người xem qua được CỔNG ĐỌC của chính panel đó — mọi tuyến seed × mọi tài khoản đang có vai. */
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const bgv: any = await import('../classes/banGiaoGv.ts');
  check('TB-5 · bước có việc là link ⇔ người xem mở được panel việc đó (không link 403, không mất link mở được)', () => {
    const keys = (conn.prepare(`SELECT 'vi_pham' AS l, id AS k FROM discipline_measures WHERE status != 'nhap'
      UNION ALL SELECT DISTINCT 'vi_pham', 'em' || student_id FROM violations
      UNION ALL SELECT DISTINCT 'phoi_hop', attempt_id FROM sos_coordination_actions WHERE attempt_id IS NOT NULL
      UNION ALL SELECT 'tinh_hinh', id FROM tinh_hinh_hoc_tap
      UNION ALL SELECT 'cap_bac', id FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac'
      UNION ALL SELECT 'chuyen_lop', id FROM lenh_chuyen_lop
      UNION ALL SELECT 'doi_gv', id FROM viec_nhan_tin WHERE loai = 'doi_gv'`).all() as any[]).map((r) => ({ loai: r.l, khoa: String(r.k) }));
    const mo = (p: any, v: any): boolean => {
      xoaNho();
      try {
        if (v.loai === 'ban_giao') bg.phieuBanGiao(p, { lopNguonId: v.id, chon: v.lenh ?? null });
        else if (v.loai === 'ban_giao_gv') bgv.phieuBanGiaoGv(p, v.id);
        else { if (v.loai === 'bao_ph') baoPh.xemViecBaoPh(p, v.id); gv.xemGiaoViec(p, v.loai, v.id); }
        return true;
      } catch (e: any) { if (e?.status === 403) return false; throw e; }
    };
    xoaNho();
    const goc = new Map<string, any>();   // bước → việc (Quản trị thấy mọi việc)
    for (const t of ty.dungTuyenLo(P.admin, keys)) for (const b of t.buoc) if (b.viec) goc.set(`${t.loai}:${t.khoa}|${b.khoa}`, b.viec);
    assert(goc.size > 20, `seed: cần bước có việc (${goc.size})`);
    const ids = (conn.prepare(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.status = 'active' AND u.status = 'active' ORDER BY 1`).all() as any[]).map((r) => r.id);
    const sai: string[] = [], thieu: string[] = [];
    let so = 0;
    for (const id of ids) {
      xoaNho();
      const p = loadPrincipal(id);
      for (const t of ty.dungTuyenLo(p, keys)) for (const b of t.buoc) {
        const v = goc.get(`${t.loai}:${t.khoa}|${b.khoa}`);
        if (!v) continue;
        so++;
        const duoc = mo(p, v);
        if (b.viec && !duoc) sai.push(`[${p.roleKeys}] ${t.loai} · ${b.ten} → ${v.loai}`);
        if (!b.viec && duoc) thieu.push(`[${p.roleKeys}] ${t.loai} · ${b.ten} → ${v.loai}`);
      }
    }
    xoaNho();
    assert(so > 100, `seed: cần nhiều cặp người xem × bước (${so})`);
    const gom = (ds: string[]) => [...ds.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([x, n]) => `${n}× ${x}`).join('\n  ');
    assert(!sai.length && !thieu.length, `${sai.length} bước là link nhưng mở ra 403:\n  ${gom(sai)}\n${thieu.length} bước mở được nhưng không có link:\n  ${gom(thieu)}`);
  });

  /* T4 (PTA 07/12): tuyến Đổi GV không theo em (`em` null) — bấm ở Đang theo dõi / bước Tuyến trong panel phải mở panel Bàn giao, không treo "Đang tải".
     `moBuocChung` (loại khác Meeting) = `viecCuaBuoc` — TB-4 kiểm dòng dựng khi em null; ở đây kiểm hai nơi gọi không chặn em null (moBuocChung kéo api.ts, không nạp được ở máy chủ). */
  const fs = await import('node:fs');
  const nguon = (f: string) => fs.readFileSync(new URL(`../../../../web/src/modules/${f}`, import.meta.url), 'utf8');
  check('TB-6 · Đổi GV (em null): bước Bàn giao mở được panel từ Đang theo dõi và từ bước Tuyến trong panel', () => {
    assert(/em: EmTuyen \| null/.test(nguon('yThuc/moBuocChung.ts')), 'moBuocChung phải nhận em null');
    const theoDoi = nguon('congViec/TabTheoDoi.tsx');
    const panel = theoDoi.slice(theoDoi.indexOf('function PanelTuyenTheoDoi'), theoDoi.indexOf('function TuyenTai'));
    assert(panel.includes('moBuocChung(') && !/if \(!buoc \|\| !em\) return/.test(panel), 'TabTheoDoi: em null → không gọi moBuocChung, panel treo "Đang tải"');
    /* Khối Tuyến của Đang theo dõi (nhiều bước cùng lúc / đã kết thúc / dòng lô) — tên bước bấm được: panel nằm trong `MoViecBuoc.Provider` (không thì KhoiTuyen vẽ chữ thường). */
    assert(/<MoViecBuoc\.Provider value=\{moBuoc\}>/.test(panel), 'TabTheoDoi: khối Tuyến không có MoViecBuoc → tên bước không bấm được');
    assert(!/em \? moBuocChung\(/.test(nguon('congViec/HoTroHocVienTab.tsx')), 'HoTroHocVienTab: em null → bước Tuyến trong panel không mở');
  });
}
