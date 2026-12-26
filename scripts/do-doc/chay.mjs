/**
 * GIAM-DOC-TURSO (26/12): dòng đọc + ms từng câu, từng đường, trên máy chủ Turso THẬT chạy tại chỗ (sqld). Không nối Turso của bản chính.
 *
 *   npm i --no-save --prefix <thư mục tạm> @sqld/linux-x64          → SQLD_BIN=<thư mục tạm>/node_modules/@sqld/linux-x64/sqld
 *   PISA_DB=goc.sqlite SEED_LON=1 node dist-server/server/src/seed/run.js   rồi   python3 scripts/do-doc/nhan.py goc.sqlite to.sqlite 4 6
 *   NGAY=2026-09-14 SQLD_BIN=… node scripts/do-doc/chay.mjs dist-server to.sqlite scripts/do-doc/duong.json ra.json [trễ ms mỗi lượt mạng]
 *   python3 scripts/do-doc/so.py truoc.json sau.json      ("KHÁC" = nội dung trả về đổi)   ·   python3 scripts/do-doc/so.py ra.json   (xếp câu nặng nhất)
 *
 * `NGAY`: ngày của bộ demo; đo bản chép dữ liệu thật thì bỏ, và sửa số tài khoản trong duong.json. Tệp database được chép ra trước khi chạy, bản gốc không đổi.
 */
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import os from 'node:os'; import { fileURLToPath, pathToFileURL } from 'node:url';
const [dist, dbPath, dsPath, ra, tre = '0'] = process.argv.slice(2);
if (!ra || !process.env.SQLD_BIN) { console.error('cách dùng: xem đầu tệp (cần SQLD_BIN)'); process.exit(1); }
const NGAY = process.env.NGAY;
const lech = NGAY ? Date.parse(`${NGAY}T03:00:00Z`) - Date.now() : 0;
const D0 = Date; const now0 = D0.now.bind(D0);
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(now0() + lech); } static now() { return now0() + lech; } };
const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'do-doc-')); const dd = path.join(tm, 'd', 'dbs', 'default'); fs.mkdirSync(dd, { recursive: true }); fs.copyFileSync(dbPath, path.join(dd, 'data'));
const cong = await new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const sq = spawn(process.env.SQLD_BIN, ['--db-path', path.join(tm, 'd'), '--http-listen-addr', `127.0.0.1:${cong}`], { stdio: 'ignore' });
for (let i = 0; i < 200; i++) { try { if ((await fetch(`http://127.0.0.1:${cong}/health`)).ok) break; } catch { await new Promise((r) => setTimeout(r, 50)); } }
const px = spawn(process.execPath, [fileURLToPath(new URL('./proxy.mjs', import.meta.url)), String(cong), tre], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
const url = await new Promise((ok) => px.stdout.on('data', (d) => { const m = /CONG (\d+)/.exec(d); if (m) ok(`http://127.0.0.1:${m[1]}`); }));
process.on('exit', () => { sq.kill(); px.kill(); fs.rmSync(tm, { recursive: true, force: true }); });
Object.assign(process.env, { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: 'gia', BAN_CHINH: '1' });
const w0 = console.log; console.log = () => {}; console.warn = () => {};
const nap = (t) => import(pathToFileURL(path.resolve(dist, 'server/src', t)).href);
const { db } = await nap('db.js'); const { createApp } = await nap('app.js'); const { createSession, datGocNhin, SESSION_COOKIE } = await nap('auth.js');
const may = createApp().listen(0); await new Promise((r) => may.once('listening', r));
const dem = async () => (await fetch(`${url}/dem`)).json();
const kq = {};
for (const muc of JSON.parse(fs.readFileSync(dsPath, 'utf8'))) {
  const token = createSession(muc.user); if (muc.goc) datGocNhin(token, muc.goc);
  for (const u of muc.urls) {
    const lan = [];
    for (let i = 0; i < 3; i++) {
      db().prepare("UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa LIKE 'quet:%'").run(new Date().toISOString(), new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10));
      await dem(); const t = performance.now();
      const res = await fetch(`http://127.0.0.1:${may.address().port}/api${u}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const body = await res.text(); const ms = performance.now() - t; const d = await dem();
      lan.push({ ms, status: res.status, body, luot: d.luot, ds: d.ds });
    }
    const c = lan[2];
    const doc = c.ds.reduce((a, x) => a + (x.doc ?? 0), 0), tra = c.ds.reduce((a, x) => a + (x.tra ?? 0), 0), msq = c.ds.reduce((a, x) => a + (x.ms ?? 0), 0);
    kq[`${muc.ten} · ${u}`] = { status: c.status, body: c.body, doc, tra, ms: Math.min(...lan.map((x) => x.ms)), luot: lan.map((x) => x.luot), n: c.ds.length, ds: c.ds.map(({ args, ...x }) => x), ds0: lan[0].ds };
    w0(`${c.status} doc ${String(doc).padStart(7)} tra ${String(tra).padStart(6)} · ${String(c.ds.length).padStart(3)} câu · lượt ${lan.map((x) => x.luot).join('/')} · ${ms3(lan)} ms (sql ${msq.toFixed(0)}) · ${(c.body.length / 1024).toFixed(0)}KB  ${muc.ten} · ${u}`);
  }
}
function ms3(l) { return l.map((x) => x.ms.toFixed(0)).join('/'); }
fs.writeFileSync(ra, JSON.stringify(kq)); process.exit(0);
