/**
 * PR Theo dõi việc chấm / Báo cáo PH / Case (PTA 02/12): bảng phụ `viec_khoa` cấp id cho việc tính khi đọc (khoá Công việc) — người theo dõi + Nhật ký
 * (`viec_theo_doi` / `viec_giao_lan`) gắn vào id này. Chạy lặp không đổi, khớp `schema.sql`, chỉ THÊM.
 */
import { BANG_VIEC_KHOA } from '../worklist/theoDoiViec.ts';

export function migratePrTheoDoiViec(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'users'`).get()) return;
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'uq_viec_khoa'`).get()) return;
  conn.exec(BANG_VIEC_KHOA);
  applied.push('Theo dõi việc: bảng viec_khoa (id cho việc chấm / Báo cáo PH).');
}
