/**
 * N219 A4 (N216, chủ SP 13/12): lộ trình đang Học tiếp chọn TRƯỚC bản sửa — Case / PA ẩn chờ Bước tiếp hiện lại với hạn gốc (quá hạn ngay). Một lần (khoá `demo_config`):
 * hạn việc còn mở tính lại từ ngày chọn Học tiếp (`thi_that_lich_su.chon_luc`) như đường chọn mới (`datLaiHanKhiHocTiep`: chỉ dài hơn, người giữ giữ nguyên),
 * ghi `hanLuc` vào `buoc_tiep_json` để Hoàn tác Học tiếp trả hạn cũ. Lộ trình đã có `hanLuc` (chọn sau bản sửa) bỏ qua.
 */
import { datLaiHanKhiHocTiep } from '../cases/hanChuyenLop.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';

export const KHOA_N219_HAN_HOC_TIEP = 'pr_n219_han_hoc_tiep';

export function migrateN219HanHocTiep(conn: any, applied: string[]) {
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N219_HAN_HOC_TIEP)) return;
  const ds = conn.prepare(`SELECT c.id, c.student_id, c.buoc_tiep_json, h.chon_luc FROM learning_cycles c
      JOIN thi_that_lich_su h ON h.id = json_extract(c.buoc_tiep_json, '$.hocTiep')
    WHERE c.buoc_tiep = 'hoc_tiep' AND json_extract(c.buoc_tiep_json, '$.hanLuc') IS NULL`).all() as any[];
  const ra: string[] = [];
  for (const c of ds) {
    const luc = nowIso();
    const n = datLaiHanKhiHocTiep(c.student_id, c.id, String(c.chon_luc).slice(0, 10), null, luc);
    if (!n) continue;
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(buoc_tiep_json, '$.hanLuc', ?) WHERE id = ?`).run(luc, c.id);
    ra.push(`lộ trình ${c.id}: ${n} việc`);
  }
  if (!ra.length) return;   // không có gì → không ghi khoá (chạy lặp không đổi dòng); quét lại rẻ
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N219_HAN_HOC_TIEP, demoToday(), nowIso());
  applied.push(`N219 A4: hạn Case / PA của lộ trình đang Học tiếp tính lại từ ngày chọn — ${ra.join('; ')} (nhật ký viec_han_lan hoc_tiep:*).`);
}
