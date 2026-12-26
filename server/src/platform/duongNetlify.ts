/**
 * Netlify có thể giao `event.path` đã giải mã, làm hỏng tên môn có "/" hoặc "%" trong đường API (Đợt 50a). `rawUrl` giữ nguyên bản mã hoá.
 * Chỉ dùng khi hai đường là một sau giải mã; khác thì giữ `event.path` như cũ.
 */
export function duongNguyen(path: string, rawUrl: unknown): string {
  const giai = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
  try {
    const goc = new URL(String(rawUrl)).pathname;
    return giai(goc) === giai(path) ? goc : path;
  } catch { return path; }
}
