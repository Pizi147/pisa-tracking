/** Đợt 69 (N568): thang bậc vi phạm riêng của lộ trình RF. */
import type { Dich } from '../en.ts';

export const EN_DOT69 = {
  'Lộ trình RF không có bậc {x} — chọn RP1, WL1, RP2 + M hoặc WL2.': 'The RF route has no level {x} — choose RP1, WL1, RP2 + M or WL2.',
  'Lộ trình RF: RP1 › WL1 › RP2 + M › WL2 › RP 3.1… Số của RP1 cộng vào dòng RP 1.1, RP2 + M cộng vào dòng RP 2.1 + M.': 'RF route: RP1 › WL1 › RP2 + M › WL2 › RP 3.1… RP1 counts in the RP 1.1 row, RP2 + M in the RP 2.1 + M row.',
  'Thang của HV lộ trình RF: RP1 › WL1 › RP2 + M › WL2 › RP 3.1.': 'Levels for RF route students: RP1 › WL1 › RP2 + M › WL2 › RP 3.1.',
  'SOS 3: Giám đốc chi nhánh hoặc CX meeting với HV. Vi phạm RP 2.1 + M, RP2 + M (lộ trình RF): CX hoặc Giám đốc chi nhánh meeting với phụ huynh.': 'SOS 3: the branch director or CX meets the student. RP 2.1 + M or RP2 + M (RF route) incident: CX or the branch director meets the parents.',
} satisfies Record<string, Dich>;
