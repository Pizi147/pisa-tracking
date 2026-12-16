/** PANEL-MC — dòng điểm HV (đọc màn hình / rê số), Lịch sử yêu cầu. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_PANEL_MC = {
  '{k} chưa có điểm': (b) => `${b.k} not scored yet`,
  '{goc}, dưới kỳ vọng {moc}': (b) => `${b.goc}, below expectation ${b.moc}`,
  '{goc}, dưới Target {moc}': (b) => `${b.goc}, below Target ${b.moc}`,
  '{goc}, dưới ngưỡng {moc}': (b) => `${b.goc}, below pass mark ${b.moc}`,
  'chấm chéo': 'cross-marking',
  /* Lịch sử yêu cầu (`/lich-su?loai=yeu-cau`). */
  'Gửi yêu cầu': 'Request sent',
  'Rút yêu cầu': 'Request withdrawn',
  'Sửa yêu cầu': 'Request edited',
  'Trả lời': 'Reply',   // PR-47 ③: cùng khoá nút trả lời bình luận — "Answered" sai ở nút
  'Sửa trả lời': 'Answer edited',
  /* PR-47: ô Người phụ trách "+ Việc con" (nhóm người có bước trong tuyến) · Dừng việc · Hoàn tác. */
  'Trong tuyến': 'In this flow',
  'Đã dừng việc': 'Task stopped',
  'Chọn hạn': 'Pick a due date',
} satisfies Record<string, Dich>;
