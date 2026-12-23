/** ĐỢT 17 (N381, chủ SP 23/12): lộ trình LT3 vào bảng `routes`, đứng ngay sau LT2, lịch MT chép từ LT2. Đã có LT3 (Quản trị sửa / ngừng) thì để yên. */
import { tx } from '../db.ts';
import { nowIso } from '../util.ts';

export function migratePrDot17(conn: any, applied: string[]) {
  if (conn.prepare(`SELECT 1 FROM routes WHERE code = 'LT3'`).get()) return;
  const lt2 = conn.prepare(`SELECT seq FROM routes WHERE code = 'LT2'`).get() as { seq: number } | undefined;
  if (!lt2) return;   // bảng trống: `seedRoutes` nạp đủ
  tx(() => {
    conn.prepare('UPDATE routes SET seq = seq + 1 WHERE seq > ?').run(lt2.seq);
    conn.prepare(`INSERT INTO routes (code, name, note, seq, status, created_at, lich_mt)
      SELECT 'LT3', 'Lộ trình 3', NULL, seq + 1, 'active', ?, lich_mt FROM routes WHERE code = 'LT2'`).run(nowIso());
  });
  applied.push('Đợt 17: thêm lộ trình LT3 (lịch MT như LT2)');
}
