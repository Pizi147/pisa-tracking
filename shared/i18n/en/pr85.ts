/** PR-85 (N292, N295 ⑭, N308): một cặp nhãn trạng thái, "Chờ GVCN sửa", hạn chỉ bằng màu. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_PR85 = {
  'Chờ GVCN sửa': 'Waiting for homeroom teacher',
  'Chưa hoàn thành · {n} nội dung': 'Not completed · {n} items',
  'sắp tới hạn': 'due soon',
  'Sửa được tới {ngay}': 'Editable until {ngay}',
  'Chưa tới hạn': 'Not due yet',
  'Đã từ chối': 'Rejected',
  '{a} / {b} lớp': '{a} / {b} classes',
  'đã chuyển': 'transferred',
  'Thiếu báo cáo': 'Report missing',
  'Thiếu {n} / {tong} lớp': '{n} / {tong} classes missing',
  'Báo cáo Checkpoint tháng {m}': 'Checkpoint report {m}',
  'Theo dõi {ten}': 'Track {ten}',
} satisfies Record<string, Dich>;
