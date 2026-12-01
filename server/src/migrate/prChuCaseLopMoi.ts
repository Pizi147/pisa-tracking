/**
 * Rà soát Công việc 03/12 (PTA chốt Q1, N83 + N71) — ĐỔI CHỦ CASE MỘT LẦN (khoá `demo_config` `pr_chu_case_lop_moi_da_chay`, giá trị = ngày chạy):
 * Case đang mở (không tạm) SINH SAU ngày em vào lớp đang học, từ lượt của lớp CŨ, đã hết hạn GV cũ (`hanGvCuTuNgayChuyen`), mà chủ KHÔNG dạy kỹ năng của
 * Case ở lớp đang học (Case không kỹ năng: không là GVCN) → chủ = GV đúng kỹ năng lớp đang học, không có thì GVCN (cùng luật `chonChuCase` / K8). Lớp đang học
 * không ai → giữ. Không đổi hạn, không báo chuông (dữ liệu cũ); mỗi Case một dòng `sos_case_history` (người đổi NULL = hệ thống). Nhật ký migrate: số Case.
 * Trước bản này Case như vậy giữ GV lớp cũ: việc nằm ở "Của tôi" GV cũ mà panel không cho làm, hoặc không vào "Của tôi" của ai.
 */
import { CASE_CATEGORY_SKILL, mondayOfDate } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays } from '../util.ts';

export const KHOA_CHU_CASE_LOP_MOI = 'pr_chu_case_lop_moi_da_chay';
const KHOA = KHOA_CHU_CASE_LOP_MOI;
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrChuCaseLopMoi(conn: any, applied: string[]): void {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_cases') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA)) return;
  const homNay = demoToday();
  const luc = new Date().toISOString();
  const kn = Object.keys(CASE_CATEGORY_SKILL).map((k) => `'${k}'`).join(', ');
  const rows = conn.prepare(
    `SELECT sc.id, sc.owner_user_id cu, cur.started_at vao,
            (SELECT t.user_id FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.skill = sc.category ORDER BY t.id LIMIT 1) moi_mon,
            (SELECT t.user_id FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.is_core = 1 ORDER BY t.id LIMIT 1) moi_cn,
            sc.category IN (${kn}) co_kn
       FROM sos_cases sc
       JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN enrollments cur ON cur.student_id = COALESCE(sc.student_id, a.student_id) AND cur.status = 'active'
      WHERE sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL AND a.class_id IS NOT NULL AND a.class_id != cur.class_id
        AND substr(sc.created_at, 1, 10) >= substr(cur.started_at, 1, 10)
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id
              AND (CASE WHEN sc.category IN (${kn}) THEN t.skill = sc.category ELSE t.is_core = 1 END))`,
  ).all() as any[];
  let n = 0;
  for (const r of rows) {
    if (homNay <= addDays(mondayOfDate(String(r.vao).slice(0, 10)), 8)) continue;   // còn hạn GV cũ (N71, `hanGvCuTuNgayChuyen`)
    const moi = (r.co_kn ? r.moi_mon : null) ?? r.moi_cn ?? null;
    if (moi === null || moi === r.cu) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id = ?').run(moi, luc, r.id, r.cu).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, NULL, ?)`)
      .run(r.id, String(r.cu), String(moi), luc);
    n += 1;
  }
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA, homNay, luc);
  if (n) applied.push(`Rà soát Công việc (N83): ${n} Case sinh từ lượt lớp cũ sau khi HV chuyển lớp → chủ = GV đúng kỹ năng / GVCN lớp đang học.`);
}
