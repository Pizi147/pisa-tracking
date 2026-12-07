/**
 * F09 / N144 (chủ SP 06/12): điểm đầu vào W1 / W2 + Grammar. CHỈ THÊM CỘT — dòng cũ giữ nguyên: W gộp cũ ở `baseline_writing`
 * KHÔNG tự chia thành W1 / W2 (chia một con số không tồn tại là bịa). Chạy lặp được; lần hai không báo gì.
 */
const coCot = (conn: any, bang: string, cot: string) =>
  (conn.prepare('SELECT name FROM pragma_table_info(?)').all(bang) as any[]).some((c) => c.name === cot);

export function migratePrDauVao(conn: any, applied: string[]) {
  const them: [string, string, string][] = [
    ['learning_cycles', 'baseline_writing1', 'REAL'], ['learning_cycles', 'baseline_writing2', 'REAL'], ['learning_cycles', 'baseline_grammar', 'TEXT'],
    ['ban_chup_lo_trinh', 'dau_vao_w1', 'REAL'], ['ban_chup_lo_trinh', 'dau_vao_w2', 'REAL'], ['ban_chup_lo_trinh', 'dau_vao_grammar', 'TEXT'],
  ];
  const moi = them.filter(([b, c]) => !coCot(conn, b, c));
  for (const [b, c, k] of moi) conn.exec(`ALTER TABLE ${b} ADD COLUMN ${c} ${k}`);
  if (moi.length) applied.push(`Điểm đầu vào: thêm ô W1 / W2 / Grammar (${moi.map(([b, c]) => `${b}.${c}`).join(', ')}) — W gộp cũ giữ nguyên.`);
}
