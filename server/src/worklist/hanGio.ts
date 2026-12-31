/**
 * Đợt 10 · Việc 2 (N326): GIỜ của hạn. Cột hạn của từng loại việc vẫn là NGÀY; giờ nằm riêng ở `viec_han_gio` và chỉ có tác dụng khi `ngay` trùng hạn HIỆN TẠI của
 * việc — nơi nào dời hạn mà không biết giờ (mở lại, chuyển lớp, học tiếp…) thì giờ cũ tự thôi. `loai` = LoaiGiao · `van_hanh` (tasks) · `sos` (việc chính của lượt).
 */
import { ngayNgan } from '../../../shared/domain/index.ts';
import { db } from '../db.ts';
import { badRequest, conflict, nowIso } from '../util.ts';
import { nhoThamChieu } from '../platform/mocHeThong.ts';

/** Mọi việc đang có giờ — nhớ theo tiến trình (bảng có trigger `tham-chieu`): 0 câu mỗi lần mở. */
const gioHanMap = (): ReadonlyMap<string, { ngay: string; gio: string }> => nhoThamChieu('viec-han-gio', () =>
  new Map((db().prepare('SELECT loai, ref_id, ngay, gio FROM viec_han_gio').all() as any[]).map((r) => [`${r.loai}:${r.ref_id}`, { ngay: r.ngay, gio: r.gio }])));

/** Giờ của hạn đang có hiệu lực (`han` = hạn hiệu lực của việc); hết ngày / hạn đã sang ngày khác → null. */
export const gioHan = (loai: string, id: number, han: string | null | undefined): string | null => (han ? gioHanLo()(loai, id, han) : null);
/** Như `gioHan` cho cả danh sách: đọc bảng MỘT lần — ngoài request (hàm đêm, phép kiểm) `nhoThamChieu` không nhớ. Hàm danh sách đặt `const gioHan = gioHanLo();`. */
export function gioHanLo(): typeof gioHan {
  const m = gioHanMap();
  return (loai, id, han) => {
    const g = han ? m.get(`${loai}:${id}`) : undefined;
    return g && g.ngay === han!.slice(0, 10) ? g.gio : null;
  };
}

/** Giờ người dùng gửi: `HH:MM` | null / '' (hết ngày); dạng khác → 400. */
export function docGio(v: unknown): string | null {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw badRequest('Giờ hạn không hợp lệ (HH:MM).');
  return v;
}

/**
 * Giờ MỚI của một lần sửa hạn: `cu` / `moi` = hạn hiệu lực trước / sau. Không gửi `gio`: đổi ngày → hết ngày, ngày giữ nguyên → giữ giờ (màn cũ gửi lại không làm mất giờ).
 * `gioCu` có gửi mà lệch giờ hiện tại → 409, như `hanCu`.
 */
export function gioMoiCua(loai: string, id: number, body: { gio?: unknown; gioCu?: unknown }, cu: string | null | undefined, moi: string | null | undefined): { gioCu: string | null; gio: string | null } {
  const gioCu = gioHan(loai, id, cu);
  if (body.gioCu !== undefined && docGio(body.gioCu) !== gioCu) throw conflict('Hạn vừa được người khác sửa — mở lại việc để xem hạn mới.');
  const gui = docGio(body.gio);
  if (gui && !moi) throw badRequest('Chọn ngày trước khi chọn giờ.');
  return { gioCu, gio: body.gio !== undefined ? gui : moi && cu && moi.slice(0, 10) === cu.slice(0, 10) ? gioCu : null };
}

/** TRONG tx của nơi sửa hạn: ghi giờ cho hạn hiệu lực `han`; không hạn / hết ngày → xoá dòng (giờ cũ không sống lại khi hạn quay về ngày cũ). */
export function datGioHan(loai: string, id: number, han: string | null | undefined, gio: string | null, boi: number | null): void {
  if (han && gio) db().prepare(`INSERT INTO viec_han_gio (loai, ref_id, ngay, gio, boi, luc) VALUES (?,?,?,?,?,?)
      ON CONFLICT(loai, ref_id) DO UPDATE SET ngay = excluded.ngay, gio = excluded.gio, boi = excluded.boi, luc = excluded.luc`).run(loai, id, han.slice(0, 10), gio, boi, nowIso());
  else if (gioHanMap().has(`${loai}:${id}`)) db().prepare('DELETE FROM viec_han_gio WHERE loai = ? AND ref_id = ?').run(loai, id);
}

/** Hạn + giờ thành một chuỗi cho lịch sử `task_history` / `viec_giao_lan` ("YYYY-MM-DD HH:MM", không giờ thì chỉ ngày) — web đọc bằng `ngayGioHop`. */
export const hanKemGio = (han: string | null | undefined, gio: string | null): string | null => (han ? (gio ? `${han.slice(0, 10)} ${gio}` : han) : null);
/** "24/12/26" / "24/12/26 14:00" — chữ hạn trong tin. */
export const hanTin = (han: string, gio: string | null): string => `${ngayNgan(han)}${gio ? ` ${gio}` : ''}`;
