import type { ReactNode } from 'react';
import { tenGon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** U1-L10: một kiểu đậm nhạt cho "GVCN <tên>" (nhãn đậm, tên nhạt) — Danh sách HV và Kế hoạch Test. `children`: tên có link hồ sơ GV. */
export const GvcnLop = ({ name, children = <span>{tenGon(name)}</span> }: { name: string; children?: ReactNode }) =>
  <span className="gvcn-lop" title={name}><b>{t('GVCN')}</b> {children}</span>;
