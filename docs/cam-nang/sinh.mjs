// Năm cuốn MANUAL: chữ ở noi-dung/*.mjs, ảnh ở anh/. Dựng HTML rồi in PDF A4.
//   node docs/cam-nang/sinh.mjs [gv tvv head bpxl chung] [--goc <thư mục có node_modules>]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { NHAM, BA_TU } from './noi-dung/dung-chung.mjs';

const DAY = dirname(fileURLToPath(import.meta.url));
const thamSo = process.argv.slice(2);
const iGoc = thamSo.indexOf('--goc');
const GOC = resolve(iGoc >= 0 ? thamSo.splice(iGoc, 2)[1] : join(DAY, '../..'));
const chon = thamSo.length ? thamSo : ['gv', 'tvv', 'head', 'bpxl', 'chung'];

/** `**chữ**` = chữ có trên màn (nút, tab, ô). */
const c = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
/** Khổ ảnh theo điểm ảnh thật (chụp gấp đôi). */
const kho = (ten) => { const b = readFileSync(join(DAY, 'anh', `${ten}.png`)); return [b.readUInt32BE(16) / 2, b.readUInt32BE(20) / 2]; };

function viec(v) {
  const buoc = `<ol>${v.buoc.map((b) => `<li>${c(b)}</li>`).join('')}</ol>`;
  const cuoi = `<p class="xong"><i>Xong khi:</i> ${c(v.xong)}</p>${v.nham ? `<p class="nham"><i>Nếu nhầm:</i> ${c(v.nham)}</p>` : ''}`;
  const dau = `<h3>${c(v.ten)}</h3><p class="duong">${c(v.o)}</p>`;
  if (!v.anh) return `<article class="viec chu">${dau}${buoc}${cuoi}</article>`;
  const [w] = kho(v.anh);
  const anh = `<figure><img src="anh/${v.anh}.png" alt="Màn ${c(v.ten).replace(/<\/?b>/g, '')}"></figure>`;
  if (w > 900) return `<article class="viec rong">${dau}${anh}<div class="duoi">${buoc}<div>${cuoi}</div></div></article>`;
  return `<article class="viec doc"${w < 560 ? ' style="--anh:88mm"' : ''}>${dau}${anh}<div class="ben">${buoc}${cuoi}</div></article>`;
}
const bang = (lop, dau, hang) => `<table class="${lop}"><thead><tr>${dau.map((x) => `<th>${c(x)}</th>`).join('')}</tr></thead><tbody>${hang.map((h) => `<tr>${h.map((x, i) => (i ? `<td>${c(x)}</td>` : `<th>${c(x)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
const khoi = {
  viecTrang: (k) => `<h2>${c(k.ten ?? 'Việc của bạn')}</h2>${bang('b-viec', ['Việc', 'Khi nào có', 'Hạn', 'Ai làm tiếp'], k.hang)}${k.them ? `<p class="them">${c(k.them)}</p>` : ''}`,
  nham: (k) => `<h2>Dễ nhầm</h2>${bang('b-nham', ['', 'Là gì', 'Ai ghi', 'Việc của ai', 'Hạn', 'Xong thì sao'], NHAM)}<p class="ba-tu">${c(BA_TU)}</p><h3 class="muc">Gặp thế này thì dùng cái nào</h3>${bang('b-gap', ['Bạn gặp', 'Làm'], k.gap)}`,
  viec: (k) => `<h2>${c(k.ten ?? 'Từng việc')}</h2>${k.ds.map((v) => (v.nhom ? `<h3 class="nhom">${c(v.nhom)}</h3>` : viec(v))).join('')}`,
  bang: (k) => `<h2>${c(k.ten)}</h2>${bang(k.lop ?? 'b-gap', k.dau, k.hang)}`,
  cuoi: (k) => `<div class="cuoi"><h2>Trường hợp hay gặp</h2>${bang('b-gap', ['Bạn gặp', 'Làm'], k.gap)}${k.khong ? `<h3 class="muc">Không phải việc của bạn</h3>${bang('b-gap', ['Việc', 'Người làm'], k.khong)}` : ''}</div>`,
};
function cuon(m) {
  const phan = m.phan.map((p, i) => `<section class="phan">${i === 0 ? `<header class="bia"><p>PISA TRACKING</p><h1>${c(m.ten)}</h1><div><span>${c(m.vai)}</span><span>Theo web ngày 25/12/2026</span></div></header>` : ''}${p.ten ? `<h1 class="vai">${c(p.ten)}</h1>` : ''}${p.khoi.map((k) => `<div class="khoi k-${k.loai}">${khoi[k.loai](k)}</div>`).join('')}</section>`).join('');
  return `<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><title>${c(m.tep)}</title><link rel="stylesheet" href="cam-nang.css"></head><body>${phan}</body></html>\n`;
}

const { chromium } = createRequire(join(GOC, 'package.json'))('playwright');
const may = await chromium.launch();
const trang = await may.newPage();
/* Phông lấy từ gói của web; kho tài liệu có thể chưa cài gói thì đọc ở --goc. */
await trang.route('**/node_modules/**', (r) => r.fulfill({ path: join(GOC, decodeURIComponent(r.request().url()).replace(/^.*?(node_modules\/)/, '$1')) }));
for (const ma of chon) {
  const { default: m } = await import(`./noi-dung/${ma}.mjs`);
  const html = cuon(m), tep = join(DAY, `${m.tep}.html`);
  writeFileSync(tep, html);
  await trang.goto(pathToFileURL(tep).href);
  const hong = await trang.evaluate(async () => { await document.fonts.ready; return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src).concat([...document.fonts].filter((f) => f.status === 'error').map((f) => f.family + f.weight)); });
  if (hong.length) throw new Error(`Thiếu ảnh / phông: ${hong.join(', ')}`);
  const pdf = join(DAY, `${m.tep}.pdf`);
  await trang.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<i></i>',
    footerTemplate: `<div style="width:100%;padding:0 11mm;font:7px sans-serif;color:#64748b;display:flex;justify-content:space-between"><span>${m.tep}</span><span class="pageNumber"></span></div>` });
  const so = readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page\b/g)?.length;
  console.log(`${m.tep}: ${so} trang · ${(await trang.evaluate(() => document.body.innerText)).trim().split(/\s+/).length} từ`);
}
await may.close();
