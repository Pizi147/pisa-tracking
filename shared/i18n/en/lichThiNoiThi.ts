/** LICH-THI-NOI-THI (Việc để sau GD-13b, mockup ⑥ K4): nơi thi thật ở tab Lịch thi. */
import type { Dich } from '../en.ts';

export const EN_LICH_THI_NOI_THI = {
  'Nơi thi': 'Test centre',
  'nơi thi {noi}': 'test centre {noi}',
  'bỏ nơi thi': 'removed test centre',
  'Nơi thi tối đa {NOI_THI_TOI_DA} ký tự.': 'Test centre: at most {NOI_THI_TOI_DA} characters.',
  'Lọc theo trạng thái thi: <b>Tất cả</b> · <b>Chưa chốt ngày</b> · <b>Đã chốt</b> · <b>Chờ KQ</b> · <b>Có KQ</b> (cùng ô <b>TVV</b>, giữ khi quay lại trang).': 'Filter by exam status: <b>All</b> · <b>Date not set</b> · <b>Decided</b> · <b>Awaiting result</b> · <b>Has result</b> (with the <b>Counsellor</b> box, kept when you come back).',
  'Bấm giá trị lịch thi: gõ <b>dd/mm/yyyy</b> (ngày thi) hoặc <b>mm/yyyy</b> (tháng dự kiến) + <b>Nơi thi</b>; đã thi → panel <b>Thi thật</b>. Có <b>Hoàn tác</b>.': 'Click the exam value: type <b>dd/mm/yyyy</b> (exam date) or <b>mm/yyyy</b> (expected month) + <b>Test centre</b>; after the exam → <b>Real exam</b> panel. <b>Undo</b> is available.',
  /* N121: một ghi chú lịch thi (cột Ghi chú) */
  'Ghi chú về lịch / nơi thi của HV (vd đăng ký IDP trước 30/10) — mỗi HV một ghi chú, người phụ trách cùng thấy.': 'Note on the student’s exam date / venue (e.g. register with IDP by 30/10) — one note per student, shared with the people in charge.',
  'Ghi chú về lịch / nơi thi': 'Note on exam date / venue',
  'Sửa ghi chú lịch thi {ten}': 'Edit exam note for {ten}',
} satisfies Record<string, Dich>;
