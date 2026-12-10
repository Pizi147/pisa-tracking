/** N197 (chủ SP 10/12): nhắc người ("@") trong Bình luận. Khoá = chữ Việt (web + câu lỗi máy chủ). */
import type { Dich } from '../en.ts';

export const EN_N197 = {
  'Nhắc người': 'Mention someone',
  'được nhắc': 'mentioned',
  'Chưa tải được danh sách người.': 'Could not load the people list.',
  'Không thấy ai tên "{q}" ở chi nhánh của việc': 'No one named "{q}" in this task\'s branch',
  'Chưa có người khác xem được việc này': 'No one else can view this task yet',
  'Đã thêm {ten} vào theo dõi': 'Added {ten} as follower',
  'Đã bỏ {ten} khỏi theo dõi': 'Removed {ten} from followers',
  'Chưa hoàn tác được.': 'Could not undo.',
  'Danh sách người được nhắc không hợp lệ (tối đa 20 người).': 'Invalid mention list (at most 20 people).',
  'Danh sách người được nhắc không hợp lệ.': 'Invalid mention list.',
  'Người này không được nhắc trong bình luận này.': 'This person was not mentioned in this comment.',
  '{ten} không có tài khoản đang hoạt động ở chi nhánh của việc — bỏ nhắc người này rồi gửi lại.': '{ten} has no active account in this task\'s branch — remove the mention and send again.',
  '{ten} chưa xem được Case này — chỉ nhắc được người đã xem được việc.': '{ten} cannot view this Case yet — you can only mention people who can view it.',
  '{ten} chưa xem được việc SOS này — chỉ nhắc được người đã xem được việc.': '{ten} cannot view this SOS task yet — you can only mention people who can view it.',
} satisfies Record<string, Dich>;
