/**
 * N244 (việc tay phần B — dán ảnh vào ô chữ): cột `attachments.khoi` (ảnh thuộc ô Mô tả / Kết quả / Nội dung; tệp cũ NULL vẫn là dòng tệp),
 * chủ tệp `task_comment` (xem theo quyền xem việc, gỡ chỉ người viết), chủ tệp `gv_<loai>` (quyền theo việc giao), ảnh đi cùng lượt đọc
 * (chi tiết việc Vận hành, danh sách bình luận) — không câu riêng cho từng ảnh. Mỗi ca cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrN244Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn, P } = t as any;
  console.log('\nN244 · ảnh trong ô chữ: cột khoi · ảnh bình luận · ảnh việc giao');

  const thu = async (fn: () => Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const att: any = await import('../platform/attachments.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = async (fn: () => unknown) => { try { await fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n244.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n244-${ten}`, fullName: `N244 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  /* PNG 1×1 thật (kho tệp không soi nội dung, nhưng giữ dữ liệu đúng loại). */
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  const anh = (p: any, ownerType: string, ownerId: number, khoi: string | null = 'mo_ta', fileName = 'dan.png') =>
    att.addFile(p, { ownerType, ownerId, fileName, data: fileName.endsWith('.png') ? PNG : Buffer.from('%PDF-1.4'), khoi });

  const cx = taiKhoan('cx', 'cx'); const gvcn = P.coreTeacher; const tvv = taiKhoan('tvv', 'consultant'); const ngoai = taiKhoan('ngoai', 'consultant', 'CP');
  const viec = () => mg.createMgmtTask(cx, { title: `N244 việc ${++so}`, branchId: MB, assigneeUserId: gvcn.userId, theoDoiIds: [tvv.userId] });

  await checkAsync('N244-1 · cột khoi: ảnh mang ô · PDF chọn bằng 📎 của ô vẫn là dòng tệp (NULL) · ô lạ → 400 · tệp cũ không ô = NULL', () => thu(async () => {
    const v = viec();
    const a = await anh(gvcn, 'task', v.id, 'ket_qua');
    assert(a.khoi === 'ket_qua' && /^image\//.test(a.mimeType), `ảnh mang ô: ${JSON.stringify(a)}`);
    const pdf = await anh(gvcn, 'task', v.id, 'mo_ta', 'bao-gia.pdf');
    assert(pdf.khoi === null, `PDF không mang ô: ${pdf.khoi}`);
    const cu = await anh(gvcn, 'task', v.id, null);
    assert(cu.khoi === null, 'ảnh tải không ô (BangChung cũ) = dòng tệp');
    assert(await ma(() => anh(gvcn, 'task', v.id, 'ten_viec')) === 400, 'ô ngoài KHOI_TEP → 400');
    const ct = mg.mgmtTaskDetail(cx, v.id);
    assert(ct.tep.length === 3 && ct.tep.find((x: any) => x.id === a.id).khoi === 'ket_qua', `chi tiết việc mang khoi: ${JSON.stringify(ct.tep.map((x: any) => x.khoi))}`);
    assert(mot(`SELECT khoi FROM attachments WHERE id = ?`, a.id).khoi === 'ket_qua', 'ghi cột khoi');
  }));

  await checkAsync('N244-2 · ảnh bình luận (`task_comment`): người viết thêm / gỡ · người theo dõi xem, không thêm / gỡ · người ngoài 403 · danh sách bình luận mang ảnh', () => thu(async () => {
    const v = viec();
    const d = bl.vietBinhLuan(gvcn, 'van_hanh', v.id, { noiDung: 'Ảnh bảng báo giá bên dưới' });
    const a = await anh(gvcn, 'task_comment', d.id, 'noi_dung');
    assert(att.listAttachments(tvv, 'task_comment', d.id).length === 1, 'người theo dõi việc xem ảnh bình luận');
    assert(att.listAttachments(cx, 'task_comment', d.id).length === 1, 'người giao xem ảnh bình luận');
    assert(await ma(() => att.listAttachments(ngoai, 'task_comment', d.id)) === 403, 'người ngoài xem → 403');
    assert(await ma(() => anh(tvv, 'task_comment', d.id, 'noi_dung')) === 403, 'người khác thêm ảnh vào bình luận không phải của mình → 403');
    assert(await ma(() => att.removeAttachment(cx, a.id)) === 403, 'người giao gỡ ảnh bình luận của người khác → 403');
    xoaNho();
    const ds = bl.dsBinhLuan(tvv, 'van_hanh', v.id);
    assert(ds.find((x: any) => x.id === d.id)?.tep.length === 1, `danh sách bình luận mang ảnh: ${JSON.stringify(ds.map((x: any) => x.tep.length))}`);
    await att.removeAttachment(gvcn, a.id);
    assert(att.listAttachments(gvcn, 'task_comment', d.id).length === 0, 'người viết gỡ được (vào thùng rác)');
    /* Bình luận đã xoá: ảnh không còn đọc / thêm được qua bình luận. */
    await anh(gvcn, 'task_comment', d.id, 'noi_dung');
    bl.xoaBinhLuan(gvcn, d.id, true);
    xoaNho();
    assert(await ma(() => att.listAttachments(gvcn, 'task_comment', d.id)) === 404, 'bình luận đã xoá → 404');
    assert((bl.dsBinhLuan(gvcn, 'van_hanh', v.id).find((x: any) => x.id === d.id)?.tep.length ?? 0) === 0, 'dòng đã xoá (nếu còn hiện) không lộ ảnh');
  }));

  await checkAsync('N244-3 · ảnh việc giao (`gv_<loai>`): người làm được · người ngoài xem 403 · loại lạ không nhận', () => thu(async () => {
    const em = mot(`SELECT s.id, s.consultant_user_id AS tvv FROM students s WHERE s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL AND s.branch_id = ? ORDER BY s.id LIMIT 1`, MB);
    const vid = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc) VALUES (?, 'N244', date('now'), 'mo', ?)`).run(em.id, new Date().toISOString()).lastInsertRowid);
    xoaNho();
    const a = await anh(P.admin, 'gv_bao_ph', vid, 'noi_dung');
    assert(a.ownerType === 'gv_bao_ph' && a.khoi === 'noi_dung', 'Quản trị thêm ảnh Nội dung việc Báo PH');
    const pTvv = loadPrincipal(em.tvv);
    assert(att.listAttachments(pTvv, 'gv_bao_ph', vid).length === 1, 'TVV của em (người làm) xem ảnh');
    assert(await ma(() => att.listAttachments(ngoai, 'gv_bao_ph', vid)) === 403, 'người ngoài chi nhánh xem → 403');
    assert(await ma(() => anh(ngoai, 'gv_bao_ph', vid, 'noi_dung')) === 403, 'người ngoài thêm → 403');
    assert(await ma(() => anh(P.admin, 'gv_khong_co', vid)) >= 400, 'loại việc lạ không nhận');
  }));
}
