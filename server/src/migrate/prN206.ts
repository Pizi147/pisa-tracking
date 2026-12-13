/**
 * N206 (chủ SP 11/12, N219 A5) — một lần theo dữ liệu, chạy lặp không đổi gì.
 * Q1: bỏ thẻ "Báo Head" (`bao_len_*`) — thẻ đang chờ đóng `tu_dong` có lý do (không xoá: còn ở Đã xử lý). Head xem quá hạn ở Tổng quan.
 * Q2: phần "Kết quả meeting" sinh trước khi Xếp lịch họp xong (N91 cũ) mà CHƯA AI CHẠM (không chữ, không giao / hạn tay, không lịch sử, mô tả, khẩn,
 *     bình luận, việc con) → gỡ cùng người theo dõi; sinh lại khi Xếp lịch xong (`sinhKetQuaMeeting`). Phần đã có dấu người → giữ.
 */
import { mocNghiepVu } from '../duyet/yeuCau.ts';

export const LY_DO_BO_BAO_HEAD = 'Bỏ thẻ Báo Head (N206) — Head xem quá hạn ở Tổng quan';

export function migratePrN206(conn: any, applied: string[]): void {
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

const co = (conn: any, bang: string): boolean => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(bang);
