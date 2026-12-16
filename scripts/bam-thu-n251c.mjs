// PR-38c (N251, chủ SP 16/12 "chỉ xem, không đổi DB"): bấm thử panel còn lại — khối Phụ trách · Hạn chỉ xem, Bình luận, Tuyến, Mở lại Bàn giao GV, Bàn giao môn theo khoá.
// Tự tìm việc từng nhóm trong `/my-work?nguoi=tat-ca` của từng vai (Head · QT · GVCN · TVV), mở `/cong-viec?viec=<khoá>`, kiểm khối + Bình luận + không lỗi trang; ảnh CẢ MÀN 1440 / 1280 / 375.
// Chạy trên BẢN CHÉP DB đã migrate (không ghi DB nguồn): npm run build:server, rồi  PW=<playwright/index.mjs> node scripts/bam-thu-n251c.mjs <db nguồn .sqlite> <thư mục ra>
// Ảnh .png ở thư mục ra — KHÔNG commit. Id vai theo bản chép thật 11/12 (`pisa-mig/mig.sqlite`) — DB khác thì đổi VAI / BG_GV.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [nguon, raArg] = process.argv.slice(2);
if (!nguon || !raArg) { console.error('Dùng: node scripts/bam-thu-n251c.mjs <db nguồn .sqlite> <thư mục ra>'); process.exit(2); }
const ra = path.resolve(raArg);
const goc = fileURLToPath(new URL('../', import.meta.url));
const PORT = process.env.PORT ?? '4353', WEB_PORT = process.env.WEB_PORT ?? '5353';
const BASE = `http://localhost:${WEB_PORT}`;
fs.mkdirSync(ra, { recursive: true });
const dbChep = path.join(ra, 'bam-thu.sqlite');
fs.copyFileSync(path.resolve(nguon), dbChep);
const env = { ...process.env, PISA_DB: dbChep, PORT, WEB_PORT, VAO_NHANH: '1' };
for (const k of Object.keys(env)) if (k.startsWith('TURSO') || k.startsWith('LIBSQL')) delete env[k];

const con = [];
const chay = (args) => con.push(spawn(process.execPath, args, { cwd: goc, env, stdio: ['ignore', fs.openSync(path.join(ra, `may-chu-${con.length}.log`), 'w'), 'inherit'] }));
let trinh;
const tat = async () => { await trinh?.close().catch(() => {}); for (const c of con) c.kill(); };
const canhGac = setTimeout(async () => { console.error('QUÁ 9 PHÚT — dừng'); await tat(); process.exit(1); }, 9 * 60_000);

/* Bản chép 11/12: Head 35 · QT 85 · GVCN 30 (chủ nhiệm nhiều lớp nhất, người làm Bàn giao GV 8 đã xác nhận) · TVV 73. */
const VAI = [['Head', 35], ['QT', 85], ['GVCN', 30], ['TVV', 73]];
const BG_GV = 8, NGUOI_BG = 30;
/* Nhóm cần thử: [nhãn, lọc dòng, cần Bình luận]. Dòng lớp Phối hợp: khoá không phải việc lẻ / việc chính. */
const NHOM = [
  ['Xét kỳ vọng', (w) => w.group === 'ky_vong_dau_ra', true],
  ['Khai bậc', (w) => w.group === 'khai_bac', true],
  ['Nhập dự kiến thi', (w) => w.group === 'missing_data' && w.kind === 'thi' && w.key.startsWith('moc:'), true],
  ['Case chưa có người', (w) => w.group === 'no_owner', true],
  ['Theo dõi BC đợt', (w) => w.group === 'bc_ph_dot', false],
  ['Xử lý vi phạm nhiều HV', (w) => w.group === 'yt_xu_ly' && (w.con?.length ?? 0) > 1, false],
  ['Dòng lớp Phối hợp SOS', (w) => w.group === 'phoi_hop_sos' && !/^(sos_cha|phoi_hop_viec|phoi-hop-giao-xong):/.test(w.key), false],
  ['Meeting CX lớp', (w) => w.group === 'phoi_hop_tvv' && (w.con?.length ?? 0) > 0, false],
  ['Báo PH TVV Meeting', (w) => w.group === 'phoi_hop_tvv' && w.viecId && !(w.con?.length), true, 'Tuyến'],
  ['Meeting', (w) => w.group === 'meeting_xep_lich' || w.group === 'meeting_ket_qua', true, 'Tuyến'],
  ['Bàn giao môn', (w) => w.key.startsWith('ban_giao_mon:'), false],
];
const bang = [];
const ghi = (ten, ok, chiTiet) => { bang.push({ ten, ok }); console.log(`${ok ? 'ĐẠT' : 'HỎNG'} · ${ten}${chiTiet ? ` — ${chiTiet}` : ''}`); };
const tenTep = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();

