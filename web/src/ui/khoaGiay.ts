import { useEffect, useState } from 'react';

/** Nút khoá `giay` giây (N351, N367): số giây còn lại, 0 = bấm được. `bat` tắt thì mở ngay, bật lại thì đếm từ đầu. */
export function useKhoaGiay(bat = true, giay = 5): number {
  const [con, setCon] = useState(giay);
  useEffect(() => {
    setCon(giay);
    if (!bat) return undefined;
    const het = Date.now() + giay * 1000;   // mốc giờ, không trừ dần: tab bị ẩn vẫn đúng
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((het - Date.now()) / 1000));
      setCon(s);
      if (!s) clearInterval(id);
    }, 200);
    return () => clearInterval(id);
  }, [bat, giay]);
  return bat ? con : 0;
}
