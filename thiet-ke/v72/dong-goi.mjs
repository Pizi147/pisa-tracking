/* Gộp mockup thành HTML tự chứa, mở bằng cách bấm đúp, không cần mạng.
   node thiet-ke/v72/dong-goi.mjs [thư-mục-ra]   (mặc định docs/anh/v72; thư mục mới tự chặn git)
   Gộp ba tệp bấm thử (1-, 2-, 3-), index.html, so-sanh.html, trinh-bay.html (tệp nào chưa có thì bỏ qua). Link giữa ba trang giữ nguyên tên. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = path.dirname(fileURLToPath(import.meta.url)), RA = path.resolve(process.argv[2] || path.join(GOC, '../../docs/anh/v72'));
const MIME = { woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif' };
const co = (f) => fs.existsSync(f) && fs.statSync(f).isFile(), doc = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const sot = [];
const nhungTep = (f) => `data:${MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'};base64,${fs.readFileSync(f).toString('base64')}`;
const css = (f) => doc(f).replace(/url\(\s*(['"]?)(?!data:|#|https?:)([^'")]+)\1\s*\)/g, (m, _, u) => { const t = path.resolve(path.dirname(f), u.split(/[?#]/)[0]); if (!co(t)) { sot.push(`${path.relative(GOC, f)} → ${u}`); return m; } return `url("${nhungTep(t)}")`; }).replace(/<\/style/gi, '<\\/style');
const js = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const json = (o) => js(JSON.stringify(o)).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const anh = (s, thu) => s.replace(/(["'(=])((?:\.\/)?anh\/[^"'()\s>?#]+\.(?:png|jpe?g|webp|svg|gif))/gi, (m, d, u) => { const t = path.resolve(thu, u); if (!co(t)) { sot.push(`ảnh ${u}`); return m; } return d + nhungTep(t); });
const the = (s) => `<script>\n${s}\n</script>`;

/* Phần nap.js nạp lúc chạy: hiện trạng + phương án có mặt. CSS màn cũ (kèm phông) chỉ nhúng một bản, ghép vào khi mở. */
function thayNap() {
  const nap = doc(path.join(GOC, 'nen/nap.js')), ma = [...nap.match(/MA = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const ht = path.join(GOC, 'nen/hien-trang'), html = {};
  if (co(path.join(ht, 'muc-luc.js'))) for (const f of fs.readdirSync(ht)) if (f.endsWith('.html')) html[f] = doc(path.join(ht, f));
  const cssHt = co(path.join(ht, 'web.css')) ? css(path.join(ht, 'web.css')) : '';
  const coMa = ma.filter((m) => co(path.join(GOC, `pa/${m}.js`)));
  return [
    ...ma.map((m) => path.join(GOC, `pa/${m}.css`)).filter(co).map((f) => `<style>\n${anh(css(f), GOC)}\n</style>`),
    co(path.join(ht, 'muc-luc.js')) ? the(js(doc(path.join(ht, 'muc-luc.js')))) : '',
    the(`window.V72_DA_NHUNG = true; { const C = ${json(cssHt)}, H = ${json(html)}; window.HIEN_TRANG_HTML = new Proxy(H, { get: (o, k) => typeof o[k] === 'string' ? o[k].replace('<link rel="stylesheet" href="web.css">', () => '<style>' + C + '</style>') : o[k] }); }`),
    ...coMa.map((m) => the(js(anh(doc(path.join(GOC, `pa/${m}.js`)), GOC)))),
    the(js(nap)),
  ].join('\n');
}

const moi = !fs.existsSync(RA); fs.mkdirSync(RA, { recursive: true }); if (moi) fs.writeFileSync(path.join(RA, '.gitignore'), '*\n'); // bản gộp không vào kho
let nap = null;
for (const ten of ['1-Ho-so-Lop.html', '2-Hoc-vien-va-Lop.html', '3-Phan-cong-GV.html', 'index.html', 'so-sanh.html', 'trinh-bay.html']) {
  const f = path.join(GOC, ten); if (!co(f)) { console.log(`bỏ qua ${ten}: chưa có`); continue; }
  const s = anh(doc(f), GOC)
    .replace(/<link\b[^>]*\brel=["']?stylesheet["']?[^>]*>/gi, (m) => { const h = m.match(/href=["']([^"']+)/)?.[1]; if (!h || /^(https?:|data:)/.test(h)) return m; const t = path.join(GOC, h.split('?')[0]); return co(t) ? `<style>\n${css(t)}\n</style>` : m; })
    .replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)><\/script>/gi, (m, _a, u) => { if (/^(https?:|data:)/.test(u)) return m; if (/(^|\/)nen\/nap\.js$/.test(u)) return nap ??= thayNap(); const t = path.join(GOC, u.split('?')[0]); return co(t) ? the(js(anh(doc(t), GOC))) : m; });
  const con = s.replace(/<script>[\s\S]*?<\/script>/g, '').match(/<(?:script|link|img)\b[^>]*\b(?:src|href)=["'](?!data:|#)[^"']+["'][^>]*>/gi);
  if (con) sot.push(...con.map((x) => `${ten}: ${x.slice(0, 120)}`));
  fs.writeFileSync(path.join(RA, ten), s); console.log(`${path.join(RA, ten)} · ${(Buffer.byteLength(s) / 1048576).toFixed(1)} MB`);
}
if (sot.length) { console.log('CÒN SÓT, tệp chưa tự chứa:\n' + [...new Set(sot)].join('\n')); process.exitCode = 1; } else console.log('ĐẠT: không còn tệp ngoài.');
