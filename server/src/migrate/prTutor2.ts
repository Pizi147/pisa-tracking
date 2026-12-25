/**
 * TU2-1 LUAT-KQ-TUTOR (chủ SP 19/11 — `docs/superpowers/specs/2026-11-19-tutor/06-ke-hoach-pr.md` mục 2): CHỈ THÊM, chạy lặp được, không đổi dữ liệu cũ.
 *   · `case_followup_buoi.so_buoi` (số buổi của dòng Tutor, dòng cũ = 1) · `case_followups.buoi_du_kien` ("b" của lần ghi) · `tutors.user_id` + chỉ mục UNIQUE
 *     một phần (dòng danh bạ của một GV) — câu giống hệt `schema.sql`.
 *   (Phần cấp `tutor.view` cho vai CX đã bỏ cùng trang Tutor — N472.)
 * Gọi ngay sau TU-a / TU-b (bảng `tutors` đã có; cột `case_followups` của PR-S2 đã thêm — giữ thứ tự cột như `schema.sql`). Bảng chưa có thì bỏ qua phần đó.
 */
const COT: [bang: string, cot: string, kieu: string][] = [
  ['case_followup_buoi', 'so_buoi', 'INTEGER NOT NULL DEFAULT 1'],
  ['case_followups', 'buoi_du_kien', 'INTEGER'],
  ['tutors', 'user_id', 'INTEGER REFERENCES users(id)'],
];
export const DDL_TUTOR2_CHI_MUC = 'CREATE UNIQUE INDEX IF NOT EXISTS idx_tutors_user ON tutors(user_id) WHERE user_id IS NOT NULL';

export function migratePrTutor2(conn: any, applied: string[]) {
  const coBang = (t: string) => !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  const da: string[] = [];
  for (const [bang, cot, kieu] of COT) {
    if (!coBang(bang) || (conn.prepare('SELECT name FROM pragma_table_info(?)').all(bang) as any[]).some((c) => c.name === cot)) continue;
    conn.exec(`ALTER TABLE ${bang} ADD COLUMN ${cot} ${kieu}`);
    da.push(`${bang}.${cot}`);
  }
  if (coBang('tutors') && !conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_tutors_user'").get()) {
    conn.exec(DDL_TUTOR2_CHI_MUC);
    da.push('chỉ mục tutors(user_id)');
  }
  if (da.length) applied.push(`TU2-1: ${da.join(', ')}. Dữ liệu cũ giữ nguyên.`);
}