try {
  chay(['dist-server/server/src/index.js']);
  chay(['node_modules/vite/bin/vite.js']);
  for (let i = 0; ; i += 1) {
    if (await fetch(`${BASE}/api/demo/session`).then((r) => r.ok, () => false)) break;
    if (i > 180) throw new Error('máy chủ không lên sau 90 s');
    await new Promise((r) => setTimeout(r, 500));
  }
  const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
  trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const phien = async (userId, rong, cao) => {
    const ctx = await trinh.newContext({ viewport: { width: rong, height: cao }, colorScheme: 'dark' });
    ctx.setDefaultTimeout(20_000);
    const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId } });
    if (!r.ok()) throw new Error(`đăng nhập ${userId}: ${r.status()} ${await r.text()}`);
    return ctx;
  };
  /** Mở một khoá ở ba cỡ; trả số liệu của 1440. */
  const moKhoa = async (ma, ai, khoa, kiem, them = '') => {
    let dau = null;
    for (const [rong, cao] of [[1440, 900], [1280, 800], [375, 812]]) {
      const ctx = await phien(ai, rong, cao);
      const p = await ctx.newPage();
      const loiTrang = [];
      p.on('pageerror', (e) => loiTrang.push(e.message));
      await p.goto(`${BASE}/cong-viec?viec=${encodeURIComponent(khoa)}${them}`, { timeout: 120_000 });
      await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
      await p.locator('.kgv-nhan').first().waitFor({ timeout: 10_000 }).catch(() => {});
      await p.waitForTimeout(600);
      const chu = await p.evaluate(() => document.body.innerText);
      const so = { khoi: await p.locator('.kgv-nhan').count(), bl: /Bình luận/.test(chu), tuyen: /\bTuyến\b/.test(chu), toast: (await p.locator('.vung-toast').allInnerTexts()).join(' ').trim(), loi: loiTrang[0] ?? '' };
      await p.screenshot({ path: path.join(ra, `${ma}-${rong}.png`), fullPage: true });
      const ok = kiem(so) && !so.loi;
      ghi(`${ma} (${rong})`, ok, ok ? '' : JSON.stringify(so));
      if (rong === 375) ghi(`${ma} (375 không cuộn ngang)`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      dau ??= { ctx: null, so };
      await ctx.close();
    }
    return dau.so;
  };

  /* 1) Từng vai × từng nhóm: việc đầu tiên trong danh sách "Tất cả". */
  const daThu = new Set();
  let khoaBgm = null;   // Bàn giao môn còn mở của người khác (Head) — mở lại ở mục 3 qua `/my-work/mo`
  for (const [vai, ai] of VAI) {
    const ctx = await phien(ai, 1440, 900);
    const r = await ctx.request.get(`${BASE}/api/my-work${vai === 'TVV' || vai === 'GVCN' ? '' : '?nguoi=tat-ca'}`, { timeout: 120_000 });
    const j = r.ok() ? await r.json() : {}; const ds = [...(j.dong ?? j.items ?? []), ...(j.cuaToi?.dong ?? [])];
    await ctx.close();
    console.log(`  ${vai} ${ai}: ${ds.length} việc`);
    if (vai === 'Head') khoaBgm = ds.find((w) => w.key.startsWith('ban_giao_mon:') && !w.mine)?.key ?? null;
    for (const [nhan, loc, canBl, canTuyen] of NHOM) {
      const w = ds.find(loc);
      if (!w || daThu.has(`${nhan}|${vai}`)) continue;
      daThu.add(`${nhan}|${vai}`);
      await moKhoa(`${tenTep(nhan)}-${vai.toLowerCase()}`, ai, w.key, (so) => so.khoi > 0 && (!canBl || so.bl) && (!canTuyen || so.tuyen) && !so.toast, w.mine ? '' : '&nguoi=tat-ca');   // việc người khác: mở từ "Tất cả" như người dùng
    }
  }
  const thieu = NHOM.filter(([nhan]) => ![...daThu].some((k) => k.startsWith(`${nhan}|`))).map(([n]) => n);
  if (thieu.length) console.log(`  Không có dòng trong bản chép: ${thieu.join(' · ')}`);

  /* 2) Bàn giao GV đã xác nhận: Mở lại → về đang làm, "Hoàn tác" → về đã xác nhận. */
  {
    const ctx = await phien(NGUOI_BG, 1440, 900);
    const p = await ctx.newPage();
    const loiTrang = [];
    p.on('pageerror', (e) => loiTrang.push(e.message));
    const tt = async () => (await (await ctx.request.get(`${BASE}/api/ban-giao-gv/${BG_GV}`)).json()).trangThai;
    const truoc = await tt();
    await p.goto(`${BASE}/cong-viec?viec=${encodeURIComponent(`ban_giao_gv:${BG_GV}`)}`, { timeout: 120_000 });
    await p.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(ra, 'ban-giao-gv-xong-1440.png'), fullPage: true });
    const nut = p.getByRole('button', { name: 'Mở lại', exact: true });
    const coNut = await nut.count() > 0;
    ghi('Bàn giao GV đã xác nhận có nút Mở lại', truoc === 'xong' && coNut, `trạng thái ${truoc} · nút ${coNut}`);
    if (coNut) {
      await nut.first().click();
      await p.waitForTimeout(1500);
      const sau = await tt();
      await p.screenshot({ path: path.join(ra, 'ban-giao-gv-mo-lai-1440.png'), fullPage: true });
      ghi('Mở lại → đang làm + toast Hoàn tác', sau === 'mo' && await p.locator('.vung-toast').getByText('Hoàn tác').count() > 0, `trạng thái ${sau}`);
      await p.locator('.vung-toast').getByRole('button', { name: 'Hoàn tác' }).first().click().catch(() => {});
      await p.waitForTimeout(1500);
      const hoan = await tt();
      ghi('Hoàn tác → đã xác nhận như cũ', hoan === 'xong', `trạng thái ${hoan}`);
    }
    ghi('Bàn giao GV không lỗi trang', loiTrang.length === 0, loiTrang[0]);
    await ctx.close();
  }

  /* 3) Bàn giao môn theo khoá khi không ở danh sách người xem (chuông / F5): mở được panel, không toast lỗi. */
  if (khoaBgm) await moKhoa('ban-giao-mon-theo-khoa-head', 35, khoaBgm, (so) => so.khoi > 0 && !/Không (mở|tìm)/.test(so.toast));   // không `nguoi=tat-ca` → qua `/my-work/mo`
  else ghi('Bàn giao môn theo khoá', false, 'không có Bàn giao môn của người khác trong bản chép');
} catch (e) {
  console.error(e);
  bang.push({ ten: 'lỗi chạy', ok: false });
} finally {
  clearTimeout(canhGac);
  await tat();
}
const hong = bang.filter((b) => !b.ok);
console.log(`\n${bang.length - hong.length}/${bang.length} đạt`);
process.exit(hong.length ? 1 : 0);
