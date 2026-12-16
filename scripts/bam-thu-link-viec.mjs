// PR-04 (rà toàn web 16/12, K3-03 · B5-03): `linkViecNgoaiDanhSach` — mở `/cong-viec?viec=mgmt:<id>` khi việc KHÔNG nằm trong danh sách đang tải.
// Năm tình huống: người giao (không phụ trách) · GĐCN chi nhánh khác chi nhánh đã nhớ · việc đã xong · việc đã xoá · không có quyền.
// Chạy trên BẢN CHÉP DB: chép <db nguồn> sang <thư mục ra>/bam-thu.sqlite (không ghi DB nguồn), tự bật + tắt API + Vite của mình, tự tạo việc thử trên bản chép.
// Chạy: npm run build:server, rồi  PW=<đường tới playwright/index.mjs> node scripts/bam-thu-link-viec.mjs <db nguồn .sqlite> <thư mục ra>
// (PORT / WEB_PORT đổi cổng; TRUOC=1 chỉ đổi tên ảnh `truoc-*` để chụp bản chưa sửa; BUILD=1 đo trên bản build + `vite preview` — không StrictMode,
// số request đúng như bản chạy thật). Ảnh .png ở thư mục ra — KHÔNG commit.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [nguon, raArg] = process.argv.slice(2);
if (!nguon || !raArg) { console.error('Dùng: node scripts/bam-thu-link-viec.mjs <db nguồn .sqlite> <thư mục ra>'); process.exit(2); }
const ra = path.resolve(raArg);
const goc = fileURLToPath(new URL('../', import.meta.url));
const PORT = process.env.PORT ?? '4344', WEB_PORT = process.env.WEB_PORT ?? '5344';
const BASE = `http://localhost:${WEB_PORT}`;
const TIEN_TO = process.env.TRUOC ? 'truoc' : 'sau';
fs.mkdirSync(ra, { recursive: true });
const dbChep = path.join(ra, 'bam-thu.sqlite');
fs.copyFileSync(path.resolve(nguon), dbChep);
const env = { ...process.env, PISA_DB: dbChep, PORT, WEB_PORT, VAO_NHANH: '1' };   // bản chép không phải seed → bật "Vào nhanh" (chỉ trên bản chép này)
for (const k of Object.keys(env)) if (k.startsWith('TURSO') || k.startsWith('LIBSQL')) delete env[k];

const con = [];
const chay = (args) => con.push(spawn(process.execPath, args, { cwd: goc, env, stdio: ['ignore', fs.openSync(path.join(ra, `may-chu-${con.length}.log`), 'w'), 'inherit'] }));
let trinh;
const tat = async () => { await trinh?.close().catch(() => {}); for (const c of con) c.kill(); };
const canhGac = setTimeout(async () => { console.error('QUÁ 8 PHÚT — dừng'); await tat(); process.exit(1); }, 8 * 60_000);

/* Người thử (bản chép thật): TVV giao + TVV nhận cùng CP · TVV BC ngoài việc · GĐCN nhiều chi nhánh (MB · BC · CP). */
const GIAO = 68, NHAN = 73, NGOAI = 82, GDCN = 33, CN_NHO = '1';
const bang = [];
const ghi = (ten, ok, chiTiet) => { bang.push({ ten, ok }); console.log(`${ok ? 'ĐẠT' : 'HỎNG'} · ${ten}${chiTiet ? ` — ${chiTiet}` : ''}`); };

