/** GD-6 (overhaul V6, hồ sơ lớp mockup ②). */
import type { Dich } from '../en.ts';

export const EN_GD6_HO_SO_LOP = {
  'Giáo viên của lớp': 'Class teachers',
  'đạt từ {x} %': 'pass from {x} %',
  // XM-K6: Kết quả PA lớp thường
  'buổi {a} / {b}': 'session {a} / {b}',
  'bạn còn': 'you have',
  'Cả lớp đủ': 'Class complete',
  'Việc {loai} của bạn ở lớp này': 'Your {loai} tasks in this class',
  // Chip việc của lớp "loại · số" (lời 35)
  'Cần xếp lớp tiếp · {n}': 'Need next class · {n}',
  'Chưa chốt lộ trình · {n}': 'Pathway not set · {n}',
  'Chờ chấm · {n} bài': 'To grade · {n} tests',
  'Chờ chấm · {n} việc': 'To grade · {n} tasks',   // AUDIT-2111 B2-08
  'Thiếu thông tin · {n}': 'Missing info · {n}',
  'Thiếu GVCN': 'No homeroom teacher',   // PR-18 (K4-12)
  'Thiếu GVCN, GV {mon}': 'No homeroom teacher, no teacher {mon}',
  'Sinh {ngay}': 'Born {ngay}',   // PR-18 (K4-18): chữ phụ khi trùng tên
  'Chưa có ngày sinh': 'No date of birth',
  'Thiếu tuần đầu': 'No start week',
  'Lớp chưa có tuần bắt đầu': 'Class has no start week',
  'Head {ten} (lớp chưa có GVCN)': 'Head {ten} (class has no homeroom teacher)',   // PR-18 (K4-05)
  'Head {ten} bàn giao (lớp {lop} chưa có GVCN), hạn hết {han}.': 'Head {ten} hands over ({lop} has no homeroom teacher), due end of {han}.',
  'Chờ duyệt · {n}': 'Awaiting approval · {n}',
  'Quá hạn · {n} việc': 'Overdue · {n} tasks',
  'Quá hạn của lớp · {n} việc': 'Class overdue · {n} tasks',
  'Đạt MT gần nhất': 'Met target · latest MT',   // rà 25/11 PR 2
  'Đạt Test gần nhất': 'Met target · latest test',
  // Hướng dẫn "?" (GD-6)
  'có nút + Task › Case ở đầu trang.': 'has the + Task › Case button at the top of the page.',
  'Bấm <b>+ Case cho …</b> ở khối <b>Case & phương án</b> (hoặc <b>+ Task › Case</b> đầu hồ sơ lớp).': 'Press <b>+ Case for …</b> in the <b>Case & action plan</b> block (or <b>+ Task › Case</b> at the top of the class profile).',
  'Đầu trang: <b>Việc cần làm</b> của bạn ở lớp theo loại (Nhập điểm · Case · Ý thức · Vận hành) — bấm chip mở thẳng việc đầu, <b>Việc tiếp ›</b> đi hết việc cùng loại. Lớp thường ghi tuần 5/8 (tuần đang học / số tuần).': 'Top of page: your <b>To do</b> in this class by type (Enter scores · Case · Conduct · Operations) — press a chip to open the first task, <b>Next task ›</b> goes through tasks of that type. Regular classes show week 5/8 (current week / total weeks).',
  'Bảng HV: bấm tên hoặc ô điểm mở phần dưới dòng — Điểm theo lượt (TVV của HV ghi nhỏ ở đây) · thẻ kỹ năng (lớp thường: môn) → Điểm · Case · PA.': 'Student table: press a name or score cell to open the panel below the row — Scores by attempt (the student’s consultant is shown small here) · skill cards (regular classes: subjects) → Scores · Case · PA.',
  'Nút + Task › Case đầu hồ sơ lớp': '+ Task › Case button at the top of the class profile',
  'Bấm <b>+ Task › Case</b> đầu trang rồi chọn HV, hoặc ở dòng HV bấm <b>⋯ › + Case</b>.': 'Press <b>+ Task › Case</b> at the top and pick a student, or press <b>⋯ › + Case</b> on a student row.',
} satisfies Record<string, Dich>;
