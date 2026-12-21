/**
 * N317 ④ (chủ SP 21/12): chuyển FT → lớp thường trước bản sửa đóng lộ trình FT mà không đóng Phối hợp SOS của nó — việc TVV chờ mãi.
 * ĐỔI DỮ LIỆU MỘT LẦN lúc deploy: Phối hợp `pending` của lượt thuộc lộ trình FT (`route IS NOT NULL`) đã `completed` / `abandoned` → `dongPhoiHopLoTrinh`
 * (giữ dòng, lý do hệ thống "Kết thúc lộ trình", mở lại được bằng `moLaiPhoiHopLoTrinh`; việc TVV đóng theo). Lộ trình lớp thường không đụng (Cuối khoá).
 * Khoá `demo_config`; DB mới ghi khoá sẵn.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { dongPhoiHopLoTrinh } from '../cases/systemClose.ts';

export const KHOA_N317 = 'pr_n317_dong_phoi_hop_lo_trinh_ft_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Trả id Phối hợp đã đóng. */
export function dongPhoiHopFtDaDong(conn: any): number[] {
  const cy = (conn.prepare(
    `SELECT DISTINCT cy.id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
       JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL AND cy.status IN ('completed', 'abandoned')
      WHERE x.status = 'pending' ORDER BY cy.id`,
  ).all() as any[]).map((r) => r.id as number);
  return dongPhoiHopLoTrinh(cy, demoToday());
}

export function migratePrN317(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N317)) return;
  const dong = dongPhoiHopFtDaDong(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N317, demoToday(), nowIso());
  if (dong.length) applied.push(`N317 ④: đóng ${dong.length} Phối hợp SOS còn chờ của lộ trình FT đã kết thúc — "Kết thúc lộ trình" (${dong.join(', ')}).`);
}
