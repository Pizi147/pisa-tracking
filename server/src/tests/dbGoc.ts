/**
 * CN-1 · DB GỐC: chụp tệp DB kiểm NGAY SAU seed một lần mỗi nhóm; tệp phép kiểm trong `DOC_LAP` (run.ts) chạy trên bản chép MỚI của
 * DB gốc — dữ liệu nhỏ, không thấy dữ liệu tệp khác để lại, ghi gì cũng bỏ khi xong. Chạy riêng = chạy trong bộ.
 * Chỉ import SAU khi run.ts đặt `PISA_DB`.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'libsql';
import { DB_PATH, datKetNoiChoPhepKiem, db } from '../db.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { clearScoringModeCache } from '../fasttrack/skillSchedule.ts';
import { datSoEmailThu, soEmailThu } from '../seed/emailThu.ts';
import { datTepDangDung, tepDbDangDung } from './banSaoDb.ts';

const GOC = path.join(path.dirname(DB_PATH), 'goc.sqlite');
/** Trạng thái tiến trình đi cùng DB gốc: số đếm `emailThu` lúc chụp. */
let emailGoc = 0;

/** Bộ nhớ đệm cấp module đọc từ DB: bỏ khi đổi kết nối (`clearScoringModeCache` bỏ cả nhớ bảng tham chiếu — TL-NEN `xoaNhoThamChieu`). */
function boNhoDem() { xoaNho(); clearScoringModeCache(); }

/** Gộp WAL vào tệp rồi chép DB_PATH → `goc.sqlite` cạnh nó. */
export function chupDbGoc(): string {
  db().pragma('wal_checkpoint(TRUNCATE)');
  for (const duoi of ['-wal', '-shm']) if (fs.existsSync(GOC + duoi)) fs.rmSync(GOC + duoi);
  fs.copyFileSync(DB_PATH, GOC);
  emailGoc = soEmailThu();
  return GOC;
}

/** Để lại DB gốc + số đếm email cho tiến trình khác; đổi tên sau cùng nên thấy tệp là tệp đã đủ. */
export function ghiGocSan(tep: string): void {
  fs.writeFileSync(tep + '.email', String(emailGoc));
  fs.copyFileSync(GOC, tep + '.dang-chep');
  fs.renameSync(tep + '.dang-chep', tep);
}
/** Thay `runSeed()`: chép bản đã để lại vào DB_PATH. Gọi trước lần `db()` đầu tiên. */
export function napGocSan(tep: string): void {
  fs.copyFileSync(tep, DB_PATH);
  datSoEmailThu(Number(fs.readFileSync(tep + '.email', 'utf8')));
}

/** Mở bản chép mới của DB gốc và cho `db()` trỏ vào đó; `dong()` trả kết nối + tệp cũ, đóng, dọn. */
export function moBanGoc(ten: string): { conn: Database.Database; tep: string; dong: (giuMo?: boolean) => void } {
  const thuMuc = fs.mkdtempSync(path.join(os.tmpdir(), `z2-goc-${ten}-`));
  const tep = path.join(thuMuc, 'goc.sqlite');
  fs.copyFileSync(GOC, tep);
  const conn = new Database(tep);
  conn.pragma('journal_mode = WAL');
  conn.pragma('synchronous = OFF');   // tệp tạm, mất điện thì bỏ: khỏi chờ ổ cứng mỗi lần commit
  conn.pragma('foreign_keys = ON');
  const cu = db();
  const tepCu = tepDbDangDung();
  const emailCu = soEmailThu();
  datKetNoiChoPhepKiem(conn);
  datTepDangDung(tep);
  datSoEmailThu(emailGoc);
  boNhoDem();
  /** `giuMo`: còn phép kiểm dở trên `conn` (run.ts — thiếu await) → không đóng, không xoá tệp. */
  const dong = (giuMo = false) => {
    datKetNoiChoPhepKiem(cu);
    datTepDangDung(tepCu);
    datSoEmailThu(emailCu);
    boNhoDem();
    if (giuMo) return;
    try { conn.close(); } catch { /* đã đóng */ }
    try { fs.rmSync(thuMuc, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp — run.ts dọn z2- sau 1 giờ */ }
  };
  return { conn, tep, dong };
}

export { chiaThamLam, nhomCuaTep } from './chiaNhom.ts';
