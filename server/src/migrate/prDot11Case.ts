import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { kckCuaLuot, resultOf } from '../fasttrack/attempts.ts';
import { dongViecLuotCu } from '../yThuc/phoiHop.ts';

/**
 * Đợt 11 (N331): `case_interventions.moc_tu_luot` = lượt MT mà mốc quy chế của PA tính theo. PA cũ để NULL (vẫn theo mốc opened / repeat). Chạy lặp không
 * làm gì; khớp `schema.sql`.
 */
export function themCotPrDot11Case(conn: any, applied: string[]) {
  const cot = (conn.prepare("SELECT name FROM pragma_table_info('case_interventions')").all() as any[]).map((r) => r.name);
  if (!cot.length || cot.includes('moc_tu_luot')) return;
  conn.exec('ALTER TABLE case_interventions ADD COLUMN moc_tu_luot INTEGER REFERENCES assessment_attempts(id)');
  applied.push('N331: thêm case_interventions.moc_tu_luot.');
}

export const KHOA_THAY_MT = 'n331_dong_viec_mt_cu_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Lượt Mock MỚI NHẤT đã chốt của mỗi HV còn việc phối hợp chờ ở lượt cũ hơn → `dongViecLuotCu`, cùng điều kiện
 *  lúc lưu điểm: lượt đó còn SOS, hoặc đủ điểm mà không SOS. */
export function dongViecMtCu(conn: any): { hv: number[]; viec: number } {
  const luot = conn.prepare(
    `SELECT a.* FROM assessment_attempts a WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
        AND a.student_id IN (SELECT x.student_id FROM sos_coordination_actions x WHERE x.status = 'pending')
      ORDER BY a.student_id, COALESCE(a.cycle_id, 0) DESC, a.attempt_no DESC`,
  ).all() as any[];
  const xet = new Set<number>(), hv: number[] = [];
  let viec = 0;
  for (const a of luot) {
    if (xet.has(a.student_id)) continue;
    const r = resultOf(a);
    if (!r.chot) continue;
    xet.add(a.student_id);
    const muc = kckCuaLuot(a) ? 0 : r.sosLevel;
    if (!(muc || (r.complete && muc === 0))) continue;
    const dong = dongViecLuotCu(a);
    if (dong.length) { hv.push(a.student_id); viec += dong.length; }
  }
  return { hv, viec };
}

/** N331: MỘT LẦN lúc lên bản — việc phối hợp chưa làm của MT cũ khi HV đã có MT mới chốt (khoá `demo_config`; Khôi phục tay sau đó không bị đóng lại). */
export function migratePrDot11Case(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_THAY_MT)) return;
  const { hv, viec } = dongViecMtCu(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_THAY_MT, demoToday(), nowIso());
  if (viec) applied.push(`N331: đóng ${viec} việc phối hợp của MT cũ ở ${hv.length} HV — "Thay bởi MTn".`);
}
