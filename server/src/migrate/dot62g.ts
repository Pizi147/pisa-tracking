/**
 * Đợt 62g (N541, chủ SP 29/12) — MỘT LẦN (khoá `KHOA_DOT62G`; DB mới: `napDuLieuNen` đặt sẵn ''): lượt Mock FT đang kẹt "hết chốt mà còn việc SOS" từ trước bản này về tạm.
 * Bản trước chỉ sinh việc lúc chốt, không rút lúc hết chốt. Cùng hàm rút với lúc chạy (`yThuc/sosVeTam.ts`): việc đã có người ghi, họp đã xếp lịch, Case đã đụng thì giữ.
 * Không đụng lượt mà lúc chạy cũng không xét SOS: HV không còn học, lộ trình đã đóng, lớp đã kết thúc. Nhật ký: số lượt / việc / Case / tin (không tên).
 */
import { demoToday } from '../demoConfig.ts';
import { veTamSos, type LuotVeTam } from '../yThuc/sosVeTam.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { luotChotSaiN134 } from './prN134.ts';

export const KHOA_DOT62G = 'dot62g_sos_ve_tam_da_chay';

/** Lượt sẽ về tạm — CHỈ ĐỌC. */
export function luotKet62g(conn: any): number[] {
  const ids = luotChotSaiN134(conn);
  return ids.length ? (conn.prepare(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id LEFT JOIN learning_cycles y ON y.id = a.cycle_id LEFT JOIN classes c ON c.id = a.class_id
      WHERE a.id IN (SELECT value FROM json_each(?)) AND ${HV_DANG_HOC_SQL('s')} AND COALESCE(y.status, 'active') = 'active' AND c.finished_at IS NULL ORDER BY a.id`)
    .all(JSON.stringify(ids)) as { id: number }[]).map((r) => r.id) : [];
}

export function migrateDot62g(conn: any, applied: string[]): LuotVeTam[] {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'demo_config'`).get() || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_DOT62G)) return [];
  const dem = { chuong: 0 }, ra = veTamSos(conn, luotKet62g(conn), true, dem);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_DOT62G, demoToday(), new Date().toISOString());
  if (ra.length) applied.push(`Đợt 62g: ${ra.length} lượt hết chốt về SOS tạm: rút ${ra.reduce((n, d) => n + d.viecBo.length, 0)} việc chưa ai ghi, ${ra.reduce((n, d) => n + d.caseVeTam.length, 0)} Case về Case tạm, xoá ${dem.chuong} tin chưa đọc.`);
  return ra;
}
