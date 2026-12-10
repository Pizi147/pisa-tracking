/**
 * N199 dữ liệu cũ (chủ SP 10/12, "Theo đề xuất" PTA): ghi mốc = ngày migrate chạy lần đầu. Lộ trình kết thúc trước mốc không có "chờ điểm"
 * (`LT_DONG_SQL`, `choDiemLtDong`) — không mở lại, không đổi dữ liệu. DB mới ghi '' sẵn (luật áp từ đầu).
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { KHOA_MOC_N199 } from '../fasttrack/loTrinhDong.ts';

export function migratePrN199(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_MOC_N199)) return;
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_MOC_N199, demoToday(), nowIso());
  applied.push(`N199: mốc chờ điểm ${demoToday()} — lộ trình kết thúc trước mốc không sinh lại việc.`);
}
