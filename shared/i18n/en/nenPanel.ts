/** NEN-PANEL — khung panel V5: dòng loại, hộp "Bỏ chữ đang gõ?", chân lưu thống nhất. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_NEN_PANEL = {
  'Việc': 'Task',
  /* M6 6b-1: nút ‹ {view trước} ở đầu panel. */
  'Quay lại {x}': (b) => `Back to ${b.x}`,
  'Báo cáo · chỉ đọc': 'Report · read-only',
  'Bỏ chữ đang gõ?': 'Discard what you typed?',
  /* B13: nút cuối danh sách panel số. */
  'Xem thêm {n} {dv}': 'Show {n} more {dv}',
  'Bỏ chữ, đóng': 'Discard and close',
  'Bỏ chữ, đổi bộ lọc': 'Discard and change the filter',
  'Bỏ chữ, sang việc khác': 'Discard and open the other task',
  'Bỏ chữ, quay lại': 'Discard and go back',
  '{viec} chưa lưu — chữ đang gõ sẽ mất.': '{viec} is not saved — what you typed will be lost.',
  '{viec}: chữ chưa lưu sẽ mất, nháp đã lưu vẫn còn.': '{viec}: unsaved text will be lost; the saved draft stays.',
  'Chữ đang gõ vẫn giữ.': 'Your text is kept.',
  /* LUU-HET-PHIEN: lưu gặp 401 — câu tại chỗ lưu + hộp đăng nhập lại. */
  'Phiên đăng nhập đã hết — đăng nhập lại để lưu': 'Your session has expired — sign in again to save',
  'Phiên đăng nhập đã hết': 'Session expired',
  'Đăng nhập lại để làm tiếp. Chữ đang gõ vẫn giữ.': 'Sign in again to continue. Your text is kept.',
} satisfies Record<string, Dich>;
