/** N313 + N314 (chủ SP 21/12): kỹ năng bị huỷ nói rõ là huỷ · nhãn lần xử lý. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N314 = {
  'huỷ tay': 'cancelled manually',
  'bị huỷ {ds}': (b) => `cancelled ${b.ds}`,
  'huỷ {ds}': (b) => `cancelled ${b.ds}`,
  'Bị huỷ': 'Cancelled',
  'Bị huỷ {n} kỹ năng': (b) => `${b.n} ${Number(b.n) === 1 ? 'skill' : 'skills'} cancelled`,
  '. Điểm đã chốt, không có Overall': '. Scores are final, no Overall',
  '{n} kỹ năng bị huỷ': (b) => `${b.n} ${Number(b.n) === 1 ? 'skill' : 'skills'} cancelled`,
} satisfies Record<string, Dich>;
