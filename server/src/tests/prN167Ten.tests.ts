/**
 * PHÉP KIỂM N167 tên ghi đè (PTA 08/12, ban-giao-tuyen-viec 7.6): bảng `viec_ten` — người trong khung quyền tuyến đặt lại tên việc;
 * tên hiện ở panel, /my-work (`ganKhan`), tuyến, Đang theo dõi; so-và-đổi (409), Hoàn tác = gửi lại tên cũ, về tên máy = xoá dòng; dọn theo id cũ.
 * Mọi ca chạy trong giao dịch cuộn lại.
 */
export async function runPrN167TenTests(t: any) {
  const { check, assert, conn, P } = t;
  const gv: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const mig: any = await import('../migrate/prTenGhiDe.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN167 · tên ghi đè (viec_ten)');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const nguoi = (uid: number) => { xoaNho(); return loadPrincipal(uid); };
  const khoi = (uid: number, loai: string, id: number) => { xoaNho(); return gv.xemGiaoViec(nguoi(uid), loai, id); };
  const soThamChieu = () => get(`SELECT so FROM moc_he_thong WHERE khoa = 'tham-chieu'`).so as number;
  /** Trao đổi với PH đang mở, em có TVV, không thuộc lượt SOS — TVV là người phụ trách theo luật. */
  const viecTvv = () => {
    const r = get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL
      AND s.consultant_user_id IS NOT NULL AND v.phoi_hop_id IS NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần Trao đổi với PH đang mở, em có TVV');
    const g = gv.xemGiaoViec(P.admin, 'bao_ph', r.id);
    return { id: r.id as number, tvv: g.phuTrach[0].id as number, g };
  };
  const gvThuong = (cn: number, tru: number[]) => all(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users us ON us.id = ur.user_id
      WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND us.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM user_roles u2 JOIN roles r2 ON r2.id = u2.role_id WHERE u2.user_id = ur.user_id AND u2.status = 'active' AND r2.key != 'teacher')
      ORDER BY ur.user_id`, cn).map((r) => r.u as number).filter((u) => !tru.includes(u));

  check('TEN-1 · migrate chạy lặp không đổi; thiếu bảng thì tạo bảng + 3 trigger; ghi viec_ten tăng phiên bản tham-chieu', () => thu(() => {
    const a: string[] = []; mig.migratePrTenGhiDe(conn, a);
    assert(a.length === 0, `DB seed đã có, migrate không làm gì: ${a.join(' · ')}`);
    conn.exec('DROP TABLE viec_ten');   // trigger đi theo bảng
    mig.migratePrTenGhiDe(conn, a);
    assert(a.length === 1 && /viec_ten/.test(a[0]), `tạo lại: ${a.join(' · ')}`);
    assert(all(`SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'tg_tc_viec_ten_%'`).length === 3, '3 trigger');
    const s0 = soThamChieu();
    conn.prepare(`INSERT INTO viec_ten (loai, ref_id, ten, sua_luc) VALUES ('bao_ph', 1, 'x', '2026-12-08')`).run();
    conn.prepare(`UPDATE viec_ten SET ten = 'y' WHERE loai = 'bao_ph' AND ref_id = 1`).run();
    conn.prepare(`DELETE FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = 1`).run();
    assert(soThamChieu() === s0 + 3, `phiên bản: ${s0} → ${soThamChieu()}`);
  }));

  check('TEN-2 · người phụ trách (TVV) đổi tên: panel giữ " · HV", tenMay / tenRieng, lịch sử + nhật ký; /my-work, tuyến, Đang theo dõi cùng tên', () => thu(() => {
    const { id, tvv, g } = viecTvv();
    const hv = gv.docViec('bao_ph', id).tenEm as string;
    const k0 = khoi(tvv, 'bao_ph', id);
    assert(k0.coTheSuaTen && k0.tenRieng === null && k0.tenMay && !k0.tenMay.endsWith(` · ${hv}`), `trước: ${JSON.stringify([k0.coTheSuaTen, k0.tenRieng, k0.tenMay])}`);
    const k = gv.suaTen(nguoi(tvv), 'bao_ph', id, { ten: '  Gọi mẹ em về lịch học  ', tenCu: null });
    assert(k.tieuDe === `Gọi mẹ em về lịch học · ${hv}` && k.tenRieng === 'Gọi mẹ em về lịch học' && k.tenMay === k0.tenMay, `sau: ${JSON.stringify([k.tieuDe, k.tenRieng, k.tenMay])}`);
    const ls = k.lichSu.find((l: any) => l.truong === 'ten');
    assert(ls && ls.cu === null && ls.moi === 'Gọi mẹ em về lịch học' && ls.cuTen === null && ls.moiTen === null, `lịch sử: ${JSON.stringify(ls)}`);
    assert(get(`SELECT 1 AS c FROM audit_logs WHERE action = 'giao_viec.ten' AND entity_id = ?`, id), 'nhật ký giao_viec.ten');
    /* /my-work: dòng cùng khoá (`bao-ph:id`) đổi tiêu đề, giữ đuôi HV nếu tên máy có. */
    xoaNho();
    const dong = [{ key: `bao-ph:${id}`, tieuDe: `Trao đổi với PH · Vi phạm · ${hv}`, studentName: hv }, { key: `bao-ph:${id}`, tieuDe: 'Trao đổi với PH', studentName: hv }];
    gv.ganKhan(dong);
    assert(dong[0].tieuDe === `Gọi mẹ em về lịch học · ${hv}` && dong[1].tieuDe === 'Gọi mẹ em về lịch học', `/my-work: ${dong.map((d) => d.tieuDe).join(' | ')}`);
    /* Tuyến: bước của việc mang tên mới. */
    xoaNho();
    const tu = tuyen.tuyenCuaViec(P.admin, 'bao_ph', id);
    if (tu) assert(tu.buoc.some((b: any) => b.viec?.loai === 'bao_ph' && b.viec.id === id && b.ten === 'Gọi mẹ em về lịch học'), `tuyến: ${tu.buoc.map((b: any) => b.ten).join(' | ')}`);
    /* Đang theo dõi: người theo dõi tay thấy tên mới. */
    const [td] = gvThuong(g.branchId, [tvv, ...g.theoDoi.map((x: any) => x.id)]);
    if (td) {
      conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', NULL, '2026-12-08T00:00:00Z')`).run(id, td);
      xoaNho();
      const d = gv.viecTheoDoi(nguoi(td)).nhom.flatMap((n: any) => n.mo).find((x: any) => x.loai === 'bao_ph' && x.refId === id);
      assert(d?.tieuDe === `Gọi mẹ em về lịch học · ${hv}`, `Đang theo dõi: ${d?.tieuDe}`);
    }
  }));

  check('TEN-3 · so-và-đổi: tenCu lệch 409; Hoàn tác = gửi lại tên cũ; rỗng / đúng tên máy = về tên máy (xoá dòng); thiếu trường / nhiều dòng / quá dài 400', () => thu(() => {
    const { id, tvv } = viecTvv();
    const p = nguoi(tvv);
    gv.suaTen(p, 'bao_ph', id, { ten: 'Tên A', tenCu: null });
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { ten: 'Tên B', tenCu: null })) === 409, 'tenCu lệch (đang có Tên A): 409');
    gv.suaTen(p, 'bao_ph', id, { ten: 'Tên B', tenCu: 'Tên A' });
    gv.suaTen(p, 'bao_ph', id, { ten: 'Tên A', tenCu: 'Tên B' });   // Hoàn tác
    assert(get(`SELECT ten FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id)?.ten === 'Tên A', 'Hoàn tác về Tên A');
    const may = khoi(tvv, 'bao_ph', id).tenMay;
    gv.suaTen(p, 'bao_ph', id, { ten: may, tenCu: 'Tên A' });
    assert(!get(`SELECT 1 AS c FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'gõ đúng tên máy = xoá dòng');
    gv.suaTen(p, 'bao_ph', id, { ten: 'Tên C', tenCu: null });
    const k = gv.suaTen(p, 'bao_ph', id, { ten: '', tenCu: 'Tên C' });
    assert(k.tenRieng === null && !get(`SELECT 1 AS c FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'rỗng = về tên máy');
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { ten: 'x' })) === 400, 'thiếu tenCu: 400');
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { tenCu: null })) === 400, 'thiếu ten: 400');
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { ten: 'a\nb', tenCu: null })) === 400, 'nhiều dòng: 400');
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { ten: 'x'.repeat(201), tenCu: null })) === 400, 'quá 200 ký tự: 400');
    assert(ma(() => gv.suaTen(p, 'bao_ph', id, { ten: 7, tenCu: null })) === 400, 'không phải chữ: 400');
  }));

  check('TEN-4 · quyền = khung quyền tuyến: QL sửa được; GV ngoài việc 403 (không thấy nút)', () => thu(() => {
    const { id, tvv, g } = viecTvv();
    const [ngoai] = gvThuong(g.branchId, [tvv, ...g.theoDoi.map((x: any) => x.id)]);
    assert(ngoai, `seed: cần GV thường ở chi nhánh ${g.branchId}`);
    assert(ma(() => gv.suaTen(nguoi(ngoai), 'bao_ph', id, { ten: 'Lén đổi', tenCu: null })) === 403, 'GV ngoài: 403');
    assert(!get(`SELECT 1 AS c FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'không ghi gì');
    /* rà #2792 P2: GĐCN của chi nhánh (quyền tuyến) không đọc được em → 403 TRƯỚC khi ghi. */
    if (ma(() => khoi(ngoai, 'bao_ph', id)) === 403) {
      const gd = nguoi(ngoai); gd.grants.push({ id: -1, roleKey: 'branch_director', roleName: 'GĐCN', branchId: g.branchId, branchName: null, permissions: new Set() });
      assert(ma(() => gv.suaTen(gd, 'bao_ph', id, { ten: 'GĐCN đổi', tenCu: null })) === 403, 'GĐCN không đọc được em: 403');
      assert(!get(`SELECT 1 AS c FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'GĐCN: không ghi gì');
    }
    assert(gv.suaTen(P.admin, 'bao_ph', id, { ten: 'QT đặt', tenCu: null }).tenRieng === 'QT đặt', 'Quản trị sửa được');
  }));

  check('TEN-5 · dọn theo id cũ (donViec): id dùng lại không thừa hưởng tên', () => thu(() => {
    const { id } = viecTvv();
    gv.suaTen(P.admin, 'bao_ph', id, { ten: 'Sẽ bị dọn', tenCu: null });
    gv.donViec('bao_ph', [id]);
    assert(!get(`SELECT 1 AS c FROM viec_ten WHERE loai = 'bao_ph' AND ref_id = ?`, id), 'donViec xoá viec_ten');
    xoaNho();
    assert(gv.xemGiaoViec(P.admin, 'bao_ph', id).tenRieng === null, 'panel về tên máy');
  }));
}
