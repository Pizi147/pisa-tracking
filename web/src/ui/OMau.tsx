import { createContext, useContext, useEffect, useRef, useState, type TextareaHTMLAttributes } from 'react';
import { t } from '@shared/i18n/index.ts';
import { hienMau, raMau, viDuMau, type Mau } from '@shared/domain/index.ts';

/** Kỹ năng của Case đang mở: chọn ví dụ mờ sau nhãn. */
export const KyNangMau = createContext<string | null>(null);

/** Con trỏ về cuối dòng nhãn đầu, sau khi trình duyệt đặt con trỏ theo chỗ bấm. */
export const veNhanDau = (el: HTMLTextAreaElement | null): void => {
  requestAnimationFrame(() => {
    if (!el || document.activeElement !== el) return;
    const i = el.value.indexOf('\n'), p = i < 0 ? el.value.length : i;
    el.setSelectionRange(p, p);
  });
};

/** Đợt 39b (N479, N494): ô nhiều dòng có nhãn điền sẵn. Nhãn chỉ điền lúc mở ô, xoá được. Chỉ có nhãn thì nơi gọi vẫn nhận chữ trống: không thành "đang sửa", không gửi. */
export function OMau({ mau, value, onChange, autoFocus, kyNang, layLai, ...r }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange' | 'placeholder'> & {
  /** Không truyền = kỹ năng của Case đang mở. */ kyNang?: string | null; mau: Mau; value: string; /** Xoá hết cả nhãn thì có nút "Lấy lại mẫu". */ layLai?: boolean; onChange: (v: string) => void;
}) {
  const o = useRef<HTMLTextAreaElement>(null), mo = useRef<HTMLDivElement>(null);
  const kn = useContext(KyNangMau);
  const viDu = viDuMau(mau, kyNang ?? kn);
  const [go, setGo] = useState<string | null>(null);
  useEffect(() => { if (autoFocus) { o.current?.focus(); if (!value.trim()) veNhanDau(o.current); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const hien = hienMau(value, go, mau);
  const o1 = (
    <span className="relative block">
      <textarea className="field block w-full" {...r} ref={o} value={hien} onScroll={() => { if (mo.current && o.current) mo.current.scrollTop = o.current.scrollTop; }}
        onChange={(e) => { setGo(e.target.value); onChange(raMau(e.target.value, mau)); }} />
      {/* Ví dụ mờ sau nhãn chưa có chữ: lớp chữ trùng khít ô, chữ thật ẩn đi. */}
      {viDu.length > 0 && <div ref={mo} aria-hidden className="field pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words !border-transparent !bg-transparent">
        {hien.split('\n').map((l, i) => { const v = viDu[mau.findIndex((n) => l.trim() === `${n}:`)]; return <div key={i}><span className="invisible">{l || ' '}</span>{v && <span className="text-[color:var(--o-nhap-goi-y)]">{v}</span>}</div>; })}
      </div>}
    </span>
  );
  return !layLai || hien.trim() || r.readOnly ? o1 : <>{o1}<button type="button" className="link-nho min-h-[44px] sm:min-h-0" onClick={() => { setGo(null); o.current?.focus(); veNhanDau(o.current); }}>{t('Lấy lại mẫu')}</button></>;
}
