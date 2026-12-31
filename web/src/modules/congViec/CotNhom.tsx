import type { ReactNode } from 'react';
import { soTenViet } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { Skeleton } from '../../ui/ui.tsx';
import { BadgeMo, CHIP_NHAN, OTrong } from '../../ui/Nhan.tsx';
import type { NguoiChon } from './ChonNguoiXem.tsx';

/** N585: cột phải trang Công việc của Lead TVV / Lead BPXL — mỗi người một dòng Tên · Việc · Quá hạn (số khi mở người đó). Bấm = xem người đó, bấm lại = về phạm vi trước. */
export function CotNhom({ ten, ds, chon, onChon, loi }: {
  ten: string; /** `undefined` = đang tải. */ ds: readonly NguoiChon[] | undefined; chon: number | null; onChon: (n: NguoiChon) => void; loi: ReactNode;
}) {
  const xep = ds && [...ds].sort((a, b) => b.quaHan - a.quaHan || b.viec - a.viec || soTenViet(a.ten, b.ten));
  return (
    <section className="overflow-clip" aria-labelledby="nhom-tt">
      <h2 id="nhom-tt" className="m-0 flex min-h-[48px] items-center gap-2 border-b pb-3 text-[16px] font-bold leading-snug text-[color:var(--text)]" style={{ borderColor: 'var(--line)' }}>
        {t('{ten} của nhóm', { ten })}{!!ds?.length && <BadgeMo so={ds.length} chu={t('{n} người', { n: ds.length })} />}</h2>
      {loi ? <div className="pt-4">{loi}</div>
        : !xep ? <div className="pt-4"><Skeleton rows={4} /></div>
          : !xep.length ? <p className="m-0 py-4 text-[14px] text-dim">{t('Không có ai trong phạm vi của bạn.')}</p>
            : <div className="nhom-cot">
              <div className="nhom-dau" aria-hidden><span>{ten}</span><span>{t('Việc')}</span><span className="whitespace-nowrap">{t('Quá hạn')}</span></div>
              {xep.map((n) => (
                <button key={n.id} type="button" className={`nhom-nguoi ${n.viec ? '' : 'het'}`} aria-pressed={n.id === chon} title={n.ten} onClick={() => onChon(n)}
                  aria-label={`${n.ten}: ${t('{n} việc', { n: n.viec })}, ${t('{n} quá hạn', { n: n.quaHan })}`}>
                  <b className="truncate">{n.ten}</b>
                  <span className="so">{n.viec || <OTrong />}</span>
                  <span>{n.quaHan ? <span className={`${CHIP_NHAN} border-[rgb(var(--late-line-rgb))] bg-late-bg text-late`}>{n.quaHan}</span> : <OTrong />}</span>
                </button>
              ))}
            </div>}
    </section>
  );
}
