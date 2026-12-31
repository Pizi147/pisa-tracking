/** PANEL-RIENG — panel một em, "PA chưa có kết quả", Xét lại "Khi lưu" ⓘ, bài quá hạn "Hà chấm". Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_PANEL_RIENG = {
  '{ten} chấm': (b) => `${b.ten} marking`,
  /* B6 — thay "Cần bổ sung đánh giá". */
  '{n} PA chưa có kết quả': (b) => `${b.n} ${Number(b.n) === 1 ? 'action' : 'actions'} with no result`,
  'PA chưa có kết quả': 'Actions with no result',
  'PA đã kết thúc, chưa ghi kết quả': 'Action ended, result not recorded',
  'Không còn PA nào chưa có kết quả': 'No action is missing a result',
} satisfies Record<string, Dich>;
