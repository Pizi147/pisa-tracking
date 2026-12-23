/**
 * `npm run sua-lich-mt -- <MÃ> <DSHS.xlsx> <pisa_students.csv> --trang "THÁNG 122026" --ra <thư mục>` — xem trước: bảng Excel + `duyet.json`;
 * thêm `--lam <duyet.json>` để ghi các HV đã duyệt vào bản chép `PISA_DB`. KHÔNG BAO GIỜ chạy trên database từ xa.
 * Hướng dẫn: TRIEN_KHAI.md mục "Sửa lịch MT theo DSHS". Luật ở `suaLichMt.ts`. Màn hình chỉ in số dòng DSHS; tên HV chỉ có trong tệp Excel.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import * as XLSX from 'xlsx';
import type { DongDshs } from './suaLichMtDoc.ts';
import type { HoSoHv, KeHoachSua, LuotWeb } from './suaLichMt.ts';

/* Kiểm TRƯỚC khi nạp db.ts (db.ts đọc cấu hình kết nối ngay lúc nạp, và tự tạo tệp chưa có) — mã dự án bên dưới nạp động. */
const dung = (chu: string): never => { console.error(`[sua-lich-mt] ${chu} Chưa làm gì cả.`); process.exit(1); };
const CACH_GO = 'Cách gõ: npm run sua-lich-mt -- <MÃ> <DSHS.xlsx> <pisa_students.csv> --trang "<tên trang>" --ra <thư mục>   (xem trước)   ·   thêm --lam <duyet.json>   (ghi).';
const docThamSo = () => {
  try { return parseArgs({ allowPositionals: true, options: { trang: { type: 'string' }, ra: { type: 'string' }, lam: { type: 'string' } } }); } catch { return dung(CACH_GO); }
};
const { values: { trang, ra, lam }, positionals } = docThamSo();
if (positionals.length !== 3 || !trang || !ra || lam === '') dung(CACH_GO);
const [ma, tepDshs, tepThi] = positionals, thuMuc = ra!;
if (process.env.TURSO_DATABASE_URL?.trim()) dung('TỪ CHỐI: đang có biến TURSO_DATABASE_URL — lệnh chỉ chạy trên bản chép cục bộ. Bỏ biến đó rồi chạy lại.');
const tep = process.env.PISA_DB?.trim() ?? '';
if (!tep) dung('Thiếu biến PISA_DB (đường dẫn bản chép .sqlite).');
for (const t of [tep, tepDshs, tepThi, ...(lam ? [lam] : [])]) if (!fs.statSync(t, { throwIfNoEntry: false })?.isFile()) dung(`Không có tệp ${t}.`);
if (!fs.statSync(thuMuc, { throwIfNoEntry: false })?.isDirectory()) dung(`Không có thư mục ${thuMuc}.`);
for (let d = fs.realpathSync(thuMuc); ; d = path.dirname(d)) {
  if (fs.existsSync(path.join(d, '.git'))) dung(`TỪ CHỐI: ${thuMuc} nằm trong repo — bảng Excel có tên HV, chọn thư mục khác.`);
  if (d === path.dirname(d)) break;
}
/** Bản duyệt lập từ đâu: `--lam` phải chạy đúng những thứ này. */
type Nguon = { ma: string; trang: string; dshs: string; thi: string };
const docDuyet = (t: string): KeHoachSua & { nguon: Nguon } => {
  let k: any;
  try { k = JSON.parse(fs.readFileSync(t, 'utf8')); } catch { /* báo ở dưới */ }
  const du = typeof k?.homNay === 'string' && Array.isArray(k.hv) && k.hv.every((h: any) => Number.isInteger(h?.dong) && Number.isInteger(h.studentId) && typeof h.dau === 'string');
  if (!du) dung(`Tệp duyệt ${t} hỏng hoặc không phải duyet.json của lệnh này.`);
  if (!['ma', 'trang', 'dshs', 'thi'].every((x) => typeof k.nguon?.[x] === 'string')) dung(`Tệp duyệt ${t} là của bản lệnh cũ, không ghi lập từ trang và tệp nào. Chạy xem trước lại rồi duyệt lại.`);
  return k;
};
const duyet = lam ? docDuyet(lam) : null;

const { DB_PATH, closeDb, db } = await import('../db.ts');
const { docDshs, docLuotThi } = await import('./suaLichMtDoc.ts');
const { docHoSo, ghepHv, ghiSuaLichMt, nguoiXep, tinhSuaLichMt, tuanThi } = await import('./suaLichMt.ts');
const { weekInfo } = await import('../platform/week.ts');
const { dungXlsxSheet } = await import('../../../shared/xlsxSheet.ts');
const in_ = (s: string) => console.log(`[sua-lich-mt] ${s}`);
const tuan = (t: string | null | undefined) => (t ? weekInfo(t).code : '');
const TEN_KN: Record<string, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };

