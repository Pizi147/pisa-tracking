/* băm nội dung từng bảng (bỏ dấu giờ + mã ngẫu nhiên dài) để so dữ liệu ghi giữa các mốc */
import D from 'libsql'; import { createHash } from 'node:crypto'; import fs from 'node:fs';
const d = new D(process.argv[2]); const o = {};
for (const { name } of d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) {
  const rows = d.prepare(`SELECT * FROM "${name}"`).all().map((r) => JSON.stringify(r).replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(\.\d+)?Z?/g, 'T').replace(/[0-9a-f]{32,}/g, 'H')).sort();
  o[name] = [rows.length, createHash('sha1').update(rows.join('\n')).digest('hex').slice(0, 12)];
}
fs.writeFileSync(process.argv[3], JSON.stringify(o));
