import { useContext, useState, type ReactNode } from 'react';
import { bacDu, mucHan, tenMonNgan, tenViecCase } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useSession } from '../../lib/session.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import { moDuocBuoc } from '../yThuc/viecCuaBuoc.ts';
import { MoCaseTaiCho, cungLoaiPa } from './KhoiCasePa.tsx';

/**
 * THANH "BẠN CẦN LÀM" của panel SOS (N585 ⑦, mockup `thiet-ke/v80/khung-sos.html`): dưới Theo dõi, trên Mô tả. Việc của người đang xem còn phải làm —
 * bước Tuyến đang chạy của mình và Case đang chờ mình, hạn gần nhất trước. Chỉ đọc dữ liệu panel đã tải; bấm dòng = bấm đúng bước / Case đó.
 */
export function ThanhCanLam({ tuyen }: { tuyen: Tuyen }) {
  const [mo, setMo] = useState(false);
  const toi = useSession().session?.user?.id;
  const { homNay, gioNay } = useNgayNghiepVu();
  const ngay = useNgayHan();
  const moViec = useContext(MoViecBuoc), moCase = useContext(MoCaseTaiCho);
  const viec: { khoa: string; ten: ReactNode; chu: string; han: string | null; gio?: string | null; mo: () => void }[] = [];
  const cases = tuyen.cha?.cases ?? [];
  for (const b of tuyen.buoc) {
    if (!b.laToi || b.trangThai !== 'dang' || !b.viec || !moDuocBuoc(b) || (b.viec.loai === 'case' && cases.some((c) => c.id === b.viec!.id))) continue;
    const ten = bacDu(b.ten), f = moViec?.({ ...b.viec, han: b.han ?? null, gio: b.gio, ten, nguoi: b.nguoi }, tuyen.em ?? undefined);
    if (f) viec.push({ khoa: b.khoa, ten: dich(ten), chu: dich(ten), han: b.han, gio: b.gio, mo: f });
  }
  for (const c of cases) {
    const canLam = !c.tiepMt && c.nguoiGiuId === toi && c.trangThai.startsWith('cho_') && tenViecCase(c.trangThai, cungLoaiPa(c.cacPa));
    if (!canLam || !moCase) continue;
    const mon = tenMonNgan(null, c.kyNang);
    viec.push({ khoa: `case-${c.id}`, ten: <>{dich(canLam)} <span>{mon}</span></>, chu: `${dich(canLam)} ${mon}`, han: c.viecTiep?.han ?? null, mo: () => moCase(c.id) });
  }
  if (!viec.length) return null;
  viec.sort((a, b) => (a.han ?? '9999').localeCompare(b.han ?? '9999'));
  return (
    <div className="kgv-can">
      <div className="can-ds">
        {(mo ? viec : viec.slice(0, 1)).map((v, i) => {
          const muc = v.han && homNay ? mucHan(v.han, homNay, v.gio, gioNay) : 'xa';
          return (
            <button key={v.khoa} type="button" className="can-v" aria-label={`${t('Bạn cần làm')}: ${v.chu}${v.han ? `, ${t('hạn')} ${ngay(v.han)}` : ''}`} onClick={v.mo}>
              <span className="nh">{i ? '' : t('Bạn cần làm')}</span><b>{v.ten}</b>
              {v.han && <span className={`ng${muc === 'qua' ? ' qua' : muc === 'sap' ? ' gan' : ''}`}>{ngay(v.han)}</span>}
              <span className="mt" aria-hidden>›</span>
            </button>
          );
        })}
      </div>
      {viec.length > 1 && (
        <button type="button" className="can-them" aria-expanded={mo} aria-label={mo ? t('Thu gọn') : t('Thêm {n} việc của bạn', { n: viec.length - 1 })} onClick={() => setMo((x) => !x)}>
          {!mo && `+${viec.length - 1}`}<MuiChev mo={mo} noi nho />
        </button>
      )}
    </div>
  );
}
