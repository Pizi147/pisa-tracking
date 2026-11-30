/** CV-TAB — Công việc chia tab hạng mục, badge, mục theo loại việc (chủ SP 06/11, mockup `thiet-ke/v17-nhap/`). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_CV_TAB = {
  'Progress / Final Test': 'Progress / final tests',
  'Checkpoint': 'Checkpoints',
  'Xem vi phạm': 'Review incidents',
  'Ghi đã thực hiện': 'Record as done',
  'Thiếu dữ liệu': 'Missing data',
  'Hạng mục việc': 'Task categories',
  '{n} việc gần hạn': '{n} tasks due soon',
  /* CV-TAB b — GV nhiều chi nhánh, QL xem một GV. */
  'Tất cả CN': 'All branches',
  'việc ở {cn}': 'tasks in {cn}',
  '{gv} dạy cả {cn} — việc ở đó Head {cn} theo dõi.': '{gv} also teaches at {cn} — the Head of {cn} follows those tasks.',
  /* NHẸ HƠN PR-2a — panel lớp Admin. */
  'Điểm chưa nhập · {ngu}': 'Scores not entered · {ngu}',
  '{n} bài · {m} HV': '{n} scores · {m} students',
  'Học viên còn thiếu điểm': 'Students with missing scores',
  'Test kế': 'Next test',
} satisfies Record<string, Dich>;
