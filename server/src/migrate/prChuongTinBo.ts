/**
 * Rà chuông 02/12 (PTA): tin của loại đã BỎ chuông — `huy_vang` (N38 PR-MT-VANG: vắng 2 lần huỷ "không chuông / thẻ"), `cham_cheo_qua_han` (T18 chủ SP 06/11:
 * Speaking chấm chéo quá hạn "bỏ chuông") — máy chủ không còn sinh, `thongBaoCua` không đọc (`KIND_TU_DONG_CU`). Dòng cũ CHƯA ĐỌC → đánh dấu đã đọc một lần
 * (ngày nghiệp vụ lúc chạy) để không còn đếm "chưa đọc" ở đâu. Không xoá dòng. Chạy lại không đổi (loại không còn sinh → 0 dòng).
 */
import { demoToday } from '../demoConfig.ts';

export const KIND_DA_BO_CHUONG = ['huy_vang', 'cham_cheo_qua_han'] as const;

export function migratePrChuongTinBo(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'notifications'`).get()) return;
  const n = Number(conn.prepare(`UPDATE notifications SET read_at = ? WHERE read_at IS NULL AND kind IN (${KIND_DA_BO_CHUONG.map((k) => `'${k}'`).join(', ')})`)
    .run(demoToday()).changes ?? 0);
  if (n) applied.push(`Rà chuông: đánh dấu đã đọc ${n} tin cũ của loại đã bỏ chuông (${KIND_DA_BO_CHUONG.join(', ')}).`);
}
