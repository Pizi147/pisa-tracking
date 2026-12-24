import { createContext, useContext } from 'react';
import { t } from '@shared/i18n/index.ts';

/** Lộ trình đã xong đang xem ở hồ sơ HV: tên, các tuần của nó (thứ Hai), lớp học lúc đó. Trang hồ sơ cấp; nơi khác là `null`. */
export type LtCu = { ten: string; tu: string; den: string };
export const LoTrinhCu = createContext<LtCu | null>(null);

/** Dòng đầu mọi chỗ ghi khi đang xem lộ trình đã xong (mockup v57 `.ghi-vao`): không ghi nhầm sang lộ trình đang học. */
export function GhiVaoLtCu({ className = '' }: { className?: string }) {
  const lt = useContext(LoTrinhCu);
  if (!lt) return null;
  const [truoc, sau] = t('Ghi vào {lt}, lộ trình đã xong', { lt: '\n' }).split('\n');
  return <p className={`hs-ghi-vao ${className}`}>{truoc}<b>{lt.ten}</b>{sau}</p>;
}
