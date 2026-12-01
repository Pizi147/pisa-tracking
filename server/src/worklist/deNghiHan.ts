/**
 * N119 (chủ SP 02/12): "Đề nghị đổi hạn" — người NHẬN việc qua giao tay (`chiDeNghiHan` / `chiDeNghiHanVh`) không tự đổi hạn: gửi hạn mới + lý do (≤ 200) →
 * thẻ Chờ duyệt loại `doi_han` (đối tượng `viec:{loai}` × id — một thẻ đang chờ mỗi việc). Head chi nhánh duyệt → hạn đổi qua ĐÚNG đường sửa hạn sẵn có
 * (lịch sử + tin "Cập nhật" cho người theo dõi); từ chối → hạn giữ, người đề nghị nhận lý do (chuông của hộp); người đề nghị rút được (Hoàn tác ngắn).
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
import { suaHan, xemGiaoViec, type LoaiGiao } from './giaoViec.ts';
import { chiDeNghiHanVh, docTask, editMgmtTask } from './mgmttasks.ts';

export type LoaiDeNghi = LoaiGiao | 'van_hanh';
/** Thẻ đang chờ trên khối Hạn: hạn đề nghị · lý do · người gửi · `cuaToi` = người xem là người gửi (nút Rút). */
export type DeNghiHan = { id: number; han: string; lyDo: string | null; nguoi: string | null; cuaToi: boolean };
const doiTuong = (loai: LoaiDeNghi) => `viec:${loai}`;

/** MỘT câu (chỉ mục `ux_ycd_dang_cho`): thẻ "Đề nghị đổi hạn" đang chờ của một việc. */
export function docDeNghiHan(loai: LoaiDeNghi, id: number, toi: number): DeNghiHan | null {
  const r = db().prepare(`SELECT y.id, json_extract(y.du_lieu, '$.han') AS han, y.ly_do, y.nguoi_xin, u.full_name FROM yeu_cau_duyet y LEFT JOIN users u ON u.id = y.nguoi_xin
      WHERE y.loai = 'doi_han' AND y.doi_tuong_loai = ? AND y.doi_tuong_id = ? AND y.trang_thai = 'cho'`).get(doiTuong(loai), id) as any;
  return r ? { id: r.id, han: r.han, lyDo: r.ly_do ?? null, nguoi: r.full_name ?? null, cuaToi: r.nguoi_xin === toi } : null;
}

/** `POST /giao-viec/:loai/:id/de-nghi-han` { han: YYYY-MM-DD, lyDo } → khối mới (Vận hành: `{ ok, hanDeNghi }`). */
export function deNghiHan(p: Principal, loai: LoaiDeNghi, id: number, body: { han?: unknown; lyDo?: unknown }) {
  const han = typeof body.han === 'string' ? body.han : '';
  if (!isIsoDate(han)) throw badRequest('Chọn hạn mới.');
  const lyDo = chuTuDo(body.lyDo, 'Lý do', 200);
  if (!lyDo) throw badRequest('Ghi lý do đề nghị đổi hạn.');
  const KHONG = 'Bạn không cần đề nghị: đổi hạn thẳng ở ô Hạn (hoặc việc này không đổi hạn được).';
  let o: { hanCu: string | null; tieuDe: string; studentId: number | null; branchId: number | null };
  if (loai === 'van_hanh') {
    const t = docTask(id);
    if (!chiDeNghiHanVh(p, t)) throw forbidden(KHONG);
    o = { hanCu: t.due_date ?? null, tieuDe: t.title, studentId: null, branchId: t.branch_id ?? null };
  } else {
    const g = xemGiaoViec(p, loai, id);
    if (!g.deNghiHan) throw forbidden(KHONG);
    o = { hanCu: g.han, tieuDe: g.tieuDe, studentId: g.studentId ?? null, branchId: g.branchId };
  }
  if (han === o.hanCu) throw badRequest('Hạn đề nghị trùng hạn hiện tại.');
  tx(() => {
    const yc = taoYeuCau(db(), { loai: 'doi_han', doiTuongLoai: doiTuong(loai), doiTuongId: id, hocVienId: o.studentId, chiNhanhId: o.branchId, nguoiXin: p.userId, lyDo,
      duLieu: { loaiViec: loai, han, hanCu: o.hanCu, tieuDe: o.tieuDe } });
    if (yc === null) throw conflict('Việc này đã có đề nghị đổi hạn đang chờ Head duyệt — rút đề nghị cũ rồi gửi lại.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: yc, entityLabel: `Đề nghị đổi hạn · ${o.tieuDe}`, after: { han, hanCu: o.hanCu, lyDo } });
  });
  return loai === 'van_hanh' ? { ok: true as const, hanDeNghi: docDeNghiHan(loai, id, p.userId) } : xemGiaoViec(p, loai, id);
}

/**
 * Head duyệt (TRONG tx của hộp): áp hạn đề nghị qua đường sửa hạn sẵn có bằng quyền của NGƯỜI DUYỆT — hạn hiện tại đọc lại (người khác vừa đổi thì hạn đề nghị vẫn thắng:
 * Head quyết theo thẻ đang thấy). Việc đã kết thúc → 400 từ đường sửa hạn (thẻ thường đã tự đóng trước — `VIEC_DA_DONG_SQL`).
 */
export function apDungDeNghiHan(p: Principal, yc: { doi_tuong_id: number; du_lieu: string | null; ly_do: string | null }): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as { loaiViec: LoaiDeNghi; han: string };
  const id = yc.doi_tuong_id;
  if (d.loaiViec === 'van_hanh') { editMgmtTask(p, id, { due: d.han, lyDoDoiHan: yc.ly_do }); return; }
  const g = xemGiaoViec(p, d.loaiViec, id);
  suaHan(p, d.loaiViec, id, { han: d.han, hanCu: d.loaiViec === 'tinh_hinh' ? g.han : g.hanChon });   // cùng `hanCu` web gửi (`KhoiGiaoViec` thaoTacChung)
}
