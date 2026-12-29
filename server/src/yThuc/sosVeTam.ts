/**
 * N541 (chủ SP 29/12), nối N134: lượt Mock FT đã chốt SOS mà HẾT CHỐT (xếp lại lịch, dời tuần, khôi phục phần thi, bỏ vắng, xoá điểm, Hoàn tác) → SOS tạm, việc SOS rút ngay.
 * MỘT hàm cho lúc chạy (`raiseSignalsForResult`) và hai migrate (`prN134`, `dot62g`):
 *   · bước điền sẵn Cần xử lý mà CHƯA AI GHI (không kết quả / mô tả / bình luận / tệp / việc con riêng, việc TVV chưa ghi lần gọi, họp chưa xếp lịch / ghi kết quả), cả dòng "Chọn bước" →
 *     "Đã bỏ · SOS về tạm" (`system_ve_tam`); lượt chốt lại thì tự hồi (`syncSosCoordination`), việc TVV / phần Meeting theo nguồn;
 *   · bước đang chờ Head duyệt bỏ → cũng về tạm, thẻ tự đóng;
 *   · Case do CHÍNH lượt mở, kỹ năng còn dưới kỳ vọng, chưa ai đụng → Case tạm: hết hạn, PA quy chế chờ huỷ; chốt lại thì `chotCaseTam` đặt hạn + PA mới. Kỹ năng vừa mất điểm:
 *     `reconcileCorrectedScores` lo. Case theo từ MT trước giữ thật, chỉ PA chờ của lượt này rút;
 *   · đã có người ghi → GIỮ;
 *   · tin CHƯA ĐỌC của lượt, việc, Case vừa rút → xoá (đã đọc giữ);
 *   · việc chính SOS hết việc con thì KHÔNG thành "Tự xong": biến khỏi Công việc, panel mở lại vẫn đủ nội dung (`ChaSos.veTam`).
 * Gọi TRONG giao dịch của nơi gọi, chạy lặp không đổi thêm.
 */
import { KIND_CHON_BUOC, LY_DO_CHO_DUYET_BO, LY_DO_VE_TAM, laMeetingCx } from '../../../shared/domain/index.ts';
import { db } from '../db.ts';
import { nowNghiepVu } from '../demoConfig.ts';
import { conflict, nowIso } from '../util.ts';
import { CASE_CHUA_DUNG, goChuCase } from '../cases/sos.ts';
import { UNCONFIRMED_PRESET, dongBoTrangThaiCase, rutPaChoCuaLuot } from '../cases/sosState.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';
import { writeAudit } from '../platform/audit.ts';
import { dongPhanMeeting } from '../worklist/giaoViec.ts';
import { dongBoViecTvvLuot } from './baoPhTvv.ts';
import { baoMeeting, khepDongChon } from './chonBuocSos.ts';
import { DOI_TUONG_BO } from './phoiHop.ts';
import { goTuXongSos } from './sosCha.ts';

export type LuotVeTam = { attemptId: number; viecBo: number[]; caseVeTam: number[] };
export const CHU_VE_TAM = 'SOS về tạm, chờ đủ điểm';
/** Người đang mở việc mà việc vừa rút: bấm lưu → câu này, web tải lại panel (không báo lỗi chung "do hệ thống bỏ"). */
export const loiVeTam = () => conflict(CHU_VE_TAM, { veTam: true });
export const buocVeTam = (phoiHopId: number | null | undefined): boolean => !!phoiHopId
  && !!db().prepare(`SELECT 1 FROM sos_coordination_actions WHERE id = ? AND status = 'removed' AND remove_reason_code = '${LY_DO_VE_TAM}'`).get(phoiHopId);

/** Bước `x` đã có người ghi, ở chính nó hoặc việc con của nó. */
const DA_GHI = `(EXISTS (SELECT 1 FROM viec_bao_ph b JOIN viec_bao_ph_lan l ON l.viec_id = b.id WHERE b.phoi_hop_id = x.id)
  OR EXISTS (SELECT 1 FROM meeting_phan m WHERE m.phoi_hop_id = x.id AND (m.trang_thai = 'xong' OR m.ngay_gio IS NOT NULL OR m.ket_qua IS NOT NULL))
  OR EXISTS (SELECT 1 FROM attachments f WHERE f.owner_type = 'sos_coordination_action' AND f.owner_id = x.id)
  OR EXISTS (SELECT 1 FROM (SELECT 'phoi_hop' AS loai, x.id AS id UNION ALL SELECT 'bao_ph', b.id FROM viec_bao_ph b WHERE b.phoi_hop_id = x.id UNION ALL SELECT 'meeting', m.id FROM meeting_phan m WHERE m.phoi_hop_id = x.id) v
    WHERE EXISTS (SELECT 1 FROM viec_ket_qua k WHERE k.loai = v.loai AND k.ref_id = v.id) OR EXISTS (SELECT 1 FROM viec_mo_ta k WHERE k.loai = v.loai AND k.ref_id = v.id)
      OR EXISTS (SELECT 1 FROM viec_binh_luan k WHERE k.loai = v.loai AND k.ref_id = v.id AND k.xoa_luc IS NULL)
      OR EXISTS (SELECT 1 FROM attachments k WHERE k.owner_type = 'gv_' || v.loai AND k.owner_id = v.id)
      OR EXISTS (SELECT 1 FROM tasks k WHERE k.cha_loai = v.loai AND k.cha_id = v.id)))`;

