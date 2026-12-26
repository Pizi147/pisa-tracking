import { DS_JSON, db, docNhoTheoId } from '../db.ts';
import { badRequest, chuTuDo, nowIso, loi as loiHttp } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { chuanHoaNguoiThucHien } from './nguoiThucHien.ts';
import { caseAccess } from './cases.ts';
import { CHU_TOI_THIEU_CASE, MAU_NOI_DUNG_PA, TRAN_CHU, chuThat, coNguoiPa, coSoBuoi, ghepPa, giongMau, gonMau, kiemSoBuoiPa, kiemTenPa, moTaPa, nguoiLaChuCase, soBuoiTu, tenKhac } from '../../../shared/domain/index.ts';

/**
 * LỊCH SỬ ĐIỀU CHỈNH PHƯƠNG ÁN HỌC THUẬT (PR-S2 · S2 · rulebook §18.2 điểm 2, nguồn §7).
 *
 * Trước PR-S2, sửa nội dung một PA là ghi đè, bản cũ mất hẳn. Nay mỗi lần sửa ghi MỘT dòng `case_intervention_revisions`:
 * bản cũ, bản mới, ngày, ai, vì sao. Hàng chính `case_interventions` luôn là BẢN HIỆN TẠI.
 *
 * Điều chỉnh KHÔNG đổi loại PA (đổi loại là Thay). Nhờ vậy thống kê theo loại PA (`effectiveness.ts`) không bao giờ gán kết quả
 * của loại này cho loại khác. PA vẫn là MỘT dòng nên vẫn chỉ đóng góp MỘT kết quả cuối.
 */

export type DieuChinhPA = {
  /** NULL chỉ khi PA vốn chưa có mô tả và lần này không đổi mô tả. */
  description: string | null; performerUserId: number | null; performerName: string | null; followupDue: string | null;
  /** PR-PA (§8): Số buổi + Ngày bắt đầu — nhật ký ghi cũ → mới. */
  soBuoi: number | null; startedDate: string | null;
};
export type DieuChinhVao = {
  description?: string | null;
  /** Đợt 39b: tên phương án của PA "Khác"; không gửi = giữ. */ ghiRoKhac?: string | null;
  performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
  followupDue?: string | null;
  /** PR-PA: không gửi = giữ; null / '' = xoá; còn lại 1–60 và ≥ đã dạy. */
  soBuoi?: unknown;
};
export type MatPA = { description: string | null; performer: string | null; followupDue: string | null; soBuoi: number | null; startedDate: string | null };
type NguonSua = 'adjust' | 'confirm_edit' | 'sua_pa' | 'tiep_tuc';
export type BanDieuChinh = {
  id: number; on: string; source: NguonSua; by: string | null; reason: string; before: MatPA; after: MatPA;
};

/** PR-PA (§8): Số buổi mới của PA — không gửi (`undefined`) = giữ; loại không có Số buổi mà gửi số → 400; 1–60, ≥ đã dạy. */
export function soBuoiMoi(iv: any, v: unknown, daDay: number): number | null {
  if (v === undefined) return iv.so_buoi ?? null;
  const n = soBuoiTu(v);
  if (n !== null && !coSoBuoi(iv.kind)) throw badRequest('Loại PA này không có Số buổi.');
  const loi = kiemSoBuoiPa(v, daDay);
  if (loi) throw loiHttp(400, 'Số buổi: {loi}.', { loi });
  return n;
}

/** PR-PA: Đã dạy = tổng Số buổi tuần này của các Kết quả của PA. */
export const daDayCua = (ivId: number): number =>
  Number((db().prepare('SELECT COALESCE(SUM(so_buoi), 0) n FROM case_followups WHERE intervention_id = ?').get(ivId) as any).n);

/**
 * PR-PA (§8): người của PA sau Sửa PA / Điều chỉnh / Xác nhận PA — gửi BẤT KỲ khoá người nào = đặt lại (cả ba trống = xoá người);
 * không gửi khoá nào = giữ người cũ. Tự học và loại "Người thực hiện" (N273 c6) không có ô người — người gửi kèm bị bỏ qua.
 * PA Bổ trợ (PR-S5F-b → PR-CT2): người dạy có tài khoản phải cùng chi nhánh với lớp của Case — một chỗ cho Sửa PA, Điều chỉnh, Xác nhận PA.
 */
