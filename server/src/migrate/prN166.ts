/**
 * N166 (chủ SP 08/12 tối) — XOÁ VIỆC PHỐI HỢP SOS CŨ, MỘT LẦN lúc deploy (khoá `demo_config` `KHOA_N166`, giá trị = ngày chạy; DB mới: `napDuLieuNen` đặt sẵn '').
 * "mạnh tay xóa thẳng những tuyến task … liên quan đến phối hợp SOS cũ từ tháng 11 trở về quá khứ, cái gì từ tháng 12 thì giữ".
 * Lượt Mock có việc Phối hợp ĐẦU TIÊN tạo trước 01/12/2026 giờ VN (= 2026-11-30 17:00 UTC) → xoá CẢ TUYẾN của lượt:
 *   · việc Phối hợp (`sos_coordination_actions`), phần Meeting (`meeting_phan`), việc TVV Trao đổi với PH (`viec_bao_ph` + lần ghi), việc chính `viec_sos_cha`;
 *   · người theo dõi / lịch sử giao / hạn / mô tả / kết quả / Khẩn của các việc đó + việc chính (loại 'sos', id = lượt), bản ghi đảo, bỏ theo dõi tuyến, tệp đính kèm;
 *   · chuông của các việc đó (giao việc `gv:*`, TVV đóng `bao-ph-dong:*`, nhắc `nhac:{khoá dòng}:*`, entity `sos_coordination_action`);
 *   · việc con tay trỏ các việc đó → `cha_id` 0 như `donViec` (giữ `cha_loai`: không lên bảng Vận hành).
 * GIỮ: lượt, điểm, Case, PA, chuông "SOS n" (`sos:`), nhật ký hệ thống, sổ nghĩa vụ (đêm tự đánh dấu 'da-xoa').
 * Rà #2779 P2-1: id lượt đã xoá ghi vào `KHOA_LUOT_N166` (JSON) → `syncSosCoordination` không sinh lại tuyến khi lượt đó tính lại (sửa điểm, đổi môn đăng ký, vắng, lịch Test…).
 */
import { demoToday } from '../demoConfig.ts';

export const KHOA_N166 = 'pr_n166_xoa_phoi_hop_cu_da_chay';
/** Id lượt đã xoá tuyến (mảng JSON) — chỉ có khi N166 xoá ≥ 1 lượt (DB mới không có khoá này). */
export const KHOA_LUOT_N166 = 'pr_n166_luot_da_xoa';
/** 01/12/2026 00:00 giờ VN. */
export const MOC_N166 = '2026-11-30 17:00:00';
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
const J = '(SELECT value FROM json_each(?))';

export type DemN166 = { luot: number; phoiHop: number; meeting: number; tvv: number; chuong: number; tep: number };

/** Id lượt bị xoá tuyến — CHỈ ĐỌC (phép kiểm + đếm trước khi chạy). */
export function luotN166(conn: any): number[] {
  return (conn.prepare(`SELECT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE COALESCE(a.kind, 'mock') = 'mock' GROUP BY x.attempt_id HAVING MIN(datetime(x.created_at)) < ?`).all(MOC_N166) as any[]).map((r) => r.id as number);
}

