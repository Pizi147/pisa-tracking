import { useId, useState, type ReactNode } from 'react';
import { loiLyDoBo } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { HopBoChu } from './Drawer.tsx';
import { useBaoDangSua } from './KhungPanel.tsx';

/** N434: ô "Lý do" gõ tay của mọi hộp bỏ việc — con trỏ nằm sẵn, Enter gửi, Esc đóng (`onDong`; bỏ trống khi hộp ngoài đã nhận Esc). `scroll-mb`: cuộn tới ô thì hàng nút ngay dưới cũng hiện. */
export function OLyDoBo({ value, onChange, onGui, onDong, goiY = t('Ví dụ: Gia đình xin dời sang tuần sau'), loi = value ? loiLyDoBo(value) : null }: { value: string; onChange: (v: string) => void; onGui: () => void; onDong?: () => void; goiY?: string; /** Nơi gọi tự kiểm. */ loi?: string | null }) {
  const idLoi = useId();
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[13px] font-semibold text-slate-200">{t('Lý do')}<span aria-hidden className="text-bad"> *</span><span className="sr-only"> {t('(bắt buộc)')}</span></span>
      <input autoFocus className="field w-full scroll-mb-24" maxLength={200} value={value} placeholder={goiY}
        aria-required aria-invalid={!!loi || undefined} aria-describedby={loi ? idLoi : undefined} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onGui(); }
          else if (e.key === 'Escape' && onDong) { e.preventDefault(); e.stopPropagation(); onDong(); }
        }} />
      {loi && <span id={idLoi} className="mt-1 block text-xs text-late">{loi}</span>}
    </label>
  );
}

/** Đóng form lý do nằm trong dòng: còn chữ thì hỏi một lần; panel bọc ngoài cũng biết còn chữ. Trả [hàm đóng, hộp hỏi]. */
export function useDongLyDo(chu: string, onDong: () => void): [() => void, ReactNode] {
  const [hoi, setHoi] = useState(false);
  useBaoDangSua(!!chu.trim());
  return [chu.trim() ? () => setHoi(true) : onDong,
    hoi && <HopBoChu viec={t('Lý do')} nut={t('Bỏ chữ, đóng')} onO={() => setHoi(false)} onBo={() => { setHoi(false); onDong(); }} />];
}
