import { fmtDateGioVn } from '@shared/domain/index.ts';
/* TD-NGUOI-2: giờ Việt Nam — tách khỏi `PanelBaoPhTvv.tsx` (thẻ Ý thức dùng thẳng, panel tải khi mở). */
/** "14/09/26 15:30" giờ Việt Nam từ ISO UTC của máy chủ (PR-14: một hàm chung `fmtDateGioVn`). */
export const lucVn = (iso: string) => fmtDateGioVn(iso);
/** "15:30" giờ Việt Nam lúc này — chân "✓ Đã lưu" cùng giờ với Lịch sử. */
export const gioVnNay = () => lucVn(new Date().toISOString()).slice(-5);
