/**
 * N170 (chủ SP 08/12 tối) — BỎ bước GVCN "Chọn phối hợp" (N160), MỘT LẦN (khoá `demo_config` `KHOA_N170`). N160 chưa deploy: CSDL thật 0 dòng (bản chép 02/12: 0);
 * chỉ DB đã chạy seed / máy thử N160 có. Lượt có dòng `chon_phoi_hop`:
 *   · xoá dòng bước chọn (+ theo dõi / lịch sử / chuông của dòng đó — `donViec`, chuông theo `entity`);
 *   · phương án GVCN bỏ lúc chọn (`khong_chon`) → về lý do hệ thống hồi được (hạn tính lại từ hôm nay);
 *   · `syncSosCoordination` theo mức SOS hiện tại → sinh đủ việc con + hai phần Meeting + việc TVV như lượt mới (N165 áp cho Meeting mới sinh).
 * Rà #2779 P3-6: dọn bản ghi đảo lần chọn (`ghi_dao` loại `chon_phoi_hop`) + lịch sử chọn / hoàn tác / thêm phương án trên việc chính (`viec_giao_lan` 'sos') — mỗi bảng một câu.
 */
import { demoToday, nowNghiepVu } from '../demoConfig.ts';
import { resultOf, kckCuaLuot } from '../fasttrack/attempts.ts';
import { syncSosCoordination } from '../yThuc/phoiHop.ts';
import { donViec } from '../worklist/giaoViec.ts';

export const KHOA_N170 = 'pr_n170_bo_buoc_chon_da_chay';
const KIND_CHON = 'chon_phoi_hop';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrN170(conn: any, applied: string[]): { luot: number; hoi: number } | null {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_coordination_actions')) return null;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N170)) return null;
  const chon = conn.prepare('SELECT id, attempt_id FROM sos_coordination_actions WHERE kind = ?').all(KIND_CHON) as { id: number; attempt_id: number }[];
  let hoi = 0;
  if (chon.length) {
    const ids = chon.map((r) => r.id), A = [...new Set(chon.map((r) => r.attempt_id))];
    donViec('phoi_hop', ids);
    conn.prepare(`DELETE FROM notifications WHERE entity_type = 'sos_coordination_action' AND entity_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
    conn.prepare('DELETE FROM sos_coordination_actions WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(ids));
    hoi = Number(conn.prepare(`UPDATE sos_coordination_actions SET remove_reason_code = 'system_sos_changed', created_at = ?
        WHERE status = 'removed' AND remove_reason_code = 'khong_chon' AND attempt_id IN (SELECT value FROM json_each(?))`).run(nowNghiepVu(), JSON.stringify(A)).changes ?? 0);
    for (const a of conn.prepare('SELECT * FROM assessment_attempts WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(A)) as any[]) {
      if (a.status === 'cancelled') continue;
      const r = resultOf(a);
      syncSosCoordination(a, r.kckDuoi || kckCuaLuot(a) ? 0 : r.sosLevel);
    }
    applied.push(`N170: bỏ bước "Chọn phối hợp" của ${A.length} lượt — sinh đủ việc Phối hợp theo mức SOS (${hoi} phương án bỏ lúc chọn được hồi).`);
  }
  if (co(conn, 'ghi_dao')) conn.prepare('DELETE FROM ghi_dao WHERE loai = ?').run(KIND_CHON);
  if (co(conn, 'viec_giao_lan')) conn.prepare(`DELETE FROM viec_giao_lan WHERE loai = 'sos' AND truong IN ('chon_phoi_hop', 'hoan_tac_chon', 'them_phuong_an')`).run();
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N170, demoToday(), new Date().toISOString());
  return { luot: new Set(chon.map((r) => r.attempt_id)).size, hoi };
}
