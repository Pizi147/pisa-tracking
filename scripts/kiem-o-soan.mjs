// N188 (chủ SP 10/12): bấm thử ô soạn `OSoan` trên dev server — ② bấm chuột / Enter không mang đậm sang chữ gõ tiếp, B / Ctrl+B vẫn đậm;
// ① Tab đầu dòng thụt một tầng (dòng thường + mục danh sách), Shift+Tab lùi, Tab giữa dòng đi tiếp (thoát ô bằng bàn phím).
// Chạy (dev server đang chạy, dữ liệu seed): node scripts/kiem-o-soan.mjs [ảnh.png]   — Playwright: `npm i --no-save playwright` hoặc PW=<đường tới playwright>.
// Không ghi dữ liệu: chỉ gõ vào form "+ Task" › "Việc tuỳ chỉnh" rồi đóng, không bấm Giao.
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
const BASE = process.env.KHUNG_BASE ?? `http://localhost:${process.env.WEB_PORT ?? 5173}`;
const trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
const p = await trinh.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(BASE);
await p.evaluate(() => fetch('/api/demo/session', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: 1 }) }));
await p.goto(`${BASE}/cong-viec`, { waitUntil: 'networkidle' });
await p.locator('[data-hd="cv-giao-viec"] button').click();
await p.getByRole('menuitem', { name: 'Việc tuỳ chỉnh' }).click();
const o = p.locator('.vb-soan-o').first();
await o.waitFor();
const loi = [];
const kiem = (dk, ten) => { console.log(`${dk ? '✓' : '✗'} ${ten}`); if (!dk) loi.push(ten); };
const html = () => o.evaluate((e) => e.innerHTML);
/** Chữ `chu` có nằm trong <b> không. */
const dam = (chu) => o.evaluate((e, chu) => {
  const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.includes(chu)) return !!n.parentElement.closest('b, strong');
  return null;
}, chu);
const nutDam = p.getByRole('button', { name: 'Đậm', exact: true });

// ② đậm
await o.click();
await p.keyboard.press('Control+b'); await p.keyboard.type('Nhan dam');
kiem(await dam('Nhan dam') === true, 'Ctrl+B rồi gõ = đậm');
await p.keyboard.press('Control+b'); await p.keyboard.type(' thuong');
kiem(await dam('thuong') === false, 'Ctrl+B lần hai tắt đậm');
await p.keyboard.press('Enter');
await nutDam.click(); await p.keyboard.type('Dong hai dam');
kiem(await dam('Dong hai dam') === true, 'nút B rồi gõ = đậm');
await p.keyboard.press('Enter'); await p.keyboard.type('Sau Enter');
kiem(await dam('Sau Enter') === false, 'Enter sau dòng đậm: dòng mới KHÔNG đậm');
// bấm chuột ngay sau chữ đậm (cuối dòng hai) rồi gõ
const box = await o.locator('b', { hasText: 'Dong hai dam' }).boundingBox();
await p.mouse.click(box.x + box.width + 40, box.y + box.height / 2);
await p.waitForTimeout(200);
kiem(await nutDam.getAttribute('aria-pressed') === 'false', 'bấm chuột cuối dòng đậm: nút B không sáng');
await p.keyboard.type('X1');
kiem(await dam('X1') === false, 'bấm chuột cuối dòng đậm rồi gõ: KHÔNG đậm');
// bấm chuột giữa chữ đậm: chữ cũ giữ đậm, chữ gõ không đậm
const b1 = await o.locator('b', { hasText: 'Nhan dam' }).boundingBox();
await p.mouse.click(b1.x + b1.width / 2, b1.y + b1.height / 2);
await p.waitForTimeout(200);
await p.keyboard.type('Y2');
kiem(await dam('Y2') === false && (await html()).includes('<b>Nhan'), 'bấm chuột giữa chữ đậm rồi gõ: chữ mới không đậm, chữ cũ giữ đậm');
if (loi.length) console.log(await html());

// ① Tab
await o.press('Control+a'); await p.keyboard.press('Delete');
await p.keyboard.type('Muc'); await p.keyboard.press('Enter');
await p.keyboard.press('Tab'); await p.keyboard.type('chi tiet');
const tang = (chu) => o.evaluate((e, chu) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.includes(chu)) return n.parentElement.closest('[data-tang]')?.dataset.tang ?? '0'; return null; }, chu);
kiem(await tang('chi tiet') === '1', 'Tab đầu dòng thường: thụt 1 tầng');
await p.keyboard.press('Enter'); await p.keyboard.type('van tang 1');
kiem(await tang('van tang 1') === '1', 'Enter giữ tầng');
await p.keyboard.press('Shift+Tab');
kiem(await tang('van tang 1') === '0', 'Shift+Tab lùi ra');
await p.keyboard.press('Enter');
await p.getByRole('button', { name: 'Danh sách', exact: true }).click();
await p.keyboard.type('a'); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.type('b con');
kiem(await tang('b con') === '1' && await o.evaluate((e) => !!e.querySelector('li[data-tang="1"]')), 'Tab đầu mục danh sách: mục con');
// Tab cuối dòng: không thụt, focus rời ô (đường thoát cho bàn phím)
await p.keyboard.press('Tab');
kiem(await o.evaluate((e) => document.activeElement !== e) && await tang('b con') === '1', 'Tab cuối dòng: rời ô, không thụt thêm');
if (process.argv[2]) await p.locator('.vb-soan').first().screenshot({ path: process.argv[2] });
await trinh.close();
console.log(loi.length ? `ĐỎ: ${loi.length} lỗi` : 'ô soạn: đạt');
process.exit(loi.length ? 1 : 0);
