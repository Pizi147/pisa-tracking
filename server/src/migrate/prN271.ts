/**
 * N271 d (chủ SP 18/12) — MỘT lần (khoá `demo_config`, mẫu `prCvLoi`): Case tạm đang mở mà người phụ trách không dạy kỹ năng đó ở lớp em ĐANG học (em đã chuyển lớp,
 * đổi GV khi lượt còn tạm) → GV kỹ năng của lớp đang học (`chuCaseTamTheoLop`, có lịch sử). Sau đó code tự giữ đúng (đổi GV, chuyển lớp, Case tạm mới).
 */
import { chuCaseTamTheoLop } from '../cases/owner.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_N271 = 'pr_n271_chu_case_tam_at';

export function migratePrN271(conn: any, applied: string[]): void {
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N271)) return;
  const n = chuCaseTamTheoLop({ actorId: null, luc: nowIso() });
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N271, nowIso(), nowIso());
  if (n) applied.push(`N271: ${n} Case tạm đổi người phụ trách theo GV kỹ năng lớp đang học (có lịch sử). Một lần.`);
}
