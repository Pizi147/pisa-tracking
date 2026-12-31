import { useLayoutEffect, useRef, useState } from 'react';
import { chuTheoBan, soBan } from '../lib/haiBan.ts';

/**
 * Mốc của một ô chữ tự lưu: `trung` = người khác vừa đổi chữ máy chủ `nay` trong lúc ô đang có chữ chưa lưu → nơi gọi KHÔNG tự lưu, vẽ `HaiBan` cho chọn.
 * `mo` = ô đang mở, đang lưu hay lưu hỏng (đang đóng thì luôn theo bản mới) · `nhan()` = lấy bản `nay` làm mốc (đã chọn) · `luuRoi(chu)` = chính mình vừa lưu chữ này; `cuaToi()` = `nay` đúng là chữ đó.
 */
export function useGocO(nay: string | null, nhap: string, setNhap: (f: (n: string) => string) => void, macDinh?: string | null, mo = true) {
  const [goc, setGoc] = useState({ chu: nay, may: macDinh });
  const vuaLuu = useRef<string | null>(null);
  const nhan = () => setGoc({ chu: nay, may: macDinh });
  const o = { goc: goc.chu, nay, macDinh, macDinhCu: goc.may, mo };
  const so = soBan({ ...o, nhap, vuaLuu: vuaLuu.current });
  useLayoutEffect(() => {
    if (so !== 'nhan') return;
    setNhap((n) => chuTheoBan({ ...o, nhap: n })); nhan();
  }, [so, nay, macDinh]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { trung: so === 'hai', nhan, luuRoi: (chu: string | null) => { vuaLuu.current = chu; }, cuaToi: () => vuaLuu.current !== null && vuaLuu.current === (nay ?? '').trim() };
}
