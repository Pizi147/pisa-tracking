import type { Dich } from '../en.ts';

const hv = (n: unknown) => `${n} ${Number(n) === 1 ? 'student' : 'students'}`, lop = (n: unknown) => `${n} ${Number(n) === 1 ? 'class' : 'classes'}`, phan = (n: unknown) => `${n} ${Number(n) === 1 ? 'part' : 'parts'}`;
/** Đợt 77e (N585 ý 10): hộp chuyển HV, lớp, việc của một người. */
export const EN_DOT77E = {
  'Người thay cho tất cả': 'Replacement for everything', 'Gõ tên': 'Type a name', 'Chọn người nhận': 'Choose who takes over', 'Người nhận của {n} HV đã chọn': (b) => `Who takes over ${hv(b.n)}`,
  'Gỡ vai': 'Remove role', 'Đổi vai': 'Change role', 'Thay GV': 'Replace teacher', 'Thay {ten} · {n} phần': (b) => `Replace ${b.ten} · ${phan(b.n)}`, 'Đổi TVV · {n} HV': (b) => `Change consultant · ${hv(b.n)}`,
  'TVV mới': 'New consultant', '{lop}: TVV mới': '{lop}: new consultant', '{ten}: TVV mới': '{ten}: new consultant', '{lop} {mon}: GV mới': '{lop} {mon}: new teacher', '{viec}: người nhận': '{viec}: who takes over',
  'HV theo lớp': 'Students by class', 'HV lớp {lop}': 'Students of {lop}', 'Lớp đang giữ': 'Classes held', 'Về theo lớp': 'Follow the class',
  'Như cũ': 'Unchanged', 'như cũ': 'unchanged', 'giữ như cũ': 'keep as is', 'chưa có người': 'unassigned', 'Không còn TVV': 'No consultant', 'Chưa có GV {mon}': 'No {mon} teacher', 'không dạy {mon}': 'does not teach {mon}',
  'còn {n} HV chưa có người': (b) => `${hv(b.n)} unassigned`, 'còn {n} HV như cũ': (b) => `${hv(b.n)} unchanged`, 'còn {n} phần chưa có người': (b) => `${phan(b.n)} unassigned`, 'còn {n} phần như cũ': (b) => `${phan(b.n)} unchanged`,
  '{n} HV, {m} lớp chưa có TVV': (b) => `${hv(b.n)} in ${lop(b.m)} without a consultant`, '{n} HV chưa có TVV': (b) => `${hv(b.n)} without a consultant`,
  '{n} phần ở {m} lớp chưa có GV': (b) => `${phan(b.n)} in ${lop(b.m)} without a teacher`, '{n} phần chưa có GV': (b) => `${phan(b.n)} without a teacher`, '{n} việc về {ten}': '{n} tasks to {ten}', '{gi} sang {ai}': '{gi} to {ai}',
  'Không giữ HV, lớp, việc nào.': 'Holds no students, classes or tasks.', 'Không có GV khác ở chi nhánh này': 'No other teacher at this branch', 'Không có TVV, Lead TVV khác ở chi nhánh này': 'No other consultant at this branch',
  'Xoá và giao việc': 'Delete and assign tasks', 'Đã thay GV': 'Teacher replaced', 'Đã đổi TVV': 'Consultant changed',
  'Head hoặc Lead TVV nhận': 'Head or Lead consultant takes it', '{n} việc Head hoặc Lead TVV nhận': (b) => `${b.n} ${Number(b.n) === 1 ? 'task' : 'tasks'} for the Head or Lead consultant`,
  'của chi nhánh': 'of the branch',
  '{n} việc đã đổi tiếp, giữ nguyên': (b) => `${b.n} ${Number(b.n) === 1 ? 'task' : 'tasks'} changed again since, kept`,
  '{n} HV đã đổi tiếp, giữ nguyên': (b) => `${hv(b.n)} changed again since, kept`, '{lop} đã đổi tiếp, giữ nguyên': '{lop} changed again since, kept',
  '{ten} không còn là TVV ở chi nhánh của {hv}, giữ nguyên.': '{ten} is no longer a consultant at the branch of {hv}, kept as is.', '{ten} không còn dạy ở chi nhánh của lớp {lop}, giữ nguyên.': '{ten} no longer teaches at the branch of {lop}, kept as is.',
  /* Máy chủ */
  'Người nhận việc: chọn người đang làm ở cùng chi nhánh.': 'Task owner: choose an active person at the same branch.',
  'Có HV vừa đổi TVV. Đã đọc lại danh sách, lựa chọn vẫn giữ.': 'Some students just changed consultant. The list is refreshed, your choices are kept.',
  'Người này vừa nhận thêm HV hoặc lớp. Đã đọc lại danh sách, lựa chọn vẫn giữ.': 'This person just got more students or classes. The list is refreshed, your choices are kept.',
  'Phân công lớp vừa đổi. Đã đọc lại danh sách, lựa chọn vẫn giữ.': 'Class assignments just changed. The list is refreshed, your choices are kept.',
  'Chưa chọn TVV mới cho HV nào.': 'No new consultant chosen.', 'Chưa chọn GV mới cho phần nào.': 'No new teacher chosen.', 'Có HV bạn không sửa được TVV.': 'You cannot change the consultant of some students.',
  'Không có HV nào của người này mà bạn sửa được TVV.': 'This person has no students whose consultant you can change.', 'Không có lớp nào của người này mà bạn phân công được.': 'This person has no classes you can assign.',
  'Đổi TVV, GV cho nhiều HV, lớp': 'Change consultant or teacher for several students or classes', 'Hoàn tác đổi TVV, GV cho nhiều HV, lớp': 'Undo change of consultant or teacher',
  'Chỉ người đổi hoàn tác được lần đổi này.': 'Only the person who made this change can undo it.', 'Lần đổi này đã hoàn tác rồi.': 'This change was already undone.', 'Đã quá 15 phút — đổi lại bằng tay.': 'More than 15 minutes ago — change it back by hand.',
  /* Tổng quan Head, CX (mẫu v80) */
  'Đang thiếu': 'Missing', 'Người phải làm': 'Who has to act', 'Meeting với HV': 'Meeting with student', 'không việc quá hạn': 'nothing overdue',
  '{n} SOS 3 chưa có phương án': '{n} at SOS 3 without an action', 'Không HV nào ở SOS 2 hoặc SOS 3.': 'No students at SOS 2 or SOS 3.', 'Không buổi nào chờ kết quả.': 'No meetings awaiting result.',
  '<b>Việc của tôi ›</b> mở Công việc; hai ô kia mở danh sách ngay tại trang.': '<b>My tasks ›</b> opens Tasks; the other two open their list on this page.',
  '<b>Meeting chờ kết quả</b>: số buổi của từng người giữ; bấm dòng mở các buổi đó.': '<b>Meetings awaiting result</b>: sessions per owner; click a row to open them.',
} satisfies Record<string, Dich>;
