/** N205: hàm thuần của panel Trả lại (`PanelTraLai`) — không React, để phép kiểm `prN205` gọi thẳng. */

/** N187: chỉnh của một vi phạm (giữ theo việc như mọi ô nhập) — `mon` undefined = chưa đụng ô Môn; `ban` (N205 A04) = phiên bản vi phạm lúc bắt đầu sửa. */
export type SuaVp = { ngay: string; mon?: string[]; ten: string; moTa: string; ban?: string };

/** N205 A01: "Sửa rồi gửi lại" cả lần mà chi tiết lần chưa tải / tải lỗi → 'cho' (không gửi, nháp giữ) — không rơi sang đường một vi phạm (thân rỗng = gửi lại không sửa). */
export const duongGuiSua = (caLan: boolean, coLan: boolean): 'ca-lan' | 'cho' | 'mot' => (!caLan ? 'mot' : coLan ? 'ca-lan' : 'cho');

/** N205 A02: một vi phạm vừa lưu — bỏ nháp chỉ khi nháp VẪN là bản đã gửi; gõ thêm trong lúc lưu thì nháp mới ở lại. */
export function boNhapDaGui(nhap: Record<number, SuaVp>, id: number, daGui: SuaVp): Record<number, SuaVp> {
  if (JSON.stringify(nhap[id]) !== JSON.stringify(daGui)) return nhap;
  const n = { ...nhap };
  delete n[id];
  return n;
}

/** Phiên bản vi phạm (máy chủ so ở `editViolation`): lần sửa cuối, chưa sửa thì lúc ghi. */
export const banVp = (v: { updatedAt: string | null; createdAt: string }) => v.updatedAt ?? v.createdAt;

/** N205 A03: dòng vừa lưu hiện bản máy chủ trả về cho tới khi bản tải lại (cùng / mới hơn) về — không quay về chữ cũ của lần tải trước. */
export const banNen = <V extends { id: number; updatedAt: string | null; createdAt: string }>(v: V, daLuu: Record<number, V>): V => {
  const m = daLuu[v.id];
  return m && banVp(m) > banVp(v) ? m : v;
};

/** N205 A04: bản mới máy chủ gửi kèm 409 "vừa có người sửa" (`editViolation`); lỗi khác → null. */
export type BanMoiVp = { capNhatLuc: string; ten: string; moTa: string; occurredOn: string; skills: string[]; categories: string[]; chiNhac: boolean };
export const xungDotCua = (e: any): BanMoiVp | null => (e?.status === 409 && typeof e.details?.capNhatLuc === 'string' ? e.details : null);
