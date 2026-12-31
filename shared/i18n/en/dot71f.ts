/** Đợt 71f: việc bị giấu, số không khớp ở Công việc. */
import type { Dich } from '../en.ts';

export const EN_DOT71F = {
  '{a} đã giao tiếp cho {b}, không hoàn tác được.': '{a} has already passed it on to {b}, so it can’t be undone.',
  'người phụ trách theo luật': 'the default owner',
  'Progress Test đã tự tạo Case cho môn này. Chọn nhóm nguyên nhân, ghi mô tả ngắn, xem PA Bổ trợ rồi Xác nhận Case — hoặc Không cần theo dõi (gửi Head duyệt). Hạn hết Chủ nhật của tuần mở tuyến, tối thiểu 4 ngày.':
    'The Progress Test opened a case for this subject. Pick cause groups, write a short description, check the extra-class action, then Confirm case — or Stop tracking (sent to a Head). Due by the end of Sunday of the week it opened, with at least 4 days.',
} satisfies Record<string, Dich>;
