import { useEffect, useRef, type RefObject, type SyntheticEvent } from 'react';

/** Cú bấm rơi vào một hộp / menu KHÁC (mở từ hộp đang xét, hay không liên quan) thì không phải "ngoài". Khung chứa chính ô neo (phiếu MT, panel) thì là "ngoài":
 *  Đợt 61 ý 46, bấm › ✕ của phiếu khi hộp điểm đang gõ dở từng làm mất số. */
export const trongHopKhac = (e: MouseEvent, neo: Element | null): boolean => {
  const hop = (e.target as Element).closest('[role="dialog"], [role="menu"], [role="listbox"]');
  return !!hop && !hop.contains(neo);
};

/**
 * "BẤM RA NGOÀI THÌ ĐÓNG" — MỘT luật cho mọi hộp nổi / menu (KHUNG-LOI, tài liệu đánh giá 12.7; thay 15 bản tự viết).
 * Cú `mousedown` là "trong" khi đích nằm trong một `trong` (DOM), HOẶC sự kiện đi qua phần tử gắn `onMouseDownCapture` trả về — React đẩy sự kiện
 * theo CÂY REACT, nên bấm trong portal con (lịch `LichNho`, `MenuDong`, hộp chọn người) vẫn là "trong" dù nằm ngoài hộp trên cây DOM (V3B-09).
 * So bằng chính đối tượng sự kiện (không cờ tồn đọng). Chỉ nghe khi `mo`. Esc để từng nơi tự lo (mỗi nơi một luật lớp trên cùng).
 */
export function useBamNgoai(mo: boolean, onNgoai: (e: MouseEvent) => void, ...trong: RefObject<Element | null>[]) {
  const cb = useRef(onNgoai);
  cb.current = onNgoai;
  const quaCay = useRef<Event | null>(null);
  useEffect(() => {
    if (!mo) return undefined;
    const bam = (e: MouseEvent) => {
      if (quaCay.current === e) return;
      const t = e.target as Node;
      if (trong.some((r) => r.current?.contains(t))) return;   // RefObject ổn định: closure lần mở là đủ
      if ((t as Element).closest?.('[data-noi-tren], .vung-toast')) return;   // SUA-2211-A: hộp nổi lớp trên cùng (`NoiTren`, danh sách ô chọn) của hộp con — không phải "ngoài"; Đợt 37c: bấm toast (Hoàn tác) cũng vậy
      cb.current(e);
    };
    document.addEventListener('mousedown', bam);
    return () => document.removeEventListener('mousedown', bam);
  }, [mo]); // eslint-disable-line react-hooks/exhaustive-deps
  return { onMouseDownCapture: (e: SyntheticEvent) => { quaCay.current = e.nativeEvent; } };
}
