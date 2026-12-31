const bang = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim() === (b ?? '').trim();
/**
 * Hai người cùng sửa một ô chữ (N265). `goc` = chữ máy chủ lúc bắt đầu gõ, `nay` = chữ máy chủ bây giờ, `nhap` = chữ trong ô, `vuaLuu` = chữ chính mình vừa lưu.
 * 'y' máy chủ chưa đổi · 'nhan' nhận bản mới làm mốc (chưa gõ gì, gõ trùng, bản mới là của mình) · 'hai' phải hỏi người gõ: lưu ngay là đè chữ người kia.
 */
export function soBan({ goc, nay, nhap, macDinh, vuaLuu }: { goc: string | null; nay: string | null; nhap: string; /** Câu máy điền khi chưa có chữ. */ macDinh?: string | null; vuaLuu?: string | null }): 'y' | 'nhan' | 'hai' {
  if (bang(goc, nay)) return 'y';
  return bang(nhap, goc ?? macDinh) || bang(nhap, nay) || (vuaLuu != null && bang(nay, vuaLuu)) ? 'nhan' : 'hai';
}
/** Ô chưa gõ gì thì theo bản mới; gõ rồi thì giữ. */
export const chuTheoBan = (nhap: string, goc: string | null, nay: string | null, macDinh?: string | null): string => (bang(nhap, goc ?? macDinh) ? nay ?? macDinh ?? '' : nhap);
