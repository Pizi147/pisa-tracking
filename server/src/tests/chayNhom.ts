/**
 * `npm run check` / `npm test` (GON-MA-2, CN-2): chạy `run.js` chia PISA_SO_NHOM nhóm song song (tệp độc lập chia tham lam theo thời gian —
 * `chiaThamLam` trong dbGoc.ts; nhóm 1 còn phần chuỗi; `=1` một tiến trình), cùng lúc với `tocDo.run.js` (database riêng sẵn). In log từng tiến trình theo thứ tự, rồi một
 * dòng tổng như `run.js` cũ. Mã thoát ≠ 0 khi một tiến trình đỏ / chết.
 * `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3`: máy này chỉ chạy các nhóm đó (`tocDo` đi với nhóm cuối); dòng cuối log `NỬA …` để cộng hai nửa.
 * Giờ từng tệp để chia nhóm: `thoi-gian.json` cạnh tệp này; `PISA_GHI_GIO=1` thì lượt đạt ghi lại giờ vừa đo.
 * Ghi `dist-server/data/lan-cuoi.json` (thời gian + số phép kiểm theo tệp; `PISA_DEM_DONG=1` thêm số dòng mỗi tệp thêm vào DB) để so lần sau.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

/** Bảng giờ để chia nhóm: `chuoi` = phần chuỗi của nhóm 1 (seed + phần viết thẳng của run.ts + tệp `GIU_CHUOI`), `tep` = từng tệp độc lập (ms). */
export type Gio = { chuoi: number; tep: Record<string, number> };
/** Tệp chưa có giờ tính 1 giây. */
export const GIO_MAC_DINH = 1000;
/** `thoi-gian.json` nằm ở thư mục NGUỒN (chạy từ `dist-server` thì gốc repo cách bốn cấp). */
export const TEP_GIO = [path.resolve(DIR, '../../../../server/src/tests/thoi-gian.json'), path.join(DIR, 'thoi-gian.json')]
  .find((p) => fs.existsSync(path.dirname(p)))!;

/** Thiếu / hỏng thì cảnh báo và mọi tệp tính `GIO_MAC_DINH` — chỉ lệch cách chia, không dừng check. */
export function docGio(tep = TEP_GIO): Gio {
  try {
    const g = JSON.parse(fs.readFileSync(tep, 'utf8'));
    const la = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
    if (!la(g?.chuoi) || !g.tep || typeof g.tep !== 'object' || !Object.values(g.tep).every(la)) throw new Error('sai dạng');
    return g;
  } catch (e) {
    console.warn(`(cảnh báo: không đọc được bảng giờ ${tep}: ${(e as Error).message} — mọi tệp tính ${GIO_MAC_DINH} ms)`);
    return { chuoi: GIO_MAC_DINH, tep: {} };
  }
}

/** Gộp giờ vừa đo vào bảng cũ: tệp không chạy lần này giữ giờ cũ, tên không còn đăng ký thì bỏ; xếp theo tên, làm tròn 100 ms. */
export function gopGio(cu: Gio, moi: { chuoi?: number; tep: Record<string, number> }, dangKy: string[]): Gio {
  const tron = (ms: number) => Math.max(100, Math.round(ms / 100) * 100);
  const het = { ...cu.tep, ...moi.tep };
  return { chuoi: tron(moi.chuoi ?? cu.chuoi), tep: Object.fromEntries([...new Set(dangKy)].filter((t) => t in het).sort().map((t) => [t, tron(het[t])])) };
}

