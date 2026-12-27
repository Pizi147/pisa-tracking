/** LICH-THI-NOI-THI (Việc để sau GD-13b, mockup ⑥ K4): nơi thi thật ở tab Lịch thi. */
import type { Dich } from '../en.ts';

export const EN_LICH_THI_NOI_THI = {
  'Nơi thi': 'Test centre',
  'nơi thi {noi}': 'test centre {noi}',
  'bỏ nơi thi': 'removed test centre',
  'Nơi thi tối đa {NOI_THI_TOI_DA} ký tự.': 'Test centre: at most {NOI_THI_TOI_DA} characters.',
  /* N121: một ghi chú lịch thi (cột Ghi chú) */
  'Ghi chú về lịch / nơi thi của HV (vd đăng ký IDP trước 30/10) — mỗi HV một ghi chú, người phụ trách cùng thấy.': 'Note on the student’s exam date / venue (e.g. register with IDP by 30/10) — one note per student, shared with the people in charge.',
  'Ghi chú về lịch / nơi thi': 'Note on exam date / venue',
  'Sửa ghi chú lịch thi {ten}': 'Edit exam note for {ten}',
} satisfies Record<string, Dich>;
