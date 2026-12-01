/** N126 ㉓ — khối Mini Test (đúng / tổng câu → %) ở thẻ PA Bổ trợ miễn phí và hồ sơ HV. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_MINI_TEST_CAU = {
  'Nhập số câu đúng': 'Enter correct answers',
  'Nhập tổng số câu': 'Enter total questions',
  'Không quá tổng số câu': 'Cannot exceed total questions',
  'Từ {n} %: Case tự hoàn thành. Dưới {n} %: Head quyết.': 'From {n} %: the case completes itself. Below {n} %: the Head decides.',
  'dưới {n} %': 'below {n} %',
  '{d}/{n} câu': '{d}/{n} questions',
  '{form} chưa lưu': '{form} not saved',
  'Tổng từ 1 đến 500 câu': 'Total must be 1–500 questions',
} satisfies Record<string, Dich>;
