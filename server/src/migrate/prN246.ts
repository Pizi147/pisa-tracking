/**
 * N246 (chủ SP 17/12, đặc tả `2026-12-17-vi-pham-ghi-nhan-design.md` mục 4.8) — MỘT lần (khoá `demo_config` `pr_n246_da_chay`; DB dựng mới ghi sẵn).
 * Vi phạm thường chưa thuộc lần xử lý nào, chưa có dấu ghi nhận, chưa "Không xử lý", không được yêu cầu xử lý (N230 cờ cũ), `reported_on` cũ hơn 14 ngày
 * → "Đã ghi nhận · máy" (`ghi_nhan_luc` = lúc chạy, `ghi_nhan_boi` NULL): không dồn việc cũ cho GVCN. Vi phạm ghi trong 14 ngày gần nhất → chờ GVCN quyết (sinh việc).
 * Dấu `ghi_nhan_luc` cũ ("Đã xem") đã đọc là Đã ghi nhận — không đụng. Một nhật ký tổng (số dòng).
 */
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { addDays, nowIso } from '../util.ts';

export const KHOA_PR_N246 = 'pr_n246_da_chay';

export function migratePrN246(conn: any, applied: string[]): void {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N246)) return;
  const luc = nowIso();
  const n = conn.prepare(
    `UPDATE violations SET ghi_nhan_luc = ?, ghi_nhan_boi = NULL
      WHERE ghi_nhan_luc IS NULL AND chi_nhac = 0 AND khong_xu_ly_luc IS NULL AND yeu_cau_xu_ly = 0 AND reported_on < ?
        AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = violations.id)`,
  ).run(luc, addDays(demoToday(), -14)).changes as number;
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N246, luc, luc);
  if (!n) return;
  writeAudit({ actorUserId: null, action: 'violation.ghi_nhan', entityType: 'violations', entityLabel: `N246 · Đã ghi nhận · máy · ${n} vi phạm cũ`, after: { n } });
  applied.push(`N246: ${n} vi phạm cũ (ghi trước 14 ngày, chưa xử lý) → Đã ghi nhận · máy; vi phạm 14 ngày gần nhất chờ GVCN quyết.`);
}
