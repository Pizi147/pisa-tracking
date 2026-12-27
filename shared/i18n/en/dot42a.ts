/** Đợt 42a (N479): tuyến Phối hợp SOS đóng khi hết bước và hết Case, Case là dòng trong tuyến, Đổi bước. */
import type { Dich } from '../en.ts';

export const EN_DOT42A = {
  'Chỉ còn Case': 'Cases only',
  'SOS trước': 'Previous SOS',
  'Tiếp ở {mt}': 'Continues in {mt}',
  'Phối hợp xong': 'Coordination done',
  'SOS mới': 'New SOS',
  'Quy chế SOS {n}': 'SOS {n} rule',
  'Nhận xét kỳ này': 'Comment for this period',
  'Đổi phương án': 'Change plan',
  'Không đổi nữa': 'Keep the plan',
  'Xác nhận, chạy tiếp tới {mt}': 'Confirm, continue to {mt}',
  'Xác nhận, chạy tiếp': 'Confirm, continue',
  'Nhận xét không hợp lệ.': 'Invalid comment.',
  'Meeting CX / GĐCN': 'Meeting CX / BD',
  'Đổi bước': 'Change steps',
  'Đổi bước SOS': 'Change SOS steps',
  'Hoàn tác đổi bước SOS': 'Undo SOS step change',
  'Đã đổi bước': 'Steps changed',
  'Đã đổi bước, gửi Head duyệt phần bỏ': 'Steps changed, removals sent to Head',
} satisfies Record<string, Dich>;
