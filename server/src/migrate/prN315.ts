/**
 * N315 (chủ SP 21/12): HV lớp thường chuyển lớp giữa khoá TRƯỚC bản sửa — lượt Progress / Final chưa điểm đi theo HV còn mang tuần của lớp cũ.
 * ĐỔI DỮ LIỆU MỘT LẦN lúc deploy: lượt `planned` chưa điểm, lộ trình lớp thường đang chạy, `class_id` = lớp đang học, có từ TRƯỚC ngày vào lớp đó, HV có ghi danh
 * chuyển giữa khoá (`chuyen_lop`) trong lộ trình → `theoLopMoiKhiChuyen` với ngày = ngày vào lớp (như bản sửa đã làm lúc chuyển). Lượt đã đúng tuần mốc không đổi.
 * Khoá `demo_config` (Head dời tay sau này không bị kéo lại); DB mới ghi khoá sẵn.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { theoLopMoiKhiChuyen } from '../normal/regular.ts';

export const KHOA_N315 = 'pr_n315_luot_theo_lop_moi_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Trả id đã dời / đã huỷ. */
export function luotTheoLopMoi(conn: any): { doi: number[]; huy: number[] } {
  const ds = conn.prepare(
    `SELECT a.id, e.class_id lop, e.started_at ngay FROM assessment_attempts a
       JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NULL AND cy.status = 'active'
       JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' AND e.class_id = a.class_id
      WHERE a.kind IN ('progress', 'final') AND a.status = 'planned' AND a.created_at < e.started_at
        AND EXISTS (SELECT 1 FROM enrollments t WHERE t.student_id = a.student_id AND t.status = 'transferred' AND t.end_kind = 'chuyen_lop'
          AND t.ended_at >= substr(cy.started_at, 1, 10))
      ORDER BY a.id`,
  ).all() as any[];
  const nhom = new Map<string, number[]>();
  for (const r of ds) (nhom.get(`${r.lop}|${r.ngay}`) ?? nhom.set(`${r.lop}|${r.ngay}`, []).get(`${r.lop}|${r.ngay}`)!).push(r.id);
  const ra = { doi: [] as number[], huy: [] as number[] };
  for (const [k, ids] of nhom) {
    const [lop, ngay] = k.split('|');
    const r = theoLopMoiKhiChuyen(ids, Number(lop), ngay, null);
    ra.doi.push(...r.doi); ra.huy.push(...r.huy);
  }
  return ra;
}

export function migratePrN315(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N315)) return;
  const r = luotTheoLopMoi(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N315, demoToday(), nowIso());
  if (r.doi.length || r.huy.length) applied.push(`N315: lượt Test chưa điểm của HV đã chuyển lớp giữa khoá theo lớp mới — dời ${r.doi.length} (${r.doi.join(', ')}), huỷ ${r.huy.length} (${r.huy.join(', ')}).`);
}
