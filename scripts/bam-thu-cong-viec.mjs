// N222-K (chủ SP 14/12): bấm thử Công việc trên SEED CỤC BỘ — từng loại việc × từng vai: D1 mở tại chỗ · D2 phần chung · B2 Quay lại + Tuyến · D3 lưu (gửi bình luận)
// panel giữ mở · D4 375 không cuộn ngang. Tự seed vào thư mục ra, tự bật + tắt API + Vite của mình; không đụng dữ liệu nào khác.
// Chạy: npm run build:server, rồi  PW=<đường tới playwright/index.mjs> node scripts/bam-thu-cong-viec.mjs <thư mục ra>   (PORT / WEB_PORT đổi cổng)
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import Database from 'libsql';

const ra = process.argv[2] && path.resolve(process.argv[2]);
if (!ra) { console.error('Dùng: node scripts/bam-thu-cong-viec.mjs <thư mục ra>'); process.exit(2); }
const goc = fileURLToPath(new URL('../', import.meta.url));
const PORT = process.env.PORT ?? '4322', WEB_PORT = process.env.WEB_PORT ?? '5322';
const BASE = `http://localhost:${WEB_PORT}`;
fs.mkdirSync(ra, { recursive: true });
const env = { ...process.env, PISA_DB: path.join(ra, 'bam-thu.sqlite'), PORT, WEB_PORT };
for (const k of Object.keys(env)) if (k.startsWith('TURSO') || k.startsWith('LIBSQL')) delete env[k];

const seed = spawnSync(process.execPath, ['dist-server/server/src/seed/run.js'], { cwd: goc, env, encoding: 'utf8', timeout: 300_000 });
if (seed.status !== 0) { console.error(seed.stdout, seed.stderr); process.exit(1); }

const con = [];
const chay = (args) => con.push(spawn(process.execPath, args, { cwd: goc, env, stdio: ['ignore', fs.openSync(path.join(ra, `may-chu-${con.length}.log`), 'w'), 'inherit'] }));
let trinh;
const tat = async () => { await trinh?.close().catch(() => {}); for (const c of con) c.kill(); };
const canhGac = setTimeout(async () => { console.error('QUÁ 9 PHÚT — dừng'); await tat(); process.exit(1); }, 9 * 60_000);

