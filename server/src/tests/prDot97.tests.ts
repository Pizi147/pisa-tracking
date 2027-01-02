import fs from 'node:fs';
import path from 'node:path';

/**
 * Đợt 97 (N639): Nhân bản việc giao tay. `GET /mgmt-tasks/:id/nhan-ban` trả đủ bản nháp (việc chính + từng việc con), giao lại bằng đường tạo gộp sẵn có.
 * Giữ nguyên người theo dõi, người phụ trách, hạn và giờ; không chép Kết quả, bình luận, tiến độ. Mọi ca chạy trong giao dịch cuộn lại.
 */
export async function runPrDot97Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { ROOT } = await import('../db.ts');
  console.log('\nĐợt 97 · Nhân bản việc giao tay (N639)');

  const doc = (tep: string) => fs.readFileSync(path.join(ROOT, tep), 'utf8');
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const het = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): { ma: number; chu: string } => { try { xoaNho(); fn(); return { ma: 200, chu: '' }; } catch (e: any) { return { ma: e?.status ?? 500, chu: String(e?.message) }; } finally { xoaNho(); } };
  const ql = P.mbManager;
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const tk = (ten: string, role = 'consultant', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot97.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot97-${ten}`, fullName: `D97 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const ai = (u: any) => { xoaNho(); return loadPrincipal(u.userId); };
  const nghi = (u: any) => { conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u.userId); xoaNho(); };
  const tep = (viec: number, url: string, khoi: string | null, boi: number) => Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi)
      VALUES ('task', ?, 'file', ?, ?, 'image/png', 10, ?, '2026-01-01T00:00:00.000Z', ?)`).run(viec, url, url.split('/').pop(), boi, khoi).lastInsertRowid);
  const conCua = (id: number) => het('SELECT id, title FROM tasks WHERE parent_task_id = ? ORDER BY id', id).map((x) => x.id as number);
  const ids = (ds: any[]) => ds.map((x) => x.id as number).sort((a, b) => a - b);
  const nhap = (u: any, id: number) => { xoaNho(); return mg.nhanBanMgmt(ai(u), id); };
  /** Web gửi gì khi bấm Giao việc mà không sửa gì (`FormNhap`). */
  const phan = (v: any) => ({ title: v.ten, assigneeUserId: v.nguoi?.id ?? null, due: v.han, gio: v.gio, khan: v.khan, note: v.moTa, theoDoiIds: v.theo.map((x: any) => x.id),
    lap: v.lap, classId: v.lop?.id ?? null, studentIds: v.hv.map((x: any) => x.id), tepTu: v.tep.map((x: any) => x.id) });
  const giao = (u: any, n: any, them: object = {}) => { xoaNho(); return mg.createMgmtTask(ai(u), { ...phan(n), hangMuc: n.hangMuc, groupId: n.groupId, viecCon: n.con.map(phan), cuaApi: true, ...them }); };
  /** Mọi trường được giữ nguyên của một việc, đọc thẳng từ DB. */
  const chup = (id: number, boi: number) => {
    const r = mot('SELECT title, note, assignee_user_id, due_date, hang_muc, group_id, class_id, lap_kieu, lap_ngay, branch_id FROM tasks WHERE id = ?', id);
    return JSON.stringify({ ...r, gio: mot(`SELECT gio FROM viec_han_gio WHERE loai = 'van_hanh' AND ref_id = ?`, id)?.gio ?? null, khan: !!mot(`SELECT 1 AS x FROM viec_khan WHERE loai = 'van_hanh' AND ref_id = ?`, id),
      theo: het(`SELECT user_id AS id FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id != ?`, id, boi).map((x) => x.id).sort(), hv: het('SELECT student_id AS id FROM task_students WHERE task_id = ?', id).map((x) => x.id).sort(),
      tep: het(`SELECT url, khoi FROM attachments WHERE owner_type = 'task' AND owner_id = ? AND khoi IS NOT 'ket_qua' ORDER BY id`, id) });
  };
  /** Việc đủ mọi ô: 3 việc con mỗi việc một người, có giờ, theo dõi, lớp, HV, lặp, khẩn, tệp. */
  const dung = () => {
    const a = tk('a'), b = tk('b'), c = tk('c'), d = tk('d'), e = tk('e');
    const lop = mot(`SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'active' AND (SELECT COUNT(*) FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = c.id AND e.status = 'active' AND s.status = 'active') >= 3 LIMIT 1`, MB).id as number;
    const hv = het(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 3`, lop).map((x) => x.id as number);
    const nhom = mg.taoNhom(ql, { ten: 'D97 loại', branchId: MB, hangMuc: 'bao-ph' }).rows.find((g: any) => g.ten === 'D97 loại').id as number;
    const v = mg.createMgmtTask(ql, { title: 'Chuẩn bị họp', note: '**Kê bàn**', assigneeUserId: a.userId, due: addDays(TODAY, 6), gio: '14:30', khan: true, theoDoiIds: [d.userId, e.userId], hangMuc: 'bao-ph', groupId: nhom,
      classId: lop, studentIds: hv, lap: { kieu: 'thang', ngay: [15] }, viecCon: [
        { title: 'In tài liệu', note: 'Hai mặt', assigneeUserId: b.userId, due: addDays(TODAY, 3), gio: '09:00', theoDoiIds: [e.userId] },
        { title: 'Gửi thư mời', assigneeUserId: c.userId, due: addDays(TODAY, 4), khan: true, studentIds: [hv[0]] },
        { title: 'Đặt phòng', assigneeUserId: d.userId, due: addDays(TODAY, 5), gio: '16:45', lap: { kieu: 'tuan', ngay: [2] } },
      ] }).id as number;
    const con = conCua(v);
    tep(v, 'kho/d97-de.pdf', null, ql.userId); tep(v, 'kho/d97-anh.png', 'mo_ta', ql.userId); tep(con[1], 'kho/d97-thu.pdf', null, ql.userId);
    return { a, b, c, d, e, lop, hv, v, con };
  };

  check('D97-1 · chép đủ: bản mới giống bản gốc từng trường, cả 3 việc con (người, hạn, giờ, theo dõi, Khẩn, lặp, lớp, HV, tệp, ảnh trong Mô tả); người giao mới = người bấm', () => thu(() => {
    const x = dung();
    const n = nhap(ql, x.v), moi = giao(ql, n).id as number, con = conCua(moi);
    assert(n.boQua === 0 && !n.daNghi.length && !n.boKhac.length && n.cha === null, `không bỏ gì: ${JSON.stringify([n.boQua, n.daNghi, n.boKhac])}`);
    assert(chup(moi, ql.userId) === chup(x.v, ql.userId), `việc chính\n ${chup(moi, ql.userId)}\n ${chup(x.v, ql.userId)}`);
    assert(con.length === 3, `3 việc con, có ${con.length}`);
    con.forEach((id, i) => assert(chup(id, ql.userId) === chup(x.con[i], ql.userId), `việc con ${i + 1}\n ${chup(id, ql.userId)}\n ${chup(x.con[i], ql.userId)}`));
    /* Người khác nhân bản: người giao của bản mới là người bấm, người giao gốc thành người theo dõi. */
    const m2 = giao(x.d, nhap(x.d, x.v)).id as number;
    assert(mot('SELECT created_by AS u FROM tasks WHERE id = ?', m2).u === x.d.userId, 'người giao = người bấm');
    for (const [moi2, cu] of [[m2, x.v], ...conCua(m2).map((id, i) => [id, x.con[i]])] as [number, number][]) {
      const theo = (id: number) => het(`SELECT user_id AS id FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ?`, id).map((r) => r.id as number);
      const pt = mot('SELECT assignee_user_id AS u FROM tasks WHERE id = ?', cu).u;
      assert(theo(cu).every((u) => theo(moi2).includes(u)) && theo(moi2).every((u) => theo(cu).includes(u) || u === x.d.userId), `theo dõi ${cu} → ${moi2}: ${theo(cu)} | ${theo(moi2)}`);
      assert(mot('SELECT assignee_user_id AS u FROM tasks WHERE id = ?', moi2).u === pt, 'người phụ trách giữ');
    }
  }));

  check('D97-2 · không chép Kết quả (chữ, ảnh, tệp người làm đính), bình luận, tiến độ, đề nghị hạn; việc con đã xong, đã dừng vẫn chép và về chưa làm', () => thu(() => {
    const x = dung();
    tep(x.v, 'kho/d97-kq.png', 'ket_qua', x.a.userId); tep(x.v, 'kho/d97-bai-lam.pdf', null, x.a.userId);
    conn.prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('van_hanh', ?, 'Đã họp', ?, '2026-01-01')`).run(x.v, x.a.userId);
    mg.updateMgmtTask(ai(x.b), x.con[0], { progress: 'done' });
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'cũ' WHERE id = ?`).run(x.con[1]);
    mg.updateMgmtTask(ai(x.a), x.v, { progress: 'done' });
    const n = nhap(ql, x.v);
    assert(n.tep.map((r: any) => r.displayName).join() === 'd97-de.pdf,d97-anh.png', `tệp nháp: ${n.tep.map((r: any) => r.displayName)}`);
    assert(n.khan === true, 'Khẩn của việc đã xong vẫn chép');
    const moi = giao(ql, n).id as number;
    assert(het('SELECT progress FROM tasks WHERE id = ?1 OR parent_task_id = ?1', moi).every((r) => r.progress === 'not_started') && conCua(moi).length === 3, 'mọi việc của bản mới chưa làm');
    assert(!mot(`SELECT 1 AS x FROM viec_ket_qua WHERE loai = 'van_hanh' AND ref_id = ?`, moi) && !mot('SELECT 1 AS x FROM task_updates WHERE task_id = ?', moi), 'không Kết quả, không lần cập nhật');
    /* API gửi thẳng id tệp Kết quả: không chép. */
    const kq = mot(`SELECT id FROM attachments WHERE url = 'kho/d97-kq.png'`).id;
    const m3 = mg.createMgmtTask(ql, { title: 'X', assigneeUserId: x.a.userId, due: addDays(TODAY, 2), tepTu: [kq] }).id;
    assert(!mot(`SELECT 1 AS x FROM attachments WHERE owner_type = 'task' AND owner_id = ?`, m3), 'tệp của ô Kết quả không chép');
  }));

  check('D97-3 · hạn đã qua giữ đúng ngày giờ; lặp ngày / tuần / tháng thành chuỗi mới, bản kỳ sau không sinh ra đã quá hạn', () => thu(() => {
    const a = tk('a');
    for (const [lap, ky] of [[{ kieu: 'tuan', ngay: [1, 2, 3, 4, 5, 6, 7] }, 1], [{ kieu: 'tuan', ngay: [((new Date(`${addDays(TODAY, 7)}T00:00:00Z`).getUTCDay() + 6) % 7) + 1] }, 7], [{ kieu: 'thang', ngay: [Number(addDays(TODAY, 5).slice(8))] }, 5]] as [any, number][]) {
      const v = mg.createMgmtTask(ql, { title: `Lặp ${ky}`, assigneeUserId: a.userId, due: TODAY, gio: '08:00', lap }).id;
      const cu = addDays(TODAY, -40);
      conn.prepare('UPDATE tasks SET due_date = ?, lap_ky = ?, created_at = ? WHERE id = ?').run(cu, addDays(TODAY, -42), `${addDays(TODAY, -42)}T00:00:00.000Z`, v);
      conn.prepare(`UPDATE viec_han_gio SET ngay = ? WHERE loai = 'van_hanh' AND ref_id = ?`).run(cu, v); xoaNho();
      const n = nhap(ql, v);
      assert(n.han === cu && n.gio === '08:00' && JSON.stringify(n.lap) === JSON.stringify(lap), `nháp giữ hạn, giờ, lặp: ${JSON.stringify([n.han, n.gio, n.lap])}`);
      const moi = giao(ql, n).id;
      const r = mot('SELECT due_date, lap_goc_id, lap_ky FROM tasks WHERE id = ?', moi);
      assert(r.due_date === cu && r.lap_goc_id === null && r.lap_ky === TODAY, `chuỗi mới tính từ hôm nay: ${JSON.stringify(r)}`);
      conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(moi);   // chuỗi dày chỉ sinh khi bản trước đã xong
      mg.taoViecLap(addDays(TODAY, ky));
      const ban = mot('SELECT due_date FROM tasks WHERE lap_goc_id = ?', moi);
      assert(ban && ban.due_date >= addDays(TODAY, ky), `bản kỳ ${ky} ngày: hạn ${ban?.due_date}, kỳ ${addDays(TODAY, ky)}`);
    }
  }));

  check('D97-4 · nhân bản một bản kỳ của chuỗi lặp: lấy lịch lặp của chuỗi; chuỗi đã Dừng lặp thì không lặp; bản kỳ của việc con lặp không chép thêm', () => thu(() => {
    const a = tk('a'), thu7 = ((new Date(`${addDays(TODAY, 7)}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
    const g = mg.createMgmtTask(ql, { title: 'Tuần', assigneeUserId: a.userId, due: addDays(TODAY, 1), lap: { kieu: 'tuan', ngay: [thu7] }, viecCon: [{ title: 'Con thường', assigneeUserId: a.userId, due: addDays(TODAY, 1) }] }).id;
    const cha = mg.createMgmtTask(ql, { title: 'Dự án', assigneeUserId: a.userId, due: addDays(TODAY, 60), viecCon: [{ title: 'Con lặp', assigneeUserId: a.userId, due: addDays(TODAY, 1), lap: { kieu: 'tuan', ngay: [thu7] } }] }).id;
    mg.taoViecLap(addDays(TODAY, 7));
    const ban = mot('SELECT id FROM tasks WHERE lap_goc_id = ? AND parent_task_id IS NULL', g).id;
    const n = nhap(ql, ban);
    assert(n.lap?.ngay?.[0] === thu7 && n.con.length === 1 && n.con[0].ten === 'Con thường', `bản kỳ: ${JSON.stringify([n.lap, n.con.length])}`);
    assert(conCua(cha).length === 2, 'việc con lặp đã sinh một bản');
    const m = nhap(ql, cha);
    assert(m.con.length === 1 && m.con[0].lap?.ngay?.[0] === thu7, `việc con lặp chép một lần, kèm lịch: ${JSON.stringify(m.con.map((x: any) => [x.ten, x.lap]))}`);
    mg.dungLap(ql, g, true);
    assert(nhap(ql, g).lap === null, 'chuỗi đã Dừng lặp → không lặp');
  }));

  check('D97-5 · ai bấm được: người giao, người phụ trách, người chỉ theo dõi, người giữ việc con, Head, Quản trị; người ngoài 403 không lộ tên; việc máy sinh 400; việc không còn 404', () => thu(() => {
    const x = dung(), ngoai = tk('ngoai');
    for (const u of [ql, x.a, x.e, x.b, P.admin]) { const r = loi(() => mg.nhanBanMgmt(ai(u), x.v)); assert(r.ma === 200, `${u.fullName}: ${r.ma} ${r.chu}`); xoaNho(); assert(mg.mgmtTaskDetail(ai(u), x.v).viewer.canNhanBan === true, `${u.fullName}: có mục Nhân bản`); }
    const r = loi(() => mg.nhanBanMgmt(ai(ngoai), x.v));
    assert(r.ma === 403 && !r.chu.includes('Chuẩn bị họp'), `người ngoài: ${r.ma} ${r.chu}`);
    /* Cổng khu Công việc dùng cùng cửa xem (`coQuyenTheoViec`). */
    xoaNho(); assert(mg.coQuyenTheoViec(ai(ngoai), x.v) === false && mg.coQuyenTheoViec(ai(x.e), x.v) === true, 'cổng khu Công việc');
    conn.prepare(`UPDATE tasks SET source_type = 'tuyen', tuyen_loai = 'chuyen_lop', tuyen_khoa = 0 WHERE id = ?`).run(x.v);
    const may = loi(() => mg.nhanBanMgmt(ql, x.v));
    assert(may.ma === 400, `việc máy sinh: ${may.ma} ${may.chu}`);
    assert(loi(() => mg.nhanBanMgmt(ql, 99_999_999)).ma === 404, 'không có việc → 404');
  }));

  check('D97-6 · người đã nghỉ ở cả ba chỗ: phụ trách để trống, theo dõi bỏ ra, trả tên trong `daNghi` (mỗi người một lần)', () => thu(() => {
    const x = dung();
    nghi(x.a); nghi(x.c); nghi(x.e);
    const n = nhap(ql, x.v);
    assert(n.nguoi === null && n.con[1].nguoi === null && n.con[0].nguoi?.id === x.b.userId, `phụ trách: ${JSON.stringify([n.nguoi, n.con.map((c: any) => c.nguoi)])}`);
    assert(!ids(n.theo).includes(x.e.userId) && !ids(n.con[0].theo).includes(x.e.userId) && ids(n.theo).includes(x.d.userId), 'theo dõi bỏ người nghỉ');
    assert([...n.daNghi].sort().join() === 'D97 A,D97 C,D97 E', `daNghi: ${n.daNghi}`);
  }));

  check('D97-7 · thứ không gắn lại được thì bỏ và nói ra (`boKhac`): HV đã rời lớp của việc, lớp người bấm không xem được, Loại việc đã ẩn; giao lại không bị từ chối', () => thu(() => {
    const x = dung();
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?`).run(TODAY, x.hv[2], x.lop);
    conn.prepare('UPDATE task_groups SET an = 1 WHERE id = (SELECT group_id FROM tasks WHERE id = ?)').run(x.v);
    const ten = mot('SELECT full_name AS t FROM students WHERE id = ?', x.hv[2]).t as string;
    const n = nhap(ql, x.v);
    assert(ids(n.hv).join() === ids(x.hv.slice(0, 2).map((id) => ({ id }))).join() && n.lop?.id === x.lop && n.groupId === null && n.hangMuc === 'bao-ph', `còn: ${JSON.stringify([n.hv, n.lop, n.groupId])}`);
    assert(n.boKhac.includes(ten) && n.boKhac.includes('D97 loại') && n.boKhac.length === 2, `nói ra: ${n.boKhac}`);
    assert(loi(() => giao(ql, n)).ma === 200, 'giao lại được');
    /* Người chi nhánh khác chỉ theo dõi: không gắn được lớp, HV của chi nhánh này, vẫn nhân bản được. */
    const xa = tk('xa', 'consultant', 'CP');
    mg.editMgmtTask(ql, x.v, { theoDoiIds: [xa.userId, x.d.userId, x.e.userId] });
    const m = nhap(xa, x.v);
    assert(m.lop === null && m.hv.length === 0 && m.boKhac.length >= 3, `người chi nhánh khác: ${JSON.stringify([m.lop, m.hv, m.boKhac])}`);
    const r = loi(() => giao(xa, m));
    assert(r.ma === 200, `giao: ${r.ma} ${r.chu}`);
  }));

  check('D97-8 · tệp: chép cùng khoá kho, giữ ô của ảnh; tệp của việc người bấm không xem được → 403 (việc chính và việc con); xoá bản mới không đụng tệp bản gốc; quá trần → 400', () => thu(() => {
    const x = dung(), ngoai = tk('ngoai');
    const t1 = mot(`SELECT id FROM attachments WHERE url = 'kho/d97-thu.pdf'`).id as number;
    const co = { title: 'Lấy', assigneeUserId: ngoai.userId, due: addDays(TODAY, 2) };
    assert(loi(() => mg.createMgmtTask(ai(ngoai), { ...co, tepTu: [t1] })).ma === 403, 'việc chính → 403');
    assert(loi(() => mg.createMgmtTask(ai(ngoai), { ...co, viecCon: [{ ...co, tepTu: [t1] }] })).ma === 403, 'việc con → 403');
    assert(loi(() => mg.createMgmtTask(ql, { ...co, viecCon: [{ ...co, tepTu: [99_999_999] }] })).ma === 400, 'tệp không có → 400');
    assert(loi(() => mg.createMgmtTask(ql, { ...co, viecCon: [{ ...co, tepTu: 'x' }] })).ma === 400, 'sai dạng → 400');
    assert(loi(() => mg.createMgmtTask(ql, { ...co, tepTu: Array(21).fill(t1) })).ma === 400, 'quá 20 tệp → 400');
    const moi = giao(ql, nhap(ql, x.v)).id as number;
    for (const id of conCua(moi)) mg.xoaViec(ql, id, true);
    mg.xoaViec(ql, moi, true);
    assert(!mot('SELECT 1 AS x FROM tasks WHERE id = ?', moi) && het(`SELECT 1 FROM attachments WHERE owner_type = 'task' AND owner_id IN (?,?)`, x.v, x.con[1]).length === 3 && conCua(x.v).length === 3, 'Hoàn tác: bản gốc còn nguyên');
  }));

  check('D97-9 · nhân bản một việc con: việc con mới của cùng việc chính; người không thêm được việc con ở đó ra một việc riêng, sửa được trước và sau khi giao', () => thu(() => {
    const x = dung();
    const n = nhap(x.b, x.con[0]);
    assert(n.cha?.ten === 'Chuẩn bị họp' && n.con.length === 0 && n.nguoi.id === x.b.userId, `nháp việc con: ${JSON.stringify(n.cha)}`);
    xoaNho(); assert(mg.mgmtTaskDetail(ai(x.b), x.con[0]).viewer.canNhanBan === true, 'người giữ việc con: có mục');
    /* Chủ SP 02/01: ai cũng nhân bản được. Người chỉ theo dõi việc con: ra việc riêng, không chen vào việc chính. */
    for (const vai of ['consultant', 'teacher', 'scheduler', 'office_admin', 'cx']) {
      const u = tk(`td-${vai}`, vai);
      conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', NULL, '2026-01-01T00:00:00.000Z')`).run(x.con[0], u.userId);
      xoaNho(); const nut = mg.mgmtTaskDetail(ai(u), x.con[0]).viewer, r = nhap(u, x.con[0]);
      assert(nut.canNhanBan === true && (r.cha === null) === !nut.canThemCon, `${vai}: ${JSON.stringify([nut.canNhanBan, nut.canThemCon, r.cha])}`);
      if (nut.canThemCon) continue;
      const truoc = conCua(x.v).length, rieng = giao(u, { ...r, ten: 'Đã đổi tên', han: addDays(TODAY, 9) }).id;
      const d = mot('SELECT title, parent_task_id AS cha, cha_loai AS l, due_date AS han, assignee_user_id AS u, created_by AS giao FROM tasks WHERE id = ?', rieng);
      assert(d.title === 'Đã đổi tên' && d.cha === null && d.l === null && d.han === addDays(TODAY, 9) && d.u === x.b.userId && d.giao === u.userId && conCua(x.v).length === truoc, `${vai}: việc riêng ${JSON.stringify(d)}`);
      xoaNho(); mg.editMgmtTask(ai(u), rieng, { title: 'Sửa tiếp', due: addDays(TODAY, 11), assigneeUserId: x.c.userId } as any);
      const s = mot('SELECT title, due_date AS han, assignee_user_id AS u FROM tasks WHERE id = ?', rieng);
      assert(s.title === 'Sửa tiếp' && s.han === addDays(TODAY, 11) && s.u === x.c.userId, `${vai}: sửa sau khi giao ${JSON.stringify(s)}`);
    }
    const moi = mg.createMgmtTask(ai(x.b), { ...phan(n), parentTaskId: x.con[0], cuaApi: true }).id;
    const r = mot('SELECT parent_task_id AS cha, due_date, assignee_user_id AS u FROM tasks WHERE id = ?', moi);
    assert(r.cha === x.v && r.due_date === addDays(TODAY, 3) && r.u === x.b.userId, `gắn việc chính: ${JSON.stringify(r)}`);
    /* Việc con giao tay của việc máy sinh (`cha_loai`). */
    const em = x.hv[0];
    conn.prepare(`UPDATE tasks SET parent_task_id = NULL, cha_loai = 'xu_ly', cha_id = ? WHERE id = ?`).run(em, x.con[1]); xoaNho();
    const m = nhap(ql, x.con[1]);
    const m2 = mg.createMgmtTask(ql, { ...phan(m), parentTaskId: x.con[1], cuaApi: true }).id;
    const r2 = mot('SELECT parent_task_id AS p, cha_loai AS l, cha_id AS i FROM tasks WHERE id = ?', m2);
    assert(m.cha !== null && r2.p === null && r2.l === 'xu_ly' && r2.i === em, `việc con của việc máy: ${JSON.stringify([m.cha, r2])}`);
  }));

  check('D97-10 · mỗi người nhận một tin cho một lần giao; mở nháp không tạo gì, không tin; gửi lại cùng khoá ra một việc; việc tự giao', () => thu(() => {
    const a = tk('a'), b = tk('b');
    const v = mg.createMgmtTask(ql, { title: 'Họp', assigneeUserId: a.userId, due: addDays(TODAY, 3), theoDoiIds: [b.userId], viecCon: [
      { title: 'c1', assigneeUserId: a.userId, due: addDays(TODAY, 2) }, { title: 'c2', assigneeUserId: b.userId, due: addDays(TODAY, 2) }, { title: 'c3', assigneeUserId: b.userId, due: addDays(TODAY, 2) }] }).id;
    const moc = () => mot('SELECT COALESCE(MAX(id), 0) AS m FROM notifications').m as number, dem = (u: number, tu: number) => mot('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND id > ?', u, tu).n as number;
    const viec = () => mot('SELECT COUNT(*) AS n FROM tasks').n as number;
    const tu = moc(), truoc = viec(), n = nhap(ql, v);
    assert(moc() === tu && viec() === truoc, 'mở nháp: không tin, không việc');
    const x = giao(ql, n, { idempotencyKey: 'dot97-hai-lan' }).id;
    assert(giao(ql, n, { idempotencyKey: 'dot97-hai-lan' }).id === x && viec() === truoc + 4, 'bấm hai lần ra một việc');
    assert(dem(a.userId, tu) === 1 && dem(b.userId, tu) === 1, `tin: a ${dem(a.userId, tu)}, b ${dem(b.userId, tu)}`);
    const rieng = mg.createMgmtTask(a, { title: 'Riêng', assigneeUserId: a.userId, due: addDays(TODAY, 2) }).id, m = nhap(a, rieng);
    assert(m.nguoi.id === a.userId && !ids(m.theo).includes(a.userId), 'việc tự giao: người phụ trách là mình, không tự theo dõi');
    const moi = giao(a, m).id;
    assert(gv.viecGiaoChoToi(ai(a), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt:${moi}` && it.tuGiao), 'bản mới vẫn là việc riêng');
  }));

  check('D97-11 · trên 20 việc con: nháp trả đủ, không cắt lặng; giao cả 21 → 400', () => thu(() => {
    const a = tk('a');
    const v = mg.createMgmtTask(ql, { title: 'Nhiều', assigneeUserId: a.userId, due: addDays(TODAY, 3), viecCon: Array.from({ length: 20 }, (_, i) => ({ title: `c${i}`, assigneeUserId: a.userId, due: addDays(TODAY, 2) })) }).id;
    mg.createMgmtTask(ql, { title: 'c20', parentTaskId: v, assigneeUserId: a.userId, due: addDays(TODAY, 2) });
    const n = nhap(ql, v);
    assert(n.con.length === 21, `nháp: ${n.con.length}`);
    assert(loi(() => giao(ql, n)).chu.includes('Tối đa 20 việc con'), 'giao 21 → báo rõ');
  }));

  check('D97-12 · Admin xem việc nhờ danh sách Đã xong (không quản, không theo dõi): nhân bản được, việc con không xem được thì bỏ và đếm ở `boQua`, không lộ tên', () => thu(() => {
    const x = dung(), ad = tk('ad', 'office_admin');
    mg.updateMgmtTask(ai(x.b), x.con[0], { progress: 'done' }); mg.updateMgmtTask(ai(x.a), x.v, { progress: 'done' });
    xoaNho(); assert(mg.mgmtTaskDetail(ai(ad), x.v).viewer.canNhanBan === true, 'có mục Nhân bản');
    const n = nhap(ad, x.v);
    assert(n.con.length + n.boQua === 3 && n.boQua > 0, `còn ${n.con.length}, bỏ ${n.boQua}`);
    assert(!JSON.stringify(n).includes('Gửi thư mời') && !JSON.stringify(n).includes('Đặt phòng'), 'không lộ tên việc con');
  }));

  check('D97-13 · web: gỡ ảnh, tệp có sẵn ở nháp không gọi xoá ở máy chủ; giao bản nhân bản gửi `tepTu`, không tải lại; hướng dẫn nói tới Nhân bản', () => {
    const w = doc('web/src/modules/worklist/PanelViecNhap.tsx'), h = doc('shared/huongDan/chung.ts');
    assert(/go: async \(r: TepO\) => setAnhSan\(/.test(w), 'gỡ ảnh: chỉ bỏ khỏi nháp');
    assert(w.includes('tepTu: [...anhSan.map((x) => x.id), ...idTepSan(tep)]') && w.includes('tepTu: idTepSan(tepCon[c.k] ?? [])'), 'gửi id tệp của việc chính và từng việc con');
    assert(doc('web/src/ui/TepCho.tsx').includes("m.xong || m.kind === 'san'"), 'tệp có sẵn không tải lại');
    assert(h.includes('<b>Nhân bản</b>'), 'thẻ Giao việc');
  });
}
