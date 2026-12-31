/** PR-28 (chủ SP 17/12, mockup v41) — khối Tuyến "Việc này" (RC06), bảng em Nhận thông tin (RC01). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_PR28 = {
  'Việc này': 'This task',
  'Xong ✓ · đang làm ◉ · chưa tới lượt ○ · đã bỏ × · tạm dừng ⏸. Dòng tô nền = việc bạn đang mở.': 'Done ✓ · in progress ◉ · not yet ○ · dropped × · paused ⏸. Highlighted row = the task you have open.',
  'Vào': 'Joins',
  'Vào tuần': 'Joins week',
  'GV lớp mới': 'New class teachers',
  'Lớp chưa có GV': 'No teachers assigned yet',
  '{n} HV · {l} lớp': '{n} students · {l} classes',
  /* RC08: tiêu đề panel = tên bước trong Tuyến + lớp + số HV. */
  'TVV trao đổi với PH': 'Consultant talks with parents',
  'Lead TVV trao đổi với PH': 'Lead consultant talks with parents',
  'GĐCN': 'Branch director',
  'BPXL nhận thông tin': 'Scheduling receives info',
  'CVXL nhận thông tin': 'Scheduler receives info',
  'GVCN bàn giao': 'Core teacher handover',
  'HV xong': 'students done',
  'Phần môn (GVBM ghi)': 'Subjects (written by subject teachers)',
} satisfies Record<string, Dich>;