/* Vai → người (nhiều loại việc nhất trong vai). */
const DK = {
  GV: `ro.key = 'teacher' AND u.id NOT IN (SELECT user_id FROM teacher_assignments WHERE is_core = 1 AND skill IS NULL AND status = 'active')`, GVCN: `ro.key = 'teacher' AND u.id IN (SELECT user_id FROM teacher_assignments WHERE is_core = 1 AND skill IS NULL AND status = 'active')`,
  Head: `ro.key = 'head_tutor'`, QL: `ro.key = 'manager'`, QT: `ro.key = 'system_admin'`, BPXL: `ro.key = 'scheduler'`, TVV: `ro.key = 'consultant'`,
};
const PHAN = { 'Phụ trách': /Phụ trách/, 'Bình luận': /Bình luận/, 'Hoàn thành / nút chính': /Hoàn thành|Lưu|Xác nhận|Đã |Ghi |Nhận |Chọn |Xếp |Gửi/ };
/** Nhóm là BƯỚC của một tuyến: phải có khối Tuyến (B2). */
const BUOC = ['bao_ph_yt', 'phoi_hop_tvv', 'meeting_xep_lich', 'meeting_ket_qua', 'phoi_hop_sos'];
const bang = [];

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

  const db = new Database(env.PISA_DB, { readonly: true });
  for (const [vai, dk] of Object.entries(DK)) {
    const ung = db.prepare(`SELECT DISTINCT u.id FROM users u JOIN user_roles r ON r.user_id = u.id JOIN roles ro ON ro.id = r.role_id WHERE ${dk} AND u.deleted_at IS NULL AND u.status = 'active'`).all();
    const ctx = await trinh.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    ctx.setDefaultTimeout(15_000);
    const p = await ctx.newPage();
    const loiTrang = [];
    p.on('pageerror', (e) => loiTrang.push(e.message));
    await p.goto(BASE, { timeout: 180_000 });   // lượt đầu Vite còn đóng gói
    const vao = (id) => p.evaluate(async (userId) => {
      await fetch('/api/demo/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
      const r = await fetch('/api/my-work');
      if (r.status === 403) return [];   // vai không có trang Công việc
      if (!r.ok) throw new Error(`/my-work ${r.status}`);
      const phang = (ds) => ds.flatMap((d) => [d, ...phang(d.con ?? [])]);   // đường API chỉ trả `dong` (nheMyWork)
      return phang((await r.json()).dong ?? []);
    }, id);
    let chon = { id: null, items: [], n: -1 };
    for (const u of ung) {
      const items = await vao(u.id);
      const n = new Set(items.filter((x) => x.mine).map((x) => x.group)).size;
      if (n > chon.n) chon = { id: u.id, items, n };
    }
    if (chon.id == null) { bang.push({ vai, loai: '—', kq: 'không có người vai này' }); await ctx.close(); continue; }
    await vao(chon.id);
    const nhom = [...new Set(chon.items.filter((x) => x.mine).map((x) => x.group))];
    console.log(`\n${vai} — người ${chon.id}: ${nhom.length} loại`);
    if (!nhom.length) bang.push({ vai, loai: '—', kq: 'không có việc của mình' });
    for (const loai of nhom) {
      const o = { vai, loai, D1: '—', D2: '—', B2: '—', D3: '—', D4: '—' };
      bang.push(o);
      loiTrang.length = 0;
      try {
        await p.setViewportSize({ width: 1440, height: 900 });
        await p.goto(`${BASE}/cong-viec?loai=${loai}`, { waitUntil: 'networkidle' });
        const dong = p.locator('[data-hd="cv-dong"]');
        await dong.first().waitFor({ timeout: 8000 }).catch(() => {});
        if (!(await dong.count())) { o.D1 = 'không có dòng'; continue; }
        const panel = p.locator('section[tabindex]').last();
        const truoc = await dong.count();
        await dong.first().click();
        await p.waitForTimeout(900);
        if (new URL(p.url()).pathname !== '/cong-viec') { o.D1 = `trang ${new URL(p.url()).pathname}`; continue; }
        if (!(await panel.count()) && (await dong.count()) > truoc) { await dong.nth(1).click(); await p.waitForTimeout(900); }   // dòng gộp: mở ra rồi bấm em đầu
        if (new URL(p.url()).pathname !== '/cong-viec') { o.D1 = `trang ${new URL(p.url()).pathname}`; continue; }
        if (!(await panel.count())) { o.D1 = 'LỆCH: không mở gì'; continue; }
        o.D1 = 'đạt';
        await p.waitForLoadState('networkidle');
        const chu = await panel.innerText();
        const thieu = Object.entries(PHAN).filter(([, re]) => !re.test(chu)).map(([k]) => k);
        o.D2 = thieu.length ? `thiếu ${thieu.join(', ')}` : 'đạt';
        await p.screenshot({ path: path.join(ra, `${vai}-${loai}-1440.png`) });
        const oBl = panel.locator('.bl-o textarea, .bl-o [contenteditable="true"]').first();
        if (await oBl.count()) {
          await oBl.fill(`Bấm thử ${vai} · ${loai}`);
          await panel.locator('.bl-o').first().getByRole('button', { name: 'Gửi' }).click();
          await p.waitForTimeout(1200);
          await p.waitForLoadState('networkidle');
          o.D3 = (await panel.count()) && (await panel.innerText()).includes(`Bấm thử ${vai} · ${loai}`) ? 'đạt' : 'LỆCH: panel đóng / mất chữ';
        } else o.D3 = 'không có ô bình luận';
        const url = p.url();
        /* B2: có Tuyến → bấm tên một bước khác, panel bước đó phải có "‹ Quay lại việc chính". */
        const tuyen = panel.locator('section.tn');
        if (!(await tuyen.count())) { if (BUOC.includes(loai)) o.B2 = 'thiếu Tuyến'; }
        else {
          const buoc = tuyen.locator('button.tb-lk:visible').first();
          if (!(await buoc.count())) o.B2 = 'đạt (Tuyến, không bước nào bấm được)';
          else {
            const ten = await buoc.innerText();
            const bamThu = () => buoc.click({ timeout: 5000 }).then(() => p.waitForURL((u) => u.href !== url, { timeout: 4000 })).then(() => true, () => false);
            const lan1 = await bamThu();
            const bam = lan1 || await bamThu();   // lần đầu không đổi gì → bấm lại, ghi rõ
            /* panel bước đó tải xong mới có nút — chờ nút hiện, không đoán thời gian. */
            const lui = await panel.getByRole('button', { name: /Quay lại việc chính/ }).first().waitFor({ timeout: 6000 }).then(() => true, () => false);
            o.B2 = !bam ? `bấm "${ten}" không đổi panel` : lui ? (lan1 ? 'đạt' : `đạt, nhưng phải bấm "${ten}" 2 lần`) : `bấm "${ten}" (${new URL(url).searchParams.get('viec')} → ${new URL(p.url()).searchParams.get('viec')}): không có Quay lại`;
            if (!lui) await p.screenshot({ path: path.join(ra, `${vai}-${loai}-b2.png`) });
          }
        }
        await p.setViewportSize({ width: 375, height: 812 });
        await p.goto(url, { waitUntil: 'networkidle' });
        await p.waitForTimeout(700);
        /* Chỉ tính chỗ người dùng KÉO NGANG được (overflow auto / scroll) + nút lòi khỏi mép. */
        const tran = await p.evaluate(() => {
          const panel = [...document.querySelectorAll('section[tabindex]')].pop();
          const keo = [document.documentElement, ...document.querySelectorAll('*')]
            .filter((e) => e.scrollWidth > e.clientWidth + 1 && (e === document.documentElement || /auto|scroll/.test(getComputedStyle(e).overflowX)) && e.clientWidth > 300)
            .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} +${e.scrollWidth - e.clientWidth}`);
          const nut = [...(panel?.querySelectorAll('button') ?? [])].filter((x) => x.offsetParent && x.getBoundingClientRect().right > 376).map((x) => x.textContent.trim().slice(0, 20));
          return { keo, nut };
        });
        o.D4 = !tran.keo.length && !tran.nut.length ? 'đạt' : `LỆCH: ${[...tran.keo, ...tran.nut.map((x) => `nút ${x}`)].join(', ')}`;
        await p.screenshot({ path: path.join(ra, `${vai}-${loai}-375.png`) });
      } catch (e) {
        o.D1 = o.D1 === '—' ? `LỖI: ${e.message.split('\n')[0]}` : o.D1;
        o.loi = e.message.split('\n')[0];
      }
      if (loiTrang.length) o.loi = `${o.loi ?? ''} pageerror: ${loiTrang[0]}`.trim();
    }
    await ctx.close();
  }
  db.close();
} finally {
  clearTimeout(canhGac);
  await tat();
}

const cot = ['vai', 'loai', 'D1', 'D2', 'B2', 'D3', 'D4', 'kq', 'loi'].filter((c) => bang.some((o) => o[c]));
const md = [`| ${cot.join(' | ')} |`, `|${cot.map(() => '---').join('|')}|`, ...bang.map((o) => `| ${cot.map((c) => o[c] ?? '').join(' | ')} |`)].join('\n');
fs.writeFileSync(path.join(ra, 'bang.md'), `${md}\n`);
console.log(`\n${md}\n\nẢnh + bảng: ${ra}`);
