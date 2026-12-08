import { tx } from '../db.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { syncSosCoordination } from '../yThuc/phoiHop.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';

/**
 * N160: lượt mẫu "chờ Chọn phối hợp" — CHỈ `npm run seed` (sau `runSeed`, cờ `TU_CHON` đã tắt); bộ phép kiểm giữ seed cũ. Lấy tối đa `n` lượt SOS mà việc phối hợp
 * chưa ai đụng (mọi dòng chờ, chưa giao, TVV chưa ghi), xoá việc sinh sẵn rồi đồng bộ lại như lúc SOS chốt → chỉ còn bước GVCN "Chọn phối hợp".
 */
export function buildChoChonDemo(conn: any, n = 2): number {
  const ids = (conn.prepare(
    `SELECT a.id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
       JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND (x.status != 'pending' OR x.phu_trach_id IS NOT NULL OR x.preset = 0))
        AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id)
      GROUP BY a.id ORDER BY a.id DESC LIMIT ?`,
  ).all(n) as { id: number }[]).map((r) => r.id);
  let lam = 0;
  for (const id of ids) {
    const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(id);
    const muc = resultOf(a).sosLevel;
    if (!muc) continue;
    tx(() => {
      const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(id)}`;
      conn.prepare(`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec})`).run();
      conn.prepare(`DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec})`).run();
      conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(id);
      syncSosCoordination(a, muc);
    });
    lam += 1;
  }
  return lam;
}
