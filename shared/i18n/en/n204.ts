/** N204 ① (chủ SP 11/12): tuần của lượt MT = tuần gốc; lịch đã dời thêm "dời → W…". Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N204 = {
  '{goc} · dời → {hien}': '{goc} · moved → {hien}',
  '{goc} → {hien}': '{goc} → {hien}',
  'tuần gốc {goc}, dời sang {hien}': 'planned {goc}, moved to {hien}',
  'tuần gốc {goc}, dời sang': 'planned {goc}, moved to',
  'dời →': 'moved →',
} satisfies Record<string, Dich>;