/** Tên mọi tệp đăng ký `bocTep` trong run.ts (đọc mã), mỗi tên một lần. */
export function dsDangKy(): string[] {
  const p = ['run.js', 'run.ts'].map((t) => path.join(DIR, t)).find((x) => fs.existsSync(x))!;
  return [...new Set([...fs.readFileSync(p, 'utf8').matchAll(/bocTep\('(\w+)'/g)].map((m) => m[1]))];
}

export const SO_NHOM = Math.max(1, Number(process.env.PISA_SO_NHOM) || 3);

/** `PISA_CHI_NHOM=1,2,3` → các nhóm máy này chạy (không đặt = mọi nhóm). Rỗng, trùng, ngoài 1…n thì ném: thà dừng còn hơn lặng lẽ thiếu nhóm. */
export function docChiNhom(s: string | undefined, n: number): number[] {
  if (s === undefined) return Array.from({ length: n }, (_, i) => i + 1);
  const ds = s.split(',').map((x) => x.trim());
  const so = ds.map(Number);
  if (!ds.every((x) => /^\d+$/.test(x)) || so.some((k) => k < 1 || k > n) || new Set(so).size !== so.length) {
    throw new Error(`PISA_CHI_NHOM="${s}" sai: cần các số khác nhau từ 1 đến ${n}, cách nhau dấu phẩy`);
  }
  return so.sort((a, b) => a - b);
}

/** Sha ngắn của mã đang kiểm; cây còn sửa chưa commit thì ghi rõ (hai nửa chỉ cộng được khi cùng commit). */
function commitDangKiem(): string {
  const git = (...a: string[]) => spawnSync('git', a, { cwd: DIR, encoding: 'utf8' });
  const sha = git('rev-parse', '--short', 'HEAD').stdout?.trim() || '?';
  return sha + (git('status', '--porcelain', '--untracked-files=no').stdout?.trim() ? ' + sửa chưa commit' : '');
}

/* Chỉ chạy khi gọi thẳng `node …/chayNhom.js`; run.ts và phép kiểm nạp tệp này để lấy các hàm trên. */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await chayCheck();

async function chayCheck() {
  const N = SO_NHOM;
  const CHI = docChiNhom(process.env.PISA_CHI_NHOM, N);   // sai thì ném ngay, chưa chạy gì
  const t0 = Date.now();

  /*
   * DỌN-TEMP: mọi thư mục / tệp tạm của các tiến trình con (`mkdtempSync(os.tmpdir()…)` trong tests/) vào MỘT gốc của lần chạy này —
   * TEMP/TMP/TMPDIR của con trỏ vào gốc — rồi xoá cả gốc khi mọi con đã thoát (kết nối libsql đã đóng, Windows xoá được).
   * Đầu lần chạy: xoá gốc `pisa-check-*` và thư mục tiền tố cũ (`z2-`, `deploy-`, `pj-legacy-`, `prso-` — trước DỌN-TEMP) quá 2 giờ
   * (lần trước bị giết giữa chừng; < 2 giờ có thể của lần check khác đang chạy). Xoá lỗi chỉ cảnh báo.
   */
  const TMP = os.tmpdir();
  const RAC = /^(pisa-check-\d+|z2-.+|deploy-[A-Za-z0-9]{6}|pj-legacy-[A-Za-z0-9]{6}|prso-[A-Za-z0-9]{6})$/;
  let soRac = 0;
  for (const ten of fs.readdirSync(TMP)) {
    if (!RAC.test(ten)) continue;
    const p = path.join(TMP, ten);
    try {
      const tt = fs.statSync(p);
      if (tt.isDirectory() && t0 - tt.mtimeMs > 2 * 3600_000) { fs.rmSync(p, { recursive: true, force: true }); soRac++; }
    } catch { /* tiến trình khác đang giữ / đã xoá */ }
  }
  if (soRac) console.log(`(dọn ${soRac} thư mục tạm cũ của lần check trước)`);
  const GOC = path.join(TMP, `pisa-check-${process.pid}`);
  fs.mkdirSync(GOC, { recursive: true });
  const ENV_TMP = { TEMP: GOC, TMP: GOC, TMPDIR: GOC };

  type Ket = { ten: string; ma: number; ra: string; giay: number; ms: number };
  function chay(ten: string, tep: string, env: Record<string, string>): Promise<Ket> {
    const c = spawn(process.execPath, [path.join(DIR, tep)], { env: { ...process.env, ...ENV_TMP, ...env } });
    let ra = '';
    c.stdout.on('data', (d) => { ra += d; });
    c.stderr.on('data', (d) => { ra += d; });
    return new Promise((r) => c.on('close', (ma, tinHieu) => r({ ten, ma: ma ?? (tinHieu ? 1 : 0), ra, giay: Math.round((Date.now() - t0) / 1000), ms: Date.now() - t0 })));
  }

  const viec = CHI.map((k) => chay(`nhóm ${k}/${N}`, 'run.js', { PISA_NHOM: `${k}/${N}` }));
  if (CHI.includes(N)) viec.push(chay('tốc độ', 'tocDo.run.js', {}));

  let dat = 0;
  const loi: string[] = [];
  const thoiGian: Record<string, number> = {};
  const soPhep: Record<string, number> = {};
  const dongThem: Record<string, number> = {};
  let chuoi: number | undefined;
  const tomTat: string[] = [];
  for (const v of viec) {
    const k = await v;
    const dongKq = k.ra.split('\n').find((d) => d.startsWith('@@KQ '));
    const dongDl = k.ra.split('\n').find((d) => d.startsWith('@@DL '));
    process.stdout.write(k.ra.split('\n').filter((d) => !/^@@(KQ|DL) /.test(d)).join('\n'));
    console.log(`\n--- ${k.ten}: xong sau ${k.giay} s, mã ${k.ma}`);
    if (k.ten === 'tốc độ') { if (k.ma !== 0) loi.push(`tocDo.run.js đỏ (mã ${k.ma})`); continue; }
    if (!dongKq) { loi.push(`${k.ten} chết giữa chừng (mã ${k.ma}) — xem log ngay trên`); continue; }
    const kq = JSON.parse(dongKq.slice(5));
    dat += kq.dat;
    loi.push(...kq.loi);
    Object.assign(thoiGian, kq.thoiGian);
    Object.assign(dongThem, kq.dongThem);
    if (k.ten.startsWith('nhóm 1/') && dongDl) chuoi = k.ms - (JSON.parse(dongDl.slice(5)) as string[]).reduce((s, t) => s + (kq.thoiGian[t] ?? 0), 0);
    for (const [t, n] of Object.entries(kq.soPhep as Record<string, number>)) soPhep[t] = (soPhep[t] ?? 0) + n;
    tomTat.push(`${k.ten} ${k.giay} s · ${kq.maxRssMb} MB · doc lap: ${kq.docLap} tệp`);
  }
  try { fs.rmSync(GOC, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { console.warn(`(cảnh báo: chưa xoá được ${GOC}: ${(e as Error).message})`); }
  fs.writeFileSync(path.resolve(DIR, '../../../data/lan-cuoi.json'), JSON.stringify({ thoiGian, soPhep, dongThem }));

  /* Chỉ ghi khi được bảo và lượt này đạt — check thường không làm bẩn cây làm việc. */
  if (process.env.PISA_GHI_GIO === '1' && loi.length === 0) {
    fs.writeFileSync(TEP_GIO, JSON.stringify(gopGio(docGio(), { chuoi, tep: thoiGian }, dsDangKy()), null, 2) + '\n');
    console.log(`(đã ghi bảng giờ ${TEP_GIO})`);
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(loi.length === 0
    ? `TẤT CẢ ${dat} KIỂM TRA ĐỀU ĐẠT`
    : `${dat} đạt, ${loi.length} KHÔNG ĐẠT:\n` + loi.map((f) => '  - ' + f).join('\n'));
  console.log(`${tomTat.join(' | ')} | tổng ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('='.repeat(60));
  /* Đếm tệp THẬT SỰ đã chạy (`thoiGian`), so với danh sách đăng ký: hai nửa cùng commit cộng lại đủ tổng mới là một lượt đủ. */
  console.log(`NỬA ${CHI.join(',')}/${N} · ${Object.keys(thoiGian).length} tệp trên ${dsDangKy().length} · ${dat} phép · commit ${commitDangKiem()}`);
  /* Đầu ra là ống: đợi chữ đi hết rồi mới thoát, không thì log mất dòng cuối trên Linux. */
  process.stdout.write('', () => process.exit(loi.length === 0 ? 0 : 1));
}
