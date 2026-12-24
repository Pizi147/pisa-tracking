/** ĐỢT 25a — Case hai người cùng sửa, vi phạm, chờ duyệt. */
import type { Dich } from '../en.ts';

export const EN_DOT25A = {
  'Có người vừa lưu lúc {luc}': 'Someone just saved at {luc}',
  'Lấy bản mới': 'Use the new version',
  'ở lại Chờ xử lý': 'stays in To handle',
  'Chờ Head duyệt không theo dõi': 'Awaiting Head to approve no follow-up',
  'Chờ Head duyệt xoá kết quả': 'Awaiting Head to approve deleting the result',
  'Khôi phục vi phạm {ngay}': 'Restore violation {ngay}',
} satisfies Record<string, Dich>;
