/**
 * `npm run tra-bai-ve-lop-cu` — chạy thử: chỉ đếm và liệt kê, không ghi. Thêm `-- --lam` để ghi vào bản chép `PISA_DB`, `-- --hoan-tac` để trả lại như trước.
 * KHÔNG BAO GIỜ chạy trên database từ xa. Luật ở `traBaiVeLopCu.ts`. Màn hình chỉ in mã bài và mã lớp, không in tên HV.
 */
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import type { BaiTra } from './traBaiVeLopCu.ts';

/* Kiểm TRƯỚC khi nạp db.ts (db.ts đọc cấu hình kết nối ngay lúc nạp, và tự tạo tệp chưa có) — mã dự án bên dưới nạp động. */
const dung = (chu: string): never => { console.error(`[tra-bai-ve-lop-cu] ${chu} Chưa làm gì cả.`); process.exit(1); };
const docThamSo = () => {
  try { return parseArgs({ options: { lam: { type: 'boolean' }, 'hoan-tac': { type: 'boolean' } } }).values; } catch { return dung('Cách gõ: npm run tra-bai-ve-lop-cu   (chạy thử)   ·   -- --lam   (ghi)   ·   -- --hoan-tac   (trả lại).'); }
};
const { lam, 'hoan-tac': hoanTac } = docThamSo();
if (lam && hoanTac) dung('Chọn một trong hai: --lam hoặc --hoan-tac.');
if (process.env.TURSO_DATABASE_URL?.trim()) dung('TỪ CHỐI: đang có biến TURSO_DATABASE_URL — lệnh chỉ chạy trên bản chép cục bộ. Bỏ biến đó rồi chạy lại.');
const tep = process.env.PISA_DB?.trim() ?? '';
if (!tep) dung('Thiếu biến PISA_DB (đường dẫn bản chép .sqlite).');
if (!fs.statSync(tep, { throwIfNoEntry: false })?.isFile()) dung(`Không có tệp ${tep}.`);

const { DB_PATH, closeDb, db } = await import('../db.ts');
const { hoanTacTraBai, tinhTraBai, traBaiVeLopCu } = await import('./traBaiVeLopCu.ts');
const in_ = (s: string) => console.log(`[tra-bai-ve-lop-cu] ${s}`);

try {
  in_(`Bản chép: ${DB_PATH}`);
  const ma = new Map((db().prepare('SELECT id, code FROM classes').all() as { id: number; code: string }[]).map((c) => [c.id, c.code]));
  const lop = (id: number) => ma.get(id) ?? `lớp #${id}`;
  const dong = (x: BaiTra, nguoc = false) => `  bài #${x.id}${x.lichSu ? ' (lịch sử)' : ''}: ${lop(nguoc ? x.cu : x.moi)} → ${lop(nguoc ? x.moi : x.cu)}`;
  const dem = (ds: readonly BaiTra[]) => `${ds.filter((x) => !x.lichSu).length} bài thường, ${ds.filter((x) => x.lichSu).length} bài lịch sử`;
  if (hoanTac) {
    const r = hoanTacTraBai();
    for (const x of r.tra) in_(dong(x, true));
    if (r.boQua.length) in_(`Bỏ qua ${r.boQua.length} bài đã đổi lớp sau lệnh: ${r.boQua.map((id) => `#${id}`).join(', ')}`);
    in_(`Xong. Đã trả lại ${dem(r.tra)}.`);
  } else {
    const kh = lam ? traBaiVeLopCu() : tinhTraBai();
    for (const x of kh.tra) in_(dong(x));
    for (const ly of new Set(kh.chiBao.map((x) => x.viSao))) {
      const ds = kh.chiBao.filter((x) => x.viSao === ly);
      in_(`Chỉ báo, không sửa (${ly}): ${ds.length} bài`);
      for (const x of ds) in_(dong(x));
    }
    in_(lam ? `Xong. Đã trả ${dem(kh.tra)} về lớp cũ; chỉ báo ${kh.chiBao.length} bài.`
      : `Mới chạy thử, chưa ghi gì. Sẽ trả ${dem(kh.tra)}; chỉ báo ${kh.chiBao.length} bài. Đúng rồi thì thêm: -- --lam`);
  }
} catch (e) {
  console.error(`[tra-bai-ve-lop-cu] DỪNG: ${(e as Error).message} Chưa làm gì cả.`);
  closeDb();
  process.exit(1);
}
closeDb();