try {
  chay(['dist-server/server/src/index.js']);
  if (process.env.BUILD) {
    const dist = path.join(ra, 'dist-web');
    const b = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist, '--emptyOutDir'], { cwd: goc, env, encoding: 'utf8', timeout: 4 * 60_000 });
    if (b.status !== 0) throw new Error(`vite build lỗi: ${(b.stderr || b.stdout).slice(-600)}`);
    chay(['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', WEB_PORT, '--strictPort']);
  } else chay(['node_modules/vite/bin/vite.js']);
  for (let i = 0; ; i += 1) {
    if (await fetch(`${BASE}/api/demo/session`).then((r) => r.ok, () => false)) break;
    if (i > 120) throw new Error('máy chủ không lên sau 60 s');
    await new Promise((r) => setTimeout(r, 500));
  }
  const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
  trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());

  /** Một ngữ cảnh trình duyệt (cookie riêng) đăng nhập bằng "Vào nhanh" của người `userId`. */
  const phien = async (userId, rong = 1440, cao = 900) => {
    const ctx = await trinh.newContext({ viewport: { width: rong, height: cao }, colorScheme: 'dark' });
    ctx.setDefaultTimeout(20_000);
    const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId } });
    if (!r.ok()) throw new Error(`đăng nhập ${userId}: ${r.status()} ${await r.text()}`);
    return ctx;
  };
  const goi = async (ctx, method, duong, data) => {
    const r = await ctx.request[method](`${BASE}/api${duong}`, data ? { data } : undefined);
    if (!r.ok()) throw new Error(`${method} ${duong}: ${r.status()} ${await r.text()}`);
    return r.json();
  };
  const han = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const taoViec = async (ctxGiao, ten) => (await goi(ctxGiao, 'post', '/mgmt-tasks', { title: ten, assigneeUserId: NHAN, due: han, note: 'PR-04 bấm thử' })).id;

  const ctxGiao = await phien(GIAO), ctxNhan = await phien(NHAN);
  const viecMo = await taoViec(ctxGiao, 'PR04 Việc đang mở của người giao');
  const viecXong = await taoViec(ctxGiao, 'PR04 Việc đã xong');
  await goi(ctxNhan, 'post', `/mgmt-tasks/${viecXong}/update`, { progress: 'done' });
  const viecXoa = await taoViec(ctxGiao, 'PR04 Việc đã xoá');
  await goi(ctxGiao, 'delete', `/mgmt-tasks/${viecXoa}`);

  /** Mở link, đếm request, chụp 1440 + 375. `khop`: kiểm kết quả trên trang. */
  const thu = async (ma, userId, id, khop, o = {}) => {
    for (const rong of [1440, 375]) {
      const ctx = await phien(userId, rong, rong === 375 ? 812 : 900);
      const p = await ctx.newPage();
      if (o.cnNho) await p.addInitScript(([k, v]) => localStorage.setItem(k, v), [`pisa.chiNhanh.${userId}`, o.cnNho]);
      const req = [];
      p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && (r.method() === 'GET' || process.env.DEBUG_REQ)) req.push((r.method() === 'GET' ? '' : r.method() + ' ') + u.pathname.slice(4) + u.search); });
      const loiTrang = [];
      p.on('pageerror', (e) => loiTrang.push(e.message));
      await p.goto(`${BASE}/cong-viec?viec=mgmt:${id}`, { timeout: 120_000 });
      await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const chu = await p.evaluate(() => document.body.innerText);
      const trang = { chu, status: await p.locator('[role=status]').allInnerTexts(), url: p.url(), linkXoa: await p.locator('.vung-toast button', { hasText: 'Đã xoá' }).count() };   // N251 ⑤ (PR-38a): toast + nút Đã xoá, không ô chữ
      await p.screenshot({ path: path.join(ra, `${TIEN_TO}-${ma}-${rong}.png`) });
      const soCT = req.filter((x) => x === `/mgmt-tasks/${id}`).length;
      const soDx = req.filter((x) => x.startsWith('/my-work/da-xong')).length;
      const soDs = req.filter((x) => x.startsWith('/my-work') && !x.startsWith('/my-work/da-xong')).length;
      if (rong === 1440) {
        if (process.env.DEBUG_REQ) console.log('   ', req.join(' | '));
        console.log(`  ${ma}: GET chi tiết ${soCT} · da-xong ${soDx} · /my-work ${soDs} · request ${req.length}`);
        const kq = khop({ ...trang, soCT, soDx, soDs });
        ghi(`${ma} (1440)`, kq === true && loiTrang.length === 0, typeof kq === 'string' ? kq : loiTrang[0]);
      } else {
        ghi(`${ma} (375 không cuộn ngang)`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      }
      await ctx.close();
    }
  };
  const khongBaoNham = (t) => !t.status.some((s) => /đã xong hoặc không còn/.test(s)) && !/Việc này đã xong hoặc không còn/.test(t.chu);

  await thu('nguoi-giao', GIAO, viecMo, (t) => (khongBaoNham(t) && t.chu.includes('PR04 Việc đang mở của người giao') && t.soCT === 1 && t.soDx === 0) || `panel không mở / request lạ: ${JSON.stringify(t.status)}`);
  await thu('gdcn-khac-chi-nhanh', GDCN, viecMo, (t) => (khongBaoNham(t) && t.chu.includes('PR04 Việc đang mở của người giao') && t.soCT <= 1) || `panel không mở: ${JSON.stringify(t.status)}`, { cnNho: CN_NHO });
  await thu('viec-da-xong', GIAO, viecXong, (t) => (khongBaoNham(t) && t.chu.includes('PR04 Việc đã xong') && t.soCT === 1) || `không mở được việc đã xong: ${JSON.stringify(t.status)}`);
  await thu('viec-da-xoa', GIAO, viecXoa, (t) => (t.status.some((s) => /đã xoá/.test(s)) && t.linkXoa === 1 && t.soCT === 1) || `thiếu câu "đã xoá" + nút: ${JSON.stringify(t.status)} / link ${t.linkXoa}`);
  await thu('khong-quyen', NGOAI, viecMo, (t) => (t.status.some((s) => /Vai trò|không được giao|quyền/.test(s)) && !t.chu.includes('PR04 Việc đang mở của người giao') && t.soCT === 1) || `thiếu lý do quyền: ${JSON.stringify(t.status)}`);
} catch (e) {
  console.error(e);
  bang.push({ ten: 'lỗi chạy', ok: false });
} finally {
  clearTimeout(canhGac);
  await tat();
}
const hong = bang.filter((b) => !b.ok);
console.log(`\n${bang.length - hong.length}/${bang.length} đạt`);
process.exit(hong.length ? 1 : 0);