/** Mười trang cho chủ SP xem trước khi duyệt; cột đầu luôn là dòng DSHS, tên, lớp như DSHS ghi. */
function bang(kh: KeHoachSua, dshs: DongDshs[]) {
  const conn = db();
  const hoSo = docHoSo((conn.prepare('SELECT id FROM branches WHERE code = ?').get(ma.toUpperCase()) as any).id);
  const dongCua = new Map(dshs.map((d) => [d.dong, d]));
  const luotCua = new Map<number, LuotWeb>(hoSo.flatMap((h) => h.luot.map((a): [number, LuotWeb] => [a.id, a])));
  const dau = (dong: number) => { const d = dongCua.get(dong)!; return [dong, d.ten.replace(/\s+/g, ' '), d.lop]; };
  /** Người xếp MT dời tay lần cuối. */
  const xep = new Map<number, [string, string]>();
  for (const h of conn.prepare(`SELECT h.attempt_id a, h.action AS action, h.field kyNang, h.new_value moi, h.reason lyDo, h.actor_user_id nguoi, u.full_name ten, substr(h.created_at, 1, 10) ngay
      FROM attempt_schedule_history h JOIN users u ON u.id = h.actor_user_id JOIN assessment_attempts t ON t.id = h.attempt_id WHERE t.kind = 'mock' ORDER BY h.id`).all() as any[]) {
    if (luotCua.has(h.a) && nguoiXep(h)) xep.set(h.a, [h.ten, h.ngay.split('-').reverse().join('/')]);
  }
  const mt = (a: LuotWeb) => `MT${a.so}`;
  const coDiem = (a: LuotWeb) => (Object.values(a.kn).some((k) => k.band !== null) ? 'có' : 'chưa');
  const dien = kh.hv.flatMap((h) => {
    const theoMt = new Map<number, typeof h.dien>();
    for (const x of h.dien) theoMt.set(x.so, [...(theoMt.get(x.so) ?? []), x]);
    return [...theoMt].map(([so, ds]) => [...dau(h.dong), `MT${so}`, tuan(ds[0].tuan), ...['listening', 'reading'].map((k) => ds.find((x) => x.kyNang === k)?.band ?? ''),
      ds.filter((x) => x.tuCu).map((x) => `${TEN_KN[x.kyNang]}: ${tuan(x.tuCu)} → ${tuan(kh.homNay)}`).join(' · ')]);
  });
  const trangXuat: [string, string[], (string | number)[][]][] = [
    ['Đổi lịch', ['MT', 'Tuần gốc: web', 'Tuần gốc: sửa thành', 'Tuần thi: web', 'Tuần thi: sửa thành', 'Vì sao', 'Chỉ thi'],
      kh.hv.flatMap((h) => h.doi.map((x) => [...dau(h.dong), x.soCu === x.soMoi ? `MT${x.soCu}` : `MT${x.soCu} → MT${x.soMoi}`, tuan(x.gocCu), tuan(x.gocMoi), tuan(x.thiCu), tuan(x.thiMoi), x.viSao, (x.kyNang ?? []).map((k) => TEN_KN[k]).join(', ')]))],
    ['Để yên (dời tay)', ['MT', 'Tuần gốc web (giữ)', 'DSHS ghi', 'Tuần thi web (giữ)', 'Đã có điểm', 'Ai xếp', 'Ngày xếp'],
      kh.deYen.filter((x) => x.goc !== x.dshs).map((x) => { const a = luotCua.get(x.attemptId)!; return [...dau(x.dong), mt(a), tuan(x.goc), tuan(x.dshs) || 'không ghi', tuan(tuanThi(a)), coDiem(a), ...(xep.get(a.id) ?? ['', ''])]; })],
    ['Thêm MT', ['MT', 'Tuần gốc', 'Tuần thi', 'Chỉ thi', 'Ghi chú'],
      kh.hv.flatMap((h) => h.them.map((x) => [...dau(h.dong), `MT${x.so}`, tuan(x.goc), tuan(x.thi), (x.kyNang ?? []).map((k) => TEN_KN[k]).join(', '), x.goc === x.thi ? '' : 'có lượt thi thật']))],
    ['Huỷ MT', ['MT', 'Tuần trên web', 'Vì sao'], kh.hv.flatMap((h) => h.huy.map((x) => { const a = luotCua.get(x.attemptId)!; return [...dau(h.dong), mt(a), tuan(tuanThi(a) ?? a.goc), x.viSao]; }))],
    ['Tuần bắt đầu', ['Web đang ghi', 'Sửa thành'], kh.hv.flatMap((h) => (h.batDau ? [[...dau(h.dong), tuan(h.batDau.cu), tuan(h.batDau.moi)]] : []))],
    ['Cần bạn xem', ['Chỗ', 'Nội dung'], kh.canXem.map((x) => [...dau(x.dong), x.cho, x.noiDung])],
    ['DSHS chưa ghi lịch', ['Tuần bắt đầu web', 'MT web đang xếp (giữ nguyên)'], kh.chuaCoLich.map((dong) => {
      const h = ghepHv(dongCua.get(dong)!, hoSo, dshs) as HoSoHv;
      return [...dau(dong), tuan(h.batDau), h.luot.filter((a) => !a.huy).map((a) => `${mt(a)} ${tuan(tuanThi(a) ?? a.goc) || 'chưa có tuần'}`).join(', ')];
    })],
    ['Điền điểm L R', ['MT', 'Tuần thi thật', 'Listening', 'Reading', 'Chuyển tuần thi'], dien],
    ['Không điền điểm', ['MT', 'Kỹ năng', 'Điểm', 'Vì sao'], kh.khongDien.map((x) => [...dau(x.dong), x.so === null ? 'không có' : `MT${x.so}`, TEN_KN[x.kyNang], x.band, x.viSao])],
    ['MT đã xoá trên web', ['MT', 'DSHS ghi', 'Tuần trước khi xoá'], kh.daXoa.map((x) => { const a = luotCua.get(x.attemptId)!; return [...dau(x.dong), mt(a), tuan(x.dshs) || 'không ghi', tuan(a.goc)]; })],
  ];
  return dungXlsxSheet(XLSX, trangXuat.map(([ten, cot, hang]) => ({ ten, aoa: [['Dòng DSHS', 'HV', 'Lớp', ...cot], ...hang] })));
}

