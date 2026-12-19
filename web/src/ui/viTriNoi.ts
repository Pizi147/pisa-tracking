/**
 * VỊ TRÍ HỘP NỔI (`NoiTren`) — hàm thuần, không React, để `scripts/kiem-hop-neo.mjs` đo ở 1440 / 1280 (N285: không hộp nào ra ngoài màn).
 * Đủ chỗ thì mở xuống, không thì phía rộng hơn (thấp lại + cuộn trong); ngang: canh trái ô neo, tràn mép phải thì mép phải thẳng ô neo (N250),
 * rồi ép vào trong màn cách mép 8 px; không đè thanh đầu trang (`mepTren`).
 */
export type CanhNoi = 'trai' | 'phai';
type O = { top: number; bottom: number; left: number; right: number };

export function viTriNoi(r: O, rong: number, cao: number, vw: number, vh: number, mepTren: number, canh: CanhNoi = 'trai', cach = 6) {
  const duoi = vh - 8 - (r.bottom + cach);
  const tren = r.top - cach - mepTren;
  const xuong = cao <= duoi || duoi >= tren;
  const cho = Math.max(120, xuong ? duoi : tren);
  const maxH = cao > cho ? cho : null;
  const top = xuong ? r.bottom + cach : r.top - cach - Math.min(cao, cho);
  const left = Math.max(8, Math.min(canh === 'phai' || r.left + rong > vw - 8 ? r.right - rong : r.left, vw - 8 - rong));
  return { top, left, maxH };
}
