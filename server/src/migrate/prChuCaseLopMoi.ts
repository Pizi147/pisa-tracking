/**
 * Rà soát Công việc 03/12 (PTA chốt Q1, N83; rà #2586) — ĐỔI CHỦ CASE MỘT LẦN (khoá `demo_config` `pr_chu_case_lop_moi_da_chay`, giá trị = ngày chạy; DB mới:
 * `napDuLieuNen` đặt sẵn ''):
 * Case đang mở (không tạm) SINH TỪ NGÀY HV vào lớp đang học trở đi (ngày giờ VN), từ lượt của lớp HV đã RỜI, mà chủ KHÔNG dạy kỹ năng của Case ở lớp đang học
 * (Case không kỹ năng: không là GVCN) → chủ = `suggestCaseOwner` của lớp đang học (GV môn → GVCN; chỉ người có vai còn hiệu lực — E-3). Lớp đang học không ai
 * → giữ. BỎ QUA: Case đã đổi chủ TAY (lịch sử chủ có người đổi), Case GV cũ đang giữ chờ chuyển (N83 `cho_chuyen`). Không đổi hạn, không chuông (dữ liệu cũ);
 * mỗi Case một dòng `sos_case_history` (người đổi NULL = hệ thống). Nhật ký migrate: số Case.
 * Trước bản này Case như vậy giữ GV lớp cũ: việc nằm ở "Của tôi" GV cũ mà panel không cho làm, hoặc không vào "Của tôi" của ai.
 */
import { CASE_CATEGORY_SKILL, ngayTheoGioVN } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { suggestCaseOwner } from '../cases/owner.ts';

export const KHOA_CHU_CASE_LOP_MOI = 'pr_chu_case_lop_moi_da_chay';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrChuCaseLopMoi(conn: any, applied: string[]): void {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_cases') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_CHU_CASE_LOP_MOI)) return;
  const homNay = demoToday();
  const luc = new Date().toISOString();
  const kn = Object.keys(CASE_CATEGORY_SKILL).map((k) => `'${k}'`).join(', ');
  const choChuyen = co(conn, 'viec_han_lan') ? `AND NOT EXISTS (SELECT 1 FROM viec_han_lan hl WHERE hl.loai = 'cho_chuyen' AND hl.viec_id = sc.id)` : '';
  const rows = conn.prepare(
    `SELECT sc.id, sc.owner_user_id cu, sc.category, sc.created_at, cur.class_id lop, cur.started_at vao
       FROM sos_cases sc
       JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN enrollments cur ON cur.student_id = COALESCE(sc.student_id, a.student_id) AND cur.status = 'active'
      WHERE sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL AND a.class_id IS NOT NULL AND a.class_id != cur.class_id ${choChuyen}
        AND NOT EXISTS (SELECT 1 FROM sos_case_history h WHERE h.case_id = sc.id AND h.field IN ('owner_user_id', 'owner') AND h.actor_user_id IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id
              AND (CASE WHEN sc.category IN (${kn}) THEN t.skill = sc.category ELSE t.is_core = 1 END))`,
  ).all() as any[];
  let n = 0;
  for (const r of rows) {
    if ((ngayTheoGioVN(String(r.created_at)) ?? String(r.created_at).slice(0, 10)) < String(r.vao).slice(0, 10)) continue;   // Case có trước ngày vào lớp: việc của luồng chuyển lớp (K8 / N83)
    const moi = suggestCaseOwner({ classId: r.lop, category: r.category ?? null });
    if (moi === null || moi === r.cu) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id = ?').run(moi, luc, r.id, r.cu).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, NULL, ?)`)
      .run(r.id, String(r.cu), String(moi), luc);
    n += 1;
  }
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_CHU_CASE_LOP_MOI, homNay, luc);
  if (n) applied.push(`Rà soát Công việc (N83): ${n} Case sinh từ lượt lớp cũ sau khi HV chuyển lớp → chủ = GV đúng kỹ năng / GVCN lớp đang học.`);
}
