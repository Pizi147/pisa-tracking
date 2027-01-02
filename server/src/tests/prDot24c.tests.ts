/**
 * PHÉP KIỂM ĐỢT 24c (N401 ① ⑧ ⑩ ⑪ — docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md).
 *  · D24c-1…: HV từ lớp thường lên FT → GVCN lớp thường cũ chỉ xem lần xử lý vi phạm; GVCN mới, Head vẫn sửa.
 *  · D24c-8…: việc BPXL nhận thông tin một tên ở Công việc, hộp báo giao việc, chuông; tin cũ vẫn đọc được.
 */
export async function runPrDot24cTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { xemGiaoViec } = await import('../worklist/giaoViec.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const { khoiPhucDuoc, measureOwner } = await import('../yThuc/access.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const p = (u: number) => { xoaNho(); return loadPrincipal(u); };
  /** Mã lỗi của lệnh (200 = chạy được). */
  const ma = (fn: () => unknown): number => { xoaNho(); try { fn(); return 200; } catch (e: any) { if (!e?.status) throw e; return e.status; } };
  const NOW = new Date().toISOString();

  /* ------------------------------------------------------------------ ① GVCN lớp thường cũ chỉ xem */
  console.log('\nĐỢT 24c — ① GVCN lớp thường cũ chỉ xem lần xử lý');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB).map((r) => r.user_id as number);
  const HEAD = headCua(MB)!;
  const DAU = week.mondayOf(addDays(TODAY, -70)), T = addDays(TODAY, -5), VP = addDays(TODAY, -12);
  const lop = (code: string, ft: boolean, gv: number) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: ft ? 'FT' : 'BE', isFastTrack: ft, ...(ft ? { route: 'LT1' } : { programmeCode: 'BE' }), startDate: DAU, startPeriodId: week.ensurePeriod(DAU).id }).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,?,'active',?)`, gv, id, DAU, NOW);
    return id;
  };
  let so = 0;
  /** HV có một lần xử lý đã xong ở lớp X (GVCN A lập); `y` = lớp đã chuyển sang (null: còn ở X). */
  const dung = (x: number, y: number | null, status = 'done') => {
    const ten = `Thử D24C ${++so}`;
    const hv = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,'active',?)`, `PISA-D24C-${so}`, ten, util.normalizeName(ten), MB, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?,?,?,?,?,?)`, hv, x, y ? 'transferred' : 'active', DAU, y ? T : null, NOW);
    if (y) chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, hv, y, T, NOW);
    const vp = [1, 2].map(() => them(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, phan_hoi_ngay, han_xu_ly, created_at)
      VALUES (?,?,'homework',?,?,?,'',1,?,?,?)`, hv, x, VP, VP, A, VP, addDays(VP, 5), NOW));
    const lan = them(`INSERT INTO discipline_measures (student_id, class_id, kind, status, performed_on, performed_by, created_at, created_by) VALUES (?,?,'report_1',?,?,?,?,?)`, hv, x, status, VP, A, NOW, A);
    for (const v of vp) chay('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)', lan, v, A, NOW);
    const le = them(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at) VALUES (?,?,'homework',?,?,?,'',?)`, hv, x, VP, VP, A, NOW);
    return { hv, vp, lan, le };
  };
  const BANG = ['discipline_measures', 'measure_violations', 'violations', 'yeu_cau_duyet', 'viec_bao_ph', 'viec_xu_ly', 'viec_mo_ta', 'notifications', 'audit_logs', 'ghi_de_lan'].filter((b) => get(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`, b));
  const chup = () => JSON.stringify(BANG.map((b) => all(`SELECT * FROM ${b}`)));
  type Lan = ReturnType<typeof dung>;
  /** Mọi lệnh ghi lên lần đã xong. */
  const lenh: [string, (q: any, d: Lan) => unknown][] = [
    ['Bỏ vi phạm', (q, d) => xl.suaViPhamXuLy(q, d.lan, { bo: [d.vp[0]] })],
    ['Thêm vi phạm', (q, d) => xl.suaViPhamXuLy(q, d.lan, { them: [d.le] })],
    ['Sửa ngày / người', (q, d) => xl.suaXuLy(q, d.lan, { performedOn: addDays(VP, 1) })],
    ['Sửa mô tả', (q, d) => xl.suaMoTaLan(q, d.lan, { moTa: 'Mô tả thử của phép kiểm' })],
    ['Thêm / gỡ tệp', (q, d) => measureOwner(d.lan).requireEdit(q)],
    ['Bỏ tệp gộp', (q, d) => xl.suaTepBo(q, d.lan, { tepBo: [] })],
    ['Thu hồi', (q, d) => xl.thuHoiXuLy(q, d.lan, { lyDo: 'Ghi nhầm người' })],
  ];
  /** Từng lệnh trên bản riêng (mỗi lệnh lui lại). */
  const tung = (u: number, d: Lan) => lenh.map(([ten, fn]) => {
    const q = p(u);
    conn.exec('SAVEPOINT d24c');
    try { const truoc = chup(), kq = ma(() => fn(q, d)); return [ten, kq, kq === 200 || chup() === truoc] as const; } finally { conn.exec('ROLLBACK TO d24c'); conn.exec('RELEASE d24c'); }
  });
  const chiXem = (u: number, d: Lan, ai: string) => {
    for (const [ten, kq, yen] of tung(u, d)) assert(kq === 403 && yen, `${ai} · ${ten}: ${kq}${yen ? '' : ', có ghi'} (cần 403, không ghi gì)`);
    const v = xl.xemXuLy(p(u), d.lan);
    assert(!v.coTheSua && !v.coTheThuHoi && !v.canManage && !v.coTheKhoiPhuc && v.viPham.length === 2, `${ai} mở được lần, không nút ghi: ${JSON.stringify([v.coTheSua, v.coTheThuHoi, v.canManage, v.coTheKhoiPhuc])}`);
  };
  const suaDuoc = (u: number, d: Lan, ai: string) => {
    for (const [ten, kq] of tung(u, d)) assert(kq === 200, `${ai} · ${ten}: ${kq} (cần được)`);
    const v = xl.xemXuLy(p(u), d.lan);
    assert(v.coTheSua && v.coTheThuHoi && v.canManage, `${ai}: đủ nút sửa`);
  };

  check('D24c-1a · HV từ lớp thường lên FT: GVCN lớp cũ chỉ xem lần xử lý (mọi lệnh ghi 403, không ghi gì); GVCN mới, Head sửa được', thu(() => {
    const d = dung(lop('MB D24C-T', false, A), lop('MB D24C-F', true, B));
    chiXem(A, d, 'GVCN lớp cũ');
    suaDuoc(B, d, 'GVCN mới');
    suaDuoc(HEAD, d, 'Head');
    chay(`DELETE FROM violations WHERE id = ?`, d.le);   // còn vi phạm lẻ thì việc Xử lý đang mở, panel không nói về lần cũ
    const k = xemGiaoViec(p(A), 'xu_ly', d.hv);
    assert(k.lanMoTa === d.lan && !k.coTheSuaMoTa, `panel việc đã xong: Mô tả của lần chỉ đọc với GVCN cũ: ${k.lanMoTa} ${k.coTheSuaMoTa}`);
    assert(xemGiaoViec(p(B), 'xu_ly', d.hv).coTheSuaMoTa, 'GVCN mới sửa được Mô tả');
  }));

  check('D24c-1b · Lần đã thu hồi: GVCN lớp cũ không Khôi phục được (cả danh sách Lịch sử); GVCN mới được', thu(() => {
    const d = dung(lop('MB D24C-T', false, A), lop('MB D24C-F', true, B));
    xl.thuHoiXuLy(p(B), d.lan, { lyDo: 'Ghi nhầm người' });
    const v = xl.xemXuLy(p(A), d.lan);
    assert(!v.coTheKhoiPhuc && ma(() => xl.khoiPhucThuHoi(p(A), d.lan)) === 403 && get('SELECT status FROM discipline_measures WHERE id = ?', d.lan).status === 'thu_hoi', 'GVCN cũ: không nút, máy chủ 403');
    const lo = [{ id: d.lan, student_id: d.hv, created_by: A, giuXl: null, lop: get('SELECT class_id FROM violations WHERE id = ?', d.vp[0]).class_id, han: addDays(VP, 5) }];
    assert(!khoiPhucDuoc(p(A), lo).size && khoiPhucDuoc(p(B), lo).has(d.lan), 'cờ ở Lịch sử cùng luật');
    assert(ma(() => xl.khoiPhucThuHoi(p(B), d.lan)) === 200, 'GVCN mới khôi phục được');
  }));

  check('D24c-1c · Ngoài ca lớp thường → FT giữ như cũ: HV chưa lên FT, FT → FT, thường → thường, lên FT rồi quay lại lớp thường đó', thu(() => {
    const X = lop('MB D24C-T', false, A), X2 = lop('MB D24C-T2', false, B), F = lop('MB D24C-F', true, B), G = lop('MB D24C-G', true, A);
    suaDuoc(A, dung(X, null), 'HV còn ở lớp thường · GVCN');
    suaDuoc(A, dung(X, X2), 'thường → thường · GVCN cũ');
    suaDuoc(A, dung(G, F), 'FT → FT · GVCN cũ');
    const d = dung(X, F);
    chiXem(A, d, 'đang ở FT');
    chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`, TODAY, d.hv, F);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, d.hv, X, TODAY, NOW);
    suaDuoc(A, d, 'quay lại lớp thường · GVCN');
  }));

  check('D24c-1d · Không khoá việc đang mở: lần chờ Đã thực hiện giao tay, yêu cầu trả lại giao tay cho GVCN cũ, người được giao khác', thu(() => {
    const X = lop('MB D24C-T', false, A), F = lop('MB D24C-F', true, B);
    const d = dung(X, F, 'da_duyet');
    chay('UPDATE discipline_measures SET phu_trach_id = ? WHERE id = ?', A, d.lan);
    assert(ma(() => measureOwner(d.lan).requireEdit(p(A))) === 200, 'được giao "Đã thực hiện": kèm bằng chứng được');
    const e = dung(X, F);
    chay(`INSERT INTO vi_pham_tra_lai (student_id, measure_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, phu_trach_id) VALUES (?,?,'Thiếu bằng chứng',?,?,?,?,?)`, e.hv, e.lan, HEAD, NOW, TODAY, B, A);
    assert(ma(() => measureOwner(e.lan).requireEdit(p(A))) === 200, 'được giao tay "Lần xử lý bị trả lại": sửa được');
    chay(`UPDATE vi_pham_tra_lai SET trang_thai = 'xong' WHERE measure_id = ?`, e.lan);
    assert(ma(() => measureOwner(e.lan).requireEdit(p(A))) === 403, 'việc trả lại xong → lại chỉ xem');
    const g = dung(X, F);
    chay('UPDATE discipline_measures SET created_by = ? WHERE id = ?', C, g.lan);
    chay(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, phu_trach_id, giao_boi, tao_luc) VALUES (?,?,'xong',?,?,?)`, g.hv, g.hv, C, B, NOW);
    assert(ma(() => measureOwner(g.lan).requireEdit(p(C))) === 200, 'người được giao không phải GVCN cũ: như cũ');
  }));

  check('D24c-1e · GVCN cũ vẫn Hoàn tác lần chính mình vừa thu hồi, vừa lưu (HV chuyển lớp ngay sau đó)', thu(() => {
    const X = lop('MB D24C-T', false, A), F = lop('MB D24C-F', true, B);
    const len = (hv: number) => { chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`, TODAY, hv); chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active',?,?)`, hv, F, TODAY, NOW); };
    const d = dung(X, null);
    xl.thuHoiXuLy(p(A), d.lan, { lyDo: 'Ghi nhầm người' });
    len(d.hv);
    assert(ma(() => xl.hoanTacThuHoi(p(A), d.lan)) === 200, 'Hoàn tác thu hồi');
    const e = dung(X, null);
    len(e.hv);
    assert(ma(() => xl.hoanTacXuLy(p(A), e.lan)) === 200, 'Hoàn tác Xác nhận xử lý');
  }));

  /* ------------------------------------------------------------------ ⑧ một tên cho một việc */
  console.log('\nĐỢT 24c — ⑧ việc BPXL một tên');
  const dm: any = await import('../../../shared/domain/index.ts');
  const pcg: any = await import('../classes/phanCongGv.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const TEN = { doi_gv: 'Nhận thông tin · Đổi GV', chuyen_lop: 'Nhận thông tin · Chuyển lớp' };
  const { boDongLuot }: any = await import('../classes/tinLuotChuyen.ts');
  /** Dòng chuông của một tin: phần đầu + phần việc. */
  const dong = (n: any) => { const c = dm.cauDong(dm.dongTinChuong([{ id: 1, read_at: null, danh_dau: 0, created_at: NOW, body: null, ...n }])[0], TODAY, '09:00'); return `${c.dau.map((x: any) => x.chu).join('')} | ${c.duoi.map((x: any) => x.chu).join(' · ')}`; };

  check('D24c-8a · Đổi GV: hộp Lưu phân công, chuông "Việc mới", tên việc trong chuông giao tay = tên ở Công việc', thu(() => {
    const MOI = `CASE WHEN phu_trach_id IS NULL THEN nguoi_luat ELSE phu_trach_id END`;
    const l = get(`SELECT c.id FROM classes c JOIN teacher_assignments a ON a.class_id = c.id AND a.status = 'active' AND a.skill = 'reading' WHERE c.branch_id = ? AND c.status != 'finished' AND c.is_fast_track = 1 ORDER BY c.id LIMIT 1`, MB).id as number;
    const ds = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l), cu = ds.find((r) => r.skill === 'reading')!.user_id, moi = [A, B, C].find((u) => u !== cu)!;
    const slots = ds.map((r) => ({ userId: r.skill === 'reading' && !r.is_core ? moi : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const xem = pcg.xemTruocLuu(P.mbManager, { lop: [{ classId: l, slots }] }).lop[0]; xoaNho();
    const hop = dm.viecLuuPc(xem.cap.map((c: any) => ({ ...c, bpxl: xem.bpxl, head: xem.head, giao: true })), TODAY, TODAY, String);
    assert(hop.map((x: any) => x.viec).join('|') === `Bàn giao|${TEN.doi_gv}`, `hộp: ${JSON.stringify(hop)}`);
    const m = get('SELECT COALESCE(MAX(id), 0) n FROM viec_nhan_tin').n, r = pcg.luuPhanCong(P.mbManager, { lop: [{ classId: l, slots }] }); xoaNho();
    const v = get(`SELECT id, ${MOI} AS u FROM viec_nhan_tin WHERE id > ?`, m), ma = get('SELECT code FROM classes WHERE id = ?', l).code;
    const n = get(`SELECT * FROM notifications WHERE dedup_key = ? AND user_id = ?`, `doi-gv:${r.lo}`, v.u);
    assert(n.title === `Việc mới · ${TEN.doi_gv} · ${ma}` && !n.body, `chuông: ${JSON.stringify(n)}`);
    assert(dong(n) === `Việc mới Nhận thông tin | ${ma} · Đổi GV`, `câu: ${dong(n)}`);
    assert(xemGiaoViec(P.admin, 'nhan_tin', v.id).tieuDe === `${TEN.doi_gv} · ${ma}`, xemGiaoViec(P.admin, 'nhan_tin', v.id).tieuDe); xoaNho();
    const it = myWork(p(v.u)).items.find((x: any) => x.key === `nhan_tin:${v.id}`);
    assert(it && dm.chuTenViec(dm.tenViecDu(it)) === TEN.doi_gv && it.tieuDe === `${TEN.doi_gv} · ${ma}`, `Công việc: ${JSON.stringify([it?.contextLabel, it?.tieuDe])}`);
  }));

  check('D24c-8b · Chuyển lớp: hộp trang Cuối khoá, việc và tên dùng chung = tên ở danh sách Công việc (N493)', thu(() => {
    assert(JSON.stringify(dm.TEN_VIEC_NHAN_TIN) === JSON.stringify({ chuyen_lop: TEN.chuyen_lop, doi_gv: TEN.doi_gv }), JSON.stringify(dm.TEN_VIEC_NHAN_TIN));
    const l = lop('MB D24C-N', true, A);
    const id = them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, nguoi_luat, han, trang_thai, tao_luc) VALUES ('chuyen_lop',?,?,?,?,'mo',?)`, l, MB, HEAD, addDays(TODAY, 5), NOW); xoaNho();
    assert(xemGiaoViec(P.admin, 'nhan_tin', id).tieuDe === `${TEN.chuyen_lop} · MB D24C-N`, xemGiaoViec(P.admin, 'nhan_tin', id).tieuDe);
  }));

  check('D24c-8c · Tin cũ "Nhận thông tin…" đã gửi vẫn đọc được, không viết lại; tin mới cùng loại ra cùng kiểu câu', () => {
    const viec = { nhom: 'viec', loai: 'viec_moi', cua_ban: 1, kind: 'giao_viec', student_id: null, ten_hv: null, lop: null };
    const HV = { student_id: 1, ten_hv: 'Thử D24C' };
    assert(dong({ ...viec, title: 'Việc mới · Nhận thông tin · MB FT 01', body: 'Đổi GV' }) === 'Việc mới Nhận thông tin | MB FT 01 · Đổi GV', dong({ ...viec, title: 'Việc mới · Nhận thông tin · MB FT 01', body: 'Đổi GV' }));
    assert(dong({ ...viec, title: `Việc mới · ${TEN.doi_gv} · MB FT 01` }) === 'Việc mới Nhận thông tin | MB FT 01 · Đổi GV', dong({ ...viec, title: `Việc mới · ${TEN.doi_gv} · MB FT 01` }));
    assert(dong({ ...viec, ...HV, title: 'Việc mới · Nhận thông tin · Thử D24C' }) === 'Việc mới Nhận thông tin của Thử D24C | ', 'cũ, một HV');
    assert(dong({ ...viec, ...HV, title: 'Việc mới · Chuyển lớp · Thử D24C' }) === 'Việc mới Chuyển lớp của Thử D24C | ', 'mới, một HV');
    for (const ten of ['Nhận thông tin', 'Chuyển lớp', TEN.chuyen_lop]) {
      const n = { ...viec, loai: 'chuyen_luot', kind: 'cl_luot' }, d = (sid: number) => ({ sid, hv: `HV ${sid}`, luc: NOW, tin: { [`cl-nt:1:${sid}`]: 'vào MB FT 01' } });
      assert(dong({ ...n, title: `${ten} · 2 HV`, body: JSON.stringify({ ds: [d(1), d(2)] }) }).startsWith(`Việc mới ${ten.split(' · ')[0]} của HV 1, HV 2 | `), dong({ ...n, title: `${ten} · 2 HV`, body: JSON.stringify({ ds: [d(1), d(2)] }) }));
      assert(dong({ ...n, title: `${ten} · HV 1`, body: JSON.stringify({ ds: [d(1)] }) }) === `Việc mới ${ten.split(' · ')[0]} của HV 1 | ${[ten.split(' · ')[1], 'vào MB FT 01'].filter(Boolean).join(' · ')}`.replace('| vào', '| Vào'), `${ten}, lượt một HV`);
    }
  });

  check('D24c-8d · Tin lượt cũ (thân ghi "Nhận thông tin · …") bớt HV sau khi đổi tên: đếm lại đúng, không lặp tên việc', thu(() => {
    const d = (sid: number) => ({ sid, hv: `HV ${sid}`, luc: NOW, tin: { [`cl-bg:1:${sid}`]: 'Bàn giao · MB FT 01', [`cl-nt:1:${sid}`]: 'Nhận thông tin · vào MB FT 02' } });
    const id = them(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at, loai, cua_ban) VALUES (?, 'cl_luot', 'Chuyển lớp · 2 HV', ?, 'cl-luot:1:d24c-luot', ?, 'chuyen_luot', 1)`, HEAD, JSON.stringify({ ds: [d(1), d(2)] }), NOW);
    boDongLuot({ khoa: ['cl-bg:1:1', 'cl-nt:1:1'] });
    const n = get('SELECT title, body FROM notifications WHERE id = ?', id);
    assert(n.title === 'Chuyển lớp · HV 2' && Object.values(JSON.parse(n.body).ds[0].tin).join('|') === `Bàn giao · Chuyển lớp · MB FT 01|${TEN.chuyen_lop} · vào MB FT 02`, JSON.stringify(n));
    boDongLuot({ khoa: ['cl-bg:1:2'] });
    const n2 = get('SELECT title, body FROM notifications WHERE id = ?', id);
    assert(n2.title === `${TEN.chuyen_lop} · HV 2` && Object.values(JSON.parse(n2.body).ds[0].tin).join('|') === 'vào MB FT 02', JSON.stringify(n2));
  }));

  /* ------------------------------------------------------------------ ⑩ tin cảm xúc kèm chữ bình luận */
  console.log('\nĐỢT 24c — ⑩ tin cảm xúc kèm chữ bình luận');
  const bl: any = await import('../worklist/binhLuan.ts');
  const tb: any = await import('../platform/thongBao.ts');
  /** Bình luận của A ở một việc A phụ trách, B thả "thích" → { b, tin() = dòng chuông của A }. */
  const cxMoi = (chu: string) => {
    const id = them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, nguoi_luat, han, trang_thai, tao_luc) VALUES ('chuyen_lop',?,?,?,?,'mo',?)`, lop('MB D24C-X', true, A), MB, A, addDays(TODAY, 5), NOW); xoaNho();
    const b = them(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('nhan_tin', ?, ?, ?, ?)`, id, A, chu, NOW);
    bl.datCamXuc(P.admin, b, 'thich', true);
    const tim = (ds: any[]) => { const n = ds.find((x) => x.dedup_key === `bl:cx:${b}:${P.admin.userId}`); return n && dm.cauDong(dm.dongTinChuong([n])[0], TODAY, '09:00'); };
    return { b, tin: () => { xoaNho(); return tim(tb.thongBaoCua(A)); } };
  };

  check('D24c-10a · Tin cảm xúc có chữ đầu bình luận: một dòng, bỏ ký hiệu, cắt khoảng 40 chữ cái', thu(() => {
    const dai = cxMoi('**PH nghe máy** sau 20:00\n- gọi số thứ hai nếu không được, nhắn tin trước khi gọi').tin();
    assert(dai && dai.dau.map((x: any) => x.chu).join('') === `${dm.tenGon(P.admin.fullName)} thả ❤️ vào bình luận của bạn`, JSON.stringify(dai));
    assert(dai.loiNhan === 'PH nghe máy sau 20:00 · gọi số thứ hai n…', `dài: ${dai.loiNhan}`);
  }));
  check('D24c-10b · Bình luận ngắn giữ nguyên; chỉ có tệp đính kèm thì câu như cũ', thu(() => {
    assert(cxMoi('Đã gọi PH').tin().loiNhan === 'Đã gọi PH', 'ngắn');
    conn.prepare("UPDATE classes SET code = 'MB D24C-X0' WHERE code = 'MB D24C-X'").run();
    assert(cxMoi('').tin().loiNhan === null, 'chỉ có tệp');
  }));
  check('D24c-10c · Sửa bình luận: tin hiện chữ mới, không lộ chữ cũ (kể cả tin gửi trước bản này), không sáng lại; xoá: mất tin; Hoàn tác: chữ hiện nay', thu(() => {
    const { b, tin } = cxMoi('Chữ cũ cần giấu'), luu = () => get('SELECT read_at, created_at FROM notifications WHERE dedup_key = ?', `bl:cx:${b}:${P.admin.userId}`);
    conn.prepare("UPDATE notifications SET read_at = '2026-12-01', body = 'Chữ cũ cần giấu' WHERE dedup_key = ?").run(`bl:cx:${b}:${P.admin.userId}`);
    const truoc = JSON.stringify(luu());
    bl.suaBinhLuan(p(A), b, { noiDung: 'Chữ mới' }); xoaNho();
    assert(tin().loiNhan === 'Chữ mới' && JSON.stringify(luu()) === truoc, `${tin().loiNhan} ${JSON.stringify(luu())}`);
    assert(!JSON.stringify(tb.thongBaoCua(A).find((x: any) => x.dedup_key === `bl:cx:${b}:${P.admin.userId}`)).includes('Chữ cũ'), 'dữ liệu gửi xuống web còn chữ cũ');
    bl.xoaBinhLuan(p(A), b, true); assert(!tin(), 'xoá thì mất tin');
    bl.xoaBinhLuan(p(A), b, false); assert(tin().loiNhan === 'Chữ mới', 'Hoàn tác');
  }));

  /* ------------------------------------------------------------------ ⑪ đổi người rồi Hoàn tác: gỡ tin chưa đọc của đúng lượt đó */
  console.log('\nĐỢT 24c — ⑪ đổi người rồi Hoàn tác');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  let soViec = 0;
  /** Việc chuyển lớp mà A làm theo luật, C theo dõi → đổi / hoàn tác (Quản trị bấm) + mọi tin của việc: `người: tiêu đề [đã đọc]`. */
  const viecGiao = () => {
    const id = them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, nguoi_luat, han, trang_thai, tao_luc) VALUES ('chuyen_lop',?,?,?,?,'mo',?)`, lop(`MB D24C-G${++soViec}`, true, A), MB, A, addDays(TODAY, 5), NOW); xoaNho();
    const pt = () => get('SELECT phu_trach_id AS x FROM viec_nhan_tin WHERE id = ?', id).x as number | null;
    return { id, pt,
      doi: (u: number | null) => { xoaNho(); gv.doiPhuTrach(P.admin, 'nhan_tin', id, { userId: u, phuTrachCu: pt() }); },
      lui: (q: any = P.admin) => { xoaNho(); gv.hoanTacGiao(q, 'nhan_tin', id); },
      tin: (u?: number) => all('SELECT user_id AS u, title, read_at AS r FROM notifications WHERE dedup_key GLOB ? ORDER BY id', `gv:nhan_tin:${id}:*`).filter((n) => !u || n.u === u).map((n) => `${n.u}: ${n.title}${n.r ? ' [đã đọc]' : ''}`),
      doc: (u: number) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB ?', NOW, u, `gv:nhan_tin:${id}:*`) };
  };
  const nhu = (a: string[], b: string[], cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  check('D24c-11a · A → B → Hoàn tác, chưa ai đọc: tin của lượt gỡ hết (người nhận, người mất việc), không tin mới', thu(() => {
    const v = viecGiao(); v.doi(B);
    assert(v.tin(A).length === 1 && v.tin(B).length === 1, `dựng: ${JSON.stringify(v.tin())}`);
    v.lui();
    assert(v.pt() === null, 'về người theo luật'); nhu(v.tin(), [], 'sau Hoàn tác');
  }));
  check('D24c-11b · tin cũ hơn về cùng việc còn nguyên; hoàn tác hai lần liên tiếp gỡ đúng tin từng lượt', thu(() => {
    const v = viecGiao(), moc: string[][] = [];
    for (const u of [B, C, B]) { moc.push(v.tin()); v.doi(u); }
    assert(moc[1].length > 0 && moc[2].length > moc[1].length, `dựng: ${JSON.stringify(moc)}`);
    v.lui(); assert(v.pt() === C, 'về C'); nhu(v.tin(), moc[2], 'hoàn tác lượt 3');
    v.lui(); assert(v.pt() === B, 'về B'); nhu(v.tin(), moc[1], 'hoàn tác lượt 2');
  }));
  check('D24c-11c · B đã đọc: tin cũ giữ, B được báo đã hoàn tác; A chưa đọc thì không nhận gì', thu(() => {
    const v = viecGiao(); v.doi(B); v.doc(B);
    const cu = v.tin(B); v.lui();
    assert(cu.length === 1 && v.tin(B)[0] === cu[0] && v.tin(B).length === 2 && v.tin(B)[1].includes('Đã hoàn tác giao việc'), `B: ${JSON.stringify(v.tin(B))}`);
    nhu(v.tin(A), [], 'A');
  }));
  check('D24c-11d · A tự giao cho B, Head hoàn tác: A chưa từng có tin của lượt → vẫn được báo việc về lại', thu(() => {
    const v = viecGiao();
    gv.doiPhuTrach(p(A), 'nhan_tin', v.id, { userId: B, phuTrachCu: null });
    v.lui(p(HEAD)); nhu(v.tin(B), [], 'B');
    assert(v.tin(A).length === 1 && v.tin(A)[0].includes('Việc về lại bạn'), `A: ${JSON.stringify(v.tin(A))}`);
  }));
  check('D24c-11e · việc đã xong đổi người rồi Hoàn tác: gỡ đúng tin đổi người của lượt (N637), tin khác giữ', thu(() => {
    const v = viecGiao(); v.doi(B); chay("UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ? WHERE id = ?", NOW, v.id); xoaNho();
    const truoc = v.tin();
    v.doi(C); assert(v.tin().some((x) => x.includes('đổi người phụ trách')), `dựng: ${JSON.stringify(v.tin())}`);
    v.lui(); nhu(v.tin(), truoc, 'chỉ có mục đổi người');
    gv.baoSuaXong(gv.docViec('nhan_tin', v.id), P.admin, 'mở lại');
    const co = v.tin(); v.doi(C); v.lui();
    nhu(v.tin().filter((x) => x.startsWith(`${B}:`)), co.filter((x) => x.startsWith(`${B}:`)), 'còn mục khác');
  }));
  check('D24c-11f · việc tính lúc đọc (ghi đè): Hoàn tác gỡ tin chưa đọc của lượt, tin cũ hơn giữ; đã đọc thì được báo; Về mặc định bằng tay vẫn báo', thu(() => {
    const khoa = `khai_bac:${lop('MB D24C-K', true, A)}`, H = p(HEAD);
    const tin = () => all(`SELECT user_id AS u, title, read_at AS r FROM notifications WHERE dedup_key GLOB 'ghi-de:' || (SELECT id FROM viec_khoa WHERE khoa = ?) || ':*' ORDER BY id`, khoa).map((n) => `${n.u}: ${n.title}${n.r ? ' [đã đọc]' : ''}`);
    const doi = (tu: number | null, sang: number | null, hoanTac?: boolean) => { xoaNho(); ghiDe.doiGhiDe(H, 'khai_bac', { khoa, userId: sang, phuTrachCu: tu, ...(hoanTac ? { hoanTac } : {}) }); };
    doi(null, B); const mot = tin(); assert(mot.length === 1, `dựng: ${JSON.stringify(mot)}`);
    doi(B, C); const hai = tin(); assert(hai.length === 3, `dựng: ${JSON.stringify(hai)}`);
    doi(C, B, true); nhu(tin(), mot, 'Hoàn tác B → C');
    doi(B, C); chay(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB 'ghi-de:*'`, NOW, C);
    doi(C, B, true); const ba = tin();
    assert(ba.length === 3 && ba[0] === mot[0] && ba[1].endsWith('[đã đọc]') && ba[2].startsWith(`${C}: Đã hoàn tác giao việc · `), `C đã đọc: ${JSON.stringify(ba)}`);
    doi(B, null); assert(tin().length === 4, `Về mặc định bằng tay: ${JSON.stringify(tin())}`);
    /* Lượt cuối không phải lượt đang hoàn tác (người khác đổi C → B sau đó): tin của lượt đó giữ. */
    doi(null, C); doi(C, B); const truoc = tin(); doi(B, null, true);
    assert(truoc.every((x) => tin().includes(x)), `gỡ nhầm lượt khác: ${JSON.stringify([truoc, tin()])}`);
  }));
}
