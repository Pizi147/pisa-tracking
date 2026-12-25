/**
 * Đợt 33b (N469) — SO MỌI PA ĐANG CHẠY TRƯỚC / SAU MIGRATE. CHỈ ĐỌC tệp DB đưa vào: chụp trên một bản chép tạm (Công việc tự quét, có ghi), xong thì xoá; bỏ mọi biến Turso.
 *   node so-pa-dang-chay.mjs chup <thư mục mã đã `npm run build:server`> <tệp DB đã migrate bằng chính mã đó> <ra.json>
 *   node so-pa-dang-chay.mjs so <truoc.json> <sau.json>          EXIT 0 = PA đang chạy 0 dòng khác, 1 = có khác, 2 = không so được
 * Chụp: mọi cột của PA `started`, hạn hiệu lực (N90), sổ nghĩa vụ Kết quả PA, việc Kết quả PA trong Công việc của từng người. Chỉ in id, không in tên.
 * PA bắt đầu TỪ ngày áp dụng trở đi là PA kỳ 4 tuần (kể cả đã xác nhận trước ngày lên bản): in riêng, không tính vào EXIT.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [lenh, a, b, c] = process.argv.slice(2);
const doc = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const thoi = (s) => { console.error(s); process.exit(2); };

if (lenh === 'chup' && c) {
  for (const k of Object.keys(process.env)) if (/^(TURSO_|BAN_CHINH$|PISA_DB$)/.test(k)) delete process.env[k];
  const goc = path.resolve(a), tep = path.resolve(b);
  if (!fs.existsSync(tep)) thoi(`Không có tệp ${tep}`);
  if (fs.existsSync(`${tep}-wal`) && fs.statSync(`${tep}-wal`).size) thoi(`${tep}-wal còn dữ liệu: đóng máy chủ / chạy PRAGMA wal_checkpoint(TRUNCATE) trên bản chép rồi chụp lại`);
  const nap = (f) => import(pathToFileURL(path.join(goc, 'dist-server', f)).href);
  const Database = createRequire(path.join(goc, 'package.json'))('libsql');
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'so-pa-'));
  fs.copyFileSync(tep, path.join(tam, 'db.sqlite'));
  const conn = new Database(path.join(tam, 'db.sqlite'));
  const [{ datKetNoiChoPhepKiem }, { demoToday }, { loadPrincipal }, { nghiaVuKetQuaPa }, { myWork }, { hanKqPaHieuLuc }] =
    await Promise.all(['server/src/db.js', 'server/src/demoConfig.js', 'server/src/permissions.js', 'server/src/worklist/metrics.js', 'server/src/worklist/mywork.js', 'shared/domain/index.js'].map(nap));
  datKetNoiChoPhepKiem(conn);
  const homNay = demoToday();
  const pa = Object.fromEntries(conn.prepare("SELECT * FROM case_interventions WHERE status = 'started' ORDER BY id").all()
    .map(({ _metadata, ...r }) => [r.id, { ...r, HAN_HIEU_LUC: hanKqPaHieuLuc(r, homNay) }]));
  const nguoi = conn.prepare("SELECT id FROM users WHERE approval_state = 'approved' ORDER BY id").all().map((u) => loadPrincipal(u.id));
  const cns = conn.prepare('SELECT id FROM branches ORDER BY id').all().map((x) => x.id);
  const nghiaVu = {};   // gộp mọi người: đủ Case của mọi chi nhánh
  for (const p of nguoi) for (const [id, x] of nghiaVuKetQuaPa(p, cns, homNay).ct) nghiaVu[id] = x;
  const viec = {};
  for (const p of nguoi) for (const v of myWork(p, { kemQuaHan30: true }).items ?? []) {
    if (v.group === 'ghi_ket_qua_pa') viec[`${p.userId}|${v.key}`] = { iv: v.paId, due: v.due, urgency: v.urgency, tieuDe: v.tieuDe, owner: v.ownerId };
  }
  const apDung = conn.prepare("SELECT value FROM demo_config WHERE key = 'pr_dot33b_ngay_ap_dung'").get()?.value ?? null;
  conn.close();
  try { fs.rmSync(tam, { recursive: true, force: true }); } catch { console.error(`Chưa xoá được bản chép tạm ${tam}: tự xoá`); }   // Windows: tệp có thể còn bị giữ
  fs.writeFileSync(c, JSON.stringify({ homNay, apDung, pa, nghiaVu, viec }));
  console.log(`Ngày ${homNay} · áp dụng ${apDung ?? 'chưa'} · ${Object.keys(pa).length} PA đang chạy · ${Object.keys(nghiaVu).length} nghĩa vụ · ${Object.keys(viec).length} việc`);
} else if (lenh === 'so' && b) {
  const x = doc(a), y = doc(b);
  if (x.homNay !== y.homNay) thoi(`Hai lần chụp khác ngày: ${x.homNay} / ${y.homNay}`);
  if (!y.apDung) thoi('Bản sau chưa migrate Đợt 33b');
  if (!Object.keys(x.pa).length) thoi('Bản trước không có PA đang chạy nào');
  const moi = (iv) => (y.pa[iv]?.started_date ?? x.pa[iv]?.started_date ?? '') >= y.apDung;
  const khac = { cu: [], moi: [] };
  for (const [ten, cua] of [['pa', (k) => k], ['nghiaVu', (k, v) => v.iv], ['viec', (k, v) => v.iv]]) {
    for (const k of new Set([...Object.keys(x[ten]), ...Object.keys(y[ten])])) {
      const t = x[ten][k] ?? {}, s = y[ten][k] ?? {};
      const cot = [...new Set([...Object.keys(t), ...Object.keys(s)])].filter((q) => JSON.stringify(t[q]) !== JSON.stringify(s[q]));
      const iv = cua(k, x[ten][k] ?? y[ten][k]);
      if (cot.length) khac[moi(iv) ? 'moi' : 'cu'].push(`${ten} ${k} (PA ${iv}): ${cot.map((q) => `${q} ${JSON.stringify(t[q]) ?? '∅'} → ${JSON.stringify(s[q]) ?? '∅'}`).join(' · ')}`);
    }
  }
  const dsMoi = Object.values(y.pa).filter((r) => moi(r.id));
  console.log(`PA bắt đầu trước ${y.apDung}: ${Object.keys(y.pa).length - dsMoi.length} PA, ${khac.cu.length} dòng khác`);
  khac.cu.forEach((s) => console.log('  KHÁC ' + s));
  console.log(`PA đã xác nhận, bắt đầu từ ${y.apDung} (kỳ 4 tuần): ${dsMoi.length} PA, ${khac.moi.length} dòng khác`);
  dsMoi.forEach((r) => console.log(`  PA ${r.id}: bắt đầu ${r.started_date}, hạn ${r.action_due}, mốc ${r.followup_due}`));
  khac.moi.forEach((s) => console.log('  ' + s));
  process.exitCode = khac.cu.length ? 1 : 0;
} else thoi('Cách dùng: xem đầu tệp');
