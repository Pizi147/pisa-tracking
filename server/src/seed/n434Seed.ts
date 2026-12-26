import { datCho } from '../cases/chonKyNang.ts';
import { LA_CASE_MT, UNCONFIRMED_PRESET } from '../cases/sosState.ts';
import { tx } from '../db.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { syncSosCoordination } from '../yThuc/phoiHop.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';

/**
 * N434: lượt mẫu "chờ chọn bước" — CHỈ `npm run seed` (sau `runSeed`, cờ `TU_CHON` đã tắt); bộ phép kiểm giữ seed cũ. Lấy tối đa `n` lượt SOS mới nhất mà việc
 * phối hợp chưa ai đụng (mọi dòng chờ, chưa giao, TVV chưa ghi), xoá việc sinh sẵn rồi đồng bộ lại như lúc SOS chốt.
 * Đợt 41b: Case của lượt mà PA quy chế chưa ai xác nhận về Case tạm chờ GVCN chọn; lượt từ 5 kỹ năng giữ một Case đang có PA (dòng không có ô tích).
 */
export function buildChoChonDemo(conn: any, n = 3): number {
  const ds = conn.prepare(
    `SELECT a.* FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
       JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND (x.status != 'pending' OR x.phu_trach_id IS NOT NULL OR x.preset = 0))
        AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM viec_sos_cha vc WHERE vc.attempt_id = a.id)
      GROUP BY a.id ORDER BY a.id DESC LIMIT ?`,
  ).all(n) as any[];
  let lam = 0;
  for (const a of ds) {
    const muc = resultOf(a).sosLevel;
    if (!muc) continue;
    tx(() => {
      const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(a.id)}`;
      conn.prepare(`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec})`).run();
      conn.prepare(`DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec})`).run();
      conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(a.id);
      syncSosCoordination(a, muc);
      const cho = (conn.prepare(`SELECT sc.id FROM sos_cases sc WHERE sc.attempt_id = ? AND sc.status = 'open' AND sc.kck = 0 AND ${LA_CASE_MT('sc')}
        AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND NOT (iv.status = 'planned' AND ${UNCONFIRMED_PRESET('iv')})) ORDER BY sc.id`).all(a.id) as any[]).map((c) => c.id as number);
      if (cho.length > 4) cho.pop();
      for (const id of cho) {
        conn.prepare('DELETE FROM case_interventions WHERE case_id = ?').run(id);
        conn.prepare('UPDATE sos_cases SET tam = 1, han_xac_nhan = NULL WHERE id = ?').run(id);
      }
      datCho(a.id, cho);
    });
    lam += 1;
  }
  return lam;
}
