/**
 * N206 (chủ SP 11/12, N219 A5) — một lần theo dữ liệu, chạy lặp không đổi gì.
 * Q1: bỏ thẻ "Báo Head" (`bao_len_*`) — thẻ đang chờ đóng `tu_dong` có lý do (không xoá: còn ở Đã xử lý). Head xem quá hạn ở Tổng quan.
 * Q2: phần "Kết quả meeting" sinh trước khi Xếp lịch họp xong (N91 cũ) mà CHƯA AI CHẠM (không chữ, không giao / hạn tay, không lịch sử, mô tả, khẩn,
 *     bình luận, việc con) → gỡ cùng người theo dõi; sinh lại khi Xếp lịch xong (`sinhKetQuaMeeting`). Phần đã có dấu người → giữ. MỘT lần (khoá `KHOA_N206_Q2`,
 *     rà PTA #2914 (2)): phần sinh SAU deploy mà Hoàn tác Xếp lịch cố ý giữ (`moLaiPhanMeeting`) không bị gỡ lần deploy sau.
 * Q6: MỘT lần (khoá `KHOA_N206_Q6`, DB dựng mới ghi sẵn) — Case mở chưa mô tả (không `case_issues` vai primary), không PA nào đã chạy, tạo quá 14 ngày
 *     → Thùng rác cùng PA chờ (`xoaCaseThieuMoTa`, Khôi phục được; khoá để Case khôi phục không bị dọn lại lần deploy sau). Bản thật 11/12: 128 Case · 57 PA chờ.
 * N219 A5 dọn (N217, khuôn A2 đường 1): MỘT lần (khoá `KHOA_N219_CHU_LUOT_CU`) — `traChuCaseLuotCu`.
 */
import { ngayTheoGioVN } from '../../../shared/domain/index.ts';
import { xoaCaseThieuMoTa } from '../cases/cases.ts';
import { LOAI_GIU_SQL } from '../cases/hanChuyenLop.ts';
import { suggestCaseOwner } from '../cases/owner.ts';
import { demoToday } from '../demoConfig.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';
import { addDays, nowIso } from '../util.ts';

export const KHOA_N206_Q2 = 'pr_n206_q2_da_chay';
export const KHOA_N206_Q6 = 'pr_n206_q6_da_chay';
export const KHOA_N219_CHU_LUOT_CU = 'pr_n219_chu_luot_cu_da_chay';
export const LY_DO_BO_BAO_HEAD = 'Bỏ thẻ Báo Head (N206) — Head xem quá hạn ở Tổng quan';

export function migratePrN206(conn: any, applied: string[]): void {
  donCaseThieuMoTa(conn, applied);
  traChuCaseLuotCu(conn, applied);
  if (!co(conn, 'yeu_cau_duyet')) return;
  const n = conn.prepare(
    `UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = ?, xu_ly_luc = ? WHERE loai LIKE 'bao\\_len\\_%' ESCAPE '\\' AND trang_thai = 'cho'`,
  ).run(LY_DO_BO_BAO_HEAD, mocNghiepVu()).changes as number;
  if (n) applied.push(`N206 Q1: ${n} thẻ Báo Head đang chờ đã đóng (bỏ thẻ — Head xem quá hạn ở Tổng quan).`);
  goKetQuaMeetingChuaCham(conn, applied);
}

function goKetQuaMeetingChuaCham(conn: any, applied: string[]): void {
  if (!co(conn, 'meeting_phan') || !co(conn, 'demo_config') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N206_Q2)) return;
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?, ?, ?)').run(KHOA_N206_Q2, demoToday(), nowIso());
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

/**
 * N219 A5 dọn (N217 · A2 đường 1, thay N83 "lớp đang học"): Case mở sinh từ lượt lớp HV đã RỜI, từ ngày rời trở đi (code N83 cũ giao GV lớp mới), chủ khác
 * người giữ phần đó ở lớp cũ lúc rời (`suggestCaseOwner` có HV) → về người đó. Bỏ qua: Case đổi chủ tay, Case đang giữ chờ chuyển (N140). Không đổi hạn, không
 * chuông (dữ liệu cũ); một dòng lịch sử, người NULL. Khoá: chủ đổi đúng luật sau này (N140 thả) không bị trả ngược lần deploy sau. Bản chép 11/12: 1 Case.
 * (Case "bàn giao khi chuyển lớp" trước N140: 28 Case mở khác GV cũ, cả 28 đã xong kỳ cuối của GV cũ — đúng luật N140, không trả.)
 */
function traChuCaseLuotCu(conn: any, applied: string[]): void {
  if (!co(conn, 'demo_config') || !co(conn, 'viec_han_lan') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N219_CHU_LUOT_CU)) return;
  const luc = nowIso();
  const rows = conn.prepare(`SELECT sc.id, sc.owner_user_id AS cu, sc.category, sc.created_at, a.class_id AS lop, COALESCE(sc.student_id, a.student_id) AS sid, e.ended_at AS roi
      FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
      JOIN enrollments e ON e.id = (SELECT MAX(e2.id) FROM enrollments e2 WHERE e2.student_id = COALESCE(sc.student_id, a.student_id) AND e2.class_id = a.class_id)
     WHERE sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL AND e.status NOT IN ('active', 'paused') AND e.ended_at IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM sos_case_history h WHERE h.case_id = sc.id AND h.field IN ('owner_user_id', 'owner') AND h.actor_user_id IS NOT NULL
             AND COALESCE(h.old_value, '') != COALESCE(h.new_value, ''))
       AND NOT EXISTS (SELECT 1 FROM viec_han_lan hl WHERE hl.viec_id = sc.id AND hl.loai IN ${LOAI_GIU_SQL})`).all() as any[];
  const doi: number[] = [];
  for (const r of rows) {
    if ((ngayTheoGioVN(String(r.created_at)) ?? String(r.created_at).slice(0, 10)) < (ngayTheoGioVN(String(r.roi)) ?? String(r.roi).slice(0, 10))) continue;   // rà PTA #2914 (5): cả hai ngày giờ VN   // Case có trước ngày rời: luồng chuyển lớp (N140)
    const dung = suggestCaseOwner({ classId: r.lop, category: r.category ?? null, studentId: r.sid });
    if (dung == null || dung === r.cu) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id = ?').run(dung, luc, r.id, r.cu).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, NULL, ?)`).run(r.id, String(r.cu), String(dung), luc);
    doi.push(r.id);
  }
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?, ?, ?)').run(KHOA_N219_CHU_LUOT_CU, demoToday(), luc);
  if (doi.length) applied.push(`N219 A5 (N217): ${doi.length} Case sinh từ lượt lớp HV đã rời → chủ = người giữ phần đó ở lớp cũ: ${JSON.stringify(doi)}.`);
}

const co = (conn: any, bang: string): boolean => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(bang);
