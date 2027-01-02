/**
 * ĐỢT 96 (N637, chủ SP 02/01/2027): ở mọi loại việc, người giao · lãnh đạo chi nhánh · người khởi đầu · người phụ trách việc chính · người phụ trách luôn sửa được, cả khi việc đã
 * xong hoặc đã dừng; bấm vào tên, mô tả là sửa; lịch sử ghi chữ cũ và mới. Kế hoạch: `docs/superpowers/specs/2027-01-02-dot-96/ke-hoach.md`.
 */
export async function runPrDot96Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const gv: any = await import('../worklist/giaoViec.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const tinhHinh: any = await import('../yThuc/tinhHinh.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const i18nMod: any = await import('../../../shared/i18n/index.ts');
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

  // ---------------------------------------------------------------- tin báo (mục 4)
  const tb: any = await import('../platform/thongBao.ts');
  const ct: any = await import('../../../shared/domain/cauTin.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const khung: any = await import('../worklist/khungLap.ts');
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const cauCua = (r: any) => { const c = ct.cauDong(ct.dongTinChuong([r])[0], TODAY, '08:00', true); return [c.dau.map((d: any) => (d.dam ? `*${d.chu}*` : d.chu)).join(''), c.duoi.filter((d: any) => d.o === 'nd').map((d: any) => d.chu).join(' | '), c.loiNhan].filter(Boolean).join(' / '); };
  /** Câu trên chuông của `u` về việc `goc` ("gv:van_hanh:5"), cũ trước; mặc định chỉ tin báo sửa. */
  const tinDoi = (u: number, goc: string, sk = 'doi') => (lam(() => tb.thongBaoCua(u)) as any[]).filter((r) => r.dedup_key?.startsWith(`${goc}:${sk}`)).sort((a, b) => a.id - b.id);
  const cau = (u: number, goc: string, sk?: string) => tinDoi(u, goc, sk).map(cauCua);
  const docHet = (u: number) => chay(`UPDATE notifications SET read_at = '2026-01-01' WHERE user_id = ? AND read_at IS NULL`, u);
  const hoTen = (u: number) => get('SELECT full_name AS t FROM users WHERE id = ?', u).t as string;
  const dd = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;
  const tayCo = () => {
    const [giao, nhan, xem, ngoai, moi] = gvCua(MB), id = taoTay({ giao, nhan });
    for (const u of [giao, xem]) theoDoi('van_hanh', id, u);
    return { giao, nhan, xem, ngoai, moi, id, goc: `gv:van_hanh:${id}`, A: hoTen(giao), sua: (o: any, u = giao) => lam(() => mgmt.editMgmtTask(nguoi(u), id, o)) };
  };

  check('96-11 · việc giao tay: mỗi ô đổi ra đúng câu, tới người phụ trách và người theo dõi, không tới người sửa, người ngoài; tin để biết, mở đúng việc', () => thu(() => {
    const v = tayCo(), han = addDays(TODAY, 3), han2 = addDays(TODAY, 9);
    const moi = (o: any, mong: string, ten: string) => nhap(() => {
      v.sua(o);
      bang([v.nhan, v.xem, v.giao, v.ngoai].map((u) => cau(u, v.goc)), [[mong], [mong], [], []], ten);
    });
    moi({ title: 'D96 tên mới' }, `*${v.A}* đổi tên việc *D96 việc thử* / D96 tên mới`, 'tên');
    moi({ note: '**Gọi PH** trước thứ Sáu' }, `*${v.A}* sửa mô tả *D96 việc thử* / Gọi PH trước thứ Sáu`, 'mô tả');
    moi({ note: null }, `*${v.A}* sửa mô tả *D96 việc thử* / Đã xoá mô tả`, 'xoá mô tả');
    moi({ due: han2 }, `*${v.A}* đổi hạn *D96 việc thử* / ${dd(han)} → ${dd(han2)}`, 'hạn');
    moi({ due: han2, gio: '14:00' }, `*${v.A}* đổi hạn *D96 việc thử* / ${dd(han)} → ${dd(han2)} 14:00`, 'hạn kèm giờ');
    moi({ due: null }, `*${v.A}* đổi hạn *D96 việc thử* / ${dd(han)} → không hạn`, 'bỏ hạn');
    moi({ hangMuc: 'vi-pham' }, `*${v.A}* đổi hạng mục *D96 việc thử* / Khác → Vi phạm`, 'hạng mục');
    const lop = get(`SELECT id, code FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id LIMIT 1`, MB), hv = get(`SELECT s.id, s.full_name AS t FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 1`, lop.id);
    nhap(() => {
      lam(() => mgmt.editMgmtTask(P.mbManager, v.id, { classId: lop.id, studentIds: [hv.id] }));
      const B = hoTen(P.mbManager.userId);
      bang(cau(v.xem, v.goc), [`*${B}* đổi lớp, HV *D96 việc thử* / Lớp: không có → ${lop.code} · HV: không có → ${hv.t}`], 'lớp và HV');
    });
    nhap(() => {
      v.sua({ title: 'D96 tên mới' });
      const r = tinDoi(v.xem, v.goc)[0], n = tinDoi(v.nhan, v.goc)[0];
      bang([r.loai, r.cua_ban, r.boi ?? v.giao, r.duong, n.duong], ['doi_viec', 0, v.giao, `/cong-viec?theo-doi=van_hanh:${v.id}`, `/cong-viec?viec=mgmt:${v.id}`], 'loại, đường mở');
    });
  }));

  check('96-12 · một lần Lưu nhiều ô là một tin kể đủ; chữ y hệt không ra tin; hai lần lưu hai ô là hai tin', () => thu(() => {
    const v = tayCo(), han = addDays(TODAY, 3), han2 = addDays(TODAY, 9);
    v.sua({ title: ' D96 việc thử ', note: 'Mô tả cũ ', due: han });
    bang(cau(v.xem, v.goc), [], 'chữ y hệt');
    nhap(() => {
      v.sua({ title: 'D96 tên mới', note: 'Mô tả mới', due: han2 });
      bang(cau(v.xem, v.goc), [`*${v.A}* đổi tên, hạn, mô tả *D96 việc thử* / Tên: D96 tên mới · Hạn:\u00a0${dd(han)}\u00a0→\u00a0${dd(han2)} / Mô tả mới`], 'một lần lưu');
    });
    v.sua({ title: 'D96 tên mới' }); v.sua({ due: han2 });
    bang(cau(v.xem, v.goc), [`*${v.A}* đổi tên việc *D96 việc thử* / D96 tên mới`, `*${v.A}* đổi hạn *D96 tên mới* / ${dd(han)} → ${dd(han2)}`], 'hai lần lưu');
  }));

  check('96-13 · sửa lại cùng ô trong 30 phút khi tin chưa đọc: sửa tin đó, giữ chữ cũ lúc đầu, giờ không đổi; đã đọc, quá 30 phút hoặc người khác sửa thì là tin mới', () => thu(() => {
    const v = tayCo(), d = (n: number) => dd(addDays(TODAY, n));
    v.sua({ due: addDays(TODAY, 5) });
    chay(`UPDATE notifications SET created_at = ? WHERE dedup_key GLOB '${v.goc}:doi:*'`, new Date(Date.now() - 10 * 60_000).toISOString());
    const gio = tinDoi(v.xem, v.goc)[0].created_at;
    docHet(v.nhan);
    v.sua({ due: addDays(TODAY, 8) });
    bang(cau(v.xem, v.goc), [`*${v.A}* đổi hạn *D96 việc thử* / ${d(3)} → ${d(8)}`], 'chưa đọc: một tin');
    bang(tinDoi(v.xem, v.goc)[0].created_at, gio, 'giờ giữ nguyên');
    bang(cau(v.nhan, v.goc), [`*${v.A}* đổi hạn *D96 việc thử* / ${d(3)} → ${d(5)}`, `*${v.A}* đổi hạn *D96 việc thử* / ${d(5)} → ${d(8)}`], 'đã đọc: hai tin');
    lam(() => mgmt.editMgmtTask(P.mbManager, v.id, { due: addDays(TODAY, 9) }));
    bang(cau(v.xem, v.goc).length, 2, 'người khác sửa: tin riêng');
    chay(`UPDATE notifications SET created_at = ? WHERE dedup_key GLOB '${v.goc}:doi:*'`, new Date(Date.now() - 31 * 60_000).toISOString());
    v.sua({ due: addDays(TODAY, 10) });
    bang(cau(v.xem, v.goc).length, 3, 'quá 30 phút: tin mới');
  }));

  check('96-14 · Hoàn tác (gửi lại chữ cũ) gỡ tin chưa đọc; mô tả dài chỉ khác ở cuối vẫn là đã đổi; người đã đọc được báo chữ về lại', () => thu(() => {
    const v = tayCo(), dai = 'Gọi phụ huynh báo lịch. '.repeat(30);
    for (const [o, ve] of [[{ title: 'D96 tên mới' }, { title: 'D96 việc thử' }], [{ note: null }, { note: 'Mô tả cũ' }], [{ due: null }, { due: addDays(TODAY, 3) }]]) {
      v.sua(o); v.sua(ve);
      bang(cau(v.xem, v.goc), [], `Hoàn tác ${Object.keys(o)}`);
    }
    v.sua({ note: `${dai}một` }); docHet(v.xem);
    v.sua({ note: `${dai}hai` }); v.sua({ note: `${dai}ba` });
    bang(tinDoi(v.xem, v.goc).length, 2, 'mô tả dài');
    v.sua({ note: `${dai}một` });
    bang(tinDoi(v.xem, v.goc).length, 1, 'mô tả dài về như cũ');
    v.sua({ title: 'D96 tên mới' }); docHet(v.xem); v.sua({ title: 'D96 việc thử' });
    bang(cau(v.xem, v.goc).at(-1), `*${v.A}* đổi tên việc *D96 tên mới* / D96 việc thử`, 'đã đọc');
  }));

  check('96-15 · đổi người việc giao tay: người mới chỉ nhận tin giao việc, người cũ và người theo dõi mỗi người một tin "chuyển cho"; đổi kèm ô khác vẫn một tin; Hoàn tác gỡ hết', () => thu(() => {
    const v = tayCo(), M = hoTen(v.moi), moiTin = (u: number) => [...cau(u, v.goc, 'giao'), ...cau(u, v.goc)];
    const chuyen = `*${v.A}* chuyển *D96 việc thử* cho *${M}*`;
    docHet(v.nhan);
    const giaoTruoc = moiTin(v.nhan).length;
    nhap(() => {
      v.sua({ assigneeUserId: v.moi });
      bang([moiTin(v.moi), moiTin(v.nhan).slice(giaoTruoc), moiTin(v.xem), moiTin(v.giao)], [['Việc mới *D96 việc thử*'], [chuyen], [chuyen], []], 'chỉ đổi người');
      v.sua({ hoanTacGiao: true });
      bang([v.moi, v.xem].map(moiTin), [[], []], 'Hoàn tác');
    });
    v.sua({ assigneeUserId: v.moi, title: 'D96 tên mới' });
    const hai = `*${v.A}* đổi tên, người phụ trách *D96 việc thử* / Tên: D96 tên mới · Người phụ trách: ${hoTen(v.nhan)} → ${M}`;
    bang([moiTin(v.moi), moiTin(v.nhan).slice(giaoTruoc), moiTin(v.xem)], [['Việc mới *D96 tên mới*'], [hai], [hai]], 'đổi người kèm tên');
  }));

  check('96-16 · việc đã xong, đã dừng: cùng câu, cùng người nhận, không kèm tin "A đã sửa"', () => thu(() => {
    for (const pr of ['done', 'stopped']) nhap(() => {
      const v = tayCo();
      chay('UPDATE tasks SET progress = ?, completed_at = ? WHERE id = ?', pr, TODAY, v.id);
      v.sua({ title: 'D96 tên mới', note: 'Mô tả mới' });
      v.sua({ assigneeUserId: v.moi });
      const ds = [`*${v.A}* đổi tên, mô tả *D96 việc thử* / Tên: D96 tên mới / Mô tả mới`, `*${v.A}* chuyển *D96 tên mới* cho *${hoTen(v.moi)}*`];
      bang([cau(v.xem, v.goc), cau(v.nhan, v.goc), cau(v.moi, v.goc)], [ds, ds, ds.slice(1)], pr);
      bang([v.xem, v.nhan, v.moi].flatMap((u) => cau(u, v.goc, 'sua')), [], `${pr}: tin "A đã sửa"`);
      v.sua({ hoanTacGiao: true });
      bang([cau(v.xem, v.goc), cau(v.moi, v.goc)], [ds.slice(0, 1), []], `${pr}: Hoàn tác đổi người`);
    });
  }));

  check('96-17 · việc máy sinh, đang mở và đã xong: tên, mô tả, hạn, người phụ trách đều báo người theo dõi; gửi lại chữ cũ thì gỡ; người theo dõi đã nghỉ không nhận', () => thu(() => {
    const bp = get(`SELECT v.id, v.han, v.student_id AS hv, s.full_name AS ten FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.measure_id IS NOT NULL AND s.status = 'active' ORDER BY v.id LIMIT 1`);
    const ph = get(`SELECT x.id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.status = 'active' AND x.kind IN ('cx_meeting_student', 'cx_meeting_family', 'other') ORDER BY x.id LIMIT 1`);
    const mp = get(`SELECT v.id FROM meeting_phan v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.status = 'active' ORDER BY v.id LIMIT 1`);
    const A = hoTen(P.admin.userId);
    for (const [loai, id] of [['bao_ph', bp.id], ['phoi_hop', ph.id], ['meeting', mp.id]] as [string, number][]) for (const xong of [false, true]) nhap(() => {
      if (xong) chay(loai === 'phoi_hop' ? `UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?` : `UPDATE ${loai === 'bao_ph' ? 'viec_bao_ph' : 'meeting_phan'} SET trang_thai = 'xong' WHERE id = ?`, id);
      const k0 = gv.xemGiaoViec(P.admin, loai, id);
      const [xem, daNghi, moi] = gvCua(MB, [...k0.phuTrach, ...k0.theoDoi].map((x: any) => x.id));
      theoDoi(loai, id, xem); theoDoi(loai, id, daNghi); nghi(daNghi);
      const goc = `gv:${loai}:${id}`, ten = `${loai}${xong ? ' đã xong' : ''}`, moiTin = () => [...cau(xem, goc), ...cau(xem, goc, 'sua')];
      const g = () => lam(() => gv.xemGiaoViec(P.admin, loai, id));
      lam(() => gv.suaTen(P.admin, loai, id, { ten: 'D96 tên mới', tenCu: null }));
      assert(moiTin().length === 1 && moiTin()[0].startsWith(`*${A}* đổi tên việc `) && moiTin()[0].endsWith(' / D96 tên mới'), `${ten} · tên: ${moiTin()}`);
      lam(() => gv.suaTen(P.admin, loai, id, { ten: null, tenCu: 'D96 tên mới' }));
      bang(moiTin(), [], `${ten} · tên về như cũ`);
      lam(() => gv.suaMoTa(P.admin, loai, id, { moTa: 'Mô tả D96', moTaCu: g().moTa?.noiDung ?? null }));
      assert(moiTin().length === 1 && moiTin()[0].startsWith(`*${A}* sửa mô tả `) && moiTin()[0].endsWith(' / Mô tả D96'), `${ten} · mô tả: ${moiTin()}`);
      docHet(xem);
      const k = g(), han2 = addDays(TODAY, 15);
      lam(() => gv.suaHan(P.admin, loai, id, { han: han2, hanCu: k.hanChon ?? null }));
      assert(moiTin().length === 2 && moiTin()[1].startsWith(`*${A}* đổi hạn `) && moiTin()[1].endsWith(` → ${dd(han2)}`), `${ten} · hạn: ${moiTin()}`);
      lam(() => gv.suaHan(P.admin, loai, id, { han: k.hanChon ?? null, hanCu: han2 }));
      bang(moiTin().length, 1, `${ten} · hạn về như cũ`);
      if (loai !== 'meeting') {
        lam(() => gv.doiPhuTrach(P.admin, loai, id, { userId: moi, phuTrachCu: g().phuTrachTay ?? get(`SELECT phu_trach_id AS x FROM ${loai === 'bao_ph' ? 'viec_bao_ph' : 'sos_coordination_actions'} WHERE id = ?`, id).x ?? null }));
        assert(moiTin().length === 2 && moiTin()[1].startsWith(`*${A}* chuyển `) && moiTin()[1].endsWith(` cho *${hoTen(moi)}*`), `${ten} · người: ${moiTin()}`);
        bang([...cau(moi, goc, 'giao'), ...cau(moi, goc)].length, 1, `${ten} · người mới nhận một tin`);
        lam(() => gv.hoanTacGiao(P.admin, loai, id));
        bang([moiTin().length, [...cau(moi, goc, 'giao'), ...cau(moi, goc)].length], [1, 0], `${ten} · Hoàn tác đổi người`);
      }
      bang(all(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key GLOB ?`, daNghi, `${goc}:*`), [], `${ten} · người đã nghỉ`);
    });
  }));

  check('96-18 · việc chính SOS: hạn, mô tả, người phụ trách báo người theo dõi; Hoàn tác gỡ', () => thu(() => {
    const at = all(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.status = 'active' ORDER BY x.attempt_id`).map((r) => r.id as number)
      .find((id) => { const c = sosCha.chaCuaLuot([id], P.admin).get(id); return c && !c.viecChon && c.coTheSua && c.coTheDoiPhuTrach; })!;
    assert(at, 'seed: cần một việc chính SOS');
    const c0 = sosCha.chaCuaLuot([at], P.admin).get(at), A = hoTen(P.admin.userId), goc = `gv:sos:${at}`;
    const [xem, moi] = gvCua(MB, [c0.phuTrach?.id, ...c0.theoDoi.map((t: any) => t.id)]);
    theoDoi('sos', at, xem);
    const han = addDays(TODAY, 12);
    lam(() => sosCha.suaHanCha(P.admin, at, { han, hanCu: c0.hanChon }));
    assert(cau(xem, goc).length === 1 && cau(xem, goc)[0].startsWith(`*${A}* đổi hạn `) && cau(xem, goc)[0].endsWith(` → ${dd(han)}`), `hạn: ${cau(xem, goc)}`);
    lam(() => sosCha.suaHanCha(P.admin, at, { han: c0.hanChon, hanCu: han }));
    bang(cau(xem, goc), [], 'hạn về như cũ');
    lam(() => sosCha.suaMoTaCha(P.admin, at, { moTa: 'Mô tả D96', moTaCu: c0.moTaTuDong ? null : c0.moTa }));
    assert(cau(xem, goc)[0]?.endsWith(' / Mô tả D96') && cau(c0.phuTrach.id, goc).length === 1, `mô tả: ${cau(xem, goc)}`);
    docHet(xem);
    lam(() => sosCha.doiPhuTrachCha(P.admin, at, { userId: moi, phuTrachCu: c0.phuTrachTay ? c0.phuTrach.id : null }));
    assert(cau(xem, goc).length === 2 && cau(xem, goc)[1].endsWith(` cho *${hoTen(moi)}*`), `người: ${cau(xem, goc)}`);
    bang([cau(moi, goc, 'pt').length, cau(moi, goc).length], [1, 0], 'người mới một tin');
    lam(() => sosCha.hoanTacPhuTrachCha(P.admin, at));
    bang(cau(xem, goc).length, 1, 'Hoàn tác đổi người');
  }));

  check('96-19 · sửa, dừng việc lặp không báo (Đợt 98, N640); sửa câu hỏi Tình hình học tập, sửa hạn từ đường riêng đều báo; máy tự đổi thì không', () => thu(() => {
    const v = tayCo();
    const l = lam(() => mgmt.createMgmtTask(nguoi(v.giao), { title: 'D96 việc lặp', due: TODAY, assigneeUserId: v.nhan, theoDoiIds: [v.xem], lap: { kieu: 'tuan', ngay: [1, 4] }, han: { so: 1, dv: 'ngay' } })) as any;
    const soTin = () => all('SELECT id FROM notifications WHERE user_id IN (?, ?)', v.xem, v.nhan).length, truoc = soTin();
    lam(() => khung.suaKhung(nguoi(v.giao), l.khungMoi, { ban: 1, lich: { kieu: 'thang', ngay: [25] } }));
    for (const dung of [true, false]) lam(() => khung.datDungKhung(nguoi(v.giao), l.khungMoi, dung));
    bang(soTin(), truoc, 'sửa lịch, dừng, tiếp tục');
    const bp = get(`SELECT v.id, v.han_chon AS h FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.status = 'active' ORDER BY v.id LIMIT 1`);
    theoDoi('bao_ph', bp.id, v.xem);
    lam(() => baoPh.suaHanBaoPh(P.admin, bp.id, { han: addDays(TODAY, 14), hanCu: bp.h }));
    bang(cau(v.xem, `gv:bao_ph:${bp.id}`).length, 1, 'đường riêng');
    lam(() => gv.hanKhiBoXong(P.admin, { ...gv.docViec('bao_ph', bp.id), loai: 'bao_ph' }));
    bang(cau(v.xem, `gv:bao_ph:${bp.id}`).length, 1, 'máy dời hạn');
  }));

  check('96-20 · câu mới có tiếng Anh; chữ người gõ có ngoặc và dấu sao vẫn đọc được', () => thu(() => {
    const v = tayCo();
    v.sua({ title: '{"a": "b"} **gấp** [PH]' });
    bang(cau(v.xem, v.goc).length, 1, 'tên lạ');
    assert(cau(v.xem, v.goc)[0].includes('{"a": "b"}'), `tên lạ: ${cau(v.xem, v.goc)}`);
    for (const c of ['**{ai}** đổi tên việc {viec}', '**{ai}** sửa mô tả {viec}', '**{ai}** đổi {ds} {viec}', 'Đã xoá mô tả', 'không lặp', 'lịch lặp']) assert(i18nMod.dichSang('en', c) !== c, `chưa có tiếng Anh: ${c}`);
  }));
}
