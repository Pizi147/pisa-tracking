/**
 * N206 (chủ SP 11/12, N219 A5) — một lần theo dữ liệu, chạy lặp không đổi gì.
 * Q1: bỏ thẻ "Báo Head" (`bao_len_*`) — thẻ đang chờ đóng `tu_dong` có lý do (không xoá: còn ở Đã xử lý). Head xem quá hạn ở Tổng quan.
 * Q2: phần "Kết quả meeting" sinh trước khi Xếp lịch họp xong (N91 cũ) mà CHƯA AI CHẠM (không chữ, không giao / hạn tay, không lịch sử, mô tả, khẩn,
 *     bình luận, việc con) → gỡ cùng người theo dõi; sinh lại khi Xếp lịch xong (`sinhKetQuaMeeting`). Phần đã có dấu người → giữ.
 * Q6: MỘT lần (khoá `KHOA_N206_Q6`, DB dựng mới ghi sẵn) — Case mở chưa mô tả (không `case_issues` vai primary), không PA nào đã chạy, tạo quá 14 ngày
 *     → Thùng rác cùng PA chờ (`xoaCaseThieuMoTa`, Khôi phục được; khoá để Case khôi phục không bị dọn lại lần deploy sau). Bản thật 11/12: 128 Case · 57 PA chờ.
 */
import { xoaCaseThieuMoTa } from '../cases/cases.ts';
import { demoToday } from '../demoConfig.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';
import { addDays, nowIso } from '../util.ts';

export const KHOA_N206_Q6 = 'pr_n206_q6_da_chay';
export const LY_DO_BO_BAO_HEAD = 'Bỏ thẻ Báo Head (N206) — Head xem quá hạn ở Tổng quan';

export function migratePrN206(conn: any, applied: string[]): void {
  donCaseThieuMoTa(conn, applied);
  if (!co(conn, 'yeu_cau_duyet')) return;
  const n = conn.prepare(
    `UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = ?, xu_ly_luc = ? WHERE loai LIKE 'bao\\_len\\_%' ESCAPE '\\' AND trang_thai = 'cho'`,
  ).run(LY_DO_BO_BAO_HEAD, mocNghiepVu()).changes as number;
  if (n) applied.push(`N206 Q1: ${n} thẻ Báo Head đang chờ đã đóng (bỏ thẻ — Head xem quá hạn ở Tổng quan).`);
  if (!co(conn, 'meeting_phan')) return;
  const cham = [['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'], ['viec_ket_qua', 'ref_id'], ['viec_khan', 'ref_id'], ['viec_binh_luan', 'ref_id']]
    .filter(([b]) => co(conn, b)).map(([b, c]) => `AND NOT EXISTS (SELECT 1 FROM ${b} t WHERE t.loai = 'meeting' AND t.${c} = k.id)`).join(' ');
  const ids = (conn.prepare(`SELECT k.id FROM meeting_phan k WHERE k.phan = 'ket_qua' AND k.trang_thai = 'mo' AND k.ket_qua IS NULL AND k.ngay_gio IS NULL
      AND k.xong_luc IS NULL AND k.phu_trach_id IS NULL AND k.han_chon IS NULL
      AND NOT EXISTS (SELECT 1 FROM meeting_phan x WHERE x.phoi_hop_id = k.phoi_hop_id AND x.phan = 'xep_lich' AND x.trang_thai = 'xong') ${cham}
      ${co(conn, 'tasks') ? `AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.cha_loai = 'meeting' AND t.cha_id = k.id)` : ''}`).all() as { id: number }[]).map((r) => r.id);
  if (!ids.length) return;
  const j = JSON.stringify(ids);
  if (co(conn, 'viec_theo_doi')) conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id IN (SELECT value FROM json_each(?))`).run(j);
  conn.prepare(`DELETE FROM meeting_phan WHERE id IN (SELECT value FROM json_each(?))`).run(j);
  applied.push(`N206 Q2: gỡ ${ids.length} phần Kết quả meeting chưa ai chạm (Xếp lịch họp chưa xong) — sinh lại khi xếp lịch: ${j}.`);
}

function donCaseThieuMoTa(conn: any, applied: string[]): void {
  if (!co(conn, 'demo_config') || !co(conn, 'case_issues') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N206_Q6)) return;
  const ngay = demoToday();
  const ids = (conn.prepare(`SELECT sc.id FROM sos_cases sc WHERE sc.status != 'done' AND sc.created_at < ?
      AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
      AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status NOT IN ('planned', 'cancelled')) ORDER BY sc.id`)
    .all(addDays(ngay, -14)) as { id: number }[]).map((r) => r.id);
  const soPa = ids.length ? (conn.prepare(`SELECT COUNT(*) n FROM case_interventions WHERE status = 'planned' AND case_id IN (SELECT value FROM json_each(?))`).get(JSON.stringify(ids)) as any).n : 0;
  for (const id of ids) xoaCaseThieuMoTa(id);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?, ?, ?)').run(KHOA_N206_Q6, ngay, nowIso());
  if (ids.length) applied.push(`N206 Q6: ${ids.length} Case thiếu mô tả tạo trước ${addDays(ngay, -14)} (không PA chạy) vào Thùng rác cùng ${soPa} PA chờ — Khôi phục được: ${JSON.stringify(ids)}.`);
}

const co = (conn: any, bang: string): boolean => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(bang);
