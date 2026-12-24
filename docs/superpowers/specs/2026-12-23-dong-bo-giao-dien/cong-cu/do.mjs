// node do.mjs <vai,vai…>: đi mọi màn, mọi tab của từng vai; ghi ra do-<vai>.json
import fs from 'node:fs'; import { DatabaseSync } from 'node:sqlite'; import { chromium, moVai, di, yen, doVung, VAI } from './chung.mjs';
const db = new DatabaseSync('kk.sqlite', { readOnly: true }); const mot = (s, ...a) => Object.values(db.prepare(s).get(...a) || {})[0];
const trinh = await chromium.launch({ channel: 'msedge' });
await Promise.all(process.argv[2].split(',').map(async (v) => {
  const t0 = Date.now(), nho = new Map(), man = {}; const { ctx, p, cdp } = await moVai(trinh, VAI[v]); const loi = []; p.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/api/')) loi.push(r.status() + ' ' + r.url().replace(/.*\/api/, '').slice(0, 60)); }); p.on('pageerror', (e) => loi.push(e.message.slice(0, 120)));
  const lay = async (ten) => { man[ten] = await doVung(p, cdp, 'body', nho); };
  const D = ['/', '/hoc-vien', '/hoc-vien/luu-tru', '/cong-viec', '/test', '/phan-tich', '/tutor', '/quan-tri', '/ho-so-ca-nhan', '/huong-dan', `/giao-vien/${VAI.gv}`];
  const thu = async (d) => {
    try {
      await di(p, d); const s = await p.evaluate(() => ({ u: location.pathname, chan: /Không có trang|chỉ dành cho|không mở được/i.test(document.querySelector('main')?.innerText.slice(0, 300) || '') })); if (s.chan) { man[d] = 'chặn'; return; }
      await lay(d); const xong = new Set();
      for (let vong = 0; vong < 14; vong++) {
        const tab = await p.evaluate((x) => { const e = [...document.querySelectorAll('main [role=tab]')].filter((e) => e.getClientRects().length); const i = e.findIndex((q) => q.getAttribute('aria-selected') !== 'true' && !x.includes(q.innerText.replace(/\d+/g, '').trim())); if (i < 0) return null; e[i].setAttribute('data-tabkk', vongkk = Math.random().toString(36).slice(2)); return { s: vongkk, t: e[i].innerText.replace(/\d+/g, '').trim() }; var vongkk; }, [...xong]);
        if (!tab) break; xong.add(tab.t); const e = p.locator(`[data-tabkk="${tab.s}"]`); await e.click().catch(() => {}); await yen(p, 200, 4000); await lay(`${d} › ${tab.t}`);
      }
    } catch (e) { loi.push(`${d}: ${e.message.slice(0, 100)}`); }
  };
  let lop = null, test = null;
  for (const d of D) { await thu(d); if (d === '/hoc-vien') lop = await p.evaluate(() => [...document.querySelectorAll('a[href*="/hoc-vien/lop/"]')].map((a) => a.getAttribute('href').split('?')[0])[0]); if (d === '/test') test = await p.evaluate(() => [...new Set([...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href')).filter((h) => /^\/(mock-test|luot-test)\/\d+/.test(h)).map((h) => h.split('?')[0]))]); }
  const l = lop || `/hoc-vien/lop/${mot("select class_id from teacher_assignments where status='active' and user_id=? limit 1", VAI[v]) ?? mot("select id from classes where status='active' and is_fast_track=1 limit 1")}`; await thu(l);
  for (const k of ['mock-test', 'luot-test']) await thu((test || []).find((x) => x.includes(k)) || `/${k}/${mot(`select id from assessment_attempts where kind ${k === 'mock-test' ? "like '%mock%'" : "not like '%mock%'"} and class_id=? order by id desc limit 1`, +l.split('/').pop()) ?? mot(`select max(id) from assessment_attempts where kind ${k === 'mock-test' ? "like '%mock%'" : "not like '%mock%'"}`)}`);
  fs.writeFileSync(`do-${v}.json`, JSON.stringify({ man, kieu: [...nho], loi })); await ctx.close();
  console.log(v, `${Math.round((Date.now() - t0) / 1000)}s`, Object.keys(man).length, 'màn', Object.values(man).filter((x) => x === 'chặn').length, 'chặn', nho.size, 'kiểu', loi.length, 'lỗi', loi.length ? 'LỖI ' + loi.slice(0, 3).join(' | ') : '');
}));
await trinh.close();
