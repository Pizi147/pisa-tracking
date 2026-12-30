import { useEffect, useRef } from 'react';
import { loiLyDoTuChoi, type TheYeuCauDto } from '@shared/domain/index.ts';
import { dichDu, t } from '@shared/i18n/index.ts';

/** Đợt 62b (N539 ②): các phần của thẻ "Bỏ n phần" (máy chủ gắn `duLieu.phan` khi thẻ có từ hai phần). `kq` null = còn chờ. */
export type PhanYc = { ma: string; ten: string; lyDo: string; kq: 'dong_y' | 'tu_choi' | null; vi: string | null };
export const phanYc = (yc: TheYeuCauDto): PhanYc[] => (yc.duLieu?.phan as PhanYc[] | undefined) ?? [];
/** Số phần còn chờ; dưới hai thì thẻ duyệt như thẻ thường. */
export const phanCon = (yc: TheYeuCauDto): number => phanYc(yc).filter((x) => !x.kq).length;

/** Ô lý do từ chối đang mở ở một phần. */
export type OPhan = { ma: string; chu: string; bam: boolean } | null;

/** Mỗi phần một dòng: tên, lý do người gửi | Từ chối · Đồng ý, hoặc kết quả · Hoàn tác. Từ chối mở ô lý do ngay dưới dòng đó. Không có `lam` = chỉ đọc. */
export function PhanYeuCau({ ds, lam }: { ds: readonly PhanYc[]; lam?: {
  khoa: boolean; o: OPhan; datO: (o: OPhan, /** Esc: đóng ô mà giữ chữ. */ giu?: boolean) => void; /** Chữ đã giữ theo phần. */ giu?: Readonly<Record<string, string>>; quyet: (x: PhanYc, dongY: boolean, lyDo?: string) => void; hoanTac: (x: PhanYc) => void } }) {
  const o = lam?.o ?? null, oNhap = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => { if (o?.ma) oNhap.current?.focus(); }, [o?.ma]);
  const nut = 'btn btn-sm min-h-[44px] sm:min-h-0';
  return (
    <ul className="dyk-phan">
      {ds.map((x) => {
        const mo = o?.ma === x.ma, loi = mo && o!.bam ? loiLyDoTuChoi(o!.chu) : null;
        const gui = () => { if (loiLyDoTuChoi(o!.chu)) return lam!.datO({ ...o!, bam: true }); lam!.quyet(x, false, o!.chu.trim()); };
        return (
          <li key={x.ma} data-phan={x.ma}>
            <div className="dyk-phan-d">
              <span className="min-w-0"><b>{dichDu(x.ten)}</b><span>{dichDu(x.lyDo)}</span></span>
              <span className="dyk-phan-nut">
                {x.kq ? <>
                  <span className={x.kq === 'dong_y' ? 'text-ok' : 'text-late'}>{x.kq === 'dong_y' ? t('Đồng ý bỏ') : t('Từ chối')}</span>
                  {lam && <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={lam.khoa} aria-label={t('Hoàn tác: {ten}', { ten: x.ten })} onClick={() => lam.hoanTac(x)}>{t('Hoàn tác')}</button>}
                </> : lam && <>
                  <button type="button" className={nut} disabled={lam.khoa || !!o} aria-expanded={mo} aria-label={t('Từ chối: {ten}', { ten: x.ten })} onClick={() => lam.datO({ ma: x.ma, chu: lam.giu?.[x.ma] ?? '', bam: false })}>{t('Từ chối')}</button>
                  <button type="button" className={nut} disabled={lam.khoa || !!o} aria-label={t('Đồng ý bỏ: {ten}', { ten: x.ten })} onClick={() => lam.quyet(x, true)}>{t('Đồng ý')}</button>
                </>}
              </span>
            </div>
            {x.vi && <p className="m-0 text-muted">{x.vi}</p>}
            {mo && (
              <div className="dyk-phan-o" onKeyDown={(e) => {
                if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lam!.datO(null, true); }
                if (e.key === 'Enter' && !e.shiftKey && (e.target as HTMLElement).tagName === 'TEXTAREA') { e.preventDefault(); gui(); }
              }}>
                <textarea ref={oNhap} rows={2} className="field w-full" value={o!.chu} aria-label={t('Lý do từ chối')} placeholder={t('Lý do từ chối')} aria-invalid={!!loi} onChange={(e) => lam!.datO({ ...o!, chu: e.target.value })} />
                {loi && <p className="m-0 text-[12px] text-late">{loi}</p>}
                <div className="dyc-hang">
                  <button type="button" className={nut} disabled={lam!.khoa} onClick={() => lam!.datO(null)}>{t('Huỷ')}</button>
                  <button type="button" className={`${nut} btn-primary`} disabled={lam!.khoa} onClick={gui}>{lam!.khoa ? t('Đang gửi…') : t('Gửi từ chối')}</button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
