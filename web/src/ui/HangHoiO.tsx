import { useEffect, useRef, useState } from 'react';
import type { HoiTaiCho } from '../lib/api.ts';
import { t } from '@shared/i18n/index.ts';

/** Câu hỏi chấm trùng đang chờ trả lời tại hàng (409 `canXacNhan` của `api.put`). */
export type HoiO = { cau: string; nut?: string; khong?: string; tra: (ok: boolean) => void };

/** ĐB-3 (mockup v30 d2 `.hoi-o`): giữ một câu hỏi tại chỗ — `hoi` đưa vào `api.put(…, { hoi })`, `dang` vẽ bằng `HangHoiO`. */
export function useHoiTaiCho(): { hoi: HoiTaiCho; dang: HoiO | null } {
  const [dang, setDang] = useState<HoiO | null>(null);
  const hoi: HoiTaiCho = (cau, nut, khong) => new Promise<boolean>((tra) => setDang({ cau, nut, khong, tra: (ok) => { setDang(null); tra(ok); } }));
  return { hoi, dang };
}

/**
 * ĐB-3 (mockup v30 d2): lưới gõ điểm thẳng vào ô (lớp thường) — chấm trùng hỏi NGAY DƯỚI hàng HV: câu máy chủ ("Đã chấm bởi … lúc …: 26 — ghi đè…?")
 * + Giữ điểm / Ghi đè. Focus vào "Giữ điểm" (an toàn); Esc = Giữ. Lưới FT nhập qua hộp neo ở ô → câu hỏi nằm trong hộp (CV-4).
 */
export function HangHoiO({ hoi, soCot }: { hoi: HoiO; soCot: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <tr className="hang-hoi-o">
      <td colSpan={soCot}>
        <div role="alertdialog" aria-label={t('Điểm đã có người chấm')} className="flex flex-wrap items-center gap-x-3 gap-y-2"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); hoi.tra(false); } }}>
          <span className="min-w-0 flex-1">{hoi.cau}</span>
          <span className="ml-auto flex gap-2">
            <button ref={ref} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={() => hoi.tra(false)}>{hoi.khong ?? t('Giữ điểm')}</button>
            <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" onClick={() => hoi.tra(true)}>{hoi.nut ?? t('Ghi đè')}</button>
          </span>
        </div>
      </td>
    </tr>
  );
}
