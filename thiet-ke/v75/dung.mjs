/* Ghép màn chụp từ web (nen/) + từng ý (y/*.js, *.css) thành MỘT tệp HTML mở được ngay.  node thiet-ke/v75/dung.mjs <tệp ra> [a|b|c]
   Thêm chữ nhóm thì chỉ ghép tệp y/<nhóm>-* (người vẽ tự kiểm phần mình). Mỗi tệp js nằm trong một khối riêng. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const G = path.dirname(fileURLToPath(import.meta.url)), N = path.join(G, 'nen'), doc = (f) => fs.readFileSync(f, 'utf8');
const css = doc(path.join(N, 'web.css')).replace(/url\(\s*(['"]?)(?!data:|#|https?:)([^'")]+)\1\s*\)(\s*format\([^)]*\))?/g, (m, _, u) => {
  const t = path.join(N, u.split(/[?#]/)[0]);
  if (/\.woff$/.test(u)) return 'local("x")';
  if (!fs.existsSync(t)) throw new Error('thiếu ' + u);
  return `url("data:font/woff2;base64,${fs.readFileSync(t).toString('base64')}") format("woff2")`;
});
const tep = fs.readdirSync(path.join(G, 'y')).filter((f) => !process.argv[3] || f.startsWith(process.argv[3] + '-')).sort(), js = tep.filter((f) => f.endsWith('.js')).map((f) => doc(path.join(G, 'y', f)));
/* màn nền được gói khi js nhắc tới: nen: 'tên' hoặc NEN('tên') */
const dung = new Set([...js.join('\n').matchAll(/(?:nen:\s*|NEN\()'([\w-]+)'/g)].map((m) => m[1]));
const nen = [...dung].map((f) => { const s = doc(path.join(N, f + '.html')); const a = s.indexOf('<div id="root">') + 15, b = s.lastIndexOf('</div>'); return `<template id="nen-${f}">${s.slice(a, b)}</template>`; });
const ra = `<!doctype html><html lang="vi" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mockup góp ý sau họp 25/12 · bấm thử</title>
<style>${css}</style><style>${doc(path.join(G, 'khung.css'))}${tep.filter((f) => f.endsWith('.css')).map((f) => doc(path.join(G, 'y', f))).join('\n')}</style></head><body>
<nav class="k-thanh" id="k-y" aria-label="Bản vẽ thử"></nav><div id="root"></div>
${nen.join('\n')}
<script>${doc(path.join(G, 'khung.js'))}
${js.map((x) => `{\n${x}\n}`).join('\n')}
{ const [y, m] = decodeURIComponent(location.hash.slice(1)).split('/'); const c = Y.find((x) => x.so === y && x.man.length) || Y.find((x) => x.man.length); mo(c.so, c.man.some((x) => x.id === m) ? m : 0); }</script></body></html>`;
/* bỏ đuôi "CT" sau tên HV của dữ liệu demo */
fs.writeFileSync(process.argv[2], ra.replace(/(\p{Ll}) CT(?=['"<,·|\]])/gu, '$1')); console.log(js.length, 'tệp ·', dung.size, 'màn nền ·', (ra.length / 1048576).toFixed(1), 'MB');
