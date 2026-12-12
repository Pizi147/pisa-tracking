/**
 * Rà chuông 02/12 (PTA): tin của loại đã BỎ chuông — `huy_vang` (N38 PR-MT-VANG: vắng 2 lần huỷ "không chuông / thẻ"), `cham_cheo_qua_han` (T18 chủ SP 06/11:
 * Speaking chấm chéo quá hạn "bỏ chuông") — máy chủ không còn sinh, `thongBaoCua` không đọc (`KIND_TU_DONG_CU`). Dòng cũ CHƯA ĐỌC → đánh dấu đã đọc một lần
 * (ngày nghiệp vụ lúc chạy) để không còn đếm "chưa đọc" ở đâu. Không xoá dòng. Chạy lại không đổi (loại không còn sinh → 0 dòng).
 */
import { demoToday } from '../demoConfig.ts';

/** PR-TB2 (N209 mục 5): + loại mà MỌI chỗ gửi đã xếp `bo` (nhật ký / đã ở Nhắc việc) — dòng cũ không hiện ở chuông. Loại còn chỗ gửi `viec` / `biet` không vào đây. */
export const KIND_DA_BO_CHUONG = ['huy_vang', 'cham_cheo_qua_han',
  'huy_lenh', 'phan_cong_gvcn', 'doi_lich_lop', 'ket_thuc_lop', 'tu_doi_lich', 'doi_lich_thuong', 'doi_lich_mt', 'doi_tvv',
  'duyet_tu_duyet', 'duyet_qua_han', 'ban_giao', 'ban_giao_gv', 'duyet_moi', 'bao_len'] as const;

export function migratePrChuongTinBo(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'notifications'`).get()) return;
  const n = Number(conn.prepare(`UPDATE notifications SET read_at = ? WHERE read_at IS NULL AND kind IN (${KIND_DA_BO_CHUONG.map((k) => `'${k}'`).join(', ')})`)
    .run(demoToday()).changes ?? 0);
  if (n) applied.push(`Rà chuông: đánh dấu đã đọc ${n} tin cũ của loại đã bỏ chuông (${KIND_DA_BO_CHUONG.join(', ')}).`);
}

/**
 * PR-TB2 (N209 mục 4.5) NGÀY CHUYỂN: MỘT LẦN lúc lên bản — mọi tin chưa đọc → đã đọc (ngày nghiệp vụ), để ngày đầu GV không thấy "(50)" từ tin cũ đã hết ý nghĩa.
 * Khoá `demo_config` giữ ngày chạy; chạy lại không đổi. 0 câu thêm ở đường chuông (khác cách lọc "tin sau ngày chuyển" mỗi lần đọc). Không xoá dòng.
 */
export const KHOA_TB2 = 'tb2_ngay_chuyen';
export function migratePrTb2NgayChuyen(conn: any, applied: string[]) {
  if (conn.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('notifications', 'demo_config')`).get().n < 2) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_TB2)) return;
  const n = Number(conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(demoToday()).changes ?? 0);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_TB2, demoToday(), new Date().toISOString());
  if (n) applied.push(`PR-TB2 ngày chuyển: đánh dấu đã đọc ${n} tin cũ chưa đọc.`);
}
