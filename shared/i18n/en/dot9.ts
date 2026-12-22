/** Đợt 9 (22/12, N322 · N323 · N328 · N329). Khoá = chữ Việt. */
export const EN_DOT9 = {
  'Nhận xét GV': 'Teacher comments',
  'Lớp ở tuần cuối': 'Class is in its last week',
  'Thi tuần': 'Test week',
  'Chọn tuần Test': 'Choose the test week',
  '{x} — chọn tuần Test khác.': '{x} — choose another test week.',
  'Tuần Test không hợp lệ.': 'Invalid test week.',
  'Tuần Test chưa tới — chọn tuần này trở về trước.': 'That test week has not come yet — choose this week or earlier.',
  'đang có {n} vi phạm cần xử lý': (b: Record<string, unknown>) => `${b.n} open ${Number(b.n) === 1 ? 'incident' : 'incidents'} to act on`,
  'giữ ở {tuan}, {trung} đã có {mt}': 'kept in {tuan}, {trung} already has {mt}',
} as const;