export function nguoiSauSua(p: Principal, iv: any, input: Parameters<typeof chuanHoaNguoiThucHien>[1]): { performerUserId: number | null; performerName: string | null } {
  /* N273 c6: loại "Người thực hiện" (người = chủ Case) không đổi người qua Sửa / Điều chỉnh / Xác nhận PA — web cũ gửi kèm thì bỏ qua. */
  const gui = coNguoiPa(iv.kind) && !nguoiLaChuCase(iv.kind) && ['performerSelf', 'performerUserId', 'performerName'].some((k) => k in input);
  if (!gui) return { performerUserId: iv.performer_user_id ?? null, performerName: iv.performer_name ?? null };
  const lop = iv.kind === 'bo_tro' ? caseAccess(iv.case_id).ctx.classId : null;
  const branchId = lop ? (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(lop) as any)?.branch_id ?? null : null;
  const n = chuanHoaNguoiThucHien(p, input, { nhom: 'giao_vien', batBuoc: false, branchId });
  return { performerUserId: n?.userId ?? null, performerName: n?.name ?? null };
}

/**
 * Nội dung PA sau Sửa PA / Điều chỉnh; không đổi gì thì trả đúng bản đang lưu. Chỉ kiểm chữ đã đổi. PA "Khác": tên giữ nguyên khi chỉ đổi mô tả
 * (web mới gửi riêng mô tả; web cũ gửi cả "{tên} — {mô tả}"), đổi tên bằng `ghiRoKhac`; ngưỡng 8 ký tự đếm trên mô tả, không tính tên.
 */
