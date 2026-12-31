const bang = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim() === (b ?? '').trim();
/** `goc` = chữ máy chủ lúc bắt đầu gõ, `nay` = chữ máy chủ bây giờ, `nhap` = chữ trong ô. */
export type OHaiBan = { goc: string | null; nay: string | null; nhap: string; /** Câu máy điền khi chưa có chữ: bây giờ, và lúc lấy `goc`. */ macDinh?: string | null; macDinhCu?: string | null;
  /** Ô đang mở, đang lưu hay lưu hỏng; false = đang đóng, không có chữ nào chờ lưu. */ mo?: boolean; /** Chữ chính mình vừa lưu. */ vuaLuu?: string | null };
const chuaGo = ({ goc, nhap, macDinh, macDinhCu = macDinh, mo = true }: OHaiBan) => !mo || bang(nhap, goc ?? macDinh) || (goc === null && bang(nhap, macDinhCu));
/**
 * Hai người cùng sửa một ô chữ (N265).
 * 'y' máy chủ chưa đổi · 'nhan' nhận bản mới làm mốc (chưa gõ gì, gõ trùng, bản mới là của mình) · 'hai' phải hỏi người gõ: lưu ngay là đè chữ người kia.
 */
export function soBan(o: OHaiBan): 'y' | 'nhan' | 'hai' {
  if (bang(o.goc, o.nay)) return o.goc === null && o.nay === null && !bang(o.macDinh, o.macDinhCu ?? o.macDinh) && chuaGo(o) ? 'nhan' : 'y';   // câu máy đổi: không phải người sửa, không hỏi
  return chuaGo(o) || bang(o.nhap, o.nay) || (o.vuaLuu != null && bang(o.nay, o.vuaLuu)) ? 'nhan' : 'hai';
}
/** Ô chưa gõ gì thì theo bản mới; gõ rồi thì giữ. */
export const chuTheoBan = (o: OHaiBan): string => (chuaGo(o) ? o.nay ?? o.macDinh ?? '' : o.nhap);
