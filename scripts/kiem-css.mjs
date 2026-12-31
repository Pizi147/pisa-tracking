// AUDIT-LOI F02 — CSS ra từ PostCSS (Tailwind + autoprefixer, như `vite build`) phải sạch; chạy trong `npm run check`. `kiem-esbuild` chỉ đọc
// TS/TSX nên không thấy lỗi CSS. Đỏ khi: (1) khối không selector (`{ … }` — trình duyệt bỏ cả khối, build báo css-syntax-error);
// (2) Tailwind sinh `.\!x` cho lớp `x` tự viết ở index.css — thường là phủ định JS `!x` trong mã bị đọc thành lớp; thêm `'!x'` vào
// `blocklist` ở tailwind.config.js (nếu thật sự cố ý dùng `!x` thì dùng lớp tiện ích Tailwind thay vì lớp tự viết); (3) Đợt 71i: lớp khai trong
// `@layer` mà không tệp nào viết NGUYÊN chữ — Tailwind bỏ luật mà không báo (chữ ghép lúc chạy `vh-${tt}` → viên quá hạn hiện xám; hoặc lớp đã chết).
import fs from 'node:fs';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const TEP = 'web/src/index.css';
const nguon = fs.readFileSync(TEP, 'utf8');
const { css } = await postcss([tailwindcss(), autoprefixer()]).process(nguon, { from: TEP });
const tuViet = new Set([...nguon.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
const loi = [];
postcss.parse(css).walkRules((r) => {
  if (!r.selector.trim()) loi.push(`khối không selector: { ${r.nodes.map(String).join('; ').slice(0, 80)} }`);
});
for (const ten of new Set([...css.matchAll(/\.\\!([a-z][\w-]*)/g)].map((m) => m[1]))) {
  if (tuViet.has(ten)) loi.push(`lớp ".\\!${ten}" sinh từ chữ "!${ten}" trong mã — thêm '!${ten}' vào blocklist (tailwind.config.js)`);
}
/* Cùng tệp mà Tailwind quét (`content` ở tailwind.config.js). Lớp trong `:not()` không bắt buộc phải có ai dùng. */
const chuMa = new Set(['index.html', ...fs.readdirSync('web/src', { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => `web/src/${f}`)]
  .flatMap((f) => fs.readFileSync(f, 'utf8').match(/[A-Za-z_][\w-]*/g) ?? []));
const trongLop = new Map();
postcss.parse(nguon).walkAtRules('layer', (at) => at.walkRules((r) => {
  for (const m of r.selector.replace(/:not\([^()]*\)/g, '').matchAll(/\.([a-zA-Z_][\w-]*)/g)) if (!trongLop.has(m[1])) trongLop.set(m[1], r.source.start.line);
}));
for (const [ten, dong] of trongLop) {
  if (!chuMa.has(ten)) loi.push(`lớp ".${ten}" (${TEP}:${dong}) không tệp nào viết nguyên chữ — Tailwind bỏ luật; viết nguyên tên trong bảng tra, hoặc xoá luật chết`);
}
for (const l of loi) console.error(`✗ css ${l}`);
console.log(`css: ${loi.length ? `${loi.length} LỖI` : 'sạch'}`);
process.exit(loi.length ? 1 : 0);
