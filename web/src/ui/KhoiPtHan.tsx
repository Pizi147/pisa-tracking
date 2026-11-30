import { ChipHan } from './Nhan.tsx';
import type { DeadlineKind } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * CV-4 / CV-6 (mockup v30 d1 · d14, N113): khối đầu panel của việc CÓ LUỒNG RIÊNG mà chưa có bản ghi giao việc (chấm điểm, Báo cáo PH) — cùng khung `.kgv`
 * của `KhoiGiaoViec` (CV-2): Phụ trách · Hạn (hàng 2). Không nút trạng thái (N105), không Theo dõi (chưa có dữ liệu — XM-1 CV-4).
 */
export function KhoiPtHan({ pt, han, loaiHan }: { pt: string; han: string | null; loaiHan: DeadlineKind }) {
  return (
    <div role="group" aria-label={t('Phụ trách, hạn')} className="kgv">
      <span className="kgv-o kgv-pt"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt"><b>{pt || '—'}</b></span></span>
      <span className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span>
        <span className="kgv-gt">{han ? <ChipHan loai={loaiHan} han={han} /> : '—'}</span></span>
    </div>
  );
}
