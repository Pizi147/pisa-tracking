/** ĐỢT 40b (N479, N492 ①, N494): đề xuất nâng bậc, câu hay dùng theo nhóm, Khôi phục vi phạm máy tự rút. */
import type { Dich } from '../en.ts';

export const EN_DOT40B = {
  'Đề xuất nâng bậc': 'Suggests a higher level',
  'Bỏ đề xuất nâng bậc': 'Removed the higher level suggestion',
  'GVCN quyết định': 'Core teacher decides',
  'Máy rút · GV không phản hồi': 'Auto-withdrawn · no teacher response',
  'Vi phạm này đã được khôi phục — tải lại trang.': 'This violation has already been restored — reload the page.',
  'Chỉ người ghi vi phạm, GVCN hoặc Head khôi phục được vi phạm này.': 'Only the person who recorded it, the core teacher or the Head can restore this violation.',
  'Khôi phục vi phạm máy rút': 'Restored an auto-withdrawn violation',
  'Hoàn tác Khôi phục vi phạm máy rút': 'Undid restoring an auto-withdrawn violation',
} satisfies Record<string, Dich>;
