import { bacDu, mauBac as mauBacMa } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/* Viết nguyên tên lớp ở đây: Tailwind chỉ đọc `web/src`, tên nằm ở shared thì luật màu bị bỏ. */
const LOP_BAC = { rp: 'rp', wl: 'wl', '': '' };
const mauBac = (nhan: string) => LOP_BAC[mauBacMa(nhan)];

/**
 * N589: BẬC VI PHẠM ĐÃ CHỐT, một kiểu cả web — RP vàng, WL và Đình chỉ đỏ, chip vuông viền liền. Nét đứt CHỈ cho bậc dự kiến (`BadgeDuKien`);
 * lần xử lý đang làm dùng chip tròn có chấm (`ChipCham`). `nhan` = tên bậc máy chủ ("Report 2", "WL1"); `nho` cao 20 trong dòng bảng; `onMo` thì là nút.
 */
export function BacVp({ nhan, nho, title, onMo, mo, doc }: { nhan: string; nho?: boolean; title?: string; onMo?: () => void; /** Hộp của nút đang mở. */ mo?: boolean; /** Tên đọc của nút khi chữ trên chip chưa đủ nghĩa. */ doc?: string }) {
  const lop = `chip-bac ${mauBac(nhan)} ${nho ? 'nho' : ''}`, chu = bacDu(dich(nhan));
  return onMo ? <button type="button" className={lop} title={title} aria-label={doc} aria-haspopup="dialog" aria-expanded={!!mo} onClick={onMo}>{chu}</button> : <span className={`${lop} tinh`} title={title}>{chu}</span>;
}

/** N295 ④: bậc đang chờ Head duyệt — "Dự kiến RP2" viền đứt, chữ phụ, không trông như bậc đã chốt. `nhan` = tên bậc máy chủ ("Report 2"). */
export const BadgeDuKien = ({ nhan }: { nhan: string }) => (
  <span className="cv-nhan cv-nhan-dk" title={t('Chờ Head duyệt')}>{t('Dự kiến {nhan}', { nhan: bacDu(dich(nhan)) })}</span>
);
