/** Đợt 77c: phiếu Bàn giao ba nhóm (mẫu `thiet-ke/v80/ban-giao.html`), dải cho GV mới. */
import type { Dich } from '../en.ts';

export const EN_DOT77C = {
  'Chờ bạn xác nhận': 'Waiting for you to confirm',
  'Chờ {ten} xác nhận': 'Waiting for {ten} to confirm',
  'Chờ GVCN xác nhận': 'Waiting for the class teacher to confirm',
  'Đủ nhận xét': 'Comments complete',
  'Cùng GVCN ở lớp mới': 'Same class teacher in the new class',
  '{ds} chưa viết': '{ds} not written',
  'chưa viết': 'not written',
  'Còn {n} HV thiếu': (b) => `${b.n} ${Number(b.n) === 1 ? 'student' : 'students'} incomplete`,
  'Không có HV cần bàn giao': 'No students to hand over',
  'Kết quả khoá': 'Course results',
  'Cùng GV ở lớp mới': 'Same teacher in the new class',
  'HV đang thế nào, cần chú ý gì': 'How the student is doing, what to watch for',
  'Ô này vừa có người sửa, chữ mới được giữ.': 'Someone just edited this box; the newer text was kept.',
  'HV đã được xác nhận, câu được giữ. Sửa ngay tại ô.': 'This student is already confirmed, so the sentence was kept. Edit it in the box.',
} satisfies Record<string, Dich>;
