/** N126 ㉓ / N131: Mini Test ghi bằng số câu đúng / tổng (máy chủ tính %, `kiemMiniTest`). Dùng ở form Kết quả PA lần cuối. */

/** Số câu: số nguyên ≥ 0, trống → null. */
const soCau = (v: string): number | null => (/^\d{1,3}$/.test(v.trim()) ? Number(v.trim()) : null);

/** Tỉ lệ THÔ đúng / tổng (0–1, như máy chủ tính) — so ngưỡng bằng số này; tổng 1–500 như máy chủ. Sai / chưa đủ → null. */
export function tyLeMiniTest(dung: string, tong: string): number | null {
  const d = soCau(dung); const n = soCau(tong);
  if (d === null || n === null || n < 1 || n > 500 || d > n) return null;
  return d / n;
}

/** Chỉ để HIỆN: % cắt xuống một chữ số (69,98 % → 69,9 %, không làm tròn lên qua ngưỡng). */
export const chuPtMiniTest = (r: number) => String(Math.floor(r * 1000 + 1e-9) / 10).replace('.', ',');
