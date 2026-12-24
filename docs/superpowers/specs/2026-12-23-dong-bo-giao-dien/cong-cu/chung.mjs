import { pathToFileURL } from 'node:url';
const pw = (await import(pathToFileURL(process.env.LOCALAPPDATA + '/npm-cache/_npx/6bcb61ec6d5aea22/node_modules/playwright/index.mjs').href));
export const { chromium } = pw; export const BASE = process.env.PISA_WEB ?? 'http://localhost:5310';
export const VAI = { gv: 30, gvcn: 50, head: 35, gdcn: 40, tvv: 74, ltvv: 81, cx: 70, dp: 88, vp: 56, qt: 85 };
export async function moVai(trinh, id, rong = 1440, chan = true) {
  const ctx = await trinh.newContext({ viewport: { width: rong, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pisa-giao-dien', 'dark'); } catch {} });
  const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId: id } }); if (!r.ok()) throw new Error(`vai ${id}: ${r.status()}`);
  if (chan) await ctx.route('**/api/**', (x) => (x.request().method() === 'GET' ? x.continue() : x.abort()));   // chỉ đọc: chặn mọi lệnh ghi
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); const cdp = await ctx.newCDPSession(p); await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); return { ctx, p, cdp };
}
export const yen = async (p, ms = 250, tran = 6000) => { await p.waitForLoadState('networkidle', { timeout: tran }).catch(() => {}); await p.waitForTimeout(ms); };
export const di = async (p, d) => { await p.goto(BASE + d, { waitUntil: 'domcontentloaded', timeout: 30000 }); await yen(p, 350, 9000); await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' }).catch(() => {}); };
// đo mọi thứ bấm được đang thấy trong một vùng; hover / focus đo bằng trạng thái ép của trình duyệt, mỗi kiểu một lần
export async function doVung(p, cdp, vung, nho) {
  const ds = await p.evaluate(({ vung }) => {
    const F = ['backgroundColor', 'color', 'borderTopColor', 'textDecorationLine', 'boxShadow', 'filter', 'opacity', 'outlineStyle', 'outlineWidth', 'outlineColor', 'transform']; window.__F = F;
    const goc = [...document.querySelectorAll(vung)].filter((e) => e.getClientRects().length); const thay = new Set(), out = []; document.querySelectorAll('[data-kk]').forEach((e) => e.removeAttribute('data-kk'));
    for (const g of goc) for (const e of g.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=option],[tabindex="0"]')) {
      if (thay.has(e)) continue; thay.add(e); const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 2 || r.height < 2 || c.visibility === 'hidden' || e.closest('.sr-only')) continue;
      const lop = [...e.classList].sort().join(' '), k = `${e.tagName.toLowerCase()}|${e.getAttribute('role') || e.type || ''}|${lop}|${e.disabled ? 'tat' : ''}${e.getAttribute('aria-pressed') || e.getAttribute('aria-selected') || e.getAttribute('aria-current') || ''}`;
      e.setAttribute('data-kk', out.length);
      out.push({ k, ten: (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 50), title: (e.title || '').slice(0, 60), w: Math.round(r.width), h: Math.round(r.height * 10) / 10, bo: c.borderTopLeftRadius, co: c.fontSize, dam: c.fontWeight, nen: c.backgroundColor, chu: c.color, vien: c.borderTopStyle === 'none' || c.borderTopWidth === '0px' ? '' : `${c.borderTopWidth} ${c.borderTopColor}`, dem: c.paddingLeft, tro: c.cursor, cha: e.closest('table') ? 'bang' : e.closest('[role=dialog],[role=menu],[data-noi-tren]') ? 'hop' : e.closest('header') ? 'dau' : e.closest('nav,aside') ? 'nav' : '' });
    }
    return out;
  }, { vung });
  const moi = []; ds.forEach((x, i) => { if (!nho.has(x.k)) { nho.set(x.k, null); moi.push(i); } });
  if (moi.length) {
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 }); const nut = [];
    for (const i of moi) { const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-kk="${i}"]` }).catch(() => ({})); if (nodeId) nut.push([i, nodeId]); }
    const doc = () => p.evaluate((is) => is.map((i) => { const e = document.querySelector(`[data-kk="${i}"]`); if (!e) return null; const c = getComputedStyle(e); return window.__F.map((f) => c[f]); }), nut.map((x) => x[0]));
    const ep = async (l) => { for (const [, n] of nut) await cdp.send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: l }).catch(() => {}); };
    const thuong = await doc(); await ep(['hover']); const re = await doc(); await ep(['focus', 'focus-visible']); const ph = await doc(); await ep([]);
    const F = ['nen', 'chu', 'vien', 'gach', 'bong', 'loc', 'mo', 'ngoai', 'ngoaiDay', 'ngoaiMau', 'doi'];
    nut.forEach(([i], j) => { const lech = (a) => (a && thuong[j] ? Object.fromEntries(F.map((f, n) => [f, a[n]]).filter(([f], n) => a[n] !== thuong[j][n])) : {}); nho.set(ds[i].k, { re: lech(re[j]), ph: lech(ph[j]) }); });
  }
  return ds;
}
