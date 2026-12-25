/**
 * `npm run check` / `npm test` (GON-MA-2, CN-2): chạy `run.js` bằng HÀNG ĐỢI — một tiến trình cho phần chuỗi, tệp độc lập chia gói nhỏ (`chiaGoi`), tối đa `PISA_LUONG`
 * tiến trình (mặc định 6 hoặc số nhân) — cùng lúc với `tocDo.run.js` (database riêng sẵn). In log từng tiến trình khi nó xong, rồi một dòng tổng. Mã thoát ≠ 0 khi một
 * tiến trình đỏ / chết, hoặc có tệp đăng ký mà chưa chạy.
 * `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3`: chia tệp thành 6 nhóm theo giờ, máy này chỉ chạy các nhóm đó (`tocDo` đi với nhóm cuối); dòng cuối log `NỬA …` để cộng hai nửa.
 * Giờ từng tệp: `thoi-gian.json` cạnh tệp này; `PISA_GHI_GIO=1` thì lượt đạt ghi lại giờ vừa đo.
 * Ghi `dist-server/data/lan-cuoi.json` (thời gian + số phép kiểm theo tệp; `PISA_DEM_DONG=1` thêm số dòng mỗi tệp thêm vào DB) để so lần sau.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chiaGoi, chiaThamLam } from './chiaNhom.ts';

const DIR = path.dirname(fileURLToPath(import.meta.url));

/** Tệp chạy theo thứ tự cũ trên DB chuỗi, trong tiến trình nhóm 1 (xem `run.ts`); mọi tệp khác là độc lập. */
export const GIU_CHUOI = new Set([
  'dbGoc',            // so DB chuỗi với bản gốc (DG-1)
  'prSeedUx',         // chỉ đọc bộ demo ngay sau seed — đứng đầu chuỗi
  'anToan', 'prToc',  // tiến trình con đọc tệp DB_PATH (không phải bản gốc)
  /* Phép so "đường mới = đường cũ" trên TOÀN DB: giữ ở chuỗi để còn soi dữ liệu các tệp chuỗi + phần viết thẳng (rủi ro #734). prEn thì
     KHÔNG: dữ liệu chuỗi chỉ thêm chữ thử do phép kiểm tự ghi ("thử sos", "Ghi nhận riêng để kiểm quyền…") → EN-TB / EN-VIEC đỏ oan;
     chữ giao diện thật đã có đủ trong seed (bản gốc). */
  'prS3CauCon',
  /* Đỏ trên DB gốc — dựa vào dữ liệu tệp khác để lại; CN-2 chưa sửa (tệp nhẹ, ghi trong PR): */
  'sosV3', 'prSos',   // Case seed chưa có Mô tả → không xác nhận được PA
  'prYt4', 'prUx1', 'keHoachTest', 'xoaDuLieu', 'prVaiB', 'prGop', 'prOv12c', 'prOv13a',
  'luatMayChu',       // keHoachTest dùng lượt nó tạo (cùng sosV3) — dò chia đôi CN-2
]);

