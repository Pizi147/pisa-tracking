/**
 * N360 (chủ SP 23/12, khung v59 `cx`): hàng cảm xúc dưới một bình luận — ô có số (rê / focus thấy tên, bấm lại để bỏ), rồi nút mặt cười mở dải năm ô tại chỗ.
 * Chọn xong, Esc, bấm ra ngoài: dải đóng. Lưu do `BinhLuanViec` giữ (hiện ngay, hỏng thì trả lại).
 */
import { useEffect, useRef, useState } from 'react';
import { CAM_XUC, type CamXuc, type LoaiCamXuc } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';

export function CamXucBinhLuan({ blId, cx, onDat }: { blId: number; cx: readonly CamXuc[]; /** null = chỉ đọc (N368 ④). */ onDat: ((loai: LoaiCamXuc, bat: boolean) => void) | null }) {
  const [mo, setMo] = useState(false);
  const hop = useRef<HTMLSpanElement>(null), nut = useRef<HTMLButtonElement>(null);
  useBamNgoai(mo, () => setMo(false), hop);
  /* Khối cha chặn nút cướp focus của ô đang gõ → tự đưa focus vào, để Esc đóng dải chứ không đóng panel. */
  useEffect(() => { if (mo) nut.current?.focus({ preventScroll: true }); }, [mo]);
  const cua = (loai: LoaiCamXuc) => cx.find((x) => x.loai === loai);
  return <>
    {CAM_XUC.map(([loai, hinh, nhan]) => {
      const x = cua(loai);
      if (!x) return null;
      return (
        <span className="cx" key={loai}>
          <button type="button" disabled={!onDat} aria-pressed={x.toi} aria-label={t('{ten}, {n} người', { ten: t(nhan), n: x.n })} aria-describedby={`cx-${blId}-${loai}`} onClick={() => onDat?.(loai, !x.toi)}>
            <span className="e" aria-hidden="true">{hinh}</span>{x.n}</button>
          <span className="ai" role="tooltip" id={`cx-${blId}-${loai}`}>{[...x.ten, ...(x.toi ? [t('bạn')] : [])].join(', ')}</span>
        </span>
      );
    })}
    {onDat && <span className="cx-them" ref={hop} onKeyDown={(e) => { if (mo && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMo(false); nut.current?.focus(); } }}>
      <button ref={nut} type="button" aria-label={t('Thả cảm xúc')} aria-expanded={mo} onClick={() => setMo(!mo)}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.6 7.2A5.8 5.8 0 1 1 8.6 2.3M5.6 9.4a2.8 2.8 0 0 0 4.6 0M6 6.4v.1M9.6 6.4v.1M12.6 1.6v4M10.6 3.6h4" /></svg></button>
      {mo && <span className="cx-dai" role="group" aria-label={t('Chọn cảm xúc')}>
        {CAM_XUC.map(([loai, hinh, nhan]) => (
          <button key={loai} type="button" aria-label={t(nhan)} title={t(nhan)} aria-pressed={!!cua(loai)?.toi} onClick={() => { onDat(loai, !cua(loai)?.toi); setMo(false); nut.current?.focus(); }}>{hinh}</button>
        ))}
      </span>}
    </span>}
  </>;
}
