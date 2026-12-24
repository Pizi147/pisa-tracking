/** Tệp lá, không nạp gì: `metrics.ts` cần danh sách này ngay lúc nạp, mà `phoiHop.ts` nạp vòng về `metrics.ts` (qua `attempts` / `skillSchedule` → `soNghiaVu`). */
export const PHOI_HOP_METRIC_IDS = ['phoi-hop-luot-sos', 'phoi-hop-dang-xu-ly', 'phoi-hop-hoan-thanh', 'phoi-hop-qua-han'] as const;