/** `ghi` = false: chỉ đếm (`kiem-truoc`). Trả từng lượt đổi gì. */
export function veTamSos(conn: any, ids: readonly number[], ghi: boolean, dem: { chuong: number } = { chuong: 0 }): LuotVeTam[] {
  const ra: LuotVeTam[] = [];
  /* Khoá tin có đuôi ":" → quét khoảng theo chỉ mục `dedup_key`. */
  const xoaTin = (dau: readonly string[]) => { dem.chuong += Number(conn.prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM json_each(?) j
      JOIN notifications n ON n.dedup_key >= j.value AND n.dedup_key < substr(j.value, 1, length(j.value) - 1) || ';' WHERE n.read_at IS NULL)`).run(JSON.stringify(dau)).changes ?? 0); };
  for (const aid of ids) {
    const buoc = conn.prepare(`SELECT x.id, x.kind, x.status FROM sos_coordination_actions x WHERE x.attempt_id = ? AND x.preset = 1
        AND ((x.status = 'pending' AND (x.kind = '${KIND_CHON_BUOC}' OR NOT ${DA_GHI})) OR (x.status = 'removed' AND x.remove_reason_code = '${LY_DO_CHO_DUYET_BO}'))`).all(aid) as { id: number; kind: string; status: string }[];
    const cases = (conn.prepare(`SELECT c.id, c.tam, (c.tam = 0 AND ${CASE_CHUA_DUNG('c', 'c.attempt_id')}
          AND NOT EXISTS (SELECT 1 FROM case_issues i WHERE i.case_id = c.id AND i.role = 'primary' AND i.created_by IS NOT NULL)
          AND NOT EXISTS (SELECT 1 FROM viec_binh_luan k WHERE k.loai = 'case' AND k.ref_id = c.id AND k.xoa_luc IS NULL)
          AND NOT EXISTS (SELECT 1 FROM task_case_links k WHERE k.case_id = c.id)
          AND EXISTS (SELECT 1 FROM case_signals g JOIN assessment_scores s ON s.attempt_id = g.attempt_id AND s.skill = g.skill
            WHERE g.case_id = c.id AND g.attempt_id = c.attempt_id AND g.status = 'linked' AND s.band < COALESCE(g.expectation, 99))) AS ve,
        c.chon_sos IS NOT NULL AS chon,
        (EXISTS (SELECT 1 FROM case_interventions p WHERE p.case_id = c.id AND p.moc_tu_luot = c.attempt_id AND p.status = 'planned' AND ${UNCONFIRMED_PRESET('p')})
          AND EXISTS (SELECT 1 FROM case_interventions p WHERE p.case_id = c.id AND p.status != 'cancelled' AND NOT ${UNCONFIRMED_PRESET('p')})) AS rut
      FROM sos_cases c WHERE c.attempt_id = ? AND c.status != 'done' ORDER BY c.id`).all(aid) as { id: number; tam: number; ve: number; chon: number; rut: number }[]).filter((c) => c.ve || c.chon || c.rut);
    if (!buoc.length && !cases.length) continue;
    /* Tuyến đã mở mà còn thẻ thì dòng chọn chỉ chờ thẻ: thẻ đóng thì nó xong, không phải bước bị rút. */
    const chon = buoc.find((x) => x.kind === KIND_CHON_BUOC && x.status === 'pending');
    const daMo = !!chon && !!conn.prepare(`SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ? AND preset = 1 AND kind != '${KIND_CHON_BUOC}'`).get(aid);
    const viec = buoc.filter((x) => !(daMo && x === chon)), ve = cases.filter((c) => c.ve);
    ra.push({ attemptId: aid, viecBo: viec.map((x) => x.id), caseVeTam: ve.map((c) => c.id) });
    if (!ghi) continue;
    const luc = nowIso(), rut = JSON.stringify(buoc.map((x) => x.id));
    const con = conn.prepare(`SELECT 'gv:phoi_hop:' || value || ':' AS k FROM json_each(?1) UNION ALL SELECT 'gv:bao_ph:' || id || ':' FROM viec_bao_ph WHERE phoi_hop_id IN (SELECT value FROM json_each(?1))
        UNION ALL SELECT d.k || m.id || ':' FROM meeting_phan m, (SELECT 'gv:meeting:' AS k UNION ALL SELECT 'hop-moi:') d WHERE m.phoi_hop_id IN (SELECT value FROM json_each(?1))`).all(rut) as { k: string }[];
    xoaTin([`sos:${aid}:`, ...con.map((x) => x.k)]);
    for (const { id } of conn.prepare(`SELECT DISTINCT doi_tuong_id AS id FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND doi_tuong_loai = '${DOI_TUONG_BO}' AND doi_tuong_id IN (SELECT value FROM json_each(?))`).all(rut) as { id: number }[]) {
      chotYeuCau(conn, { doiTuongLoai: DOI_TUONG_BO, doiTuongId: id }, 'tu_dong', { lyDo: CHU_VE_TAM });
    }
    const dangXong = !!conn.prepare('SELECT 1 FROM viec_sos_cha WHERE attempt_id = ? AND xong_luc IS NOT NULL').get(aid);
    if (viec.length) {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = '${LY_DO_VE_TAM}', remove_reason_text = NULL, removed_by = NULL, removed_at = ?2, updated_at = ?2
          WHERE id IN (SELECT value FROM json_each(?1))`).run(JSON.stringify(viec.map((x) => x.id)), luc);
      for (const x of viec) if (laMeetingCx(x.kind)) dongPhanMeeting(x.id);
      dongBoViecTvvLuot([aid]);
    }
    if (daMo) khepDongChon(chon!.id);
    if (!dangXong) goTuXongSos(aid, true);   // trigger thấy hết việc con nên vừa khép việc chính
    if (!(conn.prepare('SELECT con_mo FROM v_sos_cha_dem WHERE attempt_id = ?').get(aid) as { con_mo: number }).con_mo) xoaTin([`gv:sos:${aid}:`]);
    conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 've_tam', NULL, NULL, NULL, ?)`).run(aid, nowNghiepVu());
    writeAudit({ actorUserId: null, action: 'sos_coordination.sync', entityType: 'assessment_attempt', entityId: aid, entityLabel: CHU_VE_TAM, after: { removed: viec.length, caseTam: ve.length } });
    for (const c of ve) {
      dem.chuong += Number(conn.prepare(`DELETE FROM notifications WHERE read_at IS NULL AND ((entity_type = 'sos_case' AND entity_id = ?) OR dedup_key IN (?, ?))`).run(c.id, `case_open:${c.id}`, `sos-case:${c.id}`).changes ?? 0);
      conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'system_closed', updated_at = ? WHERE case_id = ? AND ${UNCONFIRMED_PRESET('case_interventions')} AND status != 'cancelled'`).run(luc, c.id);
      conn.prepare('UPDATE sos_cases SET tam = 1, han_xac_nhan = NULL, updated_at = ? WHERE id = ?').run(luc, c.id);
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'tam', '0', '1', NULL, ?)`).run(c.id, luc);
    }
    /* Không thì hàm đêm `chinhKyNangCho` thấy Case chờ mà dòng chọn hết chờ, đưa Case tạm vào Thùng rác. */
    conn.prepare('UPDATE sos_cases SET chon_sos = NULL, dismiss_reason_text = NULL, updated_at = ? WHERE id IN (SELECT value FROM json_each(?))').run(luc, JSON.stringify(cases.filter((c) => c.chon).map((c) => c.id)));
    rutPaChoCuaLuot(cases.filter((c) => c.rut && !c.ve).map((c) => c.id), aid);
    for (const c of cases) dongBoTrangThaiCase(c.id);
    goChuCase([aid], true);
  }
  return ra;
}

/**
 * N541 ③: lượt về tạm nay CHỐT LẠI, các bước `chay` vừa hồi (`syncSosCoordination`, hạn từng bước đã tính lại) → hạn việc chính và "Máy báo SOS" theo lần chốt này
 * (`SOS_LUC` đọc dòng `chot_lai`), việc chính mở lại nếu trong lúc tạm đã tự xong, tin đã đọc của lần chốt trước nhường khoá để tin mới tới được. TRONG tx.
 */
export function chotLaiSos(attemptId: number, studentId: number, chay: readonly number[]): void {
  const conn = db(), luc = nowNghiepVu();
  conn.prepare('UPDATE viec_sos_cha SET han_chon = NULL WHERE attempt_id = ?').run(attemptId);
  conn.prepare(`UPDATE notifications SET dedup_key = dedup_key || ':cu:' || id WHERE dedup_key >= ?1 || ':' AND dedup_key < ?1 || ';' AND dedup_key NOT LIKE '%:cu:%'`).run(`sos:${attemptId}`);
  conn.prepare(`UPDATE meeting_phan SET han_chon = NULL WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(chay));
  goTuXongSos(attemptId);
  conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'chot_lai', NULL, NULL, NULL, ?)`).run(attemptId, luc);
  baoMeeting(chay, studentId);
}
