/**
 * N204 ① (chủ SP 11/12): TUẦN GỐC của lượt — cột `assessment_attempts.tuan_goc_id` (tuần người xếp lịch chọn; `planned_period_id` vẫn là tuần mọi chỗ TÍNH đọc)
 * + trigger `trg_attempt_tuan_goc` ghi gốc = tuần lúc tạo (mọi đường INSERT). Đổi gốc sau đó chỉ ở `recomputeCompletionWeek` theo `DOI_TUAN_GOC` (skillSchedule.ts).
 * Chạy lặp được. Chỉ khi VỪA thêm cột mới điền ngược từ `attempt_schedule_history` (`TUAN_GOC_DIEN_NGUOC_SQL`).
 */
export const TRIGGER_TUAN_GOC = `
CREATE TRIGGER trg_attempt_tuan_goc AFTER INSERT ON assessment_attempts WHEN NEW.tuan_goc_id IS NULL AND NEW.planned_period_id IS NOT NULL
BEGIN
  UPDATE assessment_attempts SET tuan_goc_id = NEW.planned_period_id WHERE id = NEW.id;
END`;

/*
 * Điền ngược (cùng luật đường ghi). Mốc = lần tạo / tạo lại (`created` / `recreated`) cuối. Sau mốc có NGƯỜI xếp tuần kỹ năng (`skill_week_set` có người làm, trừ báo vắng /
 * dấu "-" / gỡ dấu, nhập điểm sớm, thi lại — như `DOI_TUAN_GOC`; đổi mốc lớp `Đổi mốc …` tính là người xếp) → gốc = tuần của lượt ngay sau lần xếp cuối: new_value dòng đổi tuần lượt trong ± 5 giây quanh lần xếp; lần xếp không đổi tuần
 * lượt → old_value lần đổi kế tiếp (sau 5 giây); không còn đổi nào → tuần hiện tại. (Lịch sử thiếu dòng — vd tính lại lịch gợi ý — nên không suy từ dòng kế tiếp trước.) Không ai xếp sau mốc → tuần lúc tạo; không có dòng tạo → old_value lần đổi tuần đầu;
 * không lịch sử → tuần hiện tại.
 */
export const TUAN_GOC_DIEN_NGUOC_SQL = `
WITH t AS (
  SELECT a.id, a.planned_period_id AS hien,
    (SELECT MAX(julianday(h.created_at)) FROM attempt_schedule_history h WHERE h.attempt_id = a.id AND h.actor_user_id IS NOT NULL AND (
       (h.action = 'skill_week_set'
         AND COALESCE(h.reason, '') NOT LIKE 'Báo "-"%' AND COALESCE(h.reason, '') NOT LIKE 'Báo vắng%' AND COALESCE(h.reason, '') NOT LIKE 'Gỡ dấu%'
         AND COALESCE(h.reason, '') NOT LIKE 'Nhập điểm sớm%' AND COALESCE(h.reason, '') NOT LIKE 'Thi lại%')
       OR (h.action = 'week_set' AND h.reason LIKE 'Đổi mốc %'))) AS tay,   -- đổi mốc Progress / Final của lớp = kế hoạch mới (PTA 12/12)
    (SELECT h.id FROM attempt_schedule_history h WHERE h.attempt_id = a.id AND h.action IN ('created', 'recreated') AND h.field = 'planned_period'
      ORDER BY h.id DESC LIMIT 1) AS tao
  FROM assessment_attempts a),
g AS (
  SELECT t.id, CASE WHEN t.tay IS NOT NULL AND (t.tao IS NULL OR t.tay > (SELECT julianday(created_at) FROM attempt_schedule_history WHERE id = t.tao)) THEN COALESCE(
      (SELECT p.id FROM attempt_schedule_history h JOIN report_periods p ON p.code = h.new_value
        WHERE h.attempt_id = t.id AND h.field = 'planned_period' AND julianday(h.created_at) BETWEEN t.tay - 5.0 / 86400 AND t.tay + 5.0 / 86400 ORDER BY h.id DESC LIMIT 1),
      (SELECT p.id FROM attempt_schedule_history h JOIN report_periods p ON p.code = h.old_value
        WHERE h.attempt_id = t.id AND h.field = 'planned_period' AND julianday(h.created_at) > t.tay + 5.0 / 86400 ORDER BY h.id LIMIT 1), t.hien)
    ELSE COALESCE(
      (SELECT p.id FROM attempt_schedule_history h JOIN report_periods p ON p.code = h.new_value WHERE h.id = t.tao),
      (SELECT p.id FROM attempt_schedule_history h JOIN report_periods p ON p.code = h.old_value
        WHERE h.attempt_id = t.id AND h.field = 'planned_period' AND h.old_value IS NOT NULL ORDER BY h.id LIMIT 1),
      t.hien) END AS goc
  FROM t)
UPDATE assessment_attempts SET tuan_goc_id = g.goc FROM g WHERE g.id = assessment_attempts.id`;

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
