/* Màn chụp v72 + bam.css + bam.js → một HTML tự chứa.  node thiet-ke/v73/dung.mjs <thư mục ra> */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const G = path.dirname(fileURLToPath(import.meta.url)), HT = path.join(G, '../v72/nen/hien-trang'), RA = path.resolve(process.argv[2]);
const doc = (f) => fs.readFileSync(f, 'utf8');
const css = doc(path.join(HT, 'web.css')).replace(/url\(\s*(['"]?)(?!data:|#|https?:)([^'")]+)\1\s*\)/g, (m, _, u) => { const t = path.join(HT, u.split(/[?#]/)[0]); if (!fs.existsSync(t)) throw new Error(`thiếu ${u}`); return `url("data:font/woff2;base64,${fs.readFileSync(t).toString('base64')}")`; });
const ra = doc(path.join(HT, 'lop-ft-leader-bao-cao.html')).replace('<link rel="stylesheet" href="web.css">', () => `<style>${css}</style><style>${doc(path.join(G, 'bam.css'))}</style>`)
  .replace(/<title>.*?<\/title>/, '<title>4 · Người viết Báo cáo PH · bấm thử</title>').replace('</body>', () => `<script>${doc(path.join(G, 'bam.js'))}</script></body>`);
fs.writeFileSync(path.join(RA, '4-Nguoi-viet-Bao-cao-PH.html'), ra); console.log((ra.length / 1048576).toFixed(1), 'MB');
