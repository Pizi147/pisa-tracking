/**
 * N273 c2 · c4 · c19 (chủ SP 18/12, tuyến không tuần tự) — chạy lặp được:
 *   1. `viec_sos_cha` thêm `ly_do` (tự xong / thay bởi lượt mới) + `phu_trach_id` (Head đổi người phụ trách) — khớp `schema.sql`.
 *   2. View `v_sos_cha_dem` + trigger việc chính SOS tự xong / mở lại theo việc con (`TRIGGER_SOS_CHA`) — chỉ tạo khi chưa có.
 *   3. MỘT lần (khoá `demo_config` `KHOA_PR_N273_TUYEN`; DB mới ghi sẵn ở `napDuLieuNen`) — Q9 sinh bù việc con còn thiếu của lượt đang chạy như lượt mới:
 *      việc TVV + hai phần Meeting (Xếp lịch + Kết quả meeting) của dòng phối hợp còn hiệu lực · việc TVV Trao đổi với PH (Trao đổi gia đình, kết quả Progress)
 *      trước đây chờ Báo cáo PH · rồi việc chính đã hết việc con → dòng "tự xong" (trước tính khi đọc). Khoá duy nhất → không nhân đôi; việc đã có không đụng.
 * Nhật ký migrate: số việc theo loại (không tên).
 */
import { VIEC_TVV_BAO_PH } from '../../../shared/domain/index.ts';
import { nowIso } from '../util.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { dongBoViecTvv } from '../yThuc/phoiHop.ts';
import { LY_DO_TU_XONG_SOS, TRIGGER_SOS_CHA, VIEW_SOS_CHA_DEM } from '../yThuc/sosCha.ts';

export const KHOA_PR_N273_TUYEN = 'pr_n273_tuyen_sinh_bu_da_chay';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrN273Tuyen(conn: any, applied: string[]): void {
  for (const b of ['viec_sos_cha', 'sos_coordination_actions', 'viec_bao_ph', 'meeting_phan', 'tasks', 'viec_giao_lan', 'demo_config']) if (!co(conn, b)) return;
  const cot = (conn.prepare('PRAGMA table_info(viec_sos_cha)').all() as any[]).map((c) => c.name as string);
  const them = [['ly_do', 'TEXT'], ['phu_trach_id', 'INTEGER REFERENCES users(id)']].filter(([c]) => !cot.includes(c));
  for (const [c, kieu] of them) conn.exec(`ALTER TABLE viec_sos_cha ADD COLUMN ${c} ${kieu}`);
  if (them.length) applied.push(`N273: viec_sos_cha thêm ${them.map(([c]) => c).join(', ')}.`);
  if (!co(conn, 'v_sos_cha_dem')) conn.exec(VIEW_SOS_CHA_DEM);
  const moi = Object.entries(TRIGGER_SOS_CHA).filter(([ten]) => !co(conn, ten));
  for (const [, sql] of moi) conn.exec(sql);
  if (moi.length) applied.push(`N273: view + ${moi.length} trigger việc chính SOS tự xong / mở lại theo việc con.`);

  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N273_TUYEN)) return;
  const dem = () => conn.prepare(`SELECT (SELECT COUNT(*) FROM viec_bao_ph WHERE phoi_hop_id IS NOT NULL AND trang_thai = 'mo') AS tvv,
      (SELECT COUNT(*) FROM meeting_phan WHERE phan = 'xep_lich') AS xl, (SELECT COUNT(*) FROM meeting_phan WHERE phan = 'ket_qua') AS kq`).get() as { tvv: number; xl: number; kq: number };
  const truoc = dem();
  /* Dòng phối hợp còn hiệu lực của lượt Mock đang chạy (chưa huỷ, chưa thi thật, HV chưa vào Lưu trữ) — việc con sinh như lúc lên SOS. */
  const dong = (conn.prepare(`SELECT x.id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
      WHERE x.status != 'removed' AND x.kind NOT IN (SELECT value FROM json_each(?1)) AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND EXISTS (SELECT 1 FROM sos_coordination_actions p WHERE p.attempt_id = x.attempt_id AND p.status = 'pending')`).all(JSON.stringify(VIEC_TVV_BAO_PH)) as { id: number }[]).map((r) => r.id);
  for (const id of dong) dongBoViecTvv(id, null);
  /* Nguồn TVV đang chờ (Trao đổi gia đình · kết quả Progress — trước chờ Báo cáo PH). */
  const luotTvv = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
      WHERE x.status = 'pending' AND x.kind IN (SELECT value FROM json_each(?))`).all(JSON.stringify(VIEC_TVV_BAO_PH)) as { id: number }[]).map((r) => r.id);
  for (let i = 0; i < luotTvv.length; i += 200) dongBoViecTvvLuot(luotTvv.slice(i, i + 200));
  /* Việc chính đã hết việc con (trước: "Tự xong" tính khi đọc) → dòng dữ liệu, lúc = lần đổi việc con cuối (giữ ngày trên Tuyến / Nhật ký). */
  const het = conn.prepare(`SELECT d.attempt_id AS id, (SELECT MAX(COALESCE(x.removed_at, x.updated_at, x.created_at)) FROM sos_coordination_actions x WHERE x.attempt_id = d.attempt_id) AS luc
      FROM v_sos_cha_dem d LEFT JOIN viec_sos_cha c ON c.attempt_id = d.attempt_id
     WHERE d.con_mo = 0 AND d.song AND c.xong_luc IS NULL AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = d.attempt_id)`).all() as { id: number; luc: string | null }[];
  const luc = nowIso();
  for (const r of het) {
    conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) VALUES (?1, ?2, ?3) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = ?2, xong_boi = NULL, ly_do = ?3`)
      .run(r.id, r.luc ?? luc, LY_DO_TU_XONG_SOS);
    conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'tu_xong_con', NULL, NULL, NULL, ?)`).run(r.id, r.luc ?? luc);
  }
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N273_TUYEN, luc, luc);
  const sau = dem();
  if (sau.tvv !== truoc.tvv || sau.xl !== truoc.xl || sau.kq !== truoc.kq || het.length)
    applied.push(`N273 Q9: sinh bù — +${sau.tvv - truoc.tvv} việc TVV mở, +${sau.xl - truoc.xl} Xếp lịch họp, +${sau.kq - truoc.kq} Kết quả meeting · ${het.length} việc chính hết việc con ghi "tự xong".`);
}
