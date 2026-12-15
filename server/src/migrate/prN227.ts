import { dongChuyenLop, dongLoTrinh, noiDong } from '../worklist/tuyenLe.ts';
import { GV_CHINH_SQL } from '../classes/lienPhongBan.ts';
import { demoToday } from '../demoConfig.ts';

/**
 * N227 ③ (chủ SP duyệt 17/12): việc tuyến Lộ trình mới / Quay lại học CÒN MỞ (việc chính + việc con còn mở) — mô tả theo dữ liệu hiện tại.
 *  · Mô tả còn nguyên chữ máy ghi trước PR (`**Tên** · Lớp` + "- Bắt đầu từ dd/mm/yyyy" [+ "- Lý do: …"], Lộ trình mới) → viết lại đủ trường như đường mới
 *    (`**Tên**` + `dongLoTrinh`: lộ trình · Target · "Lớp: {lớp} · bắt đầu W…" · lý do).
 *  · Mô tả khác mẫu đó (người dùng đã sửa tay, hoặc đã là chữ mới) → KHÔNG ghi đè, chỉ nối dòng còn thiếu.
 *  · Em đã chuyển lớp sau khi việc tạo (ghi danh tạo sau việc) → mỗi lần một dòng "Chuyển sang {lớp} từ {W…}" + Liên quan (`class_id`) = lớp đang học;
 *    việc con "GVCN nhận thông tin" còn mở → Phụ trách = GVCN lớp đang học (PTA 17/12, như `noiChuyenLopTuyenLe`; không chuông khi migrate).
 *    ponytail: lớp đang học chưa có GVCN → giữ người cũ (đường sống chuyển cho Head); cần Head thì gọi `phuTrachChinh`.
 * Chạy lặp: chữ mới không khớp mẫu cũ, dòng đã có không nối lại, lớp đã đúng → không đổi gì.
 */
const MAU_CU = /^\*\*(.+)\*\* · (.+)\n- Bắt đầu từ (\d\d)\/(\d\d)\/(\d{4})(?:\n- Lý do: ([\s\S]*))?$/;

export function migratePrN227(conn: any, applied: string[]): void {
  if (!(conn.prepare(`SELECT 1 FROM pragma_table_info('tasks') WHERE name = 'tuyen_loai'`).get())) return;
  const ds = conn.prepare(`SELECT t.id, t.note, t.class_id, t.created_at, t.assignee_user_id AS u, t.parent_task_id IS NOT NULL AND t.title LIKE 'GVCN nhận thông tin%' AS la_gvcn, v.tuyen_loai AS loai, v.tuyen_khoa AS khoa, ts.student_id AS sid,
      (SELECT e.class_id FROM enrollments e WHERE e.student_id = ts.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop
    FROM tasks v JOIN task_students ts ON ts.task_id = v.id JOIN tasks t ON (t.id = v.id OR t.parent_task_id = v.id) AND t.progress NOT IN ('done', 'stopped')
    WHERE v.tuyen_loai IN ('lo_trinh_moi', 'quay_lai') AND v.progress NOT IN ('done', 'stopped') ORDER BY t.id`).all() as
    { id: number; note: string | null; class_id: number | null; created_at: string; u: number | null; la_gvcn: number; loai: 'lo_trinh_moi' | 'quay_lai'; khoa: number; sid: number; lop: number | null }[];
  const chuyen = conn.prepare(`SELECT c.code, e.started_at FROM enrollments e JOIN classes c ON c.id = e.class_id
    WHERE e.student_id = ? AND e.created_at > ? AND e.status IN ('active', 'transferred', 'completed', 'paused') ORDER BY e.id`);
  const ghi = conn.prepare('UPDATE tasks SET note = ?, class_id = ?, assignee_user_id = ? WHERE id = ?');
  const gvcnLop = conn.prepare(`SELECT ${GV_CHINH_SQL('?1')} AS gv`);
  const homNay = demoToday();
  let vietLai = 0, noi = 0;
  for (const r of ds) {
    let note = r.note ?? '';
    const m = r.loai === 'lo_trinh_moi' ? MAU_CU.exec(note) : null;
    if (m) note = [`**${m[1]}**`, ...dongLoTrinh(conn, 'lo_trinh_moi', r.khoa, { ngay: `${m[5]}-${m[4]}-${m[3]}`, lyDo: m[6] ?? null, lop: m[2] })].join('\n');   // lớp ở đầu cũ → dòng "Lớp: …"
    const daChuyen = chuyen.all(r.sid, r.created_at) as { code: string; started_at: string }[];
    for (const e of daChuyen) note = noiDong(note, dongChuyenLop(e.code, e.started_at));
    const lop = r.lop ?? r.class_id;
    const gv = r.la_gvcn && daChuyen.length && r.lop ? gvcnLop.get(r.lop, homNay)?.gv as string | null : null;
    const nguoi = gv ? (JSON.parse(gv) as [number, string])[0] : r.u;
    if (note === (r.note ?? '') && lop === r.class_id && nguoi === r.u) continue;
    ghi.run(note, lop, nguoi, r.id);
    if (m) vietLai++; else noi++;
  }
  if (vietLai + noi) applied.push(`N227: việc Lộ trình mới / Quay lại học còn mở — viết lại mô tả ${vietLai} việc, nối dòng chuyển lớp / đổi Liên quan ${noi} việc.`);
}
