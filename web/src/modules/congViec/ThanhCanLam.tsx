import { useContext, useState, type ReactNode } from 'react';
import { bacDu, mucHan, tenBuocHien, tenMonNgan, tenViecCase, viecChoSos } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useSession } from '../../lib/session.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import { moDuocBuoc } from '../yThuc/viecCuaBuoc.ts';
import { MoCaseTaiCho, cungLoaiPa } from './KhoiCasePa.tsx';

/** Chữ máy chủ ghi ở chỗ tên người khi HV không có TVV (`cuaTvv`, `tuyen.ts`). */
export const KHONG_TVV: ReadonlySet<string> = new Set(['Chưa có TVV', 'TVV đã nghỉ']);

/**
 * THANH "BẠN CẦN LÀM" của panel SOS (N585 ⑦, mockup `thiet-ke/v80/khung-sos.html`): dưới Theo dõi, trên Mô tả. Việc của người đang xem còn phải làm —
 * bước Tuyến đang chạy của mình và Case đang chờ mình, hạn gần nhất trước. Chỉ đọc dữ liệu panel đã tải; bấm dòng = bấm đúng bước / Case đó.
 * Đợt 80a câu 8: không còn việc của mình thì cùng chỗ đó ghi "Chờ {tên}" cho bước, Case của người khác; không mở được thì dòng chữ thường.
 */
export function ThanhCanLam({ tuyen }: { tuyen: Tuyen }) {
  const [mo, setMo] = useState(false);
  const toi = useSession().session?.user?.id;
  const { homNay, gioNay } = useNgayNghiepVu();
  const ngay = useNgayHan();
  const moViec = useContext(MoViecBuoc), moCase = useContext(MoCaseTaiCho);
  type Dong = { khoa: string; ten: ReactNode; chu: string; han: string | null; gio?: string | null; cho?: string; mo: (() => void) | null };
  const cho = (ten: string) => (KHONG_TVV.has(ten) ? dich(ten) : t('Chờ {ten}', { ten: dich(ten) }));
  const x = viecChoSos(tuyen.buoc, moCase ? tuyen.cha?.cases ?? [] : [], toi), cuaToi = x.cuaToi;
  const viec: Dong[] = [...x.buoc.map((b): Dong => {
    const tenDu = bacDu(b.ten), ten = dich(tenBuocHien(tenDu)), f = (b.viec && moDuocBuoc(b) && moViec?.({ ...b.viec, han: b.han ?? null, gio: b.gio, ten: tenDu, nguoi: b.nguoi }, tuyen.em ?? undefined)) || null;
    return { khoa: b.khoa, ten, chu: ten, han: b.han, gio: b.gio, mo: f, ...(cuaToi ? {} : { cho: cho(b.nguoi!) }) };
  }), ...x.cases.map((c): Dong => {
    const canLam = dich(tenViecCase(c.trangThai, cungLoaiPa(c.cacPa))!), mon = tenMonNgan(null, c.kyNang);
    return { khoa: `case-${c.id}`, ten: <>{canLam} <span>{mon}</span></>, chu: `${canLam} ${mon}`, han: c.viecTiep?.han ?? null, mo: () => moCase!(c.id), ...(cuaToi ? {} : { cho: cho(c.nguoiGiu!) }) };
  })];
  if (!viec.length) return null;
  viec.sort((a, b) => (a.han ?? '9999').localeCompare(b.han ?? '9999'));
  return (
    <div className="kgv-can">
      <div className={`can-ds${cuaToi ? '' : ' cho'}`}>
        {(mo ? viec : viec.slice(0, 1)).map((v, i) => {
          const muc = v.han && homNay ? mucHan(v.han, homNay, v.gio, gioNay) : 'xa';
          const than = (
            <>
              <span className="nh" title={v.cho}>{v.cho ?? (i ? '' : t('Bạn cần làm'))}</span><b>{v.ten}</b>
              {v.han && <span className={`ng${muc === 'qua' ? ' qua' : muc === 'sap' ? ' gan' : ''}`}>{ngay(v.han)}</span>}
              {v.mo && <span className="mt" aria-hidden>›</span>}
            </>
          );
          return v.mo
            ? <button key={v.khoa} type="button" className="can-v" aria-label={`${v.cho ?? t('Bạn cần làm')}: ${v.chu}${v.han ? `, ${t('hạn')} ${ngay(v.han)}` : ''}`} onClick={v.mo}>{than}</button>
            : <div key={v.khoa} className="can-v">{than}</div>;
        })}
      </div>
      {viec.length > 1 && (
        <button type="button" className="can-them" aria-expanded={mo} aria-label={mo ? t('Thu gọn') : cuaToi ? t('Thêm {n} việc của bạn', { n: viec.length - 1 }) : t('Thêm {n} việc', { n: viec.length - 1 })} onClick={() => setMo((x) => !x)}>
          {!mo && `+${viec.length - 1}`}<MuiChev mo={mo} noi nho />
        </button>
      )}
    </div>
  );
}
