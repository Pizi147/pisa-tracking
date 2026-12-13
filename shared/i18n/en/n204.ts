/** N204 ① (chủ SP 13/12): tuần gốc của lượt MT (đậm) + tuần làm bù sau vắng / nghỉ; chip kỹ năng vắng. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N204 = {
  '{goc} · bù {hien}': '{goc} · make-up {hien}',
  'tuần gốc {goc}, bù {hien}': 'planned {goc}, make-up {hien}',
  'bù': 'make-up',
} satisfies Record<string, Dich>;
