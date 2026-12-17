/**
 * PHÉP KIỂM N226 (chủ SP 15/12, overhaul việc tay — 01-thiet-ke mục 5, 6, 8; PR máy chủ):
 *  L-VT1 mọi vai giao việc tay (chi nhánh chung với người nhận) · L-VT3 tự giao chỉ mình thấy · L-VT4 Tên · Người nhận · Hạn bắt buộc ·
 *  người giao = người tạo, cố định (người chuyển không đổi hạn) · tạo gộp việc con (một chuông mỗi người) · Nhân bản tệp ·
 *  Hạng mục ⊃ Loại việc · L-VT5 lặp việc con / chuỗi dày / mất vai · L-VT2 đề nghị hạn → người giao duyệt (không vào hộp Head).
 * Mọi ca chạy trong giao dịch cuộn lại.
 */
export async function runPrN226Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const dn: any = await import('../worklist/deNghiHan.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const tn: any = await import('../platform/timNguoi.ts');
  console.log('\nN226 · việc tay: mọi vai giao, người giao cố định, tạo gộp, nhân bản, hạng mục, lặp, đề nghị hạn → người giao');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown) => { try { xoaNho(); fn(); return ''; } catch (e: any) { return String(e.message); } finally { xoaNho(); } };
  const ql = P.mbManager;
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let soTk = 0;
  /** Tài khoản thử (trong giao dịch cuộn lại) — một vai ở một chi nhánh. */
  const tk = (ten: string, role = 'consultant', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n226.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n226-${ten}`, fullName: `N226 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const ai = (u: any) => { xoaNho(); return loadPrincipal(u.userId); };
  const han = (id: number) => mot('SELECT due_date FROM tasks WHERE id = ?', id).due_date as string | null;
  const chuong = (uid: number, tu: number) => (mot('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND id > ?', uid, tu).n as number);
  const moc = () => (mot('SELECT COALESCE(MAX(id), 0) AS m FROM notifications').m as number);

  check('N226-1 · L-VT1 + L-VT4: TVV giao việc tay cho TVV cùng chi nhánh (chi nhánh máy tự lấy); thiếu người nhận / hạn → 400; không chung chi nhánh → 400', () => thu(() => {
    const a = tk('a'); const b = tk('b'); const ngoai = tk('ngoai', 'consultant', 'CP');
    assert(loiCua(() => mg.createMgmtTask(a, { title: 'Gọi PH', due: addDays(TODAY, 3) })).includes('Chọn người nhận'), 'thiếu người nhận → 400');
    assert(loiCua(() => mg.createMgmtTask(a, { title: 'Gọi PH', assigneeUserId: b.userId })).includes('Chọn hạn'), 'thiếu hạn → 400');
    assert(loiCua(() => mg.createMgmtTask(a, { title: 'Gọi PH', assigneeUserId: ngoai.userId, due: addDays(TODAY, 3) })).includes('không cùng chi nhánh'), 'khác chi nhánh → 400');
    /* PR giao diện N226: lượt qua API (`cuaApi`, POST /mgmt-tasks) bắt cả Head (người quản lý Vận hành) — form cũ cho tạo việc chưa giao đã gỡ. */
    assert(loiCua(() => mg.createMgmtTask(ql, { title: 'Việc Head', due: addDays(TODAY, 3), cuaApi: true })).includes('Chọn người nhận'), 'Head qua API thiếu người nhận → 400');
    assert(loiCua(() => mg.createMgmtTask(ql, { title: 'Việc Head', assigneeUserId: b.userId, cuaApi: true })).includes('Chọn hạn'), 'Head qua API thiếu hạn → 400');
    const v = mg.createMgmtTask(a, { title: 'Gọi PH', assigneeUserId: b.userId, due: addDays(TODAY, 3) });
    const r = mot('SELECT branch_id, created_by, assignee_user_id FROM tasks WHERE id = ?', v.id);
    assert(r.branch_id === MB && r.created_by === a.userId && r.assignee_user_id === b.userId, `việc ghi: ${JSON.stringify(r)}`);
    assert(gv.viecGiaoChoToi(ai(b), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt:${v.id}`), 'người nhận thấy dòng trong Công việc');
    assert(ma(() => mg.mgmtTaskDetail(ai(a), v.id)) === 200, 'người giao mở được chi tiết');
  }));

  check('N226-2 · L-VT3: việc tự giao chỉ người đó thấy — Head không thấy ở "Tất cả" / bảng / chi tiết', () => thu(() => {
    const a = tk('tg');
    const v = mg.createMgmtTask(a, { title: 'Việc riêng', assigneeUserId: a.userId, due: addDays(TODAY, 2) });
    const cua = gv.viecGiaoChoToi(ai(a), { today: TODAY, vanHanh: true }).find((it: any) => it.key === `mgmt:${v.id}`);
    assert(cua?.tuGiao === true, 'chính người đó thấy, cờ tuGiao');
    assert(!gv.viecGiaoChoToi(ql, { today: TODAY, vanHanh: true, tatCa: true }).some((it: any) => it.key === `mgmt:${v.id}`), 'Head "Tất cả": không có');
    assert(!mg.listMgmtTasks(ql, {}).rows.some((x: any) => x.id === v.id), 'bảng Vận hành của Head: không có');
    assert(ma(() => mg.mgmtTaskDetail(ql, v.id)) === 403, 'Head mở chi tiết: 403');
  }));

  check('N226-3 · người giao = người tạo, cố định: người nhận chuyển việc → không thành người giao (không đổi hạn); người tạo đổi hạn thẳng', () => thu(() => {
    const giao = tk('giao'); const a = tk('ca'); const b = tk('cb');
    const v = mg.createMgmtTask(giao, { title: 'Việc chuyển', assigneeUserId: a.userId, due: addDays(TODAY, 5) });
    mg.editMgmtTask(ai(a), v.id, { assigneeUserId: b.userId });
    assert(mot('SELECT assignee_user_id FROM tasks WHERE id = ?', v.id).assignee_user_id === b.userId, 'đã chuyển cho b');
    assert(ma(() => mg.editMgmtTask(ai(a), v.id, { due: addDays(TODAY, 9) })) === 403, 'người chuyển đổi hạn → 403');
    const db_ = mg.mgmtTaskDetail(ai(b), v.id).viewer;
    assert(db_.deNghiHan === true && db_.canSuaHan === false, `người nhận mới chỉ đề nghị: ${JSON.stringify([db_.deNghiHan, db_.canSuaHan])}`);
    mg.editMgmtTask(ai(giao), v.id, { due: addDays(TODAY, 7) });
    assert(han(v.id) === addDays(TODAY, 7), 'người tạo đổi hạn thẳng');
  }));

  check('N226-4 · tạo gộp: việc chính + 2 việc con cùng giao dịch, một chuông mỗi người nhận; quá trần / việc con thiếu hạn → 400, không ghi gì', () => thu(() => {
    const a = tk('ga'); const b = tk('gb');
    const tu = moc();
    const v = mg.createMgmtTask(ql, { title: 'Chuẩn bị họp PH', assigneeUserId: a.userId, due: addDays(TODAY, 6), viecCon: [
      { title: 'In tài liệu', assigneeUserId: a.userId, due: addDays(TODAY, 4) },
      { title: 'Gửi thư mời', assigneeUserId: b.userId, due: addDays(TODAY, 3) },
      { title: 'Đặt phòng', assigneeUserId: a.userId, due: addDays(TODAY, 2) },
    ] });
    const con = conn.prepare('SELECT title, assignee_user_id, due_date FROM tasks WHERE parent_task_id = ? ORDER BY id').all(v.id) as any[];
    assert(con.length === 3 && con[1].assignee_user_id === b.userId && con[1].due_date === addDays(TODAY, 3), `việc con: ${JSON.stringify(con)}`);
    assert(chuong(a.userId, tu) === 1, `a nhận đúng 1 chuông, có ${chuong(a.userId, tu)}`);
    assert(chuong(b.userId, tu) === 1, `b nhận đúng 1 chuông, có ${chuong(b.userId, tu)}`);
    const dem = () => mot('SELECT COUNT(*) AS n FROM tasks').n as number;
    const truoc = dem();
    assert(ma(() => mg.createMgmtTask(ql, { title: 'X', assigneeUserId: a.userId, due: addDays(TODAY, 2),
      viecCon: Array.from({ length: 21 }, (_, i) => ({ title: `c${i}`, assigneeUserId: a.userId, due: addDays(TODAY, 1) })) })) === 400, 'quá 20 việc con → 400');
    assert(ma(() => mg.createMgmtTask(ql, { title: 'X', assigneeUserId: a.userId, due: addDays(TODAY, 2), viecCon: [{ title: '', assigneeUserId: b.userId }] })) === 400, 'việc con thiếu tên → 400');   // N273 c16: thiếu người / hạn thì lấy theo việc chính (prN273d)
    assert(dem() === truoc, 'lô lỗi không để lại việc chính dở');
  }));

  check('N226-5 · Nhân bản: chép tệp của việc nguồn (cùng url); người không xem được việc nguồn → 403', () => thu(() => {
    const a = tk('na'); const ngoai = tk('nn');
    const nguon = mg.createMgmtTask(ql, { title: 'Nguồn', assigneeUserId: a.userId, due: addDays(TODAY, 3) });
    const tid = Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at)
      VALUES ('task', ?, 'file', 'kho/n226-thu.pdf', 'thu.pdf', 'application/pdf', 10, ?, ?)`).run(nguon.id, ql.userId, new Date().toISOString()).lastInsertRowid);
    const ban = mg.createMgmtTask(ai(a), { title: 'Nguồn (bản sao)', assigneeUserId: a.userId, due: addDays(TODAY, 4), tepTu: [tid] });
    const tep = mot(`SELECT url, display_name FROM attachments WHERE owner_type = 'task' AND owner_id = ?`, ban.id);
    assert(tep?.url === 'kho/n226-thu.pdf' && tep.display_name === 'thu.pdf', `tệp chép: ${JSON.stringify(tep)}`);
    assert(ma(() => mg.createMgmtTask(ai(ngoai), { title: 'Lấy trộm', assigneeUserId: ngoai.userId, due: addDays(TODAY, 4), tepTu: [tid] })) === 403, 'không xem được việc nguồn → 403');
  }));

  check('N226-6 · Hạng mục ⊃ Loại việc: loại việc khác hạng mục → 400; đổi hạng mục bỏ loại việc cũ; TVV đọc được loại việc chi nhánh mình', () => thu(() => {
    const a = tk('hm');
    const nhom = mg.taoNhom(ql, { ten: 'N226 gọi PH', branchId: MB, hangMuc: 'bao-ph' }).rows.find((g: any) => g.ten === 'N226 gọi PH');
    assert(nhom?.hangMuc === 'bao-ph', `nhóm có hạng mục: ${JSON.stringify(nhom)}`);
    assert(mg.listNhom(ai(a)).rows.some((g: any) => g.id === nhom.id), 'TVV đọc được loại việc chi nhánh mình');
    assert(loiCua(() => mg.createMgmtTask(ql, { title: 'Sai loại', assigneeUserId: a.userId, due: addDays(TODAY, 2), hangMuc: 'vi-pham', groupId: nhom.id }))
      .includes('không thuộc hạng mục'), 'loại việc khác hạng mục → 400');
    const v = mg.createMgmtTask(ql, { title: 'Đúng loại', assigneeUserId: a.userId, due: addDays(TODAY, 2), hangMuc: 'bao-ph', groupId: nhom.id });
    mg.editMgmtTask(ql, v.id, { hangMuc: 'vi-pham' });
    const r = mot('SELECT hang_muc, group_id FROM tasks WHERE id = ?', v.id);
    assert(r.hang_muc === 'vi-pham' && r.group_id === null, `đổi hạng mục bỏ loại việc cũ: ${JSON.stringify(r)}`);
  }));

  check('N226-7 · L-VT5: việc con lặp sinh bản dưới việc chính; chuỗi dày cắt hạn trước kỳ kế, một bản mở; mất vai → người giao; bản kỳ không đặt lặp', () => thu(() => {
    const a = tk('la'); const giao = tk('lg');
    /* Chuỗi dày T2 + T5: hạn bản gốc cắt về ≤ ngày trước kỳ kế. */
    const day = { kieu: 'tuan', ngay: [1, 4] };
    const ke = mg.kyKe(mg.docLap(day), TODAY);
    const vd = mg.createMgmtTask(giao, { title: 'Trực lớp', assigneeUserId: a.userId, due: addDays(TODAY, 20), lap: day });
    assert(han(vd.id) === addDays(ke, -1), `hạn chuỗi dày ${han(vd.id)} ≠ ${addDays(ke, -1)}`);
    /* Việc con lặp hằng tuần dưới việc chính (hạn xa). */
    const cha = mg.createMgmtTask(giao, { title: 'Dự án', assigneeUserId: a.userId, due: addDays(TODAY, 60) });
    const thu3 = ((new Date(`${addDays(TODAY, 3)}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
    const con = mg.createMgmtTask(giao, { title: 'Báo cáo tuần', parentTaskId: cha.id, assigneeUserId: a.userId, due: addDays(TODAY, 3), lap: { kieu: 'tuan', ngay: [thu3] } });
    /* a mất vai trước kỳ → bản về người giao. */
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(a.userId);
    xoaNho();
    mg.taoViecLap(addDays(TODAY, 7 + 3));
    const ban = mot('SELECT id, parent_task_id, assignee_user_id FROM tasks WHERE lap_goc_id = ? ORDER BY id DESC LIMIT 1', con.id);
    assert(ban && ban.parent_task_id === cha.id, `bản việc con dưới việc chính: ${JSON.stringify(ban)}`);
    assert(ban.assignee_user_id === giao.userId, `người nhận mất vai → người giao: ${ban.assignee_user_id}`);
    assert(loiCua(() => mg.editMgmtTask(ai(giao), ban.id, { lap: { kieu: 'thang', ngay: [5] } })).includes('việc gốc của chuỗi'), 'bản kỳ đặt lặp → 400');
  }));

  check('N226-8 · L-VT2: đề nghị hạn việc tay → chuông + dòng "Duyệt hạn" cho người giao; không vào hộp / số Chờ duyệt Head; người giao duyệt, người ngoài 403', () => thu(() => {
    const giao = tk('dg'); const a = tk('da'); const ngoai = tk('dn');
    const v = mg.createMgmtTask(giao, { title: 'Nộp hồ sơ', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const tu = moc();
    const demTruoc = yc.demYeuCau(ql, { branchId: MB }).cho;
    dn.deNghiHan(ai(a), 'van_hanh', v.id, { han: addDays(TODAY, 8), lyDo: 'Chờ PH gửi giấy' });
    const the = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_loai = 'viec:van_hanh' AND doi_tuong_id = ? AND trang_thai = 'cho'`, v.id);
    assert(the, 'có thẻ đang chờ');
    assert(chuong(giao.userId, tu) === 1 && chuong(ql.userId, tu) === 0, `chuông: người giao ${chuong(giao.userId, tu)}, Head ${chuong(ql.userId, tu)}`);
    assert(gv.viecGiaoChoToi(ai(giao), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v.id}`), 'dòng "Duyệt hạn" của người giao');
    assert(!yc.hopChoDuyet(ql, { branchId: MB }).the.some((x: any) => x.id === the.id), 'không vào hộp Chờ duyệt của Head');
    assert(yc.demYeuCau(ql, { branchId: MB }).cho === demTruoc, 'số Chờ duyệt của Head không đổi');
    assert(mg.mgmtTaskDetail(ai(giao), v.id).viewer.canDuyetHan === true && mg.mgmtTaskDetail(ai(a), v.id).viewer.canDuyetHan === false, 'cờ Duyệt hạn: người giao có, người đề nghị không');
    assert(ma(() => yc.duyetYeuCau(ai(ngoai), the.id)) === 403, 'người ngoài duyệt → 403');
    assert(ma(() => yc.duyetYeuCau(ai(a), the.id)) === 403, 'người đề nghị tự duyệt → 403');
    yc.duyetYeuCau(ai(giao), the.id);
    assert(han(v.id) === addDays(TODAY, 8), 'người giao duyệt → hạn đổi');
    assert(mot(`SELECT COUNT(*) AS n FROM notifications WHERE dedup_key = ? AND read_at IS NULL`, `de-nghi-han:${the.id}`).n === 0, 'chuông đề nghị rời khi đã duyệt');
    assert(!gv.viecGiaoChoToi(ai(giao), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v.id}`), 'dòng "Duyệt hạn" hết khi đã duyệt');
    /* Head chi nhánh vẫn là đường lui (bấm ở panel). */
    dn.deNghiHan(ai(a), 'van_hanh', v.id, { han: addDays(TODAY, 10), lyDo: 'Lùi thêm' });
    const the2 = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_id = ? AND trang_thai = 'cho'`, v.id);
    yc.tuChoiYeuCau(ql, the2.id, 'Giữ hạn cũ');
    assert(han(v.id) === addDays(TODAY, 8), 'Head từ chối → hạn giữ');
  }));
  check('N226-9 · rà #2947 S1 · S2 · C5: chi nhánh không phải số / không có → 400; gắn báo cáo đơn vị không có MEETING_EDIT (kể cả id không có) → cùng 403; viecCon không phải mảng → 400 đúng chữ', () => thu(() => {
    const a = tk('s1'); const b = tk('s1b');
    const gui = { title: 'Gọi PH', assigneeUserId: b.userId, due: addDays(TODAY, 3) };
    assert(loiCua(() => mg.createMgmtTask(a, { ...gui, branchId: Number('x') })).includes('Chi nhánh không hợp lệ'), 'branchId NaN → 400 (không thành Toàn hệ thống)');
    assert(loiCua(() => mg.createMgmtTask(a, { ...gui, branchId: 999999 })).includes('Chi nhánh không hợp lệ'), 'branchId không có → 400');
    const ur = mot(`SELECT ur.id FROM unit_reports ur JOIN reporting_units ru ON ru.id = ur.reporting_unit_id WHERE ru.branch_id = ? LIMIT 1`, MB);
    assert(ur, 'seed: cần một báo cáo đơn vị của MB');
    const l1 = loiCua(() => mg.createMgmtTask(a, { ...gui, unitReportId: ur.id })), l2 = loiCua(() => mg.createMgmtTask(a, { ...gui, unitReportId: 999999 }));
    assert(l1.includes('báo cáo đơn vị') && l1 === l2, `TVV gắn báo cáo đơn vị: "${l1}" · id không có: "${l2}" (cùng một lỗi)`);
    assert(ma(() => mg.createMgmtTask(a, { ...gui, unitReportId: ur.id })) === 403, 'TVV gắn báo cáo đơn vị → 403');
    assert(loiCua(() => mg.createMgmtTask(a, { ...gui, viecCon: 'x' })).includes('Danh sách việc con không hợp lệ'), 'viecCon chuỗi → 400 đúng chữ');
  }));

  check('N226-10 · rà #2947 S3: người tạo việc MÁY (nguồn tuyến) chỉ sửa danh sách trắng — không lặp; Head đặt lặp việc máy → 400', () => thu(() => {
    const a = tk('s3'); const b = tk('s3b');
    const id = Number(conn.prepare(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, source_type, created_by, created_at)
      VALUES ('CV-N226S3', 'Việc máy', 'branch_ops', 'long_term', ?, ?, ?, 'not_started', 'tuyen', ?, ?)`).run(MB, b.userId, addDays(TODAY, 5), a.userId, new Date().toISOString()).lastInsertRowid);
    const lap = { kieu: 'tuan', ngay: [1] };
    assert(ma(() => mg.editMgmtTask(ai(a), id, { lap })) === 403, 'người tạo việc máy đặt lặp → 403');
    assert(ma(() => mg.editMgmtTask(ai(a), id, { title: 'Việc máy (sửa tên)' })) === 200, 'người tạo việc máy vẫn sửa tên (danh sách trắng như trước)');
    assert(loiCua(() => mg.editMgmtTask(ql, id, { lap })).includes('Việc máy tự sinh không đặt lặp lại'), 'Head đặt lặp việc máy → 400');
    assert(mot('SELECT lap_kieu FROM tasks WHERE id = ?', id).lap_kieu == null, 'việc máy không có lặp');
  }));

  check('N226-11 · rà #2947 C1 · C2 · C4: người giao hết vai → thẻ về hộp + số Head (không chuông người giao); thẻ đã quyết ở Đã xử lý của Head; thẻ không dấu (trước N226) ở hộp Head; việc xong → hết dòng "Duyệt hạn"', () => thu(() => {
    const giao = tk('c1g'); const a = tk('c1a');
    const v = mg.createMgmtTask(giao, { title: 'Nộp phiếu', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(giao.userId);
    xoaNho();
    const tu = moc(); const demTruoc = yc.demYeuCau(ql, { branchId: MB }).cho;
    dn.deNghiHan(ai(a), 'van_hanh', v.id, { han: addDays(TODAY, 9), lyDo: 'Ốm' });
    const the = mot(`SELECT id, du_lieu FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_id = ? AND trang_thai = 'cho'`, v.id);
    assert(the && JSON.parse(the.du_lieu).nguoiGiao === undefined, `thẻ không dấu người giao: ${the?.du_lieu}`);
    assert(chuong(giao.userId, tu) === 0, 'người giao hết vai: không chuông');
    assert(yc.hopChoDuyet(ql, { branchId: MB }).the.some((x: any) => x.id === the.id), 'thẻ vào hộp Chờ duyệt của Head');
    const demSau = yc.demYeuCau(ql, { branchId: MB });
    assert(demSau.cho === demTruoc + 1, `số Chờ duyệt của Head +1: ${demTruoc} → ${JSON.stringify(demSau)}`);
    yc.duyetYeuCau(ql, the.id);
    assert(han(v.id) === addDays(TODAY, 9), 'Head duyệt → hạn đổi');
    assert(yc.hopChoDuyet(ql, { branchId: MB, xem: 'da-xu-ly' }).the.some((x: any) => x.id === the.id), 'thẻ đã quyết ở Đã xử lý của Head');
    /* Người giao còn vai: thẻ chờ người giao. Thẻ không dấu → hộp Head, không dòng người giao. Việc xong → hết dòng "Duyệt hạn". */
    const giao2 = tk('c2g'); const b = tk('c2b');
    const v2 = mg.createMgmtTask(giao2, { title: 'Gửi bảng điểm', assigneeUserId: b.userId, due: addDays(TODAY, 4) });
    dn.deNghiHan(ai(b), 'van_hanh', v2.id, { han: addDays(TODAY, 6), lyDo: 'Chờ điểm' });
    const t2 = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'doi_han' AND doi_tuong_id = ? AND trang_thai = 'cho'`, v2.id);
    assert(!yc.hopChoDuyet(ql, { branchId: MB }).the.some((x: any) => x.id === t2.id), 'người giao còn vai: không ở hộp Head');
    conn.prepare(`UPDATE yeu_cau_duyet SET du_lieu = json_remove(du_lieu, '$.nguoiGiao') WHERE id = ?`).run(t2.id);
    xoaNho();
    assert(yc.hopChoDuyet(ql, { branchId: MB }).the.some((x: any) => x.id === t2.id), 'thẻ không dấu (trước N226) → hộp Head như cũ');
    assert(!gv.viecGiaoChoToi(ai(giao2), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v2.id}`), 'thẻ không dấu: người giao không có dòng (một nơi)');
    conn.prepare(`UPDATE yeu_cau_duyet SET du_lieu = json_set(du_lieu, '$.nguoiGiao', ?) WHERE id = ?`).run(giao2.userId, t2.id);
    xoaNho();
    assert(gv.viecGiaoChoToi(ai(giao2), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v2.id}`), 'có dấu: dòng "Duyệt hạn"');
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(v2.id);
    xoaNho();
    assert(!gv.viecGiaoChoToi(ai(giao2), { today: TODAY, vanHanh: true }).some((it: any) => it.key === `mgmt-han:${v2.id}`), 'việc xong → hết dòng "Duyệt hạn"');
  }));

  check('N226-12 · rà #2947 C3: mẫu lặp CHƯA GIAO sinh bản "Chưa giao" (không giao người tạo); chuỗi không dừng', () => thu(() => {
    const thu3 = ((new Date(`${addDays(TODAY, 3)}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
    const g = mg.createMgmtTask(ql, { title: 'Trực thư viện', branchId: MB, due: addDays(TODAY, 3), lap: { kieu: 'tuan', ngay: [thu3] } });
    assert(mot('SELECT assignee_user_id FROM tasks WHERE id = ?', g.id).assignee_user_id == null, 'mẫu chưa giao');
    mg.taoViecLap(addDays(TODAY, 7 + 3));
    const ban = mot('SELECT assignee_user_id FROM tasks WHERE lap_goc_id = ? ORDER BY id DESC LIMIT 1', g.id);
    assert(ban && ban.assignee_user_id == null, `bản mới "Chưa giao": ${JSON.stringify(ban)}`);
    assert(mot('SELECT lap_dung_luc FROM tasks WHERE id = ?', g.id).lap_dung_luc == null, 'chuỗi không dừng');
  }));

  check('N226-13 · PR giao diện: ô người của việc NHÁP (chưa có chi nhánh) — QT thấy mọi chi nhánh; người nhiều chi nhánh thấy đủ các chi nhánh của mình, không lọt chi nhánh ngoài; `cungVoi` (= `cnChung` người giao + Phụ trách) chỉ người chi nhánh đó', () => thu(() => {
    const ngoai = tk('ngoai13', 'consultant', 'CP'); const trong = tk('trong13');
    const tim = (u: any) => tn.timNguoi(ai(u), { q: 'N226', moiVai: true }) as { id: number; branches: string[] }[];
    const qt = tim(P.admin);
    assert(qt.some((r) => r.id === ngoai.userId) && qt.some((r) => r.id === trong.userId), `QT thấy cả MB + CP: ${JSON.stringify(qt.map((r) => r.id))}`);
    const cuaQl = tim(ql);
    assert(cuaQl.some((r) => r.id === trong.userId) && !cuaQl.some((r) => r.id === ngoai.userId), `Head MB chỉ thấy MB: ${JSON.stringify(cuaQl)}`);
    assert(cuaQl.find((r) => r.id === trong.userId)?.branches.join() === 'MB', 'ghi mã chi nhánh của vai');
    const cung = tn.timNguoi(ai(P.admin), { q: 'N226', moiVai: true, chiNhanh: mg.cnChung(P.admin.userId, trong.userId) }) as { id: number }[];
    assert(cung.some((r) => r.id === trong.userId) && !cung.some((r) => r.id === ngoai.userId), `cungVoi (Phụ trách MB) → chỉ người MB: ${JSON.stringify(cung)}`);
    assert(tn.timNguoi(ai(ql), { q: 'N226', moiVai: true, quyen: 'chot' }).length === 0, 'có lọc quyền mà không chi nhánh → rỗng (như trước)');
  }));
}
