import { Fragment } from 'react';
import { boQuaNutCon } from '../../ui/HangNhom.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { TheYeuCau } from './TheYeuCau.tsx';
import { loiKetQua } from './KhungYeuCau.tsx';
import { LY_DO_RUT, nhanThe, tenTheYc, tuLamTheoNguoiGui, type TheYeuCauDto } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * 42c (khung v75 màn 5): Đã xử lý 30 ngày = một bảng: ai · yêu cầu gì · kết quả · vì sao · ai duyệt, ngày nào · Huỷ quyết định.
 * Bấm dòng mở khung thẻ (chỉ đọc) ngay dưới, kèm Sửa trả lời…, đường tới Case / hồ sơ.
 */
export function BangDaXuLy({ ds, mo, dangHuy, nhanId, onBam, onHuy, onXong, onO }: {
  ds: readonly TheYeuCauDto[]; mo: ReadonlySet<number>; dangHuy: ReadonlySet<number>; nhanId: number | null;
  onBam: (y: TheYeuCauDto) => void; onHuy: (id: number) => void; onXong: (id: number) => void; onO: (id: number, dang: boolean, coChu: boolean) => void;
}) {
  const ngayHan = useNgayHan();
  return (
    <section className="card dyc-bang" aria-label={t('Đã xử lý')}>
      <table>
        <colgroup><col style={{ width: '19%' }} /><col style={{ width: '18%' }} /><col style={{ width: '12.5%' }} /><col /><col style={{ width: '15%' }} /><col style={{ width: '12.5%' }} /></colgroup>
        <thead><tr><th>{t('Học viên')}</th><th>{t('Yêu cầu')}</th><th>{t('Kết quả')}</th><th>{t('Lý do')}</th><th>{t('Người duyệt')}</th><th><span className="sr-only">{t('Huỷ quyết định')}</span></th></tr></thead>
        <tbody>
          {ds.map((y) => {
            const tuLam = tuLamTheoNguoiGui(y), dangMo = mo.has(y.id), rut = y.lyDoDong === LY_DO_RUT, ly = rut ? null : loiKetQua(y)?.[1];   // K7-L19: người gửi tự rút thì không có người duyệt
            return (
              <Fragment key={y.id}>
                <tr id={`the-${y.id}`} className={dangMo ? 'dang-mo' : undefined} data-nhan={nhanId === y.id || undefined} onClick={(e) => boQuaNutCon(e, () => onBam(y))}>
                  <td><button type="button" className="dyc-bang-hv" aria-expanded={dangMo} onClick={() => onBam(y)}><b className="ten-hv">{y.hocVien ?? y.lop}</b>{y.hocVien && y.lop && <small>{y.lop}</small>}</button></td>
                  <td>{tenTheYc(y).map((x) => dich(x)).join(' · ')}</td>
                  {/* Phía người duyệt thẻ từ chối là "Từ chối" (việc của họ đã xong); "Bị từ chối" chỉ phía người xin. */}
                  <td>{tuLam ? t('Web tự duyệt') : rut ? dich(LY_DO_RUT) : y.trangThai === 'tu_choi' ? t('Từ chối') : dich(nhanThe(y).chu)}</td>
                  <td>{ly}</td>
                  <td>{!rut && <span>{y.nguoiDuyet ?? 'Web'}</span>}{y.xuLyLuc && <small>{ngayHan(y.xuLyLuc)}</small>}</td>
                  <td>{y.coTheHuy && <button type="button" className="tai-cho" disabled={dangHuy.has(y.id)} onClick={() => onHuy(y.id)}>{dangHuy.has(y.id) ? t('Đang huỷ…') : y.trangThai === 'da_tra_loi' ? t('Hoàn tác') : t('Huỷ quyết định')}</button>}</td>
                </tr>
                {/* Huỷ quyết định đã ở cột cuối, lý do đã ở cột Lý do: phần mở không vẽ lại. */}
                {dangMo && <tr className="dyc-bang-mo"><td colSpan={6}><TheYeuCau yc={{ ...y, coTheHuy: false }} dong boKetQua onXong={onXong} onO={(d, c) => onO(y.id, d, c)} /></td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
