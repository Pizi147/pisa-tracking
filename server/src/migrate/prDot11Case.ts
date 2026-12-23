import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { kckCuaLuot, resultOf } from '../fasttrack/attempts.ts';
import { dongViecLuotCu } from '../yThuc/phoiHop.ts';

const thieu = (conn: any, bang: string, ten: string) => {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('${bang}')`).all() as any[]).map((r) => r.name);
  return cot.length > 0 && !cot.includes(ten);
};

/**
 * Đợt 11 (N331): `case_interventions.moc_tu_luot` = lượt MT mà mốc quy chế của PA tính theo. PA cũ để NULL (vẫn theo mốc opened / repeat). Chạy lặp không
 * làm gì; khớp `schema.sql`.
 */
export function themCotPrDot11Case(conn: any, applied: string[]) {
  if (!thieu(conn, 'case_interventions', 'moc_tu_luot')) return;
  conn.exec('ALTER TABLE case_interventions ADD COLUMN moc_tu_luot INTEGER REFERENCES assessment_attempts(id)');
  applied.push('N331: thêm case_interventions.moc_tu_luot.');
}

/** Việc 7: `case_followups.mini_test_id` + đánh dấu lần ghi cũ, CÙNG một bước (một lần, lúc cột vừa thêm). Chạy SAU `migratePrMiniTestCau`: đánh dấu đọc `mini_test.khong_lam`. */
export function themCotMiniTestLanGhi(conn: any, applied: string[]) {
  if (!thieu(conn, 'case_followups', 'mini_test_id')) return;
  conn.exec('ALTER TABLE case_followups ADD COLUMN mini_test_id INTEGER');
  applied.push(`Đợt 11 · Việc 7: thêm case_followups.mini_test_id (${danhDauMiniTestCu(conn)} lần ghi cũ có Mini Test).`);
}

/** Lần ghi cũ đã ghi Mini Test = lần ghi cuối ĐẦU TIÊN của bộ (trước Việc 7 một lần ghi khép cả bộ, các dòng sau là bản chép). Chỉ gọi lúc thêm cột. */
export function danhDauMiniTestCu(conn: any): number {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mini_test'").get()) return 0;
  return conn.prepare(`UPDATE case_followups SET mini_test_id = (SELECT m.id FROM case_interventions iv JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro WHERE iv.id = case_followups.intervention_id)
    WHERE mini_test_id IS NULL AND id IN (SELECT MIN(f.id) FROM mini_test m JOIN case_interventions iv ON iv.nhom_bo_tro = m.nhom_bo_tro AND iv.kind = 'bo_tro_mien_phi'
      JOIN case_followups f ON f.intervention_id = iv.id AND f.next_step = 'complete' WHERE m.ty_le IS NOT NULL OR m.khong_lam IS NOT NULL GROUP BY m.id)`).run().changes as number;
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

/**
 * Đợt 12: PA quy chế cũ "đến MT kế" ghi trước mốc trượt lại của CHÍNH lượt sinh ra nó vài chục ms, `moc_tu_luot` trống → đang tính theo lượt trước (lùi một MT).
 * Điền lượt của mốc đó, chỉ khi nó SAU lượt đang tính (cùng cách `mtKeTheoPa`) — mốc MT cũ nhập điểm muộn thì giữ. Hạn đã lưu không đổi; điền rồi thì không xét lại.
 */
export function migratePaCuMocLuot(conn: any, applied: string[]) {
  const ds = conn.prepare(`SELECT iv.id, m.attempt_id AS luot FROM case_interventions iv
      JOIN case_milestones m ON m.case_id = iv.case_id AND m.kind = 'repeat' AND m.attempt_id IS NOT NULL
       AND m.created_at > iv.created_at AND (julianday(m.created_at) - julianday(iv.created_at)) * 86400 < 5
     WHERE iv.preset = 1 AND iv.moc_tu_luot IS NULL AND iv.moc_quy_che = 'until_next_mt'
       AND m.attempt_no > COALESCE(
            (SELECT x.attempt_no FROM case_milestones x WHERE x.case_id = iv.case_id AND x.kind IN ('opened', 'repeat') AND x.attempt_no IS NOT NULL AND x.created_at <= iv.created_at
              ORDER BY x.created_at DESC, x.id DESC LIMIT 1),
            (SELECT x.attempt_no FROM case_milestones x WHERE x.case_id = iv.case_id AND x.kind IN ('opened', 'repeat') AND x.attempt_no IS NOT NULL ORDER BY x.created_at, x.id LIMIT 1))`).all() as any[];
  if (!ds.length) return;
  const ghi = conn.prepare('UPDATE case_interventions SET moc_tu_luot = ? WHERE id = ?');
  for (const d of ds) ghi.run(d.luot, d.id);
  applied.push(`Đợt 12: ${ds.length} phương án cũ tính "đến MT kế" theo đúng lượt sinh ra nó (hạn đã lưu giữ nguyên).`);
}