export function moTaSauSua(iv: any, vao: { description?: string | null; ghiRoKhac?: string | null }): string | null {
  const tenCu = tenKhac(iv) ?? '';
  const moTaCu = moTaPa(iv).trim();
  let ten = tenCu;
  if (iv.kind === 'other_proposal' && typeof vao.ghiRoKhac === 'string') {
    const sai = kiemTenPa(vao.ghiRoKhac, tenCu);
    if (sai) throw loiHttp(400, 'PA đề xuất "Khác": {loi}.', { loi: sai });
    ten = vao.ghiRoKhac.trim();
  }
  let moTa = moTaCu;
  if (typeof vao.description === 'string') {
    const gui = vao.description.trim();
    const moi = tenCu && gui.startsWith(`${tenCu} — `) ? gui.slice(tenCu.length + 3).trim() : gui;
    if (moi !== moTaCu) {
      moTa = gonMau(chuTuDo(moi, 'Mô tả ngắn', TRAN_CHU.noiDungPa) ?? '', MAU_NOI_DUNG_PA);   // N35 (chỉ khi chữ đổi)
      if (chuThat(moTa, MAU_NOI_DUNG_PA).length < CHU_TOI_THIEU_CASE) throw loiHttp(400, 'Mô tả ngắn phải nói rõ làm gì cho HV — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
    }
  }
  return ten === tenCu && moTa === moTaCu ? iv.description ?? null : ghepPa(iv.kind, ten, moTa);
}

/**
 * Chuẩn hoá nội dung mới của một lần Điều chỉnh. Trường KHÔNG gửi (hoặc rỗng) = giữ nguyên bản hiện tại —
 * trừ khoá người (`performerSelf/UserId/Name`): gửi bất kỳ khoá nào = đặt lại (cả ba trống = xoá người).
 * Ném lỗi khi mô tả quá ngắn, ngày sai, người không tồn tại, hoặc KHÔNG ĐỔI GÌ (không đổi gì thì là Giữ nguyên).
 */
export function chuanHoaDieuChinh(p: Principal, iv: any, input: DieuChinhVao | null | undefined, observedOn: string, daDay = 0): DieuChinhPA {
  const a = input ?? {};
  const oldDesc = String(iv.description ?? '').trim();
  const description = moTaSauSua(iv, a) ?? '';
  /* Người thực hiện đi qua luật chung (PR-Form F-2). PR-PA (§8): như Sửa PA — gửi BẤT KỲ khoá người nào = đặt lại (cả ba trống = xoá
     người); không gửi khoá nào = giữ người cũ. Tự học không có ô người — bỏ qua. */
  const { performerUserId, performerName } = nguoiSauSua(p, iv, a);
  /* PR-SOS (Q28-4): bỏ "Dự kiến kết thúc" — Điều chỉnh không nhận `followupDue`; mốc giữ nguyên (PA quy chế: mốc quy chế; PA thường: NULL). */
  const followupDue: string | null = iv.followup_due ?? null;
  const soBuoi = soBuoiMoi(iv, a.soBuoi, daDay);
  const same = description === oldDesc
    && performerUserId === (iv.performer_user_id ?? null)
    && performerName === (iv.performer_name ?? null)
    && soBuoi === (iv.so_buoi ?? null);
  if (same) {
    throw badRequest('Điều chỉnh thì phải đổi ít nhất một thứ: mô tả, Số buổi hoặc người thực hiện. Không đổi gì thì chọn Giữ nguyên.');
  }
  /* Mô tả rỗng chỉ xảy ra khi KHÔNG đổi mô tả (mô tả mới phải ≥ 8 ký tự): giữ đúng bản cũ, PA chưa có mô tả thì vẫn NULL. */
  return {
    description: description || (iv.description ?? null), performerUserId, performerName, followupDue, soBuoi, startedDate: iv.started_date ?? null,
  };
}

/** Đợt 39b (N494): lý do của dòng lịch sử khi "Tiếp tục" mà đổi nội dung (cột `reason` NOT NULL). */
export const LY_DO_TIEP_TUC = 'Nội dung cho đợt tới';
/** Tiếp tục với nội dung cho đợt tới; null = không gửi hoặc chỉ khác nhãn trống (PA giữ nguyên, không ghi dòng lịch sử). PA "Khác" giữ tên. */
export function noiDungTiepTuc(iv: any, noiDung: unknown): DieuChinhPA | null {
  if (typeof noiDung !== 'string' || giongMau(moTaPa(iv), noiDung, MAU_NOI_DUNG_PA)) return null;
  return { description: moTaSauSua(iv, { description: noiDung }), performerUserId: iv.performer_user_id ?? null, performerName: iv.performer_name ?? null,
    followupDue: iv.followup_due ?? null, soBuoi: iv.so_buoi ?? null, startedDate: iv.started_date ?? null };
}
/** Nội dung PA lúc đang chạy kỳ của lần ghi `f`: bản cũ ở dòng lịch sử đầu tiên gắn với lần ghi hoặc ghi sau nó (`revs` của một PA, theo thứ tự ghi); không có thì bản hiện tại. */
export const noiDungKy = (revs: readonly any[], f: { id: number; created_at: string }, hienTai: string | null): string | null =>
  (revs.find((r) => r.followup_id === f.id || r.created_at >= f.created_at) ?? { old_description: hienTai }).old_description ?? null;

/** Ghi MỘT dòng lịch sử. `iv` là dòng `case_interventions` ĐỌC TRƯỚC khi sửa (bản cũ). Trả id dòng vừa ghi. */
export function ghiBanDieuChinh(input: {
  iv: any; after: DieuChinhPA; source: NguonSua; reason: string; on: string;
  actorUserId: number | null; followupId: number | null;
}): number {
  const { iv, after } = input;
  return Number(db()
    .prepare(
      `INSERT INTO case_intervention_revisions (intervention_id, case_id, followup_id, source,
          old_description, new_description, old_performer_user_id, old_performer_name, new_performer_user_id, new_performer_name,
          old_followup_due, new_followup_due, reason, effective_on, actor_user_id, created_at,
          old_so_buoi, new_so_buoi, old_started_date, new_started_date)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(iv.id, iv.case_id, input.followupId, input.source,
         iv.description ?? null, after.description, iv.performer_user_id ?? null, iv.performer_name ?? null,
         after.performerUserId, after.performerName, iv.followup_due ?? null, after.followupDue,
         input.reason, input.on, input.actorUserId, nowIso(),
         iv.so_buoi ?? null, after.soBuoi, iv.started_date ?? null, after.startedDate)
    .lastInsertRowid);
}

/** Điều chỉnh: đưa bản mới vào hàng chính rồi ghi lịch sử. Gọi TRONG giao dịch của `updateResult`. Dòng anh em (bổ trợ nhóm) giữ Ngày bắt đầu của mình. */
export function apDungDieuChinh(iv: any, patch: DieuChinhPA, ctx: {
  followupId: number; actorUserId: number | null; reason: string; on: string; source?: 'adjust' | 'tiep_tuc';
}): number {
  db()
    .prepare(
      `UPDATE case_interventions SET description = ?, performer_user_id = ?, performer_name = ?, followup_due = ?, so_buoi = ?, updated_at = ?
        WHERE id = ?`,
    )
    .run(patch.description, patch.performerUserId, patch.performerName, patch.followupDue, patch.soBuoi, nowIso(), iv.id);
  return ghiBanDieuChinh({
    iv, after: { ...patch, startedDate: iv.started_date ?? null }, source: ctx.source ?? 'adjust', reason: ctx.reason, on: ctx.on, actorUserId: ctx.actorUserId, followupId: ctx.followupId,
  });
}

/**
 * Mọi bản điều chỉnh của một Case, gom theo PA, cũ trước mới sau THEO THỨ TỰ GHI (`id`), không theo ngày cập nhật: lần sau có thể
 * ghi ngày cập nhật sớm hơn lần trước, và bản cũ của lần sau luôn là bản mới của lần trước. MỘT câu truy vấn cho cả Case.
 */
/** GIAM-COMPUTE: [tiền tố nhớ, SQL] của `lichSuDieuChinhCuaCase` cho `docNhoTheoId` — bảng kỹ năng hồ sơ HV nạp trước mọi Case một câu. */
export const NAP_DIEU_CHINH = ['case-dieu-chinh:', `SELECT r.*, a.full_name AS actor_name, ou.full_name AS old_perf_acc, nu.full_name AS new_perf_acc
         FROM case_intervention_revisions r
         LEFT JOIN users a ON a.id = r.actor_user_id
         LEFT JOIN users ou ON ou.id = r.old_performer_user_id
         LEFT JOIN users nu ON nu.id = r.new_performer_user_id
        WHERE r.case_id IN (${DS_JSON})
        ORDER BY r.id`] as const;
/** Dòng thô, theo thứ tự ghi (nhớ trong request, cùng một câu với `lichSuDieuChinhCuaCase`). */
export const dongDieuChinhCuaCase = (caseId: number): any[] => docNhoTheoId(NAP_DIEU_CHINH[0], [caseId], NAP_DIEU_CHINH[1]).get(caseId) ?? [];
export function lichSuDieuChinhCuaCase(caseId: number): Map<number, BanDieuChinh[]> {
  const rows = dongDieuChinhCuaCase(caseId);
  const out = new Map<number, BanDieuChinh[]>();
  for (const r of rows) {
    const ban: BanDieuChinh = {
      id: r.id, on: r.effective_on, source: r.source, by: r.actor_name ?? null, reason: r.reason,
      before: { description: r.old_description ?? null, performer: r.old_perf_acc ?? r.old_performer_name ?? null, followupDue: r.old_followup_due ?? null,
        soBuoi: r.old_so_buoi ?? null, startedDate: r.old_started_date ?? null },
      after: { description: r.new_description ?? null, performer: r.new_perf_acc ?? r.new_performer_name ?? null, followupDue: r.new_followup_due ?? null,
        soBuoi: r.new_so_buoi ?? null, startedDate: r.new_started_date ?? null },
    };
    if (!out.has(r.intervention_id)) out.set(r.intervention_id, []);
    out.get(r.intervention_id)!.push(ban);
  }
  return out;
}
