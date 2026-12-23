// node panel.mjs ghi|so [vai,vai]: mở mỗi loại việc một panel, đo mọi phần tử bên trong. "ghi" lưu mốc trước, "so" mở lại đúng việc đó và in chỗ khác. Chỉ đọc.
import fs from 'node:fs'; import { chromium, moVai, di, yen, VAI } from './chung.mjs';
const S = process.env.PISA_TAM + '/panel/', che = process.argv[2], vais = (process.argv[3] || 'gv,gvcn,head,tvv,ltvv,cx,dp,qt').split(','); fs.mkdirSync(S, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' });
// bỏ qua: tên lớp bo góc (đo cỡ thật ở cột riêng), viên tròn viết 14px hay 999px, và chiều cao thân / chân dính theo thanh "Dữ liệu demo"
const chuan = (x) => { if (!x) return x; const o = x.split('|'), [l, t, w, h] = o[1].split(' ').map(Number); o[0] = o[0].replace(/rounded-(\[10px\]|khung)/, 'bo'); if (parseFloat(o[2]) >= h / 2 && h) o[2] = 'tron'; if (/pn-than/.test(o[0])) o[1] = `${l} ${t} ${w}`; else if (t > 1390) o[1] = `${l} chan ${w} ${h}`; return o.join('|'); };
const loaiCua = (k) => k.replace(/\d[\d\-]*/g, '#');
const chup = (p) => p.evaluate(() => { const g = [...document.querySelectorAll('[data-pn]')].filter((e) => e.getClientRects().length).pop(); if (!g) return null; const o = g.getBoundingClientRect();
  return [...g.querySelectorAll('*')].filter((e) => e.getClientRects().length && !e.closest('svg *')).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '').split(/\s+/).slice(0, 4).join('.'), [r.left - o.left, r.top - o.top, r.width, r.height].map(Math.round).join(' '), c.borderTopLeftRadius, c.backgroundColor, c.borderTopWidth + c.borderTopColor, c.color, c.fontSize + '/' + c.fontWeight, c.boxShadow === 'none' ? '' : c.boxShadow.slice(0, 60), c.textDecorationLine].join('|'); }); });
// đợi panel hiện, hết khung xám và hai lần đo liền nhau giống hệt
const dung = async (p) => { let cu = ''; for (let i = 0; i < 24; i++) { await p.waitForTimeout(220); if (await p.locator('[data-pn] .skel:visible').count()) continue; const d = await chup(p), s = JSON.stringify(d); if (d && s === cu && i > 2) return d; cu = s; } return null; };
await Promise.all(vais.map(async (v) => {
  const t0 = Date.now(), tep = `${S}moc-${v}.json`, moc = che === 'so' ? JSON.parse(fs.readFileSync(tep)) : {}; const { ctx, p } = await moVai(b, VAI[v]); await p.setViewportSize({ width: 1440, height: 1600 }); await di(p, '/cong-viec'); await p.waitForSelector('.cvA-v[data-khoa]', { timeout: 20000 }).catch(() => {}); await yen(p, 500);
  const khoa = che === 'so' ? Object.values(moc).map((x) => x.khoa) : await p.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('.cvA-v[data-khoa]')) { const k = e.dataset.khoa; o[k.replace(/\d[\d\-]*/g, '#')] ??= k; } return Object.values(o); });
  let doi = 0, mo = 0; const thay = [];
  for (const k of khoa.slice(0, 14)) { const dong = p.locator(`.cvA-v[data-khoa="${k}"]`).first(); if (!(await dong.count())) { thay.push('MẤT DÒNG ' + k); continue; }
    await dong.click({ position: { x: 8, y: 8 } }).catch(() => {}); const d = await dung(p); if (!d) { thay.push('KHÔNG MỞ ' + k); continue; } mo++; const l = loaiCua(k);
    if (che !== 'so') { moc[l] = { khoa: k, d }; await p.screenshot({ path: `${S}${v}-${mo}-truoc.png` }); continue; }
    const a = moc[l].d; const khac = []; for (let i = 0; i < Math.max(a.length, d.length); i++) if (chuan(a[i]) !== chuan(d[i])) khac.push([a[i], d[i]]); if (khac.length) { doi++; thay.push(`${l}: ${khac.length}/${a.length} khác`, ...khac.slice(0, 3).map(([x, y]) => `   - ${x}\n   + ${y}`)); } await p.screenshot({ path: `${S}${v}-${mo}-sau.png` }); }
  if (che !== 'so') fs.writeFileSync(tep, JSON.stringify(moc)); console.log(v, `${Math.round((Date.now() - t0) / 1000)}s`, khoa.length, 'loại', mo, 'mở được', che === 'so' ? `${doi} khác` : Object.keys(moc).join(' ')); thay.slice(0, 16).forEach((x) => console.log('  ' + x.slice(0, 420))); await ctx.close();
}));
await b.close();
