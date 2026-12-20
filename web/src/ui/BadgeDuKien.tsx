import { bacNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** N295 ④: bậc đang chờ Head duyệt — "Dự kiến RP2" viền đứt, chữ phụ, không trông như bậc đã chốt. `nhan` = tên bậc máy chủ ("Report 2"). */
export const BadgeDuKien = ({ nhan }: { nhan: string }) => (
  <span className="cv-nhan cv-nhan-dk" title={t('Chờ Head duyệt')}>{t('Dự kiến {nhan}', { nhan: bacNgan(dich(nhan)) })}</span>
);
