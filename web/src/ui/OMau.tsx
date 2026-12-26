import { useEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { dienMau, type Mau } from '@shared/domain/index.ts';

/** Con trỏ về cuối dòng nhãn đầu, sau khi trình duyệt đặt con trỏ theo chỗ bấm. */
export const veNhanDau = (el: HTMLTextAreaElement | null): void => {
  requestAnimationFrame(() => {
    if (!el || document.activeElement !== el) return;
    const i = el.value.indexOf('\n'), p = i < 0 ? el.value.length : i;
    el.setSelectionRange(p, p);
  });
};

/** Đợt 39b (N479, N494): ô nhiều dòng có nhãn điền sẵn. Chỉ có nhãn thì nơi gọi vẫn nhận chữ trống: không thành "đang sửa", không gửi. */
export function OMau({ mau, value, onChange, autoFocus, ...r }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange' | 'placeholder'> & {
  mau: Mau; value: string; onChange: (v: string) => void;
}) {
  const o = useRef<HTMLTextAreaElement>(null);
  const trong = dienMau('', mau);
  useEffect(() => { if (autoFocus) { o.current?.focus(); if (!value.trim()) veNhanDau(o.current); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return <textarea className="field w-full" {...r} ref={o} value={value.trim() ? value : trong} onChange={(e) => onChange(e.target.value.trim() === trong.trim() ? '' : e.target.value)} />;
}
