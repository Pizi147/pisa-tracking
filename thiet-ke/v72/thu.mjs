/* Máy thử mockup. node thu.mjs [mã phương án …] [--rong 1440,1280] [--vai gv,tvv] [--lop ft,th] [--anh <thư mục>] [--bam]
   Kiểm: lỗi console, tràn ngang, chữ < 13 px, nút không tên, data-lam không có hàm, khu trùng. --bam: bấm lần lượt mọi thứ bấm được, mỗi lần trên dữ liệu ban đầu.
   Playwright lấy từ biến PW (tệp .js bất kỳ cạnh node_modules có playwright-core). Thoát 1 khi có lỗi. */
import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const { chromium } = createRequire(process.env.PW || 'C:/Users/Admin/AppData/Local/Temp/claude/s/674320307917/scratchpad/pw/x.js')('playwright-core');
const a = process.argv.slice(2), co = (k, m) => { const i = a.indexOf(k); return i < 0 ? m : a.splice(i, 2)[1]; }, coCo = (k) => { const i = a.indexOf(k); return i >= 0 && !!a.splice(i, 1); };
const RONG = co('--rong', '1440,1280').split(',').map(Number), VAI = co('--vai', 'gv,gvbm,tvv,leader,cx').split(','), LOP = co('--lop', 'ft,th,ft-kt,th-kt').split(','), ANH = co('--anh', ''), BAM = coCo('--bam');
const goc = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html')).href; if (ANH) fs.mkdirSync(ANH, { recursive: true });
const b = await chromium.launch({ channel: 'msedge', headless: true }); let hong = 0; const bao = (t) => { hong++; console.log('  ✗', t); };
try {
  const p = await b.newPage({ viewport: { width: RONG[0], height: 900 } }); let loi = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FILE_NOT_FOUND/.test(m.text())) loi.push(m.text()); }); p.on('pageerror', (e) => loi.push(e.message));
  await p.goto(goc); await p.waitForSelector('html[data-san]'); await p.evaluate(() => document.fonts.ready);
  const dl = await p.evaluate(() => DL.kiem()); dl.forEach((x) => bao(`Dữ liệu: ${x}`)); console.log(dl.length ? '' : 'Dữ liệu: đạt', '· phông:', await p.evaluate(() => document.fonts.check('15px "Be Vietnam Pro"')));
  const ds = (await p.evaluate(() => PA.ds.map((x) => ({ ma: x.ma, trang: x.trang })))).filter((x) => a.length ? a.includes(x.ma) : true);
  for (const m of a) if (!ds.some((x) => x.ma === m)) bao(`Không có phương án ${m}`);
  for (const x of ds) for (const w of RONG) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const vai of VAI) for (const lop of x.trang === 'lop' ? LOP : ['ft']) {
      const h = `#trang=${x.trang}&pa=${x.ma}&vai=${vai}&lop=${lop}${x.trang === 'hv' ? '&hv=1' : ''}`; loi = [];
      const k = await p.evaluate((h2) => { KHUNG.moi(h2); const g = document.querySelector('.k-than'), m = document.querySelector('.k-main'), tr = [], thay = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
        if (m.scrollWidth > m.clientWidth + 1) tr.push(`tràn ngang ${m.scrollWidth - m.clientWidth}px`);
        if (document.querySelector('.k-trinh').scrollWidth > innerWidth || document.querySelector('.k-dau').scrollWidth > innerWidth) tr.push('thanh trên tràn ngang');
        const nho = [...g.querySelectorAll('*')].filter((e) => thay(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13 && !e.closest('.chip,.sos,.anh,.k-doi-luat,.an,svg')); if (nho.length) tr.push(`${nho.length} chỗ chữ < 13 px, ví dụ "${nho[0].textContent.trim().slice(0, 30)}" (${nho[0].className})`);
        const cut = [...g.querySelectorAll('.chip,.sos,.nut,.loc')].filter((e) => thay(e) && e.parentElement.closest('td') && e.getBoundingClientRect().right > e.closest('td').getBoundingClientRect().right + 1); if (cut.length) tr.push(`${cut.length} chip / nút tràn ô bảng, ví dụ "${cut[0].textContent.trim()}"`);
        const vt = [...g.querySelectorAll('button')].filter((e) => thay(e) && !e.textContent.trim() && !e.getAttribute('aria-label')); if (vt.length) tr.push(`${vt.length} nút không tên`);
        const pa = KHUNG.tt.pa, q = (e) => PA.lay(e.closest('[data-nhung]')?.dataset.nhung || pa); for (const e of g.querySelectorAll('[data-lam]')) if (!q(e)?.lam?.[e.dataset.lam]) { tr.push(`data-lam="${e.dataset.lam}" chưa có hàm`); break; }
        return { tr, khu: [...g.querySelectorAll('[data-khu]')].map((e) => e.dataset.khu) }; }, h);
      const ten = `${x.ma} ${vai}${x.trang === 'lop' ? ` ${lop}` : ''} ${w}`; console.log(`${ten}: ${k.khu.join(' ') || '(không khu)'}`); [...k.tr, ...loi].forEach(bao);
      if (ANH) await p.screenshot({ path: path.join(ANH, `${ten.replace(/ /g, '_')}.png`) });
      if (BAM && w === RONG[0]) {
        loi = []; const r = await p.evaluate(async (h2) => { const ra = [], sel = '.k-than :is([data-lam],[data-di],[data-k])', n = (KHUNG.moi(h2), document.querySelectorAll(sel).length), thay = new Set(); let so = 0; const nghe = []; addEventListener('error', (e) => nghe.push(e.message));
          for (let i = 0; i < n; i++) { KHUNG.moi(h2); const e0 = document.querySelectorAll(sel)[i]; if (!e0) continue; const kh = `${e0.dataset.lam || e0.dataset.k || e0.dataset.di}`.replace(/\d+/g, '#'); if ((thay[kh] = (thay[kh] || 0) + 1) > 3) continue; const e = e0; if (!e || !e.offsetParent || e.matches('input,select,textarea') || e.disabled) continue; nghe.length = 0; so++; e.click(); await new Promise((x) => setTimeout(x, 5)); if (nghe.length) ra.push(`bấm "${(e.textContent || '').trim().slice(0, 30)}" (${kh}): ${nghe[0]}`); if (!document.querySelector('.k-than').textContent.trim() && !document.querySelector('.k-nhung-ht')) ra.push(`bấm "${kh}" ra màn trống`); } return { ra, so }; }, h);
        console.log(`  bấm ${r.so} chỗ`); [...new Set([...r.ra, ...loi])].forEach(bao); await p.evaluate(() => KHUNG.datLai());
      }
    }
  }
} finally { await b.close(); }
console.log(hong ? `HỎNG: ${hong} lỗi` : 'ĐẠT'); process.exit(hong ? 1 : 0);
