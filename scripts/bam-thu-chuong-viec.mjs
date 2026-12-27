// Chủ SP 17/12 (lời TVV): bấm tin ở mục "Cập nhật" của chuông thì không thấy việc. Bấm thử theo vai TVV, BẤM TRONG HỘP CHUÔNG (đường `moTin` → navigate trong app):
// {việc chính SOS, Trao đổi với PH} × {TVV phụ trách, TVV theo dõi} × {tin "bỏ hoàn thành", tin "bình luận"} + tin CŨ `?theo-doi=bao_ph:id` của người phụ trách.
// Chạy trên BẢN CHÉP DB (không ghi DB nguồn), tự bật + tắt API + Vite của mình, tự sinh tin trên bản chép.
// Chạy: npm run build:server, rồi  PW=<đường tới playwright/index.mjs> node scripts/bam-thu-chuong-viec.mjs <db nguồn .sqlite> <thư mục ra>
// (PORT / WEB_PORT đổi cổng; TRUOC=1 đổi tên ảnh `truoc-*`). Ảnh .png ở thư mục ra — KHÔNG commit.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [nguon, raArg] = process.argv.slice(2);
if (!nguon || !raArg) { console.error('Dùng: node scripts/bam-thu-chuong-viec.mjs <db nguồn .sqlite> <thư mục ra>'); process.exit(2); }
const ra = path.resolve(raArg);
const goc = fileURLToPath(new URL('../', import.meta.url));
const PORT = process.env.PORT ?? '4351', WEB_PORT = process.env.WEB_PORT ?? '5351';
const BASE = `http://localhost:${WEB_PORT}`;
const TIEN_TO = process.env.TRUOC ? 'truoc' : 'sau';
fs.mkdirSync(ra, { recursive: true });
const dbChep = path.join(ra, 'bam-thu.sqlite');
for (const d of ['-wal', '-shm']) fs.rmSync(dbChep + d, { force: true });   // WAL của lần chạy trước làm hỏng bản chép mới
fs.copyFileSync(path.resolve(nguon), dbChep);
const env = { ...process.env, PISA_DB: dbChep, PORT, WEB_PORT, VAO_NHANH: '1' };
for (const k of Object.keys(env)) if (k.startsWith('TURSO') || k.startsWith('LIBSQL')) delete env[k];

const con = [];
const chay = (args) => con.push(spawn(process.execPath, args, { cwd: goc, env, stdio: ['ignore', fs.openSync(path.join(ra, `may-chu-${con.length}.log`), 'w'), 'inherit'] }));
let trinh;
const tat = async () => { await trinh?.close().catch(() => {}); for (const c of con) c.kill(); };
const canhGac = setTimeout(async () => { console.error('QUÁ 8 PHÚT — dừng'); await tat(); process.exit(1); }, 8 * 60_000);

/* Bản chép thật (mig.sqlite 11/12): Trao đổi với PH · Phối hợp SOS #564 (em ở UB FT 16, chi nhánh 4) — TVV phụ trách THEO LUẬT (cột phụ trách rỗng) = 80,
   GVCN = 25, lượt SOS (việc chính) = 1485. TVV 66 cùng chi nhánh: thêm làm người theo dõi cả hai việc. */
const BAO_PH = 564, LUOT = 1485, TVV_PT = 80, TVV_TD = 66, GVCN = 25, HEAD = 60;
const bang = [];
const ghi = (ten, ok, chiTiet) => { bang.push({ ten, ok }); console.log(`${ok ? 'ĐẠT' : 'HỎNG'} · ${ten}${chiTiet ? ` — ${chiTiet}` : ''}`); };

