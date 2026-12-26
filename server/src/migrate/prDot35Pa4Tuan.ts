/**
 * ĐỢT 35a (chủ SP 25/12) — PA đang chạy lúc lên bản: lần đang nợ giữ hạn cũ, kỳ sau đó 4 tuần. MỘT lần (khoá `demo_config` = ngày lên bản) điền
 * `case_interventions.ky_4_tuan_tu` = M cho mọi PA có hạn, kỳ 2 tuần, cả PA đã đóng (mở lại sau này vẫn đúng); không đụng cột nào khác.
 *  · Hạn còn ở phía trước: M = hạn đó. · Đã quá hạn: M = hạn đó cộng từng 14 ngày, lần cuối tới ngày lên bản — các kỳ đã lỡ vẫn là kỳ 2 tuần.
 */
import { addDaysIso, soNgayKyKqPa, tinhLai } from '../../../shared/domain/index.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { xoaNhoHan } from '../platform/cauHinh.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_DOT35_PA = 'pr_dot35_pa_4_tuan';

/** Chỉ thêm cột NULL — đầu migrate, vì `chenPa` ghi và `paKyCua` đòi cột này ở các bước sau. */
export function themCotPrDot35Pa(conn: any, applied: string[]): void {
  const cot = (conn.prepare('PRAGMA table_info(case_interventions)').all() as any[]).map((c) => c.name);
  if (!cot.length || cot.includes('ky_4_tuan_tu')) return;
  conn.exec('ALTER TABLE case_interventions ADD COLUMN ky_4_tuan_tu TEXT');
  applied.push('Đợt 35a: thêm cột case_interventions.ky_4_tuan_tu.');
}

/** Điền M cho PA còn trống M (`ids`: chỉ các PA này). Trả số PA đã điền. */
export function dienKy4Tuan(conn: any, lenBan: string, ids?: readonly number[]): number {
  const theoM = new Map<string, number[]>();
  for (const r of conn.prepare(`SELECT id, action_due, COALESCE(started_date, cycle_started_on, action_due) AS bat_dau FROM case_interventions
      WHERE ky_4_tuan_tu IS NULL AND action_due IS NOT NULL AND so_buoi IS NOT 1 AND kind != 'bo_tro_mien_phi'${ids ? ' AND id IN (SELECT value FROM json_each(?))' : ''}`)
    .all(...(ids ? [JSON.stringify(ids)] : [])) as { id: number; action_due: string; bat_dau: string }[]) {
    const batDau = r.bat_dau.slice(0, 10);
    if (soNgayKyKqPa(batDau) !== 14) continue;
    let m = r.action_due.slice(0, 10);
    for (let k = addDaysIso(m, 14); k <= lenBan; k = addDaysIso(k, 14)) m = k;   // cùng cách đếm kỳ trễ của sổ nghĩa vụ (`hanGhiBu`), cả khi hạn lệch lưới
    if (tinhLai(m)) m = addDaysIso(m, 1);   // Đợt 39b-3: mốc thứ Hai nghĩa là "tính lại lưới"; PA cũ có hạn rơi thứ Hai thì lấy thứ Ba cùng tuần, kỳ sau không đổi
    theoM.set(m, [...(theoM.get(m) ?? []), r.id]);
  }
  for (const [m, ds] of theoM) conn.prepare('UPDATE case_interventions SET ky_4_tuan_tu = ? WHERE id IN (SELECT value FROM json_each(?))').run(m, JSON.stringify(ds));
  return [...theoM.values()].reduce((n, ds) => n + ds.length, 0);
}

/** PA vừa về đúng bản chụp lưu trước ngày lên bản (Thùng rác, Hoàn tác): bản chụp chưa có M → tính lại theo hạn vừa trả về, như lúc migrate, theo chính ngày lên bản. */
export function dienKy4TuanBanChup(conn: any, ids: readonly number[]): void {
  const lenBan = ids.length ? getConfig(KHOA_PR_DOT35_PA) : null;
  if (!lenBan) return;
  conn.prepare('UPDATE case_interventions SET ky_4_tuan_tu = NULL WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(ids));
  dienKy4Tuan(conn, lenBan, ids);
}

export function migratePrDot35Pa4Tuan(conn: any, applied: string[]): void {
  for (const bang of ['demo_config', 'case_interventions']) if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(bang)) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_DOT35_PA)) return;
  const homNay = demoToday();
  xoaNhoHan();   // Đợt 33b vừa thêm bản hạn trong cùng lần migrate
  const n = dienKy4Tuan(conn, homNay);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_DOT35_PA, homNay, nowIso());
  applied.push(`Đợt 35a: ${n} PA kỳ 2 tuần sang 4 tuần sau lần đang nợ, hạn đang có giữ nguyên.`);
}
