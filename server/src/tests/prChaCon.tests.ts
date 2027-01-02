/**
 * PHÉP KIỂM CHA-CON (chủ SP 30/11 — việc Vận hành / việc giao tay):
 *  · Hoàn thành cha / con ĐỘC LẬP: hoàn thành cha không hỏi, không đụng việc con (người nhận, hạn, trạng thái, lịch sử, chỗ ở "Của tôi");
 *    cha xong còn con mở → "Hoàn thành · còn n việc con" (panel · bảng · Đang theo dõi cùng hàm); hoàn thành con trước cha vẫn chạy.
 *  · Dừng hẳn GIỮ hành vi cũ (hỏi + khép cả việc con).
 *  · Giao nhiều tầng: người phụ trách một việc đang mở chia việc con bên dưới việc của mình; người khác 403; ba tầng ba người đi lại cha ↔ con.
 *  · Gửi lại cùng khoá không tạo trùng · hai người lưu cùng lúc → 409 · hàm đêm không đụng.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrChaConTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  console.log('\nCHA-CON · hoàn thành độc lập · giao nhiều tầng');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { doiChieuSo } = await import('../ops/doiChieuSo.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = async (fn: () => unknown) => { try { await fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const ql = P.mbManager;
  let so = 0;
  const taiKhoan = (ten: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `chacon.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-chacon-${ten}`, fullName: `CHACON ${ten.toUpperCase()}`, roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  const tao = (p: any, o: Record<string, unknown> = {}) => mg.createMgmtTask(p, { title: `CC việc ${++so}`, branchId: MB, ...o });
  /* PR-47 ① tuyến hai tầng: việc con không chia thêm — việc cháu CŨ (có từ trước) dựng bằng cách tạo dưới việc gốc rồi dời xuống việc con, người tạo = p. */
  const chau = (p: any, cha: any, o: Record<string, unknown> = {}) => {
    const v = tao(ql, { parentTaskId: mot('SELECT parent_task_id g FROM tasks WHERE id = ?', cha.id).g, ...o });
    conn.prepare('UPDATE tasks SET parent_task_id = ?, created_by = ? WHERE id = ?').run(cha.id, p.userId, v.id);
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`).run(v.id, ql.userId);
    return { ...v, parentTaskId: cha.id };
  };
  const dong = (id: number) => mot('SELECT progress, assignee_user_id, due_date, updated_at FROM tasks WHERE id = ?', id);
  const soCapNhat = (id: number) => mot('SELECT COUNT(*) AS n FROM task_updates WHERE task_id = ?', id).n as number;
  const soTin = (id: number) => mot(`SELECT COUNT(*) AS n FROM notifications WHERE dedup_key LIKE ?`, `gv:van_hanh:${id}:%`).n as number;
  const cuaToi = (p: any) => ((myWork(p) as any).items ?? []).map((x: any) => x.key as string);
  const theoDoi = (p: any, id: number) => gv.viecTheoDoi(p).nhom.filter((g: any) => g.loai === 'van_hanh')
    .flatMap((g: any) => [...g.mo, ...g.vuaXong]).filter((x: any) => x.refId === id);

  await checkAsync('CC-1 · hai người nhận, hai hạn → hoàn thành cha (không hỏi) → con giữ nguyên → hoàn thành một con', () => thu(async () => {
    const a = taiKhoan('a'), b = taiKhoan('b'), c = taiKhoan('c'), w = taiKhoan('w');
    const cha = tao(ql, { assigneeUserId: a.userId, theoDoiIds: [w.userId], due: addDays(TODAY, 5) });
    const c1 = tao(ql, { parentTaskId: cha.id, title: 'Con một', assigneeUserId: b.userId, due: addDays(TODAY, 2) });
    const c2 = tao(ql, { parentTaskId: cha.id, title: 'Con hai', assigneeUserId: c.userId, due: addDays(TODAY, 7) });
    const truoc = [dong(c1.id), dong(c2.id)];
    const lsTruoc = [soCapNhat(c1.id), soCapNhat(c2.id)];
    const tinTruoc = [soTin(c1.id), soTin(c2.id)];

    const xong = mg.updateMgmtTask(a, cha.id, { progress: 'done' });   // không 409 hỏi "khép cả việc con"
    assert(xong.progress === 'done' && xong.openSubTitles.length === 2, `cha xong, còn 2 con: ${xong.progress} ${xong.openSubTitles}`);
    const sau = [dong(c1.id), dong(c2.id)];
    assert(JSON.stringify(sau) === JSON.stringify(truoc), `con giữ nguyên: ${JSON.stringify(truoc)} → ${JSON.stringify(sau)}`);
    assert(soCapNhat(c1.id) === lsTruoc[0] && soCapNhat(c2.id) === lsTruoc[1], 'con không thêm dòng tiến độ');
    assert(soTin(c1.id) === tinTruoc[0] && soTin(c2.id) === tinTruoc[1], 'con không có chuông "xong"');
    assert(cuaToi(b).includes(`mgmt:${c1.id}`) && cuaToi(c).includes(`mgmt:${c2.id}`), 'con vẫn ở "Của tôi" người nhận');
    assert(!cuaToi(a).includes(`mgmt:${cha.id}`), 'cha xong rời "Của tôi"');
    const td = theoDoi(w, cha.id);
    assert(td.length === 1 && td[0].nhanTrangThai === 'Hoàn thành · còn 2 việc con', `Đang theo dõi một dòng: ${JSON.stringify(td)}`);
    const dongBang = mg.listMgmtTasks(ql, {}).rows.filter((r: any) => r.id === cha.id);
    assert(dongBang.length === 1 && dongBang[0].subOpen === 2, `bảng: ${JSON.stringify(dongBang.map((r: any) => r.subOpen))}`);
    const tinCha = soTin(cha.id);

    /* hàm đêm (sổ nghĩa vụ): không đụng cha / con */
    doiChieuSo(TODAY);
    assert(JSON.stringify([dong(c1.id), dong(c2.id)]) === JSON.stringify(truoc), 'hàm đêm không đổi con');
    /* dọn theo dõi việc đóng > 30 ngày: cha xong còn con mở → giữ dòng theo dõi (tuyến vẫn theo dõi được) */
    conn.prepare('UPDATE tasks SET updated_at = ? WHERE id = ?').run('2020-01-01T00:00:00.000Z', cha.id);
    gv.donTheoDoiCu(TODAY);
    assert(theoDoi(w, cha.id).length === 1, 'cha xong lâu còn con mở → vẫn theo dõi');

    mg.updateMgmtTask(b, c1.id, { progress: 'done' });
    const d = mg.mgmtTaskDetail(ql, cha.id);
    assert(d.openSubTitles.length === 1 && d.openSubTitles[0] === 'Con hai' && d.progress === 'done', `còn 1 con: ${d.openSubTitles}`);
    assert(!cuaToi(b).includes(`mgmt:${c1.id}`) && cuaToi(c).includes(`mgmt:${c2.id}`), 'con một rời, con hai còn');
    assert(theoDoi(w, cha.id)[0].nhanTrangThai === 'Hoàn thành · còn 1 việc con', 'Đang theo dõi: còn 1');
    assert(soTin(cha.id) === tinCha, 'xong con không gửi chuông việc cha');
    assert(hang('SELECT 1 FROM task_updates WHERE task_id = ?', cha.id).length === 1, 'lịch sử cha đúng một dòng');
  }));

  await checkAsync('CC-2 · hoàn thành con trước cha; dừng hẳn cha vẫn hỏi + khép con (giữ hành vi cũ)', () => thu(async () => {
    const a = taiKhoan('a2'), b = taiKhoan('b2');
    const cha = tao(ql, { assigneeUserId: a.userId });
    const con = tao(ql, { parentTaskId: cha.id, assigneeUserId: b.userId });
    mg.updateMgmtTask(b, con.id, { progress: 'done' });
    assert(mg.updateMgmtTask(a, cha.id, { progress: 'done' }).progress === 'done', 'cha xong sau con');
    const cha2 = tao(ql, { assigneeUserId: a.userId });
    const con2 = tao(ql, { parentTaskId: cha2.id, assigneeUserId: b.userId });
    let e: any = null;
    /* N273 c15: việc tay không còn Dừng hẳn — logic khép cây còn ở việc tuyến: dựng việc cha thành việc tuyến. */ conn.prepare(`UPDATE tasks SET source_type = 'tuyen' WHERE id = ?`).run(cha2.id);
    try { mg.updateMgmtTask(ql, cha2.id, { progress: 'stopped', reason: 'Không làm nữa' }); } catch (x) { e = x; }
    assert(e?.status === 409 && e.details?.canXacNhan, `dừng hẳn vẫn hỏi: ${e?.status}`);
    voiXacNhan(() => mg.updateMgmtTask(ql, cha2.id, { progress: 'stopped', reason: 'Không làm nữa' }));
    assert(dong(con2.id).progress === 'stopped', 'dừng hẳn khép con');
  }));

  await checkAsync('CC-3 · ba tầng ba người: người phụ trách chia việc con; con ↔ cha; "Của tôi"; sau khi cha xong', () => thu(async () => {
    const a = taiKhoan('a3'), b = taiKhoan('b3'), c = taiKhoan('c3'), la = taiKhoan('la3');
    const goc = tao(ql, { assigneeUserId: a.userId, hangMuc: 'bao-ph', due: addDays(TODAY, 9) });
    const x = tao(a, { parentTaskId: goc.id, title: 'Tầng hai', assigneeUserId: b.userId, due: addDays(TODAY, 4) });   // GV phụ trách chia việc
    assert(x.parentTaskId === goc.id, 'người phụ trách tạo được việc con');
    assert(await ma(() => tao(la, { parentTaskId: x.id })) === 403, 'người không phụ trách → 403');
    /* N283 (tuyến hai tầng): người giao / người phụ trách việc con thêm được — việc mới gắn vào việc chính. Tầng ba dưới đây là việc cháu CŨ. */
    for (const p of [a, b]) {
      const moi = tao(p, { parentTaskId: x.id, assigneeUserId: p.userId, due: addDays(TODAY, 3) });
      assert(moi.parentTaskId === goc.id, `thêm ở việc con gắn vào ${moi.parentTaskId}`);
      mg.xoaViec(p, moi.id);
    }
    const y = chau(b, x, { title: 'Tầng ba', assigneeUserId: c.userId, due: addDays(TODAY, 3) });

    const dy = mg.mgmtTaskDetail(c, y.id);
    assert(dy.parentTaskId === x.id && dy.cha?.id === x.id && dy.cha?.title === 'Tầng hai', `con → cha: ${JSON.stringify(dy.cha)}`);
    assert(dy.hangMuc === 'bao-ph', `tầng ba theo hạng mục việc gốc: ${dy.hangMuc}`);
    assert(mg.mgmtTaskDetail(c, x.id).subtasks.some((s: any) => s.id === y.id), 'người tầng ba mở được việc cha');
    assert(mg.mgmtTaskDetail(c, goc.id).id === goc.id, 'người tầng ba mở được việc gốc');
    assert(mg.mgmtTaskDetail(a, goc.id).viewer.canThemCon === true && mg.mgmtTaskDetail(b, x.id).viewer.canThemCon === true && mg.mgmtTaskDetail(c, x.id).viewer.canThemCon === false, 'nút thêm việc con: theo người phụ trách, cả ở việc con (N283); người chỉ xem không có');
    const dongC = (myWork(c) as any).items.find((i: any) => i.key === `mgmt:${y.id}`);
    assert(dongC && dongC.hangMuc === 'bao-ph' && /Tầng hai/.test(dongC.contextLabel), `"Của tôi" tầng ba: ${JSON.stringify(dongC)}`);
    assert(await ma(() => mg.editMgmtTask(b, y.id, { due: addDays(TODAY, 6) })) === 200, 'người chia việc sửa hạn việc con');
    assert(await ma(() => mg.editMgmtTask(b, y.id, { groupId: null })) === 200, 'N226: người chia việc = người giao việc con, sửa như quản lý (việc con giữ nhóm việc chính)');

    /* hai người lưu cùng lúc → 409 */
    const v1 = mg.mgmtTaskDetail(c, y.id).updatedAt;
    mg.updateMgmtTask(c, y.id, { progress: 'doing', phienBan: v1 });
    assert(await ma(() => mg.updateMgmtTask(b, y.id, { progress: 'doing', phienBan: v1 })) === 409, 'lưu chồng → 409');

    /* cha xong (cả gốc và tầng hai) — tầng ba giữ nguyên */
    mg.updateMgmtTask(a, goc.id, { progress: 'done' });
    mg.updateMgmtTask(b, x.id, { progress: 'done' });
    assert(dong(y.id).progress === 'doing' && cuaToi(c).includes(`mgmt:${y.id}`), 'tầng ba còn mở, còn ở "Của tôi"');
    assert(mg.mgmtTaskDetail(c, x.id).openSubTitles.length === 1, 'tầng hai: còn 1 việc con');
    assert(mg.updateMgmtTask(c, y.id, { progress: 'done' }).progress === 'done', 'tầng ba hoàn thành sau cha');
    assert(await ma(() => tao(a, { parentTaskId: goc.id })) === 200, 'việc đã xong vẫn thêm được việc con (N283)');
  }));

  await checkAsync('CC-5 (PTA 30/11) · bảng Vận hành: cha xong còn con mở vẫn "Đang mở", không Quá hạn / Cần quyết định; con cuối xong → Vừa hoàn thành', () => thu(async () => {
    const a = taiKhoan('a5'), b = taiKhoan('b5');
    const cha = tao(ql, { assigneeUserId: a.userId, due: addDays(TODAY, -2) });
    const con = tao(ql, { parentTaskId: cha.id, assigneeUserId: b.userId, due: addDays(TODAY, 3) });
    const co = (f: Record<string, unknown>) => mg.listMgmtTasks(ql, f).rows.some((r: any) => r.id === cha.id);
    assert(co({ progress: 'mo' }) && co({ hang: 'qua-han' }), 'trước: mở, quá hạn');
    mg.updateMgmtTask(a, cha.id, { progress: 'done' });
    assert(co({ progress: 'mo' }), 'cha xong còn con mở → vẫn "Đang mở"');
    assert(!co({ hang: 'qua-han' }) && !co({ hang: 'can-quyet-dinh' }) && !co({ hang: 'vua-xong' }), 'không quá hạn / cần quyết định / vừa xong');
    mg.updateMgmtTask(b, con.id, { progress: 'done' });
    assert(!co({ progress: 'mo' }) && co({ hang: 'vua-xong' }), 'con cuối xong → rời "Đang mở", vào Vừa hoàn thành');
  }));

  await checkAsync('CC-6 (PTA 30/11) · việc lặp: bản mới giao người của việc gốc; chỉ con của gốc lặp (con thêm ở một kỳ không lặp)', () => thu(async () => {
    const a = taiKhoan('a6'), b = taiKhoan('b6');
    const goc = tao(ql, { assigneeUserId: a.userId, lap: { kieu: 'tuan', ngay: [1, 2, 3, 4, 5, 6, 7] } });
    tao(ql, { parentTaskId: goc.id, title: 'Con của gốc', assigneeUserId: b.userId });
    /* N226 (L-VT5): chuỗi dày chỉ sinh khi không còn bản mở — xong hết bản đang mở trước mỗi đêm. */
    const xongHet = () => conn.prepare(`UPDATE tasks SET progress = 'done' WHERE (id = ?1 OR lap_goc_id = ?1) AND progress NOT IN ('done','stopped')`).run(goc.id);
    xongHet();
    mg.taoViecLap(addDays(TODAY, 1));
    const ban = (k: number) => mot('SELECT id, assignee_user_id u FROM tasks WHERE lap_goc_id = ? AND lap_ky = ? AND parent_task_id IS NULL', goc.id, addDays(TODAY, k));
    const b1 = ban(1);
    mg.editMgmtTask(ql, b1.id, { assigneeUserId: b.userId });
    tao(b, { parentTaskId: b1.id, title: 'Con thêm ở kỳ 1' });
    xongHet();
    mg.taoViecLap(addDays(TODAY, 2));
    const b2 = ban(2);
    assert(b2.u === a.userId, `bản kỳ 2 theo người của gốc: ${b2.u}`);
    const con2 = hang('SELECT title FROM tasks WHERE parent_task_id = ?', b2.id).map((r) => r.title);
    assert(con2.length === 1 && con2[0] === 'Con của gốc', `kỳ 2 chỉ con của gốc: ${con2}`);
  }));

  await checkAsync('CC-4 · đổi nhóm việc gốc → mọi tầng theo', () => thu(async () => {
    const a = taiKhoan('a4'), b = taiKhoan('b4');
    const goc = tao(ql, { assigneeUserId: a.userId });
    const x = tao(a, { parentTaskId: goc.id, assigneeUserId: b.userId });
    const y = chau(b, x);
    const g = mg.taoNhom(ql, { ten: 'Nhóm CC4', branchId: MB }).rows.find((n: any) => n.ten === 'Nhóm CC4');
    mg.editMgmtTask(ql, goc.id, { groupId: g.id });
    assert(mot('SELECT group_id FROM tasks WHERE id = ?', y.id).group_id === g.id, 'tầng ba theo nhóm việc gốc');
  }));

  await checkAsync('CC-7 (rà #2366) · ba tầng: đếm cả cháu · người giữ cha đã Hoàn thành vẫn quản con · dừng cha khép cả cây · việc đã khép vẫn thêm được việc con (N283)', () => thu(async () => {
    const x = taiKhoan('x7'), y = taiKhoan('y7'), z = taiKhoan('z7'), w = taiKhoan('w7');
    const a = tao(ql, { assigneeUserId: x.userId, theoDoiIds: [w.userId] });
    const b = tao(x, { parentTaskId: a.id, title: 'Con B', assigneeUserId: y.userId });
    const c = chau(y, b, { title: 'Cháu C', assigneeUserId: z.userId, due: addDays(TODAY, 3) });
    mg.updateMgmtTask(y, b.id, { progress: 'done' });
    assert(await ma(() => mg.editMgmtTask(y, c.id, { due: addDays(TODAY, 9) })) === 200, 'người giữ B (đã Hoàn thành) vẫn sửa hạn cháu C');
    mg.updateMgmtTask(x, a.id, { progress: 'done' });
    const dongA = mg.listMgmtTasks(ql, {}).rows.find((r: any) => r.id === a.id);
    assert(dongA?.subOpen === 1, `A còn 1 (cháu): ${dongA?.subOpen}`);
    const td = theoDoi(w, a.id);
    assert(td.length === 1 && td[0].nhanTrangThai === 'Hoàn thành · còn 1 việc con', `Đang theo dõi A: ${JSON.stringify(td)}`);
    assert(await ma(() => tao(ql, { parentTaskId: a.id })) === 200, 'Head thêm việc con dưới việc đã khép (N283)');
    const a2 = tao(ql, { assigneeUserId: x.userId });
    const b2 = tao(x, { parentTaskId: a2.id, assigneeUserId: y.userId });
    const c2 = chau(y, b2, { assigneeUserId: z.userId });
    /* N273 c15: việc tay không còn Dừng hẳn — logic khép cây còn ở việc tuyến: dựng việc cha thành việc tuyến. */ conn.prepare(`UPDATE tasks SET source_type = 'tuyen' WHERE id = ?`).run(a2.id);
    voiXacNhan(() => mg.updateMgmtTask(ql, a2.id, { progress: 'stopped', reason: 'Không làm nữa' }));
    assert(dong(b2.id).progress === 'stopped' && dong(c2.id).progress === 'stopped', `dừng cả cây: ${dong(b2.id).progress} ${dong(c2.id).progress}`);
  }));

  /* PR-35 RC12 · PR-35b (U8-B3 · N152 · N267 "Đọc và trả lời được hết"): người giữ một việc con bấm bước anh em trong Tuyến → mở xem ĐỦ nội dung (mô tả, tệp, bình luận),
     mọi cờ ghi tắt, mọi đường ghi 403; người ngoài cây vẫn 403. */
  await checkAsync('CC-8 (RC12) · người giữ việc con mở việc anh em: đọc đủ, ghi 403; người ngoài 403', () => thu(async () => {
    const a = taiKhoan('a'), b = taiKhoan('b'), c = taiKhoan('c'), la = taiKhoan('la');
    const cha = tao(ql, { assigneeUserId: a.userId, due: addDays(TODAY, 5) });
    const c1 = tao(ql, { parentTaskId: cha.id, assigneeUserId: b.userId, due: addDays(TODAY, 2) });
    const c2 = tao(ql, { parentTaskId: cha.id, assigneeUserId: c.userId, due: addDays(TODAY, 3), note: 'Mô tả riêng của c' });
    const d = mg.mgmtTaskDetail(b, c2.id);
    assert(d.id === c2.id && d.assigneeUserId === c.userId && d.due === addDays(TODAY, 3), `b xem được việc anh em: ${d.id} ${d.assigneeUserId} ${d.due}`);
    /* N152 · N267: người chỉ thấy bước trong Tuyến → đọc đủ (mô tả, tệp xem / tải). Thêm / xoá tệp vẫn không. */
    assert(d.note === 'Mô tả riêng của c', `b phải đọc được mô tả việc anh em: ${d.note}`);
    assert(await ma(() => mg.taskOwnerAccess(c2.id).requireView(b)) === 200, 'b phải mở / tải được tệp việc anh em');
    assert(await ma(() => mg.taskOwnerAccess(c2.id).requireEdit(b)) === 403, 'b không thêm / xoá tệp việc anh em');
    const bat = Object.entries(d.viewer).filter(([k, v]) => k.startsWith('can') && v === true).map(([k]) => k);
    assert(bat.join() === 'canNhanBan' && d.coTheSuaKetQua === false, `chỉ đọc, chỉ có Nhân bản (N639): cờ bật ${bat.join()} · KQ ${d.coTheSuaKetQua}`);
    const truoc = JSON.stringify(dong(c2.id));
    assert(await ma(() => mg.updateMgmtTask(b, c2.id, { progress: 'done' })) === 403, 'cập nhật tiến độ việc anh em → 403');
    assert(await ma(() => mg.editMgmtTask(b, c2.id, { due: addDays(TODAY, 9) })) === 403, 'sửa hạn việc anh em → 403');
    assert(await ma(() => tao(b, { parentTaskId: c2.id })) === 403, 'chia việc con dưới việc anh em → 403');
    assert(JSON.stringify(dong(c2.id)) === truoc, 'việc anh em không đổi');
    assert(await ma(() => mg.mgmtTaskDetail(la, c2.id)) === 403 && !mg.coQuyenTheoViec(la, c2.id), 'người ngoài cây → 403');
    assert(mg.mgmtTaskDetail(c, c1.id).id === c1.id, 'chiều ngược lại cũng xem được');
    /* Nhánh việc chính máy (`cha_loai`): hai việc con của cùng một việc Ý thức — người giữ việc này xem việc kia, chỉ đọc; người ngoài 403 (không 500). */
    const m1 = tao(ql, { assigneeUserId: b.userId, due: addDays(TODAY, 2) }), m2 = tao(ql, { assigneeUserId: c.userId, due: addDays(TODAY, 3) });
    conn.prepare(`UPDATE tasks SET cha_loai = 'bao_ph', cha_id = 987654 WHERE id IN (?, ?)`).run(m1.id, m2.id);
    const dm = mg.mgmtTaskDetail(b, m2.id);
    assert(dm.id === m2.id && !Object.entries(dm.viewer).some(([k, v]) => k.startsWith('can') && k !== 'canNhanBan' && v === true) && dm.viewer.canNhanBan, 'cha_loai: b xem việc anh em, chỉ đọc, nhân bản được (N639)');
    assert(await ma(() => mg.updateMgmtTask(b, m2.id, { progress: 'done' })) === 403, 'cha_loai: ghi việc anh em → 403');
    assert(await ma(() => mg.mgmtTaskDetail(la, m2.id)) === 403, 'cha_loai: người ngoài → 403');
  }));
}
