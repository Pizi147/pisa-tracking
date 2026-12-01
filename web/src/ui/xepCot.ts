import { useState } from 'react';
import { soTenViet } from '@shared/domain/index.ts';
import type { XepBang } from './Bang.tsx';

/**
 * XẾP THEO CỘT (N123, chủ SP 02/12) — Bảng vận hành + Phân tích GV. Mặc định: cột tên A–Z kiểu Việt (`soTenViet`). Bấm cột số lần đầu → nhiều trước (▼),
 * bấm lại đảo chiều; bấm cột tên → A–Z, bấm lại Z–A. Cùng giá trị → A–Z. Ô không có số ("—") luôn cuối. Xếp ở trình duyệt, không gọi lại máy chủ.
 */
export function useXepCot(duoc: readonly string[], cotTen = 'ten'): { xep: XepBang; xepDs: <T>(ds: readonly T[], ten: (h: T) => string, giaTri: (h: T, cot: string) => number | null) => T[] } {
  const [x, setX] = useState<{ cot: string; chieu: 'tang' | 'giam' }>({ cot: cotTen, chieu: 'tang' });
  const onXep = (k: string) => setX((o) => (o.cot === k ? { cot: k, chieu: o.chieu === 'tang' ? 'giam' : 'tang' } : { cot: k, chieu: k === cotTen ? 'tang' : 'giam' }));
  const xepDs = <T,>(ds: readonly T[], ten: (h: T) => string, giaTri: (h: T, cot: string) => number | null): T[] => {
    const d = x.chieu === 'tang' ? 1 : -1;
    if (x.cot === cotTen) return [...ds].sort((a, b) => d * soTenViet(ten(a), ten(b)));
    return [...ds].sort((a, b) => {
      const va = giaTri(a, x.cot), vb = giaTri(b, x.cot);
      if (va == null || vb == null) return Number(va == null) - Number(vb == null) || soTenViet(ten(a), ten(b));
      return d * (va - vb) || soTenViet(ten(a), ten(b));
    });
  };
  return { xep: { ...x, duoc, onXep }, xepDs };
}
