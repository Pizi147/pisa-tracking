/**
 * `npm run dong-chi-nhanh -- <MÃ>` — xem trước việc đóng một chi nhánh; thêm `--lam` để cất ra LUU_TRU_DIR rồi xoá khỏi bản chép `PISA_DB`.
 * KHÔNG BAO GIỜ chạy trên database từ xa. Hướng dẫn: TRIEN_KHAI.md mục "Đóng một chi nhánh". Luật an toàn ở `dongChiNhanh.ts`.
 */
import fs from 'node:fs';

/* Kiểm TRƯỚC khi nạp db.ts (db.ts đọc cấu hình kết nối ngay lúc nạp, và tự tạo tệp chưa có) — mã dự án bên dưới nạp động. */
const dung = (chu: string): never => { console.error(`[dong-chi-nhanh] ${chu} Chưa làm gì cả.`); process.exit(1); };
const thamSo = process.argv.slice(2).filter((a) => a !== '--');
const lam = thamSo.includes('--lam');
const ma = thamSo.filter((a) => a !== '--lam');
if (ma.length !== 1 || ma[0].startsWith('-')) dung('Cách gõ: npm run dong-chi-nhanh -- <MÃ>   (xem trước)   ·   npm run dong-chi-nhanh -- <MÃ> --lam   (cất rồi xoá).');
if (process.env.TURSO_DATABASE_URL?.trim()) dung('TỪ CHỐI: đang có biến TURSO_DATABASE_URL — lệnh chỉ chạy trên bản chép cục bộ. Bỏ biến đó rồi chạy lại.');
const tep = process.env.PISA_DB?.trim() ?? '';
if (!tep) dung('Thiếu biến PISA_DB (đường dẫn bản chép .sqlite).');
const goc = process.env.LUU_TRU_DIR?.trim() ?? '';
if (lam && !goc) dung('Thiếu biến LUU_TRU_DIR (thư mục lưu trữ, ngoài web).');
if (!fs.existsSync(tep)) dung(`Không có tệp ${tep}.`);
if (lam && !fs.existsSync(goc)) dung(`Không có thư mục ${goc}.`);

const { DB_PATH, closeDb } = await import('../db.ts');
const { dongChiNhanh, xemDongChiNhanh } = await import('./dongChiNhanh.ts');
const in_ = (s = '') => console.log(s && `[dong-chi-nhanh] ${s}`);
try {
  in_(`Bản chép: ${DB_PATH}`);
  const x = xemDongChiNhanh(ma[0]);
  if (!x) {
    in_(`Không có chi nhánh ${ma[0].toUpperCase()}.`);
  } else {
    const s = x.so;
    in_(`Chi nhánh ${x.ma} · ${x.ten}`);
    in_(`Lớp ${s.lop} · HV ${s.hv} (${Object.entries(x.hvTheoTrangThai).map(([k, n]) => `${k} ${n}`).join(', ') || 'không có'}) · Test ${s.test} · Case ${s.case} (${s.caseMo} đang mở) · việc Vận hành chưa xong ${s.viecMo} · nghĩa vụ ${s.nghiaVu}`);
    in_(`Người: ${s.nguoiGiu} giữ tài khoản (còn vai nơi khác) · ${s.nguoiKhoa} sẽ khoá · việc gắn HV nơi khác, ở lại: ${x.viecChung}`);
    in_('HV sẽ xoá:');
    for (const h of x.hocVien) in_(`  ${h.ma} · ${h.ten} · ${h.lop || 'chưa có lớp'}`);
    in_(`Dòng sẽ xoá: ${x.bang.reduce((n, b) => n + b.dong, 0)}`);
    for (const b of x.bang) in_(`  ${b.bang}: ${b.dong}`);
    if (x.cheo.length) in_(`CÓ DỮ LIỆU CHÉO với chi nhánh khác — --lam sẽ dừng: ${x.cheo.map((b) => `${b.bang} ${b.dong}`).join(', ')}`);
    if (!lam) in_('Mới xem trước, chưa ghi gì. Thêm --lam để cất rồi xoá.');
    else {
      const r = dongChiNhanh(ma[0], goc)!;
      in_(`Đã cất và kiểm lại: ${r.thuMuc}`);
      in_(`Xong. Đã xoá ${r.ten} khỏi bản chép, khoá ${r.so.nguoiKhoa} tài khoản.`);
    }
  }
} catch (e) {
  console.error(`[dong-chi-nhanh] DỪNG: ${(e as Error).message}`);
  closeDb();
  process.exit(1);
}
closeDb();
