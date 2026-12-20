/** PR-88 (N295, N298 ⑥): chuyển lớp — báo trước khi lưu đè, GVCN lớp sắp vào. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_N295 = {
  'Sắp vào {lop} · chỉ xem': 'Moving to {lop} · view only',
  '{hv} đã sang lớp {lop}': '{hv} has moved to {lop}',
  '{ai} vừa lưu: {hv} → {lop}': '{ai} just saved: {hv} → {lop}',
  '{ai} vừa huỷ quyết định của {hv}': '{ai} just cancelled the decision for {hv}',
  'Lưu đè': 'Overwrite',
  'Lớp chung': 'Class for all',
  'Chuyển vào lớp {code}': 'Moves into class {code}',
  '{ten} đổi quyết định chuyển lớp': '{ten} changed the transfer decision',
  'không cần bàn giao': 'no handover needed',
  'Chưa bàn giao: {mon}': 'Not handed over: {mon}',
} satisfies Record<string, Dich>;
