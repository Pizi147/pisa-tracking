/**
 * PHIẾU TEST TẠI CHỖ (N603, Đợt 83d): thuần, không React. Link tới `/mock-test/{id}`, `/luot-test/{id}` bấm trong app mở phiếu TRÊN trang đang đứng: đường dẫn đổi theo,
 * trang nền nằm ở `state.phieu` của mục lịch sử đó (F5, nút lùi, tiến đều đúng). Mở thẳng bằng link thì không có trang nền: vẽ cả trang như cũ.
 */
export type ViTri = { pathname: string; search: string; hash: string; state: any; key: string };
/** `sau` = số mục lịch sử đã thêm từ trang nền: đóng phiếu là lùi đúng bằng đó. */
export type DauPhieu = { nen: ViTri; sau: number };
const LA_PHIEU = /^\/(mock-test|luot-test)\/\d+$/;
export const laPhieuTest = (pathname: string): boolean => LA_PHIEU.test(pathname);
export function docPhieu(v: { pathname: string; state?: any }): DauPhieu | null {
  const p = laPhieuTest(v.pathname) ? v.state?.phieu : null;
  return typeof p?.nen?.pathname === 'string' && Number.isInteger(p.sau) && p.sau > 0 ? p : null;
}
/** Trang người dùng đang đứng: trang nền khi có phiếu, không thì chính nó. */
export const viTriNen = <T extends { pathname: string; search: string; state?: any }>(v: T): { pathname: string; search: string } => docPhieu(v)?.nen ?? v;

type Den = { pathname?: string; search?: string; hash?: string };
type KieuDen = { replace?: boolean; state?: any };
/**
 * Một lần chuyển `tu` → `den` cần đổi gì để phiếu nằm đúng trên trang nền; `null` = để nguyên.
 *   trang → phiếu (thêm mục)   trang đó thành nền
 *   phiếu → phiếu              giữ nền (chuyển HV, đổi bài; thay mục mà không kèm state thì giữ cả danh sách HV)
 *   trang nền tự đổi ô lọc trên URL (thay mục, cùng đường dẫn) lúc phiếu mở: đổi nền, phiếu đứng yên
 */
export function dichPhieu(tu: ViTri, den: Den, o: KieuDen = {}): { den: Den | null; o: KieuDen } | null {
  const path = den.pathname ?? tu.pathname, dang = docPhieu(tu);
  if (laPhieuTest(path)) {
    if (laPhieuTest(tu.pathname)) {
      if (!dang) return null;
      return { den: null, o: { ...o, state: { ...(o.state ?? (o.replace ? tu.state : null)), phieu: { nen: dang.nen, sau: dang.sau + (o.replace ? 0 : 1) } } } };
    }
    return o.replace ? null : { den: null, o: { ...o, state: { ...o.state, phieu: { nen: tu, sau: 1 } } } };
  }
  if (!dang || !o.replace || path !== dang.nen.pathname) return null;
  const nen: ViTri = { ...dang.nen, search: den.search ?? '', hash: den.hash ?? '', state: o.state ?? null };
  return { den: { pathname: tu.pathname, search: tu.search, hash: tu.hash }, o: { replace: true, state: { ...tu.state, phieu: { ...dang, nen } } } };
}
