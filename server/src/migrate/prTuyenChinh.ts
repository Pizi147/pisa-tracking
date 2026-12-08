/**
 * S3 D1 (PTA 09/12): việc chính của tuyến máy tạo (L30 Chuyển lớp · L31 Đổi GV · L32 · L34) là một dòng `tasks` — nối với tuyến bằng `tuyen_loai` / `tuyen_khoa`.
 * CHỈ THÊM CỘT + chỉ mục một phần (dòng cũ NULL, không đổi dữ liệu); khớp `schema.sql`; chạy lặp được, lần hai không báo gì.
 */
export function migratePrTuyenChinh(conn: any, applied: string[]) {
  /* Tự xong / mở lại đọc lý do đổi tiến độ GẦN NHẤT của việc — bảng lịch sử chưa có chỉ mục theo việc (đọc lịch sử panel cũng quét cả bảng). */
  conn.exec('CREATE INDEX IF NOT EXISTS idx_task_history_task ON task_history(task_id)');
  const cot = new Set((conn.prepare('PRAGMA table_info(tasks)').all() as { name: string }[]).map((c) => c.name));
  if (cot.has('tuyen_loai')) return;
  conn.exec(`ALTER TABLE tasks ADD COLUMN tuyen_loai TEXT;
ALTER TABLE tasks ADD COLUMN tuyen_khoa INTEGER;
CREATE INDEX IF NOT EXISTS idx_task_tuyen ON tasks(tuyen_loai, tuyen_khoa) WHERE tuyen_loai IS NOT NULL;`);
  applied.push('S3 D1: tasks thêm tuyen_loai, tuyen_khoa (việc chính của tuyến Chuyển lớp / Đổi GV / HV mới). Dữ liệu cũ giữ nguyên.');
}
