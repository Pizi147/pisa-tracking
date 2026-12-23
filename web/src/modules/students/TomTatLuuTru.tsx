import type { ReactNode } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { Nhan } from '../../ui/Nhan.tsx';
import { chuTargetKck, ngay } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { TenLoTrinh, chuKetQuaGon, type DongCacLoTrinh } from './CacLoTrinh.tsx';

/**
 * TÓM TẮT HỒ SƠ LƯU TRỮ (P7, mockup V6 `trang-thai-hv.html` k6, GPT 7): MỘT dòng dưới tên — lộ trình gần nhất · Target · thi thật · kết quả · ngày kết thúc —
 * đọc CÙNG nguồn khối "Các lộ trình" (`/students/:id/lo-trinh`, bản chụp từng lộ trình), không thêm câu đọc riêng. Chi tiết vẫn ở "Lộ trình & lớp" như cũ.
 */
export function TomTatLuuTru({ studentId, target, kck, ketThuc, coDuong, onDoi }: { /** Đường tới Target vẽ ngay dưới: Target, thi thật, kết quả đọc ở đó. */ coDuong?: boolean; studentId: number; target: number | null; kck: boolean; ketThuc: string | null; /** Vừa sửa nhãn lộ trình ghi nhầm (N317 ⑥). */ onDoi: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const { data } = useApi<DongCacLoTrinh[]>(`/students/${studentId}/lo-trinh`, [studentId]);
  const g = data?.[0];
  if (!g) return null;
  const bt = g.buocTiep;
  const tg = chuTargetKck(target, kck);
  const o = (n: string, v: ReactNode) => (
    <span className="nv"><u>{n}</u><b>{v}</b></span>
  );
  return (
    <div className="hs-tt" aria-label={t('Tóm tắt hành trình')}>
      {o(t('Lộ trình gần nhất'), <>{g.suaLt ? <TenLoTrinh d={g} onDoi={onDoi} /> : dich(g.ten)}{g.lop && ` · ${g.lop}`}</>)}
      {!coDuong && tg && o('Target', tg)}
      {!coDuong && bt?.ngayThi && o(t('Thi thật'), ngay(bt.ngayThi, homNay))}
      {coDuong && bt?.ngayThi ? null : bt ? <Nhan tone={bt.ketLuan === 'reached' ? 'doing' : bt.ketLuan === 'not_reached' ? 'bad' : 'muted'}>{dich(bt.daXong)}</Nhan>
        : g.ketQua && <Nhan tone={g.ketQua.tone}>{chuKetQuaGon(g.ketQua)}</Nhan>}
      {ketThuc && o(t('Kết thúc'), ngay(ketThuc, homNay))}
    </div>
  );
}
