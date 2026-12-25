/**
 * Đợt 32b (N459): so NGƯỜI VIẾT của mọi ô Báo cáo PH trước và sau migrate, trên một tệp sqlite bất kì (bản chép dữ liệu CHƯA migrate 32b).
 *
 *   npm run build:server
 *   node scripts/so-nguoi-viet-bc.mjs <tệp .sqlite>
 *
 * Tệp gốc chỉ đọc: chép ra thư mục tạm rồi mới migrate. Trước = luật N359 / N368 / N388 + ghi đè cũ (`viec_khoa`, đọc trước migrate); sau = `nguoiVietDot`.
 * In mã lớp, đợt, cột, id tài khoản (không tên). Thoát 0 = khớp hết, hoặc chỉ lệch ở cột có hai GV cùng giữ (kế hoạch 32b mục 6, liệt kê riêng); 1 = có ô lệch khác.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import Database from 'libsql';

const tep = process.argv[2];
if (!tep || !fs.existsSync(tep)) { console.error('cách dùng: node scripts/so-nguoi-viet-bc.mjs <tệp .sqlite>'); process.exit(2); }
for (const k of ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'PISA_CHO_PHEP_SEED_TURSO']) delete process.env[k];
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'nguoi-viet-bc-')), chep = path.join(tam, 'chep.sqlite');
process.on('exit', () => { try { fs.rmSync(tam, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp: hệ điều hành dọn */ } });
{
  const goc = new Database(path.resolve(tep), { readonly: true });
  goc.prepare('VACUUM INTO ?').run(chep);
  goc.close();
}
process.env.PISA_DB = chep;
process.env.BAN_CHINH = '1';   // ngày thật, như máy chủ
const nguon = pathToFileURL(path.resolve('dist-server/server/src')).href;
const { db } = await import(`${nguon}/db.js`);
const { migrate } = await import(`${nguon}/migrate.js`);
const { CON_LAM } = await import(`${nguon}/worklist/hieuLuc.js`);
const { demoToday } = await import(`${nguon}/demoConfig.js`);
const bc = await import(`${nguon}/classes/baoCaoPh.js`);

const conn = db();
if (conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'bao_cao_ph_nguoi'").get()) { console.error('Tệp này đã migrate 32b: không còn dữ liệu trước để so.'); process.exit(2); }
const de = new Map(conn.prepare(`SELECT khoa, phu_trach_id AS pt FROM viec_khoa WHERE loai = 'bc_ph' AND phu_trach_id IS NOT NULL AND ${CON_LAM('phu_trach_id')}`).all().map((r) => [r.khoa, r.pt]));
const { applied } = migrate();
console.log(applied.filter((x) => x.includes('Đợt 32b')).join('\n'));

const homNay = demoToday(), chu = (ds) => [...new Set(ds)].sort((a, b) => a - b).join('+') || '—';
let cot = 0, o = 0, doi = 0;
const haiGv = [], khac = [];
for (const { id } of conn.prepare('SELECT id FROM classes ORDER BY id').all()) {
  const c = bc.docLop(id), lich = bc.dotCuaLop(c, homNay);
  if (!lich) continue;
  for (const d of [...lich.ds, ...lich.daBo, ...lich.sapMo]) {
    const nv = bc.nguoiVietDot(id, d, homNay), em = bc.emCuaDot(c, lich.bo, d, homNay);
    for (const { khoa } of lich.bo) {
      const luat = (nv.luat.get(khoa) ?? []).map((g) => g.id), so = em.filter((e) => !e.khong[khoa]).length;
      const truoc = chu(luat.map((g) => de.get(`bc-ph:${g}:${id}:${d.ma}`) ?? g));
      cot += 1; o += so; if (truoc !== chu(luat)) doi += 1;
      const sau = [...new Set([null, ...em.map((e) => e.id)].map((hv) => chu(nv.nguoi(khoa, hv).map((g) => g.id))))].join(' / ');
      if (truoc !== sau) (luat.length > 1 ? haiGv : khac).push(`  ${c.code} · ${d.ma} · ${khoa} · ${so} ô: ${truoc} → ${sau}`);
    }
  }
}
console.log(`${cot} cột, ${o} ô · ${de.size} ghi đè cũ còn hiệu lực, đổi người ở ${doi} cột`);
if (haiGv.length) console.log(`\nHai GV cùng cột, người thay giữ cả cột (${haiGv.length}) — kế hoạch mục 6, [XM]:\n${haiGv.join('\n')}`);
console.log(khac.length ? `\nLỆCH ${khac.length} cột:\n${khac.join('\n')}` : `\nKHỚP: ${cot - haiGv.length} / ${cot} cột cùng người viết trước và sau.`);
process.exit(khac.length ? 1 : 0);
