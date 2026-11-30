/** LPB-2b (N73, mockup v28 L1 / L2): dòng + bối cảnh Trao đổi với PH · Chuyển lớp, "Sau khi lưu · việc tự giao", ô tích Lưu phân công. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_LPB2B = {
  'Sau khi lưu · việc tự giao': 'After saving · tasks created',
  'Chuyển lớp · máy điền sẵn': 'Class transfer · auto-filled',
  'Huỷ chuyển lớp · máy điền sẵn': 'Transfer cancelled · auto-filled',
  'thứ Hai {ngay}': (b) => `Monday ${b.ngay}`,
  'GVCN {ten} + GV bộ môn': (b) => `Homeroom ${b.ten} + subject teachers`,
  'GV bộ môn': 'Subject teachers',
  'Chuyển ngay hôm nay: không giao việc Trao đổi với PH (TVV) và Nhận thông tin (BPXL).': 'Moving today: no Parent update (consultant) or Information (scheduler) task is created.',
  'Tạo việc bàn giao · báo BPXL': 'Create handover task · tell the scheduler',
  'Không tạo việc nào cho cặp này': 'No task is created for this pair',
  'Mỗi HV một việc Trao đổi với PH. Bấm Ghi để mở khay của HV: Phụ trách · Hạn · Theo dõi, Tuyến, nội dung máy điền sẵn và form Kết quả. Lưu xong, HV rời danh sách ở lần tải lại.': 'One Parent update task per student. Tap Record to open the tray of the student: Assignee · Due · Followers, Track, auto-filled content and the Result form. Once saved, the student leaves the list on the next refresh.',
  'Bàn giao · hạn {ngay}': (b) => `Handover · due ${b.ngay}`,
  'BPXL nhận thông tin · hạn {ngay}': (b) => `Scheduler receives info · due ${b.ngay}`,
} satisfies Record<string, Dich>;
