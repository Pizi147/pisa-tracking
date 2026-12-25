/** Chia tệp phép kiểm cho các máy (`chiaThamLam`) và thành gói cho hàng đợi (`chiaGoi`). Thuần: không đọc DB, không đọc tệp. */

/**
 * CN-2: chia tệp độc lập vào nhóm 1…n THAM LAM — tệp lâu trước, mỗi tệp vào nhóm đang nhẹ nhất; nhóm 1 khởi đầu bằng `chuoiMs` (phần chuỗi).
 * Thuần (không đọc DB) — run.ts gọi lúc nạp, mọi nhóm ra cùng kết quả.
 */
export function chiaThamLam(thoiGian: Record<string, number>, chuoiMs: number, n: number): Map<string, number> {
  const tai = Array.from({ length: Math.max(1, n) }, (_, i) => (i === 0 ? chuoiMs : 0));
  const ra = new Map<string, number>();
  for (const [ten, ms] of Object.entries(thoiGian).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    const k = tai.indexOf(Math.min(...tai));
    tai[k] += ms;
    ra.set(ten, k + 1);
  }
  return ra;
}

/** CN-3a: nhóm của MỘT tệp — tệp chuỗi (không độc lập) luôn nhóm 1; tệp độc lập theo `chia`, chưa có trong `chia` (chưa đăng ký) → 1. */
export function nhomCuaTep(chia: ReadonlyMap<string, number>, docLap: boolean, ten: string): number {
  return docLap ? chia.get(ten) ?? 1 : 1;
}

/** Một gói tối đa bấy nhiêu giờ đo lần trước / bấy nhiêu tệp: đủ nhỏ để tiến trình không phình RAM, đủ lớn để ~2 giây khởi động không đáng kể. */
const GOI_MS = 25_000, GOI_TEP = 60;
/** Tệp lâu trước để cuối lượt không còn một tệp dài chạy một mình; tệp chưa có giờ (mới thêm) đứng đầu, mỗi tệp một gói, vì có thể rất lâu. */
export function chiaGoi(tep: string[], gioCua: (t: string) => number | undefined): string[][] {
  const moi = tep.filter((t) => gioCua(t) === undefined).map((t) => [t]);
  const goi: string[][] = [];
  let ms = 0;
  for (const t of tep.filter((x) => gioCua(x) !== undefined).sort((a, b) => gioCua(b)! - gioCua(a)! || a.localeCompare(b))) {
    const g = gioCua(t)!, cuoi = goi.at(-1);
    if (cuoi && ms + g <= GOI_MS && cuoi.length < GOI_TEP) { cuoi.push(t); ms += g; } else { goi.push([t]); ms = g; }
  }
  return [...moi, ...goi];
}
