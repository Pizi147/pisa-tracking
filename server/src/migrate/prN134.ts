/**
 * N134 (chủ SP 03/12, "Đồng ý") — LƯỢT ĐÃ LỠ CHỐT SOS SAI VỀ TẠM, MỘT LẦN (khoá `demo_config` `KHOA_N134`, giá trị = ngày chạy; DB mới: `napDuLieuNen` đặt sẵn '').
 * Luật cũ OV-1c coi kỹ năng vắng / dời tuần là "đã xong" → lượt Mock FT chốt SOS khi mới có một phần điểm (chủ SP: "HV chưa đủ điểm tại sao đã có SOS?").
 * Luật mới (`kyNangXongThieu`): chỉ huỷ / Không dự thi là cuối. Lượt nào theo luật mới CHƯA CHỐT mà đang mang việc của lượt chốt:
 *   · việc Phối hợp (việc con SOS) Cần xử lý mà CHƯA AI GHI (không kết quả / mô tả riêng, việc TVV chưa ghi lần gọi, Meeting chưa xếp lịch / ghi kết quả) →
 *     "Đã bỏ · hệ thống" (`system_sos_changed`, có nhật ký) — lượt chốt lại thì tự hồi (`syncSosCoordination`), việc TVV / phần Meeting theo nguồn;
 *   · Case của CHÍNH lượt (không tạm, chưa xong) mà chưa ai đụng (chỉ có PA quy chế chờ xác nhận, không tệp, không mô tả GV) → Case tạm: hết hạn xác nhận,
 *     PA quy chế chờ huỷ (`system_closed`) — chốt lại thì `chotCaseTam` đặt hạn + PA quy chế mới như Case vừa chốt;
 *   · việc / Case đã có người ghi → GIỮ nguyên;
 *   · chuông CHƯA ĐỌC của lượt (SOS n), của việc vừa bỏ (giao việc / TVV / phần Meeting) và Case vừa về tạm → xoá (đã đọc giữ);
 *   · lượt mọi việc do hệ thống bỏ → KHÔNG còn việc chính "SOS · HV" (không "Tự xong" — `LUOT_CO_VIEC_SONG` ở sosCha.ts).
 * Nhật ký migrate: số lượt / việc / Case / chuông (không tên).
 */
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { scoringModeOf } from '../fasttrack/skillSchedule.ts';
import { isFastTrackMock } from '../cases/sosAuto.ts';
import { dongBoTrangThaiCase } from '../cases/sosState.ts';
import { writeAudit } from '../platform/audit.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { dongPhanMeeting } from '../worklist/giaoViec.ts';
import { laMeetingCx, laMt0 } from '../../../shared/domain/index.ts';

export const KHOA_N134 = 'pr_n134_sos_ve_tam_da_chay';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export type DongN134 = { attemptId: number; viecBo: number[]; caseVeTam: number[] };

/** Lượt Mock FT chưa huỷ có việc Phối hợp Cần xử lý hoặc Case thật đang mở của chính lượt, mà theo luật N134 CHƯA CHỐT — CHỈ ĐỌC. */
export function luotChotSaiN134(conn: any): number[] {
  const ung = conn.prepare(
    `SELECT a.* FROM assessment_attempts a
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
        AND (EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.preset = 1)
          OR EXISTS (SELECT 1 FROM sos_cases c WHERE c.attempt_id = a.id AND c.tam = 0 AND c.status != 'done'))`,
  ).all() as any[];
  return ung.filter((a) => !laMt0(a) && isFastTrackMock(a, scoringModeOf(a)) && !resultOf(a).chot).map((a) => a.id as number);
}

