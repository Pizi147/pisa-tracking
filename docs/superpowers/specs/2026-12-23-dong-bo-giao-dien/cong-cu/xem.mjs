// node xem.mjs ten=vai:/duong[:rong[:light]][@js] … — chụp cả màn, báo lỗi console, tràn ngang; chỉ đọc
import { chromium, moVai, di, VAI, BASE } from './chung.mjs';
const S = process.env.PISA_TAM + '/';
const b = await chromium.launch({ channel: 'msedge' });
const lam = async (a) => {
  const [ten, r0] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]; const [r, js] = r0.split('@@'); const [vai, d, rong, sang] = r.split('|');
  const { ctx, p } = await moVai(b, VAI[vai], Number(rong) || 1440); const loi = [];
  if (sang) await ctx.addInitScript(() => localStorage.setItem('pisa-giao-dien', 'light'));
  p.on('console', (m) => { if (m.type() === 'error') loi.push(m.text().slice(0, 200)); }); p.on('pageerror', (e) => loi.push('PAGE ' + e.message.slice(0, 300)));
  try { await di(p, d); if (js) { const kq = await p.evaluate(js); await p.waitForTimeout(500); if (kq != null) console.log(ten, JSON.stringify(kq)); }
    const o = await p.evaluate(() => { const m = document.querySelector('main') ?? document.documentElement; return { tran: m.scrollWidth - m.clientWidth, cao: m.scrollHeight, phong: [...document.fonts].filter((f) => f.status === 'loaded').length }; });
    await p.setViewportSize({ width: Number(rong) || 1440, height: Math.min(4000, Math.max(900, o.cao + 80)) }); await p.waitForTimeout(250);
    await p.screenshot({ path: S + ten + '.png' }); console.log(ten, JSON.stringify(o), loi.length ? loi.slice(0, 4) : 'loi 0');
  } catch (e) { console.log(ten, 'HONG', e.message.slice(0, 200)); } await ctx.close();
};
const ds = process.argv.slice(2); while (ds.length) await Promise.all(ds.splice(0, 3).map(lam)); await b.close();
