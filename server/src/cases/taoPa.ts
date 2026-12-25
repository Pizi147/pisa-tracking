import { THAM_SO_TOI_DA, db, theoLo } from '../db.ts';
import { badRequest, nowIso, loi as loiHttp } from '../util.ts';
import { canKy4Tuan, cauHinh, coNguoiPa, coSoBuoi, kiemSoBuoiPa, nguoiLaChuCase, soBuoiTu } from '../../../shared/domain/index.ts';

/**
 * PR-PA (§8): MỘT hàm tạo PA cho mọi đường (tay, quy chế SOS, bổ trợ Giữa khoá, bổ trợ miễn phí, Tutor kỳ vọng) — một bộ cột cố định,
 * cùng luật: Số buổi chỉ với loại có số buổi (loại khác → NULL), 1–60; người = tài khoản HOẶC tên (không cả hai); Tự học không người.
 * Nơi gọi giữ nguyên giá trị cột của đường mình; trường bỏ trống = NULL (cờ = 0).
 */
export type DongPa = {
  caseId: number; kind: string; description: string | null; status: string;
  soBuoi?: number | null;
  performerUserId?: number | null; performerName?: string | null; recordedBy?: number | null;
  plannedDate?: string | null; startedDate?: string | null; completedDate?: string | null;
  followupDue?: string | null; actionDue?: string | null; cycleStartedOn?: string | null;
  needsApproval?: boolean; approvalState?: string | null; approvalDue?: string | null; rescheduleTarget?: string | null;
  preset?: boolean; confirmedBy?: number | null; confirmedAt?: string | null;
  mocQuyChe?: string | null; mocTuLuot?: number | null; nhomBoTro?: string | null;
  idempotencyKey?: string | null; createdAt?: string;
};

const COT = ['case_id', 'kind', 'description', 'so_buoi', 'performer_user_id', 'performer_name', 'recorded_by', 'status',
  'planned_date', 'started_date', 'completed_date', 'followup_due', 'action_due', 'cycle_no', 'cycle_started_on',
  'needs_approval', 'approval_state', 'approval_due', 'reschedule_target', 'preset', 'confirmed_by', 'confirmed_at',
  'moc_quy_che', 'moc_tu_luot', 'nhom_bo_tro', 'ky_4_tuan_tu', 'idempotency_key', 'created_at', 'pb_loai'];

function giaTri(x: DongPa, luc: string): unknown[] {
  const ten = (x.performerName ?? '').trim() || null;
  if (x.performerUserId && ten) throw badRequest('Người dạy: chọn tài khoản hoặc ghi tên, không cả hai.');
  const loi = coSoBuoi(x.kind) ? kiemSoBuoiPa(x.soBuoi) : null;
  if (loi) throw loiHttp(400, 'Số buổi: {loi}.', { loi });
  const nguoi = coNguoiPa(x.kind);
  return [x.caseId, x.kind, x.description, coSoBuoi(x.kind) ? soBuoiTu(x.soBuoi) : null,
    nguoi ? x.performerUserId ?? null : null, nguoi ? ten : null, x.recordedBy ?? null, x.status,
    x.plannedDate ?? null, x.startedDate ?? null, x.completedDate ?? null, x.followupDue ?? null, x.actionDue ?? null, 1, x.cycleStartedOn ?? null,
    x.needsApproval ? 1 : 0, x.approvalState ?? null, x.approvalDue ?? null, x.rescheduleTarget ?? null,
    x.preset ? 1 : 0, x.confirmedBy ?? null, x.confirmedAt ?? null,
    x.mocQuyChe ?? null, x.mocTuLuot ?? null, x.nhomBoTro ?? null, x.actionDue && canKy4Tuan(x.kind, x.startedDate ?? x.cycleStartedOn ?? x.actionDue, x.soBuoi) ? x.actionDue : null, x.idempotencyKey ?? null, x.createdAt ?? luc];
    /* + `pb_loai` (CAU-HINH-CASE-SOS: phiên bản danh sách PA lúc tạo, bản gốc = NULL) — `chenPa` thêm một lần cho cả lô. */
}

/**
 * Đợt 35a: PA vừa CÓ hạn ghi kết quả bằng một câu UPDATE (duyệt, xác nhận, chạy bổ trợ, SOS hết tạm, sửa PA, ghi kết quả) mà kỳ gốc còn 2 tuần → M = hạn đó,
 * như `chenPa`. Đã có M thì giữ. 0 câu với PA bắt đầu từ ngày áp dụng 4 tuần.
 */
export function datKy4Tuan(conn: any, id: number, kind: string, batDau: string, soBuoi?: number | string | null): void {
  if (canKy4Tuan(kind, batDau, soBuoi)) conn.prepare('UPDATE case_interventions SET ky_4_tuan_tu = action_due WHERE id = ? AND ky_4_tuan_tu IS NULL AND action_due IS NOT NULL').run(id);
}

export const chuCaseCua = (caseIds: readonly number[], conn: any = db()): any[] => conn.prepare('SELECT id, owner_user_id FROM sos_cases WHERE id IN (SELECT value FROM json_each(?))')
  .all(JSON.stringify(caseIds)) as any[];
/** Chèn THEO LÔ (≤ 900 tham số mỗi câu). Kiểm MỌI dòng trước khi ghi — một dòng sai thì không dòng nào được ghi. Trả id theo thứ tự `dong`. */
export function chenPa(conn: any, dong: readonly DongPa[]): number[] {
  const luc = nowIso();
  const pb = cauHinh('phuong_an').id || null;   // CAU-HINH-CASE-SOS: một lần cho cả lô
  /* N273 c6 (chủ SP 18/12): loại "Người thực hiện" không còn ô chọn — người = chủ Case (Case chưa có chủ → người nơi gọi đưa, vd `suggestCaseOwner` của PA quy chế). Một câu cho cả lô. */
  const caseChu = dong.filter((x) => nguoiLaChuCase(x.kind)).map((x) => x.caseId);
  const chu = new Map(caseChu.length ? chuCaseCua(caseChu, conn).map((r) => [Number(r.id), r.owner_user_id as number | null]) : []);
  const rows = dong.map((x) => [...giaTri(nguoiLaChuCase(x.kind) && chu.get(x.caseId) != null ? { ...x, performerUserId: chu.get(x.caseId), performerName: null } : x, luc), pb]);
  const ids: number[] = [];
  const mot = `(${COT.map(() => '?').join(',')})`;
  theoLo(rows, (lo) => {
    /* Rowid tự tăng theo thứ tự VALUES; RETURNING không hứa thứ tự → sắp lại. */
    const r = (conn.prepare(`INSERT INTO case_interventions (${COT.join(', ')}) VALUES ${lo.map(() => mot).join(',')} RETURNING id`)
      .all(...lo.flat()) as any[]).map((x) => Number(x.id)).sort((a, b) => a - b);
    ids.push(...r);
  }, Math.floor(THAM_SO_TOI_DA / COT.length));
  return ids;
}