try {
  in_(`Bản chép: ${DB_PATH}`);
  const bDshs = fs.readFileSync(tepDshs), bThi = fs.readFileSync(tepThi), bam = (b: Buffer) => createHash('sha256').update(b).digest('hex');
  const nguon: Nguon = { ma: ma.toUpperCase(), trang: trang!, dshs: bam(bDshs), thi: bam(bThi) };
  const dshs = docDshs(bDshs, trang!), thi = docLuotThi(bThi.toString('utf8'));
  const tinh = () => tinhSuaLichMt(ma.toUpperCase(), dshs, thi);
  const kh = tinh();
  if (duyet) {   // trước khi ghi: lệnh không hoàn tác cả loạt
    const cu = duyet.nguon, khac = [
      cu.ma !== nguon.ma && `chi nhánh (${cu.ma} → ${nguon.ma})`, cu.trang !== nguon.trang && `trang DSHS (${cu.trang} → ${nguon.trang})`,
      cu.dshs !== nguon.dshs && 'nội dung tệp DSHS', cu.thi !== nguon.thi && 'nội dung tệp lượt thi', duyet.homNay !== kh.homNay && `tuần chạy (${tuan(duyet.homNay)} → ${tuan(kh.homNay)})`].filter(Boolean);
    if (khac.length) throw new Error(`Khác lúc duyệt: ${khac.join(', ')}. Chạy xem trước lại rồi duyệt lại.`);
  }
  const dem = (f: (h: KeHoachSua['hv'][number]) => number) => kh.hv.reduce((n, h) => n + f(h), 0);
  in_(`Tuần này: ${tuan(kh.homNay)} · HV cần sửa: ${kh.hv.length}`);
  in_(`Đổi ${dem((h) => h.doi.length)} MT · thêm ${dem((h) => h.them.length)} · huỷ ${dem((h) => h.huy.length)} · đổi tuần bắt đầu ${dem((h) => (h.batDau ? 1 : 0))} HV · điền ${dem((h) => h.dien.length)} ô điểm`);
  in_(`Để yên (dời tay) ${kh.deYen.length} · đã xoá trên web ${kh.daXoa.length} · không điền ${kh.khongDien.length} ô · DSHS chưa ghi lịch ${kh.chuaCoLich.length} HV · cần xem ${kh.canXem.length} dòng`);
  if (!duyet) {
    /* Excel trước, duyệt sau: Excel đang mở (Windows khoá tệp) thì không để lại duyet.json mới cạnh bảng cũ. */
    fs.writeFileSync(path.join(thuMuc, 'sua-lich-mt.xlsx'), bang(kh, dshs));
    fs.writeFileSync(path.join(thuMuc, 'duyet.json'), JSON.stringify({ ...kh, nguon }));
    in_(`Mới xem trước, chưa ghi gì. Xem ${path.join(thuMuc, 'sua-lich-mt.xlsx')}; đúng rồi thì chạy lại với --lam ${path.join(thuMuc, 'duyet.json')}`);
  } else {
    const r = ghiSuaLichMt(tinh, duyet);
    for (const x of r.boQua) in_(`Bỏ qua dòng ${x.dong}: ${x.viSao}`);
    const noiDung = (h: KeHoachSua['hv'][number]) => JSON.stringify([h.doi, h.them, h.huy, h.dien, h.batDau]), cu = new Map(duyet.hv.map((h) => [h.studentId, h]));
    const khac = kh.hv.filter((h) => { const c = cu.get(h.studentId); return c?.dau === h.dau && noiDung(c) !== noiDung(h); });
    if (khac.length) in_(`Khác bản duyệt vì vừa có điểm trên web, đã ghi theo bản tính lại: dòng ${khac.map((h) => h.dong).join(', ')}`);
    in_(`Xong. Đã sửa ${r.daSua} HV, bỏ qua ${r.boQua.length}.`);
  }
} catch (e) {
  console.error(`[sua-lich-mt] DỪNG: ${(e as Error).message} Chưa làm gì cả.`);
  closeDb();
  process.exit(1);
}
closeDb();
