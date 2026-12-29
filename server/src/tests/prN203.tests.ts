/**
 * PHÉP KIỂM N203 (chủ SP 10/12): việc / Case mở quá hạn > 30 ngày TỰ ĐÓNG (`dongQuaHan30`) — chạy thử không ghi · ghi đóng thật + một chuông mỗi người ·
 * mở lại trả đúng dòng; việc học thuật của GV: CX không quản (N52), Head / Quản trị quản. Mỗi ca cuộn lại.
 */
export async function runPrN203Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string }) {
  const { check, assert, conn, P, TODAY } = t;
  const { dongQuaHan30, moLaiQuaHan30 } = await import('../worklist/dongQuaHan30.ts');
  const { quanViec, LOAI_HOC_THUAT, vaiQuanLyLam, doiPhuTrach, docViec, LY_DO_LEAD_TVV } = await import('../worklist/giaoViec.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { dongViecLuuTru, moLaiViecLuuTru } = await import('../students/dongLuuTru.ts');
  const { addDays } = await import('../util.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN203 — quá hạn > 30 ngày tự đóng · việc học thuật không cho CX');
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a)[0] as any;
  const QL = P.mbManager.userId;
  const han = addDays(TODAY, -40);
  /* Một Case mở + một Phối hợp SOS đang chờ + một Trao đổi với PH mở của em đang học (seed). N295 ③: Trao đổi với PH không tự đóng. */
  const dung = () => {
    const c = one(`SELECT sc.id FROM sos_cases sc JOIN students s ON s.id = sc.student_id AND s.status = 'active' WHERE sc.status != 'done' ORDER BY sc.id LIMIT 1`);
    const b = one(`SELECT b.id FROM viec_bao_ph b JOIN students s ON s.id = b.student_id AND s.status = 'active' WHERE b.trang_thai = 'mo' ORDER BY b.id LIMIT 1`);
    const h = one(`SELECT a.id FROM sos_coordination_actions a JOIN students s ON s.id = a.student_id AND s.status = 'active' WHERE a.status = 'pending' ORDER BY a.id LIMIT 1`);
    assert(c && b && h, 'seed có Case mở + Trao đổi với PH mở + Phối hợp SOS đang chờ');
    conn.prepare('UPDATE viec_bao_ph SET han = ?, han_chon = NULL WHERE id = ?').run(han, b.id);
    return { c: c.id as number, b: b.id as number, h: h.id as number, ds: [
      { kieu: 'cause', khoa: `viec:cause:${c.id}`, han, nguoi: QL },
      { kieu: 'bao_ph_yt', khoa: `viec:bao-ph:${b.id}`, han, nguoi: QL },
      { kieu: 'buoc_tiep', khoa: 'viec:buoc_tiep:1', han, nguoi: QL },   // tính khi đọc: không đóng
      { kieu: 'phoi_hop_sos', khoa: `viec:phoi_hop_viec:${h.id}`, han, nguoi: QL },
      { kieu: 'phoi_hop_sos', khoa: `viec:phoi_hop_viec:${h.id}`, han: addDays(TODAY, -10), nguoi: QL },   // trong 30 ngày: bỏ qua
    ] };
  };
  const doi = () => (one('SELECT total_changes() AS n').n as number);

  check('N203 · chạy thử: liệt kê đúng Case + Phối hợp SOS (không có Trao đổi với PH — N295 ③), KHÔNG ghi câu nào; việc tính khi đọc bỏ qua', () => thu(() => {
    const { c, h, ds } = dung();
    const truoc = doi();
    const kq = dongQuaHan30(ds, { homNay: TODAY, lyDo: 'qua_han_30', ghi: false });
    assert(doi() === truoc, 'chạy thử có ghi');
    assert(JSON.stringify(kq.caseIds) === JSON.stringify([c]) && JSON.stringify(kq.chup.phoiHop) === JSON.stringify([h]) && !kq.chup.baoPh.length && kq.auditId === null, JSON.stringify(kq));
  }));

  check('N203 · ghi: Case đóng (lý do "Quá hạn > 30 ngày — tự đóng"), Phối hợp SOS bỏ, Trao đổi với PH giữ, một nhật ký + một chuông; mở lại trả đúng dòng', () => thu(() => {
    const { c, b, h, ds } = dung();
    const ph = () => one('SELECT status, remove_reason_code AS r FROM sos_coordination_actions WHERE id = ?', h), bpTt = () => one('SELECT trang_thai AS tt FROM viec_bao_ph WHERE id = ?', b).tt;
    const kq = dongQuaHan30(ds, { homNay: TODAY, lyDo: 'qua_han_30', ghi: true, chuong: true });
    const sc = one('SELECT status, system_close_reason AS r FROM sos_cases WHERE id = ?', c);
    assert(sc.status === 'done' && sc.r === 'qua_han_30', `Case: ${JSON.stringify(sc)}`);
    assert(ph().status === 'removed' && ph().r === 'system_qua_han_30', `Phối hợp SOS: ${JSON.stringify(ph())}`);
    assert(bpTt() === 'mo', 'Trao đổi với PH tự đóng');
    assert(kq.auditId && kq.chuong === 1, `nhật ký / chuông: ${JSON.stringify({ a: kq.auditId, c: kq.chuong })}`);
    const tb = conn.prepare(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).all(QL, `qua-han-30:${TODAY}:${kq.auditId}:%`) as any[];
    assert(tb.length === 1 && tb[0].title.startsWith('2 việc'), `chuông: ${JSON.stringify(tb)}`);
    /* Lần hai: không còn gì để đóng. */
    assert(dongQuaHan30(ds, { homNay: TODAY, lyDo: 'qua_han_30', ghi: true, chuong: true }).auditId === null, 'đóng lại lần hai');
    const ml = moLaiQuaHan30(kq.auditId!, QL);
    assert(ml.moLai >= 2, `mở lại: ${ml.moLai}`);
    assert(one('SELECT status FROM sos_cases WHERE id = ?', c).status !== 'done', 'Case mở lại');
    assert(ph().status === 'pending', 'Phối hợp SOS mở lại');
    /* Hàm đêm chạy lại ngay (hạn vẫn cũ): đã mở lại thì 30 ngày sau mới đóng lại. */
    assert(dongQuaHan30(ds, { homNay: TODAY, lyDo: 'qua_han_30', ghi: true, chuong: true }).auditId === null, 'mở lại xong bị đóng lại ngay');
    assert(one('SELECT status FROM sos_cases WHERE id = ?', c).status !== 'done' && ph().status === 'pending' && bpTt() === 'mo', 'vẫn mở');
  }));

  check('N203 · ranh giới: quá hạn 29 / 30 ngày giữ, 31 ngày đóng', () => thu(() => {
    const { h } = dung();
    const lan = (n: number) => dongQuaHan30([{ kieu: 'phoi_hop_sos', khoa: `viec:phoi_hop_viec:${h}`, han: addDays(TODAY, -n), nguoi: QL }], { homNay: TODAY, lyDo: 'qua_han_30', ghi: false }).chup.phoiHop;
    assert(!lan(29).length && !lan(30).length && JSON.stringify(lan(31)) === JSON.stringify([h]), `29 / 30 / 31: ${[lan(29), lan(30), lan(31)].map((x) => x.length)}`);
  }));

  check('N203 · mở lại không đè việc người đã sửa sau khi đóng', () => thu(() => {
    const { h, ds } = dung();
    const kq = dongQuaHan30(ds, { homNay: TODAY, lyDo: 'don_qua_han', ghi: true });
    assert(kq.chuong === 0, 'kịch bản dọn: không chuông');
    conn.prepare(`UPDATE sos_coordination_actions SET remove_reason_code = 'other' WHERE id = ?`).run(h);   // người bỏ lại bằng tay
    moLaiQuaHan30(kq.auditId!, QL);
    assert(one('SELECT status FROM sos_coordination_actions WHERE id = ?', h).status === 'removed', 'dòng người đã sửa giữ nguyên');
  }));

  check('N295 ③ · nhật ký cũ (trước 20/12) còn báo PH máy đã đóng: mở lại vẫn trả đúng việc đó', () => thu(() => {
    const { b, ds } = dung();
    const kq = dongQuaHan30(ds, { homNay: TODAY, lyDo: 'qua_han_30', ghi: true });
    conn.prepare(`UPDATE audit_logs SET after_json = json_set(after_json, '$.baoPh', json_array(?)) WHERE id = ?`).run(b, kq.auditId);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_qua_han_30' WHERE id = ?`).run(b);
    moLaiQuaHan30(kq.auditId!, QL);
    assert(one('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', b).trang_thai === 'mo', 'báo PH của nhật ký cũ không mở lại');
  }));

  check('N203 ② · việc học thuật của GV: CX không quản; Head / Quản trị quản; việc phía TVV CX vẫn quản', () => {
    const g = (roleKey: string, branchId: number | null) => ({ roleKey, branchId, permissions: new Set<string>() });
    const cx = { userId: -1, roleKeys: ['cx'], grants: [g('cx', null)] } as any;
    const head = { userId: -2, roleKeys: ['manager'], grants: [g('manager', 1)] } as any;
    for (const loai of LOAI_HOC_THUAT) {
      assert(!quanViec(cx, { loai, branchId: 1 }), `CX quản ${loai}`);
      assert(quanViec(head, { loai, branchId: 1 }), `Head không quản ${loai}`);
    }
    assert(quanViec(cx, { loai: 'bao_ph', branchId: 1 }), 'CX quản Trao đổi với PH');
  });

  check('N203 (N141) · Lead TVV làm thay việc của TVV cùng chi nhánh = được; việc của Head / GV / TVV chi nhánh khác = 403 kèm lý do', () => thu(() => {
    /* Seed kiểm không có Lead TVV: gán vai cho một TVV chi nhánh có ít nhất hai TVV (cuộn lại cuối ca). */
    const lead = one(`SELECT ur.user_id AS id, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id IS NOT NULL
        AND (SELECT COUNT(DISTINCT x.user_id) FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE y.key = 'consultant' AND x.status = 'active' AND x.branch_id = ur.branch_id) >= 2 ORDER BY ur.user_id LIMIT 1`);
    assert(lead, 'seed có chi nhánh hai TVV');
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2020-01-01T00:00:00.000Z' FROM roles WHERE key = 'lead_consultant'`).run(lead.id, lead.cn);
    xoaNho();
    const tvvCung = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ? ORDER BY ur.user_id LIMIT 1`, lead.cn, lead.id);
    const tvvKhac = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id IS NOT NULL AND ur.branch_id != ?
        AND ur.user_id NOT IN (SELECT user_id FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE y.key = 'consultant' AND x.status = 'active' AND (x.branch_id = ? OR x.branch_id IS NULL)) ORDER BY ur.user_id LIMIT 1`, lead.cn, lead.cn);
    const head = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, lead.cn);
    assert(tvvCung && tvvKhac && head, `seed: TVV cùng / khác chi nhánh, Head (${JSON.stringify({ tvvCung, tvvKhac, head })})`);
    const L = loadPrincipal(lead.id);
    assert(vaiQuanLyLam(L, lead.cn, [tvvCung.id]), 'Lead làm thay TVV cùng chi nhánh');
    assert(!vaiQuanLyLam(L, lead.cn, [tvvKhac.id]) && !vaiQuanLyLam(L, lead.cn, [head.id]) && !vaiQuanLyLam(L, lead.cn, []), 'Lead không làm thay TVV chi nhánh khác / Head / không người giữ');
    const b = one(`SELECT b.id FROM viec_bao_ph b JOIN students s ON s.id = b.student_id AND s.status = 'active' WHERE b.trang_thai = 'mo' AND s.branch_id = ? ORDER BY b.id LIMIT 1`, lead.cn);
    assert(b, 'seed có Trao đổi PH mở ở chi nhánh Lead');
    const giu = (u: number) => conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(u, b.id);
    const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
    for (const u of [head.id]) {   // TVV chi nhánh khác không giữ được việc ở đây (việc về TVV của em) — đã kiểm ở hàm quyền trên
      giu(u); xoaNho();
      const e = loi(() => doiPhuTrach(L, 'bao_ph', b.id, { userId: lead.id, phuTrachCu: docViec('bao_ph', b.id).pt }));
      assert(e?.status === 403 && e.message === LY_DO_LEAD_TVV, `người giữ ${u}: ${e?.status} ${e?.message}`);
    }
    giu(tvvCung.id); xoaNho();
    const e1 = loi(() => doiPhuTrach(L, 'bao_ph', b.id, { userId: lead.id, phuTrachCu: tvvCung.id }));
    assert(e1 === null, `đổi người việc TVV cùng chi nhánh: ${e1?.status} ${e1?.message}`);
  }));

  check('N203 (C) · em vào Lưu trữ: việc tay chỉ gắn em → Dừng hẳn, việc con đóng theo, việc còn HV khác chỉ bỏ HV này (N539 ①); Hoàn tác trả đủ; việc của tuyến Tạm dừng không đụng', () => thu(() => {
    const [a, b] = conn.prepare(`SELECT id FROM students WHERE status = 'active' ORDER BY id LIMIT 2`).all().map((r: any) => r.id as number);
    const luc = new Date().toISOString();
    const tao = (ten: string, them = '', ...ems: number[]) => {
      const id = Number(conn.prepare(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, progress, created_by, created_at${them ? ', ' + them.split('=')[0] : ''}) VALUES (?, ?, 'branch_ops', 1, ?, 'doing', ?, ?${them ? ', ?' : ''})`)
        .run(`N203-${ten}-${Math.random().toString(36).slice(2, 8)}`, ten, QL, QL, luc, ...(them ? [them.split('=')[1]] : [])).lastInsertRowid);
      for (const e of ems) conn.prepare('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?, ?, ?)').run(id, e, luc);
      return id;
    };
    const tay = tao('tay', '', a), chung = tao('chung', '', a, b), tuyen = tao('tuyen', 'tuyen_loai=tam_dung', a);
    const con = tao('con', `parent_task_id=${tay}`, a);
    const tien = (id: number) => one('SELECT progress, stop_reason FROM tasks WHERE id = ?', id);
    const d = dongViecLuuTru(QL, a, TODAY, 'luu_tru');
    assert(tien(tay).progress === 'stopped' && tien(tay).stop_reason === 'Học viên vào Lưu trữ', `việc tay: ${JSON.stringify(tien(tay))}`);
    const hv = () => (conn.prepare('SELECT student_id AS s FROM task_students WHERE task_id = ? ORDER BY 1').all(chung) as any[]).map((r) => r.s).join();
    assert(tien(con).progress === 'stopped' && hv() === String(b), `việc con, việc hai HV: ${JSON.stringify(tien(con))} ${hv()}`);
    assert([chung, tuyen].every((id) => tien(id).progress === 'doing'), `không đụng: ${JSON.stringify([chung, tuyen].map(tien))}`);
    moLaiViecLuuTru(QL, a, d);
    assert([tay, con].every((id) => tien(id).progress === 'doing' && tien(id).stop_reason === null) && hv() === [a, b].sort((x, y) => x - y).join(), `Hoàn tác: ${JSON.stringify([tay, con].map(tien))} ${hv()}`);
  }));
}
