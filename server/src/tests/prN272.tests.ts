/**
 * N272 (PR-52) — 10 lỗi N1 a1–a10 của đợt rà 17/12 (`docs/superpowers/specs/2026-12-17-ra-cong-viec-ux/ra-task-case-ket-qua.md`).
 * Ở đây: a1 a2 a3 a4 a6 a7 a10 (web soi mã + hàm thuần + việc tay). a5 a8 a9 (Case) ở `prHoanTacXn.tests.ts` (dùng chung Case Progress Writing).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrN272Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const kp: any = await import('../../../shared/domain/khoPanel.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN272 · PR-52 lỗi N1 a1–a10');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  check('N272 a1 · Trao đổi với PH: Hoàn thành ngay sau khi gõ Kết quả — chờ lần lưu Kết quả, nhận ra ô đang gõ (OSoan = contenteditable), ô dựng lại không mất chữ', () => {
    const s = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/\[data-o=ketQua\] \[contenteditable\]/.test(s) && !/\[data-o=ketQua\] textarea/.test(s), 'bộ chọn ô đang gõ phải theo contenteditable của OSoan');
    assert(/kqDang\.current/.test(s) && /await kqDang\.current/.test(s), 'Hoàn thành phải chờ lần lưu Kết quả đang chạy');
    assert(/chuTruoc/.test(s), 'OChu: chữ máy chủ đổi mà nháp chưa động → nháp theo chữ mới (không lưu "" đè)');
  });

  check('N272 a2 · Mô tả Case: chọn nguyên nhân 2 ngay sau nguyên nhân 1 — lần lưu sau gửi nhóm mới nhất trước khi báo "Đã lưu"', () => {
    const s = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/nhomRef\.current = nhomNhap;/.test(s) && /const nhom = nhomRef\.current;/.test(s), 'lần lưu đọc nhóm mới nhất qua ref (hẹn giờ giữ `luu` cũ)');
    assert(/nhomRef\.current\.join\(\) !== nhom\.join\(\)[^\n]*api\.patch[^\n]*\.\.\.kem\(nhomRef\.current\)/.test(s) && /const kem = [^\n]*nhom\b/.test(s), 'chọn thêm nhóm lúc đang gửi → gửi bù trước khi báo "Đã lưu"');
  });

  check('N272 a3 · nhóm gộp tan (`gop:…` → `action:…`): nháp ô của HV khác chuyển sang khoá mới một lần; link / F5 khoá gộp cũ vẫn mở được việc', () => {
    const m = new Map<string, string>();
    const kho = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k),
      key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
    kp.ghiNhap(kho, 'gop:kq-pa:1', 'ket-qua:7', 'chữ gõ dở', false);
    assert(kp.docNhapTuViec(kho, 'action:9', 'ket-qua:7', 'gop:kq-pa:1') === 'chữ gõ dở', 'nháp dưới khoá cũ phải đọc được qua khoá mới');
    assert(kp.docNhap(kho, 'action:9', 'ket-qua:7') === 'chữ gõ dở' && kp.docNhap(kho, 'gop:kq-pa:1', 'ket-qua:7') === undefined, 'nháp chuyển sang khoá mới, khoá cũ xoá');
    kp.ghiNhap(kho, 'gop:kq-pa:1', 'ket-qua:8', 'cũ', false);
    kp.ghiNhap(kho, 'action:9', 'ket-qua:8', 'mới', false);
    assert(kp.docNhapTuViec(kho, 'action:9', 'ket-qua:8', 'gop:kq-pa:1') === 'mới', 'khoá mới đã có nháp → giữ nháp mới');
    assert(/cu=\{khoaGopCua\(p\.it\)\}/.test(doc('web/src/modules/congViec/PanelViec.tsx')), 'PanelViec truyền khoá gộp cũ cho NhapViec');
    assert(/khoa\.startsWith\('gop:'\) && khoaGopCua\(d\) === khoa/.test(doc('server/src/worklist/moViec.ts')), 'mở việc theo khoá gộp cũ → dòng lẻ mang khoá gộp đó');
  });

  check('N272 a4 · việc tay Dừng hẳn: người giao / người nhận có "Mở lại" (canMoLai), mở lại về đang làm, dừng lại được (Hoàn tác)', thu(() => {
    const id = mt.createMgmtTask(P.admin, { title: 'Việc N272 thử Mở lại', group: 'teacher', assigneeUserId: P.mbManager.userId, due: addDays(TODAY, 3) }).id as number;
    xoaNho(); conn.prepare(`UPDATE tasks SET progress = 'stopped' WHERE id = ?`).run(id);   // N273 c15: việc tay không còn Dừng hẳn — việc đã dừng từ trước (dữ liệu cũ) vẫn Mở lại được
    xoaNho();
    const v: any = mt.mgmtTaskDetail(P.admin, id);
    assert(v.progress === 'stopped' && v.viewer.canMoLai === true, `người giao phải có Mở lại: ${JSON.stringify(v.viewer)}`);
    xoaNho(); assert((mt.mgmtTaskDetail(P.mbManager, id) as any).viewer.canMoLai === true, 'người nhận cũng mở lại được');
    xoaNho(); mt.updateMgmtTask(P.admin, id, { progress: 'doing', phienBan: v.updatedAt });
    xoaNho();
    const sau: any = mt.mgmtTaskDetail(P.admin, id);
    assert(sau.progress === 'doing' && sau.viewer.canMoLai === false && sau.viewer.canDung === false, `sau Mở lại: ${sau.progress}`);   // N273 c15: không còn Dừng hẳn việc tay
    const tin = (): any[] => conn.prepare(`SELECT title, body FROM notifications WHERE dedup_key LIKE ? ORDER BY id`).all(`gv:van_hanh:${id}:%`);
    const t1 = tin();
    assert(!JSON.stringify(t1).includes('bỏ hoàn thành'), `Mở lại việc Dừng hẳn không báo "bỏ hoàn thành": ${JSON.stringify(t1)}`);
    xoaNho(); mt.updateMgmtTask(P.admin, id, { progress: 'stopped', reason: 'Không cần nữa', nhanh: true, phienBan: sau.updatedAt });
    assert(tin().length <= t1.length && !tin().some((n) => n.title.startsWith('Dừng hẳn')), 'Hoàn tác Mở lại không sinh thêm chuông "Dừng hẳn" (N273: còn rút "mở lại")');
    xoaNho(); assert((mt.mgmtTaskDetail(P.admin, id) as any).progress === 'stopped', 'Hoàn tác Mở lại = dừng lại');
    const w = doc('web/src/modules/worklist/MgmtTasksPage.tsx');
    assert(/canMoLai && !data\.viewer\.viecTay \? \[\{ key: 'mo-lai'/.test(w) && /data\.viewer\.canMoLai && <button[^>]*onClick=\{\(\) => void moLai\(\)\}>\{t\('Mở lại'\)\}/.test(w) && !/setHoiMo/.test(w), 'Mở lại: việc tuyến ở ⋯, việc tay dừng cũ ở dòng "Đã dừng (cũ) · Mở lại" (PR-64)');
    assert(/baoDoi\?\.\(\{ loai: 'van_hanh'[^\n]*moLai, taiLai: true \}\)/.test(w) && !/else onDone\(\)/.test(w), 'Mở lại / Hoàn tác (dừng lại) báo Công việc tải lại, không "xong" (không tô ✓)');
  }));

  check('N272 a6 · Hoàn tác Xác nhận PA trong nhóm: danh sách bỏ ✓ / "n xong" / băng "Đã lưu"; "Việc tiếp ›" không mang băng cũ', () => {
    const h = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    const g = h.slice(h.indexOf('const ghiHoanTac'), h.indexOf('const ghiHoanTac') + 700);
    assert(/boAnCho\(k\)/.test(g) && /setGiu\(/.test(g) && /setOLai\(/.test(g) && /setVuaLuu\(/.test(g), 'ghiHoanTac(k, null) phải bỏ giữ chỗ ✓ + băng vừa lưu');
    assert(/else if \(bao\) \{ reload\(\); bao\.daLuu\(null\); \}/.test(doc('web/src/modules/cases/CasePanel.tsx')), 'ThePa Hoàn tác báo "vừa Hoàn tác", không gọi lamMoi (= báo "đã làm")');
    const n = doc('web/src/modules/students/NganCase.tsx');
    assert(/setLuu\(x \? \{ tt: 'da'/.test(n) && /if \(!x\) \{ if \(cv\) cv\.bao\(null\); else onChanged\?\.\(\); \}/.test(n), 'NganCase: null bỏ "✓ Đã lưu" và báo Công việc');
    assert(/if \(!x\) \{ ghiHoanTac\(chon\.key, null\); invalidate\('\/my-work'\); return; \}/.test(h), 'Công việc nhận bao(null) → về chưa xong + tải lại Đã hoàn thành');
    assert(/if \(cv\) cv\.bao\(null\); else onDaLam\(\);/.test(doc('web/src/modules/congViec/XacNhanPaLo.tsx')), 'Hoàn tác "Xác nhận cả" nhóm: báo về chưa xong, không onDaLam (✓ giả)');
    const c = doc('web/src/modules/yThuc/CaseSosControls.tsx');
    assert(/if \(htCaseLo\) htCaseLo\(data\.id\); else cv\?\.bao\(null\);/.test(c) && /BaoHoanTacCase\.Provider value=\{boXongCase\}/.test(doc('web/src/modules/congViec/CaseLo.tsx')),
      'a5: Hoàn tác Xác nhận Case → nhóm bỏ ✓ HV (còn n), một việc → dòng bỏ ✓');
  });

  /* N321 (chủ SP 22/12): bỏ câu mẫu — ô chung mở ra trống; trống thì PA đã có nội dung GV ghi giữ nội dung đó (nhãn máy gán không tính). */
  check('N272 a7 · Xác nhận cả nhóm: ô chung trống → PA đã có nội dung GV ghi giữ nội dung của nó', () => {
    const s = doc('web/src/modules/congViec/XacNhanPaLo.tsx');
    assert(/moTa\.trim\(\) \? '' : noiDungGvCuaPa\(x\.pa\?\.moTa\)/.test(s), 'PA có nội dung GV gửi lại nội dung đó khi ô chung trống');
  });

  check('N272 a10 · panel còn chữ chưa lưu (ô lưu lỗi): tải lại / đóng thẻ → trình duyệt hỏi', () => {
    const s = doc('web/src/ui/KhungPanel.tsx');
    assert(/if \(!daSua \|\| !mat\) return undefined;[\s\S]{0,200}addEventListener\('beforeunload'/.test(s), 'KhungPanel thêm beforeunload khi còn chữ chỉ ở state');
  });
}
