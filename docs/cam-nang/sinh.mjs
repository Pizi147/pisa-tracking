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
/** Neo để mục "Có gì mới" tra số trang: mọi tiêu đề mang id theo chữ của nó. */
const neo = (ten) => 'm-' + String(ten).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const c = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
/** Khổ ảnh theo điểm ảnh thật (chụp gấp đôi). */
const kho = (ten) => { const b = readFileSync(join(DAY, 'anh', `${ten}.png`)); return [b.readUInt32BE(16) / 2, b.readUInt32BE(20) / 2]; };

function viec(v) {
  const buoc = `<ol>${v.buoc.map((b) => `<li>${c(b)}</li>`).join('')}</ol>`;
  const cuoi = `<p class="xong"><i>Xong khi:</i> ${c(v.xong)}</p>${v.nham ? `<p class="nham"><i>Nếu nhầm:</i> ${c(v.nham)}</p>` : ''}`;
  const dau = `<h3 id="${neo(v.ten)}">${c(v.ten)}</h3><p class="duong">${c(v.o)}</p>`;
  if (!v.anh) return `<article class="viec chu">${dau}${buoc}${cuoi}</article>`;
  const [w, h] = kho(v.anh);
  /* Ảnh cao tối đa 108 mm (ảnh rộng: 88 mm) để hai việc vừa một trang. */
  const anh = `<figure${w > 900 && 188 * h / w > 88 ? ` style="width:${Math.round(88 * w / h)}mm"` : ''}><img src="anh/${v.anh}.png" alt="Màn ${c(v.ten).replace(/<\/?b>/g, '')}"></figure>`;
  if (w > 900) return `<article class="viec rong">${dau}${anh}<div class="duoi">${buoc}<div>${cuoi}</div></div></article>`;
  return `<article class="viec doc" style="--anh:${Math.round(Math.min(w < 560 ? 88 : 118, 108 * w / h))}mm">${dau}${anh}<div class="ben">${buoc}${cuoi}</div></article>`;
}
const bang = (lop, dau, hang) => `<table class="${lop}"><thead><tr>${dau.map((x) => `<th>${c(x)}</th>`).join('')}</tr></thead><tbody>${hang.map((h) => `<tr>${h.map((x, i) => (i ? `<td>${c(x)}</td>` : `<th>${c(x)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
/** id tiêu đề → số trang, đọc lại từ PDF vừa in. */
let trangCua = {};
const khoi = {
  /* Đầu cuốn: hàng = [việc, trước, nay, tên mục để tra trang] hoặc { nhom }. Số trang điền ở lượt in thứ hai. */
  moi: (k) => `<h2>Có gì mới</h2>${k.dan ? `<p class="dan">${c(k.dan)}</p>` : ''}<table class="b-moi"><thead><tr><th>Việc</th><th>Trước</th><th>Nay</th><th>Trang</th></tr></thead><tbody>${k.hang.map((h) => (h.nhom ? `<tr class="nhom"><th colspan="4">${c(h.nhom)}</th></tr>` : `<tr><th>${c(h[0])}</th><td>${c(h[1])}</td><td>${c(h[2])}</td><td><a href="#${neo(h[3])}">${trangCua[neo(h[3])] ?? '00'}</a></td></tr>`)).join('')}</tbody></table>`,
  viecTrang: (k) => `<h2 id="${neo(k.ten)}">${c(k.ten ?? 'Việc của bạn')}</h2>${bang('b-viec', ['Việc', 'Khi nào có', 'Hạn', 'Ai làm tiếp'], k.hang)}${k.them ? `<p class="them">${c(k.them)}</p>` : ''}`,
  nham: (k) => `<h2 id="m-de-nham">Dễ nhầm</h2>${bang('b-nham', ['', 'Là gì', 'Ai ghi', 'Việc của ai', 'Hạn', 'Xong thì sao'], NHAM)}<p class="ba-tu">${c(BA_TU)}</p><h3 class="muc">Gặp thế này thì dùng cái nào</h3>${bang('b-gap', ['Bạn gặp', 'Làm'], k.gap)}`,
  viec: (k) => `<h2>${c(k.ten ?? 'Từng việc')}</h2>${k.ds.map((v) => (v.nhom ? `<h3 class="nhom">${c(v.nhom)}</h3>` : viec(v))).join('')}`,
  bang: (k) => `<h2 id="${neo(k.ten)}">${c(k.ten)}</h2>${bang(k.lop ?? 'b-gap', k.dau, k.hang)}`,
  cuoi: (k) => `<div class="cuoi"><h2>Trường hợp hay gặp</h2>${bang('b-gap', ['Bạn gặp', 'Làm'], k.gap)}${k.khong ? `<h3 class="muc">Không phải việc của bạn</h3>${bang('b-gap', ['Việc', 'Người làm'], k.khong)}` : ''}</div>`,
};
function cuon(m) {
  const phan = m.phan.map((p, i) => `<section class="phan">${i === 0 ? `<header class="bia"><p>PISA TRACKING</p><h1>${c(m.ten)}</h1><div><span>${c(m.vai)}</span><span>Theo web ngày 02/01/2027</span></div></header>` : ''}${p.ten ? `<h1 class="vai">${c(p.ten)}</h1>` : ''}${p.khoi.map((k) => `<div class="khoi k-${k.loai}">${khoi[k.loai](k)}</div>`).join('')}</section>`).join('');
  return `<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><title>${c(m.tep)}</title><link rel="stylesheet" href="cam-nang.css"></head><body>${phan}</body></html>\n`;
}

const goi = createRequire(join(GOC, 'package.json'));
const { chromium } = goi(process.env.PW ?? 'playwright');
const { PDFDocument, PDFDict, PDFName } = goi('pdf-lib');
/** Chrome ghi neo `#id` thành /Dests của PDF: [trang /XYZ …]. */
async function docTrang(tep) {
  const d = await PDFDocument.load(readFileSync(tep)), trang = d.getPages().map((p) => p.ref.toString());
  const dests = d.catalog.lookupMaybe(PDFName.of('Dests'), PDFDict);
  return Object.fromEntries((dests?.entries() ?? []).map(([k, v]) => [k.decodeText(), trang.indexOf(d.context.lookup(v).get(0).toString()) + 1]));
}
const may = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const trang = await may.newPage();
/* Phông lấy từ gói của web; kho tài liệu có thể chưa cài gói thì đọc ở --goc. */
await trang.route('**/node_modules/**', (r) => r.fulfill({ path: join(GOC, decodeURIComponent(r.request().url()).replace(/^.*?(node_modules\/)/, '$1')) }));
for (const ma of chon) {
  const { default: m } = await import(`./noi-dung/${ma}.mjs`);
  const tep = join(DAY, `${m.tep}.html`), pdf = join(DAY, `${m.tep}.pdf`);
  trangCua = {};
  for (let luot = 0; luot < 2; luot++) {   // lượt 1 lấy số trang, lượt 2 in thật ("00" giữ chỗ nên trang không xê dịch)
    writeFileSync(tep, cuon(m));
    await trang.goto(pathToFileURL(tep).href);
    const hong = await trang.evaluate(async () => { await document.fonts.ready; return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src).concat([...document.fonts].filter((f) => f.status === 'error').map((f) => f.family + f.weight)); });
    if (hong.length) throw new Error(`Thiếu ảnh / phông: ${hong.join(', ')}`);
    await trang.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<i></i>',
      footerTemplate: `<div style="width:100%;padding:0 11mm;font:7px sans-serif;color:#64748b;display:flex;justify-content:space-between"><span>${m.tep}</span><span class="pageNumber"></span></div>` });
    if (!luot) {
      trangCua = await docTrang(pdf);
      const thieu = m.phan.flatMap((p) => p.khoi).filter((k) => k.loai === 'moi').flatMap((k) => k.hang).filter((h) => !h.nhom && !trangCua[neo(h[3])]).map((h) => h[3]);
      if (thieu.length) throw new Error(`Có gì mới trỏ tới mục không có: ${thieu.join(' · ')}`);
    }
  }
  const so = readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page\b/g)?.length;
  console.log(`${m.tep}: ${so} trang · ${(await trang.evaluate(() => document.body.innerText)).trim().split(/\s+/).length} từ`);
}
await may.close();
