/** Đợt 85 (chạy lặp được): chỉ mục thông báo theo đối tượng (y `schema.sql`). Gỡ tin và Hoàn tác tìm `entity_type` + `entity_id`, trước đây quét cả bảng. Không đổi dữ liệu. */
export function migratePrDot85(conn: any, applied: string[]): void {
  const co = (loai: string, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE type = ? AND name = ?').get(loai, ten);
  if (co('index', 'idx_notifications_doi_tuong') || !co('table', 'notifications')) return;
  conn.exec('CREATE INDEX idx_notifications_doi_tuong ON notifications (entity_type, entity_id)');
  applied.push('Đợt 85: tìm thông báo theo đối tượng nhanh hơn (chỉ mục idx_notifications_doi_tuong).');
}
