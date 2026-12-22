/**
 * N335 (chủ SP 22/12): MT0 lỡ tạo ở tuần Final trước khi có luật mới (lớp có Final từ 04/01/2027) → tuần sau Final của HV. Chỉ MT0 máy xếp, chưa thi,
 * chưa điểm. Không cần khoá `demo_config`: xếp xong thì MT0 không còn ở tuần Final nên chạy lại không đổi gì.
 */
import { finalRoiMt0 } from '../../../shared/domain/index.ts';
import { classProgressMany } from '../classes/schedule.ts';
import { mt0TheoFinal } from '../fasttrack/mt0.ts';

export function migratePrFinalMt0(conn: any, applied: string[]) {
  /* `mini_test.len_ft` = 1: bộ bổ trợ trong tuần sau Final của HV lên FT (N335) — cột có mặc định 0, dữ liệu cũ giữ nguyên. */
  const cot = (conn.prepare("SELECT name FROM pragma_table_info('mini_test')").all() as any[]).map((r) => r.name);
  if (cot.length && !cot.includes('len_ft')) {
    conn.exec('ALTER TABLE mini_test ADD COLUMN len_ft INTEGER NOT NULL DEFAULT 0');
    applied.push('N335: thêm mini_test.len_ft.');
  }
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'attempt_skills'").get()) return;
  const ds = conn.prepare(
    `SELECT m.cycle_id, m.class_id FROM assessment_attempts m
      WHERE m.kind = 'mt0' AND m.status = 'planned' AND m.class_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM assessment_attempts f JOIN attempt_skills k ON k.attempt_id = f.id AND k.required = 1 AND k.sit_status != 'cancelled'
                     WHERE f.cycle_id = m.cycle_id AND f.kind = 'final' AND f.status != 'cancelled' AND k.planned_period_id = m.planned_period_id)`,
  ).all() as { cycle_id: number; class_id: number }[];
  if (!ds.length) return;
  const lop = classProgressMany([...new Set(ds.map((x) => x.class_id))]);
  const doi = mt0TheoFinal(null, ds.filter((x) => finalRoiMt0(lop.get(x.class_id)?.finalWeekStart)).map((x) => x.cycle_id));
  if (doi.length) applied.push(`N335: dời ${doi.length} MT0 từ tuần Final sang tuần sau (${doi.join(', ')}).`);
}
