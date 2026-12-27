import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { duongHoSoHocVien, ngay, XEM_TOI_KHI_XONG, type NguCanhDs } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** N359 ③: HV vừa rời lớp, cuối bảng HV của hồ sơ lớp (`GET /classes/:id/hv-cu`, cùng dòng với `/roster`) — chỉ GV, GVCN đang dạy lớp có dòng. */
export type HvCu = { hvCu: { lopMoi: string | null; den: string } };

/** "đến 19/01/27"; còn bàn giao dở (chưa có ngày hết) → null. */
export const chuDen = (den: string): string | null => (den === XEM_TOI_KHI_XONG ? null : t('đến {ngay}', { ngay: ngay(den) }));

/** Hàng nhãn "HV cũ" + các hàng HV cũ. `o` = các ô sau ô tên, nơi gọi dựng theo cột của bảng mình. Không ⋯, không ô chọn, không mở rộng. */
export function NhomHvCu<H extends HvCu & { id: number; fullName: string; xemHoSo?: boolean }>({ ds, soCot, nguCanh, o }: { ds: H[]; soCot: number; nguCanh: NguCanhDs; o: (h: H) => ReactNode }) {
  if (!ds.length) return null;
  return (
    <>
      <tr><th scope="rowgroup" colSpan={soCot} className="nhan-cu">{t('HV cũ')}</th></tr>
      {ds.map((h) => {
        const phu = [h.hvCu.lopMoi && t('sang {lop}', { lop: h.hvCu.lopMoi }), chuDen(h.hvCu.den)].filter(Boolean).join(', ');
        return (
          <tr key={h.id} className="hang-cu">
            <td className="td sticky-col !h-12 !overflow-visible !py-2">
              <span className="ml-[34px] flex min-w-0 flex-col items-start">
                {h.xemHoSo === false ? <span>{h.fullName}</span> : <Link className="ten-ho-so" to={duongHoSoHocVien(h.id)} state={{ ds: nguCanh }}>{h.fullName}</Link>}
                {phu && <span className="text-[13px] leading-[18px]">{phu}</span>}
              </span>
            </td>
            {o(h)}
          </tr>
        );
      })}
    </>
  );
}
