/**
 * N273 (PR-56) — việc tay và Mở lại: c8 · c15 · c16 (`docs/superpowers/specs/2026-12-18-n273/ke-hoach.md` mục PR-56, Q6 · Q7) + N275 (hộp hỏi có đầu có đuôi).
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrN273dTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const mt: any = await import('../worklist/mgmttasks.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN273 · PR-56 việc tay và Mở lại (c8 c15 c16)');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const xem = (p: any, id: number): any => { xoaNho(); return mt.mgmtTaskDetail(p, id); };
  /** Việc tay Head MB giao GV (người nhận không phải người giao, không quản lý). */
  const viecGv = (ten: string, han = addDays(TODAY, 5)) =>
    mt.createMgmtTask(P.mbManager, { title: ten, group: 'teacher', assigneeUserId: P.coreTeacher.userId, due: han }).id as number;

  check('N273 c15 · việc tay không còn Dừng hẳn: không nút (canDung), máy chủ chặn — chỉ Hoàn tác "Mở lại" của việc đã dừng từ trước được dừng lại', thu(() => {
    const id = viecGv('Việc c15 thử Dừng');
    assert(xem(P.mbManager, id).viewer.canDung === false && xem(P.coreTeacher, id).viewer.canDung === false, 'việc tay không còn "Dừng việc…"');
    assert(ma(() => mt.updateMgmtTask(P.coreTeacher, id, { progress: 'stopped', reason: 'Không cần nữa' })) === 400, 'người nhận không tự dừng được');
    assert(ma(() => mt.updateMgmtTask(P.mbManager, id, { progress: 'stopped', reason: 'Không cần nữa' })) === 400, 'người giao cũng không — dùng Xoá');
    /* dữ liệu cũ: việc đã dừng từ trước (Q7) → Mở lại → Hoàn tác (dừng lại, `nhanh`) vẫn được */
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'Cũ' WHERE id = ?`).run(id);
    const v = xem(P.mbManager, id);
    assert(v.viewer.canMoLai === true, 'việc dừng từ trước vẫn Mở lại được');
    xoaNho(); const mo = mt.updateMgmtTask(P.mbManager, id, { progress: 'doing', phienBan: v.updatedAt });
    xoaNho(); mt.updateMgmtTask(P.mbManager, id, { progress: 'stopped', reason: 'Cũ', nhanh: true, phienBan: mo.updatedAt });
    assert(xem(P.mbManager, id).progress === 'stopped', 'Hoàn tác Mở lại = dừng lại như cũ');
  }));

  check('N273 c15 · việc đã dừng từ trước: đổi người + sửa hạn được (không chặn `stopped`)', thu(() => {
    const id = viecGv('Việc c15 thử sửa hạn');
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'Cũ' WHERE id = ?`).run(id);
    const v = xem(P.mbManager, id);
    assert(v.viewer.canDoiNguoi === true && v.viewer.canSuaHan === true, `người giao: ${JSON.stringify({ n: v.viewer.canDoiNguoi, h: v.viewer.canSuaHan })}`);
    xoaNho(); const s = mt.editMgmtTask(P.mbManager, id, { due: addDays(TODAY, 9), phienBan: v.updatedAt });
    assert(s.due === addDays(TODAY, 9), `hạn mới: ${s.due}`);
    assert(!/progress !== 'stopped' &&/.test(doc('web/src/modules/worklist/MgmtTasksPage.tsx').slice(0, 6000)), 'web: khoiCua không khoá đổi người việc đã dừng');
  }));

  check('N273 c15 · Khẩn cấp việc tay chỉ người giao / quản lý — người nhận không bật được', thu(() => {
    const id = viecGv('Việc c15 thử Khẩn');
    assert(xem(P.coreTeacher, id).viewer.canKhan === false, 'người nhận không thấy nút Khẩn bấm được');
    assert(ma(() => mt.datKhanVh(P.coreTeacher, id, true, false)) === 403, 'người nhận bật Khẩn → 403');
    assert(xem(P.mbManager, id).viewer.canKhan === true && ma(() => mt.datKhanVh(P.mbManager, id, true, false)) === 200, 'người giao bật được');
  }));

  check('N273 c15 · người nhận chuyển việc → người giao nhận tin (kể cả đã bỏ theo dõi)', thu(() => {
    const id = viecGv('Việc c15 thử chuyển');
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`).run(id, P.mbManager.userId);
    const dem = () => one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, P.mbManager.userId, `gv:van_hanh:${id}:%`).n as number;
    const truoc = dem();
    const v = xem(P.coreTeacher, id);
    xoaNho(); mt.editMgmtTask(P.coreTeacher, id, { assigneeUserId: P.w1Teacher.userId, phienBan: v.updatedAt });
    assert(dem() > truoc, 'người giao không nhận tin khi GV chuyển việc');
  }));

  check('N273 c15 · Xoá thay Dừng: việc tay đã cập nhật / đã xong / có việc con vẫn xoá được (cả cây), Khôi phục về đủ', thu(() => {
    const id = viecGv('Việc c15 thử Xoá');
    xoaNho(); const con = mt.createMgmtTask(P.mbManager, { title: 'Con c15', parentTaskId: id, assigneeUserId: P.coreTeacher.userId, due: addDays(TODAY, 4) }).id as number;
    xoaNho(); mt.updateMgmtTask(P.coreTeacher, id, { progress: 'done', on: TODAY });
    const v = xem(P.mbManager, id);
    assert(v.viewer.canXoa === true, `việc đã xong + có việc con phải Xoá được: ${mt.chanXoaViec(one('SELECT * FROM tasks WHERE id = ?', id))}`);
    xoaNho(); const r = mt.xoaViec(P.mbManager, id);
    assert(!one('SELECT 1 FROM tasks WHERE id IN (?, ?)', id, con), 'xoá cả cây (việc chính + việc con)');
    assert(!one('SELECT 1 FROM task_updates WHERE task_id = ?', id), 'dòng cập nhật đi cùng');
    xoaNho(); khoiPhucRac(P.mbManager, r.thungRacId);
    assert(one('SELECT progress FROM tasks WHERE id = ?', id)?.progress === 'done' && one('SELECT parent_task_id p FROM tasks WHERE id = ?', con)?.p === id
      && !!one('SELECT 1 FROM task_updates WHERE task_id = ?', id), 'Khôi phục về đủ việc chính, việc con, cập nhật');
  }));

  check('N273 c16 · việc con không bắt người / hạn: thiếu thì theo việc chính (ô "+ Việc con" và việc con gộp lúc giao)', thu(() => {
    const id = viecGv('Việc c16 thử việc con', addDays(TODAY, 6));
    xoaNho(); const con = mt.createMgmtTask(P.mbManager, { title: 'Con không người', parentTaskId: id, cuaApi: true }).id as number;
    const r = one('SELECT assignee_user_id a, due_date h FROM tasks WHERE id = ?', con);
    assert(r.a === P.coreTeacher.userId && r.h === addDays(TODAY, 6), `việc con theo việc chính: ${JSON.stringify(r)}`);
    xoaNho(); const g = mt.createMgmtTask(P.mbManager, { title: 'Việc c16 gộp', assigneeUserId: P.coreTeacher.userId, due: addDays(TODAY, 7), cuaApi: true, viecCon: [{ title: 'Con gộp' }] }).id as number;
    const c2 = one('SELECT assignee_user_id a, due_date h FROM tasks WHERE parent_task_id = ?', g);
    assert(c2?.a === P.coreTeacher.userId && c2.h === addDays(TODAY, 7), `việc con gộp theo việc chính: ${JSON.stringify(c2)}`);
    assert(ma(() => mt.createMgmtTask(P.mbManager, { title: 'Việc chính thiếu', cuaApi: true })) === 400, 'việc chính vẫn bắt người + hạn');
    const w = doc('web/src/modules/worklist/PanelViecNhap.tsx');
    assert(/conLoi = \(c: Con\) => !c\.ten\.trim\(\)/.test(w) && /c\.nguoi \?\? v\.nguoi/.test(w) && /c\.han \|\| v\.han/.test(w), 'form giao: việc con không bắt người / hạn, hiện + gửi theo việc chính');
  }));

  check('N273 c16 · chữ "Bỏ hoàn thành" → "Mở lại" (tin + nút + toast)', thu(() => {
    const id = mt.createMgmtTask(P.admin, { title: 'Việc c16 thử Mở lại', group: 'teacher', assigneeUserId: P.mbManager.userId, due: addDays(TODAY, 3) }).id as number;
    xoaNho(); const x = mt.updateMgmtTask(P.mbManager, id, { progress: 'done', on: TODAY });
    xoaNho(); mt.updateMgmtTask(P.admin, id, { progress: 'doing', phienBan: x.updatedAt });
    const tin = conn.prepare(`SELECT title FROM notifications WHERE dedup_key LIKE ?`).all(`gv:van_hanh:${id}:sua:%`) as any[];
    assert(tin.length > 0 && tin.every((n) => n.title.includes('mở lại') && !n.title.includes('bỏ hoàn thành')), `tin: ${JSON.stringify(tin)}`);
    for (const f of ['server/src/worklist/mgmttasks.ts', 'server/src/worklist/hoanThanh.ts', 'server/src/yThuc/sosCha.ts', 'web/src/modules/congViec/KhoiGiaoViec.tsx']) {
      assert(!/'bỏ hoàn thành'|t\('Bỏ hoàn thành'\)|t\('Bấm để bỏ hoàn thành'\)/.test(doc(f)), `${f} còn chữ "bỏ hoàn thành"`);
    }
  }));

  check('N273 c16 · việc tay quá hạn: MỘT tin "Quá hạn" ngày đầu cho người nhận + người giao; chạy lại không báo lần hai; quá hạn lâu không báo', thu(() => {
    assert(typeof mt.baoQuaHanViecTay === 'function', 'thiếu hàm báo quá hạn việc tay');
    const id = viecGv('Việc c16 thử quá hạn');
    const cu = viecGv('Việc c16 quá hạn lâu');
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -1), id);
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -6), cu);
    const tin = (tid: number) => conn.prepare(`SELECT user_id u, title, created_at c FROM notifications WHERE dedup_key LIKE ? ORDER BY user_id`).all(`qua-han-vh:${tid}:%`) as any[];
    mt.baoQuaHanViecTay(TODAY);
    const a = tin(id);
    assert(a.some((n) => n.u === P.coreTeacher.userId) && a.some((n) => n.u === P.mbManager.userId), `người nhận + người giao: ${JSON.stringify(a)}`);
    assert(new Set(a.map((n) => n.u)).size === a.length, 'một người một tin');
    /* N273 c3: người theo dõi cũng nhận "quá hạn" */
    const td = viecGv('Việc c16 quá hạn có người theo dõi');
    conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(td, P.w1Teacher.userId, P.mbManager.userId, TODAY);
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -1), td);
    mt.baoQuaHanViecTay(TODAY);
    assert(tin(td).some((n) => n.u === P.w1Teacher.userId), `người theo dõi nhận tin quá hạn: ${JSON.stringify(tin(td))}`);
    assert(a.every((n) => /Quá hạn/.test(n.title)), `chữ tin: ${a.map((n) => n.title)}`);
    assert(tin(cu).length === 0, 'việc quá hạn lâu không báo (chỉ ngày đầu)');
    mt.baoQuaHanViecTay(TODAY);
    assert(JSON.stringify(tin(id)) === JSON.stringify(a), 'chạy lại không báo lần hai / không làm mới tin');
    assert(/baoQuaHanViecTay\(homNay\)/.test(doc('server/src/ops/doiChieuSo.ts')), 'hàm đêm gọi báo quá hạn việc tay');
  }));

  check('N273 c8 · Mở lại việc chính SOS (không phải Hoàn tác trên toast): chỉ việc chính về Đang làm, việc con đã khép giữ nguyên; Hoàn tác trên toast đảo y nguyên', thu(() => {
    const KV = JSON.stringify(d.KHONG_VIEC_GVCN_SOS);
    const DK = `x.status = 'pending' AND x.phu_trach_id IS NULL AND x.kind NOT IN (SELECT value FROM json_each(?))`;
    const luot = one(`SELECT x.attempt_id AS id FROM sos_coordination_actions x LEFT JOIN viec_sos_cha vc ON vc.attempt_id = x.attempt_id
        WHERE ${DK} AND vc.xong_luc IS NULL AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.doi_tuong_id = x.id AND y.trang_thai = 'cho')
        ORDER BY x.attempt_id LIMIT 1`, KV)?.id as number;
    assert(luot, 'seed: cần lượt SOS có việc con GVCN đang mở');
    const p = loadPrincipal(sc.chaCuaLuot([luot], P.admin).get(luot)?.phuTrach?.id);
    const cua = one(`SELECT x.id FROM sos_coordination_actions x WHERE x.attempt_id = ? AND ${DK} ORDER BY x.id LIMIT 1`, luot, KV).id as number;
    const st = () => one('SELECT status FROM sos_coordination_actions WHERE id = ?', cua).status;
    xoaNho(); sc.hoanThanhCha(p, luot, {});
    assert(st() === 'removed', 'Hoàn thành khép việc con của người bấm (N269 ①)');
    xoaNho(); sc.hoanThanhCha(p, luot, { hoanTac: true, nhanh: true });
    assert(st() === 'pending', 'Hoàn tác trên toast: việc con mở lại y nguyên');
    xoaNho(); sc.hoanThanhCha(p, luot, {});
    xoaNho(); const c = sc.hoanThanhCha(p, luot, { hoanTac: true });
    assert(c.trangThai !== 'xong' && st() === 'removed', `Mở lại về sau: việc chính mở (${c.trangThai}), việc con giữ đã khép (${st()})`);
  }));

  check('N273 c8 · Hoàn tác (toast) lần Mở lại việc quá hạn: về NGUYÊN TRẠNG — hạn cũ, ngày xong cũ, không chuông "Xong", rút "mở lại"', thu(() => {
    const id = viecGv('Việc c8 Hoàn tác quá hạn');
    xoaNho(); mt.updateMgmtTask(P.coreTeacher, id, { progress: 'done', on: addDays(TODAY, -2) });
    conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(addDays(TODAY, -1), id);
    const xong = () => one(`SELECT COUNT(*) n FROM notifications WHERE dedup_key LIKE ?`, `gv:van_hanh:${id}:xong:%`).n as number;
    const x0 = xong();
    xoaNho(); const mo = mt.updateMgmtTask(P.mbManager, id, { progress: 'doing', phienBan: xem(P.mbManager, id).updatedAt });
    assert(mo.due === addDays(TODAY, 3), `Mở lại dời hạn hôm nay + 3: ${mo.due}`);
    xoaNho(); mt.updateMgmtTask(P.mbManager, id, { progress: 'done', nhanh: true, phienBan: mo.updatedAt });
    const r = one('SELECT progress, due_date h, completed_at c FROM tasks WHERE id = ?', id);
    assert(r.progress === 'done' && r.h === addDays(TODAY, -1) && r.c === addDays(TODAY, -2), `nguyên trạng: ${JSON.stringify(r)}`);
    assert(xong() === x0, 'không chuông "Xong" lần hai');
    assert(!(conn.prepare(`SELECT title FROM notifications WHERE dedup_key LIKE ?`).all(`gv:van_hanh:${id}:sua:%`) as any[]).some((n) => n.title.includes('mở lại')), 'rút "mở lại" khỏi chuông');
  }));

  check('N273 c15 · việc con của việc tay: người giữ việc chính không thấy nút Khẩn (máy chủ cũng chặn) — panel khớp máy chủ', thu(() => {
    const id = viecGv('Việc c15 Khẩn việc con');
    xoaNho(); const con = mt.createMgmtTask(P.mbManager, { title: 'Con Khẩn', parentTaskId: id, assigneeUserId: P.w1Teacher.userId, due: addDays(TODAY, 4) }).id as number;
    const ok = ma(() => mt.datKhanVh(P.coreTeacher, con, true, false));
    assert(xem(P.coreTeacher, con).viewer.canKhan === (ok === 200), `nút Khẩn (${xem(P.coreTeacher, con).viewer.canKhan}) khớp máy chủ (${ok})`);
  }));

  check('N273 · sửa việc đã xong rồi Mở lại trong 30 phút: MỘT chuông giữ đủ ("đổi phụ trách: …, mở lại") — người mới biết mình được giao', thu(() => {
    const id = viecGv('Việc c16 đổi người rồi mở lại');
    xoaNho(); mt.updateMgmtTask(P.coreTeacher, id, { progress: 'done', on: TODAY });
    xoaNho(); mt.editMgmtTask(P.mbManager, id, { assigneeUserId: P.w1Teacher.userId, phienBan: xem(P.mbManager, id).updatedAt });
    xoaNho(); mt.updateMgmtTask(P.mbManager, id, { progress: 'doing', phienBan: xem(P.mbManager, id).updatedAt });
    const n = one(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, P.w1Teacher.userId, `gv:van_hanh:${id}:sua:%`)?.title ?? '';
    assert(n.includes('đổi phụ trách') && n.includes('mở lại'), `tin người mới: ${n}`);
  }));

  check('N275 · Mở lại có hộp hỏi đủ ý (làm gì · việc nào · hệ quả · nút đúng hành động), không "Chắc chưa?"', () => {
    const k = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/export function HopMoLai/.test(k), 'thiếu hộp hỏi Mở lại dùng chung');
    assert(/t\('Mở lại việc'\)/.test(k) && /t\('Để nguyên'\)/.test(k), 'hai nút "Mở lại việc" · "Để nguyên"');
    assert(/t\('Mở lại việc “\{ten\}”\?'/.test(k) && /t\('Việc về Đang làm'\)/.test(k) && /t\('được báo'\)/.test(k), 'câu hỏi nêu tên việc + hệ quả (Đang làm, hạn, ai được báo)');
    assert(/onClick=\{\(\) => \(ht\.xong \? setHoiMo\(true\) : void doiHoanThanh\(true\)\)\}/.test(k), 'nút Hoàn thành khi đã xong → hỏi trước');
    assert(!/Chắc chưa/.test(k), 'không "Chắc chưa?"');
    assert(/ref=\{nutDe\}/.test(k) && /nutDe\.current\?\.focus\(\)/.test(k), 'mở hộp: con trỏ vào "Để nguyên" — Esc chỉ đóng hộp, không đóng panel');
    assert(/if \(xong\) setHanDoi\(null\)/.test(k) && /v\?\.doi \? null : v/.test(doc('web/src/ui/DongHan.tsx')), 'Hoàn tác Mở lại: ô hạn tắt "Đã đổi hạn · Hoàn tác"');
    const m = doc('web/src/modules/worklist/MgmtTasksPage.tsx');
    assert(/<HopMoLai/.test(m) && /key: 'mo-lai'[^\n]*setHoiMo\(true\)/.test(m), 'panel việc tay: ⋯ Mở lại → cùng hộp hỏi');
  });
}
