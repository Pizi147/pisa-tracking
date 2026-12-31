/**
 * `npm run check` (Đợt 29): dựng máy chủ, rồi hai nhánh cùng lúc —
 *   ① phép kiểm máy chủ (`chayNhom`), xong tới sqld;   ② `tsc` web, cùng lúc với chín `kiem-*` chạy nối nhau.
 * Bước đỏ không chặn bước khác (thấy hết lỗi một lượt); cuối log có bảng giờ, một bước đỏ thì cả lượt đỏ.
 * `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3`: nửa check cho một máy. Nửa có nhóm cuối chạy thêm sqld và nhánh ②.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const TSC = createRequire(import.meta.url).resolve('typescript/bin/tsc');
const KIEM = ['esbuild', 'hook', 'band', 'ten-hv', 'chu-em', 'trao-doi-ph', 'css', 'hop-neo', 'khuon-panel', 'quy-uoc --chat --phan 78a,78b'];   // N589: xong 78c, 78d thì bỏ `--phan`
const RAM_DU_GB = 3;
const t0 = Date.now();
const ket = [];

/** Chạy một bước; log gom lại, in liền một khối khi bước xong. Mã ≠ 0, bị giết, hay không bật được đều là đỏ. */
function buoc(ten, ...lenh) {
  const dau = Date.now();
  return new Promise((xong) => {
    const c = spawn(process.execPath, lenh);
    const ra = [];
    c.stdout.on('data', (d) => ra.push(d));
    c.stderr.on('data', (d) => ra.push(d));
    const het = (ma, vi) => {
      if (ket.some((k) => k.ten === ten)) return;
      const k = { ten, giay: Math.round((Date.now() - dau) / 1000), dat: ma === 0 };
      ket.push(k);
      process.stdout.write(`\n##### ${ten} · ${k.giay} s · ${k.dat ? 'đạt' : `ĐỎ (${vi ?? `mã ${ma}`})`}\n${Buffer.concat(ra)}`);
      xong(k.dat);
    };
    c.on('error', (e) => het(null, e.message));
    c.on('close', (ma, tinHieu) => het(ma, tinHieu ?? undefined));
  });
}

function ketThuc() {
  const rong = Math.max(...ket.map((k) => k.ten.length));
  console.log(`\n${'='.repeat(60)}\n${'bước'.padEnd(rong)} · giây · kết quả`);
  for (const k of ket) console.log(`${k.ten.padEnd(rong)} · ${String(k.giay).padStart(4)} · ${k.dat ? 'đạt' : 'ĐỎ'}`);
  console.log(`cả lượt ${Math.round((Date.now() - t0) / 1000)} s`);
  const loi = ket.filter((k) => !k.dat).map((k) => k.ten);
  console.log(loi.length ? `CHECK ĐỎ: ${loi.join(', ')}` : 'CHECK ĐẠT');
  process.exitCode = loi.length ? 1 : 0;   // không process.exit: log còn trong ống sẽ bị cắt trên Windows
}

if (await buoc('build:server', TSC, '-p', 'tsconfig.build.json')) {
  const { docChiNhom, SO_NHOM } = await import('../dist-server/server/src/tests/chayNhom.js');
  const coNhomCuoi = docChiNhom(process.env.PISA_CHI_NHOM, SO_NHOM).includes(SO_NHOM);   // giá trị sai thì ném, thoát mã ≠ 0

  const mayChu = async () => {
    await buoc('chayNhom', 'dist-server/server/src/tests/chayNhom.js');
    if (coNhomCuoi) await buoc('sqld', 'dist-server/server/src/tests/sqld.run.js');
  };
  /* `kiem-*` chỉ đọc mã nguồn (không đọc dist-server, không ghi tệp) nên chạy cùng ai cũng được; để nối nhau cho nhẹ máy, vẫn xong trước tsc. */
  const kiem = async () => { for (const [t, ...co] of KIEM.map((x) => x.split(' '))) await buoc(`kiem-${t}`, `scripts/kiem-${t}.mjs`, ...co); };
  const tscWeb = () => buoc('tsc web', TSC, '-p', 'tsconfig.web.json', '--noEmit');

  const ramGb = os.freemem() / 2 ** 30;
  if (!coNhomCuoi) await mayChu();
  else if (ramGb < RAM_DU_GB) {
    console.log(`\n(RAM trống ${ramGb.toFixed(1)} GB < ${RAM_DU_GB} GB: chạy lần lượt)`);
    await mayChu(); await tscWeb(); await kiem();
  } else await Promise.all([mayChu(), tscWeb(), kiem()]);
}
ketThuc();