export function xoaPhoiHopCu(conn: any, A: readonly number[]): DemN166 {
  const dem: DemN166 = { luot: A.length, phoiHop: 0, meeting: 0, tvv: 0, chuong: 0, tep: 0 };
  if (!A.length) return dem;
  const ids = (sql: string, json: string) => (conn.prepare(sql).all(json) as any[]).map((r) => r.id as number);
  const jA = JSON.stringify(A);
  const X = ids(`SELECT id FROM sos_coordination_actions WHERE attempt_id IN ${J}`, jA);
  const jX = JSON.stringify(X);
  const M = co(conn, 'meeting_phan') ? ids(`SELECT id FROM meeting_phan WHERE phoi_hop_id IN ${J}`, jX) : [];
  const B = co(conn, 'viec_bao_ph') ? ids(`SELECT id FROM viec_bao_ph WHERE phoi_hop_id IN ${J}`, jX) : [];
  const theoLoai: [string, string, readonly number[]][] = [['phoi_hop', 'sos_coordination_actions', X], ['meeting', 'meeting_phan', M], ['bao_ph', 'viec_bao_ph', B], ['sos', 'viec_sos_cha', A]];
  const chay = (bang: string, sql: string, ...a: unknown[]) => co(conn, bang) ? Number(conn.prepare(sql).run(...a).changes ?? 0) : 0;

  for (const [loai, bang, ds] of theoLoai) {
    if (!ds.length) continue;
    const j = JSON.stringify(ds);
    for (const [b, cot] of [['viec_theo_doi', 'ref_id'], ['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'], ['viec_ket_qua', 'ref_id'], ['viec_khan', 'ref_id']]) {
      chay(b, `DELETE FROM ${b} WHERE loai = ? AND ${cot} IN ${J}`, loai, j);
    }
    chay('ghi_dao', `DELETE FROM ghi_dao WHERE (bang = ? OR (loai = 'bo_theo_doi' AND bang LIKE ?)) AND doi_tuong_id IN ${J}`, bang, `viec_theo_doi:${loai}:%`, j);
    chay('tasks', `UPDATE tasks SET cha_id = 0 WHERE cha_loai = ? AND cha_id IN ${J}`, loai, j);
  }
  chay('tuyen_bo_theo_doi', `DELETE FROM tuyen_bo_theo_doi WHERE loai = 'phoi_hop' AND CAST(khoa AS INTEGER) IN ${J}`, jA);
  /* ponytail (rà #2779 P3-5): KHÔNG xoá nội dung tệp trong kho — migrate chạy CỤC BỘ trên bản chép (cach-deploy), không với tới Netlify Blobs; tệp còn lại là mồ côi vô hại
     (như `xoaTepSauGiaoDich` khi xoá lỗi), chỉ đếm vào dòng báo. Cần dọn thì chạy một lệnh dọn kho theo `url` không còn dòng `attachments` trên Netlify. */
  dem.tep = chay('attachments', `DELETE FROM attachments WHERE owner_type = 'sos_coordination_action' AND owner_id IN ${J} AND kind = 'file'`, jX);
  chay('attachments', `DELETE FROM attachments WHERE owner_type = 'sos_coordination_action' AND owner_id IN ${J}`, jX);

  /* Chuông: tiền tố + id (CAST lấy phần số đầu của phần sau tiền tố). `_` trong LIKE khớp mọi ký tự — tiền tố cùng độ dài khác chữ không có. */
  const chuong: [string, readonly number[]][] = [
    ['gv:phoi_hop:', X], ['gv:meeting:', M], ['gv:bao_ph:', B], ['gv:sos:', A], ['bao-ph-dong:', B],
    ['nhac:phoi_hop_viec:', X], ['nhac:meeting_xep_lich:', M], ['nhac:meeting_ket_qua:', M], ['nhac:bao-ph:', B], ['nhac:sos_cha:', A],
  ];
  for (const [tt, ds] of chuong) {
    if (ds.length) dem.chuong += chay('notifications', `DELETE FROM notifications WHERE dedup_key LIKE ? AND CAST(substr(dedup_key, ?) AS INTEGER) IN ${J}`, `${tt}%`, tt.length + 1, JSON.stringify(ds));
  }
  dem.chuong += chay('notifications', `DELETE FROM notifications WHERE entity_type = 'sos_coordination_action' AND entity_id IN ${J}`, jX);

  /* Dòng việc: con trước cha (viec_bao_ph_lan → viec_bao_ph, meeting_phan → sos_coordination_actions). */
  if (B.length) {
    chay('viec_bao_ph_lan', `DELETE FROM viec_bao_ph_lan WHERE viec_id IN ${J}`, JSON.stringify(B));
    dem.tvv = chay('viec_bao_ph', `DELETE FROM viec_bao_ph WHERE id IN ${J}`, JSON.stringify(B));
  }
  if (M.length) dem.meeting = chay('meeting_phan', `DELETE FROM meeting_phan WHERE id IN ${J}`, JSON.stringify(M));
  chay('viec_sos_cha', `DELETE FROM viec_sos_cha WHERE attempt_id IN ${J}`, jA);
  dem.phoiHop = chay('sos_coordination_actions', `DELETE FROM sos_coordination_actions WHERE id IN ${J}`, jX);
  const cu = (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(KHOA_LUOT_N166) as any)?.value;
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)')
    .run(KHOA_LUOT_N166, JSON.stringify([...new Set([...(cu ? JSON.parse(cu) as number[] : []), ...A])]), new Date().toISOString());
  return dem;
}

export function migratePrN166(conn: any, applied: string[]): DemN166 | null {
  if (!co(conn, 'demo_config') || !co(conn, 'sos_coordination_actions')) return null;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_N166)) return null;
  const dem = xoaPhoiHopCu(conn, luotN166(conn));
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N166, demoToday(), new Date().toISOString());
  if (dem.luot) {
    applied.push(`N166: xoá tuyến Phối hợp SOS cũ (việc tạo trước 01/12/2026) của ${dem.luot} lượt — ${dem.phoiHop} việc Phối hợp, ${dem.meeting} phần Meeting, `
      + `${dem.tvv} việc TVV, ${dem.chuong} chuông${dem.tep ? `, ${dem.tep} tệp đính kèm (nội dung còn trong kho, mồ côi)` : ''}. Lượt / điểm / Case / PA giữ.`);
  }
  return dem;
}
