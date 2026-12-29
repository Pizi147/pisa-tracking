/** ĐỢT 40b (N479, N492 ①, N494): đề xuất nâng bậc, câu hay dùng theo nhóm, Khôi phục vi phạm máy tự rút. */
import type { Dich } from '../en.ts';

export const EN_DOT40B = {
  'Đề xuất nâng bậc': 'Suggests a higher level',
  'Bỏ đề xuất nâng bậc': 'Removed the higher level suggestion',
  'GVCN quyết định': 'Core teacher decides',
  'Hệ thống rút · GV không phản hồi': 'Auto-withdrawn · no teacher response',
  'Vi phạm này đã được khôi phục — tải lại trang.': 'This incident has already been restored — reload the page.',
  'Chỉ người ghi vi phạm, GVCN hoặc Head khôi phục được vi phạm này.': 'Only the person who recorded it, the core teacher or the Head can restore this incident.',
  'Khôi phục vi phạm hệ thống rút': 'Restored an auto-withdrawn incident',
  'Hoàn tác Khôi phục vi phạm hệ thống rút': 'Undid restoring an auto-withdrawn incident',
  'Bậc của HV': 'Student levels',
  'Bậc nay': 'Current level',
  'Bậc và lịch sử · {ten}': 'Level and history · {ten}',
  'Tôi ghi': 'Logged by me',
  'Bạn ghi': 'Logged by you',
  'Xử lý / Vi phạm': 'Handling / Incident',
  'Head duyệt thu hồi': 'Head approves withdrawal',
  'Đang báo PH': 'Informing parents',
  '3 vi phạm trong 2 tuần, phải xử lý': '3 incidents in 2 weeks, must be handled',
  '{n} HV chưa có bậc': (b) => `${b.n} ${b.n === 1 ? 'student' : 'students'} without a level`,
  'Không có vi phạm thuộc nhóm này': 'No incidents in this group',
  'Xem đủ theo từng HV': 'See full history by student',
} satisfies Record<string, Dich>;
