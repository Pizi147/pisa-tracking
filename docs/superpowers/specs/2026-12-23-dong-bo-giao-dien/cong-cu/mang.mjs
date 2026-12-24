// node mang.mjs vai|/duong … : các đường API gọi + mã khác 200
import { chromium, moVai, di, VAI } from './chung.mjs';
const b = await chromium.launch({ channel: 'msedge' });
for (const a of process.argv.slice(2)) { const [vai, d] = a.split('|'); const { ctx, p } = await moVai(b, VAI[vai], 1440); const g = [];
  p.on('response', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api')) g.push(`${r.status() === 200 ? '' : r.status() + ' '}${u.pathname.slice(4)}`); });
  await di(p, d); await p.waitForTimeout(1200);
  console.log(a, '\n  ', [...new Set(g)].join('\n   ')); console.log('   dialog:', await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((x) => (x.getAttribute('aria-label') ?? '') + ' | ' + x.innerText.slice(0, 120).replace(/\n+/g, ' / ')))); console.log('   tab:', await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((x) => x.textContent + (x.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' · ')));
  await ctx.close(); }
await b.close();
