/**
 * PHÉP KIỂM N204 PR C (chủ SP 11/12): H1 việc chính Chuyển lớp = MỘT khung mỗi lần chuyển (lớp nguồn × ngày ra lệnh) · H3 Bàn giao môn là bước của khung ·
 * ④ L16 nút "Quay lại việc chính" (`khungChinh`) · migration gom khung (`prN204Khung`). Mọi ca chạy trong giao dịch cuộn lại, qua đường nghiệp vụ thật (`raLenh`, `huyLenh`,
 * `khoiPhucLenh`); tự xong / mở lại: đóng các bước bằng câu ghi trực tiếp rồi gọi đúng hàm đồng bộ của đường ghi.
 */
export async function runPrN204cTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nc;
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const tuyenChinh: any = await import('../worklist/tuyenChinh.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { migratePrN204Khung } = await import('../migrate/prN204Khung.ts');
  const xoaHv: any = await import('../students/xoaHocVien.ts');
  const khoiPhuc: any = await import('../platform/khoiPhucRac.ts');
  console.log('\nN204 PR C · Khung việc chính một lần chuyển lớp');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = d.tuanChonDuoc(TODAY) as string[];
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 3`, MB).map((r) => r.user_id as number);
  let seq = 0;
  const lop = (kind: string, tuanHienTai: number) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
    return intake.createClass(P.admin, { code: `MB-K204${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const gan = (l: number, u: number) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-01-01', 'active', ?)`)
    .run(u, l, new Date().toISOString());
  const em = (lopId: number) => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-K204${seq}`, `Hoc vien K${seq}`, `hoc vien k${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lopId, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
    return sid;
  };
  const dung = () => {
    const nguon = lop('FOU', 8); const dich = lop('BE', 1); const dich2 = lop('BE', 1);
    gan(nguon, GV[0]); gan(dich, GV[1]); gan(dich2, GV[2]);
    xoaNho();
    return { nguon, dich, dich2, codeDich2: get('SELECT code FROM classes WHERE id = ?', dich2).code as string };
  };
  const ra = (nguon: number, dich: number, sids: number[]) => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null,
      dongs: sids.map((studentId) => ({ studentId, huong: 'len_lop', toClassId: dich, tuan: TUAN[0] })) });
    assert(r.ok.length === sids.length, JSON.stringify(r.failed));
    xoaNho();
    return sids.map((s) => get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', s).id as number);
  };
  /* Khung của lô (mọi việc chính Chuyển lớp neo ở một lệnh của lớp nguồn). */
  const khung = (nguon: number) => all(`SELECT t.*, (SELECT COUNT(*) FROM task_students s WHERE s.task_id = t.id) AS so_hv FROM tasks t
      WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?) ORDER BY t.id`, nguon);

  check('N204-1 · lô 15 HV → MỘT khung (15 HV, người ra lệnh phụ trách); không ở danh sách đang làm / badge của người ra lệnh, có ở Đang theo dõi', () => thu(() => {
    const { nguon, dich } = dung();
    const ss = Array.from({ length: 15 }, () => em(nguon));
    ra(nguon, dich, ss);
    const k = khung(nguon);
    assert(k.length === 1 && k[0].so_hv === 15 && k[0].assignee_user_id === P.mbManager.userId && / · 15 HV$/.test(k[0].title), JSON.stringify(k.map((x) => [x.title, x.so_hv])));
    /* Cả lô cùng lớp đích · tuần · hướng → mô tả mẫu một lệnh + một dòng tên đủ 15 HV (Đợt 90, N623). */
    assert(/^\*\*.+ → .+\*\*\n- Bắt đầu ở lớp mới: /.test(k[0].note ?? '') && /\n- 15 HV: ([^,\n]+, ){14}[^,\n]+$/.test(k[0].note ?? ''), String(k[0].note));
    const ds = gv.viecGiaoChoToi(P.mbManager, { today: TODAY }) as any[];
    assert(!ds.some((i) => String(i.key ?? '').endsWith(`:${k[0].id}`) || i.id === k[0].id), 'khung không ở danh sách đang làm');
    const td = gv.viecTheoDoi(P.mbManager).nhom.flatMap((g: any) => g.mo);
    assert(td.some((x: any) => x.loai === 'van_hanh' && x.refId === k[0].id), 'khung ở Đang theo dõi');
    /* Tuyến của khung: một tuyến lô (Bàn giao gộp, Trao đổi với PH theo người giữ). */
    const tu = tuyen.dungTuyenLo(P.mbManager, [tuyenChinh.tuyenCua('chuyen_lop', k[0].tuyen_khoa)]);
    assert(tu.length === 1 && tu[0].buoc.filter((b: any) => b.khoa === 'ban_giao').length === 1, JSON.stringify(tu[0]?.buoc.map((b: any) => b.khoa)));
  }));

  check('N204-2 · sửa / huỷ một HV: khung đổi tên + HV theo; huỷ cả lô → Dừng hẳn; khôi phục một lệnh → khung mở lại (không khung mới)', () => thu(() => {
    const { nguon, dich, dich2, codeDich2 } = dung();
    const ss = [em(nguon), em(nguon), em(nguon)];
    const ls = ra(nguon, dich, ss);
    const id = khung(nguon)[0].id;
    lenh.huyLenh(P.mbManager, ls[0], 'thử');   // huỷ lệnh NEO của khung
    xoaNho();
    let k = khung(nguon);
    assert(k.length === 1 && k[0].id === id && k[0].so_hv === 2 && / · 2 HV$/.test(k[0].title) && k[0].progress !== 'stopped', JSON.stringify(k));
    ra(nguon, dich2, [ss[1]]);   // sửa lớp đích của một em
    k = khung(nguon);
    assert(k.length === 1 && k[0].title.includes(codeDich2), k[0].title);
    lenh.huyLenh(P.mbManager, ls[1], null); lenh.huyLenh(P.mbManager, ls[2], null);
    xoaNho();
    k = khung(nguon);
    assert(k.length === 1 && k[0].progress === 'stopped' && k[0].stop_reason === 'Quyết định chuyển lớp đã huỷ', JSON.stringify(k));
    lenh.khoiPhucLenh(P.mbManager, [ls[2]]);
    xoaNho();
    k = khung(nguon);
    assert(k.length === 1 && k[0].progress === 'not_started' && k[0].so_hv === 1, `mở lại: ${JSON.stringify(k)}`);
  }));

  check('N204-2b · xoá HV của lệnh NEO: khung giữ cho các em còn lại (neo dời sang lệnh khác của lô, không Dừng hẳn); khôi phục HV → neo về', () => thu(() => {
    const { nguon, dich } = dung();
    const ss = [em(nguon), em(nguon)];
    const ls = ra(nguon, dich, ss);
    const k0 = khung(nguon)[0];
    assert(k0.tuyen_khoa === ls[0], `neo = lệnh nhỏ nhất: ${k0.tuyen_khoa} / ${ls}`);
    const rac = xoaHv.xoaHocVien(P.admin, ss[0]).thungRacId;
    const k1 = get('SELECT progress, tuyen_loai, tuyen_khoa FROM tasks WHERE id = ?', k0.id);
    assert(k1.tuyen_loai === 'chuyen_lop' && k1.tuyen_khoa === ls[1] && k1.progress !== 'stopped', JSON.stringify(k1));
    xoaNho();
    khoiPhuc.khoiPhucRac(P.admin, rac);
    assert(get('SELECT tuyen_khoa FROM tasks WHERE id = ?', k0.id).tuyen_khoa === ls[0], 'khôi phục: neo về');
  }));

  const { tatAdminMau } = await import('./tatAdminMau.ts');
  check('N204-3 · tự xong khi mọi bước của lô xong; một bước mở lại → khung GIỮ xong (N284)', () => thu(() => {
    tatAdminMau(conn);   // Đợt 70: việc của Admin cũng là một bước; prDot70 thử
    const { nguon, dich } = dung();
    const ls = ra(nguon, dich, [em(nguon), em(nguon)]);
    const id = khung(nguon)[0].id;
    const J = JSON.stringify(ls);
    conn.prepare(`UPDATE lenh_chuyen_lop SET xac_nhan_boi = ?, xac_nhan_luc = ? WHERE id IN (SELECT value FROM json_each(?))`).run(GV[0], new Date().toISOString(), J);
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'thu', bo_luc = '2026-01-01' WHERE lenh_chuyen_id IN (SELECT value FROM json_each(?))`).run(J);
    conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'xong' WHERE id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id IN (SELECT value FROM json_each(?)))`).run(J);
    xoaNho();
    tuyenChinh.dongBoViecChinh({ lenh: [ls[1]] });   // lệnh KHÔNG neo → vẫn tìm ra khung của lô
    assert(get('SELECT progress FROM tasks WHERE id = ?', id).progress === 'done', `tự xong: ${JSON.stringify(tuyen.dungTuyenLo(P.admin, [tuyenChinh.tuyenCua('chuyen_lop', khung(nguon)[0].tuyen_khoa)])[0]?.buoc.map((b: any) => [b.khoa, b.trangThai, !!b.viec]))}`);
    const bp = get('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id = ?', ls[1]).id;
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ?`).run(bp);
    xoaNho();
    tuyenChinh.dongBoViecChinh({ baoPh: [bp] });
    assert(get('SELECT progress FROM tasks WHERE id = ?', id).progress === 'done', 'việc con mở lại kéo khung mở lại');
    /* Khung đã xong không vào "việc tôi đã làm". */
    conn.prepare(`UPDATE tasks SET progress = 'done', completed_at = ? WHERE id = ?`).run(TODAY, id);
    assert(!gv.viecTayXongCuaToi(P.mbManager.userId, addDays(TODAY, -7), TODAY).some((i: any) => i.id === id || String(i.key ?? '').endsWith(`:${id}`)), 'khung không ở việc tôi đã làm');
  }));

  check('N204-4 · ④ L16: việc con (Trao đổi với PH · Nhận thông tin · Bàn giao) có khungChinh = khung của lô', () => thu(() => {
    const { nguon, dich } = dung();
    const ls = ra(nguon, dich, [em(nguon), em(nguon)]);
    const k = khung(nguon)[0];
    const bp = get('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id = ?', ls[1]).id;
    const nt = get('SELECT viec_id AS id FROM viec_nhan_tin_dong WHERE lenh_id = ?', ls[1]).id;
    for (const [loai, id] of [['bao_ph', bp], ['nhan_tin', nt], ['ban_giao', nguon]] as const) {
      const x = gv.xemGiaoViec(P.mbManager, loai, id);
      assert(x.khungChinh?.id === k.id && x.khungChinh.ten === k.title, `${loai}: ${JSON.stringify(x.khungChinh)}`);
      /* N212: khối Tuyến của việc chính trên panel việc con — khoá tuyến khung (cùng khoá panel việc chính) + việc con giao tay, trong cùng câu. */
      assert(x.khungChinh.tuyen?.loai === 'chuyen_lop_lo' && x.khungChinh.tuyen.khoa === String(k.tuyen_khoa) && Array.isArray(x.khungChinh.con) && x.khungChinh.xong === false,
        `${loai}: ${JSON.stringify(x.khungChinh)}`);
    }
    /* N212: bước Trao đổi với PH gộp theo người giữ mang id MỌI việc của bước (`cung`) — panel việc nào trong nhóm cũng nhấn đúng bước. */
    const bps = (conn.prepare('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ls)) as { id: number }[]).map((r) => r.id);
    const tk = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop_lo', khoa: String(k.tuyen_khoa) });
    const cung = tk.buoc.filter((b: any) => b.viec?.loai === 'bao_ph').flatMap((b: any) => b.viec.cung ?? []);
    assert(bps.length === 2 && bps.every((x) => cung.includes(x)), `cung: ${JSON.stringify(cung)} / ${JSON.stringify(bps)}`);
    /* N212: việc con giao tay của khung → `cha.tuyen` = tuyến của khung (panel việc con vẽ Tuyến của việc chính, bước của mình nhấn). */
    const id = Number(mgmt.createMgmtTask(P.mbManager, { title: 'VC N212', parentTaskId: k.id, assigneeUserId: P.mbManager.userId }).id);
    const ct = mgmt.mgmtTaskDetail(P.mbManager, id);
    assert(ct.cha?.id === k.id && ct.cha.tuyen?.tuyen?.loai === 'chuyen_lop_lo' && ct.cha.tuyen.con.some((c: any) => c.id === id && c.ten === 'VC N212'), JSON.stringify(ct.cha));
    assert(gv.xemGiaoViec(P.mbManager, 'bao_ph', bp).khungChinh.con.some((c: any) => c.id === id), 'việc con giao tay là bước của Tuyến việc chính');
    /* N212 đo: cột tuyến việc chính nằm trong câu khungChinh sẵn có (0 câu thêm) — ghi số để PR so trước / sau. */
    const { soCauSql } = nc;
    const doCau = (fn: () => unknown) => { xoaNho(); const a0 = soCauSql(); fn(); return soCauSql() - a0; };
    console.log(`    [đo N212] xemGiaoViec bao_ph ${doCau(() => gv.xemGiaoViec(P.mbManager, 'bao_ph', bp))} câu · nhan_tin ${doCau(() => gv.xemGiaoViec(P.mbManager, 'nhan_tin', nt))} · ban_giao ${doCau(() => gv.xemGiaoViec(P.mbManager, 'ban_giao', nguon))} · mgmtTaskDetail con ${doCau(() => mgmt.mgmtTaskDetail(P.mbManager, id))}`);
  }));

  check('N204-5 · migration gom: lô có 3 việc chính (dữ liệu cũ mỗi em một việc) → giữ id nhỏ nhất, việc con chuyển sang, việc thừa không dấu vết xoá, có dấu vết Dừng hẳn; chạy lặp không đổi', () => thu(() => {
    const lan0: string[] = [];
    migratePrN204Khung(conn, lan0);
    assert(!lan0.length, `seed đã một khung mỗi lô: ${lan0.join(' | ')}`);
    const { nguon, dich } = dung();
    const ls = ra(nguon, dich, [em(nguon), em(nguon), em(nguon)]);
    const k = khung(nguon)[0];
    /* Dựng lại dạng cũ: chép khung cho lệnh 2, 3; việc 3 có lịch sử (dấu vết người); việc con tay dưới việc 2. */
    const cot = all(`SELECT name FROM pragma_table_info('tasks') WHERE name NOT IN ('id', 'code', 'tuyen_khoa')`).map((c) => c.name).join(', ');
    const chep = (lid: number, i: number) => Number(conn.prepare(`INSERT INTO tasks (code, tuyen_khoa, ${cot}) SELECT ?, ?, ${cot} FROM tasks WHERE id = ?`).run(`CV-K204-${i}`, lid, k.id).lastInsertRowid);
    const t2 = chep(ls[1], 2); const t3 = chep(ls[2], 3);
    const cot2 = all(`SELECT name FROM pragma_table_info('tasks') WHERE name NOT IN ('id', 'code', 'tuyen_loai', 'tuyen_khoa', 'parent_task_id')`).map((c) => c.name).join(', ');
    const con = Number(conn.prepare(`INSERT INTO tasks (code, parent_task_id, ${cot2}) SELECT 'CV-K204-C', ?, ${cot2} FROM tasks WHERE id = ?`).run(t2, k.id).lastInsertRowid);
    conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'title', 'a', 'b', NULL, ?, ?)`).run(t3, P.mbManager.userId, new Date().toISOString());
    const lan: string[] = [];
    migratePrN204Khung(conn, lan);
    assert(lan.length === 1 && /xoá 1 .*dừng 1/.test(lan[0]), lan.join(' | '));
    assert(!get('SELECT 1 FROM tasks WHERE id = ?', t2) && get('SELECT parent_task_id p FROM tasks WHERE id = ?', con).p === k.id, 'việc 2 xoá, việc con sang khung');
    const x3 = get('SELECT progress, tuyen_loai, stop_reason FROM tasks WHERE id = ?', t3);
    assert(x3.progress === 'stopped' && x3.tuyen_loai === null && /Gộp/.test(x3.stop_reason), JSON.stringify(x3));
    assert(khung(nguon).length === 1 && khung(nguon)[0].so_hv === 3, JSON.stringify(khung(nguon)));
    const lan2: string[] = [];
    migratePrN204Khung(conn, lan2);
    assert(!lan2.length, `lặp: ${lan2.join(' | ')}`);
  }));
}
