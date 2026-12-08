import { nowIso } from '../util.ts';
import { bandWriting, roundToHalf } from '../../../shared/domain/index.ts';

/**
 * N169 (chủ SP 08/12, PTA chốt): đổi band Writing sang làm tròn xuống. Lần đầu chạy trên một database, CHỤP W1 / W2 của mọi lượt Mock mà hai cách tròn
 * cho ra W KHÁC nhau → `demo_config` (JSON `{ "<attemptId>": [w1, w2] }`, chạy lặp không đổi). Lượt còn đúng W1 / W2 đã chụp = lượt cũ: Phối hợp SOS + Case SOS
 * xét theo W tròn cũ (`ketQuaWCu`) — không sinh / xoá việc chỉ vì đổi cách tròn; sửa ghi chú / ngày không đổi gì. Nhập W1 / W2 khác → theo luật mới.
 * Mốc bền theo GIÁ TRỊ, không theo `entered_at` (lưu ô nào cũng ghi lại `entered_at`). DB mới (`napDuLieuNen`) đặt sẵn '' = không lượt cũ.
 */
export const KHOA_N169 = 'pr_n169_w_tron_xuong_tu';

/** W tròn cũ (gần nhất) — null khi trùng W tròn mới (không cần nhớ). */
export const wTronCu = (w1: number, w2: number): number | null => { const cu = roundToHalf((w1 + w2 * 2) / 3); return cu === bandWriting(w1, w2) ? null : cu; };

export function migratePrN169(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N169)) return;
  const chup: Record<string, [number, number]> = {};
  for (const r of conn.prepare(`SELECT w1.attempt_id AS id, w1.band AS w1, w2.band AS w2 FROM assessment_scores w1
      JOIN assessment_scores w2 ON w2.attempt_id = w1.attempt_id AND w2.skill = 'writing2' AND w2.band IS NOT NULL
      JOIN assessment_attempts a ON a.id = w1.attempt_id AND a.kind = 'mock'
     WHERE w1.skill = 'writing1' AND w1.band IS NOT NULL`).all() as any[]) {
    if (wTronCu(r.w1, r.w2) !== null) chup[r.id] = [r.w1, r.w2];
  }
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N169, JSON.stringify(chup), nowIso());
  applied.push(`N169: chụp W1 / W2 của ${Object.keys(chup).length} lượt Mock có W đổi khi làm tròn xuống — Phối hợp / Case SOS của các lượt đó giữ theo W cũ. Dữ liệu điểm giữ nguyên.`);
}
