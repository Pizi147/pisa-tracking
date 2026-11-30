// Chụp ảnh PR "lối vào / điều hướng" (rà luồng 30/11): ⓘ mở khi rê / chạm, ở mép + dưới màn. Chạy: WEB_PORT=5240 node chup.mjs
import { chromium } from 'playwright';
const BASE = `http://localhost:${process.env.WEB_PORT ?? 5240}`;
const RA = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
async function mo(rong, cao, sang) {
  const ctx = await trinh.newContext({ viewport: { width: rong, height: cao }, colorScheme: sang ? 'light' : 'dark', hasTouch: rong < 768, isMobile: rong < 768 });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.evaluate(() => fetch('/api/demo/session', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: 25 }) }));
  return p;
}
// 1440 tối: rê chuột vào ⓘ Tutor
let p = await mo(1440, 700, false);
await p.goto(`${BASE}/tutor`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
const nut = p.locator('button[aria-label^="Giải thích"]').first();
await nut.hover();
await p.waitForTimeout(400);
await p.screenshot({ path: `${RA}/d1-1440-toi-re-chuot.png` });
console.log('hover mo:', await p.locator('[data-noi-tren]').count());
// 375 sáng: chạm ⓘ (Tutor 375 hiện ⓘ), rồi màn thấp để hộp lật lên
p = await mo(375, 700, true);
await p.goto(`${BASE}/tutor`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
const n2 = p.locator('button[aria-label^="Giải thích"]').first();
console.log('375 thấy ⓘ:', await n2.isVisible());
await n2.tap();
await p.waitForTimeout(400);
await p.screenshot({ path: `${RA}/d1-375-sang-cham-mep.png` });
const h = await p.locator('[data-noi-tren]').boundingBox();
console.log('hộp 375:', JSON.stringify(h));
await p.setViewportSize({ width: 375, height: 260 });
await p.waitForTimeout(400);
await p.screenshot({ path: `${RA}/d1-375-sang-man-thap.png` });
console.log('hộp màn thấp:', JSON.stringify(await p.locator('[data-noi-tren]').boundingBox()));
await trinh.close();
