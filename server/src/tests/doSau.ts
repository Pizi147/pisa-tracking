/**
 * Đợt 88 (sự cố 02/01/2027): Turso từ chối câu lệnh sâu quá 100 tầng ("Expression tree is too large"), libsql ở máy cho tới 1000 nên mọi phép kiểm vẫn đạt mà bản chính
 * lỗi. Mỗi tiến trình kiểm gom các câu đã chuẩn bị rồi chuẩn bị lại bằng `node:sqlite` với trần 95 (chừa chút lệch giữa hai bản SQLite).
 */
import { createRequire } from 'node:module';
import Database from 'libsql';

const TRAN = 95;
const cau = new Set<string>();
const goc = Database.prototype.prepare;
Database.prototype.prepare = function (this: Database.Database, sql: string) {
  if (sql.length > 400) cau.add(sql);
  return goc.call(this, sql);
} as typeof goc;

/** Câu quá sâu; `them` = câu thử thẳng. `quote(` = câu so toàn bảng của riêng phép kiểm (`khungGhiGop.ts`), không chạy trên Turso. */
export function cauQuaSau(conn: Database.Database, them: readonly string[] = []): string[] {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as any;
  const d = new DatabaseSync(':memory:', { limits: { exprDepth: TRAN } });
  if (d.limits?.exprDepth !== TRAN) throw new Error('doSau: bản Node này không đặt được trần độ sâu (cần Node 24 mới)');
  for (const r of conn.prepare("SELECT sql FROM sqlite_master WHERE type IN ('table', 'view') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type").all() as { sql: string }[]) d.exec(r.sql);
  const sau = [...(them.length ? them : cau)].filter((s) => {
    if (s.startsWith('SELECT group_concat(quote(')) return false;
    try { d.prepare(s); return false; } catch (e) { return /maximum depth/.test((e as Error).message); }   // lỗi khác (bảng tạm của phép kiểm…) không phải việc ở đây
  });
  d.close();
  return sau.map((s) => s.replace(/\s+/g, ' ').slice(0, 160));
}
