import { db, theoLo } from '../db.ts';
import { nowIso } from '../util.ts';
import { ensurePeriods, mondayOf } from '../platform/week.ts';
import { addDaysIso } from '../../../shared/domain/index.ts';
import { logSchedule, recomputeCompletionWeek } from './skillSchedule.ts';
import { capNhatConOCho } from './conOCho.ts';

/**
 * N198 ⑧ (chủ SP 10/12: "khi nào quay lại học thì tính đúng tuần để tự động xếp lại cho HV"): em Quay lại học (sau Tạm dừng) / Học lại chạy tiếp lộ trình
 * cũ → ô MT CHƯA THI của lộ trình FT đang chạy có tuần từ tuần dừng trở đi dời sau đúng số tuần em nghỉ (giữ khoảng cách giữa các MT). Ô đã có điểm /
 * "-" / vắng / ô trước tuần dừng đứng yên. Không ai xếp tay. Trả các ô đã dời (id dòng lịch + tuần cũ) để Hoàn tác trả đúng như trước. Trong `tx`.
 */
export type DichLich = { k: number; cu: number }[];
const LY_DO = 'Quay lại học — dời theo thời gian nghỉ';

export function dichLichSauNghi(actorUserId: number | null, studentId: number, tuNgay: string | null | undefined, denNgay: string): DichLich {
  if (!tuNgay) return [];
  const tu = mondayOf(tuNgay.slice(0, 10));
  const soNgay = Math.round((Date.parse(mondayOf(denNgay)) - Date.parse(tu)) / 86_400_000);
  if (soNgay <= 0) return [];
  const conn = db();
  const o = conn.prepare(
    `SELECT k.id, k.attempt_id, k.skill, k.planned_period_id AS cu, p.week_start, p.code
       FROM attempt_skills k
       JOIN assessment_attempts a ON a.id = k.attempt_id
       JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL AND cy.status = 'active'
       JOIN report_periods p ON p.id = k.planned_period_id
      WHERE a.student_id = ? AND a.kind IN ('mock', 'mtp') AND a.status = 'planned' AND k.required = 1 AND k.sit_status = 'scheduled' AND p.week_start >= ?
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = k.skill
                         AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL OR s.no_show_period_id IS NOT NULL))
      ORDER BY k.id`,
  ).all(studentId, tu) as any[];
  if (!o.length) return [];
  const moi = ensurePeriods(o.map((r) => addDaysIso(r.week_start, soNgay)));
  const upd = conn.prepare('UPDATE attempt_skills SET planned_period_id = ?, updated_at = ? WHERE id = ?');
  const now = nowIso();
  for (const r of o) {
    const t = moi.get(addDaysIso(r.week_start, soNgay))!;
    upd.run(t.id, now, r.id);
    logSchedule(r.attempt_id, { action: 'skill_week_set', field: r.skill, oldValue: r.code, newValue: t.code, reason: LY_DO, actor: actorUserId });
  }
  xongLuot(actorUserId, o.map((r) => r.attempt_id));
  return o.map((r) => ({ k: r.id, cu: r.cu }));
}

/** Hoàn tác Quay lại học / Học lại: ô đã dời về tuần cũ (chỉ ô vẫn chưa thi). Trong `tx`. */
export function traLichSauNghi(actorUserId: number | null, ds: DichLich | null | undefined): void {
  if (!ds?.length) return;
  const conn = db();
  const luot: number[] = [];
  theoLo(ds.map((d) => d.k), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, attempt_id FROM attempt_skills WHERE id IN (${ph}) AND sit_status = 'scheduled'`).all(...lo) as any[]) {
      conn.prepare('UPDATE attempt_skills SET planned_period_id = ?, updated_at = ? WHERE id = ?').run(ds.find((d) => d.k === r.id)!.cu, nowIso(), r.id);
      luot.push(r.attempt_id as number);
    }
  });
  for (const id of new Set(luot)) logSchedule(id, { action: 'skill_week_set', reason: 'Hoàn tác — trả lịch trước khi quay lại học', actor: actorUserId });
  xongLuot(actorUserId, luot);
}

function xongLuot(actorUserId: number | null, ids: number[]): void {
  const ds = [...new Set(ids)];
  for (const id of ds) recomputeCompletionWeek(id, actorUserId, 'nghi');   // N204 ①: dời vì nghỉ giữ tuần gốc
  capNhatConOCho(ds);
}
