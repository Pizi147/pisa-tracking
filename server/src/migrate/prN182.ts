/**
 * N182 (chủ SP 09/12, chọn a): lộ trình đã kết thúc → Case + PA còn mở của nó đóng "Kết thúc lộ trình" (PA "Dừng — kết thúc lộ trình", không vào Hiệu quả PA).
 * ĐỔI DỮ LIỆU MỘT LẦN lúc deploy: Case còn mở mà lộ trình của nó đã `completed` / `abandoned` (không được chuyển sang lộ trình mới — dữ liệu trước luật,
 * hoặc điểm khoá cũ nhập muộn sinh Case trên lộ trình đã đóng; từ N182 không còn sinh: `loTrinhDaDong`). Đi đúng đường Bước tiếp → Lộ trình mới
 * (`closeCasesBySystem` theo lộ trình + `dongPhoiHopLoTrinh`): lịch sử, mốc, Hành trình, nhật ký `case.system_close`. Khoá `demo_config`; DB mới ghi khoá sẵn.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { closeCasesBySystem, dongPhoiHopLoTrinh } from '../cases/systemClose.ts';

export const KHOA_N182 = 'pr_n182_dong_case_lo_trinh_cu_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Trả id Case đã đóng. */
export function dongCaseLoTrinhCu(conn: any): number[] {
  const ds = conn.prepare(
    `SELECT DISTINCT COALESCE(sc.student_id, a.student_id) AS sid, lc.id AS cy
       FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN learning_cycles lc ON lc.id = COALESCE(sc.cycle_id, a.cycle_id)
      WHERE sc.status != 'done' AND lc.status IN ('completed', 'abandoned') ORDER BY sid, cy`,
  ).all() as any[];
  const ngay = demoToday(), dong: number[] = [];
  for (const r of ds) dong.push(...closeCasesBySystem({ actorUserId: null, studentId: r.sid, reason: 'ket_thuc_lo_trinh', on: ngay, cycleIds: [r.cy] }).closedCaseIds);
  dongPhoiHopLoTrinh([...new Set(ds.map((r) => r.cy as number))], ngay);
  return dong;
}

export function migratePrN182(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N182)) return;
  const dong = dongCaseLoTrinhCu(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N182, demoToday(), nowIso());
  if (dong.length) applied.push(`N182: đóng ${dong.length} Case còn mở của lộ trình đã kết thúc — "Kết thúc lộ trình" (Case ${dong.join(', ')}).`);
}
