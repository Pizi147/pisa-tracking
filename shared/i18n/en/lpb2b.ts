/** LPB-2b (N73, mockup v28 L1 / L2): dòng + bối cảnh Trao đổi với PH · Chuyển lớp, "Sau khi lưu · việc tự giao". Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_LPB2B = {
  'Sau khi lưu · việc tự giao': 'After saving · tasks created',
  'thứ Hai {ngay}': (b) => `Monday ${b.ngay}`,
  'GV bộ môn': 'Subject teachers',
  'Chuyển hôm nay: không sinh việc Trao đổi với PH, Chuyển lớp (CVXL).': 'Moving today: no Talk with parents or Class transfer (Scheduling) task is created.',
  'Chuyển hôm nay: không sinh việc Chuyển lớp (CVXL).': 'Moving today: no Class transfer (Scheduling) task is created.',
  'HV đã sang lớp khác': 'The student has moved to another class',
  /* N153 ① (chủ SP 08/12): nhãn sau thi thật — một hàm `chuSauThi`. */
  'Thi thật xong · chờ KQ': 'Exam done · awaiting result',
  'Thi thật xong · chờ bước tiếp': 'Exam done · awaiting next step',
  /* N153 ② (chủ SP 07/12): ô "Tạo Bàn giao" ở panel Chuyển lớp. */
  'Tạo Bàn giao': 'Create handover',
  'Không tạo': 'Not created',
  'Không có việc mới': 'No new task',
  /* N153 ③: Xoá việc Bàn giao (⋯ đầu panel). */
  'Đã xoá việc Bàn giao': 'Handover task deleted',
  'Mỗi HV một việc. Bấm Ghi mở khay của HV đó; lưu xong HV rời danh sách.': 'One task per student. Log opens that student’s tray; once saved the student leaves the list.',
} satisfies Record<string, Dich>;
