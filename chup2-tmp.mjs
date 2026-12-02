import { chromium } from 'playwright';
const [u, w, out, bam] = process.argv.slice(2);
const B = 'http://localhost:5617'; const sang = +w < 768;
const br = await chromium.launch({ channel: 'msedge' });
const ctx = await br.newContext({ viewport: { width: +w, height: sang ? 812 : 900 }, colorScheme: sang ? 'light' : 'dark' });
await ctx.addInitScript((s) => { try { localStorage.setItem('pisa-giao-dien', s ? 'light' : 'dark'); } catch {} }, sang);
const p = await ctx.newPage(); p.setDefaultTimeout(45000);
const loi = []; p.on('pageerror', (e) => loi.push(e.message));
await p.goto(B);
await p.evaluate((id) => fetch('/api/demo/session', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: id }) }), +u);
await p.goto(`${B}/cong-viec`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
for (const s of bam.split('||')) { const l = p.locator(s).first(); if (await l.count()) { await l.click(); await p.waitForTimeout(1500); } else console.log('KHONG THAY', s); }
await p.waitForTimeout(800);
await p.screenshot({ path: out });
console.log('font', await p.evaluate(() => document.fonts.check('16px "Be Vietnam Pro"')), 'loi', JSON.stringify(loi));
await br.close();
