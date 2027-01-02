/**
 * ĐỢT 96 (N637, chủ SP 02/01/2027): ở mọi loại việc, người giao · lãnh đạo chi nhánh · người khởi đầu · người phụ trách việc chính · người phụ trách luôn sửa được, cả khi việc đã
 * xong hoặc đã dừng; bấm vào tên, mô tả là sửa; lịch sử ghi chữ cũ và mới. Kế hoạch: `docs/superpowers/specs/2027-01-02-dot-96/ke-hoach.md`.
 */
export async function runPrDot96Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const gv: any = await import('../worklist/giaoViec.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const tinhHinh: any = await import('../yThuc/tinhHinh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐợt 96 · người giao, lãnh đạo, người khởi đầu luôn sửa được; lịch sử sửa tên, mô tả');

  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Thử một thao tác rồi trả mọi thứ về như trước. */
  const nhap = <T>(fn: () => T): T => { conn.exec('SAVEPOINT d96'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK TO d96; RELEASE d96'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { if (!e?.status) throw e; return e.status; } finally { xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const nguoi = (u: number) => { xoaNho(); return loadPrincipal(u); };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  /** Chỉ có một vai GV, ở đúng một chi nhánh. */
  const gvCua = (cn: number, tru: number[] = []): number[] => all(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ?
      AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.id != ur.id AND x.status = 'active') ORDER BY ur.user_id`, cn).map((r) => r.u as number).filter((u) => !tru.includes(u));
  const CX = get(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active'`).u as number;
  /** Cho một GV làm GĐCN của chi nhánh (bộ demo chưa có ai). */
  const lamGdcn = (u: number, cn: number) => { chay(`UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE key = 'branch_director'), branch_id = ? WHERE user_id = ?`, cn, u); xoaNho(); };
  const nghi = (u: number) => { chay(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`, u); xoaNho(); };
  const theoDoi = (loai: string, id: number, u: number) => chay(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES (?,?,?,'tay',1,?)`, loai, id, u, TODAY);

  // ---------------------------------------------------------------- việc giao tay
  /** Sáu thao tác của ma trận: cờ ở `viewer` và lời gọi thật. */
  const THAO_TAC: [string, (v: any) => boolean, (p: any, id: number) => unknown][] = [
    ['tên', (v) => v.canSuaTen, (p, id) => mgmt.editMgmtTask(p, id, { title: 'Tên mới D96' })],
    ['mô tả', (v) => v.canSuaTen, (p, id) => mgmt.editMgmtTask(p, id, { note: 'Mô tả mới D96' })],
    ['hạn', (v) => v.canSuaHan, (p, id) => mgmt.editMgmtTask(p, id, { due: addDays(TODAY, 20) })],
    ['người', (v) => v.canDoiNguoi, (p, id) => mgmt.editMgmtTask(p, id, { assigneeUserId: P.mbManager.userId })],
    ['theo dõi', (v) => v.canSuaTheoDoi, (p, id) => mgmt.editMgmtTask(p, id, { theoDoiIds: [p.userId] })],
    ['nội dung', (v) => v.canSuaHet, (p, id) => mgmt.editMgmtTask(p, id, { hangMuc: null })],
    ['xoá', (v) => v.canXoa, (p, id) => mgmt.xoaViec(p, id)],
  ];
  /** Người × việc: chuỗi 1 / 0 theo `THAO_TAC`, '-' = không mở được; cờ và lời gọi thật phải khớp. */
  const quyenTay = (u: number, id: number, ten: string): string => {
    let v: any = null;
    const mo = ma(() => { v = mgmt.mgmtTaskDetail(nguoi(u), id).viewer; });
    const that = THAO_TAC.map(([, , lam]) => nhap(() => ma(() => lam(nguoi(u), id))));
    if (mo !== 200) { assert(that.every((x) => x === 403), `${ten}: không mở được mà ghi được ${that}`); return '-'; }
    THAO_TAC.forEach(([x, co], i) => assert(!!co(v) === (that[i] === 200) && (that[i] === 200 || that[i] === 403), `${ten} · ${x}: web ${!!co(v)}, máy chủ ${that[i]}`));
    return that.map((x) => (x === 200 ? '1' : '0')).join('');
  };
  const taoTay = (o: { giao: number; nhan: number; cha?: number }): number => {
    const id = mgmt.createMgmtTask(P.mbManager, { title: 'D96 việc thử', note: 'Mô tả cũ', branchId: MB, assigneeUserId: o.nhan, due: addDays(TODAY, 3), ...(o.cha ? { parentTaskId: o.cha } : {}) }).id as number;
    chay('UPDATE tasks SET created_by = ? WHERE id = ?', o.giao, id);
    chay(`DELETE FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, id);
    return id;
  };
  const TAT = '1111111', CHU = '1111100', KHONG = '0000000';

  check('96-1 · ma trận việc giao tay: người × loại việc × thao tác, web mở đúng cái máy chủ cho', () => thu(() => {
    const [giao, nhan, chuyen, xem, ngoai, gdcn] = gvCua(MB);
    assert(gdcn, 'seed: cần 6 GV một vai ở MB');
    lamGdcn(gdcn, MB);
    const khac = taoTay({ giao, nhan: chuyen });
    mgmt.editMgmtTask(nguoi(chuyen), khac, { assigneeUserId: nhan });
    const con = taoTay({ giao, nhan, cha: taoTay({ giao: P.mbManager.userId, nhan: giao }) });
    const xong = taoTay({ giao, nhan });
    chay(`UPDATE tasks SET progress = 'done', completed_at = ? WHERE id = ?`, TODAY, xong);
    const dung = taoTay({ giao, nhan });
    chay(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`, dung);
    for (const id of [khac, con, xong, dung]) theoDoi('van_hanh', id, xem);
    const AI = { qt: P.admin.userId, head: P.mbManager.userId, gdcn, cx: CX, giao, nhan, xem, ngoai };
    const MONG: Record<string, Record<string, string>> = {
      /* N119: người nhận việc còn mở đề nghị hạn mới, việc đã khép thì sửa thẳng như nay. */
      'giao người khác': { qt: TAT, head: TAT, gdcn: TAT, cx: TAT, giao: TAT, nhan: '1101100', xem: KHONG, ngoai: '-' },
      'việc con': { qt: TAT, head: TAT, gdcn: TAT, cx: TAT, giao: TAT, nhan: '1101100', xem: KHONG, ngoai: '-' },
      'đã xong': { qt: TAT, head: TAT, gdcn: TAT, cx: TAT, giao: TAT, nhan: CHU, xem: KHONG, ngoai: '-' },
      'đã dừng': { qt: TAT, head: TAT, gdcn: TAT, cx: TAT, giao: TAT, nhan: CHU, xem: KHONG, ngoai: '-' },
    };
    for (const [ten, id] of [['giao người khác', khac], ['việc con', con], ['đã xong', xong], ['đã dừng', dung]] as const)
      bang(Object.fromEntries(Object.entries(AI).map(([k, u]) => [k, quyenTay(u, id, `${ten} · ${k}`)])), MONG[ten], ten);
    bang(quyenTay(chuyen, khac, 'người chuyển'), '1101100', 'người chuyển việc: tên, mô tả, người, theo dõi');
    nghi(giao);
    bang(quyenTay(giao, khac, 'người giao đã nghỉ'), '-', 'người giao đã nghỉ');
  }));

  check('96-2 · việc tự giao của người khác: Quản trị sửa, Hoàn thành, Xoá được; Head, GĐCN, CX chỉ khi đang theo dõi; không theo dõi thì vẫn không mở được (N226 ④)', () => thu(() => {
    const [minh, xem, ngoai, gdcn] = gvCua(MB);
    lamGdcn(gdcn, MB);
    const id = taoTay({ giao: minh, nhan: minh });
    const AI = { qt: P.admin.userId, minh, head: P.mbManager.userId, gdcn, cx: CX, xem, ngoai };
    const doc = () => Object.fromEntries(Object.entries(AI).map(([k, u]) => [k, quyenTay(u, id, `tự giao · ${k}`)]));
    bang(doc(), { qt: TAT, minh: TAT, head: '-', gdcn: '-', cx: '-', xem: '-', ngoai: '-' }, 'chưa ai theo dõi');
    for (const u of [P.mbManager.userId, gdcn, CX, xem]) theoDoi('van_hanh', id, u);
    bang(doc(), { qt: TAT, minh: TAT, head: TAT, gdcn: TAT, cx: TAT, xem: KHONG, ngoai: '-' }, 'đang theo dõi');
    /* Chủ SP 02/01/2027 "được sửa được hoàn thành": ai sửa được việc tự giao thì Hoàn thành được (nút và máy chủ), rồi Mở lại được; người chỉ xem thì không. */
    const xong = Object.fromEntries(Object.entries(AI).filter(([k]) => k !== 'ngoai').map(([k, u]) => [k, nhap(() => {
      const co = mgmt.mgmtTaskDetail(nguoi(u), id).viewer.canXong;
      const r = ma(() => mgmt.updateMgmtTask(nguoi(u), id, { progress: 'done' }));
      return [co, r, r === 200 ? ma(() => mgmt.updateMgmtTask(nguoi(u), id, { progress: 'doing' })) : 403].join(' ');
    })]));
    const DUOC = 'true 200 200';
    bang(xong, { qt: DUOC, minh: DUOC, head: DUOC, gdcn: DUOC, cx: DUOC, xem: 'false 403 403' }, 'Hoàn thành, Mở lại');
    nhap(() => { const r = mgmt.xoaViec(P.admin, id); assert(r.thungRacId > 0, 'xoá vào Thùng rác, khôi phục được'); });
  }));

  check('96-3 · việc tự giao của người khác không thêm vào bảng Vận hành, số đếm, tab Hành trình của HV', () => thu(() => {
    const [minh] = gvCua(MB);
    const hv = get(`SELECT e.student_id AS id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active' LIMIT 1`, MB).id;
    const dem = () => [P.admin, P.mbManager].map((p) => { xoaNho(); const r = mgmt.listMgmtTasks(p, {}); return [r.rows.length, JSON.stringify(r.facets ?? null), mgmt.viecTayCuaHv(p, hv).length]; });
    const truoc = dem(), id = taoTay({ giao: minh, nhan: minh });
    chay('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)', id, hv, TODAY);
    bang(dem(), truoc, 'danh sách, số đếm');
  }));

  // ---------------------------------------------------------------- việc máy sinh
  const KHOI: [string, string][] = [['tên', 'coTheSuaTen'], ['mô tả', 'coTheSuaMoTa'], ['hạn', 'coTheSuaHan'], ['người', 'coTheDoiNguoi'], ['theo dõi', 'coTheSuaTheoDoi']];
  /** Như `quyenTay` cho việc máy sinh có khối riêng: năm thao tác tên · mô tả · hạn · người · theo dõi. */
  const quyenMay = (u: number, loai: string, id: number, ten: string): string => {
    const k0 = gv.xemGiaoViec(P.admin, loai, id);
    let k: any = null;
    const mo = ma(() => { k = gv.xemGiaoViec(nguoi(u), loai, id); });
    const moiNguoi = gvCua(MB, k0.phuTrach.map((x: any) => x.id)).find((x) => x !== u)!;
    const lam: (() => unknown)[] = [
      () => gv.suaTen(nguoi(u), loai, id, { ten: 'Tên mới D96', tenCu: k0.tenRieng }),
      () => gv.suaMoTa(nguoi(u), loai, id, { moTa: 'Mô tả mới D96 cho đủ dài', moTaCu: k0.moTa?.noiDung ?? null }),
      () => gv.suaHan(nguoi(u), loai, id, { han: addDays(TODAY, 20), hanCu: k0.hanChon }),
      () => gv.doiPhuTrach(nguoi(u), loai, id, { userId: moiNguoi, phuTrachCu: k0.duocGiao ? k0.phuTrach[0]?.id ?? null : null }),
      () => gv.themTheoDoi(nguoi(u), loai, id, { userIds: [moiNguoi] }),
    ];
    const that = lam.map((f) => nhap(() => ma(f)));
    if (mo !== 200) { assert(that.every((x) => x === 403), `${ten}: không mở được mà ghi được ${that}`); return '-'; }
    KHOI.forEach(([x, co], i) => assert(!!k[co] === (that[i] === 200) && (that[i] === 200 || that[i] === 403), `${ten} · ${x}: web ${!!k[co]}, máy chủ ${that[i]}`));
    return that.map((x) => (x === 200 ? '1' : '0')).join('');
  };
  const TIEN_DO = ['doing', 'done', 'stopped'] as const;
  const SUA = '11111';

  check('96-4 · Chuyển lớp, Đổi GV: người phụ trách việc chính và người tạo việc chính sửa được mọi bước, cả khi việc chính đã xong, đã dừng; người ngoài, người đã nghỉ thì không', () => thu(() => {
    const lop = get(`SELECT class_id AS id FROM viec_nhan_tin WHERE branch_id = ? LIMIT 1`, MB).id;
    chay(`INSERT INTO viec_nhan_tin (id, loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_luc) SELECT 9601, 'doi_gv', ?, ?, 'mo', ?, nguoi_luat, tao_luc FROM viec_nhan_tin LIMIT 1`, lop, MB, addDays(TODAY, 3));
    chay(`INSERT INTO tasks (id, code, title, kind, task_type, branch_id, assignee_user_id, progress, source_type, created_by, created_at, hang_muc, class_id, tuyen_loai, tuyen_khoa)
      VALUES (96010, 'CV-96010', 'Đổi GV · thử', 'branch_ops', 'long_term', ?, 1, 'doing', 'tuyen', 1, ?, 'phan-cong', ?, 'doi_gv', 9601)`, MB, TODAY, lop);
    const bp = get(`SELECT v.id, t.id AS chinh FROM viec_bao_ph v JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = v.lenh_chuyen_id WHERE v.trang_thai = 'mo' ORDER BY v.id LIMIT 1`);
    const nt = get(`SELECT d.viec_id AS id, t.id AS chinh FROM viec_nhan_tin_dong d JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = d.lenh_id ORDER BY d.viec_id LIMIT 1`);
    for (const [loai, id, chinh] of [['bao_ph', bp.id, bp.chinh], ['nhan_tin', nt.id, nt.chinh], ['nhan_tin', 9601, 96010]] as const) {
      const k0 = gv.xemGiaoViec(P.admin, loai, id);
      const [tao, giu, khac] = gvCua(MB, [...k0.phuTrach, ...k0.theoDoi].map((x: any) => x.id));
      assert(khac, 'seed: cần ba GV không dính việc');
      for (const pr of TIEN_DO) nhap(() => {
        chay('UPDATE tasks SET progress = ?, created_by = ?, assignee_user_id = ? WHERE id = ?', pr, tao, giu, chinh);
        const ten = `${loai} ${id} · việc chính ${pr}`;
        bang([tao, giu, khac, P.mbManager.userId, CX].map((u, i) => quyenMay(u, loai, id, `${ten} · người ${i}`).replace(KHONG.slice(0, 5), '-')), [SUA, SUA, '-', SUA, SUA], ten);
        assert(!gv.xemGiaoViec(nguoi(tao), loai, id).hoanThanh?.coThe, `${ten}: người khởi đầu không Hoàn thành hộ`);
        nghi(tao);
        bang(quyenMay(tao, loai, id, `${ten} · đã nghỉ`), '-', `${ten} · đã nghỉ`);
      });
    }
  }));

  check('96-5 · việc con máy sinh của HV mới, Lộ trình mới, Chuyển lớp, Đổi GV: người tạo và người phụ trách việc chính sửa được cả khi việc chính đã xong, đã dừng; không Hoàn thành hộ; việc chính giao tay thì người tạo không thêm quyền', () => thu(() => {
    const [tao, giu, lam, khac] = gvCua(MB);
    let n = 96100;
    for (const l of ['hv_moi', 'lo_trinh_moi', 'chuyen_lop', 'doi_gv', null]) for (const pr of TIEN_DO) {
      const chinh = ++n, con = ++n;
      const them = (id: number, o: any) => chay(`INSERT INTO tasks (id, code, title, kind, task_type, branch_id, assignee_user_id, progress, source_type, created_by, created_at, tuyen_loai, tuyen_khoa, parent_task_id, due_date)
        VALUES (?,?,?,'branch_ops','long_term',?,?,?,?,?,?,?,?,?,?)`, id, `CV-${id}`, `D96 ${id}`, MB, o.a, o.pr, l ? 'tuyen' : null, o.b, TODAY, o.l ?? null, o.l ? id : null, o.cha ?? null, addDays(TODAY, 2));
      them(chinh, { a: giu, b: tao, pr, l });
      them(con, { a: lam, b: l ? null : P.admin.userId, pr: 'not_started', cha: chinh });
      const ten = `${l ?? 'giao tay'} · ${pr}`, co = l ? CHU : '-';
      bang([tao, giu, khac].map((u, i) => quyenTay(u, con, `${ten} · người ${i}`).replace(KHONG, '-')), [co, CHU, '-'], ten);
      if (l) {
        assert(!mgmt.mgmtTaskDetail(nguoi(tao), con).viewer.canXong, `${ten}: người tạo không Hoàn thành hộ`);
        bang(ma(() => mgmt.updateMgmtTask(nguoi(tao), con, { progress: 'done' })), 403, `${ten}: Hoàn thành hộ`);
      }
    }
    nghi(tao);
    bang(quyenTay(tao, 96102, 'người tạo đã nghỉ'), '-', 'người tạo đã nghỉ');
  }));

  check('96-6 · vi phạm: GVCN, Head và người đã ghi lần xử lý sửa được Trao đổi với PH, Meeting, việc lên lịch; người ghi kết quả họp vẫn chỉ Head đổi (N164); GV khác không', () => thu(() => {
    const viec: [string, number, number, number][] = [...all(`SELECT v.id, v.student_id AS hv, v.measure_id AS lan FROM viec_bao_ph v WHERE v.measure_id IS NOT NULL AND v.student_id IN
        (SELECT e.student_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active') ORDER BY v.id LIMIT 2`, MB).map((r) => ['bao_ph', r.id, r.hv, r.lan] as [string, number, number, number]),
      ...all('SELECT id, student_id AS hv, xu_ly_id AS lan FROM meeting_phan WHERE xu_ly_id IS NOT NULL ORDER BY id').map((r) => ['meeting', r.id, r.hv, r.lan] as [string, number, number, number])];
    assert(viec.length === 4, `seed: cần 2 Trao đổi với PH và 2 phần họp vi phạm: ${viec.length}`);
    for (const [loai, id, hv, lan] of viec) for (const xong of [false, true]) nhap(() => {
      if (xong) chay(`UPDATE ${loai === 'bao_ph' ? 'viec_bao_ph' : 'meeting_phan'} SET trang_thai = 'xong' WHERE id = ?`, id);
      const gvcn = get(`SELECT ta.user_id AS u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`, hv).u;
      const day = all(`SELECT ta.user_id AS u FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE e.student_id = ?`, hv).map((r) => r.u);
      const k0 = gv.xemGiaoViec(P.admin, loai, id);
      const [ghi, khac, gdcn] = gvCua(MB, [gvcn, ...day, ...[...k0.phuTrach, ...k0.theoDoi].map((x: any) => x.id)]);
      assert(gdcn, 'seed: cần ba GV ngoài lớp');
      lamGdcn(gdcn, MB);
      chay('UPDATE discipline_measures SET created_by = ? WHERE id = ?', ghi, lan);
      const ketQua = loai === 'meeting' && get('SELECT phan FROM meeting_phan WHERE id = ?', id).phan === 'ket_qua', chu = ketQua ? '11101' : SUA;
      const ten = `${loai} ${id}${ketQua ? ' · kết quả họp' : ''}${xong ? ' · đã xong' : ''}`;
      const AI: [string, number, string][] = [['GVCN', gvcn, chu], ['người ghi lần xử lý', ghi, chu], ['Head', P.mbManager.userId, SUA], ['GĐCN', gdcn, SUA], ['Quản trị', 1, SUA], ['GV khác', khac, '-']];
      bang(AI.map(([a, u]) => [a, quyenMay(u, loai, id, `${ten} · ${a}`).replace('00000', '-')]), AI.map(([a, , q]) => [a, q]), ten);
      nghi(ghi);
      bang(quyenMay(ghi, loai, id, `${ten} · đã nghỉ`), '-', `${ten} · đã nghỉ`);
    });
  }));

  check('96-7 · Tình hình học tập: người hỏi sửa được câu hỏi cả khi GVCN đã trả lời, lịch sử giữ câu cũ; câu đã rút thì không; GVCN vẫn chỉ đọc', () => thu(() => {
    const em = get(`SELECT s.id, s.consultant_user_id AS tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE c.branch_id = ? AND s.consultant_user_id IS NOT NULL AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`, MB);
    const cu = 'HV dạo này học thế nào ạ?', moi = 'HV có theo kịp phần Writing tuần này không ạ?';
    const id = tinhHinh.guiTinhHinh(nguoi(em.tvv), { chieu: 'tvv_gvcn', studentIds: [em.id], noiDung: cu }).ids[0];
    const gvcn = gv.xemGiaoViec(P.admin, 'tinh_hinh', id).phuTrach[0].id;
    tinhHinh.traLoiTinhHinh(P.admin, id, { traLoi: 'HV theo kịp, cần luyện thêm Task 2.' });
    assert(gv.xemGiaoViec(nguoi(em.tvv), 'tinh_hinh', id).coTheSuaMoTa, 'đã trả lời: người hỏi vẫn sửa được');
    assert(!gv.xemGiaoViec(nguoi(gvcn), 'tinh_hinh', id).coTheSuaMoTa, 'GVCN chỉ đọc');
    const k = gv.suaMoTa(nguoi(em.tvv), 'tinh_hinh', id, { moTa: moi, moTaCu: cu });
    bang([k.moTa.noiDung, k.lichSu.filter((l: any) => l.truong === 'mo_ta').map((l: any) => [l.cu, l.moi])], [moi, [[cu, moi]]], 'chữ mới, lịch sử');
    bang(get('SELECT tra_loi AS x FROM tinh_hinh_hoc_tap WHERE id = ?', id).x, 'HV theo kịp, cần luyện thêm Task 2.', 'câu trả lời còn nguyên');
    chay(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'rut', tra_loi = NULL WHERE id = ?`, id);
    assert(!gv.xemGiaoViec(nguoi(em.tvv), 'tinh_hinh', id).coTheSuaMoTa, 'câu đã rút: không sửa');
  }));

  check('96-10 · đổi tên việc máy sinh đã xong không làm lại việc: giữ trạng thái, người giao, người theo dõi, lịch sử', () => thu(() => {
    const hv = get(`SELECT e.student_id AS id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active' AND NOT EXISTS (SELECT 1 FROM viec_xu_ly x WHERE x.id = e.student_id)
      AND NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = e.student_id) LIMIT 1`, MB).id;
    const [giao, nhan] = gvCua(MB);
    chay(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc, phu_trach_id, giao_boi, giao_luc) VALUES (?1, ?1, 'xong', ?2, ?3, ?4, ?2)`, hv, TODAY, nhan, giao);
    theoDoi('xu_ly', hv, giao);
    const dong = () => JSON.stringify([get('SELECT * FROM viec_xu_ly WHERE id = ?', hv), all(`SELECT user_id FROM viec_theo_doi WHERE loai = 'xu_ly' AND ref_id = ?`, hv)]);
    const truoc = dong(), k = gv.suaTen(P.admin, 'xu_ly', hv, { ten: 'D96 tên việc đã xong', tenCu: null });
    bang([dong(), k.mo, k.tenRieng], [truoc, false, 'D96 tên việc đã xong'], 'việc đã xong');
  }));

  // ---------------------------------------------------------------- lịch sử (mục 3)
  check('96-8 · sửa tên, mô tả việc giao tay ghi lịch sử cũ → mới; gửi lại chữ y hệt (thừa khoảng trắng) không ra dòng', () => thu(() => {
    const [giao, nhan] = gvCua(MB), id = taoTay({ giao, nhan });
    const ls = () => mgmt.mgmtTaskDetail(nguoi(giao), id).lichSu.filter((l: any) => l.truong === 'title' || l.truong === 'note').map((l: any) => [l.truong, l.cu, l.moi, l.nguoi]);
    const ten = get('SELECT full_name AS t FROM users WHERE id = ?', giao).t;
    mgmt.editMgmtTask(nguoi(giao), id, { title: ' D96 việc thử ', note: 'Mô tả cũ  ' });
    bang(ls(), [], 'chữ y hệt');
    mgmt.editMgmtTask(nguoi(giao), id, { title: 'D96 tên hai', note: 'Mô tả hai' });
    mgmt.editMgmtTask(nguoi(giao), id, { note: null });
    bang(ls(), [['title', 'D96 việc thử', 'D96 tên hai', ten], ['note', 'Mô tả cũ', 'Mô tả hai', ten], ['note', 'Mô tả hai', null, ten]], 'lịch sử');
  }));

  check('96-9 · Hoàn tác Mở lại vẫn trả đúng hạn cũ khi đã sửa tên, mô tả xen giữa', () => thu(() => {
    const [giao, nhan] = gvCua(MB), id = taoTay({ giao, nhan }), han = addDays(TODAY, -4);
    chay('UPDATE tasks SET due_date = ? WHERE id = ?', han, id);
    mgmt.updateMgmtTask(nguoi(giao), id, { progress: 'done' });
    mgmt.updateMgmtTask(nguoi(giao), id, { progress: 'doing' });
    bang(get('SELECT due_date AS h FROM tasks WHERE id = ?', id).h, addDays(TODAY, 3), 'Mở lại dời hạn');
    mgmt.editMgmtTask(nguoi(giao), id, { title: 'D96 đổi xen giữa' });
    mgmt.editMgmtTask(nguoi(giao), id, { note: 'mô tả xen giữa' });
    mgmt.updateMgmtTask(nguoi(giao), id, { progress: 'done', nhanh: true });
    bang(get('SELECT due_date AS h, title, note FROM tasks WHERE id = ?', id), { h: han, title: 'D96 đổi xen giữa', note: 'mô tả xen giữa' }, 'Hoàn tác');
  }));
}
