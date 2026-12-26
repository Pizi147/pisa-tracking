import { db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, loi, notFound, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { caseAccess, caseCuaPa, caseDetail, dongTheKetThuc, kiemQuyenPa, loadCase, moLaiRoiLam, moLaiTheKetThuc, recordIntervention } from './cases.ts';
import { choDoiPa, donPaChoCu, dongBoTrangThaiCase, kiemCoMoTa, LY_DO_DU_PA, soPaDangChay, sosCaseState, TOI_DA_PA_CHAY } from './sosState.ts';
import { DOI_PA_TOI_THIEU, INTERVENTION_KIND_LABEL, loaiPaDoi, laPaMacDinh, type InterventionKind } from '../../../shared/domain/index.ts';

/**
 * ĐỀ XUẤT PA KHÁC (OV-13b, mockup OV-13 §8–§9) — PA mặc định (quy chế chưa / đã xác nhận · Bổ trợ) đổi sang loại khác qua Quản lý duyệt. Dùng lại
 * thẻ "Đề xuất PA" (`de_xuat_pa`, đối tượng = PA MỚI chờ duyệt) + `du_lieu.thayPaId`; PA gốc `superseded_by` = PA mới tới khi trả lời (`CHO_DOI_PA`):
 *   · gửi lúc Xác nhận PA → PA gốc CHỜ (chưa chạy), Case "Chờ duyệt đổi PA", việc Xác nhận PA rời danh sách GV;
 *   · gửi khi PA đang chạy → PA gốc vẫn chạy (ghi kết quả như thường);
 *   · Duyệt → PA mới chạy từ ngày duyệt (`respondToPlan`), PA gốc "Đã kết thúc · Đổi PA" (`closed_reason = 'doi_pa'`);
 *   · Từ chối (lý do) / người gửi Rút → PA gốc như trước (việc Xác nhận PA quay lại kèm lý do từ chối).
 * Quyền: người xác nhận được PA gốc (chưa chạy) / ghi kết quả được PA gốc (đang chạy); duyệt: Quản lý (`respondToPlan`).
 */
export type VaoDoiPa = {
  kind?: unknown; description?: unknown; lyDo?: unknown; soBuoi?: unknown;
  performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
};
export type DuLieuDoiPa = { thayPaId: number; lyDo: string; goc: { kind: string; chay: boolean }; followupId?: number | null;
  /** `updated_at` của PA gốc ngay sau khi QL quyết định (`apDungDoiPa`) — PA gốc đổi sau đó thì không Huỷ quyết định được (`doiPaHuyDuoc`). */
  gocLuc?: string };

/** Kiểm (không ghi): PA gốc mở, là PA mặc định, chưa có đề xuất chờ; quyền; loại mới; lý do ≥ 10. Trả PA gốc + Case + lý do đã gọn. */
function kiemDoiPa(p: Principal, goc: any, v: VaoDoiPa) {
  if (!goc) throw notFound('Không tìm thấy phương án.');
  const c = loadCase(goc.case_id);
  const chuaChay = goc.preset === 1 && !goc.confirmed_at && goc.status === 'planned';
  if (chuaChay) caseAccess(goc.case_id).requireEdit(p, 'Bạn chỉ đề xuất đổi PA của kỹ năng mình được phân công (hoặc là Head trong phạm vi).');
  else kiemQuyenPa(p, goc, c, 'Bạn không có quyền đề xuất đổi PA này.', false);
  if (c.status === 'done') throw badRequest('Case đã đóng — không đề xuất đổi PA được.');
  if (!laPaMacDinh(goc)) throw badRequest('Chỉ PA mặc định (quy chế, Bổ trợ) mới đề xuất đổi qua Head — PA khác Điều chỉnh / Thay trực tiếp.');
  if (goc.status !== 'planned' && goc.status !== 'started') throw badRequest('PA này đã kết thúc — không đổi được.');
  if (goc.kind === 'bo_tro' && goc.status === 'planned') throw badRequest('PA Bổ trợ chưa chạy — Xác nhận Case trước.');
  if (choDoiPa(goc)) throw badRequest('PA này đang chờ Head duyệt đổi PA — Rút đề xuất cũ rồi gửi lại.');
  kiemCoMoTa(sosCaseState(goc.case_id));
  /* N157: PA quy chế còn chờ không chiếm chỗ → PA đề xuất là PA thêm, tính vào trần 3. */
  if (chuaChay && soPaDangChay(goc.case_id) >= TOI_DA_PA_CHAY) throw badRequest(LY_DO_DU_PA);
  const kind = String(v.kind ?? '');
  if (!loaiPaDoi().includes(kind)) throw badRequest('Chọn loại PA mới.');
  if (kind === goc.kind) throw badRequest('PA mới phải khác loại PA hiện tại.');
  const lyDo = typeof v.lyDo === 'string' ? v.lyDo.trim() : '';
  if (lyDo.length < DOI_PA_TOI_THIEU) throw loi(400, 'Lý do đổi PA cần ít nhất {n} ký tự.', { n: DOI_PA_TOI_THIEU });
  if (lyDo.length > 1000) throw badRequest('Lý do đổi PA tối đa 1000 ký tự.');
  return { c, chuaChay, kind, lyDo };
}

/** Kiểm trước giao dịch của `updateResult` (PA gốc = PA đang ghi kết quả). */
export function kiemTruocDoiPa(p: Principal, goc: any, v: VaoDoiPa): void { kiemDoiPa(p, goc, v); }

/** Gửi đề xuất — gọi TRONG hoặc NGOÀI giao dịch (lần ghi kết quả + đề xuất một nút gọi trong tx của `updateResult`). Trả id PA mới. */
export function ghiDoiPa(p: Principal, gocId: number, v: VaoDoiPa, followupId: number | null = null): number {
  const conn = db();
  return tx(() => {
    /* Đọc + kiểm TRONG giao dịch ghi: hai lần bấm cùng lúc thì lần sau thấy đề xuất của lần trước (`CHO_DOI_PA`) → 400, không hai thẻ. */
    const goc = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(gocId) as any;
    const { chuaChay, kind, lyDo } = kiemDoiPa(p, goc, v);
    const duLieu: DuLieuDoiPa = { thayPaId: gocId, lyDo, goc: { kind: goc.kind, chay: !chuaChay }, followupId };
    recordIntervention(p, goc.case_id, {
      kind, description: typeof v.description === 'string' ? v.description : null, soBuoi: v.soBuoi,
      performerSelf: v.performerSelf, performerUserId: v.performerUserId ?? null, performerName: v.performerName ?? null,
      needsApproval: true, status: 'planned', thayThe: true, doiPa: duLieu,
    }, { daKiemQuyen: true, khongTraCase: true });
    const moi = (conn.prepare('SELECT superseded_by FROM case_interventions WHERE id = ?').get(gocId) as any).superseded_by as number;
    writeAudit({ actorUserId: p.userId, action: 'case.plan.doi_pa', entityType: 'case_intervention', entityId: gocId,
      entityLabel: goc.description ?? goc.kind, after: { paMoi: moi, kind, lyDo } });
    return moi;
  });
}

/** `POST /interventions/:id/de-xuat-doi-pa` — kiểm cả trước khi mở giao dịch (lỗi nhập không xin khoá ghi). */
export function deXuatDoiPa(p: Principal, gocId: number, v: VaoDoiPa) {
  /* Rà chặn cứng ⑦: Case đã hoàn thành → hỏi rồi Mở lại Case cùng giao dịch (thay câu chặn "Case đã đóng"). */
  return moLaiRoiLam(p, caseCuaPa(gocId), 'Case đã hoàn thành — mở lại Case rồi đề xuất đổi PA?', () => {
    kiemDoiPa(p, db().prepare('SELECT * FROM case_interventions WHERE id = ?').get(gocId), v);
    ghiDoiPa(p, gocId, v);
    return caseDetail(p, (db().prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(gocId) as any).case_id);
  });
}

/** Đọc `du_lieu` thẻ — `null` khi thẻ là Đề xuất PA thường (không đổi PA). */
export function duLieuDoiPa(yc: { du_lieu?: string | null }): DuLieuDoiPa | null {
  try { const d = JSON.parse(yc.du_lieu ?? 'null'); return d && Number.isInteger(d.thayPaId) ? d : null; } catch { return null; }
}

/**
 * HỆ QUẢ lên PA gốc sau khi thẻ đổi PA được trả lời — gọi TRONG giao dịch của hộp, SAU `respondToPlan` / huỷ PA mới.
 *   · `duyet`: PA gốc khép "Đổi PA" (ngày duyệt) · `tra`: PA gốc thôi trỏ PA mới (từ chối / rút) · `huy`: Huỷ quyết định trong ngày — PA gốc về chờ.
 */
export function apDungDoiPa(yc: { id: number; du_lieu?: string | null; doi_tuong_id: number }, kieu: 'duyet' | 'tra' | 'huy', nguoi: number | null = null): void {
  const d = duLieuDoiPa(yc);
  if (!d) return;
  const conn = db();
  const goc = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(d.thayPaId) as any;
  if (!goc) return;
  if (kieu === 'duyet') {
    conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'doi_pa', superseded_by = ?, updated_at = ? WHERE id = ?`)
      .run(demoToday(), yc.doi_tuong_id, nowIso(), goc.id);
    dongTheKetThuc(conn, goc.id, nguoi);   // đóng ở đây chứ không chờ lượt quét: Huỷ duyệt mới trả lại được thẻ này
  } else if (kieu === 'tra') {
    conn.prepare('UPDATE case_interventions SET superseded_by = NULL, updated_at = ? WHERE id = ? AND superseded_by = ? AND closed_reason IS NULL')
      .run(nowIso(), goc.id, yc.doi_tuong_id);
  } else if (goc.closed_reason === 'doi_pa') {
    /* Huỷ DUYỆT: PA gốc (chưa đổi từ lúc duyệt — đã kiểm) về như lúc gửi: chưa chạy / đang chạy; vẫn trỏ PA mới (thẻ chờ lại). */
    conn.prepare(`UPDATE case_interventions SET status = ?, completed_date = NULL, closed_reason = NULL, superseded_by = ?, updated_at = ? WHERE id = ?`)
      .run(d.goc.chay ? 'started' : 'planned', yc.doi_tuong_id, nowIso(), goc.id);
    moLaiTheKetThuc(conn, goc.id);
  } else {
    /* Huỷ TỪ CHỐI: PA gốc giữ nguyên trạng thái, chỉ trỏ lại PA mới (chờ duyệt lại). */
    conn.prepare('UPDATE case_interventions SET superseded_by = ?, updated_at = ? WHERE id = ?').run(yc.doi_tuong_id, nowIso(), goc.id);
  }
  dongBoTrangThaiCase(goc.case_id);
  if (kieu !== 'huy') {
    const luc = (conn.prepare(`SELECT ${MOC_GOC('g')} AS m FROM case_interventions g WHERE g.id = ?`).get(goc.id) as any).m;
    conn.prepare(`UPDATE yeu_cau_duyet SET du_lieu = json_set(du_lieu, '$.gocLuc', ?) WHERE id = ?`).run(luc, yc.id);
    if (kieu === 'tra') donPaChoCu(goc.case_id);   // sau `gocLuc`: PA gốc chờ của MT trước thôi vì MT sau đã có PA chờ → thẻ không huỷ quyết định được nữa
  }
}

/** Mốc trạng thái PA gốc: đổi khi xác nhận (`confirmed_at`), ghi kết quả (`cycle_no`) hay sửa (`updated_at`) — không dựa riêng giờ (trùng mili-giây). */
const MOC_GOC = (g: string) => `(${g}.updated_at || '|' || IFNULL(${g}.confirmed_at, '') || '|' || ${g}.cycle_no || '|' || ${g}.status)`;

/**
 * Thẻ đổi PA (trong `ids`) còn Huỷ quyết định được — MỘT câu: PA gốc chưa đổi từ lúc QL quyết (`MOC_GOC` = `du_lieu.gocLuc`: chưa xác nhận,
 * chưa ghi kết quả, chưa Sửa PA) và chưa có thẻ đổi PA mới hơn cho PA gốc đó (tránh hai thẻ chờ cho một PA). Thẻ không phải đổi PA: giữ nguyên.
 */
export function doiPaHuyDuoc(conn: any, ids: readonly number[]): Set<number> {
  if (!ids.length) return new Set();
  return new Set((conn.prepare(`SELECT y.id FROM yeu_cau_duyet y
      LEFT JOIN case_interventions g ON g.id = json_extract(y.du_lieu, '$.thayPaId')
     WHERE y.id IN (${ids.map(() => '?').join(',')}) AND (json_extract(y.du_lieu, '$.thayPaId') IS NULL OR (
       ${MOC_GOC('g')} IS json_extract(y.du_lieu, '$.gocLuc')
       AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y2 WHERE y2.loai = 'de_xuat_pa' AND y2.id > y.id AND json_extract(y2.du_lieu, '$.thayPaId') = g.id)))`)
    .all(...ids) as any[]).map((r) => r.id as number));
}

/** Người gửi Rút thẻ đổi PA: PA mới huỷ (chưa từng chạy), PA gốc như trước. Trong giao dịch của `rutYeuCau`. */
export function rutDoiPa(yc: { id: number; du_lieu?: string | null; doi_tuong_id: number }): void {
  const conn = db();
  conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'dismissed', updated_at = ? WHERE id = ? AND approval_state = 'pending'`)
    .run(nowIso(), yc.doi_tuong_id);
  apDungDoiPa(yc, 'tra');
  const c = conn.prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(yc.doi_tuong_id) as any;
  if (c) dongBoTrangThaiCase(c.case_id);
}

/** Tên loại PA cho thẻ / dòng. */
export const tenLoaiPa = (kind: string) => INTERVENTION_KIND_LABEL[kind as InterventionKind] ?? kind;
