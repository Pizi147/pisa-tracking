/**
 * N119 (chủ SP 02/12): "Đề nghị đổi hạn" — người NHẬN việc qua giao tay (`chiDeNghiHan` / `chiDeNghiHanVh`) không tự đổi hạn: gửi hạn mới + lý do (≤ 200) →
 * thẻ Chờ duyệt loại `doi_han` (đối tượng `viec:{loai}` × id — một thẻ đang chờ mỗi việc). Head chi nhánh duyệt → hạn đổi qua ĐÚNG đường sửa hạn sẵn có
 * (lịch sử + tin "Cập nhật" cho người theo dõi); từ chối → hạn giữ, người đề nghị nhận lý do (chuông của hộp); người đề nghị rút được (Hoàn tác ngắn).
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { shortDate } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate, loi } from '../util.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
import { docGio, gioHan, hanKemGio, hanTin } from './hanGio.ts';
import { docDeNghiHan, suaHan, xemGiaoViec, type LoaiGiao } from './giaoViec.ts';
import { chiDeNghiHanVh, docTask, editMgmtTask, laHieuLuc } from './mgmttasks.ts';

export type LoaiDeNghi = LoaiGiao | 'van_hanh';

/** `POST /giao-viec/:loai/:id/de-nghi-han` { han: YYYY-MM-DD, lyDo } → khối mới (Vận hành: `{ ok, hanDeNghi }`). */
export function deNghiHan(p: Principal, loai: LoaiDeNghi, id: number, body: { han?: unknown; gio?: unknown; lyDo?: unknown }) {
  const han = typeof body.han === 'string' ? body.han : '';
  if (!isIsoDate(han)) throw badRequest('Chọn hạn mới.');
  const gio = docGio(body.gio);   // N326: không gửi = hết ngày
  const lyDo = chuTuDo(body.lyDo, 'Lý do', 200);
  if (!lyDo) throw badRequest('Ghi lý do đề nghị đổi hạn.');
  const KHONG = 'Bạn không cần đề nghị: đổi hạn thẳng ở ô Hạn (hoặc việc này không đổi hạn được).';
  let o: { hanCu: string | null; gioCu: string | null; tieuDe: string; studentId: number | null; branchId: number | null; nguoiGiao?: number | null };
  if (loai === 'van_hanh') {
    const t = docTask(id);
    if (!chiDeNghiHanVh(p, t)) throw forbidden(KHONG);
    /* Rà #2947 C1: người giao (người tạo) còn hoạt động + còn vai ở chi nhánh việc → thẻ chờ người đó (dấu `nguoiGiao`); không (nghỉ / đổi chi nhánh / bản lặp máy
       không người tạo) → hộp Chờ duyệt của Head chi nhánh như trước N226. */
    const g = t.created_by != null && t.created_by !== p.userId && laHieuLuc(t.created_by, t.branch_id ?? null) ? t.created_by as number : null;
    o = { hanCu: t.due_date ?? null, gioCu: gioHan('van_hanh', id, t.due_date), tieuDe: t.title, studentId: null, branchId: t.branch_id ?? null, nguoiGiao: g };
  } else {
    const g = xemGiaoViec(p, loai, id);
    if (!g.deNghiHan) throw forbidden(KHONG);
    o = { hanCu: g.han, gioCu: g.gio, tieuDe: g.tieuDe, studentId: g.studentId ?? null, branchId: g.branchId };
  }
  if (han === o.hanCu && gio === o.gioCu) throw badRequest('Hạn đề nghị trùng hạn hiện tại.');
  tx(() => {
    const yc = taoYeuCau(db(), { loai: 'doi_han', doiTuongLoai: `viec:${loai}`, doiTuongId: id, hocVienId: o.studentId, chiNhanhId: o.branchId, nguoiXin: p.userId, lyDo,
      duLieu: { loaiViec: loai, han, hanCu: o.hanCu, ...(gio ? { gio } : {}), ...(o.gioCu ? { gioCu: o.gioCu } : {}), tieuDe: o.tieuDe, ...(o.nguoiGiao != null ? { nguoiGiao: o.nguoiGiao } : {}) } });
    if (yc === null) throw conflict(loai === 'van_hanh' ? 'Việc này đã có đề nghị đổi hạn đang chờ người giao duyệt — rút đề nghị cũ rồi gửi lại.'
      : 'Việc này đã có đề nghị đổi hạn đang chờ Head duyệt — rút đề nghị cũ rồi gửi lại.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: yc, entityLabel: `Đề nghị đổi hạn · ${o.tieuDe}`, after: { han: hanKemGio(han, gio), hanCu: hanKemGio(o.hanCu, o.gioCu), lyDo } });
    /* N226 (L-VT2): việc tay — chuông "Cần làm" cho người giao (người tạo việc); Head không nhận chuông (vẫn bấm được ở panel). Không người giao → chuông hộp của Head (C1). */
    if (o.nguoiGiao != null) {
      notify({ nhom: 'viec', userId: o.nguoiGiao, kind: 'giao_viec', title: `Đề nghị hạn mới · ${o.tieuDe} · hạn ${o.hanCu ? hanTin(o.hanCu, o.gioCu) : 'trống'} → ${hanTin(han, gio)}`, body: lyDo, entityType: 'task', entityId: id,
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
export function apDungDeNghiHan(p: Principal, yc: { id: number; doi_tuong_id: number; du_lieu: string | null; ly_do: string | null; /** Người xin đã có tin "Đã duyệt". */ nguoi_xin?: number | null }): void {
  donChuongDeNghiHan(yc);
  const d = JSON.parse(yc.du_lieu ?? '{}') as { loaiViec: LoaiDeNghi; han: string; gio?: string };
  const gio = d.gio ?? null;
  const id = yc.doi_tuong_id;
  if (p.userId == null && d.han < demoToday()) throw loi(400, 'Hạn đề nghị {ngay} đã qua.', { ngay: shortDate(d.han, demoToday()) });   // N334: tự duyệt không đặt hạn đã qua
  if (d.loaiViec === 'van_hanh') { editMgmtTask(p, id, { due: d.han, gio, lyDoDoiHan: yc.ly_do }, { tuDeNghi: yc.id, boQua: [yc.nguoi_xin ?? null] }); return; }
  const g = xemGiaoViec(p, d.loaiViec, id);
  suaHan(p, d.loaiViec, id, { han: d.han, gio, hanCu: d.loaiViec === 'tinh_hinh' ? g.han : g.hanChon }, [yc.nguoi_xin ?? null]);   // cùng `hanCu` web gửi (`KhoiGiaoViec` thaoTacChung)
}

/**
 * PR-03 (E1, mockup v39 "Đã duyệt hạn · Hoàn tác"): Huỷ quyết định (TRONG tx của hộp) — Duyệt việc tay: hạn về hạn cũ, CHỈ khi hạn vẫn là hạn đã duyệt (người khác đổi
 * sau → 409, sửa hạn trực tiếp). Từ chối: việc chưa đổi gì — thẻ về Chờ duyệt. Loại việc khác (Head duyệt ở hộp) không có Hoàn tác duyệt (`huyDuoc`).
 */
export function huyDuyetHan(p: Principal, yc: { id: number; trang_thai: string; doi_tuong_id: number; du_lieu: string | null }): void {
  if (yc.trang_thai !== 'duyet') return;
  const d = JSON.parse(yc.du_lieu ?? '{}') as { loaiViec: LoaiDeNghi; han: string; gio?: string; hanCu?: string | null; gioCu?: string };
  if (d.loaiViec !== 'van_hanh') throw badRequest('Duyệt hạn loại việc này không huỷ được — sửa hạn trực tiếp ở việc.');
  const nay: string | null = docTask(yc.doi_tuong_id).due_date ?? null;
  if (nay !== d.han || gioHan('van_hanh', yc.doi_tuong_id, nay) !== (d.gio ?? null)) throw conflict('Hạn đã đổi sau khi duyệt — sửa hạn trực tiếp ở việc.');
  editMgmtTask(p, yc.doi_tuong_id, { due: d.hanCu ?? null, gio: d.gioCu ?? null }, { tuDeNghi: yc.id });
}
/** Thẻ `doi_han` nào hiện Hoàn tác / Huỷ quyết định: chỉ việc tay (0 câu — đọc `du_lieu` của thẻ). */
export const huyDuocDoiHan = (ds: { id: number; du_lieu: string | null }[]): Set<number> =>
  new Set(ds.filter((y) => { try { return JSON.parse(y.du_lieu ?? '{}').loaiViec === 'van_hanh'; } catch { return false; } }).map((y) => y.id));
