import { useLayoutEffect, useRef } from 'react';
import { phimHangTab } from '../../../ui/HangTab.tsx';
import { tenRoute } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { chuKetQuaGon, type DongCacLoTrinh } from '../CacLoTrinh.tsx';

export type LoTrinhCua = { id: number; route: string | null; label: string; ratio: boolean; status: string };

/** Lộ trình mở khi địa chỉ không có `?lo-trinh=`: đang học, không có thì mới nhất (cùng `currentCycle` ở máy chủ). */
export const loTrinhNay = (ds: LoTrinhCua[]): number | null => ([...ds].reverse().find((c) => c.status === 'active') ?? ds[ds.length - 1])?.id ?? null;

/** "Fast Track LT2" · "Beginner" — lộ trình Khác lấy tên người dùng đặt ở `/lo-trinh` ("Fast Track · {tên}"). */
export const tenLt = (c: LoTrinhCua, d?: DongCacLoTrinh) => (!c.route ? dich(c.label) : d ? dich(d.ten).replace(' · ', ' ') : `Fast Track ${tenRoute(c)}`);

/** Dòng nhỏ dưới tên: đang học tới đâu, hoặc kết quả của lộ trình đã đóng ("Thi thật 4.5" · "Final 62%, chưa đạt"). `nay` = chữ của lộ trình đang chạy. */
function chuPhu(c: LoTrinhCua, d: DongCacLoTrinh | undefined, nay: string): string {
  if (c.status === 'active') return nay;
  if (!d) return '';
  if (!d.ketQua) return d.huong ? dich(d.huong) : d.thoiGian;
  const kq = chuKetQuaGon(d.ketQua);
  if (!c.ratio || d.ketQua.kyThi) return kq;
  return d.ketQua.tone === 'ok' ? `Final ${kq}` : t('Final {kq}, chưa đạt', { kq });
}

/**
 * HÀNG LỘ TRÌNH (N354, mockup v57): mỗi lộ trình một tab, cũ → mới, tab đang xem liền khối với thẻ thông tin dưới. Bấm là đổi cả trang.
 * Trên 5 lộ trình: chia đều hàng, tab đang xem rộng hơn; không vừa thì cuộn trong hàng.
 */
export function HangLoTrinh({ ds, dong, caseMo, chon, nay, chuNay, panelId, onChon }: {
  ds: LoTrinhCua[];
  /** `/students/:id/lo-trinh` — null khi chưa tải hoặc không cần. */ dong: DongCacLoTrinh[] | null | undefined;
  /** Số Case còn mở theo lộ trình. */ caseMo: Map<number, number>;
  chon: number; nay: number | null; chuNay: string; panelId: string; onChon: (id: number) => void;
}) {
  const hang = useRef<HTMLDivElement>(null);
  /* Chỉ cuộn CHÍNH hàng này (như `HangTab`): `scrollIntoView` kéo cả trang. */
  useLayoutEffect(() => {
    const h = hang.current, tab = h?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (h && tab) h.scrollLeft += tab.getBoundingClientRect().left - h.getBoundingClientRect().left - (h.clientWidth - tab.offsetWidth) / 2;
  }, [chon, ds.length]);
  return (
    <div ref={hang} role="tablist" aria-label={t('Lộ trình')} onKeyDown={phimHangTab} className={`hs-lt${ds.length > 5 ? ' hs-lt-nhieu' : ''}`}>
      {ds.map((c) => {
        const mo = c.id !== nay ? caseMo.get(c.id) ?? 0 : 0;
        const d = dong?.find((x) => x.id === c.id), phu = chuPhu(c, d, chuNay);
        return (
          <button key={c.id} type="button" role="tab" aria-selected={c.id === chon} aria-controls={panelId} tabIndex={c.id === chon ? 0 : -1} onClick={() => onChon(c.id)}>
            <b>{tenLt(c, d)}</b>
            <span className="phu">{phu ? phu[0].toUpperCase() + phu.slice(1) : '\u00a0'}{mo > 0 && <span className="text-soon">{t('{n} Case mở', { n: mo })}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}