try {
  chay(['dist-server/server/src/index.js']);
  chay(['node_modules/vite/bin/vite.js']);
  for (let i = 0; ; i += 1) {
    if (await fetch(`${BASE}/api/demo/session`).then((r) => r.ok, () => false)) break;
    if (i > 120) throw new Error('máy chủ không lên sau 60 s');
    await new Promise((r) => setTimeout(r, 500));
  }
  const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
  trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());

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

  /* Sinh tin trên bản chép. */
  const ctxG = await phien(GVCN), ctxPt = await phien(TVV_PT);
  await goi(ctxG, 'post', `/giao-viec/bao_ph/${BAO_PH}/theo-doi`, { userIds: [TVV_TD] });
  await goi(ctxG, 'post', `/phoi-hop-sos/luot/${LUOT}/viec-chinh/theo-doi`, { userIds: [TVV_TD] });
  await goi(ctxG, 'post', `/phoi-hop-sos/luot/${LUOT}/viec-chinh/hoan-thanh`, { hoanTac: true }).catch((e) => console.log('  (Mở lại:', e.message.slice(0, 120), ')'));   // Đợt 42a: không còn Hoàn thành; Mở lại chỉ khi tuyến đã xong
  await goi(ctxG, 'post', `/binh-luan/sos/${LUOT}`, { noiDung: 'Thử bình luận SOS' });
  await goi(ctxPt, 'put', `/giao-viec/bao_ph/${BAO_PH}/chu`, { khoi: 'ket_qua', noiDung: 'Đã gọi PH (thử)', noiDungCu: null }).catch((e) => console.log('  (ghi Kết quả:', e.message.slice(0, 120), ')'));
  const thuGoi = (...a) => goi(...a).catch((e) => console.log('  (bỏ qua:', e.message.slice(0, 140), ')'));
  await thuGoi(ctxPt, 'post', `/giao-viec/bao_ph/${BAO_PH}/hoan-thanh`, { xong: true });
  const ctxH = await phien(HEAD);
  await thuGoi(ctxH, 'post', `/giao-viec/bao_ph/${BAO_PH}/hoan-thanh`, { xong: false });   // "… đã bỏ hoàn thành · Trao đổi với PH · …" (GVCN không bấm được — Head)
  await thuGoi(ctxH, 'post', `/giao-viec/bao_ph/${BAO_PH}/khan`, { khan: true, khanCu: false });   // "Khẩn cấp · Trao đổi với PH · …" (cùng đường link `baoTheoDoiLo`)
  await goi(ctxG, 'post', `/binh-luan/bao_ph/${BAO_PH}`, { noiDung: 'Thử bình luận Trao đổi PH' });

  const tinCua = async (ctx) => { const r = await goi(ctx, 'get', '/notifications'); return Array.isArray(r) ? r : r.ds ?? r.items ?? r.tin ?? []; };
  const ds = { [TVV_PT]: await tinCua(ctxPt), [TVV_TD]: await tinCua(await phien(TVV_TD)) };
  for (const [u, l] of Object.entries(ds)) console.log(`  tin của ${u}:`, l.slice(0, 8).map((n) => `${n.title.slice(0, 50)} → ${n.duong}`).join('\n    '));

  /** Chữ của tin trong hộp chuông: câu + tên việc, viết bằng đúng hàm của web (`cauDong`). */
  const { gopTin, cauDong } = await import('../dist-server/shared/domain/index.js');
  const hangCua = (n) => { const c = cauDong(gopTin([n], false)[0], '', ''); return [c.dau.map((x) => x.chu).join(''), c.viec].filter(Boolean); };

  /** Bấm tin trong hộp chuông (đang đứng ở /cong-viec — như TVV), đợi, đọc panel + đếm GET sau khi bấm. */
  const thu = async (ma, userId, timTin, o) => {
    if (process.env.CHI && !ma.startsWith(process.env.CHI)) return;
    const n = o.duong ? null : ds[userId].find((x) => timTin(x));
    if (o.khongGui) { ghi(ma, !n, n ? `có tin ngoài luật: ${n.title}` : `không gửi — đúng luật (${o.khongGui})`); return; }
    if (!o.duong && !n) { ghi(ma, false, 'không có tin này (máy chủ không gửi)'); return; }
    for (const rong of [1440, 375]) {
      const ctx = await phien(userId, rong, rong === 375 ? 812 : 900);
      const p = await ctx.newPage();
      const loiTrang = [];
      p.on('pageerror', (e) => loiTrang.push(e.message));
      if (process.env.DEBUG_URL) { p.on('console', (m) => console.log('   [console]', m.text().slice(0, 300))); await p.addInitScript(() => { for (const k of ['pushState', 'replaceState']) { const f = history[k]; history[k] = function (...a) { console.log(k, a[2], new Error().stack.split('\n').slice(2, 9).join(' <- ')); return f.apply(this, a); }; } }); }
      const req = [];
      let dem = false;
      p.on('request', (r) => { const u = new URL(r.url()); if (dem && u.pathname.startsWith('/api/') && r.method() === 'GET') req.push(u.pathname.slice(4) + u.search); });
      if (o.duong) { dem = true; await p.goto(`${BASE}${o.duong}`, { timeout: 120_000 }); }
      else {
        await p.goto(`${BASE}/cong-viec`, { timeout: 120_000 });
        await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
        await p.locator('button[aria-label^="Thông báo"]').first().click();
        const dong = (o.hang ?? hangCua(n)).reduce((l, chu) => l.filter({ hasText: chu }), p.locator('.tbc-hop button.tbc-mo'));
        /* Tin nhóm "viec" (Khẩn cấp của người phụ trách) không ở mục Cập nhật — mở "Xem tất cả". */
        if (!(await dong.first().waitFor({ timeout: 6_000 }).then(() => true, () => false))) {
          await p.getByRole('button', { name: /Xem tất cả/ }).first().click();
          await dong.first().waitFor({ timeout: 15_000 });
        }
        await p.screenshot({ path: path.join(ra, `${TIEN_TO}-${ma}-chuong-${rong}.png`) });
        dem = true;
        await dong.first().click();
      }
      await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
      await p.locator('.pn-than, [role=status]').first().waitFor({ timeout: 20_000 }).catch(() => {});   // Vite dev: mảnh panel biên dịch lần đầu chậm
      await p.waitForTimeout(1500);
      const t = await p.evaluate(() => {
        const than = document.querySelector('.pn-than');
        const khung = than?.closest('section[aria-label], [role=dialog][aria-label]');
        return { url: location.pathname + location.search, panel: khung?.getAttribute('aria-label') ?? (than ? '(panel)' : null),
          bl: !!document.querySelector('section.bl'), status: [...document.querySelectorAll('[role=status]')].map((x) => x.textContent.trim()).filter(Boolean),
          tab: document.querySelector('[role=tab][aria-selected=true]')?.textContent?.trim() ?? null };
      });
      await p.screenshot({ path: path.join(ra, `${TIEN_TO}-${ma}-${rong}.png`) });
      if (rong === 1440) {
        const kq = o.khop(t);
        console.log(`  ${ma}: ${n?.duong ?? o.duong} → ${t.url} · panel "${t.panel}" · bl ${t.bl} · tab ${t.tab} · GET ${req.length}: ${req.join(' | ')}`);
        ghi(`${ma} (1440)`, kq === true && !loiTrang.length, kq === true ? loiTrang[0] : `${kq} · status ${JSON.stringify(t.status)}`);
      } else ghi(`${ma} (375 không cuộn ngang)`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      await ctx.close();
    }
  };
  const moPanel = (chu) => (t) => (t.panel && t.panel.includes(chu) && !t.status.some((s) => /đã xong hoặc không còn|chỉ được bình luận|không mở được/.test(s))) || `không mở panel "${chu}"`;
  const moPanelBl = (chu) => (t) => (moPanel(chu)(t) === true && t.bl) || `không mở panel "${chu}" kèm Bình luận`;

  const boXong = (cua) => (x) => /bỏ hoàn thành/.test(x.title) && x.title.includes(cua);
  const binhLuan = (cua) => (x) => /bình luận ·/.test(x.title) && x.title.includes(cua);
  await thu('sos-bo-xong-tvv-td', TVV_TD, boXong('· SOS ·'), { khop: moPanel('SOS') });
  await thu('sos-bo-xong-tvv-giu-con', TVV_PT, boXong('· SOS ·'), { khop: moPanel('SOS') });
  /* PR-TB2 XM-1: bình luận việc chính SOS chỉ chuông người phụ trách (GVCN) + người được trả lời — người theo dõi / giữ việc con không nhận. */
  await thu('sos-bl-tvv-td', TVV_TD, binhLuan('· SOS ·'), { khongGui: 'PR-TB2: SOS chỉ báo phụ trách' });
  await thu('sos-bl-tvv-giu-con', TVV_PT, binhLuan('· SOS ·'), { khongGui: 'PR-TB2: SOS chỉ báo phụ trách' });
  await thu('baoph-bo-xong-tvv-pt', TVV_PT, boXong('Trao đổi với PH'), { khop: moPanel('') });
  await thu('baoph-bo-xong-tvv-td', TVV_TD, boXong('Trao đổi với PH'), { khop: moPanel('') });
  const khan = (x) => /^Khẩn cấp ·/.test(x.title) && x.title.includes('Trao đổi với PH');
  await thu('baoph-khan-tvv-pt', TVV_PT, khan, { hang: ['Khẩn', 'Trao đổi với PH · Phối hợp SOS'], khop: moPanel('') });
  await thu('baoph-khan-tvv-td', TVV_TD, khan, { hang: ['Khẩn', 'Trao đổi với PH · Phối hợp SOS'], khop: moPanel('') });
  await thu('baoph-bl-tvv-pt', TVV_PT, binhLuan('Trao đổi với PH'), { khop: moPanelBl('') });
  /* NHOM_SU_KIEN.binh_luan = ['biet', 'bo']: người theo dõi không nhận chuông bình luận (chỉ khi được trả lời / nhắc @). */
  await thu('baoph-bl-tvv-td', TVV_TD, binhLuan('Trao đổi với PH'), { khongGui: 'binh_luan: theo dõi = bo' });
  await thu('tin-cu-theo-doi-tvv-pt', TVV_PT, null, { duong: `/cong-viec?theo-doi=bao_ph:${BAO_PH}`, khop: moPanel('') });
  await thu('tin-cu-theo-doi-bl-tvv-pt', TVV_PT, null, { duong: `/cong-viec?theo-doi=bao_ph:${BAO_PH}&bl=1`, khop: moPanelBl('') });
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
