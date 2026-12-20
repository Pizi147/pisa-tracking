/**
 * PR-79 (N284, chủ SP 19/12): việc con đổi không kéo việc chính "SOS · {HV}" mở lại — bỏ bốn trigger sinh việc con (chỉ để mở lại), năm trigger còn lại chỉ tự xong
 * (`TRIGGER_SOS_CHA`). Chỉ đổi trigger, không đụng dòng dữ liệu nào. Nhận DB cũ theo chính trigger đang có → chạy lại không đổi, không cần khoá.
 * PHẢI chạy trước `prN282`: bước dựng lại `meeting_phan` ở đó chỉ gỡ trigger có tên trong `TRIGGER_SOS_CHA`, trigger cũ còn sót trỏ vào view vừa gỡ thì đổi tên bảng lỗi.
 */
import { TRIGGER_SOS_CHA } from '../yThuc/sosCha.ts';

export const TRIGGER_BO = ['trg_sos_cha_ph_moi', 'trg_sos_cha_tvv_moi', 'trg_sos_cha_mp_moi', 'trg_sos_cha_task_moi'];

export function migratePrN283(conn: any, applied: string[]): void {
  const cu = (conn.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'trg_sos_cha_%' AND sql LIKE '%xong_luc = NULL%'`).all() as { name: string }[]).map((r) => r.name);
  if (!cu.length) return;
  for (const ten of cu) {
    conn.exec(`DROP TRIGGER ${ten}`);
    if (TRIGGER_SOS_CHA[ten]) conn.exec(TRIGGER_SOS_CHA[ten]);
  }
  applied.push(`N284: ${cu.length} trigger việc chính SOS — bỏ phần tự mở lại theo việc con.`);
}
