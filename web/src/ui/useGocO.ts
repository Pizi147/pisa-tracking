import { useLayoutEffect, useRef, useState } from 'react';
import { chuTheoBan, soBan } from '../lib/haiBan.ts';

/**
 * Mốc của một ô chữ tự lưu: `trung` = người khác vừa đổi chữ máy chủ `nay` trong lúc ô đang có chữ chưa lưu → nơi gọi KHÔNG tự lưu, vẽ `HaiBan` cho chọn.
 * `nhan()` = lấy bản `nay` làm mốc (đã chọn) · `luuRoi(chu)` = chính mình vừa lưu chữ này; `cuaToi()` = `nay` đúng là chữ đó.
 */
export function useGocO(nay: string | null, nhap: string, setNhap: (f: (n: string) => string) => void, macDinh?: string | null) {
  const [goc, setGoc] = useState(nay);
  const vuaLuu = useRef<string | null>(null);
  const so = soBan({ goc, nay, nhap, macDinh, vuaLuu: vuaLuu.current });
  useLayoutEffect(() => {
    if (so !== 'nhan') return;
    setNhap((n) => chuTheoBan(n, goc, nay, macDinh)); setGoc(nay);
  }, [so, nay]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { trung: so === 'hai', nhan: () => setGoc(nay), luuRoi: (chu: string | null) => { vuaLuu.current = chu; }, cuaToi: () => vuaLuu.current !== null && vuaLuu.current === (nay ?? '').trim() };
}
