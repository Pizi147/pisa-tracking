/**
 * GIAM-DOC-TURSO: mọi đường của tocDoDuong × 7 vai + đường nặng × 35 tài khoản demo, ghi mã trả về + băm nội dung, để so bản dựng cũ với bản mới (database tệp).
 *   node scripts/do-doc/rong.mjs <dist> <bản chép .sqlite riêng> <phần> <số phần> <ra.json>     rồi     node scripts/do-doc/rong.mjs cu.json moi.json
 * Mỗi tiến trình một bản chép database riêng (có ghi phiên đăng nhập). `<dist>` cũ: `git worktree` ở commit trước rồi `npm run build:server`.
 */
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import crypto from 'node:crypto';
const [dist, dbPath, sh, n, ra] = process.argv.slice(2);
if (dist.endsWith('.json')) {   // hai tệp .json: so
  const [a, b] = [dist, dbPath].map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const lech = Object.keys(a).filter((k) => !k.includes('/demo/session') && String(a[k]) !== String(b[k]));   // /demo/session có đồng hồ máy chủ
  console.log(`${Object.keys(a).length} lời gọi · lệch ${lech.length}`, lech.slice(0, 20));
  process.exit(lech.length ? 1 : 0);
}
for (const k of ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'BAN_CHINH']) delete process.env[k];
process.env.PISA_DB = dbPath;
const w0 = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const nap = (t) => import(pathToFileURL(path.resolve(dist, 'server/src', t)).href);
const { db } = await nap('db.js'); const { createApp } = await nap('app.js'); const { createSession, SESSION_COOKIE } = await nap('auth.js'); const { DUONG_DO } = await nap('tests/tocDoDuong.js');
const may = createApp().listen(0); await new Promise((r) => may.once('listening', r));
const mot = (sql) => { try { return Object.values(db().prepare(sql).get() ?? {})[0] ?? 1; } catch { return 1; } };
const lop = (ft) => mot(`SELECT e.class_id FROM enrollments e JOIN classes c ON c.id=e.class_id WHERE c.is_fast_track=${ft} AND e.status='active' AND c.id<100000 GROUP BY 1 ORDER BY COUNT(*) DESC, 1 LIMIT 1`);
const lf = lop(1), lt = lop(0), hv = mot(`SELECT student_id FROM enrollments WHERE class_id=${lf} AND status='active' LIMIT 1`);
const G = { cn: 1, lopFT: lf, lopThuong: lt, lopPet: lt, lopBe: lt, bcDotLop: lf, hv, emXl: hv, gv: 7, tvv: 26, loTrinhHv: mot(`SELECT id FROM learning_cycles WHERE student_id=${hv} ORDER BY id DESC LIMIT 1`),
  luotHv: mot(`SELECT id FROM assessment_attempts WHERE student_id=${hv} LIMIT 1`), luotThuong: mot(`SELECT id FROM assessment_attempts WHERE class_id=${lt} LIMIT 1`), case: mot('SELECT id FROM sos_cases WHERE status != \'closed\' LIMIT 1'),
  paTutor: mot(`SELECT id FROM case_interventions WHERE kind='tutor' LIMIT 1`), sos23: mot('SELECT attempt_id FROM sos_coordination_actions LIMIT 1'), ycPa: mot('SELECT id FROM yeu_cau_duyet LIMIT 1'), viecBaoPh: mot('SELECT id FROM viec_bao_ph LIMIT 1'), bcDot: mot('SELECT id FROM report_periods LIMIT 1'), vp: 1 };
const thay = (u) => u.replace(/\{(\w+)\}/g, (_, k) => G[k] ?? 1);
const NANG = ['/my-work', '/my-work?nguoi=tat-ca', '/my-work?nguoi=tat-ca&branchId=1', '/my-work?nguoi=tat-ca&branchId=2', '/my-work/da-xong', '/my-work/da-xong?nguoi=tat-ca', '/my-work/da-xong?cu=1', '/my-work/vua-xong', '/my-work/theo-doi', '/my-work/cham-speaking', '/my-work/cham-speaking?cn=khac',
  '/hoc-vien-lop', '/hoc-vien-lop/theo-vai', '/tong-quan/v5', '/cham/lich-test', '/ke-hoach-test/lop', '/cases', '/cases?branchId=1', '/cases?branchId=2', '/cases?queue=due', '/cases?queue=review', `/cases?classId=${lf}`, `/cases?classId=${lt}`, '/cases?classKind=ft', '/cases?status=closed', `/cases?studentId=${hv}`];
const viec = [];
for (let u = 1; u <= 35; u++) for (const x of NANG) viec.push([u, x]);
for (const u of [1, 2, 7, 17, 26, 24, 33]) for (const x of new Set(DUONG_DO.map((d) => thay(d.url)))) viec.push([u, x]);
const tk = new Map(); const kq = {}; let i = -1;
for (const [u, x] of viec) {
  if (++i % n != sh) continue;
  if (!tk.has(u)) tk.set(u, createSession(u));
  const r = await fetch(`http://127.0.0.1:${may.address().port}/api${x}`, { headers: { cookie: `${SESSION_COOKIE}=${tk.get(u)}` } });
  const b = await r.text(); kq[`${u} ${x}`] = [r.status, b.length, crypto.createHash('md5').update(b).digest('hex')];
}
fs.writeFileSync(ra, JSON.stringify(kq)); w0(Object.keys(kq).length); process.exit(0);
