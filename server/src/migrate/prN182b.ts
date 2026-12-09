/**
 * N182 mở rộng (chủ SP 09/12, ca HV 479): lộ trình đã kết thúc → MT (Mock / MT0) chưa có điểm nào của nó huỷ "Kết thúc lộ trình" (`huyMtLoTrinhDong`,
 * từ nay mọi đường đóng lộ trình tự làm trong `ghiBanChup`). ĐỔI DỮ LIỆU MỘT LẦN lúc deploy cho lộ trình đã đóng trước luật. Khoá `demo_config`; DB mới ghi khoá sẵn.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { huyMtLoTrinhDong } from '../fasttrack/mt0.ts';

export const KHOA_N182B = 'pr_n182b_huy_mt_lo_trinh_cu_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Trả id lượt đã huỷ. */
export function huyMtLoTrinhCu(conn: any): number[] {
  const cy = (conn.prepare(`SELECT id FROM learning_cycles WHERE status IN ('completed', 'abandoned') ORDER BY id`).all() as any[]).map((r) => r.id as number);
  return huyMtLoTrinhDong(null, cy);
}

export function migratePrN182b(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N182B)) return;
  const huy = huyMtLoTrinhCu(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N182B, demoToday(), nowIso());
  if (huy.length) applied.push(`N182 mở rộng: huỷ ${huy.length} MT chưa điểm của lộ trình đã kết thúc — "Kết thúc lộ trình".`);
}
