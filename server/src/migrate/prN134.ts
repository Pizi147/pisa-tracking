/**
 * N134 (chủ SP 03/12, "Đồng ý") — LƯỢT ĐÃ LỠ CHỐT SOS SAI VỀ TẠM, MỘT LẦN (khoá `demo_config` `KHOA_N134`, giá trị = ngày chạy; DB mới: `napDuLieuNen` đặt sẵn '').
 * Luật cũ OV-1c coi kỹ năng vắng / dời tuần là "đã xong" → lượt Mock FT chốt SOS khi mới có một phần điểm (chủ SP: "HV chưa đủ điểm tại sao đã có SOS?").
 * Luật mới (`kyNangXongThieu`): chỉ huỷ / Không dự thi là cuối. Lượt nào theo luật mới CHƯA CHỐT mà đang mang việc của lượt chốt:
 *   · việc Phối hợp (việc con SOS) Cần xử lý mà CHƯA AI GHI (không kết quả / mô tả riêng, việc TVV chưa ghi lần gọi, Meeting chưa xếp lịch / ghi kết quả) →
 *     "Đã bỏ · hệ thống" (`system_ve_tam`, có nhật ký) — lượt chốt lại thì tự hồi (`syncSosCoordination`), việc TVV / phần Meeting theo nguồn;
 *   · Case của CHÍNH lượt (không tạm, chưa xong) mà chưa ai đụng (chỉ có PA quy chế chờ xác nhận, không tệp, không mô tả GV) → Case tạm: hết hạn xác nhận,
 *     PA quy chế chờ huỷ (`system_closed`) — chốt lại thì `chotCaseTam` đặt hạn + PA quy chế mới như Case vừa chốt;
 *   · việc / Case đã có người ghi → GIỮ nguyên;
 *   · chuông CHƯA ĐỌC của lượt (SOS n), của việc vừa bỏ (giao việc / TVV / phần Meeting) và Case vừa về tạm → xoá (đã đọc giữ);
 *   · lượt mọi việc do hệ thống bỏ → KHÔNG còn việc chính "SOS · HV" (không "Tự xong" — `LUOT_CO_VIEC_SONG` ở sosCha.ts).
 * Phần rút việc nay ở `yThuc/sosVeTam.ts` (N541: lúc chạy và migrate `dot62g` dùng chung).
 * Nhật ký migrate: số lượt / việc / Case / chuông (không tên).
 */
import { demoToday } from '../demoConfig.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { scoringModeOf } from '../fasttrack/skillSchedule.ts';
import { isFastTrackMock } from '../cases/sosAuto.ts';
import { veTamSos, type LuotVeTam } from '../yThuc/sosVeTam.ts';
import { LY_DO_CHO_DUYET_BO, laMt0 } from '../../../shared/domain/index.ts';

export const KHOA_N134 = 'pr_n134_sos_ve_tam_da_chay';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

/** Lượt Mock FT chưa huỷ có việc Phối hợp Cần xử lý hoặc Case thật đang mở của chính lượt, mà theo luật N134 CHƯA CHỐT — CHỈ ĐỌC. */
export function luotChotSaiN134(conn: any): number[] {
  const ung = conn.prepare(
    `SELECT a.* FROM assessment_attempts a
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
        AND (EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.preset = 1 AND (x.status = 'pending' OR (x.status = 'removed' AND x.remove_reason_code = '${LY_DO_CHO_DUYET_BO}')))
          OR EXISTS (SELECT 1 FROM sos_cases c WHERE c.attempt_id = a.id AND (c.tam = 0 OR c.chon_sos IS NOT NULL) AND c.status != 'done'))`,
  ).all() as any[];
  return ung.filter((a) => !laMt0(a) && isFastTrackMock(a, scoringModeOf(a)) && !resultOf(a).chot).map((a) => a.id as number);
}

export function migratePrN134(conn: any, applied: string[]): LuotVeTam[] {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_coordination_actions') || !co(conn, 'sos_cases')) return [];
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N134)) return [];
  const dem = { chuong: 0 };
  const ra = veTamSos(conn, luotChotSaiN134(conn), true, dem);
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N134, demoToday(), new Date().toISOString());
  if (ra.length) {
    applied.push(`N134: ${ra.length} lượt chưa đủ điểm về SOS tạm — bỏ ${ra.reduce((n, d) => n + d.viecBo.length, 0)} việc Phối hợp chưa ai ghi, `
      + `${ra.reduce((n, d) => n + d.caseVeTam.length, 0)} Case chưa ai đụng về Case tạm, xoá ${dem.chuong} chuông chưa đọc.`);
  }
  return ra;
}

