/**
 * N91 (chủ SP 30/11) — chạy lặp không đổi, chỉ THÊM:
 *   1. Bảng phụ `viec_sos_cha` (việc chính "SOS · {HV}": hạn GVCN gia hạn · Hoàn thành) — khớp `schema.sql`.
 *   2. LƯỢT SOS ĐANG CHẠY (Mock FT chưa huỷ, chưa thi thật, còn việc phối hợp chờ): việc con còn thiếu sinh NGAY như lượt mới — việc TVV Trao đổi gia đình
 *      (gồm việc N78 đã đóng "chờ GVCN xác nhận" → mở lại, hạn từ hôm nay) + hai phần Meeting của Meeting CX/GĐCN chưa bỏ. Khoá duy nhất
 *      (`idx_viec_bao_ph_phoi_hop`, `uq_meeting_phan`) → không nhân đôi; việc đã có không đụng.
 *   3. Việc GVCN đang chờ trước N91 KHÔNG có hạn → nay có hạn 5 ngày từ lúc lên SOS: lượt cũ sẽ quá hạn ngay (và việc quá hạn > 30 ngày thôi hiện — N81). Đặt
 *      `han_chon` = hôm nay + 4 (5 ngày tính cả hôm nay) cho việc chờ CHƯA có hạn mà hạn mới đã qua — không mất việc, không đỏ đồng loạt khi lên bản.
 *      ĐỔI DỮ LIỆU MỘT LẦN (khoá `demo_config` `KHOA_N91`; bộ demo đặt khoá lúc seed — dữ liệu mới đã theo luật N91).
 * Nhật ký migrate: số lượt / việc theo mã chi nhánh (không tên).
 */
import { KHOA_N91, addDaysIso, hanPhoiHop, laMeetingCx, viecCua } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CHI_NHANH_EM, dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { moPhanMeetingLuot } from '../yThuc/phoiHop.ts';
import { BANG_SOS_CHA } from '../yThuc/sosCha.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';

const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
/** Khoá `demo_config`: bước (3) đặt hạn việc chờ cũ đã chạy — giá trị = ngày chạy = mốc N91 (`viecDaXong`). */
export { KHOA_N91 };

export function migratePrN91(conn: any, applied: string[]): void {
  if (!co(conn, 'sos_coordination_actions') || !co(conn, 'viec_bao_ph') || !co(conn, 'meeting_phan')) return;
  if (!co(conn, 'viec_sos_cha')) { conn.exec(BANG_SOS_CHA); applied.push('N91: bảng viec_sos_cha.'); }
  const luot = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
     WHERE x.status = 'pending' AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}`).all() as { id: number }[]).map((r) => r.id);
  const homNay = demoToday(), moi = addDaysIso(homNay, 4);
  const motLan = co(conn, 'demo_config') && !conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N91);
  const datKhoa = () => { if (motLan) conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N91, homNay, new Date().toISOString()); };
  if (!luot.length) { datKhoa(); return; }   // rà #2387: không lượt nào để đổi vẫn khoá — lần migrate sau không đặt hạn ngầm cho việc chờ mới (DB mới: `napDuLieuNen` đặt sẵn)
  const dem = () => (conn.prepare(`SELECT (SELECT COUNT(*) FROM viec_bao_ph WHERE phoi_hop_id IS NOT NULL AND trang_thai = 'mo') AS tvv, (SELECT COUNT(*) FROM meeting_phan) AS mp`).get() as any);
  const truoc = dem();
  for (let i = 0; i < luot.length; i += 200) dongBoViecTvvLuot(luot.slice(i, i + 200));
  for (const id of luot) moPhanMeetingLuot(id);
  const sau = dem();
  /* (3) hạn mới đã qua của việc chờ trước đây không hạn → hôm nay + 4 — MỘT lần. */
  const cho = !motLan ? [] : conn.prepare(`SELECT x.id, x.kind, x.created_at, x.pb_moc, b.code AS cn FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id LEFT JOIN branches b ON b.id = ${CHI_NHANH_EM}
      WHERE x.attempt_id IN (SELECT value FROM json_each(?)) AND x.status = 'pending' AND x.han_chon IS NULL AND x.kind NOT IN ('talk_family', 'bao_ph_tvv')`).all(JSON.stringify(luot)) as any[];
  const doi = cho.filter((x) => !laMeetingCx(x.kind) && viecCua(x.kind, x.pb_moc ?? null)?.hanNgay == null && (hanPhoiHop(x.kind, x.created_at, null, x.pb_moc ?? null) ?? moi) < moi);
  if (doi.length) conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ? WHERE id IN (SELECT value FROM json_each(?)) AND han_chon IS NULL`).run(moi, JSON.stringify(doi.map((x) => x.id)));
  datKhoa();
  if (sau.tvv !== truoc.tvv || sau.mp !== truoc.mp || doi.length) {
    const theoCn = new Map<string, number>();
    for (const x of doi) theoCn.set(x.cn ?? '?', (theoCn.get(x.cn ?? '?') ?? 0) + 1);
    applied.push(`N91: ${luot.length} lượt SOS đang chạy — +${sau.tvv - truoc.tvv} việc TVV mở, +${sau.mp - truoc.mp} phần Meeting, ${doi.length} việc GVCN chờ đặt hạn ${moi}`
      + `${doi.length ? ` (${[...theoCn].map(([k, n]) => `${k} ${n}`).join(' · ')})` : ''}.`);
  }
}
