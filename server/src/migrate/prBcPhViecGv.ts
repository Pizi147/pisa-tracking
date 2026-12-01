/**
 * LG-3 BC-PH-VIEC-GV (PTA Plan 14/11): MỐC BẬT việc GV "Viết Báo cáo PH" — ghi MỘT lần `demo_config.bc_ph_viec_gv_tu` = ngày nghiệp vụ lúc migrate chạy
 * (bản chính: ngày deploy). Đợt có hạn trước mốc không sinh việc (chủ SP 14/11, lời 16 ý 1: "không sinh việc cho đợt đã qua trước ngày bật").
 * Chạy lại không đổi (đã có mốc thì thôi). DB dựng mới: seed đặt mốc = ngày seed.
 */
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';

export const KHOA_MOC_BC_PH_VIEC_GV = 'bc_ph_viec_gv_tu';

/** N124 (chủ SP 02/12): "có các báo cáo PH cũ chưa làm thì cứ bỏ đi hết" — khoá MỘT lần (giá trị = ngày chạy); DB dựng mới ghi sẵn. */
export const KHOA_BO_BC_PH_CU = 'pr_bo_bc_ph_cu_da_chay';

export function migratePrBcPhViecGv(conn: any, applied: string[]) {
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'").get()) return;
  const co = (k: string) => (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(k) as { value: string } | undefined)?.value;
  const ngay = demoToday();
  if (co(KHOA_MOC_BC_PH_VIEC_GV) === undefined) {
    conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?, ?, ?)').run(KHOA_MOC_BC_PH_VIEC_GV, ngay, nowIso());
    applied.push(`BC-PH-VIEC-GV: mốc bật việc GV "Viết Báo cáo PH" = ${ngay}`);
  }
  /* N124: MỘT lần — đẩy mốc lên ngày chạy: đợt có hạn trước đó không còn việc (mọi nơi đã lọc `hạn ≥ mốc`). Không đụng bản ghi `bao_cao_ph` (phần đã viết giữ, mở / sửa / xuất được). */
  if (co(KHOA_BO_BC_PH_CU) === undefined) {
    const cu = co(KHOA_MOC_BC_PH_VIEC_GV)!;
    if (cu < ngay) conn.prepare('UPDATE demo_config SET value = ?, updated_at = ? WHERE key = ?').run(ngay, nowIso(), KHOA_MOC_BC_PH_VIEC_GV);
    conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?, ?, ?)').run(KHOA_BO_BC_PH_CU, ngay, nowIso());
    applied.push(`N124: bỏ việc Báo cáo PH của đợt có hạn trước ${ngay} (mốc ${cu} → ${cu < ngay ? ngay : cu})`);
  }
}
