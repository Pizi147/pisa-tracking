/**
 * Đợt 69 (N568, chủ SP 30/12: "Bậc lớp RF đang có rồi nếu đang là RP 1.1 hay 1.2 -> RP1 hoặc RP 2.1 2.2 -> RP2 … không tự nâng"): lần xử lý thuộc lộ trình RF mang mã của thang RF.
 *   ① Cột `discipline_measures.kind_goc` = mã trước khi đổi (NULL = chưa đổi).
 *   ② Đổi `kind` của lần đã có ở lộ trình RF: RP 1.1, RP 1.2 → RP1; RP 2.1 + M, RP 2.2 → RP2 + M. Chỉ đổi tên: không thêm lần, việc, họp, tin; ngày, người, trạng thái, `updated_at` giữ.
 *   ③ Trigger `trg_lo_trinh_rf_bac` (y `schema.sql`): lộ trình đổi sang / rời RF (kể cả Hoàn tác) thì mã của các lần trong lộ trình đó theo cùng, rời RF thì về mã cũ.
 * Chạy lặp không làm gì. Lùi: `DROP TRIGGER trg_lo_trinh_rf_bac; UPDATE discipline_measures SET kind = kind_goc, kind_goc = NULL WHERE kind_goc IS NOT NULL`.
 * ponytail: HV khôi phục từ Thùng rác (bản chụp trước Đợt 69) mang mã cũ tới lần migrate sau; bậc của HV vẫn đúng tên (`bacTheoThang`).
 */
const SANG_RF = `CASE WHEN kind IN ('report_1', 'report_2') THEN 'rp_1' ELSE 'rp_2_meeting' END`, MA_THUONG = `kind IN ('report_1', 'report_2', 'report_4_meeting', 'report_5')`;
export const TRG_LO_TRINH_RF = `CREATE TRIGGER trg_lo_trinh_rf_bac AFTER UPDATE OF route ON learning_cycles WHEN (NEW.route IS 'RF') <> (OLD.route IS 'RF')
BEGIN
  UPDATE discipline_measures SET kind_goc = kind, kind = ${SANG_RF}
    WHERE NEW.route IS 'RF' AND cycle_id = NEW.id AND ${MA_THUONG};
  UPDATE discipline_measures SET kind = COALESCE(kind_goc, CASE kind WHEN 'rp_1' THEN 'report_1' ELSE 'report_4_meeting' END), kind_goc = NULL
    WHERE NEW.route IS NOT 'RF' AND cycle_id = NEW.id AND kind IN ('rp_1', 'rp_2_meeting');
END`;

export function migratePrDot69(conn: any, applied: string[]): void {
  const cot = (bang: string) => (conn.prepare('SELECT name FROM pragma_table_info(?)').all(bang) as { name: string }[]).map((c) => c.name);
  const dm = cot('discipline_measures');
  if (!dm.includes('cycle_id') || !cot('learning_cycles').includes('route')) return;
  const viec: string[] = [];
  if (!dm.includes('kind_goc')) { conn.exec('ALTER TABLE discipline_measures ADD COLUMN kind_goc TEXT'); viec.push('thêm discipline_measures.kind_goc'); }
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_lo_trinh_rf_bac'").get()) { conn.exec(TRG_LO_TRINH_RF); viec.push('trigger đổi lộ trình thì tên bậc theo'); }
  const n = conn.prepare(`UPDATE discipline_measures SET kind_goc = kind, kind = ${SANG_RF} WHERE ${MA_THUONG} AND cycle_id IN (SELECT id FROM learning_cycles WHERE route = 'RF')`).run().changes as number;
  if (n) viec.push(`${n} lần xử lý của lộ trình RF mang tên RP1, RP2 + M`);
  if (viec.length) applied.push(`Đợt 69: ${viec.join(', ')}.`);
}
