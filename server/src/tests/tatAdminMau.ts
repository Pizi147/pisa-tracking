/**
 * Đợt 70 (N569): chi nhánh mẫu có sẵn một Admin nên mỗi lần giao việc thêm một việc, một tin. Phép kiểm viết trước Đợt 70 đếm việc, đếm tin của GVCN, BPXL thì tắt vai đó
 * trong lúc chạy; phần của Admin thử ở `prDot70`. Trả hàm bật lại.
 */
import { xoaNho } from '../platform/nguCanhRequest.ts';

export function tatAdminMau(conn: any): () => void {
  const ids = JSON.stringify((conn.prepare(`SELECT ur.id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.status = 'active'`).all() as { id: number }[]).map((r) => r.id));
  const dat = (tt: string) => { conn.prepare('UPDATE user_roles SET status = ? WHERE id IN (SELECT value FROM json_each(?))').run(tt, ids); xoaNho(); };
  dat('ended');
  return () => dat('active');
}
