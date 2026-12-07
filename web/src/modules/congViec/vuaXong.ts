/* Tệp thuần (không React, không .tsx) — kiểm máy chủ CVM2b-10 nạp thẳng. Hook tải "Đã hoàn thành": `useDaXong.ts`. */
/**
 * VX-WEB (PTA 02/12): mục "Vừa xong" = việc vừa xong TRONG PHIÊN (dải đã hết, trước — mới nhất) + việc máy chủ trả (chỉ khi mở mục)
 * thuộc đúng tab (`loc`), bỏ khoá đã có — việc vừa lưu chưa kịp vào bản máy chủ không biến mất / nhấp nháy. `may` null = chưa tải.
 */
export function gopVuaXong<T extends { key: string }>(phien: readonly T[], may: readonly T[] | null, loc: (x: T) => boolean): T[] {
  const co = new Set(phien.map((x) => x.key));
  return [...phien, ...(may ?? []).filter((x) => !co.has(x.key) && loc(x))];
}
