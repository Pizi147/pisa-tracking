/**
 * PHÉP KIỂM PR-04 (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-04, K3-03 + B5-03): link sâu `/cong-viec?viec=mgmt:<id>` không bao giờ báo nhầm "đã xong".
 *  RA04-1 máy chủ: người giao (không phụ trách) đọc được chi tiết việc đang làm VÀ đã xong (web mở panel) · người ngoài 403 + lý do · đã xoá 404 "xem ở Đã xoá"
 *  RA04-2 web: `viec=` là link trỏ một việc (không áp chi nhánh mặc định) · việc tay ngoài danh sách đọc MỘT GET chi tiết, không tra Đã hoàn thành / không tải lại danh sách
 * Mọi ca chạy trong giao dịch cuộn lại. Bấm thử 5 tình huống trên bản chép thật: `scripts/bam-thu-link-viec.mjs`.
 */
export async function runPrRa04Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const dom: any = await import('../../../shared/domain/index.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-04 · link ?viec= ngoài danh sách không báo nhầm "đã xong"');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown) => { try { xoaNho(); fn(); return ''; } catch (e: any) { return String(e.message); } finally { xoaNho(); } };
  let soTk = 0;
  const tk = (ten: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `ra04.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-ra04-${ten}`, fullName: `RA04 ${ten.toUpperCase()}`, roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  const ai = (u: any) => { xoaNho(); return loadPrincipal(u.userId); };
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');

  check('RA04-1 · người giao (không phụ trách) đọc được chi tiết việc đang làm + đã xong; người ngoài 403 có lý do; việc đã xoá 404 "xem ở Đã xoá"', () => thu(() => {
    const giao = tk('g'); const a = tk('a'); const ngoai = tk('n');
    const v = mg.createMgmtTask(giao, { title: 'Việc người giao mở bằng link', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    assert(ma(() => mg.mgmtTaskDetail(ai(giao), v.id)) === 200, 'người giao đọc việc đang làm');
    assert(ma(() => mg.mgmtTaskDetail(ai(a), v.id)) === 200, 'người phụ trách đọc việc đang làm');
    assert(ma(() => mg.mgmtTaskDetail(ai(ngoai), v.id)) === 403 && loiCua(() => mg.mgmtTaskDetail(ai(ngoai), v.id)) === 'Công việc này không được giao cho bạn.', 'người ngoài: 403 + lý do');
    mg.updateMgmtTask(ai(a), v.id, { progress: 'done' });
    const ct = mg.mgmtTaskDetail(ai(giao), v.id);
    assert(ct.progress === 'done' && ct.title === v.title, 'việc đã xong: người giao vẫn đọc được (web mở panel, không câu "đã xong")');
    const x = mg.createMgmtTask(giao, { title: 'Việc xoá', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    mg.xoaViec(ai(giao), x.id);
    assert(ma(() => mg.mgmtTaskDetail(ai(giao), x.id)) === 404 && loiCua(() => mg.mgmtTaskDetail(ai(giao), x.id)) === 'Việc đã xoá — xem ở Đã xoá.', 'việc đã xoá: 404 đúng chữ');
  }));

  check('RA04-2 · web: `viec=` không áp chi nhánh mặc định; việc tay ngoài danh sách đọc MỘT GET chi tiết (không tra Đã hoàn thành)', () => {
    for (const q of ['viec=mgmt:15', 'viec=mgmt:15&nhom=van-hanh', 'cn=2&viec=mgmt:15']) assert(dom.coDichLienKet(new URLSearchParams(q)) === true, q);
    const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/idMgmt = viec \? \/\^mgmt:/.test(tab), 'khoá mgmt:<id> nhận ra ở HoTroHocVienTab');
    assert(/traXong = canTra && !idMgmt/.test(tab), 'việc tay không tra Đã hoàn thành (da-xong) nữa');
    assert(/api\.get<[^>]*>\(`\/mgmt-tasks\/\$\{idMgmt\}`\)/.test(tab) && /nhoBanXem\(`\/mgmt-tasks\/\$\{idMgmt\}`/.test(tab), 'MỘT GET chi tiết + panel dùng lại bản đó');
    assert(/hanhDong: \{ nhan: t\('Đã xoá'\)/.test(tab) && /luu-tru\?tab=xoa/.test(tab), '404 đã xoá: toast + nút Đã xoá (N251 ⑤: không ô chữ)');
  });
}
