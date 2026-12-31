import { O_TRONG, tuanLich, type PhieuChuyen } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';

/** PHIẾU CHUYỂN LỚP (Đợt 43a, khung v75 màn 6 `phieuChuyen`): lần chuyển lớp không bàn giao, chỉ xem. Dữ liệu đi kèm mốc Hành trình hoặc "từ {lớp}" ở đầu hồ sơ, 0 request. */
export function PhieuChuyenLop({ x, hocVien, homNay, onDong }: { x: PhieuChuyen; hocVien: string; homNay: string; onDong: () => void }) {
  const dong: [string, string][] = [[t('Học lớp mới từ'), tuanLich(x.tuan, homNay)], [t('Người quyết định'), x.nguoi ?? O_TRONG], [t('Lý do'), x.lyDo ?? O_TRONG], [t('Bàn giao'), t('Không bàn giao')]];
  return (
    <KhungPanel hd="ban-giao" tieuDe={t('Phiếu chuyển lớp')} dau={{ dong2: [<span key="hv">{hocVien}</span>] }} onDong={onDong} chan={{ huy: { nhan: t('Đóng'), onClick: onDong } }}>
      <div className="hs-phieu-doi"><div><span>{t('Lớp cũ')}</span><b>{x.tu}</b></div><div><span>{t('Lớp mới')}</span><b>{x.den}</b></div></div>
      <dl className="hs-phieu">{dong.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </KhungPanel>
  );
}
