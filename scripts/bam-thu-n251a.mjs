// PR-38a (N251, chủ SP 16/12): khung panel chung tại gốc — bấm thử `/cong-viec?viec=<khoá>` khi việc KHÔNG nằm trong danh sách đang tải.
// Ca: việc ĐÃ XONG (Bước tiếp · Thi thật) của TVV · QT / Head mở việc người khác · ngoài quyền (toast, không màn chữ) · khoá không còn.
// Mỗi ca: panel có khối việc (Phụ trách…) + Tuyến, đúng MỘT request `/my-work/mo`, không "đã xong hoặc không còn"; ảnh CẢ MÀN 1440 / 1280 / 375.
// Chạy trên BẢN CHÉP DB (không ghi DB nguồn): npm run build:server, rồi  PW=<playwright/index.mjs> node scripts/bam-thu-n251a.mjs <db nguồn .sqlite> <thư mục ra>
// Ca dùng id của bản chép thật 11/12 (`pisa-mig/mig.sqlite`) — DB khác thì đổi CA. Ảnh .png ở thư mục ra — KHÔNG commit.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [nguon, raArg] = process.argv.slice(2);
if (!nguon || !raArg) { console.error('Dùng: node scripts/bam-thu-n251a.mjs <db nguồn .sqlite> <thư mục ra>'); process.exit(2); }
const ra = path.resolve(raArg);
const goc = fileURLToPath(new URL('../', import.meta.url));
const PORT = process.env.PORT ?? '4351', WEB_PORT = process.env.WEB_PORT ?? '5351';
const BASE = `http://localhost:${WEB_PORT}`;
fs.mkdirSync(ra, { recursive: true });
const dbChep = path.join(ra, 'bam-thu.sqlite');
fs.copyFileSync(path.resolve(nguon), dbChep);
const env = { ...process.env, PISA_DB: dbChep, PORT, WEB_PORT, VAO_NHANH: '1' };
for (const k of Object.keys(env)) if (k.startsWith('TURSO') || k.startsWith('LIBSQL')) delete env[k];

const con = [];
const chay = (args) => con.push(spawn(process.execPath, args, { cwd: goc, env, stdio: ['ignore', fs.openSync(path.join(ra, `may-chu-${con.length}.log`), 'w'), 'inherit'] }));
let trinh;
const tat = async () => { await trinh?.close().catch(() => {}); for (const c of con) c.kill(); };
const canhGac = setTimeout(async () => { console.error('QUÁ 9 PHÚT — dừng'); await tat(); process.exit(1); }, 9 * 60_000);

/* Bản chép 11/12: TVV 73 (CP) giữ lộ trình 109 (đã chốt bước tiếp) · TVV 82 (BC, ngoài) · QT 85 · Head 35 (MB · BC) · Trao đổi với PH 563 (HV BC, TVV 83). */
const CA = [
  { ma: 'tvv-buoc-tiep-xong', ai: 73, khoa: 'buoc_tiep:109', panel: true, tieu: 'Bước tiếp' },
  { ma: 'tvv-thi-that-xong', ai: 73, khoa: 'thi_that:109', panel: true, tieu: 'Thi thật' },   // PTA rà #3065: khoá thi_that mở panel Thi thật (không panel Bước tiếp)
  { ma: 'qt-buoc-tiep', ai: 85, khoa: 'buoc_tiep:109', panel: true },
  { ma: 'head-bao-ph-nguoi-khac', ai: 35, khoa: 'bao-ph:563', panel: true, khongTuyen: true },   // Kết quả Progress: máy chủ không có tuyến (K6-06) — panel riêng ở PR-38b
  { ma: 'tvv-ngoai-quyen', ai: 82, khoa: 'buoc_tiep:109', panel: false },
  { ma: 'khoa-khong-con', ai: 73, khoa: 'bao-ph:999999', panel: false },
];
const bang = [];
const ghi = (ten, ok, chiTiet) => { bang.push({ ten, ok }); console.log(`${ok ? 'ĐẠT' : 'HỎNG'} · ${ten}${chiTiet ? ` — ${chiTiet}` : ''}`); };

try {
  chay(['dist-server/server/src/index.js']);
  chay(['node_modules/vite/bin/vite.js']);
  for (let i = 0; ; i += 1) {
    if (await fetch(`${BASE}/api/demo/session`).then((r) => r.ok, () => false)) break;
    if (i > 180) throw new Error('máy chủ không lên sau 90 s');
    await new Promise((r) => setTimeout(r, 500));
  }
  const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
  trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const phien = async (userId, rong, cao) => {
    const ctx = await trinh.newContext({ viewport: { width: rong, height: cao }, colorScheme: 'dark' });
    ctx.setDefaultTimeout(20_000);
    const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId } });
    if (!r.ok()) throw new Error(`đăng nhập ${userId}: ${r.status()} ${await r.text()}`);
    return ctx;
  };

  for (const c of CA) {
    for (const [rong, cao] of [[1440, 900], [1280, 800], [375, 812]]) {
      const ctx = await phien(c.ai, rong, cao);
      const p = await ctx.newPage();
      const req = [];
      p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && r.method() === 'GET') req.push(u.pathname.slice(4) + u.search); });
      const loiTrang = [];
      p.on('pageerror', (e) => loiTrang.push(e.message));
      await p.goto(`${BASE}/cong-viec?viec=${encodeURIComponent(c.khoa)}`, { timeout: 120_000 });
      await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const toast = (await p.locator('.vung-toast').allInnerTexts()).join(' ').trim();
      const chu = await p.evaluate(() => document.body.innerText);
      const khoi = await p.locator('.kgv-nhan').count();
      const tieu = c.tieu ? (await p.locator('h2').allInnerTexts()).map((x) => x.trim()).find((x) => x.startsWith(c.tieu)) ?? (await p.locator('h2').allInnerTexts()).join(' | ') : '';
      const tuyen = /\bTuyến\b/.test(chu);
      const soMo = req.filter((x) => x.startsWith('/my-work/mo')).length;
      const url = new URL(p.url());
      await p.screenshot({ path: path.join(ra, `${c.ma}-${rong}.png`), fullPage: true });
      if (rong === 1440) console.log(`  ${c.ma}: "${tieu}" · /my-work/mo ${soMo} · khối ${khoi} · Tuyến ${tuyen} · toast "${toast.slice(0, 80)}" · viec=${url.searchParams.get('viec')}`);
      const matChu = /đã xong hoặc không còn/i.test(chu);
      const ok = c.panel
        ? khoi > 0 && (tuyen || c.khongTuyen) && (!c.tieu || tieu.startsWith(c.tieu)) && !matChu && soMo <= 1 && !toast && loiTrang.length === 0
        : !!toast && khoi === 0 && !matChu && !url.searchParams.get('viec') && loiTrang.length === 0;
      ghi(`${c.ma} (${rong})`, ok, ok ? '' : `tiêu đề "${tieu}" · khối ${khoi} · Tuyến ${tuyen} · mo ${soMo} · toast "${toast}" · lỗi ${loiTrang[0] ?? ''}`);
      if (rong === 375) ghi(`${c.ma} (375 không cuộn ngang)`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      await ctx.close();
    }
  }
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
