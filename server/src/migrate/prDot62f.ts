/**
 * Đợt 62f (N540 ① ②, chủ SP 29/12): ĐỔI DỮ LIỆU MỘT LẦN theo luật mới.
 * · Hạn: quyết định chuyển lớp chưa xác nhận bàn giao, hạn còn ở phía trước mà từ tuần vào trở đi → Chủ nhật trước tuần vào. Hạn người đặt tay
 *   (`viec_han_lan` của lớp hoặc của HV) và hạn của phiếu vừa Mở lại thì giữ. Chủ nhật đó đã qua → hôm nay + 3 (`hanLenhTinhLai`): không việc nào thành
 *   quá hạn vì migrate. Chỉ đổi hạn muộn hơn hạn luật mới cho lệnh ra HÔM NAY: hạn sớm hơn mốc đó có thể là của quyết định vừa đổi tuần, đúng luật rồi.
 * · Bài sót: Progress, Final, Checkpoint chưa điểm của khoá lớp thường đã đóng vì HV chuyển lớp, chưa tới tuần lúc rời → huỷ "Chuyển lớp" (`BAI_CHUA_TOI_SQL`).
 *   HV kết thúc / dừng học, bài GV đã huỷ tay hết ô: không đụng (PTA chốt 29/12: 8 lượt trên bản chép).
 * Khoá `demo_config`: bài hay hạn người sửa lại sau này không bị đổi nữa; DB mới ghi khoá sẵn.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { hanBanGiaoLenh, hanLenhTinhLai } from '../../../shared/domain/index.ts';
import { writeAudit } from '../platform/audit.ts';
import { huyLuotChuaDiem } from '../fasttrack/mt0.ts';
import { BAI_CHUA_TOI_SQL } from '../classes/luatLoTrinh.ts';

export const KHOA_DOT62F = 'pr_dot62f_roi_lop_thuong_da_chay';

/** Sửa — không khoá (phép kiểm gọi thẳng). Trả id quyết định đã đổi hạn, id bài đã huỷ. */
export function suaDot62f(conn: any): { han: number[]; bai: number[] } {
  const han: number[] = [], homNay = demoToday();
  for (const l of conn.prepare(
    `SELECT l.id, l.student_id, l.ngay_ra_lenh, l.tuan_bat_dau, l.han_gvcn, l.han_gvbm, s.full_name FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id
      WHERE l.trang_thai != 'huy' AND l.xac_nhan_luc IS NULL AND l.han_gvcn >= ? AND l.han_gvcn >= l.tuan_bat_dau AND json_extract(l.tu_dien, '$.moLai') IS NULL
        AND NOT EXISTS (SELECT 1 FROM viec_han_lan h WHERE (h.loai = 'ban_giao' AND h.viec_id = l.lop_nguon_id AND h.luc >= l.tao_luc) OR (h.loai = 'ban_giao_lenh' AND h.viec_id = l.id))
      ORDER BY l.id`,
  ).all(homNay) as any[]) {
    if (l.han_gvcn <= hanBanGiaoLenh({ ngay: homNay, tuanVao: l.tuan_bat_dau }).gvcn) continue;
    const h = hanLenhTinhLai({ ngay: l.ngay_ra_lenh.slice(0, 10), tuanVao: l.tuan_bat_dau, homNay });
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(h, h, l.id);
    writeAudit({ actorUserId: null, action: 'ban_giao.han', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
      before: { lenhId: l.id, han: l.han_gvcn, hanGvbm: l.han_gvbm }, after: { lenhId: l.id, han: h, luat: 'N540' } });
    han.push(l.id);
  }
  const bai = (conn.prepare(
    `SELECT DISTINCT a.id FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NULL AND cy.status = 'completed'
       JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'transferred' AND substr(e.ended_at, 1, 10) = substr(cy.ended_at, 1, 10)
      WHERE ${BAI_CHUA_TOI_SQL('substr(e.ended_at, 1, 10)')}
        AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled') ORDER BY a.id`,
  ).all() as { id: number }[]).map((r) => r.id);
  huyLuotChuaDiem(null, bai, 'Chuyển lớp');
  return { han, bai };
}

export function migratePrDot62f(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_DOT62F)) return;
  const r = suaDot62f(conn);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_DOT62F, demoToday(), nowIso());
  if (r.han.length || r.bai.length) applied.push(`N540: hạn bàn giao theo tuần chuyển ${r.han.length} quyết định (${r.han.join(', ')}); huỷ ${r.bai.length} bài chưa tới của lớp cũ (${r.bai.join(', ')}).`);
}
