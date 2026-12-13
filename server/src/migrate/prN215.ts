/**
 * N215 (chủ SP 13/12, N219 A1) — dọn nguồn Trao đổi với PH về kết quả Progress CHƯA LÀM sinh sai: bài không còn điểm nào (huỷ điểm cũ không đồng bộ) ·
 * em đã rời lớp của bài · lớp đã kết thúc. Nguồn đã làm / người dùng bỏ không đụng. Chạy lặp theo dữ liệu: không còn nguồn sai → không ghi gì.
 * Dữ liệu thật 11/12: 48 nguồn chờ (33 lớp đã kết thúc, 14 bài chưa làm).
 */
import { dongBoBaoPhCuaBai, rutBaoPhRoiLop } from '../yThuc/phoiHop.ts';

export function migratePrN215(conn: any, applied: string[]): void {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sos_coordination_actions'").get()) return;
  const roiLop = rutBaoPhRoiLop(null);
  /* Bài không còn điểm: đồng bộ lại theo luật mới (`dongBoNguonBaoPh` — hết điểm thì rút, cả việc điền sẵn khác của mốc). */
  const khongDiem = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.kind = 'bao_ph_tvv' AND x.preset = 1 AND x.status = 'pending' AND a.kind = 'progress'
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.raw_score IS NOT NULL)`).all() as { id: number }[]).map((r) => r.id);
  for (const id of khongDiem) dongBoBaoPhCuaBai(id);
  if (!roiLop && !khongDiem.length) return;
  applied.push(`N215: Trao đổi với PH · Kết quả Progress chưa làm sinh sai đã rút — ${roiLop} nguồn HV rời lớp / lớp kết thúc, ${khongDiem.length} bài không còn điểm.`);
}
