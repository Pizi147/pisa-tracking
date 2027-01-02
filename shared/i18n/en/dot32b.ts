/** Đợt 32b (N459, N463 ③): người viết Báo cáo PH theo cột, theo HV — hộp chọn, tên riêng, câu báo của máy chủ. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_DOT32B = {
  'Đổi người viết': 'Change writer',
  'Đổi riêng HV này': 'Change for this student',
  'cả lớp': 'whole class',
  'Đang dạy lớp': 'Teaching this class',
  'Từng dạy lớp': 'Taught this class before',
  'Người khác…': 'Someone else…',
  'Người viết mới': 'New writer',
  '{ten} viết': '{ten} writes',
  'Người viết cho {ten}': 'Writer for {ten}',
  'Người viết vừa được người khác đổi — mở lại để xem.': 'Someone else just changed the writer — reopen to check.',
  'Không tìm thấy lần đổi để hoàn tác.': 'Could not find the change to undo.',
  'Phần này của học viên đã giao người khác viết': 'This part of the student was given to someone else to write',
  'Đổi người viết báo cáo PH': 'Change parent report writer',
  'Hoàn tác đổi người viết báo cáo PH': 'Undo change of parent report writer',
} satisfies Record<string, Dich>;