/** Chờ log ra hết rồi mới thoát: đầu ra là ống thì `process.exit` ngay sau `console.log` làm cụt phần cuối (cả dòng `@@KQ` của gói). */
export const xaLog = async (): Promise<void> => { for (const o of [process.stdout, process.stderr]) await new Promise<void>((r) => { o.write('', () => r()); }); };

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
/** Số tiến trình chạy cùng lúc. RAM trống, trừ phần các tiến trình mới mở (< 45 giây) còn sắp chiếm, dưới `RAM_GB` thì chưa mở thêm. */
const LUONG = Math.max(2, Number(process.env.PISA_LUONG) || Math.min(6, os.availableParallelism()));
const RAM_GB = 2.2, RAM_MOI_GB = 0.4;
/** Vùng nhớ mới của V8 nhỏ lại: mỗi tiến trình bớt khoảng 150 MB, giờ chạy không tăng (đo 25/12). */
const CO_NODE = ['--max-semi-space-size=8'];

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

  /*
   * HÀNG ĐỢI (25/12). libsql rò bộ nhớ theo số câu đã chạy, nên tiến trình sống lâu phình tới 1–2,4 GB và máy 16 GB chỉ chạy được 3. Tệp độc lập chia thành gói nhỏ
   * (`GOI_MS`, `GOI_TEP`), mỗi gói một tiến trình ngắn chép bộ demo dựng sẵn; tối đa `LUONG` tiến trình, RAM trống dưới `RAM_GB` thì chưa mở thêm. Tệp chuỗi chạy riêng một tiến trình.
   */
  type Ket = { ten: string; ma: number; ra: string; giay: number; ms: number };
  function chay(ten: string, tep: string, env: Record<string, string>): Promise<Ket> {
    const dau = Date.now();
    const c = spawn(process.execPath, [...CO_NODE, path.join(DIR, tep)], { env: { ...process.env, ...ENV_TMP, ...env } });
    try { os.setPriority(c.pid!, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* tiến trình đã thoát */ }   // chủ máy vẫn làm việc được trong lúc check
    const ds: Buffer[] = [];
    c.stdout.on('data', (d) => ds.push(d));
    c.stderr.on('data', (d) => ds.push(d));
    return new Promise((r) => {
      const xong = (ma: number, them = '') => r({ ten, ma, ra: Buffer.concat(ds).toString('utf8') + them, giay: Math.round((Date.now() - t0) / 1000), ms: Date.now() - dau });
      c.on('error', (e) => xong(1, `\n${e.message}`));
      c.on('close', (ma, tinHieu) => xong(ma ?? (tinHieu ? 1 : 0)));
    });
  }

  const gio = docGio();
  const dangKy = dsDangKy();
  const leTep = dangKy.filter((t) => !GIU_CHUOI.has(t));
  const chia = chiaThamLam(Object.fromEntries(leTep.map((t) => [t, gio.tep[t] ?? GIO_MAC_DINH])), gio.chuoi, N);
  const goi = chiaGoi(leTep.filter((t) => CHI.includes(chia.get(t)!)), (t) => gio.tep[t]);

  let dat = 0;
  const loi: string[] = [];
  const thoiGian: Record<string, number> = {};
  const soPhep: Record<string, number> = {};
  const dongThem: Record<string, number> = {};
  let chuoi: number | undefined;
  let rssCao = 0, ramThap = Infinity;
  const nhan = (k: Ket): void => {
    const dongKq = k.ra.split('\n').find((d) => d.startsWith('@@KQ '));
    process.stdout.write(k.ra.split('\n').filter((d) => !/^@@(KQ|DL) /.test(d)).join('\n'));
    console.log(`\n--- ${k.ten}: xong sau ${k.giay} s, chạy ${Math.round(k.ms / 1000)} s, mã ${k.ma}`);
    if (k.ten === 'tốc độ') { if (k.ma !== 0) loi.push(`tocDo.run.js đỏ (mã ${k.ma})`); return; }
    if (!dongKq) { loi.push(`${k.ten} chết giữa chừng (mã ${k.ma}) — xem log ngay trên`); return; }
    const kq = JSON.parse(dongKq.slice(5));
    if (k.ma !== 0 && !kq.loi.length) loi.push(`${k.ten} thoát mã ${k.ma} dù không báo phép đỏ`);
    dat += kq.dat;
    loi.push(...kq.loi);
    Object.assign(thoiGian, kq.thoiGian);
    Object.assign(dongThem, kq.dongThem);
    if (k.ten === 'chuỗi') chuoi = k.ms;
    for (const [t, n] of Object.entries(kq.soPhep as Record<string, number>)) soPhep[t] = (soPhep[t] ?? 0) + n;
    rssCao = Math.max(rssCao, kq.maxRssMb);
  };
  /** Tiến trình chết không để lại kết quả (libsql thỉnh thoảng sập, sổ tay D12): chạy lại gói đó MỘT lần, có ghi ra log. */
  const chayGoi = async (ten: string, env: Record<string, string>): Promise<void> => {
    let k = await chay(ten, 'run.js', env);
    if (!k.ra.includes('\n@@KQ ')) {
      console.log(`\n${k.ra.slice(-3000)}\n(cảnh báo: ${ten} chết giữa chừng, mã ${k.ma} — chạy lại một lần)`);
      k = await chay(ten, 'run.js', env);
    }
    nhan(k);
  };

  const ngu = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
  const goc = path.join(GOC, 'goc-san.sqlite');
  const dangChay = new Set<Promise<void>>();
  const them = (p: Promise<void>): Promise<void> => { const q = p.finally(() => dangChay.delete(q)); dangChay.add(q); return q; };
  /* Tiến trình đầu dựng bộ demo và để lại bản chung: phần chuỗi, hoặc gói đầu khi máy này không giữ nhóm 1. Số nhóm 99 chỉ để tên thư mục DB không trùng (`data/nhom-k`). */
  const dau = CHI.includes(1) ? chayGoi('chuỗi', { PISA_NHOM: '1/99', PISA_CHI_TEP: [...GIU_CHUOI].join(','), PISA_GHI_GOC: goc })
    : chayGoi('gói 1', { PISA_NHOM: '2/99', PISA_CHI_TEP: goi.shift()!.join(','), PISA_GHI_GOC: goc });
  let dauXong = false;
  void them(dau).then(() => { dauXong = true; });
  if (CHI.includes(N)) void them(chay('tốc độ', 'tocDo.run.js', {}).then(nhan));
  while (!fs.existsSync(goc) && !dauXong) await ngu(100);
  if (!fs.existsSync(goc)) loi.push('không dựng được bộ demo chung — các gói không chạy');
  else {
    const choTrong = Array.from({ length: LUONG }, (_, i) => i + 3);   // số thư mục DB đang rảnh
    let so = CHI.includes(1) ? 0 : 1;
    const mo: number[] = [];
    while (goi.length) {
      const ram = os.freemem() / 2 ** 30;
      ramThap = Math.min(ramThap, ram);
      const moiMo = mo.filter((t) => Date.now() - t < 45_000).length;
      if (dangChay.size < LUONG && (dangChay.size < 2 || ram - moiMo * RAM_MOI_GB > RAM_GB)) {
        mo.push(Date.now());
        const k = choTrong.pop()!;
        void them(chayGoi(`gói ${++so}`, { PISA_NHOM: `${k}/99`, PISA_CHI_TEP: goi.shift()!.join(','), PISA_GOC_SAN: goc }).then(() => { choTrong.push(k); }));
        await ngu(700);   // để tiến trình vừa mở chiếm RAM rồi mới xét mở tiếp
      } else await Promise.race([...dangChay, ngu(500)]);
    }
  }
  await Promise.all(dangChay);
  const thieu = [...(CHI.includes(1) ? GIU_CHUOI : []), ...leTep.filter((t) => CHI.includes(chia.get(t)!))].filter((t) => !(t in thoiGian));
  if (thieu.length) loi.push(`${thieu.length} tệp chưa chạy: ${thieu.slice(0, 10).join(', ')}`);
  const tomTat = [`${LUONG} luồng`, `RSS cao nhất ${rssCao} MB`, `RAM trống thấp nhất ${ramThap.toFixed(1)} GB`];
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
  await xaLog();
  process.exit(loi.length === 0 ? 0 : 1);
}
