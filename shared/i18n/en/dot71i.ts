/** Đợt 71i: tên loại PA đọc từ cấu hình ("Học Tutor", "Kèm 1-1 với GV", N634) thay chữ "Tutor" viết cứng. */
import type { Dich } from '../en.ts';

export const EN_DOT71I = {
  "Do Trung tâm: Case + {pa} {n} buổi mỗi kỹ năng cho GV lớp FT": "Centre-caused: Case + {pa}, {n} sessions per skill for the FT class teachers",
  "{ten}: số buổi {pa} là số nguyên từ 0 đến {n}.": "{ten}: {pa} sessions must be a whole number from 0 to {n}.",
  "Đạt: MT0 ≥ 4.0 (FOU, BE) / ≥ 4.5 (ELE). Không đạt do Trung tâm → Case + {pa} {n} buổi / kỹ năng trượt; do HV → ghi PA, {pa} 0–{n} buổi (0 = không Case).": "Met: MT0 ≥ 4.0 (FOU, BE) / ≥ 4.5 (ELE). Missed because of the centre → Case + {pa}, {n} sessions per failed skill; because of the student → record an action, {pa} 0–{n} sessions (0 = no Case).",
  "Số buổi {pa} / kỹ năng của {ten} (0–{n})": "{pa} sessions per skill for {ten} (0–{n})",
  "tạo {n} Case + PA {pa} {b} buổi: {kn}": "create {n} Cases + action {pa}, {b} sessions: {kn}",
  "Sau khi HV sang Fast Track: mỗi kỹ năng một Case + PA {pa} {n} buổi.": "After moving to Fast Track: one case per skill + action {pa}, {n} sessions.",
  "Mỗi kỹ năng một Case + {pa} {n} buổi": "One case per skill + {pa}, {n} sessions",
  "Ghi phương án · mỗi kỹ năng một Case + {pa} {n} buổi": "Write an action · one case per skill + {pa}, {n} sessions",
  "→ Case + {pa} {n} buổi/kỹ năng": "→ Case + {pa}, {n} sessions/skill",
  "{n} Case FT · {pa}": "{n} FT Cases · {pa}",
  "{kv}: MT0 Overall ≥ {moc} = Đạt. Không đạt do Trung tâm → Case + {pa} {n} buổi / kỹ năng; do HV → ghi PA + Case {pa} {m} buổi / kỹ năng. Head chốt.": "{kv}: MT0 Overall ≥ {moc} = Met. Missed because of the centre → Case + {pa}, {n} sessions / skill; because of the student → record an action + Case {pa}, {m} sessions / skill. The Head decides.",
  "Ví dụ: Câu lạc bộ nói": "E.g. Speaking club",
  "Học Tutor · tính vào buổi Free, có lương GV": "Tutoring · counted as Free sessions, teacher paid",
  /* Đã lưu ở PA tạo từ 26/12 tới 02/01. */
  "Kèm 1-1 với GV · tính vào buổi Free, có lương GV": "1-on-1 with teacher · counted as Free sessions, teacher paid",
  "Cách hỗ trợ HV: Xếp tự học, Bổ trợ, Học Tutor, Kèm 1-1 với GV…": "How the student is supported: Self-study, Extra class, Tutoring, 1-on-1 with teacher…",
  "GV kèm riêng HV; mỗi kỳ ghi số buổi, người dạy, nhận xét.": "A teacher works with the student alone; each period record sessions, teacher, comment.",
  "Không đạt · Trung tâm: mỗi kỹ năng một Case + Học Tutor.": "Not met · Centre: one case + Tutoring per skill.",
  "Lên FT: không đạt MT0 do Trung tâm → Case + Học Tutor; do HV → ghi PA + Case Học Tutor.": "Moving to FT: MT0 missed because of the centre → Case + Tutoring; because of the student → record an action + Case Tutoring.",
  "Cuối trang: <b>Điểm Test của lớp</b> (lớp thường); lớp Fast Track xem tab <b>Mock Test</b>.": "Bottom of the page: <b>Class test scores</b> (regular classes); for Fast Track classes see the <b>Mock Test</b> tab.",
  "Mở <b>Phân tích</b>, chọn tab: <b>Chi nhánh</b> (mặc định một tháng) · <b>Thi thật</b> (mặc định một tháng) · <b>SOS</b> (mặc định 3 tháng) · <b>Giáo viên</b> · <b>Ý thức</b> (mặc định 2 tuần) · <b>Bảng vận hành</b> (mặc định một tháng).": "Open <b>Analysis</b>, pick a tab: <b>Branch</b> (one month by default) · <b>Real exam</b> (one month by default) · <b>SOS</b> (3 months by default) · <b>Teacher</b> · <b>Conduct</b> (2 weeks by default) · <b>Operations board</b> (one month by default).",
  "<b>Từ tuần</b> → <b>Đến tuần</b> cho mọi tab (Chi nhánh, Thi thật, Bảng vận hành một tháng; SOS 3 tháng; tab khác 2 tuần), thêm <b>Toàn bộ</b> · <b>Chọn khoảng tuần</b>.": "<b>From week</b> → <b>To week</b> for every tab (Branch, Real exam, Operations board one month; SOS 3 months; other tabs 2 weeks), plus <b>All weeks</b> · <b>Choose weeks</b>.",
  "Kỳ: <b>Toàn bộ</b> hoặc <b>Chọn khoảng tuần</b>; Chi nhánh, Thi thật mặc định một tháng; SOS 3 tháng; tab khác 2 tuần.": "Period: <b>All weeks</b> or <b>Choose weeks</b>; Branch and Real exam default to one month; SOS to 3 months; other tabs to 2 weeks.",
  "Kỳ: <b>Toàn bộ</b> hoặc <b>Chọn khoảng tuần</b> (hai ô tuần); Chi nhánh, Thi thật mặc định một tháng; SOS 3 tháng; tab khác 2 tuần.": "Period: <b>All weeks</b> or <b>Choose weeks</b> (two week boxes); Branch and Real exam default to one month; SOS to 3 months; other tabs to 2 weeks.",
} satisfies Record<string, Dich>;
