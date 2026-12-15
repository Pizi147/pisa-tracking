/**
 * N204 H1 (chủ SP 11/12) — việc chính "Chuyển lớp · {HV}" (mỗi lệnh một việc, S3 D1) gom về MỘT khung mỗi LẦN chuyển (lớp nguồn × ngày ra lệnh).
 * Mỗi lô còn > 1 việc chính: giữ việc id nhỏ nhất; việc con của việc thừa chuyển sang khung; việc thừa không có dấu vết người (lịch sử, theo dõi, bình luận, tên ghi đè,
 * mô tả / kết quả, Case, cập nhật) → xoá; có → Dừng hẳn kèm lý do. Rồi đồng bộ tên + HV + trạng thái khung theo lô (`dongBoKhungChuyenLop`).
 * Chạy lặp: lô đã một khung → không đổi gì. Dữ liệu thật 11/12: 2 lô (1 + 14 việc), không việc nào có dấu vết → 13 việc xoá, 2 khung.
 */
import { dongBoKhungChuyenLop } from '../classes/lienPhongBan.ts';

export const LY_DO_GOP_N204 = 'Gộp vào việc chính chung của lần chuyển lớp';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
const J = '(SELECT value FROM json_each(?))';

/** Việc chính thừa theo lô: [giữ, thừa…] — CHỈ ĐỌC (phép kiểm + đếm trước khi chạy). */
export function loThuaN204(conn: any): { giu: number; thua: number[]; lenh: number }[] {
  const rows = conn.prepare(`SELECT t.id, l.id AS lenh, l.lop_nguon_id || ':' || l.ngay_ra_lenh AS lo FROM tasks t JOIN lenh_chuyen_lop l ON l.id = t.tuyen_khoa
    WHERE t.tuyen_loai = 'chuyen_lop' ORDER BY t.id`).all() as { id: number; lenh: number; lo: string }[];
  const theo = new Map<string, typeof rows>();
  for (const r of rows) (theo.get(r.lo) ?? theo.set(r.lo, []).get(r.lo)!).push(r);
  return [...theo.values()].filter((ds) => ds.length > 1).map((ds) => ({ giu: ds[0].id, thua: ds.slice(1).map((r) => r.id), lenh: ds[0].lenh }));
}

export function migratePrN204Khung(conn: any, applied: string[]): void {
  if (!co(conn, 'tasks') || !(conn.prepare('PRAGMA table_info(tasks)').all() as { name: string }[]).some((c) => c.name === 'tuyen_loai')) return;
  const lo = loThuaN204(conn);
  if (!lo.length) return;
  let xoa = 0, dung = 0;
  const vet = [['task_history', 'task_id'], ['task_followers', 'task_id'], ['task_updates', 'task_id'], ['task_case_links', 'task_id'], ['unit_report_task_links', 'task_id']]
    .filter(([b]) => co(conn, b)).map(([b, c]) => `EXISTS (SELECT 1 FROM ${b} x WHERE x.${c} = t.id)`)
    .concat(['viec_theo_doi', 'viec_giao_lan', 'viec_binh_luan', 'viec_ten', 'viec_mo_ta', 'viec_ket_qua'].filter((b) => co(conn, b))
      .map((b) => `EXISTS (SELECT 1 FROM ${b} x WHERE x.loai = 'van_hanh' AND x.ref_id = t.id)`))
    .concat(['EXISTS (SELECT 1 FROM tasks x WHERE x.lap_goc_id = t.id)']).join(' OR ');
  const luc = new Date().toISOString();
  for (const { giu, thua } of lo) {
    conn.prepare(`UPDATE tasks SET parent_task_id = ? WHERE parent_task_id IN ${J}`).run(giu, JSON.stringify(thua));
    const coVet = new Set((conn.prepare(`SELECT t.id FROM tasks t WHERE t.id IN ${J} AND (${vet})`).all(JSON.stringify(thua)) as { id: number }[]).map((r) => r.id));
    const bo = thua.filter((id) => !coVet.has(id));
    if (bo.length) {
      conn.prepare(`DELETE FROM task_students WHERE task_id IN ${J}`).run(JSON.stringify(bo));
      if (co(conn, 'notifications')) conn.prepare(`DELETE FROM notifications WHERE entity_type = 'task' AND entity_id IN ${J}`).run(JSON.stringify(bo));
      conn.prepare(`DELETE FROM tasks WHERE id IN ${J}`).run(JSON.stringify(bo));
    }
    const giuVet = thua.filter((id) => coVet.has(id));
    /* Việc có dấu vết người: Dừng hẳn, bỏ khoá tuyến (không còn là khung của lô — nhật ký giữ). */
    if (giuVet.length) conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = ?, tuyen_loai = NULL, tuyen_khoa = NULL, updated_at = ? WHERE id IN ${J}`)
      .run(LY_DO_GOP_N204, luc, JSON.stringify(giuVet));
    xoa += bo.length; dung += giuVet.length;
  }
  dongBoKhungChuyenLop(lo.map((x) => x.lenh));
  applied.push(`N204 H1: việc chính Chuyển lớp gom về một khung mỗi lần chuyển — ${lo.length} lần chuyển, xoá ${xoa} việc thừa (không dấu vết), dừng ${dung} (có dấu vết).`);
}
