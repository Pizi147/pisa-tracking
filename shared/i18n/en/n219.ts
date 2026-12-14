/** N219 A1 (chủ SP 13/12): lý do hệ thống rút Trao đổi với PH khi em rời lớp của bài (N215). Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N219 = {
  'Học viên đã rời lớp của bài': 'Student has left the class of this test',
  /* N219 A5 · N206 Q4: một lần gọi PH báo xong mọi việc Trao đổi với PH đang mở của em. */
  'Cùng báo trong lần gọi này': 'Also covered by this call',
  /* N206 Q2: thông báo Kết quả meeting (giaoViec.ts) — dòng giờ họp. */
  'Họp {gio}': 'Meeting {gio}',
  'Việc cùng báo phải của cùng học viên.': 'Tasks covered together must belong to the same student.',
} satisfies Record<string, Dich>;
