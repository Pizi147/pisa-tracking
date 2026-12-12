/**
 * N207 ① (chủ SP 11/12, PTA đồng ý 12/12): Case cũ còn mở mà người phụ trách là "chủ tạm" (GVCN lớp, không dạy kỹ năng của Case — Case tạo lúc lớp
 * chưa có GV kỹ năng) → GV đúng kỹ năng của lớp (`ganChuCaseThieu`, `CAN_GAN_SQL` = 2). Case đang GIỮ ở GV cũ (N140) không đụng; PA không đụng.
 * Việc đang mở của Case (tính theo người phụ trách) đi theo chủ mới; việc đã xong giữ người lúc xong (`chotTruocDoiNguoi`).
 * Mỗi Case một dòng lịch sử + một dòng nhật ký nguồn "migrate prN207". MỘT lần (khoá `demo_config`, mẫu `prCvLoi`); sau đó ghi phân công tự gán.
 */
import { ganChuCaseThieu } from '../cases/owner.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_N207 = 'pr_n207_chu_tam_case_at';
export const NGUON_PR_N207 = 'migrate prN207';

export function migratePrN207(conn: any, applied: string[]) {
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N207)) return;
  const n = ganChuCaseThieu({ actorId: null, luc: nowIso(), nguon: NGUON_PR_N207 });
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N207, nowIso(), nowIso());
  if (n) applied.push(`N207: ${n} Case đổi người phụ trách sang GV đúng kỹ năng của lớp (có lịch sử, nguồn "${NGUON_PR_N207}"). Một lần.`);
}
