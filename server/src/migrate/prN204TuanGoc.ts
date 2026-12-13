/**
 * N204 ① (chủ SP 11/12): TUẦN GỐC của lượt — cột `assessment_attempts.tuan_goc_id` (tuần người xếp lịch chọn; `planned_period_id` vẫn là tuần mọi chỗ TÍNH đọc)
 * + trigger `trg_attempt_tuan_goc` ghi gốc = tuần lúc tạo (mọi đường INSERT). Đổi gốc sau đó ở `recomputeCompletionWeek` (skillSchedule.ts: chỉ vắng / nghỉ giữ gốc)
 * và `doiBaiTheoMoc` (đổi mốc lớp).
 * Chạy lặp được. Chỉ khi VỪA thêm cột mới điền ngược từ `attempt_schedule_history` (`TUAN_GOC_DIEN_NGUOC_SQL`).
 */
export const TRIGGER_TUAN_GOC = `
CREATE TRIGGER trg_attempt_tuan_goc AFTER INSERT ON assessment_attempts WHEN NEW.tuan_goc_id IS NULL AND NEW.planned_period_id IS NOT NULL
BEGIN
  UPDATE assessment_attempts SET tuan_goc_id = NEW.planned_period_id WHERE id = NEW.id;
END`;

/*
 * Điền ngược (cùng luật đường ghi, chủ SP 13/12): gốc chỉ khác tuần đang xếp khi lần đổi tuần CUỐI của lượt (dòng `planned_period`) là do VẮNG / NGHỈ —
 * có dòng lịch sử vắng / nghỉ của lượt trong ± 5 giây (dời vắng, huỷ vắng, gỡ vắng, huỷ phần thi, báo vắng / dấu "-" / gỡ dấu lớp thường, Quay lại học).
 * Khi đó gốc = tuần NGAY TRƯỚC chuỗi đổi vì vắng / nghỉ cuối cùng (old_value dòng đầu của chuỗi). Còn lại gốc = tuần đang xếp (kế hoạch mới; lịch sử
 * thiếu dòng — vd tính lại lịch gợi ý — cũng không làm gốc lệch).
 */
export const TUAN_GOC_DIEN_NGUOC_SQL = `
WITH v AS (
  SELECT attempt_id, julianday(created_at) AS j FROM attempt_schedule_history
   WHERE action IN ('skill_week_moved_absence', 'skill_cancelled_absence', 'skill_absence_undone', 'skill_move_decision_undone', 'skill_part_cancelled',
                    'skill_appointment_cancelled', 'skill_part_restored', 'skill_huy_tay', 'skill_huy_qua_han')
      OR (action IN ('skill_week_set', 'skill_unscheduled') AND (reason LIKE 'Báo vắng%' OR reason LIKE 'Báo "-"%' OR reason LIKE 'Gỡ dấu%'
          OR reason LIKE 'Vắng lần%' OR reason LIKE 'Quay lại học%' OR reason LIKE 'Hoàn tác — trả lịch trước khi quay lại học%'))),
d AS MATERIALIZED (
  SELECT h.id, h.attempt_id, h.old_value,
    EXISTS (SELECT 1 FROM v WHERE v.attempt_id = h.attempt_id AND v.j BETWEEN julianday(h.created_at) - 5.0 / 86400 AND julianday(h.created_at) + 5.0 / 86400) AS vang
  FROM attempt_schedule_history h WHERE h.field = 'planned_period' AND h.attempt_id IN (SELECT attempt_id FROM v)),
g AS MATERIALIZED (
  SELECT a.id, (SELECT p.id FROM d JOIN report_periods p ON p.code = d.old_value
                 WHERE d.attempt_id = a.id AND d.id > COALESCE((SELECT MAX(x.id) FROM d x WHERE x.attempt_id = a.id AND NOT x.vang), 0)
                 ORDER BY d.id LIMIT 1) AS goc
  FROM assessment_attempts a WHERE a.id IN (SELECT attempt_id FROM d WHERE vang))
UPDATE assessment_attempts SET tuan_goc_id = COALESCE((SELECT g.goc FROM g WHERE g.id = assessment_attempts.id), planned_period_id)`;

export function migratePrN204TuanGoc(conn: any, applied: string[]) {
  const cot = (conn.prepare('PRAGMA table_info(assessment_attempts)').all() as any[]).map((c) => c.name as string);
  if (!cot.length) return;
  if (!cot.includes('tuan_goc_id')) {
    conn.exec('ALTER TABLE assessment_attempts ADD COLUMN tuan_goc_id INTEGER REFERENCES report_periods(id)');
    const n = (conn.prepare(TUAN_GOC_DIEN_NGUOC_SQL).run() as any).changes ?? 0;
    const khac = (conn.prepare(`SELECT COUNT(*) n FROM assessment_attempts WHERE tuan_goc_id != planned_period_id AND status != 'cancelled'`).get() as any).n;
    applied.push(`N204: cột assessment_attempts.tuan_goc_id — điền ${n} lượt, ${khac} lượt còn hiệu lực có tuần gốc khác tuần đang xếp`);
  }
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_attempt_tuan_goc'").get()) {
    conn.exec(TRIGGER_TUAN_GOC);
    applied.push('N204: trigger ghi tuần gốc khi tạo lượt');
  }
}
