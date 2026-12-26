/* Mockup chương trình tuỳ chỉnh (N505): ghép màn chụp từ web (nen/) + ve.js + ve.css thành MỘT tệp HTML.  node thiet-ke/v76/dung.mjs <tệp ra>
   CSS và phông của web dùng chung với v75/nen. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const G = path.dirname(fileURLToPath(import.meta.url)), W = path.join(G, '../v75/nen'), doc = (f) => fs.readFileSync(f, 'utf8');
const css = doc(path.join(W, 'web.css')).replace(/url\(\s*(['"]?)(?!data:|#|https?:)([^'")]+)\1\s*\)(\s*format\([^)]*\))?/g, (m, _, u) => {
  if (/\.woff$/.test(u)) return 'local("x")';
  return `url("data:font/woff2;base64,${fs.readFileSync(path.join(W, u.split(/[?#]/)[0])).toString('base64')}") format("woff2")`;
});
const nen = fs.readdirSync(path.join(G, 'nen')).map((f) => `<template id="nen-${f.slice(0, -5)}">${doc(path.join(G, 'nen', f))}</template>`).join('\n');
const ra = `<!doctype html><html lang="vi" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mockup chương trình tuỳ chỉnh</title>
<style>${css}</style><style>${doc(path.join(G, 've.css'))}</style></head><body><nav class="k-thanh" aria-label="Bản vẽ thử"></nav><div id="root"></div>
${nen}
<script>${doc(path.join(G, 've.js'))}</script></body></html>`;
fs.writeFileSync(process.argv[2], ra); console.log((ra.length / 1048576).toFixed(1), 'MB');
