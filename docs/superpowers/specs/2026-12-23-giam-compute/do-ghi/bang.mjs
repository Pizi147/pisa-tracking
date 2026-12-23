import fs from 'node:fs'; const S = process.argv[2], M = ['8b0356821', 'ba8ea7ece', '311f1fcff'];
const tv = (a) => { a = [...a].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const f = {}; for (const m of M) f[m] = [1, 2, 3].map((v) => JSON.parse(fs.readFileSync(`${S}/g-${m}-${v}.json`)));
for (const t of Object.keys(f[M[0]][0])) { console.log('\n' + t);
  const u = M.map((m) => f[m].map((k) => [...k[t].moi, ...k[t].am].map((x) => x.url).join()));
  console.log('  cùng đầu vào:', new Set(u.flat()).size === 1, '| lỗi:', JSON.stringify(M.map((m) => f[m].map((k) => k[t].loi))));
  for (const m of M) { const s = [];
    for (const [k, l] of [['moi', [0]], ['am', [0, 1, 2]]]) for (const i of l) { const x = f[m].map((r) => r[t][k][i]);
      s.push(`${k}${i}: lượt ${x.map((y) => y.luot)} auto ${tv(x.map((y) => y.auto))} riêng ${tv(x.map((y) => y.chiAuto))} câu ${tv(x.map((y) => y.cau))} ms ${tv(x.map((y) => y.ms))}`); }
    console.log('  ' + m + '\n    ' + s.join('\n    ')); } }
const b = M.map((m) => JSON.parse(fs.readFileSync(`${S}/bam-${m}.json`)));
console.log('\nBảng khác nhau:'); for (const n of new Set(b.flatMap(Object.keys))) { const h = b.map((x) => x[n]?.join(':')); if (new Set(h).size > 1) console.log(' ', n, h.join('  ')); }
