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
  const { tenBuocTuyen, BUOC_CL } = await import('../../../shared/domain/tenBuoc.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const xuLySvc: any = await import('../yThuc/xuLy.ts');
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

  check('TB-3 · Đang theo dõi (N126 ⑯): tuyến MỘT bước đang ở có việc → mở chính việc đó; nhiều bước cùng lúc / đã kết thúc / không quyền (không chỉ xem) / không việc → giữ khối Tuyến', () => {
    const v = { loai: 'bao_ph', id: 3 };
    const ten = (b: any) => b?.ten ?? null;
    assert(ten(buocDaiDien([{ ten: 'a', trangThai: 'xong', viec: v }, { ten: 'b', trangThai: 'dang', viec: v }, { ten: 'c', trangThai: 'cho', viec: null }])) === 'b', 'một bước đang ở');
    assert(ten(buocDaiDien([{ ten: 'b', trangThai: 'tam_dung', viec: v }])) === 'b', 'tạm dừng (Chờ GV sửa) vẫn là bước đang ở');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: v }, { ten: 'b', trangThai: 'dang', viec: v }]) === null, 'hai bước cùng lúc → khối Tuyến');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'xong', viec: v }]) === null, 'đã kết thúc → khối Tuyến');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: v, khongQuyen: true }]) === null, 'không quyền xem nội dung → khối Tuyến');
    assert(ten(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: { ...v, xem: 'vi_pham:1' }, khongQuyen: true }])) === 'a', 'N152: không quyền nội dung nhưng chỉ xem qua tuyến → mở panel chỉ đọc');
    assert(buocDaiDien([{ ten: 'a', trangThai: 'dang', viec: null }]) === null, 'bước không có việc → khối Tuyến');
  });

  /* T4 (bấm thử 07/12): BPXL / Lead BPXL bấm tên bước của người khác → 403. N152 (chủ SP 07/12, sửa quyết định bỏ link): người xem được tuyến bấm được MỌI bước
     có việc — mở thẳng panel khi qua cổng đọc của panel đó, không thì panel CHỈ ĐỌC qua tuyến (`xem`). Mọi tuyến seed × mọi tài khoản đang có vai. */
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const bgv: any = await import('../classes/banGiaoGv.ts');
  const hoanThanh: any = await import('../worklist/hoanThanh.ts');
  const COI_GHI = ['coTheSuaHan', 'deNghiHan', 'coTheDoiNguoi', 'coTheSuaTheoDoi', 'hoanTacDuoc', 'coTheSuaMoTa', 'coTheKhan', 'quanViecCon', 'coTheSuaKetQua'];
  const keys = (conn.prepare(`SELECT 'vi_pham' AS l, id AS k FROM discipline_measures WHERE status != 'nhap'
      UNION ALL SELECT DISTINCT 'vi_pham', 'em' || student_id FROM violations
      UNION ALL SELECT DISTINCT 'phoi_hop', attempt_id FROM sos_coordination_actions WHERE attempt_id IS NOT NULL
      UNION ALL SELECT 'tinh_hinh', id FROM tinh_hinh_hoc_tap
      UNION ALL SELECT 'cap_bac', id FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac'
      UNION ALL SELECT 'chuyen_lop', id FROM lenh_chuyen_lop
      UNION ALL SELECT 'doi_gv', id FROM viec_nhan_tin WHERE loai = 'doi_gv'`).all() as any[]).map((r) => ({ loai: r.l, khoa: String(r.k) }));
  /** Cặp (người xem, tuyến, bước) chỉ xem — TB-7 dùng lại. */
  const chiXem: { p: any; k: any; v: any }[] = [];
  check('TB-5 · N152: mọi bước có việc là link; mở thẳng ⇔ qua cổng đọc của panel, không thì panel chỉ đọc qua tuyến (0 link 403, khối chỉ đọc tắt mọi cờ ghi)', () => {
    const mo = (p: any, v: any): boolean => {
      xoaNho();
      try {
        if (v.loai === 'ban_giao') bg.phieuBanGiao(p, { lopNguonId: v.id, chon: v.lenh ?? null });
        else if (v.loai === 'ban_giao_gv') bgv.phieuBanGiaoGv(p, v.id);
        else if (v.loai === 'xu_ly_xong') xuLySvc.xemXuLy(p, v.id);   // N278 ④: khung lần xử lý — đường web `/y-thuc/xu-ly/:id`
        else { if (v.loai === 'bao_ph') baoPh.xemViecBaoPh(p, v.id); gv.xemGiaoViec(p, v.loai, v.id); }
        return true;
      } catch (e: any) { if (e?.status === 403) return false; throw e; }
    };
    xoaNho();
    const goc = new Map<string, any>();   // bước → việc (Quản trị thấy mọi việc)
    for (const t of ty.dungTuyenLo(P.admin, keys)) for (const b of t.buoc) if (b.viec) goc.set(`${t.loai}:${t.khoa}|${b.khoa}`, b.viec);
    assert(goc.size > 20, `seed: cần bước có việc (${goc.size})`);
    const ids = (conn.prepare(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.status = 'active' AND u.status = 'active' ORDER BY 1`).all() as any[]).map((r) => r.id);
    const sai: string[] = [];
    let so = 0, soChiPh = 0;
    for (const id of ids) {
      xoaNho();
      const p = loadPrincipal(id);
      for (const t of ty.dungTuyenLo(p, keys)) for (const b of t.buoc) {
        const v = goc.get(`${t.loai}:${t.khoa}|${b.khoa}`);
        if (!v) continue;
        so++;
        const ten = `[${p.roleKeys}] ${t.loai} · ${b.ten} → ${v.loai}`;
        /* N278 ④: khung lần xử lý (`xu_ly_xong`) không có đường chỉ xem — không link chỉ khi người này không đọc được lần đó. */
        if (!b.viec) { if (!(v.loai === 'xu_ly_xong' && !mo(p, v))) sai.push(`không link: ${ten}`); continue; }
        const duoc = mo(p, v);
        if (!b.viec.xem) { if (!duoc) sai.push(`link mở thẳng nhưng 403: ${ten}`); continue; }
        /* N269 ③ (chủ SP 18/12): việc Ý thức — người chỉ xem HV (TVV, GV bộ môn, VP) mở được cổng đọc nhưng Tuyến cố ý đưa panel chỉ đọc. */
        if (duoc && !['xu_ly', 'da_thuc_hien', 'tra_lai'].includes(v.loai)) sai.push(`chỉ xem dù mở thẳng được: ${ten}`);
        if (b.viec.xem !== `${t.loai}:${t.khoa}`) sai.push(`xem sai tuyến (${b.viec.xem}): ${ten}`);
        const k = { loai: t.loai, khoa: t.khoa };
        xoaNho();
        let g: any;
        try { g = ty.xemViecQuaTuyen(p, k, v.loai, v.id); } catch (e: any) { sai.push(`chỉ xem lỗi ${e?.status}: ${ten}`); continue; }
        const bat = COI_GHI.filter((c) => g[c]).concat(g.hoanThanh?.coThe ? ['hoanThanh'] : [], g.meeting?.coTheLam || g.meeting?.coTheHuy || g.meeting?.coTheKhoiPhuc ? ['meeting'] : [],
          g.viecChinh?.coTheSua ? ['viecChinh'] : []);
        if (!g.chiXem || bat.length) sai.push(`khối chỉ đọc còn cờ ghi ${bat}: ${ten}`);
        /* Rà bảo mật N152: bước chỉ mở dòng PH (BPXL giữ Xếp lịch họp — `docEm`) không mở chữ của việc (ghi chú GVCN, mô tả / kết quả việc chính). */
        const chiPh = !!b.noiDung && b.noiDung.split('\n').every((l: string) => l.startsWith('Phụ huynh:'));
        if ((!b.coNoiDung || chiPh) && (g.moTa || g.ketQua || g.meeting?.ketQua || g.viecChinh?.moTa || g.viecChinh?.ketQua || g.viecCon.length))
          sai.push(`lộ chữ khi bước không cho đọc nội dung${chiPh ? ' (chỉ dòng PH)' : ''}: ${ten}`);
        if (chiPh) soChiPh++;
        if (chiXem.length < 60 && !chiXem.some((x) => x.p.userId === p.userId && x.v.loai === v.loai && x.v.id === v.id)) chiXem.push({ p, k, v });
      }
    }
    xoaNho();
    assert(so > 100, `seed: cần nhiều cặp người xem × bước (${so})`);
    assert(chiXem.length > 5, `seed: cần bước chỉ xem (${chiXem.length})`);
    console.log(`    bước chỉ xem chỉ mở dòng PH: ${soChiPh}`);
    const gom = (ds: string[]) => [...ds.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([x, n]) => `${n}× ${x}`).join('\n  ');
    assert(!sai.length, `${sai.length} lỗi:\n  ${gom(sai)}`);
  });

  check('TB-7 · N152: người chỉ xem qua tuyến gọi mọi đường GHI của việc → 403, không ghi gì; việc không thuộc tuyến / tuyến ngoài quyền → 404', () => thu(() => {
    const dem = () => mot('SELECT total_changes() AS n').n;   // mọi dòng đã ghi trên kết nối — người chỉ xem không được tăng
    const truoc = dem();
    const sai: string[] = [];
    let soGhi = 0;
    for (const { p, k, v } of chiXem) {
      xoaNho();
      const g = ty.xemViecQuaTuyen(p, k, v.loai, v.id);
      const ghi: [string, () => unknown][] = [
        ['mô tả', () => gv.suaMoTa(p, v.loai, v.id, { moTa: 'x', moTaCu: g.moTa?.noiDung ?? null })],
        ['khẩn', () => gv.datKhan(p, v.loai, v.id, { khan: !g.khan, khanCu: !!g.khan })],
        ['hạn', () => gv.suaHan(p, v.loai, v.id, { han: '2099-01-01', hanCu: g.hanChon })],
        ...(g.mo ? [['đổi người', () => gv.doiPhuTrach(p, v.loai, v.id, { userId: p.userId, phuTrachCu: g.phuTrach[0]?.id ?? null })],
          ['theo dõi', () => gv.themTheoDoi(p, v.loai, v.id, { userIds: [p.userId] })]] as [string, () => unknown][] : []),
        ...(g.hoanThanh ? [['hoàn thành', () => hoanThanh.hoanThanhViec(p, v.loai, v.id, { xong: !g.hoanThanh.xong })],   // LOAI_HOAN_THANH: loại khác ghi kết quả trong luồng riêng
          ['kết quả', () => hoanThanh.suaKhoiChu(p, v.loai, v.id, { khoi: 'ket_qua', noiDung: 'x', noiDungCu: g.ketQua?.noiDung ?? null })]] as [string, () => unknown][] : []),
        ...(g.viecChinh ? [['mô tả việc chính', () => hoanThanh.suaKhoiChu(p, v.loai, v.id, { khoi: 'mo_ta_chinh', noiDung: 'x', noiDungCu: g.viecChinh.moTa ?? null })]] as [string, () => unknown][] : []),
        ...(v.loai === 'meeting' ? [['xong phần họp', () => gv.xongPhanMeeting(p, v.id, {})], ['huỷ họp', () => gv.huyHop(p, v.id, {})]] as [string, () => unknown][] : []),
      ];
      for (const [ten, f] of ghi) {
        soGhi++;
        xoaNho();
        try { f(); sai.push(`ghi được: [${p.roleKeys}] ${v.loai}:${v.id} · ${ten}`); } catch (e: any) { if (e?.status !== 403) sai.push(`${e?.status ?? e?.message}: [${p.roleKeys}] ${v.loai}:${v.id} · ${ten}`); }
      }
    }
    assert(soGhi > 30, `seed: cần nhiều lượt gọi ghi (${soGhi})`);
    assert(!sai.length, `${sai.length} đường ghi không 403:\n  ${sai.join('\n  ')}`);
    assert(dem() === truoc, 'người chỉ xem đã ghi được dữ liệu');
    /* Việc không thuộc tuyến (đoán id) và tuyến ngoài quyền → 404 như `/tuyen` — không lộ có / không có việc. */
    const x = chiXem[0];
    xoaNho();
    const loi = (f: () => unknown) => { try { f(); return 200; } catch (e: any) { return e?.status; } };
    assert(loi(() => ty.xemViecQuaTuyen(x.p, x.k, x.v.loai, x.v.id + 100000)) === 404, 'việc không thuộc tuyến phải 404');
    assert(loi(() => ty.xemViecQuaTuyen(x.p, x.k, 'tra_lai', x.v.id)) === 404, 'loại việc khác bước phải 404');
    const ngoai = keys.find((k: any) => { xoaNho(); return !ty.dungTuyenLo(x.p, [k]).length && ty.dungTuyenLo(P.admin, [k])[0]?.buoc.some((b: any) => b.viec); });
    if (ngoai) {
      const v = ty.dungTuyenLo(P.admin, [ngoai])[0].buoc.find((b: any) => b.viec).viec;
      xoaNho();
      assert(loi(() => ty.xemViecQuaTuyen(x.p, ngoai, v.loai, v.id)) === 404, 'tuyến ngoài quyền phải 404');
    }
  }));

  /* N152 tốc độ: GET /tuyen/:loai/:khoa/viec/:vloai/:vid = dựng MỘT tuyến (`dungLo`, như GET /tuyen) + khối việc (`dungKhoi`, như GET /giao-viec) — đo trong request,
     mỗi loại việc chỉ xem của seed; so với mở thẳng panel (Quản trị, `xemGiaoViec`). Trần `TRAN_TUYEN.xemViec`. */
  const { TRAN_TUYEN } = await import('./tocDoDuong.ts') as any;
  const { soCauSql, soDongSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  check('TB-8 · N152: panel chỉ đọc qua tuyến — số câu cố định, dưới trần (không N+1 theo bước)', () => {
    const doTrong = (fn: () => unknown) => { let c = 0, d = 0; chayTrongRequest('GET', () => { const c0 = soCauSql(), d0 = soDongSql(); fn(); c = soCauSql() - c0; d = soDongSql() - d0; }); return { c, d }; };
    const ra: string[] = [];
    let max = 0;
    for (const loai of [...new Set(chiXem.map((x) => x.v.loai))]) {
      const { p, k, v } = chiXem.find((x) => x.v.loai === loai)!;
      xoaNho();
      const xem = doTrong(() => ty.xemViecQuaTuyen(p, k, v.loai, v.id));
      xoaNho();
      const tuyen = doTrong(() => ty.dungTuyen(p, k));
      xoaNho();
      const thang = doTrong(() => gv.xemGiaoViec(P.admin, v.loai, v.id));
      max = Math.max(max, xem.c);
      ra.push(`${loai} ${xem.c} câu · ${xem.d} dòng (GET /tuyen ${tuyen.c} · mở thẳng ${thang.c})`);
    }
    xoaNho();
    console.log(`    đo: chỉ xem qua tuyến — ${ra.join(' | ')}`);
    assert(max > 0 && max <= TRAN_TUYEN.xemViec.cau, `câu ${max} > ${TRAN_TUYEN.xemViec.cau}`);
  });

  /* Rà bảo mật N152 (lỗi 1): bước "GVCN xác nhận" Meeting CX — BPXL giữ Xếp lịch họp đọc dòng PH của bước (`docEm`), KHÔNG đọc ghi chú GVCN. Panel chỉ đọc qua tuyến
     phải giữ đúng luật đó: không trả ghi chú (Kết quả của Phối hợp = `note`), mô tả, mô tả / kết quả việc chính SOS. */
  check('TB-9 · N152 + N164 ①: BPXL giữ Xếp lịch họp — Tuyến không còn dòng khung Meeting (không mở được qua tuyến), không lộ ghi chú GVCN / chữ việc chính', () => thu(() => {
    const r = mot(`SELECT mp.id, mp.phoi_hop_id, x.attempt_id FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.phan = 'xep_lich'
      AND mp.trang_thai = 'mo' AND x.attempt_id IS NOT NULL ORDER BY mp.id LIMIT 1`);
    assert(r, 'seed: cần Xếp lịch họp đang mở của lượt SOS');
    const pt = gv.xemGiaoViec(P.admin, 'meeting', r.id).phuTrach[0];
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = COALESCE(performed_on, '2026-01-01'), note = 'GHI CHÚ GVCN BÍ MẬT' WHERE id = ?`).run(r.phoi_hop_id);   // GVCN đã xác nhận, Xếp lịch họp còn mở
    conn.prepare(`UPDATE students SET parent_name = 'PH thử', parent_phone = '0900000000' WHERE id = (SELECT student_id FROM sos_coordination_actions WHERE id = ?)`).run(r.phoi_hop_id);
    xoaNho();
    const bp = loadPrincipal(pt.id);
    const k = { loai: 'phoi_hop', khoa: String(r.attempt_id) };
    const t = ty.dungTuyen(bp, k);
    assert(!t.buoc.some((x: any) => x.viec?.loai === 'phoi_hop' && x.viec.id === r.phoi_hop_id), 'N164 ①: dòng khung Meeting vẫn là bước của Tuyến');
    assert(t.buoc.some((x: any) => x.viec?.loai === 'meeting' && x.viec.id === r.id), 'tiền đề: bước Xếp lịch họp của BPXL có trong Tuyến');
    assert(!JSON.stringify(t.buoc).includes('BÍ MẬT'), 'khối Tuyến lộ ghi chú GVCN');
    xoaNho();
    let loi = 0;
    try { ty.xemViecQuaTuyen(bp, k, 'phoi_hop', r.phoi_hop_id); } catch (e: any) { loi = e?.status ?? -1; }
    assert(loi === 404, `mở được khung Meeting qua tuyến: ${loi}`);
  }));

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
  /* N152 (T4 bấm thử 08/12): trang Công việc mở việc qua `lamTaiCho` — thiếu `xem_viec` thì đi `href` (rỗng) → panel đóng, về danh sách. */
  check('TB-10 · N152: Công việc mở bước chỉ xem tại chỗ (lamTaiCho xem_viec) và giữ tab đang đứng', () => {
    assert(/case 'xem_viec': return true;/.test(nguon('congViec/lamTaiCho.ts')), 'lamTaiCho thiếu xem_viec → bấm bước chỉ xem đóng panel');
    assert(/it\.group !== 'xem_viec'\) next\.set\('nhom'/.test(nguon('congViec/HoTroHocVienTab.tsx')), 'mở việc chỉ xem đổi tab danh sách');
  });
  /* RC02 (PR-28): tuyến LÔ Chuyển lớp không mang em (`em` null) — bước "TVV trao đổi với PH" dựng dòng `bao-ph:{id}` không HV; lamTaiCho đòi HV thì đi `href` rỗng → panel đóng. */
  check('TB-11 · RC02: bước Trao đổi với PH của tuyến lô (em null) mở tại chỗ, không đóng panel', () => {
    const w = viecCuaBuoc<any>({ loai: 'bao_ph', id: 548, ten: 'TVV trao đổi với PH' }, { em: null, lop: { id: null, code: null } });
    assert(w.key === 'bao-ph:548' && w.group === 'bao_ph_yt' && w.viecId === 548 && w.studentId === null, `dòng dựng: ${JSON.stringify(w)}`);
    assert(/case 'bao_ph_yt': return !!it\.viecId && \(it\.studentId !== null \|\| it\.key\.startsWith\('bao-ph:'\)\);/.test(nguon('congViec/lamTaiCho.ts')),
      'lamTaiCho bao_ph_yt đòi HV → bước tuyến lô đóng panel');
  });
  /* PR-28 [XM-A7] (PTA chốt): bước Trao đổi với PH của tuyến LÔ gộp nhiều việc (`cung`) → mở CẢ LÔ (panel lô), không một HV trong khi tuyến ghi 0/10. */
  check('TB-12 · XM-A7: bước Trao đổi với PH gộp (`cung` ≥ 2) dựng dòng lô (con = mọi việc) → PanelBaoPhNhieu; một việc giữ panel lẻ; lô khung giữ "Quay lại việc chính"', () => {
    const w = viecCuaBuoc<any>({ loai: 'bao_ph', id: 548, ten: 'TVV trao đổi với PH', cung: [548, 549, 550] }, { em: null, lop: { id: null, code: null } });
    assert(w.key === 'bao-ph:548' && w.con?.map((c: any) => c.viecId).join() === '548,549,550' && w.con.every((c: any) => c.key === `bao-ph:${c.viecId}` && c.studentName === ''), `dòng lô: ${JSON.stringify(w)}`);
    const mot = viecCuaBuoc<any>({ loai: 'bao_ph', id: 548, cung: [548] }, { em: null, lop: { id: null, code: null } });
    assert(!mot.con, 'một việc → panel lẻ');
    const nh = nguon('congViec/PanelBaoPhNhieu.tsx');
    assert(/c=\{coTen\(c\)\}/.test(nh) && /studentName: lo\[c\.viecId!\]\.ten!/.test(nh), 'tên HV lấy từ GET lô khi dòng không mang tên');
    assert(/khung \? than : <BaoDuongCha\.Provider value=\{null\}>\{than\}<\/BaoDuongCha\.Provider>/.test(nh), 'lô khung Chuyển lớp giữ "Quay lại việc chính" (L16)');
  });
  /* PR-28 RC08 (PTA 16/12, một khái niệm một tên): tiêu đề panel TRÙNG tên bước trong Tuyến — cùng MỘT hàm `tenBuocTuyen` (shared) cho máy chủ + web. */
  check('TB-13 · RC08: tiêu đề panel = tên bước Tuyến từ một hàm — "GVCN bàn giao" · "GVBM bàn giao môn R" · "TVV trao đổi với PH · n HV" · "BPXL nhận thông tin · {lớp} · n HV"', () => {
    assert(tenBuocTuyen(BUOC_CL.tvv) === 'TVV trao đổi với PH' && tenBuocTuyen(BUOC_CL.bpxl) === 'BPXL nhận thông tin' && tenBuocTuyen(BUOC_CL.gvcn) === 'GVCN bàn giao'
      && tenBuocTuyen(BUOC_CL.mon('R'), 'GVBM', true) === 'GVBM bàn giao môn R' && tenBuocTuyen(BUOC_CL.tvv, 'Lead TVV') === 'Lead TVV trao đổi với PH', 'tên bước');
    const bg = nguon('classes/BanGiaoPanel.tsx');
    assert(/tieuDe=\{`\$\{dich\(tenBuocTuyen\(BUOC_CL\.gvcn\)\)\} · /.test(bg) && /tenBuocTuyen\(BUOC_CL\.mon\(/.test(bg), 'Bàn giao GVCN / GVBM');
    assert(/const tieu = laChuyenLop \? dich\(tenBuocTuyen\(BUOC_CL\.tvv\)\)/.test(nguon('congViec/PanelBaoPhNhieu.tsx')), 'lô Chuyển lớp: "TVV trao đổi với PH · n HV"');
    assert(/dich\(tenBuocTuyen\(BUOC_CL\.bpxl\)\)/.test(nguon('congViec/PanelNhanTin.tsx')), 'BPXL nhận thông tin · lớp · n HV');
    const tu = fs.readFileSync(new URL('../../../../server/src/yThuc/tuyen.ts', import.meta.url), 'utf8');
    assert(/const coVai = tenBuocTuyen;/.test(tu) && /ten: BUOC_CL\.gvcn/.test(tu) && /ten: BUOC_CL\.bpxl/.test(tu) && /BUOC_CL\.tvv, tvvTen/.test(tu) && !/const VAI_BUOC/.test(tu), 'Tuyến dùng cùng hàm + cùng tên gốc');
  });
  /* PR-28 A7 (PTA 16/12, mockup v41 a7) + N251 (chủ SP 16/12: một khung panel, đóng / xong vẫn đủ nội dung). */
  check('TB-15 · A7: lô TVV Chuyển lớp — dòng = dấu · tên (mã dưới) · Kết quả ngắn ("—" khi chưa ghi), đầu "x/n HV xong"; N251: Nhận thông tin đóng không trả màn rỗng', () => {
    const nh = nguon('congViec/PanelBaoPhNhieu.tsx');
    assert(/kq=\{laChuyenLop\}/.test(nh) && /: kq \? <span className="lo-ngan">.*e\.chu\.trim\(\) \|\| <span className="text-dim">—<\/span>/.test(nh), 'kết quả ngắn trên dòng');
    assert(/kq && em\.ma \? <span className="lo-ten-ma">/.test(nh) && /\{laChuyenLop \? t\('HV xong'\) : t\('đã báo'\)\}/.test(nh), 'mã dưới tên · "HV xong"');
    assert(/\{laChuyenLop && <li className="lo-tieu" aria-hidden><span className="lo-dau" \/><span>\{t\('Học viên'\)\}<\/span><span>\{t\('Kết quả'\)\}<\/span><\/li>\}/.test(nh)
      && /\.lo-tieu \{ display: grid;/.test(fs.readFileSync(new URL('../../../../web/src/index.css', import.meta.url), 'utf8')), 'a7: hàng tiêu đề chữ "Học viên | Kết quả" (không điều khiển)');
    const nt = nguon('congViec/PanelNhanTin.tsx');
    assert(!/trangThai === 'bo'\) return/.test(nt) && /const dong = nt\.trangThai === 'bo' \?/.test(nt) && /xem: dong \?\?/.test(nt) && /<BangGvMoi ds=\{nt\.gvLopMoi \?\? \[\]\} \/><BangEm/.test(nt), 'đóng: dòng trạng thái (chân panel) + đủ GV lớp mới + HV');
  });
  /* N249 (chủ SP 16/12): Nhận thông tin của BPXL chỉ còn GV lớp mới + Học viên · Vào tuần — không cột lịch, không chữ "đi theo HV / ở lại lớp cũ", không "Xếp lịch ›". */
  check('TB-14 · N249: panel Nhận thông tin = khối "GV lớp mới" (môn · tên) TRƯỚC bảng Học viên hai cột; bỏ cột lịch', () => {
    const nt = nguon('congViec/PanelNhanTin.tsx');
    assert(/<BangGvMoi ds=\{nt\.gvLopMoi \?\? \[\]\} \/><BangEm/.test(nt), 'GV lớp mới trước bảng HV');
    assert(!/lichMock|đi theo HV|ở lại lớp cũ|Lịch đã xếp|Xếp lịch/.test(nt), 'không cột / chữ lịch');
    assert(/const LUOI_EM = 'grid-cols-2 sm:grid-cols-\[minmax\(0,2fr\)_minmax\(0,3fr\)\]'/.test(nt) && /const LUOI_GV = LUOI_EM;/.test(nt), 'bảng HV hai cột (cả 375), cột 2 ở ~40 % cùng mốc bảng GV lớp mới');
  });
}
