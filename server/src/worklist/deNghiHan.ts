/**
 * N119 (chủ SP 02/12): "Đề nghị đổi hạn" — người NHẬN việc qua giao tay (`chiDeNghiHan` / `chiDeNghiHanVh`) không tự đổi hạn: gửi hạn mới + lý do (≤ 200) →
 * thẻ Chờ duyệt loại `doi_han` (đối tượng `viec:{loai}` × id — một thẻ đang chờ mỗi việc). Head chi nhánh duyệt → hạn đổi qua ĐÚNG đường sửa hạn sẵn có
 * (lịch sử + tin "Cập nhật" cho người theo dõi); từ chối → hạn giữ, người đề nghị nhận lý do (chuông của hộp); người đề nghị rút được (Hoàn tác ngắn).
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate } from '../util.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
import { docDeNghiHan, suaHan, xemGiaoViec, type LoaiGiao } from './giaoViec.ts';
import { chiDeNghiHanVh, docTask, editMgmtTask, laHieuLuc } from './mgmttasks.ts';

export type LoaiDeNghi = LoaiGiao | 'van_hanh';

/** `POST /giao-viec/:loai/:id/de-nghi-han` { han: YYYY-MM-DD, lyDo } → khối mới (Vận hành: `{ ok, hanDeNghi }`). */
export function deNghiHan(p: Principal, loai: LoaiDeNghi, id: number, body: { han?: unknown; lyDo?: unknown }) {
  const han = typeof body.han === 'string' ? body.han : '';
  if (!isIsoDate(han)) throw badRequest('Chọn hạn mới.');
  const lyDo = chuTuDo(body.lyDo, 'Lý do', 200);
  if (!lyDo) throw badRequest('Ghi lý do đề nghị đổi hạn.');
  const KHONG = 'Bạn không cần đề nghị: đổi hạn thẳng ở ô Hạn (hoặc việc này không đổi hạn được).';
  let o: { hanCu: string | null; tieuDe: string; studentId: number | null; branchId: number | null; nguoiGiao?: number | null };
  if (loai === 'van_hanh') {
    const t = docTask(id);
    if (!chiDeNghiHanVh(p, t)) throw forbidden(KHONG);
    /* Rà #2947 C1: người giao (người tạo) còn hoạt động + còn vai ở chi nhánh việc → thẻ chờ người đó (dấu `nguoiGiao`); không (nghỉ / đổi chi nhánh / bản lặp máy
       không người tạo) → hộp Chờ duyệt của Head chi nhánh như trước N226. */
    const g = t.created_by != null && t.created_by !== p.userId && laHieuLuc(t.created_by, t.branch_id ?? null) ? t.created_by as number : null;
    o = { hanCu: t.due_date ?? null, tieuDe: t.title, studentId: null, branchId: t.branch_id ?? null, nguoiGiao: g };
  } else {
    const g = xemGiaoViec(p, loai, id);
    if (!g.deNghiHan) throw forbidden(KHONG);
    o = { hanCu: g.han, tieuDe: g.tieuDe, studentId: g.studentId ?? null, branchId: g.branchId };
  }
  if (han === o.hanCu) throw badRequest('Hạn đề nghị trùng hạn hiện tại.');
  tx(() => {
    const yc = taoYeuCau(db(), { loai: 'doi_han', doiTuongLoai: `viec:${loai}`, doiTuongId: id, hocVienId: o.studentId, chiNhanhId: o.branchId, nguoiXin: p.userId, lyDo,
      duLieu: { loaiViec: loai, han, hanCu: o.hanCu, tieuDe: o.tieuDe, ...(o.nguoiGiao != null ? { nguoiGiao: o.nguoiGiao } : {}) } });
    if (yc === null) throw conflict(loai === 'van_hanh' ? 'Việc này đã có đề nghị đổi hạn đang chờ người giao duyệt — rút đề nghị cũ rồi gửi lại.'
      : 'Việc này đã có đề nghị đổi hạn đang chờ Head duyệt — rút đề nghị cũ rồi gửi lại.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: yc, entityLabel: `Đề nghị đổi hạn · ${o.tieuDe}`, after: { han, hanCu: o.hanCu, lyDo } });
    /* N226 (L-VT2): việc tay — chuông "Cần làm" cho người giao (người tạo việc); Head không nhận chuông (vẫn bấm được ở panel). Không người giao → chuông hộp của Head (C1). */
    if (o.nguoiGiao != null) {
      notify({ nhom: 'viec', userId: o.nguoiGiao, kind: 'giao_viec', title: `Đề nghị hạn mới · ${o.tieuDe}`, body: lyDo, entityType: 'task', entityId: id,
        dedupKey: `de-nghi-han:${yc}`, duong: `/cong-viec?viec=mgmt:${id}`, han: han });
    }
  });
  return loai === 'van_hanh' ? { ok: true as const, hanDeNghi: docDeNghiHan(docTask(id).de_nghi, p.userId) } : xemGiaoViec(p, loai, id);
}

/** N226: chuông "Đề nghị hạn mới" chưa đọc của người giao (việc tay) — xoá khi thẻ đã quyết / rút (không còn gì để duyệt). */
export function donChuongDeNghiHan(yc: { id: number }): void {
  db().prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(`de-nghi-han:${yc.id}`);
}

/**
 * Head duyệt (TRONG tx của hộp): áp hạn đề nghị qua đường sửa hạn sẵn có bằng quyền của NGƯỜI DUYỆT — hạn hiện tại đọc lại (người khác vừa đổi thì hạn đề nghị vẫn thắng:
 * Head quyết theo thẻ đang thấy). Việc đã kết thúc → 400 từ đường sửa hạn (thẻ thường đã tự đóng trước — `VIEC_DA_DONG_SQL`).
 */
export function apDungDeNghiHan(p: Principal, yc: { id: number; doi_tuong_id: number; du_lieu: string | null; ly_do: string | null }): void {
  donChuongDeNghiHan(yc);
  const d = JSON.parse(yc.du_lieu ?? '{}') as { loaiViec: LoaiDeNghi; han: string };
  const id = yc.doi_tuong_id;
  if (d.loaiViec === 'van_hanh') { editMgmtTask(p, id, { due: d.han, lyDoDoiHan: yc.ly_do }); return; }
  const g = xemGiaoViec(p, d.loaiViec, id);
  suaHan(p, d.loaiViec, id, { han: d.han, hanCu: d.loaiViec === 'tinh_hinh' ? g.han : g.hanChon });   // cùng `hanCu` web gửi (`KhoiGiaoViec` thaoTacChung)
}
