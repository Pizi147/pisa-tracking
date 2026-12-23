/* node do-ghi.mjs <sha> <bản chép> <ra.json> [trễ] — đo bốn thao tác GHI qua Turso giả. Không in tên HV. */
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [sha, dbPath, ra, tre = '4'] = process.argv.slice(2);
const B = path.resolve('node_modules/.do19'), goc = path.join(B, sha, 'dist-server/server/src');
const gia = spawn(process.execPath, [path.join(B, '311f1fcff/dist-server/server/src/tests/hranaGiaDem.js'), path.resolve(dbPath), tre], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
const url = await new Promise((ok) => gia.stdout.on('data', (d) => { const m = /CONG (\d+)/.exec(d); if (m) ok(`http://127.0.0.1:${m[1]}`); }));
Object.assign(process.env, { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: 'gia', BAN_CHINH: '1' });
const nap = (t) => import(pathToFileURL(path.join(goc, t)).href);
const { db, moLaiKetNoi } = await nap('db.js'); const { createApp } = await nap('app.js'); const { createSession, datGocNhin, SESSION_COOKIE } = await nap('auth.js');
const { soCauSql } = await nap('platform/nguCanhRequest.js');
const may = createApp().listen(0); await new Promise((r) => may.once('listening', r));
const homNay = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const token = createSession(40); datGocNhin(token, 'manager');
const goi = async (method, u, body) => { const r = await fetch(`http://127.0.0.1:${may.address().port}/api${u}`, { method, headers: { 'content-type': 'application/json', cookie: `${SESSION_COOKIE}=${token}` }, body: body && JSON.stringify(body) }); return { ma: r.status, chu: await r.text() }; };
const hoi = (sql, ...a) => db().prepare(sql).all(...a);
const pc = JSON.parse((await goi('GET', '/hoc-vien-lop/phan-cong')).chu);
const uvPc = pc.lop.filter((l) => l.soHv > 0 && !l.cho.length && l.slots.length).flatMap((l) => {
  const i = l.slots.findIndex((s) => s.skill); if (i < 0) return [];
  const moi = pc.gv.find((g) => !g.nghi && g.kyNang.includes(l.slots[i].skill) && !l.slots.some((s) => s.userId === g.id)); if (!moi) return [];
  return [['POST', '/phan-cong/luu', { lop: [{ classId: l.id, phienBan: l.phienBan, slots: l.slots.map((s, j) => (j === i ? { ...s, userId: moi.id } : s)) }], hieuLuc: { loai: 'hom-nay' } }]];
});
const lopIds = pc.lop.map((l) => l.id), o = lopIds.map(() => '?').join(',');
const ft = pc.lop.filter((l) => l.ft).map((l) => l.id);
const hv = hoi(`SELECT student_id AS s, class_id AS c FROM enrollments WHERE status = 'active' AND class_id IN (${ft.map(() => '?').join(',')}) ORDER BY student_id`, ...ft);
const uvCl = hv.map((h) => ['POST', `/students/${h.s}/transfer`, { toClassId: ft.find((x) => x !== h.c), tuan: homNay, lyDo: 'đo' }]);
const uvDiem = hoi(`SELECT a.id AS a, k.skill AS k FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id WHERE a.kind = 'mock' AND a.status <> 'cancelled' AND a.class_id IN (${o}) AND k.skill IN ('listening','reading') ORDER BY a.id LIMIT 200`, ...lopIds).map((r) => ['PUT', `/attempts/${r.a}/scores/${r.k}`, { rawScore: 23 }]);
const uvBl = hoi(`SELECT c.id FROM sos_cases c JOIN enrollments e ON e.student_id = c.student_id AND e.status = 'active' WHERE e.class_id IN (${o}) ORDER BY c.id DESC LIMIT 60`, ...lopIds).map((r) => ['POST', `/binh-luan/case/${r.id}`, { noiDung: 'đo lượt mạng' }]);
const kq = {};
for (const [ten, uv] of [['Lưu phân công', uvPc], ['Chuyển lớp', uvCl], ['Lưu một ô điểm', uvDiem], ['Viết bình luận', uvBl]]) {
  const lay = uv[Symbol.iterator](); const loi = {}; const r = { moi: [], am: [], loi };
  for (const kieu of ['mồi', 'moi', 'am', 'am', 'am']) for (;;) {
    const { value: v, done } = lay.next(); if (done) { r.het = true; break; }
    db().prepare("UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa LIKE 'quet:%'").run(new Date().toISOString(), homNay);
    if (kieu === 'moi') { moLaiKetNoi(); db(); }
    await (await fetch(`${url}/dem`)).json();
    const [c0, t] = [soCauSql(), performance.now()]; const x = await goi(...v); const ms = performance.now() - t, cau = soCauSql() - c0;
    const d = await (await fetch(`${url}/dem`)).json();
    if (x.ma !== 200) { const k = `${x.ma} ${x.chu.slice(0, 110)}`; loi[k] = (loi[k] ?? 0) + 1; continue; }
    if (kieu !== 'mồi') r[kieu].push({ url: v[1], ms: Math.round(ms), luot: d.luot, auto: d.loai.get_autocommit ?? 0, chiAuto: d.chiAuto, cau, loai: d.loai, ds: d.ds });
    break;
  }
  kq[ten] = r;
  const ta = (a) => a.map((y) => `${y.luot} lượt / ${y.auto} auto (${y.chiAuto} riêng) / ${y.cau} câu / ${y.ms} ms`).join(' · ');
  console.log(`${ten}\n   mới: ${ta(r.moi)}\n   ấm: ${ta(r.am)}\n   lỗi: ${JSON.stringify(loi)}`);
}
fs.writeFileSync(ra, JSON.stringify(kq)); gia.kill(); process.exit(0);
