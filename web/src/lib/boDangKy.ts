/** N205 A08 (rà ngoài sau #2857): phần thuần của `tatDay` (dayTin.ts) — không DOM, để phép kiểm máy chủ gọi thẳng. */
export type DangKyDay = { endpoint: string; unsubscribe(): Promise<boolean> };

/**
 * Báo máy chủ xoá dòng (lỗi mạng: lần gửi sau máy chủ tự xoá khi dịch vụ đẩy trả 410) rồi bỏ đăng ký tại máy. Bỏ tại máy là cái chặn tin:
 * LỖI (reject) = trình duyệt vẫn nhận → false (chưa tắt); `false` của trình duyệt = vốn không còn đăng ký → coi là tắt.
 */
export async function boDangKyMay(dk: DangKyDay | null, baoMayChu: (endpoint: string) => Promise<unknown>): Promise<boolean> {
  if (!dk) return true;
  await baoMayChu(dk.endpoint).catch(() => {});
  return dk.unsubscribe().then(() => true, () => false);
}
