/**
 * Đợt 19 (N385): đo LƯỢT MẠNG · câu · dòng · ms từng đường trên BẢN CHÉP DB thật, qua Turso giả (`tests/hranaGia.ts`, trễ cố định mỗi lượt). Không nối Turso thật.
 *
 *   npm run build:server
 *   node scripts/do-turso-gia.mjs <bản chép đã migrate .sqlite> <danh sách .json> <ra .json> [trễ ms, mặc định 4]      (DOC_THANG=0: đường cũ)
 *
 * Danh sách: [{ "ten": "GVCN", "user": 11, "goc": "teacher", "urls": ["/my-work", …] }] — `goc` = góc nhìn của tài khoản nhiều vai.
 * Mỗi đường: một lượt cho ấm tiến trình, 3 lượt KẾT NỐI MỚI (hàm Netlify vừa mở, hoặc Turso bỏ kết nối sau ~10 s rảnh), 3 lượt KẾT NỐI ẤM; lấy ms giữa. <ra> giữ câu và JSON trả về để so trước / sau — có tên HV thật, chỉ để ở scratchpad.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [dbPath, dsPath, ra, tre = '4'] = process.argv.slice(2);
if (!ra) { console.error('cách dùng: node scripts/do-turso-gia.mjs <db> <ds.json> <ra.json> [trễ ms]'); process.exit(1); }
const goc = path.resolve('dist-server/server/src');
const gia = spawn(process.execPath, [path.join(goc, 'tests/hranaGia.js'), path.resolve(dbPath), tre], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
const url = await new Promise((ok) => gia.stdout.on('data', (d) => { const m = /CONG (\d+)/.exec(d); if (m) ok(`http://127.0.0.1:${m[1]}`); }));
Object.assign(process.env, { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: 'gia', BAN_CHINH: '1' });
const nap = (t) => import(pathToFileURL(path.join(goc, t)).href);
const { db, moLaiKetNoi } = await nap('db.js');
const { createApp } = await nap('app.js');
const { createSession, datGocNhin, SESSION_COOKIE } = await nap('auth.js');
const { soCauSql, soDongSql } = await nap('platform/nguCanhRequest.js');

const may = createApp().listen(0);
await new Promise((r) => may.once('listening', r));
const homNay = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const kq = {};
for (const muc of JSON.parse(fs.readFileSync(dsPath, 'utf8'))) {
  const token = createSession(muc.user);
  if (muc.goc) datGocNhin(token, muc.goc);
  for (const u of muc.urls) {
    const r = { moi: { ms: [] }, am: { ms: [] } };
    for (let i = 0; i < 7; i++) {
      /* Mốc quét còn hạn: lượt quét nền 60 s không lẫn vào số của đường đang đo (như do-ban-chep.mjs). */
      db().prepare("UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa LIKE 'quet:%'").run(new Date().toISOString(), homNay);
      if (i >= 1 && i <= 3) { moLaiKetNoi(); db(); }
      await (await fetch(`${url}/dem`)).json();
      const [c0, d0, t] = [soCauSql(), soDongSql(), performance.now()];
      const res = await fetch(`http://127.0.0.1:${may.address().port}/api${u}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const body = await res.text();
      const [het, n, dong] = [performance.now() - t, soCauSql() - c0, soDongSql() - d0];
      const d = await (await fetch(`${url}/dem`)).json();
      if (!i) continue;
      const o = i <= 3 ? r.moi : r.am;
      o.ms.push(het);
      Object.assign(o, { luot: d.luot });
      Object.assign(r, { status: res.status, n, dong, cau: d.cau, body });
    }
    for (const o of [r.moi, r.am]) o.ms = Math.round(o.ms.sort((x, y) => x - y)[1]);
    kq[`${muc.ten} · ${u}`] = r;
    const ta = (o) => `${String(o.luot).padStart(4)} lượt ${String(o.ms).padStart(5)} ms`;
    console.log(`${r.status}  mới ${ta(r.moi)}  · ấm ${ta(r.am)}  · ${String(r.n).padStart(3)} câu ${String(r.dong).padStart(6)} dòng  ${muc.ten} · ${u}`);
  }
}
fs.writeFileSync(ra, JSON.stringify(kq));
gia.kill();
process.exit(0);