/** Kế hoạch (`ghi` = false: chỉ đếm, cho `kiem-truoc`) hoặc làm thật. Trả từng lượt đổi gì. */
export function veTamN134(conn: any, ids: readonly number[], ghi: boolean, dem: { chuong: number } = { chuong: 0 }): DongN134[] {
  /* Rà #2629 (4): chuông CHƯA ĐỌC của lượt / việc / Case vừa về tạm (bấm vào ra việc "Đã bỏ") → xoá; chuông đã đọc giữ (lịch sử người nhận). */
  const xoaChuong = (sql: string, ...a: unknown[]) => { if (co(conn, 'notifications')) dem.chuong += Number(conn.prepare(`DELETE FROM notifications WHERE read_at IS NULL AND (${sql})`).run(...a).changes ?? 0); };
  const coKq = co(conn, 'viec_ket_qua'), coMoTa = co(conn, 'viec_mo_ta');
  const daGhiRieng = (loai: string, id: number) => (coKq && !!conn.prepare('SELECT 1 FROM viec_ket_qua WHERE loai = ? AND ref_id = ?').get(loai, id))
    || (coMoTa && !!conn.prepare('SELECT 1 FROM viec_mo_ta WHERE loai = ? AND ref_id = ?').get(loai, id));
  const ra: DongN134[] = [];
  const luc = nowIso();
  for (const aid of ids) {
    const viec = (conn.prepare(`SELECT id, kind FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' AND preset = 1`).all(aid) as any[]).filter((x) => {
      if (daGhiRieng('phoi_hop', x.id)) return false;
      const tvv = conn.prepare('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?').all(x.id) as any[];
      if (tvv.some((v) => conn.prepare('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ?').get(v.id) || daGhiRieng('bao_ph', v.id))) return false;
      const phan = co(conn, 'meeting_phan') ? conn.prepare('SELECT id, trang_thai, ngay_gio, ket_qua FROM meeting_phan WHERE phoi_hop_id = ?').all(x.id) as any[] : [];
      return !phan.some((m) => m.trang_thai === 'xong' || m.ngay_gio || m.ket_qua || daGhiRieng('meeting', m.id));
    });
    const cases = (conn.prepare(`SELECT c.id FROM sos_cases c WHERE c.attempt_id = ? AND c.tam = 0 AND c.status != 'done'
        AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = c.id AND iv.status != 'cancelled' AND NOT (iv.preset = 1 AND iv.confirmed_at IS NULL))
        AND NOT EXISTS (SELECT 1 FROM attachments f WHERE f.owner_type = 'sos_case' AND f.owner_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM case_issues i WHERE i.case_id = c.id AND i.role = 'primary' AND i.created_by IS NOT NULL)`).all(aid) as any[]).map((c) => c.id as number);
    if (!viec.length && !cases.length) continue;
    ra.push({ attemptId: aid, viecBo: viec.map((x) => x.id), caseVeTam: cases });
    if (!ghi) continue;
    xoaChuong('dedup_key LIKE ?', `sos:${aid}:%`);   // chuông "SOS n · HV" lúc lỡ chốt — lượt nay SOS tạm
    for (const x of viec) {
      xoaChuong('dedup_key LIKE ?', `gv:phoi_hop:${x.id}:%`);
      for (const v of conn.prepare('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?').all(x.id) as any[]) xoaChuong('dedup_key LIKE ?', `gv:bao_ph:${v.id}:%`);
      if (co(conn, 'meeting_phan')) for (const m of conn.prepare('SELECT id FROM meeting_phan WHERE phoi_hop_id = ?').all(x.id) as any[]) xoaChuong('dedup_key LIKE ?', `gv:meeting:${m.id}:%`);
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed', removed_by = NULL, removed_at = ?, updated_at = ?
          WHERE id = ? AND status = 'pending'`).run(luc, luc, x.id);
      if (laMeetingCx(x.kind)) dongPhanMeeting(x.id);
    }
    if (viec.length) {
      dongBoViecTvvLuot([aid]);   // việc TVV của nguồn vừa bỏ → "Đã bỏ · hệ thống"; lượt chốt lại → mở lại
      writeAudit({ actorUserId: null, action: 'sos_coordination.sync', entityType: 'assessment_attempt', entityId: aid, entityLabel: 'N134: lượt chưa đủ điểm về SOS tạm', after: { removed: viec.length } });
    }
    for (const id of cases) {
      xoaChuong(`(entity_type = 'sos_case' AND entity_id = ?) OR dedup_key IN (?, ?)`, id, `case_open:${id}`, `sos-case:${id}`);
      conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'system_closed', updated_at = ? WHERE case_id = ? AND preset = 1 AND confirmed_at IS NULL AND status != 'cancelled'`)
        .run(luc, id);
      conn.prepare('UPDATE sos_cases SET tam = 1, han_xac_nhan = NULL, updated_at = ? WHERE id = ?').run(luc, id);
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'tam', '0', '1', NULL, ?)`).run(id, luc);
      dongBoTrangThaiCase(id);
    }
  }
  return ra;
}

export function migratePrN134(conn: any, applied: string[]): DongN134[] {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_coordination_actions') || !co(conn, 'sos_cases')) return [];
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N134)) return [];
  const dem = { chuong: 0 };
  const ra = veTamN134(conn, luotChotSaiN134(conn), true, dem);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N134, demoToday(), new Date().toISOString());
  if (ra.length) {
    applied.push(`N134: ${ra.length} lượt chưa đủ điểm về SOS tạm — bỏ ${ra.reduce((n, d) => n + d.viecBo.length, 0)} việc Phối hợp chưa ai ghi, `
      + `${ra.reduce((n, d) => n + d.caseVeTam.length, 0)} Case chưa ai đụng về Case tạm, xoá ${dem.chuong} chuông chưa đọc.`);
  }
  return ra;
}

