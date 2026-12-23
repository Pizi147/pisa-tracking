import { useRef, useState } from 'react';
import { Modal } from './Drawer.tsx';
import { t } from '@shared/i18n/index.ts';

/** Vòng tròn trong khung (px) và cạnh ảnh gửi đi. */
const VONG = 232, CANH = 256, BUOC = 8;
const MUI: Record<string, [number, number]> = { ArrowLeft: [-BUOC, 0], ArrowRight: [BUOC, 0], ArrowUp: [0, -BUOC], ArrowDown: [0, BUOC] };

/** N369 (mockup v59 `anh`): kéo ảnh / phím mũi tên để chỉnh, thanh Phóng to; cắt ngay trên máy ra 256 × 256 WebP (trình duyệt không xuất được thì JPEG). */
export function HopCatAnh({ anh, onKhac, onDong, onLuu }: { anh: HTMLImageElement; onKhac: () => void; onDong: () => void; onLuu: (b: Blob) => Promise<void> }) {
  const w = anh.naturalWidth, h = anh.naturalHeight, goc = VONG / Math.min(w, h);   // phóng 1 = cạnh ngắn vừa khít vòng tròn
  const [v, setV] = useState({ to: 1, x: 0, y: 0 });
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const keo = useRef<{ x: number; y: number } | null>(null);
  /* Vòng tròn không bao giờ ra ngoài ảnh. */
  const kep = (to: number, x: number, y: number) => {
    const rx = (w * goc * to - VONG) / 2, ry = (h * goc * to - VONG) / 2;
    return { to, x: Math.max(-rx, Math.min(rx, x)), y: Math.max(-ry, Math.min(ry, y)) };
  };
  const doi = (dx: number, dy: number) => setV((c) => kep(c.to, c.x + dx, c.y + dy));

  const luu = async () => {
    setDang(true); setLoi(null);
    try {
      const k = goc * v.to, canh = VONG / k;
      const c = document.createElement('canvas');
      c.width = c.height = CANH;
      const g = c.getContext('2d')!;
      g.fillStyle = 'white'; g.fillRect(0, 0, CANH, CANH);   // ảnh nền trong suốt
      g.imageSmoothingQuality = 'high';
      g.drawImage(anh, w / 2 - v.x / k - canh / 2, h / 2 - v.y / k - canh / 2, canh, canh, 0, 0, CANH, CANH);
      const xuat = (loai: string) => new Promise<Blob | null>((r) => c.toBlob(r, loai, 0.9));
      let b = await xuat('image/webp');
      if (b?.type !== 'image/webp') b = await xuat('image/jpeg');
      if (!b) throw new Error(t('Không mở được ảnh này.'));
      await onLuu(b);
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setDang(false); }
  };

  return (
    <Modal open onClose={dang ? () => {} : onDong} title={t('Ảnh đại diện')} width="max-w-[420px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={dang} onClick={onKhac}>{t('Chọn ảnh khác')}</button>
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={dang} onClick={() => void luu()}>{dang ? t('Đang lưu…') : t('Lưu')}</button>
      </>}>
      <div className="grid gap-4">
        <div className="cat-anh" role="group" tabIndex={0} aria-label={t('Kéo hoặc dùng phím mũi tên để chỉnh ảnh')}
          onKeyDown={(e) => { const m = MUI[e.key]; if (m) { e.preventDefault(); doi(...m); } }}
          onPointerDown={(e) => { if (e.button) return; keo.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { const k = keo.current; if (!k) return; doi(e.clientX - k.x, e.clientY - k.y); keo.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={() => { keo.current = null; }} onPointerCancel={() => { keo.current = null; }}>
          <img alt="" draggable={false} src={anh.src} style={{ width: w * goc, height: h * goc, transform: `translate(-50%, -50%) translate(${v.x}px, ${v.y}px) scale(${v.to})` }} />
        </div>
        <label className="keo-to">{t('Phóng to')}
          <input type="range" min={1} max={3} step={0.05} value={v.to} aria-valuetext={`${Math.round(v.to * 100)}%`}
            onChange={(e) => { const to = Number(e.target.value); setV((c) => kep(to, c.x * to / c.to, c.y * to / c.to)); }} /></label>
        {loi && <p role="alert" className="m-0 text-sm text-bad">{loi}</p>}
      </div>
    </Modal>
  );
}
