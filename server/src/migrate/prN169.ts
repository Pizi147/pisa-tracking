import { nowIso } from '../util.ts';

/**
 * N169 (chủ SP 08/12, PTA chốt): MỐC đổi band Writing sang làm tròn xuống — lúc bản này chạy lần đầu trên một database (chỉ thêm một dòng `demo_config`, chạy lặp không đổi).
 * Lượt có W1 + W2 nhập TRƯỚC mốc: Phối hợp SOS đồng bộ theo mức tính bằng W làm tròn cũ (`mucSosDongBo`) — không sinh việc mới chỉ vì đổi cách tròn.
 * DB mới (`napDuLieuNen`) đặt sẵn '' = không lượt cũ.
 */
export const KHOA_N169 = 'pr_n169_w_tron_xuong_tu';

export function migratePrN169(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N169)) return;
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N169, nowIso(), nowIso());
  applied.push('N169: ghi mốc band Writing làm tròn xuống — lượt có W1 + W2 trước mốc không tự sinh Phối hợp SOS mới vì đổi cách tròn. Dữ liệu giữ nguyên.');
}
